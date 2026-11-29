#!/usr/bin/env bash
# Respaldo diario de los archivos del portal (planos, CV, boletas). Guarda los últimos 14 días.
# La base de datos está en Neon, que tiene sus propios respaldos.
set -euo pipefail
DEST=/opt/portal/respaldos
mkdir -p "$DEST"
tar -czf "$DEST/archivos-$(date +%F).tar.gz" -C /opt/portal archivos
find "$DEST" -name 'archivos-*.tar.gz' -mtime +14 -delete
