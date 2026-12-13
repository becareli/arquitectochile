#!/usr/bin/env bash
# Conecta n8n con la cabina (portal) y actualiza los flujos. Como root en el VPS:
#   curl -fsSL <RAW>/deploy/n8n/conectar-cabina.sh | REF=<commit> bash
# 1) Crea en n8n la credencial "Cabina (x-intake-key)" con la LEADS_INTAKE_KEY del portal (no se muestra).
# 2) Sincroniza los flujos del repositorio (incluye Revisor 6 · Seguimiento del presupuesto).
set -euo pipefail
REF=${REF:-main}
N8N=/opt/n8n
ENV_PORTAL=/opt/portal/.env
export PATH="$N8N/node/bin:$PATH"
DB="$N8N/.n8n/database.sqlite"

CLAVE=$(grep '^LEADS_INTAKE_KEY=' "$ENV_PORTAL" | cut -d= -f2- || true)
[ -n "$CLAVE" ] || { echo "[!!] Falta LEADS_INTAKE_KEY en $ENV_PORTAL"; exit 1; }
EXISTE=$(python3 -c "import sqlite3; print(sqlite3.connect('$DB').execute(\"select count(*) from credentials_entity where name='Cabina (x-intake-key)'\").fetchone()[0])")
if [ "$EXISTE" = 0 ]; then
  CRED=$(mktemp)
  printf '[{"id":"cabinaIntake01","name":"Cabina (x-intake-key)","type":"httpHeaderAuth","data":{"name":"x-intake-key","value":"%s"}}]' "$CLAVE" > "$CRED"
  chown n8n:n8n "$CRED"
  sudo -u n8n env $(grep -v '^#' "$N8N/.env" | xargs) PATH="$PATH" HOME="$N8N" n8n import:credentials --input="$CRED" >/dev/null
  rm -f "$CRED"
  echo "[OK] Credencial 'Cabina (x-intake-key)' creada en n8n"
else
  echo "[OK] La credencial de la cabina ya existía"
fi

curl -fsSL "https://raw.githubusercontent.com/becareli/arquitectochile/$REF/deploy/n8n/actualizar-flujos.sh" \
  | RAW="https://raw.githubusercontent.com/becareli/arquitectochile/$REF/deploy" bash
