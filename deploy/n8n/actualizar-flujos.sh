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
for f in 1-diagnostico.json 2-aprobar-y-verificar.json 3-seguimiento.json 4-guia.json 5-modificar-rechazar.json 6-revisor-lead.json 7-revisor-seguimiento.json 8-revisor-vigilar.json 9-revisor-presupuesto.json 10-revisor-decision.json 11-revisor-seguimiento-presupuesto.json 12-fusion-diagnostico.json 13-fusion-aprobar-y-verificar.json 14-fusion-seguimiento.json 15-fusion-guia.json 16-fusion-modificar-rechazar.json 17-vigilar-respuestas.json 18-regularizacion-diagnostico.json 19-regularizacion-aprobar-y-verificar.json 20-regularizacion-seguimiento.json 21-regularizacion-guia.json 22-regularizacion-modificar-rechazar.json 23-permiso-diagnostico.json 24-permiso-aprobar-y-verificar.json 25-permiso-seguimiento.json 26-permiso-modificar-rechazar.json; do
  curl -fsSL "$RAW/n8n/flujos/$f" -o "$TMP/repo/$f"
done
curl -fsSL "$RAW/cotizador/cotizador.py" -o /opt/cotizador/cotizador.py  # cotizador al día
curl -fsSL "$RAW/cotizador/cotizador_fusion.py" -o /opt/cotizador/cotizador_fusion.py  # cotizador de fusión
curl -fsSL "$RAW/cotizador/cotizador_regularizacion.py" -o /opt/cotizador/cotizador_regularizacion.py  # cotizador de regularización
curl -fsSL "$RAW/cotizador/regularizacion-portada.jpg" -o /opt/cotizador/regularizacion-portada.jpg  # dibujo del presupuesto
curl -fsSL "$RAW/cotizador/cotizador_permiso.py" -o /opt/cotizador/cotizador_permiso.py  # cotizador de permiso de edificación
curl -fsSL "$RAW/cotizador/permiso-portada.jpg" -o /opt/cotizador/permiso-portada.jpg
# La firma vive solo en este servidor: si falta en el cotizador, se toma la del copiloto
F=/opt/cotizador/rubrica.png; C=/opt/copiloto/app/servicio/recursos/rubrica.png
[ -f "$F" ] || { [ -f "$C" ] && install -m 644 "$C" "$F"; } || true
[ -f "$F" ] && echo "[OK] Firma encontrada" || echo "[!!] Falta la firma en $F: los presupuestos saldrán sin ella"
mkdir -p /opt/n8n/datos/fusion /opt/n8n/datos/regularizacion /opt/n8n/datos/permiso && chown n8n:n8n /opt/n8n/datos/fusion /opt/n8n/datos/regularizacion /opt/n8n/datos/permiso
chown -R n8n:n8n "$TMP"
run n8n export:workflow --all --separate --output="$TMP/out/" >/dev/null
N8N_DB="$BASE/.n8n/database.sqlite" python3 "$TMP/sync.py" "$TMP/repo" "$TMP"/out/*.json
# Sin la credencial de Turnstile los formularios se descartarían: avisar
python3 -c "import sqlite3,sys; n=sqlite3.connect('$BASE/.n8n/database.sqlite').execute(\"select count(*) from credentials_entity where type='httpCustomAuth'\").fetchone()[0]; print('[OK] Credencial Turnstile encontrada' if n else '[!!] Falta la credencial Turnstile (Custom Auth) en n8n')"
chown -R n8n:n8n "$TMP"
run n8n import:workflow --separate --input="$TMP/out/" >/dev/null
# El import deja los flujos sin publicar (los webhooks quedarían inactivos): publicarlos de nuevo
curl -fsSL "$RAW/n8n/publicar-flujos.sh" -o "$TMP/publicar.sh"
bash "$TMP/publicar.sh" || { rm -rf "$TMP"; echo "[!!] Hay flujos sin publicar: copie este mensaje completo"; exit 1; }
rm -rf "$TMP"
echo "[OK] Flujos actualizados."
