import type { Express, RequestHandler } from "express";
import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { clientPayments, clientProjects, clients, permitEvents, projectLedger } from "@shared/schema";
import { ADMIN_NAME, recordLedger } from "./ledger";

/**
 * Tablero de obra: el flujo real de cada proyecto, al estilo Trello.
 *   elaboracion → revision_cliente → dom → observado → derechos → aprobado → ejecutado   (+ pausa)
 * Al mover una tarjeta:
 *   - se registra en la bitácora del proyecto;
 *   - entrar a "dom" registra el hito de ingreso (o reingreso) para el Radar DOM y arranca el reloj del plazo;
 *   - "observado" y "aprobado" registran su hito;
 *   - se activan las cuotas ligadas a esa etapa (p. ej. la cuota que se cobra con el cálculo de derechos).
 */

export const OBRA_STAGES = [
  { key: "elaboracion", label: "En elaboración", turn: "Nosotros" },
  { key: "revision_cliente", label: "Revisión del cliente", turn: "Cliente" },
  { key: "dom", label: "En la DOM", turn: "DOM" },
  { key: "observado", label: "Observado", turn: "Nosotros" },
  { key: "derechos", label: "Derechos por pagar", turn: "Cliente" },
  { key: "aprobado", label: "Aprobado", turn: "Nosotros" },
  { key: "ejecutado", label: "Ejecutado", turn: "—" },
  { key: "pausa", label: "En pausa", turn: "—" },
] as const;
export type StageKey = (typeof OBRA_STAGES)[number]["key"];
const STAGE_KEYS = OBRA_STAGES.map((s) => s.key) as [StageKey, ...StageKey[]];
export const DEFAULT_DOM_DAYS = 30; // plazo por defecto mientras el arquitecto no defina otro en el proyecto

const DAY = 86_400_000;

/**
 * Feriados nacionales de Chile de fecha fija + Viernes y Sábado Santo.
 * Los feriados que cambian de fecha cada año (San Pedro y San Pablo, Pueblos Indígenas, Encuentro de Dos Mundos,
 * Iglesias Evangélicas) NO se descuentan: así el vencimiento calculado nunca queda después del real (la alarma llega antes).
 */
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
const holidayCache = new Map<number, Set<string>>();
function holidays(y: number) {
  if (!holidayCache.has(y)) {
    const fixed = ["01-01", "05-01", "05-21", "07-16", "08-15", "09-18", "09-19", "11-01", "12-08", "12-25"];
    const set = new Set(fixed.map((md) => `${y}-${md}`));
    const e = easter(y);
    [-2, -1].forEach((off) => { const d = new Date(e.getTime() + off * DAY); set.add(`${y}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`); });
    holidayCache.set(y, set);
  }
  return holidayCache.get(y)!;
}
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const isWorkday = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6 && !holidays(d.getFullYear()).has(ymd(d));

/** Suma días (hábiles o corridos) a una fecha. */
export function addDays(from: Date, days: number, business: boolean) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  if (!business) return new Date(d.getTime() + days * DAY);
  let left = days;
  while (left > 0) { d.setDate(d.getDate() + 1); if (isWorkday(d)) left--; }
  return d;
}
/** Días (hábiles o corridos) transcurridos entre dos fechas. */
export function daysBetween(from: Date, to: Date, business: boolean) {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  if (!business) return Math.max(0, Math.round((b.getTime() - a.getTime()) / DAY));
  let n = 0;
  for (const d = new Date(a); d < b; ) { d.setDate(d.getDate() + 1); if (isWorkday(d)) n++; }
  return n;
}

const movePatch = z.object({
  stage: z.enum(STAGE_KEYS).optional(),
  date: z.coerce.date().optional(), // fecha real del movimiento (p. ej. día del reingreso); por defecto hoy
  domDays: z.number().int().min(1).max(365).nullable().optional(),
  domBusinessDays: z.boolean().optional(),
});

/** Etapa que corresponde a un proyecto que aún no tiene una en el tablero (se deduce de su estado actual). */
export function inferStage(p: typeof clientProjects.$inferSelect): StageKey {
  if (p.boardStage && (STAGE_KEYS as string[]).includes(p.boardStage)) return p.boardStage as StageKey;
  if (p.status === "completed") return "ejecutado";
  if (p.permitStatus === "observado") return "observado";
  if (p.permitStatus === "ingresado" || p.permitStatus === "reingresado") return "dom";
  if (p.permitStatus === "aprobado" || p.permitStatus === "recepcion") return "aprobado";
  return "elaboracion";
}

export async function loadFollowTheMoney() {
  const rows = await db
    .select({ p: clientPayments, code: clientProjects.code, name: clientProjects.name, stage: clientProjects.boardStage, client: clients.name, phone: clients.phone, email: clients.email })
    .from(clientPayments)
    .innerJoin(clientProjects, eq(clientProjects.id, clientPayments.projectId))
    .innerJoin(clients, eq(clients.id, clientProjects.clientId))
    .where(inArray(clientPayments.status, ["pending", "overdue"]));
  const now = Date.now();
  return rows
    .map((r) => ({
      id: r.p.id, projectId: r.p.projectId, project: r.code ?? r.name, projectName: r.name, client: r.client, phone: r.phone, email: r.email,
      description: r.p.description, amount: Number(r.p.amount), dueDate: r.p.dueDate, triggerStage: r.p.triggerStage, triggeredAt: r.p.triggeredAt,
      ready: !!r.p.triggeredAt || (!r.p.triggerStage && new Date(r.p.dueDate).getTime() <= now + 7 * DAY),
      late: new Date(r.p.dueDate).getTime() < now,
    }))
    .sort((a, b) => Number(b.ready) - Number(a.ready) || new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
}

/** Hook que la sincronización con Trello reemplaza al activarse (evita una dependencia circular). */
export let onProjectChanged: (projectId: number) => void = () => {};
export let onProjectNote: (projectId: number, text: string) => void = () => {};
export function setObraHooks(h: { changed: (id: number) => void; note: (id: number, text: string) => void }) { onProjectChanged = h.changed; onProjectNote = h.note; }

/**
 * Mueve un proyecto a otra etapa con todo lo que eso implica: hitos del Radar DOM,
 * cuotas que se activan y registro en la bitácora. La usan el tablero y la sincronización con Trello.
 */
export async function moveProjectStage(id: number, stage: StageKey, when: Date, source: "admin" | "trello") {
  const [p] = await db.select().from(clientProjects).where(eq(clientProjects.id, id)).limit(1);
  if (!p) return null;
  const from = inferStage(p);
  if (stage === from) return p;
  const set: Partial<typeof clientProjects.$inferInsert> = { boardStage: stage, stageChangedAt: when };
  if (stage === "ejecutado") { set.status = "completed"; set.progress = 100; }
  else if (from === "ejecutado") set.status = "permits";
  let kind: string | null = null;
  if (stage === "dom") {
    const prior = await db.select({ id: permitEvents.id }).from(permitEvents).where(and(eq(permitEvents.projectId, id), inArray(permitEvents.kind, ["ingresado", "reingresado"]))).limit(1);
    kind = prior.length ? "reingresado" : "ingresado";
  } else if (stage === "observado") kind = "observado";
  else if (stage === "aprobado") kind = "aprobado";
  if (kind) {
    await db.insert(permitEvents).values({ projectId: id, kind, date: when, comuna: p.comuna });
    set.permitStatus = kind;
  }
  const toTrigger = await db.select().from(clientPayments).where(and(eq(clientPayments.projectId, id), eq(clientPayments.triggerStage, stage), isNull(clientPayments.triggeredAt), inArray(clientPayments.status, ["pending", "overdue"])));
  for (const pay of toTrigger) await db.update(clientPayments).set({ triggeredAt: when, dueDate: new Date(when.getTime() + 7 * DAY) }).where(eq(clientPayments.id, pay.id)); // se cobra con 7 días para pagar
  const fromLabel = OBRA_STAGES.find((s) => s.key === from)!.label, toLabel = OBRA_STAGES.find((s) => s.key === stage)!.label;
  await recordLedger({ projectId: id, action: `Pasó a «${toLabel}»`, role: "Aprobó", actorType: source === "trello" ? "system" : "admin", actorName: source === "trello" ? "Trello" : ADMIN_NAME, detail: `Desde «${fromLabel}» el ${when.toLocaleDateString("es-CL")}${toTrigger.length ? ` · cobro activado: ${toTrigger.map((t) => t.description).join(", ")}` : ""}` });
  const [updated] = await db.update(clientProjects).set(set).where(eq(clientProjects.id, id)).returning();
  return updated;
}

export function registerObraRoutes(app: Express, isAdmin: RequestHandler) {
  app.get("/api/office/admin/obra", isAdmin, async (_req, res) => {
    const now = new Date();
    const projects = await db.select({ p: clientProjects, client: clients.name, phone: clients.phone, email: clients.email }).from(clientProjects).innerJoin(clients, eq(clients.id, clientProjects.clientId));
    const ids = projects.map((r) => r.p.id);
    const [events, payments, ledger] = ids.length
      ? await Promise.all([
          db.select().from(permitEvents).where(inArray(permitEvents.projectId, ids)).orderBy(asc(permitEvents.date)),
          db.select().from(clientPayments).where(inArray(clientPayments.projectId, ids)).orderBy(asc(clientPayments.dueDate)),
          db.select().from(projectLedger).where(inArray(projectLedger.projectId, ids)).orderBy(desc(projectLedger.createdAt)).limit(600),
        ])
      : [[], [], []];

    const cards = projects.map(({ p, client, phone, email }) => {
      const stage = inferStage(p);
      const since = p.stageChangedAt ?? p.createdAt;
      const business = p.domBusinessDays;
      const plazo = p.domDays ?? DEFAULT_DOM_DAYS;
      // Reloj DOM: desde el último ingreso o reingreso, mientras el expediente esté en la DOM
      let clock: null | { start: string; deadline: string; used: number; total: number; left: number; business: boolean; custom: boolean } = null;
      if (stage === "dom") {
        const last = events.filter((e) => e.projectId === p.id && (e.kind === "ingresado" || e.kind === "reingresado")).pop();
        const start = last ? new Date(last.date) : new Date(since);
        const used = daysBetween(start, now, business);
        clock = { start: start.toISOString(), deadline: addDays(start, plazo, business).toISOString(), used, total: plazo, left: plazo - used, business, custom: p.domDays !== null };
      }
      const pays = payments.filter((x) => x.projectId === p.id);
      return {
        id: p.id, code: p.code, name: p.name, client, phone, email, comuna: p.comuna, line: p.serviceLine, stage,
        turn: OBRA_STAGES.find((s) => s.key === stage)!.turn, days: Math.floor((now.getTime() - new Date(since).getTime()) / DAY),
        permitFileNumber: p.permitFileNumber, progress: p.progress ?? 0, clock,
        payments: pays.map((x) => ({ id: x.id, description: x.description, amount: Number(x.amount), status: x.status, dueDate: x.dueDate, triggerStage: x.triggerStage, triggeredAt: x.triggeredAt })),
        log: ledger.filter((l) => l.projectId === p.id).slice(0, 12).map((l) => ({ at: l.createdAt, who: l.actorName, action: l.action, detail: l.detail })),
      };
    });
    res.json({ stages: OBRA_STAGES, defaultDomDays: DEFAULT_DOM_DAYS, cards });
  });

  // Mover una tarjeta (o ajustar el plazo de la DOM)
  app.patch("/api/office/admin/obra/:id", isAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const parsed = movePatch.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: "Datos inválidos." });
    const d = parsed.data;
    const set: Partial<typeof clientProjects.$inferInsert> = {};
    if (d.domDays !== undefined) set.domDays = d.domDays;
    if (d.domBusinessDays !== undefined) set.domBusinessDays = d.domBusinessDays;
    if (Object.keys(set).length) await db.update(clientProjects).set(set).where(eq(clientProjects.id, id));
    const updated = d.stage ? await moveProjectStage(id, d.stage, d.date ?? new Date(), "admin") : (await db.select().from(clientProjects).where(eq(clientProjects.id, id)).limit(1))[0];
    if (!updated) return res.status(404).json({ error: "Proyecto no encontrado." });
    onProjectChanged(id); // espejo en Trello (si está conectado)
    res.json(updated);
  });

  // Nota en la bitácora (lo que antes iba en los comentarios de Trello)
  app.post("/api/office/admin/obra/:id/nota", isAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const parsed = z.object({ text: z.string().min(2).max(2000) }).safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: "Datos inválidos." });
    await recordLedger({ projectId: id, action: "Nota", role: "Diseñó / ejecutó", actorType: "admin", actorName: ADMIN_NAME, detail: parsed.data.text });
    onProjectNote(id, parsed.data.text);
    res.status(201).json({ ok: true });
  });
}
