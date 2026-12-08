#!/usr/bin/env bash
# Importa el tablero de Trello a la cabina (no borra nada; se puede repetir sin duplicar).
#   bash /opt/portal/app/deploy/trello/importar.sh
set -euo pipefail
cd /opt/portal/app
export PATH="/opt/portal/node/bin:$PATH"
DATABASE_URL=$(grep '^DATABASE_URL=' /opt/portal/.env | tail -1 | cut -d= -f2- | tr -d "'\"") node deploy/trello/importar.mjs
