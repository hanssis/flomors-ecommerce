#!/usr/bin/env bash
# One-time: let GitHub Actions deploy to this server with a key that can only
# run gh-deploy-dispatch (deploy CMS / Medusa, seed CMS, status) — no shell.
#   curl -fsSL https://raw.githubusercontent.com/hanssis/flomors-ecommerce/main/deploy/vps/gh-deploy-setup.sh | bash
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run as root"; exit 1; }
RAW="${RAW:-https://raw.githubusercontent.com/hanssis/flomors-ecommerce/main/deploy/vps}"
IP="${IP:-119.235.250.84}"

ROOTLOGIN=$(sshd -T 2>/dev/null | awk '/^permitrootlogin/{print $2}')
[ "$ROOTLOGIN" != "no" ] || { echo "sshd has PermitRootLogin no; key login for root is needed."; exit 1; }

curl -fsSL "$RAW/gh-deploy-dispatch.sh" -o /usr/local/bin/gh-deploy-dispatch
chmod 755 /usr/local/bin/gh-deploy-dispatch
touch /var/log/gh-deploy.log; chmod 600 /var/log/gh-deploy.log

KEY=/root/gh-deploy-key
rm -f "$KEY" "$KEY.pub"
ssh-keygen -q -t ed25519 -N "" -C github-actions-deploy -f "$KEY"
install -d -m 700 /root/.ssh
touch /root/.ssh/authorized_keys; chmod 600 /root/.ssh/authorized_keys
sed -i '/github-actions-deploy$/d' /root/.ssh/authorized_keys
echo "command=\"/usr/local/bin/gh-deploy-dispatch\",no-pty,no-port-forwarding,no-agent-forwarding,no-X11-forwarding $(cat "$KEY.pub")" >> /root/.ssh/authorized_keys
rm -f "$KEY.pub"
awk -v ip="$IP" '{print ip, $1, $2}' /etc/ssh/ssh_host_ed25519_key.pub > /root/gh-known-host
chmod 600 "$KEY" /root/gh-known-host

cat <<MSG

==> Deploy key ready. Now, on your Mac (a new local Terminal tab, not this server):

  1. ssh root@$IP cat $KEY | pbcopy
     GitHub > hanssis/flomors-ecommerce > Settings > Secrets and variables > Actions
     > New repository secret:  Name VPS_SSH_KEY,  Secret: paste

  2. ssh root@$IP cat /root/gh-known-host | pbcopy
     New repository secret:  Name (not needed any more: the host key is in the workflow)

  3. Back on this server, remove the copy of the key:
     shred -u $KEY /root/gh-known-host

MSG
