import crypto from "node:crypto";
import type { Express, RequestHandler } from "express";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { clientPayments, clientProjects, clientTimeline, clients, leads } from "@shared/schema";
import { tipoDe } from "@shared/contactos";
import { enviarTelegram, esc } from "./aviso-telegram";
import { assignProjectCode } from "./classification";
import { clp, comprobanteDePago } from "./comprobante";
import { ADMIN_NAME, recordLedger } from "./ledger";
import { newReferralCode, PORTAL_BASE_URL, postMessage } from "./portal";
import { onLeadChanged } from "./cabina";
import { marcarPresupuesto } from "./presupuestos";

/**
 * Del "acepto" al cliente dentro de su portal:
 *  1. n8n detecta que el cliente respondió el presupuesto -> /intake/respuesta -> Telegram + ficha en negociación.
 *  2. Patricio recibe los $200.000 y los registra desde la ficha del lead -> /leads/:id/reserva:
 *     crea (o activa) la cuenta del cliente, el proyecto y todas sus cuotas, y le envía el comprobante.
 */

export const RESERVA = 200_000;
const DAY = 86_400_000;
const SERVICIOS = ["subdivision", "fusion", "regularizacion", "permiso", "revisor", "otro"] as const;
type Servicio = (typeof SERVICIOS)[number];
const NOMBRE: Record<Servicio, string> = { subdivision: "Subdivisión de terreno", fusion: "Fusión de terrenos", regularizacion: "Regularización de inmueble", permiso: "Permiso de Edificación", revisor: "Revisión independiente de arquitectura", otro: "Proyecto" };
const LINEA: Record<Servicio, string> = { subdivision: "subdivision", fusion: "subdivision", regularizacion: "otro", permiso: "permiso", revisor: "revisor", otro: "otro" };

const pago = z.object({ clave: z.string().max(20), nombre: z.string().min(2).max(60), cuando: z.string().max(120), monto: z.number().int().positive() });
const pagosInput = z.array(pago).min(1).max(8);

const respuestaInput = z.object({
  servicio: z.enum(SERVICIOS),
  folio: z.string().min(1).max(60),
  nombre: z.string().max(200),
  email: z.string().email().max(200),
  telefono: z.string().max(60).default(""),
  direccion: z.string().max(300).default(""),
  comuna: z.string().max(200).default(""),
  respuesta: z.string().max(2000).default(""),
  total: z.number().int().positive().optional(),
  pagos: pagosInput.optional(),
});

const reservaInput = z.object({
  servicio: z.enum(SERVICIOS),
  folio: z.string().max(60).optional(),
  projectName: z.string().min(2).max(200),
  paidDate: z.coerce.date(),
  pagos: pagosInput,
});

function claveValida(given: string) {
  const key = process.env.LEADS_INTAKE_KEY;
  const a = Buffer.from(given), b = Buffer.from(key ?? "");
  return Boolean(key) && a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Etapas que ve el cliente en su portal, con días estimados desde la reserva (se ajustan en el panel). */
const ETAPAS: Record<Servicio, [titulo: string, detalle: string, dias: number, categoria: string][]> = {
  subdivision: [["Preparación del expediente", "Planos y documentos listos para ingresar.", 25, "design"], ["Ingreso a la DOM", "Presentamos el expediente en la Dirección de Obras.", 30, "permits"], ["Resolución de aprobación", "El plazo depende de la Dirección de Obras.", 140, "delivery"]],
  fusion: [["Preparación del expediente", "Planos y documentos listos para ingresar.", 20, "design"], ["Ingreso a la DOM", "Presentamos el expediente en la Dirección de Obras.", 25, "permits"], ["Resolución de fusión", "El plazo depende de la Dirección de Obras.", 135, "delivery"]],
  regularizacion: [["Levantamiento y planos", "Medimos lo construido y armamos el expediente.", 25, "design"], ["Ingreso a la DOM", "Presentamos el expediente en la Dirección de Obras.", 30, "permits"], ["Certificado de regularización", "El plazo depende de la Dirección de Obras.", 140, "delivery"]],
  permiso: [["Diseño de arquitectura", "Diseñamos su proyecto y lo ajustamos con usted.", 40, "design"], ["Ingreso a la DOM", "Presentamos la carpeta en la Dirección de Obras.", 50, "permits"], ["Aprobación", "El plazo depende de la Dirección de Obras.", 150, "delivery"]],
  revisor: [["Revisión del expediente", "Le entregamos todas las observaciones de una sola vez.", 16, "design"], ["Informe favorable", "Se emite una vez subsanadas las observaciones.", 30, "delivery"]],
  otro: [["Desarrollo del proyecto", "Le avisaremos cada avance.", 30, "design"], ["Entrega", "Entrega final de su proyecto.", 60, "delivery"]],
};

/** Días estimados de la Cuota 2 en adelante: los mismos de las etapas que las activan. */
const DIAS_CUOTAS: Record<Servicio, number[]> = { subdivision: [30, 140], fusion: [25, 135], regularizacion: [30, 140], permiso: [50, 150], revisor: [30], otro: [30, 60] };

/** Etapa del proyecto que activa el cobro de cada cuota (la Cuota 1 se cobra por fecha). */
function etapaDe(servicio: Servicio, clave: string): string | null {
  if (servicio === "subdivision" || servicio === "fusion" || servicio === "regularizacion" || servicio === "permiso") return clave === "cuota2" ? "dom" : clave === "cuota3" ? "aprobado" : null;
  if (servicio === "revisor") return clave === "cuota2" ? "ejecutado" : null;
  return null;
}

export function registerReservaRoutes(app: Express, isAdmin: RequestHandler) {
  // ---------- 1. El cliente respondió el presupuesto (lo avisa n8n) ----------
  app.post("/api/office/intake/respuesta", async (req, res) => {
    if (!claveValida(String(req.headers["x-intake-key"] ?? ""))) return res.status(401).json({ error: "No autorizado." });
    const parsed = respuestaInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Datos inválidos.", details: parsed.error.flatten() });
    const d = parsed.data;
    const correo = d.email.trim().toLowerCase();
    const presupuesto = { folio: d.folio, servicio: d.servicio, total: d.total ?? null, pagos: d.pagos ?? null };
    const nota = `— ${new Date().toLocaleDateString("es-CL", { timeZone: "America/Santiago" })} · respondió el presupuesto ${d.folio} —\n${d.respuesta || "(sin texto)"}`;
    const abiertos = await db.select().from(leads)
      .where(sql`lower(${leads.email}) = ${correo} and ${leads.status} not in ('ganado','perdido')`)
      .orderBy(desc(leads.createdAt)).limit(20);
    const prev = abiertos.find((l) => tipoDe(l) === "cliente");
    const datos = (prev?.conversionData ?? {}) as Record<string, unknown>;
    // n8n reintenta si no alcanzó a marcar la planilla: el mismo folio avisa una sola vez
    if ((datos.presupuesto as { folio?: string } | undefined)?.folio === d.folio) return res.json({ ok: true, id: prev!.id, repetido: true });
    const comun = { status: "negociacion", stageChangedAt: new Date(), lastActivity: new Date(), nextAction: `Contestar y pedir la reserva de ${clp(RESERVA)}`, conversionData: { ...datos, presupuesto } };
    const [lead] = prev
      ? await db.update(leads).set({ ...comun, message: [prev.message, nota].filter(Boolean).join("\n\n"), phone: prev.phone || d.telefono, calle: prev.calle || d.direccion || null, comuna: prev.comuna || d.comuna || null, ...(d.total ? { estimatedValue: String(d.total) } : {}) }).where(eq(leads.id, prev.id)).returning()
      : await db.insert(leads).values({ ...comun, name: d.nombre || correo, email: correo, phone: d.telefono, calle: d.direccion || null, comuna: d.comuna || null, helpType: NOMBRE[d.servicio], source: "Presupuesto", message: nota, estimatedValue: d.total ? String(d.total) : null }).returning();
    onLeadChanged(lead.id);
    await marcarPresupuesto(d.folio, "respondio");

    const primer = d.nombre.trim().split(/\s+/)[0] || "";
    const lugar = [d.direccion, d.comuna].filter(Boolean).join(", ");
    const conReserva = !d.pagos || d.pagos[0].clave === "reserva";
    const [primero, segundo] = d.pagos ?? [];
    enviarTelegram([
      "💬 <b>Respondió su presupuesto</b>",
      `<b>${esc(d.nombre || correo)}</b> · ${esc(NOMBRE[d.servicio])}`,
      lugar ? esc(lugar) : null,
      `Folio ${esc(d.folio)}${d.total ? ` · total ${clp(d.total)}` : ""}`,
      `\n«${esc(d.respuesta || "(sin texto)")}»\n`,
      primero ? `${esc(primero.nombre)}: <b>${clp(primero.monto)}</b>${segundo ? ` · luego ${esc(segundo.nombre)}: ${clp(segundo.monto)}` : ""}` : `Reserva: <b>${clp(RESERVA)}</b>`,
      conReserva ? `\nSi está aceptando, copie este mensaje para WhatsApp y agregue sus datos de transferencia:\n<pre>${esc(`Estimado/a ${primer}: junto con saludar, gracias por confiar en ArquitectoChile.com. Para apartar su cupo corresponde una reserva de ${clp(RESERVA)}, que ya está descontada de la Cuota 1. Cuando transfiera, envíeme por favor el comprobante por aquí. Apenas lo confirme, le envío el nuestro y el acceso a su portal de cliente.`)}</pre>` : null,
      d.telefono ? `Teléfono: ${esc(d.telefono)}` : null,
      `Correo: ${esc(correo)}`,
      `<a href="https://crm.arquitectochile.com/entrar">Abrir WhatsApp de empresa</a> · <a href="https://arquitectochile.com/admin/portal">Abrir la cabina</a>`,
    ].filter(Boolean).join("\n"));
    res.json({ ok: true, id: lead.id });
  });

  // ---------- 2. Llegó la reserva: cliente, proyecto, cuotas y comprobante en un solo paso ----------
  app.post("/api/office/admin/leads/:id/reserva", isAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const parsed = reservaInput.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: "Revise el nombre del proyecto, la fecha y los montos." });
    const d = parsed.data;
    if (d.paidDate.getTime() > Date.now() + DAY) return res.status(400).json({ error: "La fecha del pago no puede ser futura." });
    const total = d.pagos.reduce((t, p) => t + p.monto, 0);

    const r = await db.transaction(async (tx) => {
      // Bloquea la ficha: dos clics seguidos no crean dos proyectos
      const [lead] = await tx.select().from(leads).where(eq(leads.id, id)).for("update").limit(1);
      if (!lead) return { error: 404, msg: "Lead no encontrado." } as const;
      const datos = (lead.conversionData ?? {}) as Record<string, unknown>;
      if (datos.reservaProyectoId) return { error: 409, msg: "La reserva de este cliente ya está registrada." } as const;
      const email = lead.email.trim().toLowerCase();
      if (!z.string().email().safeParse(email).success) return { error: 400, msg: "Falta un correo válido en la ficha: es la llave de su portal." } as const;

      const [existe] = await tx.select().from(clients).where(eq(clients.email, email)).limit(1);
      const [client] = existe
        ? await tx.update(clients).set({ status: "active", phone: existe.phone || lead.phone || null }).where(eq(clients.id, existe.id)).returning()
        : await tx.insert(clients).values({ name: lead.name, email, phone: lead.phone || null, password: crypto.randomBytes(32).toString("hex"), status: "active", referralCode: newReferralCode() }).returning();

      // Presupuesto chico sin reserva (Recepción Final): lo recibido ya es la Cuota 1 y el resto se paga con el certificado
      const sinReserva = d.pagos[0].clave !== "reserva";
      const cuota1 = sinReserva ? undefined : d.pagos[1];
      const [project] = await tx.insert(clientProjects).values({
        clientId: client.id, name: d.projectName, description: d.folio ? `Presupuesto ${d.folio}` : null, status: "planning", progress: 0, startDate: d.paidDate,
        totalValue: String(total), address: [lead.calle, lead.numero].filter(Boolean).join(" ") || null, comuna: lead.comuna, serviceLine: LINEA[d.servicio], budgetApprovedAt: d.paidDate,
        ballOwner: cuota1 ? "cliente" : "oficina",
        nextStep: cuota1 ? `Completar la ${cuota1.nombre} (${clp(cuota1.monto)}) para comenzar el trabajo` : "Comenzamos a preparar su expediente",
        nextStepDate: cuota1 ? new Date(d.paidDate.getTime() + 5 * DAY) : null,
      }).returning();

      // Fechas estimadas: la Cuota 1 a 5 días; las ligadas a una etapa se fijan solas cuando el proyecto llega a ella
      const filas = await tx.insert(clientPayments).values(d.pagos.map((p, i) => ({
        projectId: project.id,
        description: p.cuando ? `${p.nombre} · ${p.cuando.charAt(0).toLowerCase()}${p.cuando.slice(1)}` : p.nombre,
        amount: String(p.monto),
        dueDate: i === 0 ? d.paidDate : new Date(d.paidDate.getTime() + (sinReserva ? DIAS_CUOTAS[d.servicio].at(-1) ?? 60 : i === 1 ? 5 : DIAS_CUOTAS[d.servicio][i - 2] ?? 60) * DAY),
        ...(i === 0 ? { status: "paid", paidDate: d.paidDate, paymentMethod: "transfer" } : { status: "pending", triggerStage: sinReserva && d.servicio === "permiso" ? "aprobado" : etapaDe(d.servicio, p.clave) }),
      }))).returning();
      const enDias = (n: number) => new Date(d.paidDate.getTime() + n * DAY);
      await tx.insert(clientTimeline).values([
        { projectId: project.id, title: `Recibimos su ${d.pagos[0].nombre.toLowerCase()}`, description: "Su cupo quedó apartado en nuestra agenda.", date: d.paidDate, status: "completed", category: "design" },
        { projectId: project.id, title: cuota1 ? `${cuota1.nombre} y antecedentes` : "Antecedentes", description: "Con el pago y sus documentos comenzamos el trabajo.", date: enDias(5), status: "current", category: "design" },
        ...ETAPAS[d.servicio].map(([title, description, dias, category]) => ({ projectId: project.id, title, description, date: enDias(dias), status: "upcoming", category })),
      ]);
      await tx.update(leads).set({ status: "ganado", stageChangedAt: new Date(), lastActivity: new Date(), estimatedValue: String(total), nextAction: cuota1 ? `Cobrar ${cuota1.nombre}: ${clp(cuota1.monto)}` : null, conversionData: { ...datos, reservaProyectoId: project.id } }).where(eq(leads.id, id));
      return { client, project, reservaId: filas.find((f) => f.status === "paid")!.id };
    });
    if ("error" in r) return res.status(r.error!).json({ error: r.msg });

    const { client, project, reservaId } = r;
    const code = await assignProjectCode(project.id, project.createdAt).catch(() => null);
    onLeadChanged(id);
    await marcarPresupuesto(d.folio, "aceptado");
    const pagado = d.pagos[0], cuota1 = d.pagos[1];
    await recordLedger({ projectId: project.id, action: `Registró ${pagado.nombre.toLowerCase()}`, role: "Aprobó", actorType: "admin", actorName: ADMIN_NAME, detail: `${clp(pagado.monto)} · total ${clp(total)}` });

    // El registro ya quedó guardado: si el correo falla, se avisa y se puede enviar a mano
    const siguiente = cuota1 ? `El siguiente paso es completar la ${cuota1.nombre}, de ${clp(cuota1.monto)}. Con ella comenzamos el trabajo.` : "Ya comenzamos a preparar su expediente.";
    let emailed = false;
    try {
      const comp = await comprobanteDePago(reservaId);
      ({ emailed } = await postMessage({
        clientId: client.id, projectId: project.id, kind: "receipt",
        subject: `Recibimos su ${pagado.nombre.toLowerCase()} · ${project.name}`,
        body: `Gracias por confiar en ArquitectoChile.com. Recibimos ${clp(pagado.monto)} por "${pagado.nombre}" y su cupo quedó apartado. Adjuntamos el comprobante.\n\n${siguiente}\n\nDesde hoy tiene su portal de cliente, con sus pagos, sus documentos y el avance de su proyecto. Entre con este mismo correo (${client.email}): con el botón de Google o pidiendo un enlace de acceso.`,
        attachments: comp ? [{ filename: comp.filename, content: comp.pdf, contentType: "application/pdf" }] : undefined,
      }));
    } catch (e) {
      console.error("reserva comprobante:", (e as Error).message);
    }
    enviarTelegram(`💰 <b>${esc(pagado.nombre)} registrada: ${clp(pagado.monto)}</b>\n${esc(client.name)} · ${esc(project.name)}${code ? ` · ${esc(code)}` : ""}\n${cuota1 ? `Próximo cobro: ${esc(cuota1.nombre)} ${clp(cuota1.monto)}\n` : ""}${emailed ? "✅ Comprobante enviado a su correo" : "⚠️ El correo NO salió: envíele el comprobante desde la cabina"}`);
    res.status(201).json({
      ok: true, emailed, projectId: project.id, code, paymentId: reservaId,
      whatsapp: `Estimado/a ${client.name.split(" ")[0]}: recibimos su ${pagado.nombre.toLowerCase()} de ${clp(pagado.monto)}. Su cupo ya está apartado. ${emailed ? "Le enviamos el comprobante a su correo y también" : "El comprobante"} está en su portal de cliente: ${PORTAL_BASE_URL}/portal-cliente/login (entre con ${client.email}). ${siguiente}`,
    });
  });
}
