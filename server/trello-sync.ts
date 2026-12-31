import type { Express, RequestHandler } from "express";
import crypto from "crypto";
import { and, desc, eq, inArray, like, or } from "drizzle-orm";
import { db } from "./db";
import { clientProjects, clients, leads, permitEvents } from "@shared/schema";
import { DEFAULT_DOM_DAYS, addDays, inferStage, moveProjectStage, setObraHooks, type StageKey } from "./obra";
import { setLeadDeletedHook, setLeadHook, stageOf } from "./cabina";
import { tipoDe } from "@shared/contactos";
import { recordLedger } from "./ledger";

/**
 * Sincronización en ambos sentidos entre la cabina y el tablero de Trello.
 *  - Cabina → Trello: al mover un proyecto o un lead, se mueve su tarjeta; las notas se copian como comentario.
 *  - Trello → Cabina: Trello avisa (webhook) cada cambio; mover una tarjeta cambia la etapa; una tarjeta nueva
 *    crea un lead o un proyecto; un comentario queda en la bitácora.
 * Cada columna de Trello se reconoce por su nombre exacto (LISTS). Lo que viene de la cabina lleva «[Cabina]»
 * para no volver a procesarse. Requiere en /opt/portal/.env: TRELLO_KEY, TRELLO_TOKEN, TRELLO_SECRET.
 */

const KEY = process.env.TRELLO_KEY ?? "";
const TOKEN = process.env.TRELLO_TOKEN ?? "";
const SECRET = process.env.TRELLO_SECRET ?? "";
const BOARD = process.env.TRELLO_BOARD ?? "KWFK51vr";
const CALLBACK = process.env.TRELLO_CALLBACK_URL ?? "https://portal.arquitectochile.com/api/webhooks/trello";
const enabled = () => !!(KEY && TOKEN);
const MARK = "[Cabina]";

// Nombre exacto de cada columna en Trello ↔ etapa en la cabina
export const PROJECT_LISTS: Record<StageKey, string> = {
  elaboracion: "En elaboración", revision_cliente: "Revisión del cliente", dom: "En la DOM", observado: "Observado",
  derechos: "Derechos por pagar", aprobado: "Aprobado", pausa: "En pausa", ejecutado: "Ejecutado",
};
export const LEAD_LISTS: Record<string, string> = {
  nuevo: "Lead · Nuevo", contactado: "Lead · Contactado", diagnostico: "Lead · Diagnóstico", cotizado: "Lead · Cotizado",
  negociacion: "Lead · Negociación", perdido: "Lead · Perdido",
};
const byListName = (name: string) => {
  const proj = (Object.entries(PROJECT_LISTS).find(([, n]) => n === name)?.[0] ?? null) as StageKey | null;
  const lead = Object.entries(LEAD_LISTS).find(([, n]) => n === name)?.[0] ?? null;
  return { proj, lead };
};

async function api(method: string, path: string, params: Record<string, string | boolean | undefined> = {}) {
  const q = new URLSearchParams({ key: KEY, token: TOKEN });
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined) q.set(k, String(v)); });
  const r = await fetch(`https://api.trello.com/1${path}?${q}`, { method });
  if (!r.ok) throw new Error(`Trello ${method} ${path}: ${r.status} ${await r.text().catch(() => "")}`);
  return r.json();
}

let listCache: { at: number; byName: Map<string, string>; byId: Map<string, string> } | null = null;
async function lists() {
  if (listCache && Date.now() - listCache.at < 10 * 60_000) return listCache;
  const ls: { id: string; name: string }[] = await api("GET", `/boards/${BOARD}/lists`, { filter: "open" });
  listCache = { at: Date.now(), byName: new Map(ls.map((l) => [l.name, l.id])), byId: new Map(ls.map((l) => [l.id, l.name])) };
  return listCache;
}
const cardIdFromText = (t: string | null) => t?.match(/\[trello:([0-9a-f]{24})\]/)?.[1] ?? null;

// ---------- Cabina → Trello ----------
async function pushProject(id: number) {
  const [p] = await db.select().from(clientProjects).where(eq(clientProjects.id, id)).limit(1);
  if (!p) return;
  const stage = inferStage(p);
  const listId = (await lists()).byName.get(PROJECT_LISTS[stage]);
  if (!listId) return;
  let due: string | undefined;
  if (stage === "dom") {
    const [last] = await db.select().from(permitEvents).where(and(eq(permitEvents.projectId, id), inArray(permitEvents.kind, ["ingresado", "reingresado"]))).orderBy(desc(permitEvents.date)).limit(1);
    if (last) due = addDays(new Date(last.date), p.domDays ?? DEFAULT_DOM_DAYS, p.domBusinessDays).toISOString();
  }
  const cardId = p.trelloCardId ?? cardIdFromText(p.description);
  if (cardId) {
    await api("PUT", `/cards/${cardId}`, { idList: listId, closed: false, ...(due ? { due } : {}) });
    if (!p.trelloCardId) await db.update(clientProjects).set({ trelloCardId: cardId }).where(eq(clientProjects.id, id));
  } else {
    const c = await api("POST", "/cards", { idList: listId, name: `${p.code ? `${p.code} · ` : ""}${p.name}`, desc: `${MARK} Creado desde la cabina`, ...(due ? { due } : {}) });
    await db.update(clientProjects).set({ trelloCardId: c.id }).where(eq(clientProjects.id, id));
  }
}
/** Tarjeta de una ficha eliminada o que no es cliente: se archiva (en Trello se puede recuperar). */
const archiveCard = (cardId: string) => api("PUT", `/cards/${cardId}`, { closed: true });
async function pushLead(id: number) {
  const [l] = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  if (!l) return;
  const stage = stageOf(l.status);
  const cardId = l.trelloCardId ?? cardIdFromText(l.message);
  if (tipoDe(l) !== "cliente") { if (cardId) await archiveCard(cardId); return; } // postulantes y proveedores no van al tablero de ventas
  if (stage === "ganado") { if (cardId) await api("PUT", `/cards/${cardId}`, { closed: true }); return; } // el trabajo sigue como proyecto
  const listId = (await lists()).byName.get(LEAD_LISTS[stage]);
  if (!listId) return;
  if (cardId) {
    await api("PUT", `/cards/${cardId}`, { idList: listId, closed: false });
    if (!l.trelloCardId) await db.update(leads).set({ trelloCardId: cardId }).where(eq(leads.id, id));
  } else {
    const c = await api("POST", "/cards", { idList: listId, name: l.name, desc: `${MARK} ${[l.helpType, l.comuna, l.phone].filter(Boolean).join(" · ")}` });
    await db.update(leads).set({ trelloCardId: c.id }).where(eq(leads.id, id));
  }
}
async function pushNote(projectId: number, text: string) {
  const [p] = await db.select().from(clientProjects).where(eq(clientProjects.id, projectId)).limit(1);
  const cardId = p?.trelloCardId ?? cardIdFromText(p?.description ?? null);
  if (cardId) await api("POST", `/cards/${cardId}/actions/comments`, { text: `${MARK} ${text}` });
}
const safe = (fn: () => Promise<void>) => { if (enabled()) fn().catch((e) => console.error("trello:", (e as Error).message)); };

// ---------- Trello → Cabina ----------
async function findByCard(cardId: string) {
  const [p] = await db.select().from(clientProjects).where(or(eq(clientProjects.trelloCardId, cardId), like(clientProjects.description, `%[trello:${cardId}]%`))).limit(1);
  if (p) return { project: p, lead: null };
  const [l] = await db.select().from(leads).where(or(eq(leads.trelloCardId, cardId), like(leads.message, `%[trello:${cardId}]%`))).limit(1);
  return { project: null, lead: l ?? null };
}
async function createProjectFromCard(cardId: string, name: string, stage: StageKey) {
  const email = `trello-${cardId}@sin-correo.arquitectochile.com`;
  let [c] = await db.select().from(clients).where(eq(clients.email, email)).limit(1);
  if (!c) [c] = await db.insert(clients).values({ name: `Cliente · ${name}`, email, password: `!sin-acceso-${crypto.randomBytes(12).toString("hex")}`, status: "inactive" }).returning();
  const [p] = await db.insert(clientProjects).values({ clientId: c.id, name, status: stage === "ejecutado" ? "completed" : "permits", boardStage: stage, stageChangedAt: new Date(), trelloCardId: cardId, description: `[trello:${cardId}]` }).returning();
  await recordLedger({ projectId: p.id, action: "Creado desde Trello", role: "Inició", actorType: "system", actorName: "Trello", detail: name });
  return p;
}

async function handleAction(a: any) {
  const card = a?.data?.card;
  if (!card?.id) return;
  const type: string = a.type;
  const { project, lead } = await findByCard(card.id);
  if (type === "commentCard") {
    const text: string = a.data.text ?? "";
    if (text.startsWith(MARK)) return; // vino de la cabina
    if (project) await recordLedger({ projectId: project.id, action: "Comentario en Trello", role: "Diseñó / ejecutó", actorType: "system", actorName: a.memberCreator?.fullName ?? "Trello", detail: text.slice(0, 2000) });
    else if (lead) await db.update(leads).set({ message: `${lead.message ?? ""}\n${new Date().toLocaleDateString("es-CL")}: ${text}`.trim() }).where(eq(leads.id, lead.id));
    return;
  }
  const listName: string | undefined = a.data.listAfter?.name ?? (type === "createCard" ? a.data.list?.name : undefined);
  if (!listName) return;
  const { proj, lead: leadStage } = byListName(listName);
  const when = new Date(a.date ?? Date.now());
  if (project && proj) { await moveProjectStage(project.id, proj, when, "trello"); return; }
  if (lead && leadStage) {
    if (stageOf(lead.status) !== leadStage) await db.update(leads).set({ status: leadStage, stageChangedAt: when }).where(eq(leads.id, lead.id));
    return;
  }
  if (lead && proj) { // un lead ganado pasó a una columna de proyecto: se crea el proyecto y la tarjeta queda con él
    await db.update(leads).set({ status: "ganado", stageChangedAt: when, trelloCardId: null }).where(eq(leads.id, lead.id));
    await createProjectFromCard(card.id, card.name ?? lead.name, proj);
    return;
  }
  if (!project && !lead) {
    if (leadStage) await db.insert(leads).values({ name: card.name ?? "Lead de Trello", email: "", phone: "", source: "Trello", status: leadStage, trelloCardId: card.id, stageChangedAt: when, message: `[trello:${card.id}]` });
    else if (proj) await createProjectFromCard(card.id, card.name ?? "Proyecto de Trello", proj);
  }
}

function validSignature(raw: Buffer, header: string | undefined) {
  if (!SECRET) return true; // sin secreto configurado no se puede verificar (se avisa en el estado)
  if (!header) return false;
  const digest = crypto.createHmac("sha1", SECRET).update(Buffer.concat([raw, Buffer.from(CALLBACK)])).digest("base64");
  const a = Buffer.from(digest), b = Buffer.from(header);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function registerTrelloSync(app: Express, isAdmin: RequestHandler) {
  setObraHooks({ changed: (id) => safe(() => pushProject(id)), note: (id, t) => safe(() => pushNote(id, t)) });
  setLeadHook((id) => safe(() => pushLead(id)));
  setLeadDeletedHook((l) => safe(async () => { const c = l.trelloCardId ?? cardIdFromText(l.message); if (c) await archiveCard(c); }));

  app.head("/api/webhooks/trello", (_req, res) => res.sendStatus(200)); // Trello comprueba la dirección antes de crear el aviso
  app.post("/api/webhooks/trello", async (req, res) => {
    const raw: Buffer | undefined = (req as any).rawBody;
    if (!enabled() || !raw || !validSignature(raw, req.headers["x-trello-webhook"] as string | undefined)) return res.sendStatus(401);
    res.sendStatus(200);
    try { await handleAction(req.body?.action); } catch (e) { console.error("trello webhook:", (e as Error).message); }
  });

  app.get("/api/office/admin/trello", isAdmin, async (_req, res) => {
    if (!enabled()) return res.json({ enabled: false, verified: false, webhook: false, missingLists: [] });
    try {
      const l = await lists();
      const missingLists = [...Object.values(PROJECT_LISTS), ...Object.values(LEAD_LISTS)].filter((n) => !l.byName.has(n));
      const hooks: { callbackURL: string; active: boolean }[] = await api("GET", `/tokens/${TOKEN}/webhooks`);
      res.json({ enabled: true, verified: !!SECRET, webhook: hooks.some((h) => h.callbackURL === CALLBACK && h.active), missingLists });
    } catch (e) { res.json({ enabled: true, verified: !!SECRET, webhook: false, error: (e as Error).message, missingLists: [] }); }
  });

  // Activa el aviso de Trello hacia el portal (se hace una sola vez)
  app.post("/api/office/admin/trello/conectar", isAdmin, async (_req, res) => {
    if (!enabled()) return res.status(400).json({ error: "Faltan TRELLO_KEY y TRELLO_TOKEN en el servidor." });
    try {
      const board = await api("GET", `/boards/${BOARD}`, { fields: "id" });
      const hooks: { id: string; callbackURL: string }[] = await api("GET", `/tokens/${TOKEN}/webhooks`);
      if (!hooks.some((h) => h.callbackURL === CALLBACK)) await api("POST", "/webhooks", { callbackURL: CALLBACK, idModel: board.id, description: "Cabina ArquitectoChile" });
      res.json({ ok: true });
    } catch (e) { res.status(502).json({ error: (e as Error).message }); }
  });
}
