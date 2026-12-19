// Vercel Function: recibe los leads de la página antigua contacto.html (POST /api/lead).
// Antes reenviaba a un servidor de desarrollo de Replit (solo funcionaba con Replit abierto).
// Ahora: 1) guarda el lead en la cabina del VPS (portal.arquitectochile.com) y
//        2) avisa por correo a contacto@ (así no se pierde aunque el VPS esté caído).
// Variables de entorno en Vercel (las mismas que usa api/formulario.js):
//   LEADS_INTAKE_KEY, PORTAL_URL (opcional), SMTP_USER, SMTP_PASS, CONTACT_TO (opcional)
import nodemailer from "nodemailer";

const limpiar = (v, max = 2000) => String(v ?? "").trim().slice(0, max);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST", "OPTIONS"]);
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

  // Trampa para robots: si viene lleno, responde OK sin guardar nada.
  if (limpiar(body.honeypot)) return res.status(200).json({ success: true });

  const d = {
    nombre: limpiar(body.nombre, 200),
    email: limpiar(body.email, 200),
    telefono: limpiar(body.telefono, 60),
    comuna: limpiar(body.comuna, 100),
    proyecto: limpiar(body.tipo_proyecto || body.service, 200) || "General",
    etapa: limpiar(body.etapa, 100),
    presupuesto: limpiar(body.presupuesto, 100),
    mensaje: limpiar(body.mensaje),
    direccion: limpiar(body.direccion, 300),
    rol: limpiar(body.rol, 50),
    branch: limpiar(body.branch, 50),
  };
  if (!d.nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) {
    return res.status(400).json({ error: "Faltan datos obligatorios" });
  }

  const detalle = [
    d.branch && `Rama: ${d.branch}`,
    d.etapa && `Etapa: ${d.etapa}`,
    d.presupuesto && `Presupuesto: ${d.presupuesto}`,
    d.rol && `Rol: ${d.rol}`,
    d.mensaje,
  ].filter(Boolean).join("\n");

  const tareas = [];
  const canales = [];

  // 1) Cabina del VPS (misma puerta que usa api/formulario.js)
  if (process.env.LEADS_INTAKE_KEY) {
    canales.push("cabina");
    tareas.push(
      fetch(`${process.env.PORTAL_URL || "https://portal.arquitectochile.com"}/api/office/intake/lead`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-intake-key": process.env.LEADS_INTAKE_KEY },
        body: JSON.stringify({
          name: d.nombre, email: d.email, phone: d.telefono, comuna: d.comuna || undefined,
          helpType: d.proyecto, message: detalle || undefined, source: "Web · contacto (página antigua)",
          address: d.direccion || undefined,
        }),
        signal: AbortSignal.timeout(5000),
      }).then((r) => { if (!r.ok) throw new Error(`cabina respondió ${r.status}`); }),
    );
  }

  // 2) Aviso por correo (respaldo)
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const filas = [["Nombre", d.nombre], ["Correo", d.email], ["Teléfono", d.telefono], ["Comuna", d.comuna], ["Proyecto", d.proyecto], ["Dirección", d.direccion], ["Detalle", detalle]]
      .filter(([, v]) => v)
      .map(([k, v]) => `<tr><td style="padding:6px 10px;color:#64748b;vertical-align:top">${k}</td><td style="padding:6px 10px;color:#0f172a">${esc(v).replace(/\n/g, "<br>")}</td></tr>`)
      .join("");
    const tel = d.telefono.replace(/[^\d]/g, "");
    const transporter = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
    canales.push("correo");
    tareas.push(
      transporter.sendMail({
        from: `"ArquitectoChile.com" <${process.env.SMTP_USER}>`,
        to: process.env.CONTACT_TO || "contacto@arquitectochile.com",
        replyTo: d.email,
        subject: `Nuevo lead (contacto antiguo): ${d.nombre} · ${d.proyecto}`,
        html: `<div style="font-family:Arial,sans-serif;font-size:14px"><h2 style="color:#0f172a">Nuevo lead desde la página antigua de contacto</h2><table style="border-collapse:collapse">${filas}</table><p>${tel ? `<a href="https://wa.me/${tel}">Responder por WhatsApp</a> · ` : ""}Responde a este correo para escribirle a ${esc(d.nombre)}.</p></div>`,
      }),
    );
  }

  const resultados = await Promise.allSettled(tareas);
  resultados.forEach((r) => r.status === "rejected" && console.error("lead:", r.reason?.message));
  // Si todo falló (o no hay nada configurado), avisamos error para que el cliente no crea que quedó guardado.
  if (!resultados.some((r) => r.status === "fulfilled")) {
    return res.status(502).json({ error: "No se pudo registrar el lead" });
  }
  const estado = Object.fromEntries(canales.map((c, i) => [c, resultados[i].status === "fulfilled" ? "ok" : "falló"]));
  return res.status(200).json({ success: true, canales: estado });
}
