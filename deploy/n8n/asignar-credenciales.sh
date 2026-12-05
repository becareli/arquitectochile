#!/usr/bin/env bash
# Asigna las credenciales de Google (Gmail, Drive, Sheets) a todos los nodos de los flujos.
# Uso en el VPS:  curl -fsSL <RAW>/deploy/n8n/asignar-credenciales.sh | bash
set -euo pipefail
BASE=/opt/n8n
DB="$BASE/.n8n/database.sqlite"
TMP=$(mktemp -d)
export PATH="$BASE/node/bin:$PATH"
run() { sudo -u n8n env $(grep -v '^#' "$BASE/.env" | xargs) PATH="$PATH" HOME="$BASE" "$@"; }

chown n8n:n8n "$TMP"
run n8n export:workflow --all --separate --output="$TMP/" >/dev/null
python3 - "$DB" "$TMP" <<'PY'
import sqlite3, json, glob, sys
db, tmp = sys.argv[1], sys.argv[2]
cred = {t: (i, n) for i, n, t in sqlite3.connect(db).execute("select id,name,type from credentials_entity")}
need = {"n8n-nodes-base.gmail": "gmailOAuth2",
        "n8n-nodes-base.googleDrive": "googleDriveOAuth2Api",
        "n8n-nodes-base.googleSheets": "googleSheetsOAuth2Api"}
falta = [t for t in need.values() if t not in cred]
if falta: sys.exit("[!!] Faltan credenciales: " + ", ".join(falta))
total = 0
for f in glob.glob(tmp + "/*.json"):
    w = json.load(open(f))
    for n in w["nodes"]:
        t = need.get(n["type"])
        if t:
            n["credentials"] = {t: {"id": cred[t][0], "name": cred[t][1]}}
            total += 1
    json.dump(w, open(f, "w"))
print(f"[OK] Credenciales asignadas a {total} nodos")
PY
run n8n import:workflow --separate --input="$TMP/" >/dev/null
rm -rf "$TMP"
systemctl restart n8n
echo "[OK] Flujos actualizados. Recargue la página de n8n."
