#!/usr/bin/env bash
# Publica todos los flujos de n8n que estén sin publicar y muestra el motivo si alguno falla.
# No importa ni cambia flujos: se puede correr las veces que haga falta.
set -uo pipefail
BASE=${BASE:-/opt/n8n}
DB="$BASE/.n8n/database.sqlite"
export PATH="$BASE/node/bin:$PATH"
run() { sudo -u n8n env $(grep -v '^#' "$BASE/.env" | xargs) PATH="$PATH" HOME="$BASE" "$@"; }
pendientes() {  # id<TAB>nombre de los flujos sin publicar (los archivados no cuentan)
  python3 - "$DB" <<'PY'
import sqlite3, sys
c = sqlite3.connect(sys.argv[1], timeout=30)
cols = {r[1] for r in c.execute("pragma table_info(workflow_entity)")}
arch = " and coalesce(isArchived, 0) = 0" if "isArchived" in cols else ""
for i, n in c.execute("select id, name from workflow_entity where activeVersionId is null" + arch + " order by name"):
    print(i, n, sep="\t")
PY
}
for vuelta in 1 2; do
  while IFS=$'\t' read -r id nombre; do
    [ -n "$id" ] || continue
    if SALIDA=$(run n8n publish:workflow --id="$id" </dev/null 2>&1); then echo "[OK] publicado $nombre"
    elif [ "$vuelta" = 2 ]; then echo "[!!] $nombre ($id):"; echo "$SALIDA" | tail -4 | sed 's/^/     /'; fi
  done < <(pendientes)
done
systemctl restart n8n
FALTAN=$(pendientes)
if [ -z "$FALTAN" ]; then echo "[OK] Todos los flujos están publicados."; else echo "[!!] Siguen sin publicar:"; echo "$FALTAN" | cut -f2 | sed 's/^/     /'; exit 1; fi
