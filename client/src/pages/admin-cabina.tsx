import { useState, type CSSProperties, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Drawer } from "@/components/BrandUI";
import { TIPOS, TIPO_LABEL, type Tipo } from "@shared/contactos";
import ReservaForm, { type PresupuestoLead } from "@/components/reserva-form";
import Presupuestos from "@/components/presupuestos";
import TableroObra, { waLink as waText } from "@/pages/admin-obra";

/**
 * Cabina de mando: una sola página con todo el negocio.
 * Resumen · Ventas y finanzas · Marketing · Leads · Operaciones · SOP y colaboradores
 * · Desarrollo del plan · Mapa del negocio · Agentes · Misión y visión.
 * Solo muestra datos reales; lo que aún no tiene fuente dice "Por conectar".
 */

type Lead = { presupuesto?: PresupuestoLead | null; id: number; name: string; address?: string | null; stage: string; service: string | null; comuna: string | null; source: string; value: number | null; nextAction: string | null; days: number; phone: string | null; email: string | null; notes: string | null; createdAt: string; missing?: string[]; duplicateOf?: { id: number; name: string } | null };
type Cabina = {
  generatedAt: string;
  health: { total: number | null; finanzas: number | null; ventas: number | null; operaciones: number | null; marketing: number | null };
  goal: { target: number; ytd: number };
  permitsApprovedYear: number;
  kpis: { incomeMonth: number; receivable: number; payable: number; activeProjects: number; permitsInProcess: number; leadsMonth: number; winRate: number | null; pipelineValue: number };
  cash: { months: { label: string; income: number; expense: number }[]; aging: number[]; overdueAmount: number };
  lines: { key: string; name: string; amount: number }[];
  funnel: { visits: number | null; leads: number; diagnostico: number; cotizado: number; ganado: number };
  sources: { name: string; n: number }[];
  leads: Lead[];
  gantt: { id: number; code: string | null; name: string; line: string | null; comuna: string | null; status: string; permitStatus: string | null; progress: number; start: string; end: string; health: "ok" | "riesgo" | "atrasado" }[];
  radar: { comuna: string; reviews: number; avgDays: number; observedPct: number }[];
  quality: { onTime: number | null; ratingAvg: number | null; nps: number | null; feedbackCount: number };
  collab: { active: number; onboarding: number; dueWeek: number; overdue: number; payable: number; invoices: number; openRfqs: number; quotes: number; capacity: { name: string; open: number; people: number; load: number }[] };
  plan: { id: number; axis: string; text: string; urgent: boolean; done: boolean; doneAt: string | null }[];
  briefing: { tone: "red" | "orange" | "blue"; axis: string; title: string; detail: string; action: string; href: string }[];
  feed: { at: string; who: string; what: string }[];
  money: { id: number; projectId: number; project: string; projectName: string; client: string; phone: string | null; email: string | null; description: string; amount: number; dueDate: string; triggerStage: string | null; triggeredAt: string | null; ready: boolean; late: boolean }[];
};

const K = { navy: "#0F172A", orange: "#F97316", orangeText: "#C2410C", blue: "#1E7DBE", blueLight: "#4FA3DB", deep: "#1E4E86", ink: "#263238", muted: "#5B6573", line: "#E3E8EE", soft: "#EEF2F6", surface: "#F4F7FA", red: "#B91C1C" };
const PALETTE = [K.navy, K.blue, K.orange, K.blueLight, "#8A94A0", "#C9D3DE", K.deep, "#FDBA74"];
const plata = (n: number) => (Math.abs(n) >= 1_000_000 ? `$${(n / 1_000_000).toLocaleString("es-CL", { maximumFractionDigits: 1 })} M` : `$${Math.round(n).toLocaleString("es-CL")}`);
const AXES: Record<string, string> = { "00": "Dirección", "01": "Operaciones", "02": "Ventas", "03": "Marketing", "04": "Equipo", "05": "Tecnología" };
const STAGES: { key: string; label: string; color: string }[] = [
  { key: "nuevo", label: "Nuevo", color: "#8A94A0" }, { key: "contactado", label: "Contactado", color: K.blueLight }, { key: "diagnostico", label: "Diagnóstico", color: K.blue },
  { key: "cotizado", label: "Cotizado", color: K.deep }, { key: "negociacion", label: "Negociación", color: K.orange }, { key: "ganado", label: "Ganado", color: K.navy },
];
const LOST = { key: "perdido", label: "Perdido", color: K.red };
const RESENA_URL = "https://g.page/r/CaKadtGO3qN9EBM/review";
const waResena = (phone: string, name: string) => { const p = waLink(phone); const n = (name || "").trim().split(/\s+/)[0]; return `${p}?text=${encodeURIComponent(`Hola${n ? " " + n : ""}, ¿sería tan amable de dejarme una breve reseña en Google? Me sirve bastante: ${RESENA_URL} ¡Muchas gracias! Patricio Becar, ArquitectoChile.com`)}`; };
const waLink = (phone: string) => { let d = phone.replace(/\D/g, ""); if (d.length === 9 && d.startsWith("9")) d = `56${d}`; return `https://wa.me/${d}`; };
type LeadEdit = { name: string; phone: string; email: string; comuna: string; helpType: string; value: string; nextAction: string; notes: string; stage: string; kind: Tipo };
const HEALTH_COLOR = { ok: K.blue, riesgo: K.orange, atrasado: K.red } as const;
const TONE = { red: { bg: "#FEF2F2", dot: K.red }, orange: { bg: "#FFF7ED", dot: K.orange }, blue: { bg: "#F4F7FA", dot: K.blue } } as const;

const card: CSSProperties = { background: "#fff", border: `1px solid ${K.line}`, borderRadius: 16, padding: 24, boxSizing: "border-box", minWidth: 0 };
const lbl: CSSProperties = { fontSize: 12, fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", color: K.muted };
const grid = (min: number): CSSProperties => ({ display: "grid", gridTemplateColumns: `repeat(auto-fit,minmax(min(${min}px,100%),1fr))`, gap: 20 });

function Section({ id, title, source, children }: { id: string; title: string; source?: string; children: ReactNode }) {
  return (
    <section id={id} style={{ display: "flex", flexDirection: "column", gap: 20, scrollMarginTop: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 28, lineHeight: "34px", fontWeight: 800, color: K.navy }}>{title}</h2>
        {source && <span style={{ fontSize: 13, color: K.muted }}>{source}</span>}
      </div>
      {children}
    </section>
  );
}
const H3 = ({ children, aside }: { children: ReactNode; aside?: ReactNode }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
    <h3 style={{ margin: 0, fontSize: 18, lineHeight: "24px", fontWeight: 700, color: K.navy }}>{children}</h3>{aside}
  </div>
);
const Dot = ({ c, s = 10 }: { c: string; s?: number }) => <span aria-hidden="true" style={{ width: s, height: s, borderRadius: "50%", background: c, flex: "none", display: "inline-block" }} />;
const Bar = ({ v, c, h = 10 }: { v: number; c: string; h?: number }) => (
  <div style={{ height: h, background: K.soft, borderRadius: h / 2 }}><div style={{ height: h, width: `${Math.max(0, Math.min(100, v))}%`, background: c, borderRadius: h / 2 }} /></div>
);
const Chip = ({ children, bg = K.soft, fg = K.navy }: { children: ReactNode; bg?: string; fg?: string }) => (
  <span style={{ display: "inline-flex", alignItems: "center", fontSize: 12, fontWeight: 600, padding: "3px 10px", borderRadius: 999, background: bg, color: fg, whiteSpace: "nowrap" }}>{children}</span>
);
const Pending = ({ what }: { what: string }) => (
  <div style={{ border: `2px dashed ${K.line}`, borderRadius: 12, padding: 16, fontSize: 13, color: K.muted }}><b style={{ color: K.navy }}>Por conectar.</b> {what}</div>
);
const Big = ({ children, color = K.navy }: { children: ReactNode; color?: string }) => <div style={{ fontSize: 24, fontWeight: 800, color, lineHeight: "30px" }}>{children}</div>;

function Donut({ parts, center, sub }: { parts: { v: number; c: string }[]; center: string; sub: string }) {
  const total = parts.reduce((a, p) => a + p.v, 0) || 1;
  let acc = 0;
  const stops = parts.map((p) => { const a = (100 * acc) / total; acc += p.v; return `${p.c} ${a}% ${(100 * acc) / total}%`; }).join(",");
  return (
    <div role="img" aria-label={`${center} ${sub}`} style={{ width: 160, height: 160, borderRadius: "50%", flex: "none", background: parts.length ? `conic-gradient(${stops})` : K.soft, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 96, height: 96, borderRadius: "50%", background: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: K.navy }}>{center}</div><div style={{ fontSize: 11, color: K.muted }}>{sub}</div>
      </div>
    </div>
  );
}

function Gauge({ value }: { value: number | null }) {
  const v = value ?? 0;
  return (
    <div style={{ position: "relative", width: 200, height: 118, flex: "none" }}>
      <svg width="200" height="118" viewBox="0 0 200 118" aria-hidden="true">
        <path d="M20 105 A80 80 0 0 1 180 105" fill="none" stroke={K.line} strokeWidth="18" strokeLinecap="round" />
        {value !== null && <path d="M20 105 A80 80 0 0 1 180 105" fill="none" stroke={v >= 70 ? K.blue : v >= 50 ? K.orange : K.red} strokeWidth="18" strokeLinecap="round" strokeDasharray={`${(251.3 * v) / 100} 252`} />}
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 4, textAlign: "center" }}>
        <div style={{ fontSize: 42, fontWeight: 800, color: K.navy, lineHeight: "44px" }}>{value ?? "—"}</div>
        <div style={{ fontSize: 12, color: K.muted }}>{value === null ? "faltan datos" : "de 100"}</div>
      </div>
    </div>
  );
}

function CashChart({ months }: { months: Cabina["cash"]["months"] }) {
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
  const y = (v: number) => 200 - (170 * v) / max;
  let bal = 0;
  const balances = months.map((m) => (bal += m.income - m.expense));
  const bMin = Math.min(0, ...balances), bMax = Math.max(1, ...balances);
  const yb = (v: number) => 190 - (160 * (v - bMin)) / (bMax - bMin || 1);
  return (
    <svg viewBox="0 0 560 230" style={{ width: "100%", height: "auto" }} role="img" aria-label="Ingresos, egresos y flujo acumulado de los últimos 6 meses">
      {[200, 150, 100, 50].map((g) => <line key={g} x1="30" y1={g} x2="550" y2={g} stroke={K.soft} />)}
      {months.map((m, i) => {
        const x = 40 + i * 88;
        return (
          <g key={i}>
            <rect x={x} y={y(m.income)} width="24" height={200 - y(m.income)} rx="3" fill={K.navy} />
            <rect x={x + 26} y={y(m.expense)} width="24" height={200 - y(m.expense)} rx="3" fill="#B8C2CE" />
            <text x={x + 25} y="218" fontSize="12" fill={K.muted} textAnchor="middle" fontFamily="Inter">{m.label}</text>
          </g>
        );
      })}
      <polyline points={balances.map((b, i) => `${65 + i * 88},${yb(b)}`).join(" ")} fill="none" stroke={K.orange} strokeWidth="3" />
      {balances.map((b, i) => <circle key={i} cx={65 + i * 88} cy={yb(b)} r="4" fill={K.orange} />)}
    </svg>
  );
}

export default function AdminCabina({ go }: { go: (tab: string) => void }) {
  const qc = useQueryClient();
  const { data, isError } = useQuery({ queryKey: ["cabina"], queryFn: async () => { const r = await fetch("/api/office/admin/cabina", { credentials: "include" }); if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Cabina>; }, refetchInterval: 120_000 });
  const [form, setForm] = useState<{ name: string; phone: string; comuna: string; helpType: string; source: string; value: string } | null>(null);
  const [newTask, setNewTask] = useState({ axis: "02", text: "" });
  const [dragId, setDragId] = useState<number | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);
  const [showLost, setShowLost] = useState(false);
  const [openLead, setOpenLead] = useState<Lead | null>(null);
  const [edit, setEdit] = useState<LeadEdit | null>(null);
  const openCard = (l: Lead) => { setOpenLead(l); setEdit({ name: l.name, phone: l.phone ?? "", email: l.email ?? "", comuna: l.comuna ?? "", helpType: l.service ?? "", value: l.value ? String(Math.round(l.value)) : "", nextAction: l.nextAction ?? "", notes: l.notes ?? "", stage: l.stage, kind: "cliente" }); setErrorLead(null); };
  const [errorLead, setErrorLead] = useState<string | null>(null);
  // Acciones que el servidor puede rechazar (eliminar, unir): el motivo se muestra en la ficha
  const intentar = (method: string, url: string, body?: unknown) => send(method, url, body).then(closeCard).catch((e) => setErrorLead(/"error":"([^"]+)"/.exec((e as Error).message)?.[1] ?? "No se pudo completar. Intente de nuevo."));
  const closeCard = () => { setOpenLead(null); setEdit(null); };
  const moveLead = (id: number, stage: string) => send("PATCH", `/api/office/admin/leads/${id}`, { status: stage });
  const refresh = () => qc.invalidateQueries({ queryKey: ["cabina"] });
  const send = async (method: string, url: string, body?: unknown) => { await apiRequest(method, url, body); refresh(); };
  const jump = (href: string) => (href.startsWith("#") ? document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth" }) : go(href));

  if (isError) return <div style={card}><b>No se pudo cargar la cabina.</b> El servidor no respondió. Si acaba de publicar cambios, actualice el servidor y recargue la página.</div>;
  if (!data) return <p style={{ color: K.muted }}>Cargando la cabina…</p>;

  const k = data.kpis;
  const goalPct = Math.round((100 * data.goal.ytd) / data.goal.target);
  const todo = data.plan.filter((t) => !t.done);
  const done = data.plan.filter((t) => t.done);
  const axisProgress = Object.entries(AXES).map(([code, name]) => { const all = data.plan.filter((t) => t.axis === code); return { code, name, pct: all.length ? Math.round((100 * all.filter((t) => t.done).length) / all.length) : 0, left: all.filter((t) => !t.done).length }; });
  const funnelRows = [
    { stage: "Visitas", v: data.funnel.visits, bg: K.navy, fg: "#fff", w: 100 },
    { stage: "Leads", v: data.funnel.leads, bg: K.deep, fg: "#fff", w: 82 },
    { stage: "Diagnósticos", v: data.funnel.diagnostico, bg: K.blue, fg: "#fff", w: 64 },
    { stage: "Cotizaciones", v: data.funnel.cotizado, bg: K.blueLight, fg: K.navy, w: 48 },
    { stage: "Clientes", v: data.funnel.ganado, bg: K.orange, fg: K.navy, w: 34 },
  ];
  const ganttMin = Math.min(Date.now() - 60 * 86_400_000, ...data.gantt.map((g) => new Date(g.start).getTime()));
  const ganttMax = Math.max(Date.now() + 90 * 86_400_000, ...data.gantt.map((g) => new Date(g.end).getTime()));
  const gx = (d: string | number) => `${(100 * (new Date(d).getTime() - ganttMin)) / (ganttMax - ganttMin)}%`;
  const ticks: { label: string; at: string }[] = [];
  for (let d = new Date(new Date(ganttMin).getFullYear(), new Date(ganttMin).getMonth() + 1, 1); d.getTime() < ganttMax; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) ticks.push({ label: d.toLocaleDateString("es-CL", { month: "short" }).replace(".", ""), at: gx(d.getTime()) });
  const healthParts: [string, number | null][] = [["Finanzas", data.health.finanzas], ["Ventas", data.health.ventas], ["Operaciones", data.health.operaciones], ["Marketing", data.health.marketing]];
  const btn: CSSProperties = { background: K.orange, color: K.navy, border: 0, borderRadius: 8, padding: "10px 14px", font: "700 13px Inter, sans-serif", minHeight: 44, cursor: "pointer" };
  const ghost: CSSProperties = { background: "#fff", color: K.navy, border: `1px solid #C9D3DE`, borderRadius: 8, padding: "8px 12px", font: "600 13px Inter, sans-serif", cursor: "pointer" };
  const input: CSSProperties = { border: `1px solid #C9D3DE`, borderRadius: 8, padding: "10px 12px", font: "14px Inter, sans-serif", minWidth: 0 };
  const NAV = [["resumen", "Resumen"], ["dinero", "Sigue el dinero"], ["ventas", "Ventas y finanzas"], ["marketing", "Marketing"], ["leads", "Leads y viaje del cliente"], ["presupuestos", "Presupuestos"], ["operaciones", "Operaciones"], ["sop", "SOP y colaboradores"], ["desarrollo", "Desarrollo"], ["mapa", "Mapa del negocio"], ["agentes", "Agentes"], ["mision", "Misión y visión"]];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 48, fontFamily: "Inter, system-ui, sans-serif", color: K.ink }}>
      {/* Encabezado */}
      <header style={{ background: K.navy, color: "#fff", borderRadius: 16, padding: "20px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
            <div style={{ background: "#fff", borderRadius: 10, padding: "8px 12px", display: "flex" }}><img src="/images/logo-arquitectochile.png" alt="ArquitectoChile.com" style={{ width: 120, height: "auto", display: "block" }} /></div>
            <div><div style={{ fontSize: 22, fontWeight: 800 }}>Cabina de mando</div><div style={{ fontSize: 13, color: "#C9D3DE" }}>{new Date().toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · actualizado {new Date(data.generatedAt).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}</div></div>
          </div>
          <button type="button" style={btn} onClick={refresh}>Actualizar datos</button>
        </div>
        <nav style={{ display: "flex", flexWrap: "wrap", gap: "6px 20px", fontSize: 14, fontWeight: 600 }}>
          {NAV.map(([id, label]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); jump(`#${id}`); }} style={{ color: "#C9D3DE", textDecoration: "none" }}>{label}</a>)}
        </nav>
      </header>

      {/* 1 · Resumen */}
      <Section id="resumen" title="Resumen">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
          <div style={{ ...card, flex: "1 1 340px", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={lbl}>Salud del negocio</div>
            <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
              <Gauge value={data.health.total} />
              <div style={{ flex: 1, minWidth: 150, display: "flex", flexDirection: "column", gap: 10 }}>
                {healthParts.map(([n, v]) => (
                  <div key={n}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600, color: K.navy }}><span>{n}</span><span>{v ?? "por conectar"}</span></div><div style={{ marginTop: 4 }}><Bar v={v ?? 0} c={(v ?? 0) >= 70 ? K.blue : K.orange} h={8} /></div></div>
                ))}
              </div>
            </div>
            <div style={{ borderTop: `1px solid ${K.soft}`, paddingTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
              <div><div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><b style={{ color: K.navy }}>Meta anual de facturación</b><span>{plata(data.goal.ytd)} de {plata(data.goal.target)} ({goalPct} %)</span></div><div style={{ marginTop: 6 }}><Bar v={goalPct} c={K.navy} /></div></div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><b style={{ color: K.navy }}>Permisos aprobados este año</b><span>{data.permitsApprovedYear}</span></div>
            </div>
          </div>
          <div style={{ ...card, flex: "2 1 560px", display: "flex", flexDirection: "column", gap: 12, border: `2px solid ${K.navy}` }}>
            <H3 aside={<span style={lbl}>Prioridades detectadas hoy</span>}>Briefing del día</H3>
            {data.briefing.length === 0 && <p style={{ margin: 0, fontSize: 14, color: K.muted }}>No hay cobros vencidos, observaciones pendientes, entregas atrasadas ni leads sin seguimiento.</p>}
            {data.briefing.slice(0, 4).map((b, i) => (
              <div key={i} style={{ display: "flex", gap: 14, alignItems: "center", padding: 14, borderRadius: 12, background: TONE[b.tone].bg, flexWrap: "wrap" }}>
                <Dot c={TONE[b.tone].dot} s={12} />
                <div style={{ flex: 1, minWidth: 220 }}><div style={{ fontSize: 15, fontWeight: 700, color: K.navy }}>{b.title}</div><div style={{ fontSize: 13, color: K.muted }}>{b.detail} · {b.axis}</div></div>
                <button type="button" style={btn} onClick={() => jump(b.href)}>{b.action}</button>
              </div>
            ))}
          </div>
        </div>
        <div style={grid(160)}>
          {[
            { l: "Ingresos del mes", v: plata(k.incomeMonth), n: "Pagos de clientes recibidos" },
            { l: "Por cobrar", v: plata(k.receivable), n: data.cash.overdueAmount ? `${plata(data.cash.overdueAmount)} vencido` : "Nada vencido", warn: data.cash.overdueAmount > 0 },
            { l: "Por pagar", v: plata(k.payable), n: "Honorarios de colaboradores" },
            { l: "Proyectos activos", v: k.activeProjects, n: `${k.permitsInProcess} permisos en la DOM` },
            { l: "Leads del mes", v: k.leadsMonth, n: `Pipeline ${plata(k.pipelineValue)}` },
            { l: "Tasa de cierre", v: k.winRate === null ? "—" : `${k.winRate} %`, n: k.winRate === null ? "Aún sin datos" : "Proyectos ÷ (proyectos + perdidos)" },
          ].map((t) => (
            <div key={t.l} style={{ ...card, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={lbl}>{t.l}</div><div style={{ fontSize: 30, fontWeight: 800, color: K.navy, lineHeight: "34px" }}>{t.v}</div><div style={{ fontSize: 12, fontWeight: 600, color: t.warn ? K.orangeText : K.muted }}>{t.n}</div>
            </div>
          ))}
        </div>
        <div id="dinero" style={{ ...card, display: "flex", flexDirection: "column", gap: 12, scrollMarginTop: 16, border: `2px solid ${K.orange}` }}>
          <H3 aside={<span style={{ fontSize: 13, color: K.muted }}>Próximos 30 días: <b style={{ color: K.navy }}>{plata(data.money.filter((m) => m.ready || new Date(m.dueDate).getTime() <= Date.now() + 30 * 86_400_000).reduce((a, m) => a + m.amount, 0))}</b></span>}>Sigue el dinero · quién le paga y cuándo</H3>
          {data.money.length === 0 && <p style={{ margin: 0, fontSize: 14, color: K.muted }}>No hay cuotas pendientes. Al crear un proyecto, agregue sus cuotas en Clientes → proyecto → Pagos; puede ligar cada una a una etapa (por ejemplo «Cálculo de derechos») para que se active sola.</p>}
          {data.money.slice(0, 6).map((m) => {
            const reminder = `Estimado/a ${m.client}: le recordamos la cuota «${m.description}» del proyecto ${m.projectName}, por ${plata(m.amount)}. Quedamos atentos a su pago y le enviamos la boleta de honorarios correspondiente.\n\nSaludos cordiales,\nArquitectoChile.com`;
            return (
              <div key={m.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: "10px 12px", borderRadius: 10, background: m.late ? "#FEF2F2" : m.ready ? "#FFF7ED" : K.surface, flexWrap: "wrap" }}>
                <Dot c={m.late ? K.red : m.ready ? K.orange : "#8A94A0"} s={12} />
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: K.navy }}>{m.client} · {m.description}</div>
                  <div style={{ fontSize: 12, color: K.muted }}>{m.project} · {m.triggeredAt ? `cobro activado el ${new Date(m.triggeredAt).toLocaleDateString("es-CL")}` : m.triggerStage ? "se activa al llegar a su etapa" : `vence el ${new Date(m.dueDate).toLocaleDateString("es-CL")}`}{m.late ? " · vencido" : ""}</div>
                </div>
                <b style={{ fontSize: 16, color: K.navy }}>{plata(m.amount)}</b>
                {m.phone && (m.ready || m.late) && <a href={waText(m.phone, reminder)} target="_blank" rel="noreferrer" style={{ ...btn, textDecoration: "none", display: "inline-flex", alignItems: "center" }}>Recordar por WhatsApp</a>}
              </div>
            );
          })}
        </div>
      </Section>

      {/* 2 · Ventas y finanzas */}
      <Section id="ventas" title="Ventas y finanzas" source="Fuente: pagos de clientes y honorarios registrados en el portal">
        <div style={grid(420)}>
          <div style={card}>
            <H3 aside={<div style={{ display: "flex", gap: 14, fontSize: 12 }}><span><Dot c={K.navy} /> Ingresos</span><span><Dot c="#B8C2CE" /> Honorarios pagados</span><span><Dot c={K.orange} /> Flujo acumulado</span></div>}>Flujo de caja · 6 meses</H3>
            <div style={{ marginTop: 10 }}><CashChart months={data.cash.months} /></div>
            <p style={{ fontSize: 12, color: K.muted, margin: "6px 0 0" }}>Egresos: por ahora solo honorarios. Arriendo, impuestos, publicidad y software entran cuando se conecte la contabilidad.</p>
          </div>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 12 }}>
            <H3>Ratios financieros</H3>
            <Pending what="Prueba ácida (meta > 1,0), liquidez corriente (1,5 a 2,0), días de cobro (< 30), margen neto (> 20 %) y autonomía de caja necesitan el saldo bancario y las deudas. Se calcularán al conectar la contabilidad o una planilla de caja." />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 16 }}>
              <div><div style={lbl}>Cobrado este año</div><Big>{plata(data.goal.ytd)}</Big></div>
              <div><div style={lbl}>Vencido por cobrar</div><Big color={data.cash.overdueAmount ? K.orangeText : K.navy}>{plata(data.cash.overdueAmount)}</Big></div>
            </div>
          </div>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 16 }}>
            <H3>Ventas por línea de negocio · {new Date().getFullYear()}</H3>
            {data.lines.length === 0 ? <Pending what="Aún no hay pagos cobrados este año. Asigne la línea de negocio en la ficha de cada proyecto (Clientes → proyecto)." /> : (
              <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
                <Donut parts={data.lines.map((l, i) => ({ v: l.amount, c: PALETTE[i % PALETTE.length] }))} center={plata(data.goal.ytd)} sub="año a la fecha" />
                <div style={{ flex: 1, minWidth: 220, display: "flex", flexDirection: "column", gap: 8 }}>
                  {data.lines.map((l, i) => <div key={l.key} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}><Dot c={PALETTE[i % PALETTE.length]} /><span style={{ flex: 1, fontWeight: 600, color: K.navy }}>{l.name}</span><span style={{ color: K.muted }}>{Math.round((100 * l.amount) / (data.goal.ytd || 1))} %</span><b style={{ width: 80, textAlign: "right" }}>{plata(l.amount)}</b></div>)}
                </div>
              </div>
            )}
          </div>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 14 }}>
            <H3>Cuentas por cobrar y por pagar</H3>
            <div style={lbl}>Por cobrar según atraso</div>
            {["Al día", "1–30 días", "31–60 días", "61–90 días", "Más de 90"].map((n, i) => {
              const v = data.cash.aging[i]; const max = Math.max(1, ...data.cash.aging);
              return <div key={n} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}><span style={{ width: 90 }}>{n}</span><div style={{ flex: 1 }}><Bar v={(100 * v) / max} c={[K.blue, K.blueLight, K.orange, K.orange, K.red][i]} /></div><b style={{ width: 80, textAlign: "right" }}>{plata(v)}</b></div>;
            })}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, borderTop: `1px solid ${K.soft}`, paddingTop: 12 }}><span>Honorarios por pagar a colaboradores</span><b>{plata(k.payable)}</b></div>
          </div>
        </div>
      </Section>

      {/* 3 · Marketing */}
      <Section id="marketing" title="Marketing" source="Fuente: leads del portal · visitas y anuncios por conectar">
        <div style={grid(420)}>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }}>
            <H3>Embudo del mes</H3>
            {funnelRows.map((f, i) => {
              const prev = i > 0 ? funnelRows[i - 1].v : null;
              const conv = f.v !== null && prev ? `${Math.round((100 * f.v) / prev)} % del paso anterior` : "";
              return (
                <div key={f.stage} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ flex: 1, display: "flex", justifyContent: "center" }}><div style={{ width: `${f.w}%`, background: f.bg, color: f.fg, borderRadius: 8, padding: "12px 16px", boxSizing: "border-box", display: "flex", justifyContent: "space-between", alignItems: "center", opacity: f.v === null ? 0.45 : 1 }}><span style={{ fontSize: 14, fontWeight: 700 }}>{f.stage}</span><span style={{ fontSize: 20, fontWeight: 800 }}>{f.v ?? "—"}</span></div></div>
                  <div style={{ width: 110, fontSize: 12, color: K.muted, textAlign: "right" }}>{f.v === null ? "por conectar" : conv}</div>
                </div>
              );
            })}
          </div>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 16 }}>
            <H3>Origen de los leads del mes</H3>
            {data.sources.length === 0 ? <Pending what="Todavía no entran leads a la base del portal. Hoy los formularios llegan al correo y el CRM de WhatsApp guarda los suyos aparte; conectarlos es la siguiente etapa." /> : (
              <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
                <Donut parts={data.sources.map((s, i) => ({ v: s.n, c: PALETTE[i % PALETTE.length] }))} center={String(data.sources.reduce((a, s) => a + s.n, 0))} sub="leads" />
                <div style={{ flex: 1, minWidth: 200, display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>{data.sources.map((s, i) => <div key={s.name} style={{ display: "flex", gap: 10, alignItems: "center" }}><Dot c={PALETTE[i % PALETTE.length]} /><span style={{ flex: 1 }}>{s.name}</span><b>{s.n}</b></div>)}</div>
              </div>
            )}
            <Pending what="Visitas web (Search Console), campañas de Meta Ads con costo por lead y redes (Metricool)." />
          </div>
        </div>
      </Section>

      {/* 3b · Leads */}
      <Section id="leads" title="Leads y viaje del cliente" source="Tablero de seguimiento comercial">
        <div style={{ ...card, display: "flex", flexDirection: "column", gap: 14 }}>
          <H3>Viaje del cliente · de desconocido a promotor</H3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(104px,1fr))", gap: 8 }}>
            {[["Descubre", "Google, Meta, YouTube, referido"], ["Se informa", "Landing, VSL, guía"], ["Conversa", "CRM WhatsApp con IA"], ["Diagnóstico", "Formulario + CIP"], ["Cotización", "PDF con folio y QR"], ["Firma", "Contrato + anticipo"], ["Bienvenida", "Portal, video, documentos"], ["Ejecución", "Avance e hitos DOM"], ["Entrega", "Permiso o recepción"], ["Promotor", "Reseña y referido"]].map(([s, t], i) => (
              <div key={s} style={{ borderRadius: 10, padding: 12, border: `2px solid ${K.line}`, display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ width: 26, height: 26, borderRadius: "50%", background: i < 6 ? K.blue : K.navy, color: "#fff", fontSize: 12, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: K.navy }}>{s}</div><div style={{ fontSize: 12, color: K.muted }}>{t}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ ...card, display: "flex", flexDirection: "column", gap: 12 }}>
          <H3 aside={<div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}><a href="https://crm.arquitectochile.com/entrar" target="_blank" rel="noreferrer" style={{ fontSize: 13, fontWeight: 700, color: K.orangeText, alignSelf: "center" }}>Abrir CRM ↗</a><button type="button" style={btn} onClick={() => setForm(form ? null : { name: "", phone: "", comuna: "", helpType: "", source: "WhatsApp", value: "" })}>{form ? "Cerrar" : "Agregar lead"}</button></div>}>Tablero de leads</H3>
          {form && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 8, background: K.surface, padding: 12, borderRadius: 12 }}>
              <input style={input} aria-label="Nombre" placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input style={input} aria-label="Teléfono" placeholder="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <input style={input} aria-label="Comuna" placeholder="Comuna" value={form.comuna} onChange={(e) => setForm({ ...form, comuna: e.target.value })} />
              <input style={input} aria-label="Servicio" placeholder="Servicio (ej. Regularización)" value={form.helpType} onChange={(e) => setForm({ ...form, helpType: e.target.value })} />
              <select style={input} aria-label="Origen" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>{["WhatsApp", "Google", "Meta Ads", "Referido", "Colega", "YouTube", "Blog", "Otro"].map((o) => <option key={o}>{o}</option>)}</select>
              <input style={input} aria-label="Valor estimado" placeholder="Valor estimado ($)" inputMode="numeric" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value.replace(/\D/g, "") })} />
              <button type="button" style={btn} disabled={form.name.length < 2} onClick={() => send("POST", "/api/office/admin/leads", { name: form.name, ...(form.phone ? { phone: form.phone } : {}), ...(form.comuna ? { comuna: form.comuna } : {}), ...(form.helpType ? { helpType: form.helpType } : {}), source: form.source, ...(form.value ? { estimatedValue: Number(form.value) } : {}) }).then(() => setForm(null))}>Guardar lead</button>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 12, color: K.muted }}>
            <span>Arrastre cada tarjeta a su etapa. Haga clic en una tarjeta para ver y editar el detalle.</span>
            <label style={{ display: "flex", gap: 6, alignItems: "center", cursor: "pointer" }}><input type="checkbox" checked={showLost} onChange={(e) => setShowLost(e.target.checked)} /> Mostrar perdidos ({data.leads.filter((l) => l.stage === "perdido").length})</label>
          </div>
          <div style={{ overflowX: "auto" }}>
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${showLost ? 7 : 6},minmax(180px,1fr))`, gap: 12, minWidth: showLost ? 1330 : 1140 }}>
              {(showLost ? [...STAGES, LOST] : STAGES).map((st, si) => {
                const items = data.leads.filter((l) => l.stage === st.key);
                const isOver = overStage === st.key && dragId !== null;
                return (
                  <div key={st.key}
                    onDragOver={(e) => { e.preventDefault(); if (overStage !== st.key) setOverStage(st.key); }}
                    onDragLeave={() => setOverStage((o) => (o === st.key ? null : o))}
                    onDrop={(e) => { e.preventDefault(); const l = data.leads.find((x) => x.id === dragId); setOverStage(null); setDragId(null); if (l && l.stage !== st.key) moveLead(l.id, st.key); }}
                    style={{ background: isOver ? "#E8F2FA" : K.surface, outline: isOver ? `2px dashed ${K.blue}` : "none", borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 10, minHeight: 160, transition: "background .15s" }}>
                    <div style={{ borderTop: `4px solid ${st.color}`, paddingTop: 8, display: "flex", justifyContent: "space-between" }}><b style={{ fontSize: 14, color: K.navy }}>{st.label}</b><span style={{ fontSize: 12, color: K.muted }}>{items.length} · {plata(items.reduce((a, l) => a + (l.value ?? 0), 0))}</span></div>
                    {items.length === 0 && <div style={{ fontSize: 12, color: K.muted }}>{isOver ? "Suelte aquí" : "Sin leads"}</div>}
                    {(st.key === "perdido" ? items : items.slice(0, 20)).map((l) => (
                      <div key={l.id} draggable
                        onDragStart={(e) => { setDragId(l.id); e.dataTransfer.effectAllowed = "move"; }}
                        onDragEnd={() => { setDragId(null); setOverStage(null); }}
                        style={{ background: "#fff", border: `1px solid ${K.line}`, borderRadius: 10, padding: 10, display: "flex", flexDirection: "column", gap: 6, cursor: "grab", opacity: dragId === l.id ? 0.4 : 1, boxShadow: "0 1px 2px rgba(29,37,48,.06)" }}>
                        <button type="button" onClick={() => openCard(l)} style={{ all: "unset", cursor: "pointer", display: "flex", flexDirection: "column", gap: 6 }} aria-label={`Abrir ${l.name}`}>
                          <span style={{ fontSize: 13, fontWeight: 700, color: K.navy }}>{l.address || l.name}</span>
                          {l.address && <span style={{ fontSize: 12, fontWeight: 600, color: K.ink }}>{l.name}</span>}
                          <span style={{ fontSize: 12, color: K.muted }}>{[l.service, l.comuna, l.value ? plata(l.value) : null].filter(Boolean).join(" · ") || "Sin detalle"}</span>
                          <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}><Chip bg="#E8F2FA" fg="#155E9A">{l.source}</Chip><Chip bg={l.days >= 5 ? "#FEF2F2" : l.days >= 3 ? "#FFF1E6" : K.soft} fg={l.days >= 5 ? "#991B1B" : l.days >= 3 ? "#9A3412" : K.navy}>{l.days === 0 ? "hoy" : `${l.days} d`}</Chip>{l.notes ? <Chip>notas</Chip> : null}{l.duplicateOf ? <Chip bg="#FFF1E6" fg="#9A3412">repetido</Chip> : null}</span>
                          {l.missing && (() => { const done = 4 - l.missing.length; const c = done === 4 ? "#15803D" : done >= 2 ? "#B45309" : "#B91C1C"; return (
                            <span title={l.missing.length ? `Falta: ${l.missing.join(", ")}` : "Ficha completa"} style={{ fontSize: 12, color: c, display: "flex", gap: 6, alignItems: "center" }}>
                              <span aria-hidden="true" style={{ letterSpacing: 1 }}>{"●".repeat(done)}{"○".repeat(4 - done)}</span>
                              <span>{l.missing.length ? `Falta: ${l.missing.join(", ")}` : "Ficha completa"}</span>
                            </span>); })()}
                          {l.nextAction && <span style={{ fontSize: 12, borderTop: `1px solid ${K.soft}`, paddingTop: 6, color: K.ink }}>→ {l.nextAction}</span>}
                        </button>
                        {st.key !== "perdido" && (
                          <div style={{ display: "flex", gap: 6 }}>
                            {si > 0 && <button type="button" style={{ ...ghost, padding: "2px 8px", fontSize: 12 }} aria-label={`Mover ${l.name} a ${STAGES[si - 1].label}`} onClick={() => moveLead(l.id, STAGES[si - 1].key)}>←</button>}
                            {si < STAGES.length - 1 && <button type="button" style={{ ...ghost, padding: "2px 8px", fontSize: 12, marginLeft: "auto" }} aria-label={`Mover ${l.name} a ${STAGES[si + 1].label}`} onClick={() => moveLead(l.id, STAGES[si + 1].key)}>→</button>}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <Drawer open={!!openLead && !!edit} onClose={closeCard} title={openLead ? openLead.name : "Lead"}>
          {openLead && edit && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {edit.phone && <a href={`tel:${edit.phone}`} style={{ ...btn, textDecoration: "none", display: "inline-flex", alignItems: "center" }}>Llamar</a>}
                {edit.phone && <a href={waLink(edit.phone)} target="_blank" rel="noreferrer" style={{ ...ghost, textDecoration: "none", display: "inline-flex", alignItems: "center", minHeight: 44 }}>WhatsApp ↗</a>}
                {edit.phone && <a href={waResena(edit.phone, edit.name)} target="_blank" rel="noreferrer" style={{ ...ghost, textDecoration: "none", display: "inline-flex", alignItems: "center", minHeight: 44 }}>Pedir reseña (WhatsApp) ↗</a>}
                {edit.email && <a href={`mailto:${edit.email}`} style={{ ...ghost, textDecoration: "none", display: "inline-flex", alignItems: "center", minHeight: 44 }}>Correo</a>}
              </div>
              <div style={{ fontSize: 12, color: K.muted }}>Origen: {openLead.source} · llegó el {new Date(openLead.createdAt).toLocaleDateString("es-CL")} · {openLead.days} días en esta etapa</div>
              {openLead.duplicateOf && (
                <div style={{ background: "#FFF7ED", borderRadius: 12, padding: 12, fontSize: 13, color: K.ink, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span>Hay otra ficha de la misma persona: <b>{openLead.duplicateOf.name}</b>.</span>
                  <button type="button" style={ghost} onClick={() => intentar("POST", `/api/office/admin/leads/${openLead.id}/unir`, { con: openLead.duplicateOf!.id })}>Unir en esta ficha</button>
                </div>
              )}
              {openLead.stage !== "perdido" && <ReservaForm key={openLead.id} lead={openLead} btn={btn} ghost={ghost} input={input} onDone={() => { setOpenLead({ ...openLead, stage: "ganado" }); setEdit({ ...edit, stage: "ganado", nextAction: "Cobrar la Cuota 1" }); refresh(); }} />}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10 }}>
                {([["name", "Nombre"], ["phone", "Teléfono"], ["email", "Correo"], ["comuna", "Comuna"], ["helpType", "Servicio"], ["value", "Valor estimado ($)"]] as [keyof LeadEdit, string][]).map(([f, label]) => (
                  <label key={f} style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 600, color: K.muted }}>{label}
                    <input style={input} value={edit[f]} inputMode={f === "value" ? "numeric" : undefined} onChange={(e) => setEdit({ ...edit, [f]: f === "value" ? e.target.value.replace(/\D/g, "") : e.target.value })} />
                  </label>
                ))}
              </div>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 600, color: K.muted }}>Quién es
                <select style={input} value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value as Tipo })}>{TIPOS.map((x) => <option key={x} value={x}>{TIPO_LABEL[x]}</option>)}</select>
                {edit.kind !== "cliente" && <span style={{ fontWeight: 400 }}>Al guardar pasa a Oficina y deja de contar como lead.</span>}
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 600, color: K.muted }}>Etapa
                <select style={input} value={edit.stage} onChange={(e) => setEdit({ ...edit, stage: e.target.value })}>{[...STAGES, LOST].map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 600, color: K.muted }}>Próxima acción
                <input style={input} placeholder="Ej. Llamar el jueves para revisar el CIP" value={edit.nextAction} onChange={(e) => setEdit({ ...edit, nextAction: e.target.value })} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 600, color: K.muted }}>Notas
                <textarea style={{ ...input, minHeight: 140, resize: "vertical" }} placeholder="Lo conversado, documentos pendientes, objeciones…" value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} />
              </label>
              {errorLead && <p role="alert" style={{ margin: 0, fontSize: 13, color: K.red }}>{errorLead}</p>}
              <div style={{ display: "flex", gap: 8, justifyContent: "space-between", flexWrap: "wrap" }}>
                <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {openLead.stage !== "perdido" && <button type="button" style={{ ...ghost, minHeight: 44 }} onClick={() => { if (window.confirm("¿Marcar este lead como perdido? Cuenta en la tasa de cierre.")) moveLead(openLead.id, "perdido").then(closeCard); }}>Marcar como perdido</button>}
                  {openLead.stage !== "ganado" && <button type="button" style={{ ...ghost, color: K.red, minHeight: 44 }} onClick={() => { if (window.confirm(`¿Eliminar definitivamente a ${openLead.name}? No se puede deshacer.`)) intentar("DELETE", `/api/office/admin/leads/${openLead.id}`); }}>Eliminar</button>}
                </span>
                <button type="button" style={btn} disabled={edit.name.length < 2} onClick={() => send("PATCH", `/api/office/admin/leads/${openLead.id}`, {
                  name: edit.name, phone: edit.phone, email: edit.email, comuna: edit.comuna, helpType: edit.helpType, nextAction: edit.nextAction, message: edit.notes,
                  ...(edit.value ? { estimatedValue: Number(edit.value) } : {}), ...(edit.stage !== openLead.stage ? { status: edit.stage } : {}), ...(edit.kind !== "cliente" ? { kind: edit.kind } : {}),
                }).then(closeCard)}>Guardar cambios</button>
              </div>
            </div>
          )}
        </Drawer>
      </Section>

      {/* 3c · Presupuestos enviados */}
      <Section id="presupuestos" title="Presupuestos" source="Los del sistema entran solos al enviarse; los hechos a mano se agregan aquí">
        <Presupuestos />
      </Section>

      {/* 4 · Operaciones */}
      <Section id="operaciones" title="Operaciones" source="Fuente: proyectos, tareas e hitos del permiso">
        <TableroObra go={go} />
        <div style={{ ...card, display: "flex", flexDirection: "column", gap: 12 }}>
          <H3 aside={<div style={{ display: "flex", gap: 14, fontSize: 12, flexWrap: "wrap" }}><span><Dot c={K.blue} /> En plazo</span><span><Dot c={K.orange} /> En riesgo</span><span><Dot c={K.red} /> Atrasado</span></div>}>Proyectos en ejecución</H3>
          {data.gantt.length === 0 ? <Pending what="No hay proyectos activos. Cree el proyecto desde Clientes, con fecha de inicio, término estimado y avance." /> : (
            <div style={{ overflowX: "auto" }}><div style={{ minWidth: 900 }}>
              <div style={{ display: "flex", fontSize: 12, fontWeight: 600, color: K.muted, paddingBottom: 6, borderBottom: `1px solid ${K.soft}` }}>
                <div style={{ width: 300, flex: "none" }}>Proyecto</div><div style={{ width: 70, flex: "none", textAlign: "right", paddingRight: 16 }}>Avance</div>
                <div style={{ flex: 1, position: "relative", height: 16 }}>{ticks.map((t) => <span key={t.at} style={{ position: "absolute", left: t.at }}>{t.label}</span>)}</div>
              </div>
              {data.gantt.map((g) => (
                <div key={g.id} style={{ display: "flex", alignItems: "center", padding: "12px 0", borderBottom: `1px solid ${K.soft}` }}>
                  <div style={{ width: 300, flex: "none" }}><div style={{ fontSize: 14, fontWeight: 700, color: K.navy }}>{g.code ? `${g.code} · ` : ""}{g.name}</div><div style={{ fontSize: 12, color: K.muted }}>{[g.line, g.comuna, g.permitStatus ? `permiso ${g.permitStatus}` : null].filter(Boolean).join(" · ") || g.status}</div></div>
                  <div style={{ width: 70, flex: "none", textAlign: "right", paddingRight: 16, fontSize: 15, fontWeight: 800, color: K.navy }}>{g.progress} %</div>
                  <div style={{ flex: 1, position: "relative", height: 28 }}>
                    <div style={{ position: "absolute", top: 6, height: 16, left: gx(g.start), width: `calc(${gx(g.end)} - ${gx(g.start)})`, background: K.line, borderRadius: 8, minWidth: 8 }}><div style={{ height: 16, width: `${g.progress}%`, background: HEALTH_COLOR[g.health], borderRadius: 8 }} /></div>
                    <div style={{ position: "absolute", top: -4, bottom: -4, left: gx(Date.now()), width: 2, background: K.orangeText }} title="Hoy" />
                  </div>
                </div>
              ))}
            </div></div>
          )}
        </div>
        <div style={grid(300)}>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 8 }}>
            <H3>Radar DOM</H3><div style={{ fontSize: 12, color: K.muted }}>Días promedio que tarda cada DOM en responder y cuánto observa</div>
            {data.radar.length === 0 ? <Pending what="Se llena solo al registrar ingresos y respuestas de la DOM en la ficha de cada proyecto." /> : data.radar.map((r) => { const max = Math.max(...data.radar.map((x) => x.avgDays), 1); return (
              <div key={r.comuna} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}><span style={{ width: 96, fontWeight: 600, color: K.navy }}>{r.comuna}</span><div style={{ flex: 1 }}><Bar v={(100 * r.avgDays) / max} c={r.observedPct >= 50 ? K.orange : K.blue} h={12} /></div><b style={{ width: 44, textAlign: "right" }}>{r.avgDays} d</b><span style={{ width: 66, color: K.muted, textAlign: "right" }}>obs {r.observedPct} %</span></div>
            ); })}
          </div>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 8 }}>
            <H3>Capacidad de la red</H3><div style={{ fontSize: 12, color: K.muted }}>Tareas abiertas por especialidad (100 % = 3 por persona)</div>
            {data.collab.capacity.length === 0 ? <Pending what="Sin colaboradores activos con tareas." /> : data.collab.capacity.map((c) => (
              <div key={c.name} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}><span style={{ width: 110, fontWeight: 600, color: K.navy, textTransform: "capitalize" }}>{c.name}</span><div style={{ flex: 1 }}><Bar v={c.load} c={c.load >= 90 ? K.red : c.load >= 70 ? K.orange : K.blue} h={12} /></div><b style={{ width: 44, textAlign: "right" }}>{c.load} %</b></div>
            ))}
          </div>
          <div style={{ ...card, display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 16, alignContent: "start" }}>
            <div style={{ gridColumn: "1/-1" }}><H3>Calidad y servicio</H3></div>
            <div><div style={lbl}>Entregas a tiempo</div><Big>{data.quality.onTime === null ? "—" : `${data.quality.onTime} %`}</Big></div>
            <div><div style={lbl}>Nota de clientes</div><Big>{data.quality.ratingAvg ?? "—"}</Big><div style={{ fontSize: 12, color: K.muted }}>{data.quality.feedbackCount} opiniones</div></div>
            <div><div style={lbl}>NPS</div><Big color={K.blue}>{data.quality.nps ?? "—"}</Big></div>
            <div><div style={lbl}>Reseñas Google</div><div style={{ fontSize: 13, color: K.muted }}>Por conectar</div></div>
          </div>
        </div>
      </Section>

      {/* 4b · SOP y colaboradores */}
      <Section id="sop" title="SOP y colaboradores" source="Cómo se trabaja y con quién">
        <div style={grid(440)}>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 12 }}>
            <H3>Biblioteca de procedimientos (SOP)</H3>
            <Pending what="La biblioteca de fichas SOP aún no existe: es una tarea del eje 01 en «Desarrollo». Cada ficha tendrá entrada, responsable, pasos, salida y tiempo, para que la ejecute un colaborador o un agente." />
          </div>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 12 }}>
            <H3 aside={<button type="button" style={ghost} onClick={() => go("oficina")}>Ir a Oficina →</button>}>Briefing de colaboradores</H3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(110px,1fr))", gap: 12 }}>
              <div><div style={lbl}>Activos</div><Big>{data.collab.active}</Big><div style={{ fontSize: 12, color: K.muted }}>{data.collab.onboarding} sin onboarding</div></div>
              <div><div style={lbl}>Entregas 7 días</div><Big>{data.collab.dueWeek}</Big><div style={{ fontSize: 12, color: data.collab.overdue ? K.orangeText : K.muted }}>{data.collab.overdue} atrasadas</div></div>
              <div><div style={lbl}>Por pagar</div><Big>{plata(data.collab.payable)}</Big><div style={{ fontSize: 12, color: K.muted }}>{data.collab.invoices} boletas</div></div>
              <div><div style={lbl}>Cotizando</div><Big>{data.collab.openRfqs}</Big><div style={{ fontSize: 12, color: K.muted }}>{data.collab.quotes} ofertas</div></div>
            </div>
            {data.briefing.filter((b) => b.axis === "Colaboradores").slice(0, 4).map((b, i) => (
              <div key={i} style={{ display: "flex", gap: 12, alignItems: "center", padding: "10px 12px", borderRadius: 10, background: TONE[b.tone].bg }}><Dot c={TONE[b.tone].dot} /><div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 700, color: K.navy }}>{b.title}</div><div style={{ fontSize: 12, color: K.muted }}>{b.detail}</div></div></div>
            ))}
          </div>
        </div>
      </Section>

      {/* 5 · Desarrollo */}
      <Section id="desarrollo" title="Desarrollo del plan" source="Ejes del mapa 00 · se actualiza al marcar cada tarea">
        <div style={grid(360)}>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 12 }}>
            <H3>Avance por eje</H3>
            {axisProgress.map((a) => <div key={a.code}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><b style={{ color: K.navy }}>{a.code} · {a.name}</b><span style={{ color: K.muted }}>{a.pct} % · {a.left} pendientes</span></div><div style={{ marginTop: 5 }}><Bar v={a.pct} c={K.navy} /></div></div>)}
          </div>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 4 }}>
            <H3 aside={<Chip bg="#FFF1E6" fg="#9A3412">{todo.length} pendientes</Chip>}>Lo que falta por hacer</H3>
            {todo.map((t) => (
              <label key={t.id} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 0", borderBottom: `1px solid ${K.soft}`, fontSize: 13, cursor: "pointer" }}>
                <input type="checkbox" checked={false} onChange={() => send("PATCH", `/api/office/admin/plan/${t.id}`, { done: true })} style={{ marginTop: 2, width: 16, height: 16, accentColor: K.navy }} />
                <span style={{ flex: 1, color: K.navy }}>{t.text}</span>{t.urgent ? <Chip bg="#FEF2F2" fg="#991B1B">Urgente</Chip> : <Chip>{AXES[t.axis]}</Chip>}
              </label>
            ))}
            <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
              <select style={{ ...input, width: 70 }} aria-label="Eje" value={newTask.axis} onChange={(e) => setNewTask({ ...newTask, axis: e.target.value })}>{Object.keys(AXES).map((a) => <option key={a}>{a}</option>)}</select>
              <input style={{ ...input, flex: 1 }} aria-label="Nueva tarea" placeholder="Nueva tarea del plan" value={newTask.text} onChange={(e) => setNewTask({ ...newTask, text: e.target.value })} />
              <button type="button" style={btn} disabled={newTask.text.length < 3} onClick={() => send("POST", "/api/office/admin/plan", newTask).then(() => setNewTask({ ...newTask, text: "" }))}>Agregar</button>
            </div>
          </div>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 4 }}>
            <H3 aside={<Chip bg="#E8F2FA" fg="#155E9A">{done.length} hitos</Chip>}>Ya ejecutado</H3>
            {done.map((t) => (
              <div key={t.id} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 0", borderBottom: `1px solid ${K.soft}`, fontSize: 13 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={K.blue} strokeWidth="3" style={{ flex: "none", marginTop: 1 }} aria-hidden="true"><path d="M4 12l5 5L20 6" /></svg>
                <span style={{ flex: 1 }}>{t.text}</span><span style={{ color: K.muted, fontSize: 12 }}>{t.doneAt ? new Date(t.doneAt).toLocaleDateString("es-CL", { month: "short", year: "2-digit" }) : ""}</span>
                <button type="button" title="Volver a pendientes" onClick={() => { if (window.confirm(`¿Volver «${t.text}» a la lista de pendientes?`)) send("PATCH", `/api/office/admin/plan/${t.id}`, { done: false }); }} style={{ background: "none", border: 0, color: K.muted, fontSize: 12, cursor: "pointer", textDecoration: "underline", padding: 0 }}>deshacer</button>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* 6 · Mapa del negocio */}
      <Section id="mapa" title="Mapa del negocio" source="Cada rama con sus accesos directos">
        <div style={{ ...card, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ background: K.navy, color: "#fff", borderRadius: 12, padding: "14px 28px", fontSize: 18, fontWeight: 800 }}>ArquitectoChile.com</div>
          <div style={{ width: 2, height: 24, background: K.blue }} /><div style={{ width: "84%", height: 2, background: K.blue }} />
          <div style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 14 }}>
            {[
              ["00", "Dirección", [["Mapa del plan (pizarra)", "https://claude.ai/artifact/SYcnQPYXmeeKKzYwXyceM1"], ["Manual de marca", "https://claude.ai/artifact/E49SCGQ1w4nAhgjZMjGRJK"]]],
              ["01", "Operaciones", [["Clientes y proyectos", "tab:clientes"], ["Archivo", "tab:archivo"], ["Reuniones", "tab:reuniones"]]],
              ["02", "Ventas", [["CRM WhatsApp", "https://crm.arquitectochile.com/entrar"], ["Embudo Subdivisión", "https://arquitectochile.com/subdivision"], ["Agenda TidyCal", "https://tidycal.com/arquitectopatriciobecar"]]],
              ["03", "Marketing", [["Sitio web", "https://arquitectochile.com"], ["Antes de construir", "https://arquitectochile.com/antes-de-construir"], ["E-book", "https://arquitectochile.cl/ebook"], ["Referidos", "tab:referidos"]]],
              ["04", "Equipo", [["Oficina de colaboradores", "tab:oficina"], ["Opiniones de clientes", "tab:opiniones"]]],
              ["05", "Tecnología", [["n8n", "https://n8n.arquitectochile.com"], ["GitHub", "https://github.com/becareli/arquitectochile"]]],
            ].map(([num, name, links]) => (
              <div key={num as string} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ width: 2, height: 20, background: K.blue }} />
                <div style={{ width: "100%", border: `2px solid ${K.navy}`, borderRadius: 12, padding: 14, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: K.orangeText }}>{num as string}</div><div style={{ fontSize: 16, fontWeight: 800, color: K.navy, marginTop: -6 }}>{name as string}</div>
                  {(links as string[][]).map(([label, url]) => url.startsWith("tab:")
                    ? <button key={label} type="button" onClick={() => go(url.slice(4))} style={{ textAlign: "left", fontSize: 13, fontWeight: 600, color: K.navy, background: K.surface, border: 0, borderRadius: 6, padding: "7px 10px", cursor: "pointer" }}>{label} <span style={{ float: "right", color: K.orangeText }}>→</span></button>
                    : <a key={label} href={url} target="_blank" rel="noreferrer" style={{ fontSize: 13, fontWeight: 600, textDecoration: "none", color: K.navy, background: K.surface, borderRadius: 6, padding: "7px 10px" }}>{label} <span style={{ float: "right", color: K.orangeText }}>↗</span></a>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* 7 · Agentes */}
      <Section id="agentes" title="Equipo de agentes" source="Vigilan los ejes, avisan y proponen · usted aprueba">
        <div style={grid(380)}>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ background: K.navy, color: "#fff", borderRadius: 12, padding: 16, display: "flex", gap: 14, alignItems: "center" }}>
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={K.orange} strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="9" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></svg>
              <div style={{ flex: 1 }}><div style={{ fontSize: 16, fontWeight: 800 }}>Jarvis · Orquestador</div><div style={{ fontSize: 13, color: "#C9D3DE" }}>Leerá los ejes cada mañana y armará el briefing. Hoy el briefing usa reglas fijas.</div></div>
              <Chip bg="#3A2A1C" fg="#FDBA74">En diseño</Chip>
            </div>
            {[["Agente de Ventas", "Atiende WhatsApp, filtra y deriva leads", "Activo en WhatsApp", K.blue], ["Agente de Marketing", "Rutina semanal de contenido (lunes 8:41)", "Parcial", K.orange], ["Agente de Operaciones", "Plazos DOM, entregas y carga de colaboradores", "En diseño", "#8A94A0"], ["Agente de Finanzas", "Cobranza, flujo de caja y ratios", "En diseño", "#8A94A0"]].map(([n, j, s, c]) => (
              <div key={n} style={{ display: "flex", gap: 12, alignItems: "center", padding: 12, border: `1px solid ${K.line}`, borderRadius: 12 }}><Dot c={c} s={12} /><div style={{ flex: 1 }}><div style={{ fontSize: 14, fontWeight: 700, color: K.navy }}>{n}</div><div style={{ fontSize: 12, color: K.muted }}>{j}</div></div><Chip>{s}</Chip></div>
            ))}
          </div>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 4 }}>
            <H3>Actividad reciente</H3>
            {data.feed.length === 0 && <p style={{ fontSize: 13, color: K.muted }}>Sin actividad registrada.</p>}
            {data.feed.map((e, i) => <div key={i} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: `1px solid ${K.soft}`, fontSize: 13 }}><span style={{ width: 70, flex: "none", color: K.muted, fontWeight: 600 }}>{new Date(e.at).toLocaleDateString("es-CL", { day: "numeric", month: "short" })}</span><div style={{ flex: 1 }}><b style={{ color: K.navy }}>{e.who}</b> · {e.what}</div></div>)}
          </div>
        </div>
      </Section>

      {/* 8 · Misión y visión */}
      <section id="mision" style={{ scrollMarginTop: 16, background: K.deep, backgroundImage: "linear-gradient(rgba(255,255,255,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.12) 1px,transparent 1px)", backgroundSize: "32px 32px", borderRadius: 16, padding: 36, color: "#fff", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(280px,100%),1fr))", gap: 28 }}>
        <div><div style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", color: "#FDBA74" }}>VISIÓN</div><div style={{ fontSize: 20, fontWeight: 700, lineHeight: "28px", marginTop: 8 }}>La oficina de arquitectura y tramitación de referencia en Chile y luego en Sudamérica: 100 % en la nube, con procesos automatizados y una red de colaboradores en todo el país.</div></div>
        <div><div style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", color: "#FDBA74" }}>MISIÓN · BORRADOR PARA VALIDAR</div><div style={{ fontSize: 20, fontWeight: 700, lineHeight: "28px", marginTop: 8 }}>Que propietarios y colegas obtengan sus permisos con rigor normativo y trato cercano, sabiendo en todo momento en qué va su caso.</div></div>
        <div><div style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", color: "#FDBA74" }}>PROMESA Y VALORES</div><div style={{ fontSize: 20, fontWeight: 700, lineHeight: "28px", marginTop: 8 }}>"Reviso como revisa la DOM, porque lo fui."</div><div style={{ fontSize: 14, color: "#D6E4F2", marginTop: 8 }}>Profesionalismo · Confianza · Cercanía</div></div>
      </section>

      <footer style={{ background: K.navy, color: "#C9D3DE", borderRadius: 16, padding: "24px 28px", display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center", justifyContent: "space-between", fontSize: 13, lineHeight: "20px" }}>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <div style={{ background: "#fff", borderRadius: 8, padding: "6px 10px", display: "flex" }}><img src="/images/logo-arquitectochile.png" alt="ArquitectoChile.com" style={{ width: 120, height: "auto", display: "block" }} /></div>
          <div><div style={{ color: "#fff", fontWeight: 700 }}>Cabina de mando · versión 1.0</div><div>Datos reales del portal · actualizado {new Date(data.generatedAt).toLocaleString("es-CL")}</div></div>
        </div>
        <div style={{ textAlign: "right" }}><div>ArquitectoChile.com® es una marca registrada.</div><div>© {new Date().getFullYear()} ArquitectoChile.com · Uso interno y confidencial</div></div>
      </footer>
    </div>
  );
}
