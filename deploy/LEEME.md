# Portal y Oficina digital en el VPS Contabo

```
Visitante ──► arquitectochile.com (Vercel, gratis) ──puente /api/portal, /api/office──►
          portal.arquitectochile.com (VPS: Caddy HTTPS ► servicio "portal", puerto 5100)
                     │                          │
               PostgreSQL en el mismo VPS     /opt/portal/archivos (planos, CV, boletas)
                                        + respaldo diario 03:30 (14 días)
El CRM de WhatsApp (crm.arquitectochile.com) sigue aparte, sin cambios.
```

## Instalación (una sola vez)
1. **Cloudflare** → DNS → agregar registro `A`, nombre `portal`, IP `217.77.2.110`, nube **gris** (solo DNS), igual que `crm`.
2. **PowerShell**: `ssh -i $env:USERPROFILE\.ssh\crm_servidor root@217.77.2.110`
3. **Servidor**:
   ```
   curl -fsSL https://raw.githubusercontent.com/becareli/arquitectochile/portal-v1/deploy/instalar.sh -o instalar.sh && bash instalar.sh
   ```
   (5 a 10 min; cada etapa termina con ✔)
4. **Servidor**: `nano /opt/portal/.env` → copiar desde Replit (Secrets) `DATABASE_URL`, `ADMIN_PASSWORD`, `SMTP_*` y los opcionales. Guardar con Ctrl+O, Enter, Ctrl+X.
5. **Servidor** (agrega tablas y columnas nuevas SIN borrar nada; nunca usar `drizzle-kit push` con datos):
   ```
   bash /opt/portal/app/deploy/sincronizar.sh && bash /opt/portal/app/deploy/actualizar.sh
   ```
6. Abrir `https://portal.arquitectochile.com/api/office/me` → debe responder `{"error":...}` (no autorizado = funciona).
7. Recién ahí unir la rama `portal-v1` a `main` en GitHub: Vercel publica y el puente apunta al VPS.

## Día a día
- Actualizar tras cambios en GitHub: `bash /opt/portal/app/deploy/actualizar.sh` (ya incluye la sincronización de la base de datos, después de bajar el código nuevo)
- Estado: `systemctl is-active portal` · Registro: `journalctl -u portal --since "30 min ago" --no-pager`
- Respaldos: `/opt/portal/respaldos/`
- Volver atrás Caddy: `cp /etc/caddy/Caddyfile.antes-del-portal /etc/caddy/Caddyfile && systemctl reload caddy`
