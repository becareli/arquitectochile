#!/usr/bin/env bash
# Actualiza los flujos instalados con la versión del repositorio (conserva credenciales e IDs).
set -euo pipefail
BASE=/opt/n8n
RAW=${RAW:-https://raw.githubusercontent.com/becareli/arquitectochile/main/deploy}
TMP=$(mktemp -d)
export PATH="$BASE/node/bin:$PATH"
run() { sudo -u n8n env $(grep -v '^#' "$BASE/.env" | xargs) PATH="$PATH" HOME="$BASE" "$@"; }
mkdir -p "$TMP/repo"
curl -fsSL "$RAW/n8n/sincronizar_flujos.py" -o "$TMP/sync.py"
for f in 1-diagnostico.json 2-aprobar-y-verificar.json 3-seguimiento.json 4-guia.json 5-modificar-rechazar.json; do
  curl -fsSL "$RAW/n8n/flujos/$f" -o "$TMP/repo/$f"
done
curl -fsSL "$RAW/cotizador/cotizador.py" -o /opt/cotizador/cotizador.py  # cotizador al día
chown -R n8n:n8n "$TMP"
run n8n export:workflow --all --separate --output="$TMP/out/" >/dev/null
python3 "$TMP/sync.py" "$TMP/repo" "$TMP"/out/*.json
chown -R n8n:n8n "$TMP"
run n8n import:workflow --separate --input="$TMP/out/" >/dev/null
rm -rf "$TMP"
systemctl restart n8n
echo "[OK] Flujos actualizados. Vuelva a publicarlos en n8n."
