#!/usr/bin/env bash
# One-time setup of the Payload CMS on the same VPS as Medusa.
# Needs setup.sh (Medusa) to have run first: it reuses the medusa user,
# Node 22 in /opt/node22, Postgres, Nginx and certbot. Safe to re-run.
#
# Usage, as root:
#   curl -fsSL https://raw.githubusercontent.com/hanssis/flomors-ecommerce/main/deploy/vps/cms-setup.sh -o /root/cms-setup.sh
#   DOMAIN=cmscommerce.hmdigital.us EMAIL=you@example.com bash /root/cms-setup.sh
#
# SKIP_DEPLOY=1 finishes a setup whose build already succeeded (/srv/cms/current
# exists) without building again: Nginx, SSL, backups and the first admin.
set -euo pipefail

DOMAIN="${DOMAIN:-cmscommerce.hmdigital.us}"
EMAIL="${EMAIL:-}"
BRANCH="${BRANCH:-main}"
STOREFRONTS="${STOREFRONTS:-https://shop.hmdigital.us}"
SITE_KEY="${SITE_KEY:-flomors}"
SKIP_DEPLOY="${SKIP_DEPLOY:-0}"
RAW="https://raw.githubusercontent.com/hanssis/flomors-ecommerce/$BRANCH/deploy/vps"

BASE=/srv/cms
ENV_FILE="$BASE/cms.env"
NODE_DIR=/opt/node22
DB_NAME=unity_cms
DB_USER=cms

say()  { printf "\n\033[1m==> %s\033[0m\n" "$*"; }
warn() { printf "\033[33m!! %s\033[0m\n" "$*"; }

[ "$(id -u)" = 0 ] || { echo "Run as root"; exit 1; }
id medusa >/dev/null 2>&1 && [ -x "$NODE_DIR/bin/node" ] || { echo "Run deploy/vps/setup.sh (Medusa) first"; exit 1; }
if [ "$SKIP_DEPLOY" = 1 ]; then
  [ -e "$BASE/current" ] || { echo "SKIP_DEPLOY=1 needs a finished build ($BASE/current). Run without it."; exit 1; }
  NEED_GB=1
else
  NEED_GB=5
fi
FREE_GB=$(df -BG --output=avail / | tail -1 | tr -dc 0-9)
[ "$FREE_GB" -ge "$NEED_GB" ] || { echo "Only ${FREE_GB} GB free on /. Need at least ${NEED_GB} GB."; exit 1; }

mkdir -p "$BASE/media"
chown -R medusa:medusa "$BASE"

# -------------------------------------------------------------- database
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

  # Reuse the storefront refresh secret the Medusa backend already shares with the storefront.
  SECRET=$(grep -E '^STOREFRONT_REVALIDATE_SECRET=' /srv/medusa/medusa.env 2>/dev/null | cut -d= -f2-)
  [ -n "$SECRET" ] || SECRET=$(openssl rand -hex 24)
  umask 077
  cat > "$ENV_FILE" <<EOF
NODE_ENV=production
DATABASE_URL=postgres://$DB_USER:$DB_PASS@127.0.0.1:5432/$DB_NAME
PAYLOAD_SECRET=$(openssl rand -hex 32)
PAYLOAD_PUBLIC_SERVER_URL=https://$DOMAIN
CORS_ORIGINS=$STOREFRONTS
STOREFRONT_REVALIDATE_SECRET=$SECRET
MEDIA_DIR=$BASE/media
NEXT_TELEMETRY_DISABLED=1
EOF
  umask 022
  chown medusa:medusa "$ENV_FILE"; chmod 600 "$ENV_FILE"
fi

# --------------------------------------------------------------- systemd
say "Installing systemd service"
cat > /etc/systemd/system/cms.service <<EOF
[Unit]
Description=Payload CMS
After=network.target postgresql.service
Wants=postgresql.service

[Service]
User=medusa
Group=medusa
WorkingDirectory=$BASE/current
EnvironmentFile=$ENV_FILE
Environment=PATH=$NODE_DIR/bin:/usr/bin:/bin
ExecStart=$NODE_DIR/bin/node node_modules/next/dist/bin/next start -p 3100 -H 127.0.0.1
Restart=always
RestartSec=5
MemoryMax=1500M
NoNewPrivileges=true
ProtectSystem=full
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable cms >/dev/null

# ---------------------------------------------------------------- deploy
curl -fsSL "$RAW/cms-deploy.sh" -o /usr/local/bin/cms-deploy
chmod 755 /usr/local/bin/cms-deploy
echo "$BRANCH" > "$BASE/branch"
if [ "$SKIP_DEPLOY" = 1 ]; then
  say "Using the existing build ($(readlink "$BASE/current"))"
  systemctl restart cms
  for i in $(seq 1 30); do curl -fsS -o /dev/null http://127.0.0.1:3100/api/sites && break; sleep 2; done
  curl -fsS -o /dev/null http://127.0.0.1:3100/api/sites || { journalctl -u cms -n 30 --no-pager; echo "The CMS does not answer on port 3100."; exit 1; }
else
  say "Installing deploy command and building (3-6 minutes)"
  BRANCH="$BRANCH" /usr/local/bin/cms-deploy
fi

# ----------------------------------------------------------------- nginx
CONF=/etc/nginx/conf.d/cms-$DOMAIN.conf
if [ ! -f "$CONF" ]; then
  say "Adding Nginx site $DOMAIN"
  cat > "$CONF" <<EOF
# Payload CMS. Managed by deploy/vps/cms-setup.sh
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;
    client_max_body_size 50m;

    location / {
        proxy_pass http://127.0.0.1:3100;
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
if nginx -t 2>/dev/null; then
  systemctl reload nginx
else
  warn "Nginx config test failed — removing the CMS site so other sites keep working"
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
  warn "$DOMAIN does not point to this server yet (DNS: ${DNS_IP:-none}). Add an A record, then re-run this script for SSL."
fi

# --------------------------------------------------------------- backups
say "Adding CMS to the daily backup"
cat > /usr/local/bin/cms-backup <<EOF
#!/usr/bin/env bash
set -euo pipefail
D=/var/backups/medusa; T=\$(date +%Y%m%d-%H%M)
mkdir -p "\$D"
sudo -u postgres pg_dump -Fc $DB_NAME > "\$D/cms-db-\$T.dump"
tar -czf "\$D/cms-media-\$T.tgz" -C $BASE media
find "\$D" -type f -name 'cms-*' -mtime +14 -delete
EOF
chmod 700 /usr/local/bin/cms-backup
echo "40 2 * * * root /usr/local/bin/cms-backup" > /etc/cron.d/cms-backup

# ----------------------------------------------- first admin + content
say "Content and admin user"
if [ "$(sudo -u postgres psql -d "$DB_NAME" -tAc "SELECT count(*) FROM users")" != 0 ]; then
  echo "An admin user already exists."
  SEED_ENV=""
else
  read -rp "CMS admin email: " ADMIN_EMAIL
  read -rsp "CMS admin password (min 8 chars, not shown): " ADMIN_PW; echo
  SEED_ENV="SEED_ADMIN_EMAIL=$ADMIN_EMAIL"
fi
sudo -u medusa -H env PATH="$NODE_DIR/bin:/usr/bin:/bin" ${SEED_ENV:+$SEED_ENV} SEED_ADMIN_PASSWORD="${ADMIN_PW:-}" \
  SEED_SITE="$SITE_KEY" STOREFRONT_URL="${STOREFRONTS%%,*}" \
  bash -c "set -a; . '$ENV_FILE'; set +a; cd '$BASE/current' && npx payload run src/seed/index.ts" 2>&1 | grep -E "Created|Seeded|ready|rror" || true
unset ADMIN_PW

SECRET=$(grep -E '^STOREFRONT_REVALIDATE_SECRET=' "$ENV_FILE" | cut -d= -f2-)
say "Done"
cat <<EOF
CMS admin:          https://$DOMAIN/admin
Logs:               journalctl -u cms -f
Redeploy:           cms-deploy
Backup now:         cms-backup

For the storefront on Vercel:
  CMS_URL=https://$DOMAIN
  (REVALIDATE_SECRET is already the same as the CMS's)
EOF
[ "$(grep -E '^STOREFRONT_REVALIDATE_SECRET=' /srv/medusa/medusa.env 2>/dev/null | cut -d= -f2-)" = "$SECRET" ] \
  || warn "The CMS refresh secret differs from Medusa's; set the storefront REVALIDATE_SECRET to the value in $ENV_FILE"
