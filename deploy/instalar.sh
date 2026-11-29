#!/usr/bin/env bash
# Instalación inicial del portal en el VPS (se corre UNA vez, como root).
#   bash instalar.sh
# No toca el CRM de WhatsApp: usa su propio usuario, carpeta (/opt/portal), Node y puerto (5100).
set -euo pipefail
REPO=https://github.com/becareli/arquitectochile.git
BRANCH=${BRANCH:-portal-v1}
BASE=/opt/portal
ok() { echo -e "\n\033[1;32m✔ $*\033[0m"; }

[ "$(id -u)" = 0 ] || { echo "Ejecute como root."; exit 1; }
if ss -ltn | grep -q ':5100 '; then echo "El puerto 5100 ya está ocupado. Avise a Claude antes de seguir."; exit 1; fi

# 1. Usuario y carpetas
id portal &>/dev/null || useradd --system --home "$BASE" --shell /usr/sbin/nologin portal
mkdir -p "$BASE"/{archivos,respaldos}
ok "Usuario 'portal' y carpetas listos"

# 2. Node 22 propio del portal (no se mezcla con el del CRM)
if [ ! -x "$BASE/node/bin/node" ]; then
  cd /tmp
  F=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | grep -E 'node-v.*-linux-x64\.tar\.xz$' | awk '{print $2}')
  curl -fsSLO "https://nodejs.org/dist/latest-v22.x/$F"
  curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | grep " $F\$" | sha256sum -c -
  mkdir -p "$BASE/node" && tar -xJf "$F" -C "$BASE/node" --strip-components=1 && rm -f "$F"
fi
export PATH="$BASE/node/bin:$PATH"
ok "Node $(node -v) instalado en $BASE/node"

# 3. Código
command -v git >/dev/null || apt-get install -y git
if [ ! -d "$BASE/app/.git" ]; then git clone --branch "$BRANCH" "$REPO" "$BASE/app"; fi
ok "Código descargado (rama $BRANCH)"

# 4. Claves (.env): se generan las secretas; el resto lo completa usted
if [ ! -f "$BASE/.env" ]; then
  cp "$BASE/app/deploy/env.ejemplo" "$BASE/.env"
  for k in SESSION_SECRET CSRF_SECRET FILES_SIGNING_SECRET OFFICE_CRON_SECRET WEBHOOK_SECRET N8N_WEBHOOK_TOKEN MAKE_WEBHOOK_TOKEN WEBHOOK_AUTH_TOKEN; do
    sed -i "s|^$k=\$|$k=$(openssl rand -hex 32)|" "$BASE/.env"
  done
fi
chown -R portal:portal "$BASE"
chown root:portal "$BASE/.env"; chmod 640 "$BASE/.env"
ok "Archivo de claves listo en $BASE/.env"

# 5. Compilar
cd "$BASE/app"
sudo -u portal env PATH="$PATH" npm ci --no-audit --no-fund
sudo -u portal env PATH="$PATH" npm run build:vps
ok "Portal compilado"

# 6. Servicio + respaldo diario
cp deploy/portal.service deploy/portal-respaldo.service deploy/portal-respaldo.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable portal portal-respaldo.timer
systemctl enable --now portal-respaldo.timer
ok "Servicio y respaldo diario registrados"

# 7. Caddy (HTTPS): agrega el bloque del portal SIN tocar el del CRM; si algo falla, se revierte
CF=/etc/caddy/Caddyfile
[ -f "$CF" ] || { echo "No encontré $CF (¿dónde está la configuración de Caddy del CRM?). Avise a Claude."; exit 1; }
if ! grep -q "portal.arquitectochile.com" "$CF"; then
  cp "$CF" "$CF.antes-del-portal"
  cat deploy/Caddyfile.portal >> "$CF"
  if caddy validate --config "$CF" --adapter caddyfile >/dev/null 2>&1; then
    systemctl reload caddy
    ok "Caddy actualizado (copia previa: $CF.antes-del-portal)"
  else
    cp "$CF.antes-del-portal" "$CF"
    echo "La configuración de Caddy no pasó la validación; se dejó como estaba. Avise a Claude."
    exit 1
  fi
fi

echo -e "\nFALTA: completar las claves con  nano $BASE/.env  y luego:  systemctl restart portal"
