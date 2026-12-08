import type { Express, RequestHandler } from "express";
import { and, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { db } from "./db";
import { clientPayments, clientProjects, collaborators, officeQuotes, officeRfqs, officeTaskFiles, officeTasks, permitEvents } from "@shared/schema";

/**
 * Resumen visual del panel de administración: cifras, proyectos con su etapa,
 * lo que requiere atención y los últimos archivos subidos. Solo lectura.
 */
const STAGES = ["Cotización", "Arranque", "Diseño", "Revisión", "Aprobado", "Entregado"] as const;
const DAY = 86_400_000;
const WAITING_DOM = ["ingresado", "reingresado"];

export type PermitRow = { projectId: number; kind: string; date: Date; comuna: string | null };

/**
 * Radar DOM: cada vez que un expediente entra (ingreso o reingreso) y la DOM responde
 * (observa o aprueba), eso es una "revisión". Aquí se mide cuántos días tardó y si fue observada.
 */
export function domReviews(events: PermitRow[]) {
  const byProject = new Map<number, PermitRow[]>();
  events.forEach((e) => byProject.set(e.projectId, [...(byProject.get(e.projectId) ?? []), e]));
  const reviews: { comuna: string; days: number; observed: boolean }[] = [];
  byProject.forEach((list) => {
    list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    list.forEach((e, i) => {
      if (!WAITING_DOM.includes(e.kind)) return;
      const answer = list.slice(i + 1).find((x) => x.kind === "observado" || x.kind === "aprobado");
      if (!answer) return;
      reviews.push({ comuna: (e.comuna ?? answer.comuna ?? "Sin comuna").trim() || "Sin comuna", days: Math.round((new Date(answer.date).getTime() - new Date(e.date).getTime()) / DAY), observed: answer.kind === "observado" });
    });
  });
  const byComuna = new Map<string, { days: number[]; observed: number }>();
  reviews.forEach((r) => { const c = byComuna.get(r.comuna) ?? { days: [], observed: 0 }; c.days.push(r.days); if (r.observed) c.observed++; byComuna.set(r.comuna, c); });
  return Array.from(byComuna.entries())
    .map(([comuna, c]) => ({ comuna, reviews: c.days.length, avgDays: Math.round(c.days.reduce((a, d) => a + d, 0) / c.days.length), observedPct: Math.round((100 * c.observed) / c.days.length) }))
    .sort((a, b) => b.reviews - a.reviews)
    .slice(0, 6);
}

export function registerDashboardRoutes(app: Express, isAdmin: RequestHandler) {
  app.get("/api/office/admin/dashboard", isAdmin, async (_req, res) => {
    const now = Date.now();
    const week = now + 7 * 86_400_000;
    const tasks = await db
      .select({ t: officeTasks, who: collaborators.name, specialty: collaborators.specialty })
      .from(officeTasks)
      .leftJoin(collaborators, eq(collaborators.id, officeTasks.collaboratorId));
    const pids = Array.from(new Set(tasks.map((r) => r.t.projectId).filter((i): i is number => i !== null)));
    const projects = pids.length ? await db.select().from(clientProjects).where(inArray(clientProjects.id, pids)) : [];
    const rfqs = await db.select().from(officeRfqs).where(eq(officeRfqs.status, "open"));
    const quoteCounts = rfqs.length
      ? await db.select({ rfqId: officeQuotes.rfqId, n: sql<number>`count(*)::int` }).from(officeQuotes).where(inArray(officeQuotes.rfqId, rfqs.map((r) => r.id))).groupBy(officeQuotes.rfqId)
      : [];
    const qn = new Map(quoteCounts.map((q) => [q.rfqId, q.n]));
    const pending = await db
      .select({ f: officeTaskFiles, task: officeTasks.title, projectId: officeTasks.projectId, specialty: collaborators.specialty })
      .from(officeTaskFiles)
      .innerJoin(officeTasks, eq(officeTasks.id, officeTaskFiles.taskId))
      .leftJoin(collaborators, eq(collaborators.id, officeTasks.collaboratorId))
      .where(and(ne(officeTaskFiles.kind, "invoice"), isNull(officeTaskFiles.approvedAt), isNull(officeTaskFiles.returnedNote)))
      .orderBy(desc(officeTaskFiles.uploadedAt))
      .limit(5);
    const recent = await db
      .select({ f: officeTaskFiles, specialty: collaborators.specialty })
      .from(officeTaskFiles)
      .innerJoin(officeTasks, eq(officeTasks.id, officeTaskFiles.taskId))
      .leftJoin(collaborators, eq(collaborators.id, officeTasks.collaboratorId))
      .orderBy(desc(officeTaskFiles.uploadedAt))
      .limit(6);

    // ----- Torre de control: dinero y permisos -----
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    const payments = await db
      .select({ p: clientPayments, code: clientProjects.code, name: clientProjects.name })
      .from(clientPayments)
      .innerJoin(clientProjects, eq(clientProjects.id, clientPayments.projectId));
    const unpaid = payments.filter((r) => r.p.status !== "paid");
    const overdue = unpaid.filter((r) => new Date(r.p.dueDate).getTime() < now);
    const incomeMonth = payments.filter((r) => r.p.status === "paid" && r.p.paidDate && new Date(r.p.paidDate) >= monthStart).reduce((a, r) => a + Number(r.p.amount), 0);

    const events: PermitRow[] = await db.select({ projectId: permitEvents.projectId, kind: permitEvents.kind, date: permitEvents.date, comuna: permitEvents.comuna }).from(permitEvents);
    const inProcess = await db.select().from(clientProjects).where(inArray(clientProjects.permitStatus, ["ingresado", "reingresado", "observado"]));
    const permits = inProcess
      .map((p) => {
        const last = events.filter((e) => e.projectId === p.id && e.kind === p.permitStatus).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
        const days = last ? Math.floor((now - new Date(last.date).getTime()) / DAY) : null;
        return { id: p.id, code: p.code, name: p.name, comuna: p.comuna, status: p.permitStatus!, waitingOn: p.permitStatus === "observado" ? "nosotros" : "DOM", days };
      })
      .sort((a, b) => (b.days ?? -1) - (a.days ?? -1));
    const radar = domReviews(events);

    const pmap = new Map(projects.map((p) => [p.id, p]));
    const open = tasks.filter((r) => r.t.status !== "done");
    const byProject = new Map<number, typeof tasks>();
    tasks.forEach((r) => { if (r.t.projectId) byProject.set(r.t.projectId, [...(byProject.get(r.t.projectId) ?? []), r]); });

    const projectRows = Array.from(byProject.entries())
      .map(([id, rows]) => {
        const p = pmap.get(id);
        const openRows = rows.filter((r) => r.t.status !== "done");
        let stage = 5;
        if (openRows.some((r) => r.t.kickoffRequired && !r.t.kickoffDoneAt)) stage = 1;
        else if (openRows.some((r) => r.t.status === "todo" || r.t.status === "doing")) stage = 2;
        else if (openRows.some((r) => r.t.status === "review")) stage = 3;
        else if (rows.length) stage = 4;
        if (rfqs.some((q) => q.projectId === id) && stage > 1 && openRows.length === 0) stage = 0;
        const dues = openRows.map((r) => r.t.dueDate).filter((d): d is Date => d !== null).map((d) => new Date(d).getTime());
        const next = dues.length ? Math.min(...dues) : null;
        return { id, code: p?.code ?? null, name: p?.name ?? "Proyecto", bim: p?.bimRequired ?? false, stage, nextDue: next ? new Date(next).toISOString() : null, openTasks: openRows.length };
      })
      .filter((p) => p.openTasks > 0 || p.stage < 5)
      .sort((a, b) => (a.nextDue ?? "9").localeCompare(b.nextDue ?? "9"))
      .slice(0, 8);

    const attention: { tone: "red" | "orange"; title: string; detail: string; action: string; tab: string; taskId?: number; rfqId?: number }[] = [];
    pending.forEach((r) => attention.push({ tone: "red", title: `Revisar ${r.task}`, detail: `${pmap.get(r.projectId ?? -1)?.code ?? "Sin proyecto"}, archivo subido por ${r.specialty ?? "colaborador"}`, action: "Revisar", tab: "oficina", taskId: r.f.taskId }));
    open.filter((r) => r.t.dueDate && new Date(r.t.dueDate).getTime() < now).forEach((r) => attention.push({ tone: "red", title: `Entrega atrasada: ${r.t.title}`, detail: `${r.who ?? ""}, vencía el ${new Date(r.t.dueDate!).toLocaleDateString("es-CL")}`, action: "Ver", tab: "oficina", taskId: r.t.id }));
    rfqs.filter((q) => (qn.get(q.id) ?? 0) > 0).forEach((q) => attention.push({ tone: "orange", title: `Elegir proyectista: ${q.title}`, detail: `${qn.get(q.id)} cotización(es) para comparar`, action: "Comparar", tab: "oficina", rfqId: q.id }));
    open.filter((r) => r.t.acceptedAt && r.t.advancePercent > 0 && !r.t.advancePaidAt).forEach((r) => attention.push({ tone: "orange", title: `Pagar anticipo: ${r.t.title}`, detail: "Sin anticipo no parte el plazo", action: "Registrar", tab: "oficina", taskId: r.t.id }));

    overdue.forEach((r) => attention.push({ tone: "red", title: `Cobro vencido: ${r.p.description}`, detail: `${r.code ?? r.name}, ${Math.round(Number(r.p.amount)).toLocaleString("es-CL", { style: "currency", currency: "CLP" })}, vencía el ${new Date(r.p.dueDate).toLocaleDateString("es-CL")}`, action: "Ver", tab: "clientes" }));
    permits.filter((p) => p.waitingOn === "nosotros").forEach((p) => attention.push({ tone: (p.days ?? 0) > 30 ? "red" : "orange", title: `Responder observaciones: ${p.code ?? p.name}`, detail: `${p.comuna ? `DOM ${p.comuna}, ` : ""}${p.days === null ? "sin fecha registrada" : `observado hace ${p.days} días`}`, action: "Ver", tab: "clientes" }));
    attention.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "red" ? -1 : 1));

    const owed = tasks.filter((r) => r.t.fee !== null && r.t.feeStatus !== "paid");
    res.json({
      stages: STAGES,
      kpis: {
        activeProjects: projectRows.filter((p) => p.openTasks > 0).length,
        bimProjects: projectRows.filter((p) => p.bim && p.openTasks > 0).length,
        dueThisWeek: open.filter((r) => r.t.dueDate && new Date(r.t.dueDate).getTime() <= week).length,
        openRfqs: rfqs.length,
        quotes: quoteCounts.reduce((a, q) => a + q.n, 0),
        feesOwed: owed.reduce((a, r) => a + Number(r.t.fee ?? 0), 0),
        invoices: owed.filter((r) => r.t.feeStatus === "invoiced").length,
        incomeMonth,
        receivable: unpaid.reduce((a, r) => a + Number(r.p.amount), 0),
        overdueCount: overdue.length,
        permitsInProcess: permits.length,
      },
      permits: permits.slice(0, 8),
      radar,
      projects: projectRows,
      attention: attention.slice(0, 8),
      recentFiles: recent.map((r) => ({ id: r.f.id, name: r.f.stdName ?? r.f.name, kind: r.f.kind, who: r.specialty ?? "Colaborador", at: r.f.uploadedAt })),
    });
  });
}
