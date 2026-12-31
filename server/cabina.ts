import crypto from "node:crypto";
import { avisarLeadTelegram } from "./aviso-telegram";
import type { Express, RequestHandler } from "express";
import { asc, desc, eq, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import {
  clientFeedback, clientMeetings, clientPayments, clientProjects, clientReferrals, collaborators, leads,
  officeQuotes, officeRfqs, officeTasks, permitEvents, planTasks, projectLedger,
} from "@shared/schema";
import { domReviews, type PermitRow } from "./office-dashboard";
import { loadFollowTheMoney } from "./obra";
import { listarPresupuestos } from "./presupuestos";
import { proximoPaso } from "@shared/presupuestos";
import { TIPOS, completaFicha, mismaPersona, sinServicio, tipoDe } from "@shared/contactos";

/**
 * Cabina de mando: una sola respuesta con todo lo que la página única necesita.
 * Solo usa datos reales del portal. Lo que aún no tiene fuente conectada
 * (visitas web, Meta Ads, contabilidad) se devuelve como null para que la
 * página lo muestre como "por conectar" y nunca invente cifras.
 */

const DAY = 86_400_000;
export const META_ANUAL = 60_000_000; // meta de facturación del año (CLP); se ajusta aquí
export const LEAD_STAGES = ["nuevo", "contactado", "diagnostico", "cotizado", "negociacion", "ganado", "perdido"] as const;
export const SERVICE_LINES: Record<string, string> = {
  permiso: "Permiso de Edificación", recepcion: "Recepción Final", regularizacion: "Regularización",
  revisor: "Revisor Independiente", subdivision: "Subdivisión y fusión", asesoria: "Asesorías",
  diseno: "Diseño", inspeccion: "Inspección técnica", informes: "Informes técnicos e ITO",
  obra: "Construcción y obras", infraestructura: "Infraestructura y licitaciones", publicidad: "Letreros y patentes", otro: "Otros",
};

// Lo que falta y lo hecho según el mapa 00 del proyecto (se carga una sola vez si la tabla está vacía)
const PLAN_SEED: { axis: string; text: string; urgent?: boolean; done?: boolean }[] = [
  { axis: "02", text: "Llevar /api/lead al VPS y retirar contacto.html", urgent: true },
  { axis: "02", text: "Conectar n8n del embudo de subdivisión (credenciales y prueba completa)" },
  { axis: "05", text: "Conectar leads, CRM WhatsApp y Meta Ads a la cabina" },
  { axis: "02", text: "Segundo embudo por servicio" },
  { axis: "02", text: "Links de pago de Mercado Pago en pesos" },
  { axis: "03", text: "Pedir reseñas en Google Business" },
  { axis: "01", text: "Primeras fichas SOP por proceso" },
  { axis: "04", text: "Onboarding de colaboradores" },
  { axis: "05", text: "RAG: copiloto de pre-revisión de expedientes" },
  { axis: "05", text: "Respaldos automáticos, vigilante del VPS y repositorio privado" },
  { axis: "00", text: "Definir misión y metas anuales" },
  { axis: "01", text: "Registro de hitos del permiso (Radar DOM)", done: true },
  { axis: "02", text: "Embudo de Subdivisión: VSL, guía, cotizador y flujos n8n", done: true },
  { axis: "03", text: "Landing «Antes de construir» con video", done: true },
  { axis: "01", text: "Portal de clientes y oficina digital en el VPS", done: true },
  { axis: "02", text: "CRM de WhatsApp con IA", done: true },
  { axis: "05", text: "VPS Contabo con acceso solo por llave", done: true },
  { axis: "05", text: "Salida de HostGator: Cloudflare y Google Workspace", done: true },
  { axis: "03", text: "Foto de mercado SEO y plan de 25 temas", done: true },
  { axis: "00", text: "Mapa del plan y capa de tableros", done: true },
];

const leadInput = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().max(40).optional(),
  email: z.string().email().optional(),
  comuna: z.string().max(80).optional(),
  helpType: z.string().max(80).optional(),
  source: z.string().max(40).default("manual"),
  estimatedValue: z.number().nonnegative().optional(),
  nextAction: z.string().max(200).optional(),
});
const leadPatch = z.object({
  status: z.enum(LEAD_STAGES).optional(),
  nextAction: z.string().max(200).optional(),
  estimatedValue: z.number().nonnegative().optional(),
  name: z.string().min(2).max(120).optional(),
  phone: z.string().max(40).optional(),
  email: z.string().max(160).optional(),
  comuna: z.string().max(80).optional(),
  helpType: z.string().max(80).optional(),
  message: z.string().max(20000).optional(), // notas del lead
  kind: z.enum(TIPOS).optional(),
});

/** Hook que la sincronización con Trello reemplaza al activarse. */
export let onLeadChanged: (leadId: number) => void = () => {};
export function setLeadHook(fn: (leadId: number) => void) { onLeadChanged = fn; }

/** Igual, para cuando una ficha se elimina o se une con otra. */
type LeadRow = typeof leads.$inferSelect;
export let onLeadDeleted: (lead: LeadRow) => void = () => {};
export function setLeadDeletedHook(fn: (lead: LeadRow) => void) { onLeadDeleted = fn; }

export const stageOf = (s: string | null) => (s === "new" || !s ? "nuevo" : s === "contacted" ? "contactado" : s);
const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const pct = (a: number, b: number) => (b > 0 ? Math.round((100 * a) / b) : null);

async function ensurePlanSeed() {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(planTasks);
  if (n > 0) return;
  await db.insert(planTasks).values(PLAN_SEED.map((t) => ({ axis: t.axis, text: t.text, urgent: !!t.urgent, done: !!t.done, doneAt: t.done ? new Date() : null })));
}

class ErrorUnir extends Error { constructor(public status: number, message: string) { super(message); } }
const esReferencia = (e: unknown) => [e, (e as { cause?: unknown })?.cause].some((x) => (x as { code?: string } | undefined)?.code === "23503");

/** Otra ficha abierta de la misma persona, para ofrecer unirlas. */
function duplicadoDe(l: LeadRow, filas: LeadRow[]) {
  const abierta = (x: LeadRow) => !["ganado", "perdido"].includes(stageOf(x.status));
  if (!abierta(l)) return null;
  const otra = filas.find((x) => x.id !== l.id && abierta(x) && tipoDe(x) === tipoDe(l) && mismaPersona(l, x));
  return otra ? { id: otra.id, name: otra.name } : null;
}

export function registerCabinaRoutes(app: Express, isAdmin: RequestHandler) {
  app.get("/api/office/admin/cabina", isAdmin, async (_req, res) => {
    await ensurePlanSeed();
    const now = Date.now();
    const today = new Date();
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const yearStart = new Date(today.getFullYear(), 0, 1);

    const [payments, projects, tasks, collabs, events, rfqs, quotes, feedback, contactRows, referrals, plan, ledger] = await Promise.all([
      db.select({ p: clientPayments, line: clientProjects.serviceLine, code: clientProjects.code, name: clientProjects.name }).from(clientPayments).innerJoin(clientProjects, eq(clientProjects.id, clientPayments.projectId)),
      db.select().from(clientProjects),
      db.select({ t: officeTasks, discipline: collaborators.discipline, who: collaborators.name }).from(officeTasks).leftJoin(collaborators, eq(collaborators.id, officeTasks.collaboratorId)),
      db.select().from(collaborators),
      db.select({ projectId: permitEvents.projectId, kind: permitEvents.kind, date: permitEvents.date, comuna: permitEvents.comuna }).from(permitEvents),
      db.select().from(officeRfqs).where(eq(officeRfqs.status, "open")),
      db.select({ n: sql<number>`count(*)::int` }).from(officeQuotes),
      db.select().from(clientFeedback),
      db.select().from(leads).orderBy(desc(leads.createdAt)).limit(400),
      db.select().from(clientReferrals),
      db.select().from(planTasks).orderBy(asc(planTasks.axis), asc(planTasks.id)),
      db.select().from(projectLedger).orderBy(desc(projectLedger.createdAt)).limit(8),
    ]);

    // ---------- Ventas y finanzas ----------
    const paid = payments.filter((r) => r.p.status === "paid" && r.p.paidDate);
    const unpaid = payments.filter((r) => r.p.status !== "paid");
    const incomeMonth = paid.filter((r) => new Date(r.p.paidDate!) >= monthStart).reduce((a, r) => a + Number(r.p.amount), 0);
    const incomeYear = paid.filter((r) => new Date(r.p.paidDate!) >= yearStart).reduce((a, r) => a + Number(r.p.amount), 0);
    const receivable = unpaid.reduce((a, r) => a + Number(r.p.amount), 0);
    const aging = [0, 0, 0, 0, 0]; // al día, 1-30, 31-60, 61-90, +90 días vencido
    unpaid.forEach((r) => {
      const late = Math.floor((now - new Date(r.p.dueDate).getTime()) / DAY);
      const i = late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4;
      aging[i] += Number(r.p.amount);
    });
    const feesUnpaid = tasks.filter((r) => r.t.fee !== null && r.t.feeStatus !== "paid");
    const payable = feesUnpaid.reduce((a, r) => a + Number(r.t.fee ?? 0), 0);

    const months: { key: string; label: string; income: number; expense: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      months.push({ key: monthKey(d), label: d.toLocaleDateString("es-CL", { month: "short" }).replace(".", ""), income: 0, expense: 0 });
    }
    const mIdx = new Map(months.map((m, i) => [m.key, i]));
    paid.forEach((r) => { const i = mIdx.get(monthKey(new Date(r.p.paidDate!))); if (i !== undefined) months[i].income += Number(r.p.amount); });
    tasks.filter((r) => r.t.feePaidAt && r.t.fee).forEach((r) => { const i = mIdx.get(monthKey(new Date(r.t.feePaidAt!))); if (i !== undefined) months[i].expense += Number(r.t.fee); });

    const byLine = new Map<string, number>();
    paid.filter((r) => new Date(r.p.paidDate!) >= yearStart).forEach((r) => byLine.set(r.line ?? "sin", (byLine.get(r.line ?? "sin") ?? 0) + Number(r.p.amount)));
    const lines = Array.from(byLine.entries()).map(([k, v]) => ({ key: k, name: SERVICE_LINES[k] ?? "Sin clasificar", amount: v })).sort((a, b) => b.amount - a.amount);

    // ---------- Leads ----------
    // Solo clientes: postulantes y proveedores se ven en Oficina y no cuentan en estas cifras
    const leadRows = contactRows.filter((l) => tipoDe(l) === "cliente");
    const live = leadRows;
    // Dirección de la propiedad: la calle guardada o la línea "Dirección…: …" del mensaje del formulario
    const direccionDe = (l: typeof live[number]) => (l.calle || /^Direcci[oó]n[^:\n]*:\s*(.+)$/mi.exec(l.message ?? "")?.[1] || "").trim() || null;
    const leadCards = live.map((l) => ({
      id: l.id, name: l.name, address: direccionDe(l), stage: stageOf(l.status), service: l.helpType ?? l.projectType ?? null, comuna: l.comuna, source: l.source,
      value: l.estimatedValue ? Number(l.estimatedValue) : null, nextAction: l.nextAction,
      days: Math.floor((now - new Date(l.stageChangedAt ?? l.createdAt).getTime()) / DAY), phone: l.phone,
      email: l.email, notes: l.message, createdAt: l.createdAt,
      duplicateOf: duplicadoDe(l, leadRows),
      presupuesto: (l.conversionData as { presupuesto?: unknown } | null)?.presupuesto ?? null, // folio, total y cuotas del presupuesto respondido
      // Ficha completa = contacto, ubicación, motivo y documentos.
      missing: [
        !(l.phone || "").trim() ? "teléfono" : null,
        !(l.comuna || "").trim() && !(l.calle || "").trim() ? "dirección" : null,
        !(l.helpType || l.projectType) ? "motivo" : null,
        !Array.isArray(l.attachments) || (l.attachments as unknown[]).length === 0 ? "documentos" : null,
      ].filter((x): x is string => x !== null),
    }));
    const leadsMonth = leadRows.filter((l) => new Date(l.createdAt) >= monthStart);
    const reached = (s: string, from: string[]) => from.includes(s);
    const funnel = {
      visits: null as number | null, // por conectar: Search Console / Analytics
      leads: leadsMonth.length,
      diagnostico: leadsMonth.filter((l) => reached(stageOf(l.status), ["diagnostico", "cotizado", "negociacion", "ganado"])).length,
      cotizado: leadsMonth.filter((l) => reached(stageOf(l.status), ["cotizado", "negociacion", "ganado"])).length,
      ganado: leadsMonth.filter((l) => stageOf(l.status) === "ganado").length,
    };
    const sources = new Map<string, number>();
    leadsMonth.forEach((l) => sources.set(l.source, (sources.get(l.source) ?? 0) + 1));
    const referralsMonth = referrals.filter((r) => new Date(r.createdAt) >= monthStart).length;
    if (referralsMonth) sources.set("referido del portal", (sources.get("referido del portal") ?? 0) + referralsMonth);
    // Tasa de cierre: cada proyecto es un trabajo ganado; los perdidos son los presupuestos que no se cerraron
    const lostCount = leadRows.filter((l) => stageOf(l.status) === "perdido").length;
    const winRate = pct(projects.length, projects.length + lostCount);
    const pipelineValue = live.filter((l) => ["diagnostico", "cotizado", "negociacion"].includes(stageOf(l.status))).reduce((a, l) => a + Number(l.estimatedValue ?? 0), 0);

    // ---------- Operaciones ----------
    const active = projects.filter((p) => p.status !== "completed");
    const gantt = active.map((p) => {
      const start = new Date(p.startDate ?? p.createdAt).getTime();
      const end = p.estimatedCompletion ? new Date(p.estimatedCompletion).getTime() : start + 120 * DAY;
      const progress = p.progress ?? 0;
      const late = end < now && progress < 100;
      const risk = p.permitStatus === "observado" || (!late && end - now < 14 * DAY && progress < 80);
      return { id: p.id, code: p.code, name: p.name, line: p.serviceLine ? SERVICE_LINES[p.serviceLine] : null, comuna: p.comuna, status: p.status, permitStatus: p.permitStatus, progress, start: new Date(start).toISOString(), end: new Date(end).toISOString(), health: late ? "atrasado" : risk ? "riesgo" : "ok" };
    }).sort((a, b) => a.start.localeCompare(b.start));
    const radar = domReviews(events as PermitRow[]);
    const permitsInProcess = active.filter((p) => ["ingresado", "reingresado", "observado"].includes(p.permitStatus ?? "")).length;

    const done = tasks.filter((r) => r.t.status === "done" && r.t.completedAt && r.t.dueDate);
    const onTime = pct(done.filter((r) => new Date(r.t.completedAt!) <= new Date(r.t.dueDate!)).length, done.length);
    const ratingAvg = feedback.length ? Math.round((10 * feedback.reduce((a, f) => a + f.rating, 0)) / feedback.length) / 10 : null;
    const nps = feedback.length ? Math.round((100 * (feedback.filter((f) => f.rating === 5).length - feedback.filter((f) => f.rating <= 3).length)) / feedback.length) : null;

    // ---------- Colaboradores ----------
    const activeCollabs = collabs.filter((c) => c.active);
    const open = tasks.filter((r) => r.t.status !== "done");
    const byDisc = new Map<string, { open: number; people: number }>();
    activeCollabs.forEach((c) => { const k = c.discipline ?? c.specialty; const v = byDisc.get(k) ?? { open: 0, people: 0 }; v.people++; byDisc.set(k, v); });
    open.forEach((r) => { const k = r.discipline ?? "sin disciplina"; const v = byDisc.get(k) ?? { open: 0, people: 0 }; v.open++; byDisc.set(k, v); });
    const capacity = Array.from(byDisc.entries()).map(([k, v]) => ({ name: k, open: v.open, people: v.people, load: v.people ? Math.min(100, Math.round((100 * v.open) / (v.people * 3))) : 100 })).sort((a, b) => b.load - a.load).slice(0, 6);
    const overdueTasks = open.filter((r) => r.t.dueDate && new Date(r.t.dueDate).getTime() < now);

    // ---------- Briefing (reglas hoy; Jarvis mañana) ----------
    const briefing: { tone: "red" | "orange" | "blue"; axis: string; title: string; detail: string; action: string; href: string }[] = [];
    unpaid.filter((r) => new Date(r.p.dueDate).getTime() < now).forEach((r) => briefing.push({ tone: "red", axis: "Finanzas", title: `Cobro vencido: ${r.p.description}`, detail: `${r.code ?? r.name} · $${Math.round(Number(r.p.amount)).toLocaleString("es-CL")} · vencía el ${new Date(r.p.dueDate).toLocaleDateString("es-CL")}`, action: "Ver cliente", href: "clientes" }));
    active.filter((p) => p.permitStatus === "observado").forEach((p) => briefing.push({ tone: "red", axis: "Operaciones", title: `Responder observaciones: ${p.code ?? p.name}`, detail: p.comuna ? `DOM ${p.comuna}` : "Sin comuna registrada", action: "Ver proyecto", href: "clientes" }));
    payments.filter((r) => r.p.status !== "paid" && r.p.triggeredAt && new Date(r.p.dueDate).getTime() >= now).forEach((r) => briefing.unshift({ tone: "orange", axis: "Finanzas", title: `Cobrar ahora: ${r.p.description}`, detail: `${r.code ?? r.name} · $${Math.round(Number(r.p.amount)).toLocaleString("es-CL")} · el proyecto llegó a la etapa de cobro`, action: "Ver cobro", href: "#dinero" }));
    overdueTasks.forEach((r) => briefing.push({ tone: "red", axis: "Colaboradores", title: `Entrega atrasada: ${r.t.title}`, detail: `${r.who ?? "Colaborador"} · vencía el ${new Date(r.t.dueDate!).toLocaleDateString("es-CL")}`, action: "Ver tarea", href: "oficina" }));
    leadCards.filter((l) => ["cotizado", "negociacion"].includes(l.stage) && l.days >= 3).forEach((l) => briefing.push({ tone: "orange", axis: "Ventas", title: `Seguimiento: ${l.address || l.name}`, detail: `${l.stage === "cotizado" ? "Cotización enviada" : "En negociación"} hace ${l.days} días${l.nextAction ? ` · ${l.nextAction}` : ""}`, action: "Ver lead", href: "#leads" }));
    leadCards.filter((l) => l.stage === "nuevo" && l.days >= 1).forEach((l) => briefing.push({ tone: "orange", axis: "Ventas", title: `Lead sin contactar: ${l.address || l.name}`, detail: `Llegó hace ${l.days} días${l.service ? ` · ${l.service}` : ""}`, action: "Ver lead", href: "#leads" }));
    rfqs.forEach((q) => briefing.push({ tone: "blue", axis: "Colaboradores", title: `Cotización abierta: ${q.title}`, detail: "Revise las ofertas de los colaboradores", action: "Comparar", href: "oficina" }));

    const redSinResponder = contactRows.filter((l) => tipoDe(l) !== "cliente" && stageOf(l.status) === "nuevo").length;
    if (redSinResponder) briefing.push({ tone: "blue", axis: "Colaboradores", title: redSinResponder === 1 ? "1 postulante o proveedor sin responder" : `${redSinResponder} postulantes o proveedores sin responder`, detail: "Escribieron para trabajar con la oficina", action: "Ver en Oficina", href: "oficina" });

    // Presupuestos a mano que toca seguir (si la tabla aún no existe, la cabina igual carga)
    (await listarPresupuestos().catch(() => [])).filter((b) => !b.automatic && b.status === "enviado" && proximoPaso(b).atrasado)
      .forEach((b) => briefing.push({ tone: "orange", axis: "Ventas", title: `${proximoPaso(b).accion}: ${b.address}`, detail: `Presupuesto de ${b.clientName} enviado el ${b.sentDate.split("-").reverse().join("-")}`, action: "Ver presupuesto", href: "#presupuestos" }));

    // ---------- Salud (solo con lo medible) ----------
    const overdueAmount = aging[1] + aging[2] + aging[3] + aging[4];
    const finanzas = receivable + incomeYear > 0 ? Math.max(0, 100 - Math.round((100 * overdueAmount) / (receivable + incomeYear))) : null;
    const ganttScore = gantt.length ? Math.round(gantt.reduce((acc, g) => acc + (g.health === "ok" ? 100 : g.health === "riesgo" ? 60 : 0), 0) / gantt.length) : null;
    const operaciones = onTime !== null && ganttScore !== null ? Math.round((onTime + ganttScore) / 2) : onTime ?? ganttScore;
    const ventas = winRate;
    const parts = [finanzas, ventas, operaciones].filter((v): v is number => v !== null);

    res.json({
      generatedAt: new Date().toISOString(),
      health: { total: parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : null, finanzas, ventas, operaciones, marketing: null },
      goal: { target: META_ANUAL, ytd: incomeYear },
      permitsApprovedYear: events.filter((e) => e.kind === "aprobado" && new Date(e.date) >= yearStart).length,
      kpis: { incomeMonth, receivable, payable, activeProjects: active.length, permitsInProcess, leadsMonth: leadsMonth.length, winRate, pipelineValue },
      cash: { months, aging, overdueAmount },
      lines,
      funnel, sources: Array.from(sources.entries()).map(([k, v]) => ({ name: k, n: v })).sort((a, b) => b.n - a.n),
      leads: leadCards,
      gantt, radar,
      quality: { onTime, ratingAvg, nps, feedbackCount: feedback.length },
      collab: { active: activeCollabs.length, onboarding: activeCollabs.filter((c) => !c.onboardedAt).length, dueWeek: open.filter((r) => r.t.dueDate && new Date(r.t.dueDate).getTime() < now + 7 * DAY).length, overdue: overdueTasks.length, payable, invoices: feesUnpaid.filter((r) => r.t.feeStatus === "invoiced").length, openRfqs: rfqs.length, quotes: quotes[0]?.n ?? 0, capacity },
      plan,
      briefing: briefing.slice(0, 6),
      money: await loadFollowTheMoney(),
      feed: ledger.map((l) => ({ at: l.createdAt, who: l.actorName, what: `${l.action}${l.projectCode ? ` · ${l.projectCode}` : ""}` })),
    });
  });

  // Entrada automática de leads desde los formularios de la web (Vercel /api/formulario).
  // Protegida con una clave compartida: LEADS_INTAKE_KEY (igual en el VPS y en Vercel).
  const intakeInput = z.object({
    name: z.string().min(1).max(200),
    email: z.string().max(200).optional(),
    phone: z.string().max(60).optional(),
    comuna: z.string().max(200).optional(),
    helpType: z.string().max(200).optional(),
    message: z.string().max(6000).optional(),
    source: z.string().max(120),
    address: z.string().max(300).optional(),
    attachments: z.array(z.object({ etiqueta: z.string(), nombre: z.string(), url: z.string() })).max(16).optional(),
  });
  app.post("/api/office/intake/lead", async (req, res) => {
    const key = process.env.LEADS_INTAKE_KEY;
    const given = String(req.headers["x-intake-key"] ?? "");
    if (!key || given.length !== key.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key))) {
      return res.status(401).json({ error: "No autorizado." });
    }
    const parsed = intakeInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Datos inválidos." });
    const d = parsed.data;
    // Asesoría a domicilio: la reserva se confirma por WhatsApp, junto con los datos de pago.
    const accion = /domicilio/i.test(d.source) ? "WhatsApp: confirmar visita y enviar datos de pago" : "Contactar dentro de 24 h";
    // Una sola ficha por persona: si ya existe una abierta con el mismo correo o teléfono, se completa esa.
    {
      const abiertas = await db.select().from(leads).where(notInArray(leads.status, ["ganado", "perdido"])).orderBy(desc(leads.createdAt));
      const prev = abiertas.find((l) => completaFicha(l, d));
      if (prev) {
        const adj = [...((prev.attachments as unknown[]) ?? []), ...(d.attachments ?? [])];
        const fecha = new Date().toLocaleDateString("es-CL");
        const [merged] = await db.update(leads).set({
          email: prev.email || d.email || "",
          phone: prev.phone || d.phone || "",
          calle: prev.calle || d.address || null,
          comuna: prev.comuna || d.comuna || null,
          helpType: (sinServicio(prev.helpType) ? d.helpType : prev.helpType) || prev.helpType || null,
          ...(tipoDe(d) !== "cliente" && tipoDe(prev) === "cliente" ? { kind: tipoDe(d) } : {}), // recién ahora se supo quién es
          message: [prev.message, d.message ? `— ${d.source} (${fecha}) —\n${d.message}` : null].filter(Boolean).join("\n\n"),
          attachments: adj.length ? adj : null,
          nextAction: !prev.nextAction || prev.nextAction === "Contactar dentro de 24 h" ? accion : prev.nextAction,
          lastActivity: new Date(),
        }).where(eq(leads.id, prev.id)).returning();
        onLeadChanged(merged.id);
        avisarLeadTelegram({ kind: tipoDe(merged), name: d.name, email: d.email, phone: merged.phone, comuna: merged.comuna, helpType: d.helpType, source: d.source, address: merged.calle, message: d.message }, true);
        return res.status(200).json({ ok: true, id: merged.id, merged: true });
      }
    }
    const [created] = await db.insert(leads).values({
      name: d.name, email: d.email ?? "", phone: d.phone ?? "", comuna: d.comuna ?? null, helpType: d.helpType ?? null, calle: d.address ?? null,
      message: d.message ?? null, source: d.source, status: "nuevo", attachments: d.attachments ?? null,
      nextAction: accion, stageChangedAt: new Date(),
    }).returning();
    onLeadChanged(created.id);
    avisarLeadTelegram({ name: d.name, email: d.email, phone: d.phone, comuna: d.comuna, helpType: d.helpType, source: d.source, address: d.address, message: d.message });
    res.status(201).json({ ok: true, id: created.id });
  });

  // n8n avisa a la cabina cuando un lead avanza (presupuesto enviado, respondió, sin respuesta).
  // Misma clave compartida que la entrada de leads. Busca el lead abierto por correo; si no existe, lo crea.
  const stageInput = z.object({
    email: z.string().min(3).max(200),
    status: z.enum(LEAD_STAGES),
    name: z.string().max(200).optional(),
    phone: z.string().max(60).optional(),
    source: z.string().max(120).optional(),
    helpType: z.string().max(200).optional(),
    address: z.string().max(300).optional(),
    estimatedValue: z.number().nonnegative().optional(),
    nextAction: z.string().max(300).optional(),
    note: z.string().max(2000).optional(),
  });
  app.post("/api/office/intake/stage", async (req, res) => {
    const key = process.env.LEADS_INTAKE_KEY;
    const given = String(req.headers["x-intake-key"] ?? "");
    if (!key || given.length !== key.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key))) {
      return res.status(401).json({ error: "No autorizado." });
    }
    const parsed = stageInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Datos inválidos." });
    const d = parsed.data;
    const correo = d.email.trim().toLowerCase();
    const nota = d.note ? `— ${new Date().toLocaleDateString("es-CL")} —\n${d.note}` : null;
    const abiertos = await db.select().from(leads)
      .where(sql`lower(${leads.email}) = ${correo} and ${leads.status} not in ('ganado','perdido')`)
      .orderBy(desc(leads.createdAt)).limit(20);
    const prev = abiertos.find((l) => tipoDe(l) === "cliente"); // los presupuestos son solo de clientes
    if (prev) {
      const [upd] = await db.update(leads).set({
        status: d.status,
        ...(prev.status !== d.status ? { stageChangedAt: new Date() } : {}),
        ...(d.estimatedValue !== undefined ? { estimatedValue: String(d.estimatedValue) } : {}),
        ...(d.nextAction !== undefined ? { nextAction: d.nextAction } : {}),
        ...(nota ? { message: [prev.message, nota].filter(Boolean).join("\n\n") } : {}),
        phone: prev.phone || d.phone || "",
        calle: prev.calle || d.address || null,
        lastActivity: new Date(),
      }).where(eq(leads.id, prev.id)).returning();
      onLeadChanged(upd.id);
      return res.json({ ok: true, id: upd.id });
    }
    const [created] = await db.insert(leads).values({
      name: d.name || correo, email: correo, phone: d.phone ?? "", helpType: d.helpType ?? null, source: d.source || "n8n", calle: d.address ?? null,
      status: d.status, message: nota, nextAction: d.nextAction ?? null,
      estimatedValue: d.estimatedValue !== undefined ? String(d.estimatedValue) : null, stageChangedAt: new Date(),
    }).returning();
    onLeadChanged(created.id);
    avisarLeadTelegram({ name: d.name, email: d.email, phone: d.phone, comuna: d.comuna, helpType: d.helpType, source: d.source, address: d.address, message: d.message });
    res.status(201).json({ ok: true, id: created.id });
  });

  // Tablero de leads: alta manual y cambio de etapa
  app.post("/api/office/admin/leads", isAdmin, async (req, res) => {
    const parsed = leadInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Datos inválidos." });
    const d = parsed.data;
    const [created] = await db.insert(leads).values({
      name: d.name, email: d.email ?? "", phone: d.phone ?? "", comuna: d.comuna, helpType: d.helpType, source: d.source,
      status: "nuevo", estimatedValue: d.estimatedValue !== undefined ? String(d.estimatedValue) : null, nextAction: d.nextAction, stageChangedAt: new Date(),
    }).returning();
    onLeadChanged(created.id);
    res.status(201).json(created);
  });

  app.patch("/api/office/admin/leads/:id", isAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const parsed = leadPatch.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: "Datos inválidos." });
    const d = parsed.data;
    const [updated] = await db.update(leads).set({
      ...(d.status ? { status: d.status, stageChangedAt: new Date(), lastActivity: new Date() } : {}),
      ...(d.nextAction !== undefined ? { nextAction: d.nextAction } : {}),
      ...(d.estimatedValue !== undefined ? { estimatedValue: String(d.estimatedValue) } : {}),
      ...(d.name ? { name: d.name } : {}),
      ...(d.phone !== undefined ? { phone: d.phone } : {}),
      ...(d.email !== undefined ? { email: d.email } : {}),
      ...(d.comuna !== undefined ? { comuna: d.comuna } : {}),
      ...(d.helpType !== undefined ? { helpType: d.helpType } : {}),
      ...(d.message !== undefined ? { message: d.message } : {}),
      ...(d.kind ? { kind: d.kind } : {}),
    }).where(eq(leads.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Lead no encontrado." });
    onLeadChanged(id);
    res.json(updated);
  });

  // Oficina: postulantes a la red y proveedores
  app.get("/api/office/admin/contactos", isAdmin, async (_req, res) => {
    const rows = (await db.select().from(leads).orderBy(desc(leads.createdAt))).filter((l) => tipoDe(l) !== "cliente");
    const perfiles = new Set((await db.select({ email: collaborators.email }).from(collaborators)).map((c) => c.email.toLowerCase()));
    res.json(rows.map((l) => ({
      id: l.id, kind: tipoDe(l), name: l.name, phone: l.phone, email: l.email, comuna: l.comuna, service: l.helpType, source: l.source,
      stage: stageOf(l.status), notes: l.message, createdAt: l.createdAt, attachments: l.attachments ?? [],
      hasProfile: !!l.email && perfiles.has(l.email.trim().toLowerCase()), duplicateOf: duplicadoDe(l, rows),
    })));
  });

  // Elimina la ficha de verdad. "Perdido" es para ventas que no resultaron; esto es para pruebas y registros muertos.
  app.delete("/api/office/admin/leads/:id", isAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: "Datos inválidos." });
    const [lead] = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
    if (!lead) return res.status(404).json({ error: "Lead no encontrado." });
    if (stageOf(lead.status) === "ganado") return res.status(409).json({ error: "Este lead ya es un trabajo ganado y no se puede eliminar." });
    try {
      await db.transaction(async (tx) => {
        await tx.update(clientMeetings).set({ leadId: null }).where(eq(clientMeetings.leadId, id));
        await tx.delete(leads).where(eq(leads.id, id));
      });
    } catch (e) {
      if (esReferencia(e)) return res.status(409).json({ error: "Tiene cotizaciones u otros registros asociados. Márquelo como perdido." });
      console.error("eliminar lead:", e);
      return res.status(500).json({ error: "No se pudo eliminar." });
    }
    onLeadDeleted(lead);
    res.json({ ok: true });
  });

  // Une dos fichas de la misma persona: la primera se completa con la segunda, y la segunda se elimina
  app.post("/api/office/admin/leads/:id/unir", isAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const parsed = z.object({ con: z.number().int() }).safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success || parsed.data.con === id) return res.status(400).json({ error: "Datos inválidos." });
    try {
      const { queda, sale } = await db.transaction(async (tx) => {
        const [a] = await tx.select().from(leads).where(eq(leads.id, id)).for("update").limit(1);
        const [b] = await tx.select().from(leads).where(eq(leads.id, parsed.data.con)).for("update").limit(1);
        if (!a || !b) throw new ErrorUnir(404, "Lead no encontrado.");
        if (tipoDe(a) !== tipoDe(b) || !mismaPersona(a, b)) throw new ErrorUnir(409, "Las fichas no son de la misma persona.");
        if ([a, b].some((l) => ["ganado", "perdido"].includes(stageOf(l.status)))) throw new ErrorUnir(409, "Solo se unen fichas abiertas.");
        const adj = [...((a.attachments as unknown[]) ?? []), ...((b.attachments as unknown[]) ?? [])];
        const masAvanzada = LEAD_STAGES.indexOf(stageOf(b.status) as typeof LEAD_STAGES[number]) > LEAD_STAGES.indexOf(stageOf(a.status) as typeof LEAD_STAGES[number]);
        const notaB = b.message?.replace(/\[trello:[0-9a-f]{24}\]/g, "").trim();
        const [queda] = await tx.update(leads).set({
          email: a.email || b.email, phone: a.phone || b.phone, calle: a.calle || b.calle, comuna: a.comuna || b.comuna,
          helpType: (sinServicio(a.helpType) ? b.helpType : a.helpType) || a.helpType, estimatedValue: a.estimatedValue ?? b.estimatedValue, nextAction: a.nextAction || b.nextAction,
          kind: tipoDe(a), conversionData: a.conversionData ?? b.conversionData, attachments: adj.length ? adj : null,
          message: [a.message, notaB ? `— ${b.source} (${new Date(b.createdAt).toLocaleDateString("es-CL")}) —\n${notaB}` : null].filter(Boolean).join("\n\n") || null,
          ...(masAvanzada ? { status: b.status, stageChangedAt: b.stageChangedAt } : {}), lastActivity: new Date(),
        }).where(eq(leads.id, a.id)).returning();
        await tx.update(clientMeetings).set({ leadId: a.id }).where(eq(clientMeetings.leadId, b.id));
        await tx.delete(leads).where(eq(leads.id, b.id));
        return { queda, sale: b };
      });
      onLeadDeleted(sale);
      onLeadChanged(queda.id);
      res.json({ ok: true, id: queda.id });
    } catch (e) {
      if (e instanceof ErrorUnir) return res.status(e.status).json({ error: e.message });
      if (esReferencia(e)) return res.status(409).json({ error: "La ficha repetida tiene cotizaciones u otros registros asociados." });
      console.error("unir leads:", e);
      return res.status(500).json({ error: "No se pudieron unir." });
    }
  });

  // Plan: marcar pendientes como hechos y agregar nuevos
  app.patch("/api/office/admin/plan/:id", isAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const parsed = z.object({ done: z.boolean() }).safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: "Datos inválidos." });
    const [updated] = await db.update(planTasks).set({ done: parsed.data.done, doneAt: parsed.data.done ? new Date() : null }).where(eq(planTasks.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Tarea no encontrada." });
    res.json(updated);
  });

  app.post("/api/office/admin/plan", isAdmin, async (req, res) => {
    const parsed = z.object({ axis: z.enum(["00", "01", "02", "03", "04", "05"]), text: z.string().min(3).max(200), urgent: z.boolean().default(false) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Datos inválidos." });
    const [created] = await db.insert(planTasks).values(parsed.data).returning();
    res.status(201).json(created);
  });
}
