#!/usr/bin/env bash
# One-time setup of the Medusa backend on an Ubuntu 22.04/24.04 VPS that
# already runs other sites. Safe to re-run: every step checks first.
#
# Leaves alone: existing Nginx sites, MySQL, mail, DNS, PM2 apps and the
# system Node. Medusa gets its own user, its own Node 22 (/opt/node22),
# Postgres + Redis bound to localhost, a systemd service on 127.0.0.1:9000,
# one Nginx server block, Let's Encrypt SSL and daily backups.
#
# Usage, as root:
#   curl -fsSL https://raw.githubusercontent.com/hanssis/flomors-ecommerce/medusa-backend/deploy/vps/setup.sh -o /root/medusa-setup.sh
#   DOMAIN=commerce.hmdigital.us EMAIL=you@example.com REVALIDATE_SECRET=... bash /root/medusa-setup.sh
set -euo pipefail

DOMAIN="${DOMAIN:-commerce.hmdigital.us}"
EMAIL="${EMAIL:-}"
BRANCH="${BRANCH:-medusa-backend}"
STOREFRONTS="${STOREFRONTS:-https://flomors.hmdigital.us}"
REVALIDATE_SECRET="${REVALIDATE_SECRET:-}"
RAW="https://raw.githubusercontent.com/hanssis/flomors-ecommerce/$BRANCH/deploy/vps"

BASE=/srv/medusa
ENV_FILE="$BASE/medusa.env"
NODE_DIR=/opt/node22
DB_NAME=flomors_medusa
DB_USER=medusa

say()  { printf "\n\033[1m==> %s\033[0m\n" "$*"; }
warn() { printf "\033[33m!! %s\033[0m\n" "$*"; }

[ "$(id -u)" = 0 ] || { echo "Run as root (sudo -i)"; exit 1; }
. /etc/os-release
[ "$ID" = ubuntu ] || warn "Tested on Ubuntu; this is $PRETTY_NAME"

FREE_GB=$(df -BG --output=avail / | tail -1 | tr -dc 0-9)
[ "$FREE_GB" -ge 8 ] || { echo "Only ${FREE_GB} GB free on /. Need at least 8 GB."; exit 1; }

# ------------------------------------------------------------------ swap
if [ -z "$(swapon --show --noheadings)" ]; then
  say "Adding 2 GB swap"
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# -------------------------------------------------------------- packages
say "Installing Postgres, Redis, certbot (no system upgrade)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq postgresql redis-server git curl ca-certificates xz-utils build-essential python3 certbot python3-certbot-nginx >/dev/null
systemctl enable --now postgresql redis-server >/dev/null

# Redis: localhost only (Ubuntu's default; enforced here).
if ! grep -Eq '^bind 127\.0\.0\.1' /etc/redis/redis.conf; then
  sed -i 's/^bind .*/bind 127.0.0.1 -::1/' /etc/redis/redis.conf
  systemctl restart redis-server
fi

# ------------------------------------------------------------- Node 22
ARCH=$(uname -m); case "$ARCH" in x86_64) NA=x64;; aarch64) NA=arm64;; *) echo "Unsupported arch $ARCH"; exit 1;; esac
if [ ! -x "$NODE_DIR/bin/node" ] || ! "$NODE_DIR/bin/node" -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a===22&&b>=23?0:1)'; then
  say "Installing Node 22 into $NODE_DIR (system Node untouched)"
  TMP=$(mktemp -d)
  curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt -o "$TMP/SHASUMS256.txt"
  FILE=$(grep -o "node-v22[^ ]*-linux-$NA.tar.xz" "$TMP/SHASUMS256.txt" | head -1)
  curl -fsSL "https://nodejs.org/dist/latest-v22.x/$FILE" -o "$TMP/$FILE"
  (cd "$TMP" && grep " $FILE\$" SHASUMS256.txt | sha256sum -c - >/dev/null)
  rm -rf "$NODE_DIR" && mkdir -p "$NODE_DIR"
  tar -xJf "$TMP/$FILE" -C "$NODE_DIR" --strip-components=1
  rm -rf "$TMP"
fi
echo "Node for Medusa: $("$NODE_DIR/bin/node" -v)"

# ------------------------------------------------------------------ user
if ! id medusa >/dev/null 2>&1; then
  say "Creating user medusa"
  useradd --system --create-home --home-dir "$BASE" --shell /usr/sbin/nologin medusa
fi
mkdir -p "$BASE/uploads/private"
chown -R medusa:medusa "$BASE"
chmod 755 "$BASE" "$BASE/uploads"
chmod 700 "$BASE/uploads/private"

# -------------------------------------------------------------- Postgres
if [ ! -f "$ENV_FILE" ]; then
  say "Creating database and environment file"
  DB_PASS=$(openssl rand -hex 24)
  if [ "$(sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'")" = 1 ]; then
    sudo -u postgres psql -qc "ALTER ROLE $DB_USER WITH LOGIN PASSWORD '$DB_PASS'"
  else
    sudo -u postgres psql -qc "CREATE ROLE $DB_USER WITH LOGIN PASSWORD '$DB_PASS'"
  fi
  [ "$(sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'")" = 1 ] \
    || sudo -u postgres createdb -O "$DB_USER" "$DB_NAME"

  [ -n "$REVALIDATE_SECRET" ] || REVALIDATE_SECRET=$(openssl rand -hex 24)
  umask 077
  cat > "$ENV_FILE" <<EOF
NODE_ENV=production
DATABASE_URL=postgres://$DB_USER:$DB_PASS@127.0.0.1:5432/$DB_NAME
REDIS_URL=redis://127.0.0.1:6379
MEDUSA_BACKEND_URL=https://$DOMAIN
STORE_CORS=$STOREFRONTS,http://localhost:3001
ADMIN_CORS=https://$DOMAIN
AUTH_CORS=https://$DOMAIN,$STOREFRONTS
JWT_SECRET=$(openssl rand -hex 32)
COOKIE_SECRET=$(openssl rand -hex 32)
AUTH_MFA_ENCRYPTION_KEY=$(openssl rand -hex 32)
FILE_UPLOAD_DIR=$BASE/uploads
FILE_PRIVATE_UPLOAD_DIR=$BASE/uploads/private
FILE_BACKEND_URL=https://$DOMAIN/static
STOREFRONT_URL=$STOREFRONTS
STOREFRONT_REVALIDATE_SECRET=$REVALIDATE_SECRET
MEDUSA_ADMIN_ONBOARDING_TYPE=default
MEDUSA_DISABLE_TELEMETRY=true
EOF
  umask 022
  chown medusa:medusa "$ENV_FILE"; chmod 600 "$ENV_FILE"
fi

# --------------------------------------------------------------- systemd
say "Installing systemd service"
cat > /etc/systemd/system/medusa.service <<EOF
[Unit]
Description=Medusa commerce backend
After=network.target postgresql.service redis-server.service
Wants=postgresql.service redis-server.service

[Service]
User=medusa
Group=medusa
WorkingDirectory=$BASE/current
EnvironmentFile=$ENV_FILE
Environment=PATH=$NODE_DIR/bin:/usr/bin:/bin
ExecStart=$NODE_DIR/bin/node node_modules/@medusajs/cli/cli.js start --host 127.0.0.1 --port 9000
Restart=always
RestartSec=5
MemoryMax=2G
NoNewPrivileges=true
ProtectSystem=full
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable medusa >/dev/null

# ---------------------------------------------------------------- deploy
say "Installing deploy command"
curl -fsSL "$RAW/deploy.sh" -o /usr/local/bin/medusa-deploy
chmod 755 /usr/local/bin/medusa-deploy
echo "$BRANCH" > "$BASE/branch"
BRANCH="$BRANCH" /usr/local/bin/medusa-deploy

# ----------------------------------------------------------------- nginx
CONF=/etc/nginx/conf.d/medusa-$DOMAIN.conf
if [ ! -f "$CONF" ]; then
  say "Adding Nginx site $DOMAIN"
  cat > "$CONF" <<EOF
# Medusa backend (API + Admin). Managed by deploy/vps/setup.sh
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    client_max_body_size 25m;

    # Uploaded product photos, straight from disk.
    location /static/ {
        alias $BASE/uploads/;
        add_header Content-Security-Policy "default-src 'none'; style-src 'unsafe-inline'; sandbox" always;
        add_header Cache-Control "public, max-age=31536000, immutable";
        location /static/private/ { deny all; }
    }

    location / {
        proxy_pass http://127.0.0.1:9000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 120s;
    }
}
EOF
fi
grep -q "include /etc/nginx/conf.d/\*.conf" <<< "$(nginx -T 2>/dev/null)" \
  || warn "This Nginx does not include /etc/nginx/conf.d/*.conf — add the site to your sites config manually"
if nginx -t 2>/dev/null; then
  systemctl reload nginx
else
  warn "Nginx config test failed — removing the Medusa site so other sites keep working"
  rm -f "$CONF"; nginx -t; exit 1
fi

# ------------------------------------------------------------------- SSL
SERVER_IPS=$(hostname -I)
DNS_IP=$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}')
if [ -n "$DNS_IP" ] && [[ " $SERVER_IPS " == *" $DNS_IP "* ]]; then
  if [ ! -d "/etc/letsencrypt/live/$DOMAIN" ]; then
    say "Requesting SSL certificate for $DOMAIN"
    if [ -n "$EMAIL" ]; then
      certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "$EMAIL" --redirect
    else
      certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect
    fi
  fi
else
  warn "$DOMAIN does not point to this server yet (DNS: ${DNS_IP:-none}). Add an A record to $(echo $SERVER_IPS | awk '{print $1}'), then re-run this script for SSL."
fi

# --------------------------------------------------------------- backups
say "Daily backups at 02:30, kept 14 days in /var/backups/medusa"
mkdir -p /var/backups/medusa && chmod 700 /var/backups/medusa
cat > /usr/local/bin/medusa-backup <<EOF
#!/usr/bin/env bash
set -euo pipefail
D=/var/backups/medusa; T=\$(date +%Y%m%d-%H%M)
sudo -u postgres pg_dump -Fc $DB_NAME > "\$D/db-\$T.dump"
tar -czf "\$D/uploads-\$T.tgz" -C $BASE uploads
find "\$D" -type f -mtime +14 -delete
EOF
chmod 700 /usr/local/bin/medusa-backup
echo "30 2 * * * root /usr/local/bin/medusa-backup" > /etc/cron.d/medusa-backup

# ------------------------------------------------------------ admin user
say "Admin user"
if [ "$(sudo -u postgres psql -d "$DB_NAME" -tAc "SELECT count(*) FROM \"user\" WHERE deleted_at IS NULL")" != 0 ]; then
  echo "An admin user already exists."
else
  read -rp "Admin email: " ADMIN_EMAIL
  read -rsp "Admin password (min 8 chars, not shown): " ADMIN_PW; echo
  sudo -u medusa -H bash -c "set -a; . '$ENV_FILE'; set +a; cd '$BASE/current' && PATH=$NODE_DIR/bin:\$PATH npx medusa user -e \"\$0\" -p \"\$1\"" "$ADMIN_EMAIL" "$ADMIN_PW" | tail -1
  unset ADMIN_PW
fi

# ---------------------------------------------------------------- report
PK=$(sudo -u postgres psql -d "$DB_NAME" -tAc "SELECT token FROM api_key WHERE type='publishable' AND title='Flomors Storefront' AND revoked_at IS NULL LIMIT 1")
say "Done"
cat <<EOF
Admin:              https://$DOMAIN/app
Health:             curl -s http://127.0.0.1:9000/health
Logs:               journalctl -u medusa -f
Redeploy:           medusa-deploy
Backup now:         medusa-backup

For the Flomors storefront on Vercel:
  MEDUSA_BACKEND_URL=https://$DOMAIN
  NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=$PK
EOF
