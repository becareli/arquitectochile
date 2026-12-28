import crypto from "node:crypto";
import express, { type Express, type RequestHandler } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { sentBudgetFiles, sentBudgets } from "@shared/schema";
import { hoyChile, NOMBRE_SERVICIO, proximoPaso, SERVICIOS_PRESUPUESTO, siguienteDia, sumarDias, VALIDEZ_DIAS, type ServicioPresupuesto } from "@shared/presupuestos";
import { enviarTelegram, esc } from "./aviso-telegram";

/**
 * Presupuestos enviados. Los automáticos los registra n8n al enviarlos (/intake/presupuesto y su PDF);
 * los hechos a mano se agregan en la cabina y cada mañana avisan por Telegram cuando toca seguirlos.
 */

const MAX_PDF = 3 * 1024 * 1024;
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((f) => !Number.isNaN(Date.parse(f)));
const texto = (max: number) => z.string().trim().max(max).default("");
const monto = z.coerce.number().int().nonnegative().max(2_000_000_000);

const intakeInput = z.object({
  folio: z.coerce.string().trim().min(1).max(60), servicio: z.enum(SERVICIOS_PRESUPUESTO), nombre: texto(200), email: texto(200),
  telefono: z.coerce.string().max(60).default(""), direccion: texto(300), comuna: texto(200), total: monto.optional(),
});
const manualInput = z.object({
  service: z.enum(SERVICIOS_PRESUPUESTO), clientName: z.string().trim().min(2).max(200), address: z.string().trim().min(5).max(300),
  comuna: texto(200), email: texto(200), phone: texto(60), folio: texto(60), amount: monto.optional(), sentDate: fecha,
  validUntil: fecha.optional(), automatic: z.boolean().default(false), pdf: z.string().max(Math.ceil(MAX_PDF / 3) * 4 + 4).optional(),
});
const cambioInput = z.object({
  status: z.enum(["enviado", "respondio", "aceptado", "no_resulto"]).optional(),
  seguido: z.boolean().optional(),
  pdf: manualInput.shape.pdf,
});

const esPdf = (b: Buffer) => b.length > 4 && b.length <= MAX_PDF && b.subarray(0, 5).toString("latin1") === "%PDF-";

function claveValida(given: string) {
  const key = process.env.LEADS_INTAKE_KEY;
  const a = Buffer.from(given), b = Buffer.from(key ?? "");
  return Boolean(key) && a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function guardarPdf(budgetId: number, pdf: Buffer) {
  const content = pdf.toString("base64");
  await db.insert(sentBudgetFiles).values({ budgetId, content }).onConflictDoUpdate({ target: sentBudgetFiles.budgetId, set: { content } });
  await db.update(sentBudgets).set({ hasPdf: true }).where(eq(sentBudgets.id, budgetId));
}

/** El cliente respondió o pagó la reserva: se refleja en la fila del mismo folio. */
export async function marcarPresupuesto(folio: string | undefined | null, status: "respondio" | "aceptado") {
  if (!folio) return;
  try {
    const where = status === "respondio" ? and(eq(sentBudgets.folio, folio), eq(sentBudgets.status, "enviado")) : eq(sentBudgets.folio, folio);
    await db.update(sentBudgets).set({ status }).where(where);
  } catch (e) {
    console.error("marcarPresupuesto:", (e as Error).message); // nunca frena la reserva ni el aviso
  }
}

export async function listarPresupuestos() {
  return db.select().from(sentBudgets).orderBy(desc(sentBudgets.sentDate), desc(sentBudgets.id)).limit(500);
}

/** Aviso diario (desde las 9:00 de Chile) de los presupuestos a mano que toca seguir. */
async function avisarSeguimientos() {
  const hora = Number(new Date().toLocaleString("en-US", { timeZone: "America/Santiago", hour: "numeric", hourCycle: "h23" }));
  if (hora < 9 || hora > 20) return;
  const hoy = hoyChile();
  const toca = (await listarPresupuestos()).filter((b) => !b.automatic && b.status === "enviado" && b.remindedDate !== hoy && proximoPaso(b, hoy).atrasado);
  if (!toca.length) return;
  await enviarTelegram(["📋 <b>Presupuestos por seguir hoy</b>", ...toca.slice(0, 20).map((b) => `• ${esc(proximoPaso(b, hoy).accion)}: <b>${esc(b.clientName)}</b> · ${esc(b.address)}${b.phone ? ` · ${esc(b.phone)}` : ""}`), `<a href="https://portal.arquitectochile.com/admin/portal">Abrir la cabina</a>`].join("\n"));
  for (const b of toca) await db.update(sentBudgets).set({ remindedDate: hoy }).where(eq(sentBudgets.id, b.id));
}

export function registerPresupuestosRoutes(app: Express, isAdmin: RequestHandler) {
  // ---------- n8n: se envió un presupuesto automático ----------
  app.post("/api/office/intake/presupuesto", async (req, res) => {
    if (!claveValida(String(req.headers["x-intake-key"] ?? ""))) return res.status(401).json({ error: "No autorizado." });
    const parsed = intakeInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Datos inválidos." });
    const d = parsed.data, sentDate = hoyChile();
    const datos = {
      service: d.servicio, clientName: d.nombre || d.email || "Sin nombre", email: d.email || null, phone: d.telefono || null,
      address: d.direccion || "(sin dirección)", comuna: d.comuna || null, amount: d.total ?? null,
      sentDate, validUntil: sumarDias(sentDate, VALIDEZ_DIAS[d.servicio]), status: "enviado", automatic: true,
    };
    const [fila] = await db.insert(sentBudgets).values({ folio: d.folio, ...datos }).onConflictDoUpdate({ target: sentBudgets.folio, set: { ...datos, amount: d.total ?? sql`${sentBudgets.amount}` } }).returning();
    res.json({ ok: true, id: fila.id });
  });

  app.put("/api/office/intake/presupuesto/:folio/pdf", express.raw({ type: () => true, limit: MAX_PDF }), async (req, res) => {
    if (!claveValida(String(req.headers["x-intake-key"] ?? ""))) return res.status(401).json({ error: "No autorizado." });
    if (!Buffer.isBuffer(req.body) || !esPdf(req.body)) return res.status(400).json({ error: "No es un PDF válido." });
    const [fila] = await db.select().from(sentBudgets).where(eq(sentBudgets.folio, req.params.folio)).limit(1);
    if (!fila) return res.status(404).json({ error: "Folio sin registrar." });
    await guardarPdf(fila.id, req.body);
    res.json({ ok: true });
  });

  // ---------- Cabina ----------
  app.get("/api/office/admin/presupuestos", isAdmin, async (_req, res) => res.json(await listarPresupuestos()));

  app.post("/api/office/admin/presupuestos", isAdmin, async (req, res) => {
    const parsed = manualInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Revise el cliente, la dirección exacta y la fecha de envío." });
    const { pdf, validUntil, folio, email, phone, comuna, amount, ...d } = parsed.data;
    const archivo = pdf ? Buffer.from(pdf, "base64") : null;
    if (archivo && !esPdf(archivo)) return res.status(400).json({ error: "El archivo debe ser un PDF de hasta 3 MB." });
    if (folio) {
      const [existe] = await db.select().from(sentBudgets).where(eq(sentBudgets.folio, folio)).limit(1);
      if (existe) return res.status(409).json({ error: `El folio ${folio} ya está registrado.` });
    }
    const [fila] = await db.insert(sentBudgets).values({
      ...d, folio: folio || null, email: email || null, phone: phone || null, comuna: comuna || null, amount: amount ?? null,
      validUntil: validUntil ?? sumarDias(d.sentDate, VALIDEZ_DIAS[d.service]),
    }).returning();
    if (archivo) await guardarPdf(fila.id, archivo);
    res.status(201).json({ ok: true, id: fila.id });
  });

  app.patch("/api/office/admin/presupuestos/:id", isAdmin, async (req, res) => {
    const id = Number(req.params.id), parsed = cambioInput.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: "Datos inválidos." });
    const [fila] = await db.select().from(sentBudgets).where(eq(sentBudgets.id, id)).limit(1);
    if (!fila) return res.status(404).json({ error: "No encontrado." });
    const { status, seguido, pdf } = parsed.data;
    if (pdf) {
      const archivo = Buffer.from(pdf, "base64");
      if (!esPdf(archivo)) return res.status(400).json({ error: "El archivo debe ser un PDF de hasta 3 MB." });
      await guardarPdf(id, archivo);
    }
    const cambios = { ...(status ? { status } : {}), ...(seguido ? { followDay: siguienteDia(fila) } : {}) };
    if (Object.keys(cambios).length) await db.update(sentBudgets).set(cambios).where(eq(sentBudgets.id, id));
    res.json({ ok: true });
  });

  app.delete("/api/office/admin/presupuestos/:id", isAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: "Datos inválidos." });
    await db.delete(sentBudgetFiles).where(eq(sentBudgetFiles.budgetId, id));
    await db.delete(sentBudgets).where(eq(sentBudgets.id, id));
    res.json({ ok: true });
  });

  app.get("/api/office/admin/presupuestos/:id/pdf", isAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).end();
    const [r] = await db.select({ b: sentBudgets, content: sentBudgetFiles.content }).from(sentBudgets)
      .innerJoin(sentBudgetFiles, eq(sentBudgetFiles.budgetId, sentBudgets.id)).where(eq(sentBudgets.id, id)).limit(1);
    if (!r) return res.status(404).json({ error: "Sin PDF." });
    const nombre = `Presupuesto ${NOMBRE_SERVICIO[r.b.service as ServicioPresupuesto] ?? ""} - ${[r.b.address, r.b.comuna].filter(Boolean).join(", ")}.pdf`.replace(/[\\/:*?"<>|\r\n]/g, " ");
    res.set({ "Content-Type": "application/pdf", "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(nombre)}`, "Cache-Control": "private, no-store" });
    res.send(Buffer.from(r.content, "base64"));
  });

  const revisar = () => avisarSeguimientos().catch((e) => console.error("seguimiento presupuestos:", (e as Error).message));
  setTimeout(revisar, 60_000).unref();
  setInterval(revisar, 30 * 60_000).unref();
}
