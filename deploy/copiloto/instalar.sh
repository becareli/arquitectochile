#!/usr/bin/env bash
# Instala o actualiza el copiloto RAG del revisor en el VPS (se puede correr las veces que haga falta).
# Uso (desde su computador, con -t para que pueda escribir la clave de Gemini la primera vez):
#   ssh -t root@217.77.2.110 "curl -fsSL <RAW>/deploy/copiloto/instalar.sh | REF=<commit> bash"
# No toca el CRM, el portal ni n8n: corre en Docker, solo escucha en 127.0.0.1:8100 y Caddy le pone HTTPS.
set -euo pipefail
REF=${REF:-main}
DIR=/opt/copiloto
APP=$DIR/app
DOMINIO=revisor.arquitectochile.com
N8N=/opt/n8n
ok()   { echo -e "\033[1;32m[OK]\033[0m $*"; }
paso() { echo -e "\n\033[1;34m==> $*\033[0m"; }

[ "$(id -u)" = 0 ] || { echo "Ejecute como root."; exit 1; }

paso "1/7 Docker"
if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  apt-get update -qq
  apt-get install -y -qq docker.io docker-compose-v2 >/dev/null || curl -fsSL https://get.docker.com | sh
  systemctl enable --now docker
fi
ok "$(docker --version)"

paso "2/7 Código del copiloto (versión $REF)"
mkdir -p "$APP"
TMP=$(mktemp -d)
curl -fsSL "https://codeload.github.com/becareli/arquitectochile/tar.gz/$REF" | tar xz -C "$TMP"
SRC=$(find "$TMP" -maxdepth 3 -type d -path '*/deploy/copiloto' | head -1)
[ -n "$SRC" ] || { echo "No encontré deploy/copiloto en la versión $REF"; exit 1; }
# La firma no está en el repositorio: vive en /opt/cotizador y se copia al armar el copiloto
FIRMA=/opt/cotizador/rubrica.png
[ -f "$FIRMA" ] || { [ -f "$APP/servicio/recursos/rubrica.png" ] && mkdir -p /opt/cotizador && cp "$APP/servicio/recursos/rubrica.png" "$FIRMA"; } || true
rm -rf "$APP/servicio" "$APP/src" "$APP/corpus"
cp -r "$SRC/." "$APP/"
if [ -f "$FIRMA" ]; then install -m 644 "$FIRMA" "$APP/servicio/recursos/rubrica.png"; else echo "[!!] Falta $FIRMA: los presupuestos del revisor saldrán sin firma"; fi
rm -rf "$TMP"
ok "Código en $APP"

paso "3/7 Claves (solo en este servidor)"
NUEVA_CLAVE=0
if [ ! -f "$APP/.env" ]; then
  read -rsp "Pegue su clave de Gemini (no se verá en pantalla) y presione Enter: " GEMINI </dev/tty; echo
  [ -n "$GEMINI" ] || { echo "No se ingresó la clave de Gemini."; exit 1; }
  CLAVE=$(openssl rand -hex 24)
  umask 077
  printf 'GEMINI_API_KEY=%s\nCOPILOTO_API_KEY=%s\n' "$GEMINI" "$CLAVE" > "$APP/.env"
  NUEVA_CLAVE=1
fi
chmod 600 "$APP/.env"
ok "Claves guardadas en $APP/.env (permiso 600)"

paso "4/7 Levantar el copiloto con Docker"
cd "$APP"
docker compose up -d --build
for i in $(seq 1 40); do
  if curl -fsS http://127.0.0.1:8100/salud >/dev/null 2>&1; then break; fi
  sleep 3
done
curl -fsS http://127.0.0.1:8100/salud && echo && ok "Copiloto vivo en 127.0.0.1:8100 (se reinicia solo si el VPS se reinicia)"

paso "5/7 HTTPS con Caddy ($DOMINIO)"
if ! grep -q "$DOMINIO" /etc/caddy/Caddyfile; then
  cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.antes-del-copiloto
  cat >> /etc/caddy/Caddyfile <<CADDY

# --- Copiloto RAG del revisor (agregado por deploy/copiloto/instalar.sh) ---
$DOMINIO {
	encode gzip
	reverse_proxy 127.0.0.1:8100
}
CADDY
  caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null && systemctl reload caddy
fi
ok "Caddy atiende https://$DOMINIO"

paso "6/7 Clave del copiloto como credencial de n8n"
if [ "$NUEVA_CLAVE" = 1 ] && [ -d "$N8N" ]; then
  export PATH="$N8N/node/bin:$PATH"
  CLAVE=$(grep '^COPILOTO_API_KEY=' "$APP/.env" | cut -d= -f2)
  CRED=$(mktemp)
  cat > "$CRED" <<JSON
[{"id":"copilotoRevisor01","name":"Copiloto revisor (X-API-Key)","type":"httpHeaderAuth","data":{"name":"X-API-Key","value":"$CLAVE"}}]
JSON
  chown n8n:n8n "$CRED"
  sudo -u n8n env $(grep -v '^#' "$N8N/.env" | xargs) PATH="$PATH" HOME="$N8N" n8n import:credentials --input="$CRED" >/dev/null
  rm -f "$CRED"
  systemctl restart n8n
  ok "Credencial 'Copiloto revisor (X-API-Key)' creada en n8n"
else
  ok "La credencial de n8n ya existía (no se cambió la clave)"
fi

paso "7/7 Flujos de n8n del revisor (presupuesto, aprobación y vigilancia)"
if [ -d "$N8N" ]; then
  curl -fsSL "https://raw.githubusercontent.com/becareli/arquitectochile/$REF/deploy/n8n/actualizar-flujos.sh" \
    | RAW="https://raw.githubusercontent.com/becareli/arquitectochile/$REF/deploy" bash
fi

echo -e "\n\033[1;32m✔ Copiloto instalado.\033[0m Prueba: curl https://$DOMINIO/salud"
