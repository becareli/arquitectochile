#!/usr/bin/env bash
# Una sola vez: crea la ficha pendiente de quienes postularon antes de este cambio (desde los leads).
# No modifica fichas existentes ni borra nada.
#   bash /opt/portal/app/deploy/postulantes.sh
set -euo pipefail
URL=${DATABASE_URL:-$(grep '^DATABASE_URL=' /opt/portal/.env | tail -1 | cut -d= -f2- | tr -d "'\"")}
psql "$URL" -v ON_ERROR_STOP=1 <<'SQL'
insert into collaborators (name, email, phone, specialty, experience, location, description, active)
select distinct on (lower(trim(email)))
  name, lower(trim(email)), nullif(phone, ''),
  coalesce(substring(message from 'Especialidad[^:\n]*: ([^\n]+)'), 'Por definir'),
  0,
  coalesce(substring(message from 'Comunas[^:\n]*: ([^\n]+)'), 'Por definir'),
  'Postulación web (' || to_char(created_at, 'DD-MM-YYYY') || ')' || E'\n' || coalesce(message, ''),
  false
from leads
where source = 'Web · Postulación de colaborador' and coalesce(trim(email), '') <> ''
order by lower(trim(email)), created_at desc
on conflict (email) do nothing;
SQL
