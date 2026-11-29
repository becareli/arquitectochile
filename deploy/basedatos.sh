#!/usr/bin/env bash
# Base de datos PostgreSQL propia del portal, en el mismo VPS (solo escucha dentro del servidor).
#   bash basedatos.sh                 -> instala PostgreSQL, crea la base "portal" y escribe DATABASE_URL en /opt/portal/.env
#   bash basedatos.sh /root/r.sql     -> además carga un respaldo traído desde Replit
set -euo pipefail
ENV=/opt/portal/.env
ok() { echo -e "\n\033[1;32m✔ $*\033[0m"; }
[ "$(id -u)" = 0 ] || { echo "Ejecute como root."; exit 1; }

command -v psql >/dev/null || { apt-get update -qq && apt-get install -y -qq postgresql; }
systemctl enable --now postgresql
ok "PostgreSQL $(psql --version | awk '{print $3}') funcionando"

if ! sudo -u postgres psql -tAc "select 1 from pg_roles where rolname='portal'" | grep -q 1; then
  PASS=$(openssl rand -hex 24)
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "create role portal login password '$PASS'"
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "create database portal owner portal"
  sed -i '/^DATABASE_URL=/d' "$ENV"
  echo "DATABASE_URL=postgresql://portal:$PASS@127.0.0.1:5432/portal" >> "$ENV"
  ok "Base 'portal' creada y conectada en $ENV"
else
  ok "La base 'portal' ya existía"
fi

if [ -n "${1:-}" ]; then
  [ -f "$1" ] || { echo "No encuentro $1"; exit 1; }
  URL=$(grep '^DATABASE_URL=' "$ENV" | cut -d= -f2-)
  psql "$URL" -v ON_ERROR_STOP=0 -q -f "$1" 2>&1 | grep -v "already exists" | tail -20 || true
  ok "Respaldo de Replit cargado"
fi

# Respaldo diario de la base (junto al de archivos)
cat > /etc/cron.d/portal-basedatos <<'CRON'
15 3 * * * postgres pg_dump -Fc portal > /var/lib/postgresql/portal-$(date +\%u).dump
CRON
ok "Respaldo diario de la base: /var/lib/postgresql/portal-<día>.dump (7 días)"
