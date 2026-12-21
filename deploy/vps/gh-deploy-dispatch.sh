#!/usr/bin/env bash
# The only thing the GitHub Actions deploy key may run on this server.
# authorized_keys forces this script; the job name comes in SSH_ORIGINAL_COMMAND.
# Installed by gh-deploy-setup.sh as /usr/local/bin/gh-deploy-dispatch.
set -uo pipefail
LOG=/var/log/gh-deploy.log
exec 9>/run/gh-deploy.lock
flock -w 1800 9 || { echo "Another deploy is still running"; exit 1; }

run() {
  local name=$1; shift
  echo "=== $(date -Is) $name" >> "$LOG"
  if "$@" >> "$LOG" 2>&1; then echo "OK $name"; tail -n 3 "$LOG"; else echo "FAILED $name"; tail -n 25 "$LOG"; exit 1; fi
}

case "${SSH_ORIGINAL_COMMAND:-}" in
  cms) run cms /usr/local/bin/cms-deploy ;;
  medusa) run medusa /usr/local/bin/medusa-deploy ;;
  cms-seed)
    run cms-seed sudo -u medusa -H env PATH=/opt/node22/bin:/usr/bin:/bin bash -c \
      'set -a; . /srv/cms/cms.env; set +a; cd /srv/cms/current && npx payload run src/seed/index.ts' ;;
  status)
    for s in nginx medusa cms postgresql redis-server mysql; do printf '%s=%s ' "$s" "$(systemctl is-active "$s")"; done; echo
    df -h / | tail -1
    uptime ;;
  *) echo "Not allowed: ${SSH_ORIGINAL_COMMAND:-<none>}"; exit 1 ;;
esac
