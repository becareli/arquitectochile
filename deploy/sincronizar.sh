#!/usr/bin/env bash
# Pone la base del portal al día con el código SIN borrar nada (reemplaza a "drizzle-kit push").
#   bash /opt/portal/app/deploy/sincronizar.sh
set -euo pipefail
cd /opt/portal/app
export PATH="/opt/portal/node/bin:$PATH"
REAL=$(grep '^DATABASE_URL=' /opt/portal/.env | tail -1 | cut -d= -f2- | tr -d "'\"")
TMP=${REAL%/*}/portal_tmp
sudo -u postgres psql -q -c "drop database if exists portal_tmp" -c "create database portal_tmp owner portal"
# Esquema completo del código en una base vacía (sin preguntas: no hay datos que perder)
sudo -u portal env PATH="$PATH" DATABASE_URL="$TMP" npx drizzle-kit push --force >/dev/null
sudo -u portal env PATH="$PATH" node deploy/sincronizar.mjs "$REAL" "$TMP"
sudo -u postgres psql -q -c "drop database portal_tmp"
