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

## Reserva de $200.000 y comprobantes

1. **Presupuestos** (subdivisión, fusión y revisor): Reserva, Cuota 1, Cuota 2… La reserva se descuenta de la Cuota 1. El monto está en `cotizador.py` (`reserva_clp`), `pdf_presupuesto_revisor.py` (`RESERVA`), `construir_respuestas.py` y `server/reserva.ts`.
2. **El cliente responde el correo:** el flujo n8n «Oficina · Vigilar respuestas a presupuestos» lo detecta cada 10 minutos, avisa por Telegram y pasa la ficha a Negociación.
3. **Llega la transferencia:** en la cabina, ficha del lead > *Registrar reserva recibida*. Crea el cliente, el proyecto y sus cuotas, y envía el comprobante.
4. **Correo:** requiere `SMTP_HOST`, `SMTP_USER` y `SMTP_PASS` en `/opt/portal/.env`. Sin ellas el comprobante queda en el portal y se descarga desde la cabina, pero no sale por correo.

Orden para publicar: primero el portal (`actualizar.sh`), después n8n (`actualizar-flujos.sh`) y el copiloto (`copiloto/instalar.sh`).

## Presupuestos enviados (cabina → Presupuestos)

- Los de revisor, fusión y subdivisión entran solos al enviarse (con su PDF). Los hechos a mano se agregan en la cabina; cuando toca seguirlos aparecen en el briefing y llegan por Telegram desde las 9:00.
- Publicar: primero el portal (`actualizar.sh`) y después n8n (`actualizar-flujos.sh`).
- Si se regeneran los flujos 2, 10 o 13, volver a correr `python3 deploy/n8n/parche_presupuestos.py`.
