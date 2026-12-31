// Vercel Function: recibe los formularios por servicio (asesoría a domicilio, diseño, regularización,
// revisor independiente y colaboradores) y los envía por correo a contacto@.
// Usa las mismas variables de entorno que /api/contacto (SMTP_USER, SMTP_PASS, CONTACT_TO).
import nodemailer from "nodemailer";

const SERVICIOS = {
  "asesoria-domicilio": "Asesoría a domicilio",
  "diseno-arquitectura": "Diseño de arquitectura",
  regularizacion: "Regularización de inmuebles",
  "permiso-recepcion": "Permiso de edificación y recepción final",
  "plan-de-obra": "Plan de Obra",
  tasacion: "Tasación de vivienda",
  "revisor-independiente": "Revisor independiente",
  colaboradores: "Postulación de colaborador",
  "calculadora-uso-publico": "Informe de carga de ocupación (calculadora)",
};

const limpiar = (v, n = 3000) => String(v ?? "").trim().slice(0, n);
// Busca en TidyCal la reserva más reciente de este correo para traer teléfono, dirección y fecha
// de la visita (se preguntan al reservar y no se vuelven a pedir en el formulario).
async function buscarReserva(correo) {
  const token = process.env.TIDYCAL_TOKEN;
  if (!token) return null;
  try {
    const desde = new Date(Date.now() - 60 * 86400000).toISOString();
    const r = await fetch(`https://tidycal.com/api/bookings?order_by=${encodeURIComponent("created_at desc")}&starts_at=${encodeURIComponent(desde)}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) { console.error("TidyCal", r.status); return null; }
    const { data = [] } = await r.json();
    const b = data.find((x) => !x.cancelled_at && String(x.contact?.email || "").toLowerCase() === correo.toLowerCase());
    if (!b) return null;
    const resp = (re) => (b.questions || []).find((q) => re.test(q.question || ""))?.answer || "";
    const fecha = b.starts_at
      ? new Date(b.starts_at).toLocaleString("es-CL", { timeZone: "America/Santiago", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
      : "";
    return { telefono: String(resp(/tel[eé]fono|whatsapp|celular/i)), direccion: String(resp(/direcci[oó]n|comuna/i)), fecha };
  } catch (e) {
    console.error("TidyCal:", e?.message);
    return null;
  }
}

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  if (limpiar(body.empresa_web)) return res.status(200).json({ ok: true }); // trampa para robots

  const servicio = SERVICIOS[body.servicio];
  const nombre = limpiar(body.nombre, 200);
  const correo = limpiar(body.correo, 200);
  let telefono = limpiar(body.telefono, 60);
  if (!servicio || !nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    return res.status(400).json({ error: "Faltan datos obligatorios" });
  }

  const respuestas = (Array.isArray(body.respuestas) ? body.respuestas : [])
    .slice(0, 40)
    .map((r) => ({ p: limpiar(r?.p, 300), r: limpiar(r?.r) }))
    .filter((r) => r.p && r.r);
  const adjuntos = (Array.isArray(body.adjuntos) ? body.adjuntos : [])
    .filter((a) => a && typeof a.url === "string" && a.url.includes(".blob.vercel-storage.com/"))
    .slice(0, 16)
    .map((a) => ({ etiqueta: limpiar(a.etiqueta, 200), nombre: limpiar(a.nombre, 200), url: a.url }));
  const fallaron = Number(body.adjuntosFallaron) || 0;

  const reserva = await buscarReserva(correo);
  if (!telefono && reserva?.telefono) telefono = limpiar(reserva.telefono, 60);
  const direccion = limpiar(reserva?.direccion, 300);

  const fila = (k, v) =>
    `<tr><td style="padding:6px 10px;color:#5B6573;vertical-align:top">${esc(k)}</td><td style="padding:6px 10px;color:#1D2530">${esc(v).replace(/\n/g, "<br>")}</td></tr>`;
  const tel = telefono.replace(/[^\d]/g, "");
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px">
    <h2 style="color:#1D2530">Nueva solicitud web: ${esc(servicio)}</h2>
    <table style="border-collapse:collapse">${[["Nombre", nombre], ["Correo", correo], ["Teléfono / WhatsApp", telefono || "⚠ No lo encontré: búsquelo en la reserva de TidyCal"], ["Dirección", direccion], ["Visita agendada", reserva?.fecha], ...respuestas.map((x) => [x.p, x.r])]
      .filter(([, v]) => v)
      .map(([k, v]) => fila(k, v))
      .join("")}</table>
    ${adjuntos.length ? `<h3>Archivos adjuntos</h3><ul>${adjuntos.map((a) => `<li>${esc(a.etiqueta)}: <a href="${esc(a.url)}">${esc(a.nombre)}</a></li>`).join("")}</ul>` : ""}
    ${fallaron ? `<p style="color:#C2410C">El cliente intentó adjuntar ${fallaron} archivo(s) pero la subida falló. Pídalos por WhatsApp.</p>` : ""}
    <p>${tel ? `<a href="https://wa.me/${tel}">Responder por WhatsApp</a> · ` : ""}Responda a este correo para escribirle a ${esc(nombre)}.</p>
  </div>`;

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return res.status(500).json({ error: "Correo no configurado" });

  // 1) Aviso para usted: siempre a contacto@ (y copia a CONTACT_TO si es otra casilla).
  const OFICINA = "contacto@arquitectochile.com";
  const copia = (process.env.CONTACT_TO || "").trim();
  // 2) Acuse de recibo para el cliente, con la redacción y la firma habituales de Patricio.
  const PARA = {
    "asesoria-domicilio": "para realizar la Asesoría de Arquitectura a Domicilio",
    "diseno-arquitectura": "para el Diseño de Arquitectura de su proyecto",
    regularizacion: "para la Regularización de su inmueble",
    "permiso-recepcion": "para su Permiso de Edificación y Recepción Final",
    "plan-de-obra": "para el Plan de Obra de su casa",
    tasacion: "para la Tasación de la vivienda",
    "revisor-independiente": "para la Revisión Independiente de su proyecto",
    colaboradores: "de su postulación como colaborador",
  };
  // Informe PDF de la calculadora de uso público: se genera en el navegador y llega en base64.
  const esCalculadora = body.servicio === "calculadora-uso-publico";
  const pdfBase64 = esCalculadora && typeof body.pdf === "string" && body.pdf.length < 2_000_000 ? body.pdf : "";
  const adjuntoPdf = pdfBase64
    ? [{ filename: "Informe carga de ocupacion - ArquitectoChile.pdf", content: Buffer.from(pdfBase64, "base64"), contentType: "application/pdf" }]
    : [];
  const nombreServicio = body.servicio === "asesoria-domicilio" ? "Asesoría de Arquitectura a Domicilio" : servicio;
  const referencia = [direccion, telefono].filter(Boolean).join(" · ");
  const esRevisor = body.servicio === "revisor-independiente";
  // Solo se piden documentos si el cliente no adjuntó ninguno en el formulario
  const pideDocs = body.servicio !== "colaboradores" && !esCalculadora && adjuntos.length === 0;
  // Nombre con mayúscula inicial en el saludo ("claudia cea" → "Claudia Cea")
  const nombreSaludo = nombre.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  // En el asunto del cliente va solo la dirección del proyecto, nunca su teléfono
  const refCliente = (direccion || respuestas.find((x) => /direcci/i.test(x.p))?.r || "").slice(0, 120);
  const acuse = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1D2530;line-height:1.55">
    <p>Estimado(a) ${esc(nombreSaludo)}:</p>
    ${esCalculadora
      ? `<p>Junto con saludar, le adjunto el informe de carga de ocupación de su proyecto, calculado con la tabla del art. 4.2.4 de la OGUC. Puede reenviarlo a su mandante: explica el resultado y qué gana el proyecto con el informe favorable de un revisor independiente de arquitectura.</p><p>Si quiere que revise su expediente, responda este correo con el CIP y los planos, y le envío un presupuesto.</p>`
      : esRevisor
      ? `<p>Junto con saludar, le comunico que recibí su solicitud de revisión independiente de arquitectura${refCliente ? ` para el proyecto de ${esc(refCliente)}` : ""}. La revisaré personalmente y le enviaré un presupuesto dentro de 48 horas hábiles.</p>`
      : `<p>Junto con saludar, le comunico que recibí sus antecedentes ${esc(PARA[body.servicio] || "de " + servicio)}${refCliente ? ` (${esc(refCliente)})` : ""}. Le comento que los revisaré personalmente y le escribiré por WhatsApp o por correo lo más pronto posible.</p>`}
    ${reserva?.fecha ? `<p>Su visita quedó agendada para el <b>${esc(reserva.fecha)}</b>. Por separado le llegó la invitación de calendario: acéptela para que quede en su agenda.</p>` : ""}
    ${pideDocs && esRevisor ? `<p>Para preparar el presupuesto, le agradeceré responder este correo adjuntando el CIP y los planos del proyecto, y si los tiene, los permisos y recepciones anteriores.</p>` : ""}
    ${pideDocs && !esRevisor ? `<p>${reserva?.fecha ? "Idealmente, antes de la visita, si" : "Si"} usted tiene planos, certificados, informes previos, fotografías, croquis o cualquier tipo de dibujo, le agradeceré responder el presente correo y adjuntarlos, por favor.</p>` : ""}
    <p>Saludos cordiales.</p>
    <p style="margin-top:18px">--<br><b>Patricio Becar Elissegaray</b><br>Arquitecto U. de Chile · desde 1999<br><b>Revisor Independiente de Arquitectura</b> · MINVU N° 237-13<br>+56 9 7931 6827 · <a href="https://www.arquitectochile.com/" style="color:#1D2530">ArquitectoChile.com</a><br>Vicuña Mackenna Poniente N° 7735, Santiago, Chile<br>🎁 Descarga gratis mi e-book → <a href="https://arquitectochile.cl/ebook" style="color:#1D2530">arquitectochile.cl/ebook</a></p>
  </div>`;

  try {
    const transporter = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    await transporter.sendMail({
      from: `"Web ArquitectoChile" <${user}>`,
      to: OFICINA,
      ...(copia && copia.toLowerCase() !== OFICINA ? { cc: copia } : {}),
      replyTo: `"${nombre.replace(/"/g, "")}" <${correo}>`,
      subject: `🔔 Nuevo lead (${servicio}): ${nombre}${referencia ? ` · ${referencia}` : ""}`,
      html,
      attachments: adjuntoPdf,
    });

    // Lo que sigue no debe impedir que el cliente vea "Solicitud recibida".
    const tareas = [
      transporter.sendMail({
        from: `"Patricio Becar Elissegaray" <${user}>`,
        to: `"${nombre.replace(/"/g, "")}" <${correo}>`,
        replyTo: OFICINA,
        subject: esCalculadora
          ? `Su informe de carga de ocupación${respuestas.find((x) => /proyecto/i.test(x.p))?.r ? ` · ${respuestas.find((x) => /proyecto/i.test(x.p)).r}` : ""}`
          : `Recibí su solicitud de ${esRevisor ? "revisión independiente de arquitectura" : nombreServicio}${refCliente ? ` · ${refCliente}` : ""}`,
        html: acuse,
        attachments: adjuntoPdf,
      }),
    ];
    // Solicitud de revisor: n8n pide el borrador de presupuesto al copiloto y se lo envía a Patricio para aprobar o ajustar.
    if (esRevisor) {
      tareas.push(
        fetch("https://n8n.arquitectochile.com/webhook/revisor-presupuesto", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nombre, correo, telefono, respuestas, adjuntos }),
          signal: AbortSignal.timeout(5000),
        }).then((r) => { if (!r.ok) throw new Error(`n8n respondió ${r.status}`); }),
      );
    }
    // Regularización: n8n arma el borrador de presupuesto por tramo y se lo envía a Patricio para aprobar.
    if (body.servicio === "regularizacion" && process.env.LEADS_INTAKE_KEY) {
      tareas.push(
        fetch("https://n8n.arquitectochile.com/webhook/regularizacion", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-intake-key": process.env.LEADS_INTAKE_KEY },
          body: JSON.stringify({ nombre, correo, telefono, respuestas }),
          signal: AbortSignal.timeout(5000),
        }).then((r) => { if (!r.ok) throw new Error(`n8n respondió ${r.status}`); }),
      );
    }
    // Lead de la calculadora: n8n lo anota y le hace el seguimiento (busca el hilo de este correo en Gmail).
    if (esCalculadora) {
      tareas.push(
        fetch("https://n8n.arquitectochile.com/webhook/revisor-lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre, correo,
            proyecto: respuestas.find((x) => /proyecto/i.test(x.p))?.r || "",
            comuna: respuestas.find((x) => /comuna/i.test(x.p))?.r || "",
            resultado: respuestas.find((x) => /resultado/i.test(x.p))?.r || "",
          }),
          signal: AbortSignal.timeout(5000),
        }).then((r) => { if (!r.ok) throw new Error(`n8n respondió ${r.status}`); }),
      );
    }
    // 3) Lead al tablero de la cabina (portal en el VPS).
    if (process.env.LEADS_INTAKE_KEY) {
      const motivo = respuestas.find((x) => /motivo|área|etapa/i.test(x.p))?.r;
      const comuna = respuestas.find((x) => /comuna/i.test(x.p))?.r || direccion || undefined;
      tareas.push(
        fetch(`${process.env.PORTAL_URL || "https://portal.arquitectochile.com"}/api/office/intake/lead`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-intake-key": process.env.LEADS_INTAKE_KEY },
          body: JSON.stringify({
            name: nombre, email: correo, phone: telefono, comuna, helpType: motivo || servicio,
            message: [reserva?.fecha ? `Visita agendada: ${reserva.fecha}` : null, ...respuestas.map((x) => `${x.p}: ${x.r}`)].filter(Boolean).join("\n"),
            source: `Web · ${servicio}`, attachments: adjuntos,
            address: (direccion || respuestas.find((x) => /direcci/i.test(x.p))?.r || "").slice(0, 300) || undefined,
          }),
          signal: AbortSignal.timeout(5000),
        }).then((r) => { if (!r.ok) throw new Error(`cabina respondió ${r.status}`); }),
      );
    }
    const resultados = await Promise.allSettled(tareas);
    resultados.forEach((r) => r.status === "rejected" && console.error("tarea secundaria:", r.reason?.message));
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("sendMail error:", err?.message);
    return res.status(502).json({ error: "No se pudo enviar el correo" });
  }
}
