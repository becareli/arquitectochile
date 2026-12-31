// Aviso inmediato por Telegram cuando entra (o se actualiza) un lead en la cabina.
// Claves en /opt/portal/.env del VPS:
//   TELEGRAM_BOT_TOKEN = token del bot (se crea con @BotFather)
//   TELEGRAM_CHAT_ID   = id numérico de la cuenta de Patricio
// Si faltan, no hace nada (no rompe la entrada de leads). Nunca lanza errores hacia afuera.

import { tipoDe } from "@shared/contactos";

interface LeadAviso {
  kind?: string | null;
  name: string;
  email?: string | null;
  phone?: string | null;
  comuna?: string | null;
  helpType?: string | null;
  source: string;
  address?: string | null;
  message?: string | null;
}

export const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] as string);

export function avisarLeadTelegram(lead: LeadAviso, repetido = false): void {
  const tel = (lead.phone ?? "").replace(/[^\d]/g, "");
  const linea = (k: string, v?: string | null) => (v && v.trim() ? `${k}: ${esc(v.trim().slice(0, 300))}` : null);
  const tipo = tipoDe(lead);
  const titulo = tipo === "colaborador" ? "👷 <b>Postulante a la red</b> · queda en Oficina"
    : tipo === "proveedor" ? "🧰 <b>Proveedor ofrece sus servicios</b> · queda en Oficina"
    : repetido ? "🔁 <b>Lead existente actualizado</b>" : "🔔 <b>Nuevo lead</b> · responder en menos de 5 minutos";
  const texto = [
    titulo,
    linea("Nombre", lead.name),
    linea("Servicio", lead.helpType),
    linea("Origen", lead.source),
    linea("Comuna", lead.comuna),
    linea("Dirección", lead.address),
    linea("Teléfono", lead.phone),
    linea("Correo", lead.email),
    lead.message ? `\n${esc(lead.message.trim().slice(0, 500))}` : null,
    tel ? `\n<a href="https://wa.me/${tel}">Escribir por WhatsApp</a>` : null,
    `<a href="https://arquitectochile.com/admin/portal">Abrir la cabina</a>`,
  ].filter(Boolean).join("\n");

  enviarTelegram(texto);
}

/** Envía un texto (HTML de Telegram) a Patricio. Sin claves no hace nada; nunca lanza errores. */
export function enviarTelegram(texto: string): void {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text: texto, parse_mode: "HTML", disable_web_page_preview: true }),
    signal: AbortSignal.timeout(5000),
  })
    .then((r) => { if (!r.ok) console.error("aviso telegram:", r.status); })
    .catch((e) => console.error("aviso telegram:", e?.message));
}
