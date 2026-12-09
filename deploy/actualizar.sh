#!/usr/bin/env bash
# Actualiza el portal con lo último de GitHub (como root):  bash /opt/portal/app/deploy/actualizar.sh
# Orden: bajar código → instalar → sincronizar la base → compilar → reiniciar. Un solo comando basta.
set -euo pipefail
export PATH="/opt/portal/node/bin:$PATH"
cd /opt/portal/app
sudo -u portal git pull --ff-only
sudo -u portal env PATH="$PATH" npm ci --no-audit --no-fund
# La base se pone al día DESPUÉS de bajar el código nuevo (agrega tablas y columnas, nunca borra)
bash /opt/portal/app/deploy/sincronizar.sh
sudo -u portal env PATH="$PATH" npm run build:vps
systemctl restart portal
sleep 4
if systemctl is-active --quiet portal; then echo "Listo: portal actualizado y funcionando."; else journalctl -u portal -n 40 --no-pager; exit 1; fi
