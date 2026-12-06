#!/usr/bin/env bash
# Instala n8n + el cotizador de subdivisiones en el VPS (se corre UNA vez, como root).
#   curl -fsSL https://raw.githubusercontent.com/becareli/arquitectochile/main/deploy/n8n/instalar.sh | bash
# No toca el CRM ni el portal: usa su propio usuario (n8n), carpeta (/opt/n8n), Node y puerto (5678, solo local).
set -euo pipefail
RAW=https://raw.githubusercontent.com/becareli/arquitectochile/main/deploy
BASE=/opt/n8n
DOMINIO=n8n.arquitectochile.com
ok() { echo -e "\n\033[1;32m[OK] $*\033[0m"; }

[ "$(id -u)" = 0 ] || { echo "Ejecute como root."; exit 1; }
if ss -ltn | grep -q ':5678 ' && ! systemctl is-active --quiet n8n; then echo "El puerto 5678 ya está ocupado. Avise a Claude."; exit 1; fi

# 1. Usuario, carpetas y Python para el cotizador
id n8n &>/dev/null || useradd --system --home "$BASE" --shell /usr/sbin/nologin n8n
mkdir -p "$BASE"/{datos/subdivision,flujos} /opt/cotizador/fonts
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq && apt-get install -y -qq python3 python3-reportlab python3-qrcode curl build-essential >/dev/null
ok "Usuario 'n8n', carpetas, Python y herramientas de compilación listos"

# 2. Node 24 propio de n8n
# n8n 2.x exige Node 24: si hay otra versión, se reemplaza completa (incluye n8n)
if [ -x "$BASE/node/bin/node" ] && [ "$("$BASE/node/bin/node" -p "process.versions.node.split('.')[0]")" -lt 24 ]; then rm -rf "$BASE/node"; fi
if [ ! -x "$BASE/node/bin/node" ]; then
  cd /tmp
  F=$(curl -fsSL https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt | grep -E 'node-v.*-linux-x64\.tar\.xz$' | awk '{print $2}')
  curl -fsSLO "https://nodejs.org/dist/latest-v24.x/$F"
  curl -fsSL https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt | grep " $F\$" | sha256sum -c -
  mkdir -p "$BASE/node" && tar -xJf "$F" -C "$BASE/node" --strip-components=1 && rm -f "$F"
fi
export PATH="$BASE/node/bin:$PATH"
ok "Node $(node -v) en $BASE/node"

# 3. n8n (tarda 3 a 6 minutos)
[ -x "$BASE/node/bin/n8n" ] && n8n --version >/dev/null 2>&1 || npm install -g --loglevel=error n8n@latest
ok "n8n $(n8n --version) instalado"

# 4. Cotizador (sin la firma: esa se copia aparte desde su computador)
for f in cotizador.py logo.png ejemplo_rucalin.json fonts/Inter-Regular.ttf fonts/Inter-SemiBold.ttf fonts/Inter-Bold.ttf fonts/Inter-ExtraBold.ttf; do
  curl -fsSL "$RAW/cotizador/$f" -o "/opt/cotizador/$f"
done
python3 /opt/cotizador/cotizador.py /opt/cotizador/ejemplo_rucalin.json /tmp/prueba-cotizador.pdf --uf 40000 >/dev/null
ok "Cotizador probado: /tmp/prueba-cotizador.pdf"

# 5. Configuración (.env); la clave de cifrado se genera aquí y no sale del servidor
if [ ! -f "$BASE/.env" ]; then
cat > "$BASE/.env" <<CONF
N8N_HOST=$DOMINIO
N8N_PROTOCOL=https
N8N_PORT=5678
N8N_LISTEN_ADDRESS=127.0.0.1
WEBHOOK_URL=https://$DOMINIO/
N8N_EDITOR_BASE_URL=https://$DOMINIO/
GENERIC_TIMEZONE=America/Santiago
TZ=America/Santiago
N8N_ENCRYPTION_KEY=$(openssl rand -hex 32)
N8N_USER_FOLDER=$BASE
N8N_RESTRICT_FILE_ACCESS_TO=$BASE/datos
NODES_EXCLUDE=[]
N8N_DIAGNOSTICS_ENABLED=false
N8N_PERSONALIZATION_ENABLED=false
N8N_RUNNERS_ENABLED=true
EXECUTIONS_DATA_PRUNE=true
EXECUTIONS_DATA_MAX_AGE=336
CONF
chmod 600 "$BASE/.env"
fi
chown -R n8n:n8n "$BASE"
ok "Configuración en $BASE/.env"

# 6. Flujos de la subdivisión (se importan inactivos)
for f in 1-diagnostico.json 2-aprobar-y-verificar.json 3-seguimiento.json 4-guia.json 5-modificar-rechazar.json; do curl -fsSL "$RAW/n8n/flujos/$f" -o "$BASE/flujos/$f"; done
chown -R n8n:n8n "$BASE/flujos"
sudo -u n8n env $(grep -v '^#' "$BASE/.env" | xargs) PATH="$PATH" HOME="$BASE" n8n import:workflow --separate --input="$BASE/flujos" && ok "Flujos importados" || echo "[!!] No se importaron los flujos"

# 7. Servicio
cat > /etc/systemd/system/n8n.service <<UNIT
[Unit]
Description=n8n (ArquitectoChile)
After=network.target
[Service]
User=n8n
EnvironmentFile=$BASE/.env
Environment=HOME=$BASE
Environment=PATH=$BASE/node/bin:/usr/bin:/bin
WorkingDirectory=$BASE
ExecStart=$BASE/node/bin/n8n start
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable n8n && systemctl restart n8n
for i in $(seq 1 30); do curl -fs http://127.0.0.1:5678/healthz >/dev/null && break; sleep 3; done
curl -fs http://127.0.0.1:5678/healthz >/dev/null && ok "Servicio n8n activo" || echo "[!!] n8n no responde: journalctl -u n8n -n 30"

# 8. HTTPS con Caddy (agrega un bloque; no cambia los del CRM ni del portal)
if ! grep -q "$DOMINIO" /etc/caddy/Caddyfile; then
  cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.antes-de-n8n
  cat >> /etc/caddy/Caddyfile <<CADDY

# --- n8n ArquitectoChile (agregado por deploy/n8n/instalar.sh) ---
$DOMINIO {
	encode gzip
	request_body {
		max_size 60MB
	}
	reverse_proxy 127.0.0.1:5678
}
# --- fin n8n ---
CADDY
  caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null && systemctl reload caddy
fi
ok "Listo: abra https://$DOMINIO y cree su usuario de n8n"
echo "Falta copiar la firma desde su computador (PowerShell):"
echo "  scp -i \$env:USERPROFILE\\.ssh\\crm_servidor \$env:USERPROFILE\\Downloads\\rubrica.png root@217.77.2.110:/opt/cotizador/"
