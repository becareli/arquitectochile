#!/usr/bin/env bash
# Aplica parche_flujos.py a los flujos ya instalados (conserva credenciales e IDs).
set -euo pipefail
BASE=/opt/n8n
RAW=${RAW:-https://raw.githubusercontent.com/becareli/arquitectochile/main/deploy}
TMP=$(mktemp -d); chown n8n:n8n "$TMP"
export PATH="$BASE/node/bin:$PATH"
run() { sudo -u n8n env $(grep -v '^#' "$BASE/.env" | xargs) PATH="$PATH" HOME="$BASE" "$@"; }
curl -fsSL "$RAW/n8n/parche_flujos.py" -o "$TMP/parche.py"
run n8n export:workflow --all --separate --output="$TMP/out/" >/dev/null
python3 "$TMP/parche.py" "$TMP"/out/*.json
chown -R n8n:n8n "$TMP"
run n8n import:workflow --separate --input="$TMP/out/" >/dev/null
rm -rf "$TMP"
systemctl restart n8n
echo "[OK] Flujos actualizados. Vuelva a publicarlos en n8n."
