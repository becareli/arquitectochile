#!/usr/bin/env bash
# Actualiza el portal con lo último de GitHub (como root):  bash /opt/portal/app/deploy/actualizar.sh
set -euo pipefail
export PATH="/opt/portal/node/bin:$PATH"
cd /opt/portal/app
sudo -u portal git pull --ff-only
sudo -u portal env PATH="$PATH" npm ci --no-audit --no-fund
sudo -u portal env PATH="$PATH" npm run build:vps
systemctl restart portal
sleep 4
if systemctl is-active --quiet portal; then echo "Listo: portal actualizado y funcionando."; else journalctl -u portal -n 40 --no-pager; exit 1; fi
