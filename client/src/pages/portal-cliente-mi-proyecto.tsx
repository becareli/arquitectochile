import { useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award, BadgeCheck, CalendarClock, Check, ChevronDown, CreditCard, Download, FileText, Landmark, Loader2, MessageCircle,
  Receipt, Share2, Sparkles, Star, Users, FolderOpen, Image as ImageIcon, Send, Hourglass, Hand, Wrench,
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { BrandHeader, C, FileGlyph, Panel, PrimaryButton, PulseDot, blueprintBg, iniciales } from "@/components/BrandUI";
import { apiRequest } from "@/lib/queryClient";
import ProspectHome from "@/components/portal-prospect-home";
import Footer from "@/components/footer";

/**
 * Oficina del cliente (fase 1 del documento "01 · Oficina del cliente – Diseño de experiencia").
 * Responde en segundos: en qué etapa vamos, quién tiene la pelota y qué viene después.
 * Cinco pestañas: Mi proyecto · Documentos · Pagos · Reuniones · Recomendar. Trato de usted.
 */

type Project = {
  id: number;
  name: string;
  description: string | null;
  status: string;
  progress: number | null;
  startDate: string | null;
  estimatedCompletion: string | null;
  permitFileNumber: string | null;
  permitStatus: string | null;
  totalValue?: string | null;
  ballOwner?: "cliente" | "oficina" | "dom" | null;
  nextStep?: string | null;
  nextStepDate?: string | null;
  budgetApprovedAt?: string | null;
  leadArchitect?: string | null;
};
type Me = { client: { id: number; name: string; email: string; welcomeSeen: boolean; status?: string }; projects: Project[] };
type Msg = { id: number; kind: "official" | "receipt" | "notice"; subject: string; body: string; hasAttachment: boolean; createdAt: string };
type Doc = { id: number; name: string; type: string; fileSize: number | null; version: number; docSlug?: string | null; uploadDate: string };
type Payment = {
  id: number;
  description: string;
  amount: string;
  dueDate: string;
  paidDate: string | null;
  status: "paid" | "pending" | "overdue";
  receiptType: string | null;
  receiptNumber: string | null;
  hasReceipt: boolean;
  triggerStage?: string | null;
};
type TimelineItem = { id: number; title: string; description: string | null; date: string; status: "completed" | "current" | "upcoming" };
type ProjectData = {
  project: Project;
  documents: Doc[];
  payments: Payment[];
  paymentSummary: { totalPaid: number; totalPending: number; totalContract: number };
  timeline: TimelineItem[];
  messages: Msg[];
  feedbackSent: boolean;
};
type TabKey = "resumen" | "documentos" | "pagos" | "reuniones" | "recomendar";
type RefData = { code: string; link: string; referrals: { id: number; name: string; need: string | null; status: string; createdAt: string }[] };
type Meeting = { id: number; title: string; heldAt: string; minuteText: string | null; agreements: { id: number; description: string; owner: string; status: string }[] };

const WHATSAPP_EMPRESA = "https://wa.me/56950286387";
const PERMIT_STEPS = [
  { key: "ingresado", label: "Ingresado" },
  { key: "observado", label: "Observado" },
  { key: "reingresado", label: "Reingresado" },
  { key: "aprobado", label: "Aprobado" },
  { key: "recepcion", label: "Recepción final" },
];
const MSG_LABEL: Record<string, string> = { official: "Oficial", receipt: "Comprobante", notice: "Aviso" };
const REF_STATUS: Record<string, string> = { new: "Recibida", contacted: "Contactada", client: "Ya es cliente", discarded: "Cerrada" };
const TRIGGER_LABEL: Record<string, string> = {
  elaboracion: "al iniciar la elaboración", revision_cliente: "al entregarle el proyecto para revisión", dom: "al ingresar el expediente a la DOM",
  observado: "al recibir observaciones de la DOM", derechos: "al calcularse los derechos municipales", aprobado: "al aprobarse el permiso", ejecutado: "al terminar el proyecto",
};
const RECEIPT_LABEL = (t: string | null) => (t === "factura_exenta" ? "Factura exenta" : t === "factura" ? "Factura" : "Boleta de honorarios");
const OFFERS = [
  { title: "Informe de su propiedad 360", text: "Un diagnóstico completo de su propiedad: normativa, potencial de ampliación y riesgos.", href: "/contacto" },
  { title: "Asesoría de arquitectura a domicilio", text: "Una visita para evaluar mejoras, ampliaciones o regularizaciones en otra propiedad suya o de un familiar.", href: "/servicios-a-domicilio" },
  { title: "Regularización de viviendas", text: "Si conoce a alguien con una construcción sin permiso, podemos ayudarlo a regularizarla.", href: "/regularizacion-inmuebles" },
];

// Origen de cada documento: define en qué recuadro aparece
const HITO_TYPES = ["permit_approved", "final_reception"];
const DOM_TYPES = ["observations", "resolutions", "permits"];
const PROJECT_TYPES = ["plans", "specifications", "other"];
const TYPE_LABEL: Record<string, string> = {
  plans: "Plano", specifications: "Especificaciones", renders: "Render", contracts: "Contrato", budget: "Presupuesto", observations: "Acta de observaciones",
  resolutions: "Resolución", permits: "Documento municipal", submission: "Expediente ingresado", permit_approved: "Permiso de edificación",
  final_reception: "Recepción final", owner: "Del propietario", photos: "Fotos", other: "Documento",
};

const clp = (n: number | string) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(Number(n));
const fecha = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const size = (b: number | null) => (b ? (b > 1_000_000 ? `${(b / 1_000_000).toFixed(1)} MB` : `${Math.round(b / 1000)} KB`) : "");
const plain = (t: string | null) => (t ?? "").replace(/^#+\s*/gm, "").replace(/\*\*/g, "");
const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < 7 * 86_400_000;
const byNewest = (a: Doc, b: Doc) => b.version - a.version || b.uploadDate.localeCompare(a.uploadDate);

async function getJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url, { credentials: "include" });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

/* ---------- Piezas visuales ---------- */

/** Seguimiento tipo pedido: círculos unidos por una barra que avanza. */
function Tracker({ items }: { items: TimelineItem[] }) {
  const cur = items.findIndex((t) => t.status !== "completed");
  const done = cur === -1 ? items.length : cur;
  const pct = items.length > 1 ? Math.min(100, (Math.max(0, done - (cur === -1 ? 1 : 0)) / (items.length - 1)) * 100) : 0;
  return (
    <div className="overflow-x-auto -mx-2 px-2 pb-1">
      <ol className="relative m-0 p-0 list-none grid gap-2 min-w-[560px]" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}>
        {/* Barra de fondo y barra de avance, a la altura del centro de los círculos */}
        <span aria-hidden="true" className="absolute top-[17px] h-[3px] rounded bg-white/25" style={{ left: `${50 / items.length}%`, right: `${50 / items.length}%` }} />
        <span aria-hidden="true" className="absolute top-[17px] h-[3px] rounded bg-white" style={{ left: `${50 / items.length}%`, width: `calc((100% - ${100 / items.length}%) * ${pct / 100})` }} />
        {items.map((t, i) => {
          const state = i < done ? "done" : i === cur ? "current" : "next";
          return (
            <li key={t.id} className="relative flex flex-col items-center text-center gap-2">
              <span className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center border-[3px] ${state === "done" ? "bg-white border-white" : state === "current" ? "bg-[#F97316] border-[#F97316]" : "bg-[#1E4E86] border-white/40"}`}>
                {state === "done" && <Check className="w-5 h-5 text-[#1E4E86]" strokeWidth={3} aria-hidden="true" />}
                {state === "current" && <span className="absolute inset-0 rounded-full bg-[#F97316] animate-ping opacity-40" aria-hidden="true" />}
                {state === "current" && <span className="w-2.5 h-2.5 rounded-full bg-white relative" aria-hidden="true" />}
              </span>
              <span className={`text-[13px] leading-tight ${state === "next" ? "text-[#D6E4F2]/80" : "text-white font-semibold"}`}>{t.title}</span>
              <span className="text-[12px] text-[#D6E4F2]">{fecha(t.date)}</span>
              <span className="sr-only">{state === "done" ? "terminada" : state === "current" ? "en curso" : "próxima"}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const BALL = {
  cliente: { label: "Le toca a usted", icon: Hand, color: "#C2410C", bg: "#FFF4EC", border: "#F97316" },
  oficina: { label: "Lo estamos haciendo", icon: Wrench, color: "#1E4E86", bg: "#EEF4FA", border: "#1E7DBE" },
  dom: { label: "Esperando a la Dirección de Obras", icon: Hourglass, color: "#475569", bg: "#F1F5F9", border: "#94A3B8" },
  pago: { label: "Recordatorio de pago", icon: CreditCard, color: "#1E4E86", bg: "#F8FAFC", border: "#CBD5E1" },
} as const;

function NextStep({ owner, title, text, date, action }: { owner: keyof typeof BALL; title: string; text?: string | null; date?: string | null; action?: ReactNode }) {
  const b = BALL[owner];
  const Icon = b.icon;
  return (
    <section className="rounded-2xl border-2 px-6 py-5 flex gap-4 items-start flex-wrap" style={{ background: b.bg, borderColor: b.border }}>
      <span className="w-11 h-11 rounded-full flex items-center justify-center flex-none bg-white" style={{ color: b.color }}><Icon className="w-6 h-6" aria-hidden="true" /></span>
      <div className="flex-1 min-w-[220px]">
        <div className="text-[13px] font-bold uppercase tracking-wide flex items-center gap-2" style={{ color: b.color }}>{owner === "cliente" && <PulseDot color={C.orange} />}Próximo paso · {b.label}</div>
        <div className="text-[18px] font-bold text-[#0F172A] mt-1">{title}</div>
        {text && <div className="text-[15px] text-[#475569] mt-1">{text}</div>}
        {date && <div className="text-sm text-[#475569] mt-2 flex items-center gap-1.5"><CalendarClock className="w-4 h-4" aria-hidden="true" />Fecha estimada: <b className="text-[#0F172A]">{fecha(date)}</b></div>}
      </div>
      {action}
    </section>
  );
}

function DocRow({ doc, tone = "plain", label }: { doc: Doc; tone?: "plain" | "green" | "orange" | "blue"; label?: string }) {
  const ring = tone === "green" ? "border-[#86EFAC]" : tone === "orange" ? "border-[#FDBA74]" : tone === "blue" ? "border-[#93C5FD]" : "border-[#E3E8EE]";
  return (
    <a href={`/api/portal/documents/${doc.id}/download`} className={`flex items-center gap-3 bg-white border rounded-xl px-4 py-3 hover:border-[#0F172A] transition-colors ${ring}`}>
      <FileGlyph name={doc.name} />
      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-2"><span className="text-[15px] font-semibold text-[#0F172A] truncate">{doc.name}</span>{isNew(doc.uploadDate) && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F97316] text-white flex-none">Nuevo</span>}</span>
        <span className="block text-[13px] text-[#5B6573]">{label ?? TYPE_LABEL[doc.type] ?? "Documento"} · versión {doc.version} · {fecha(doc.uploadDate)}{size(doc.fileSize) ? ` · ${size(doc.fileSize)}` : ""}</span>
      </span>
      <Download className="w-5 h-5 text-[#5B6573] flex-none" aria-hidden="true" />
    </a>
  );
}

function Box({ tone, icon, title, note, children }: { tone: "green" | "orange" | "blue" | "plain"; icon: ReactNode; title: string; note?: string; children: ReactNode }) {
  const s = {
    green: "bg-[#F0FDF4] border-[#22C55E]",
    orange: "bg-[#FFF7ED] border-[#F97316]",
    blue: "bg-[#EFF6FF] border-[#3B82F6]",
    plain: "bg-white border-[#E3E8EE]",
  }[tone];
  return (
    <section className={`rounded-2xl border-2 p-5 sm:p-6 ${s}`}>
      <h2 className="m-0 text-[19px] font-bold text-[#0F172A] flex items-center gap-2">{icon}{title}</h2>
      {note && <p className="mt-1 mb-0 text-sm text-[#475569]">{note}</p>}
      <div className="mt-4 flex flex-col gap-2.5">{children}</div>
    </section>
  );
}

/** Documentos del proyecto agrupados por versión: la vigente arriba, las anteriores plegadas. */
function VersionGroups({ docs }: { docs: Doc[] }) {
  const versions = Array.from(new Set(docs.map((d) => d.version))).sort((a, b) => b - a);
  if (!versions.length) return <p className="m-0 text-[15px] text-[#5B6573]">Aquí aparecerán sus planos y especificaciones en cuanto los publiquemos.</p>;
  const [latest, ...older] = versions;
  return (
    <>
      <div>
        <h3 className="m-0 mb-2.5 text-[15px] font-bold text-[#0F172A] flex items-center gap-2">Versión {latest}<span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#0F172A] text-white">Vigente</span></h3>
        <div className="flex flex-col gap-2.5">{docs.filter((d) => d.version === latest).sort(byNewest).map((d) => <DocRow key={d.id} doc={d} />)}</div>
      </div>
      {older.length > 0 && (
        <details className="group mt-2 rounded-xl border border-[#E3E8EE] bg-[#F8FAFC] px-4 py-3">
          <summary className="cursor-pointer list-none flex items-center gap-2 text-sm font-semibold text-[#475569]"><ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform" aria-hidden="true" />Versiones anteriores: {older.map((v) => `versión ${v}`).join(", ")}</summary>
          <div className="mt-3 flex flex-col gap-4">
            {older.map((v) => (
              <div key={v}>
                <h3 className="m-0 mb-2 text-sm font-bold text-[#5B6573]">Versión {v}</h3>
                <div className="flex flex-col gap-2">{docs.filter((d) => d.version === v).map((d) => <DocRow key={d.id} doc={d} />)}</div>
              </div>
            ))}
          </div>
        </details>
      )}
    </>
  );
}

/* ---------- Oficina ---------- */

export function OficinaCliente({ demo = false }: { demo?: boolean }) {
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<TabKey>("resumen");
  const [selected, setSelected] = useState<number | null>(null);
  const qc = useQueryClient();
  const [fb, setFb] = useState({ rating: 5, comment: "", canPublish: true });
  const [refForm, setRefForm] = useState({ name: "", contact: "", need: "" });
  const [refState, setRefState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [copied, setCopied] = useState(false);
  const [fbState, setFbState] = useState<"idle" | "sending" | "done" | "error">("idle");

  const me = useQuery({ queryKey: ["portal-me"], queryFn: () => getJson<Me>("/api/portal/me"), retry: false });
  const projectId = selected ?? me.data?.projects[0]?.id ?? null;
  const refs = useQuery({ queryKey: ["portal-referrals"], queryFn: () => getJson<RefData>("/api/portal/referrals"), enabled: tab === "recomendar", retry: false });
  const meetingsQ = useQuery({
    queryKey: ["portal-meetings", projectId],
    queryFn: () => getJson<Meeting[]>(`/api/portal/projects/${projectId}/meetings`),
    enabled: (tab === "reuniones" || tab === "resumen") && Boolean(projectId),
    retry: false,
  });
  const data = useQuery({ queryKey: ["portal-project", projectId], queryFn: () => getJson<ProjectData>(`/api/portal/projects/${projectId}`), enabled: projectId !== null, retry: false });

  async function logout() {
    if (demo) return;
    await apiRequest("POST", "/api/portal/auth/logout").catch(() => undefined);
    setLocation("/portal-cliente/login");
  }

  if (me.isLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#1E4E86]" /></div>;
  if (!me.data) {
    setTimeout(() => setLocation("/portal-cliente/login"), 0);
    return null;
  }
  if (me.data.client.status === "prospect") return <ProspectHome name={me.data.client.name} onLogout={logout} />;
  if (!me.data.client.welcomeSeen) {
    setTimeout(() => setLocation("/portal-cliente/bienvenida"), 0);
    return null;
  }

  async function sendReferral() {
    setRefState("sending");
    try {
      await apiRequest("POST", "/api/portal/referrals", { name: refForm.name, contact: refForm.contact, ...(refForm.need ? { need: refForm.need } : {}) });
      setRefForm({ name: "", contact: "", need: "" });
      setRefState("done");
      qc.invalidateQueries({ queryKey: ["portal-referrals"] });
    } catch {
      setRefState("error");
    }
  }
  async function sendFeedback() {
    if (!projectId) return;
    setFbState("sending");
    try {
      await apiRequest("POST", `/api/portal/projects/${projectId}/feedback`, { rating: fb.rating, comment: fb.comment, canPublish: fb.canPublish });
      setFbState("done");
      qc.invalidateQueries({ queryKey: ["portal-project", projectId] });
    } catch {
      setFbState("error");
    }
  }

  const d = data.data;
  const client = me.data.client;
  const nav = [
    { key: "resumen", label: "Mi proyecto" },
    { key: "documentos", label: "Documentos" },
    { key: "pagos", label: "Pagos" },
    { key: "reuniones", label: "Reuniones" },
    { key: "recomendar", label: "Recomendar" },
  ];

  // Derivados del proyecto
  const docs = d ? [...d.documents] : [];
  const hitoDocs = docs.filter((x) => HITO_TYPES.includes(x.type)).sort(byNewest);
  const permitDoc = hitoDocs.find((x) => x.type === "permit_approved");
  const receptionDoc = hitoDocs.find((x) => x.type === "final_reception");
  const submissionDocs = docs.filter((x) => x.type === "submission").sort(byNewest);
  const domDocs = docs.filter((x) => DOM_TYPES.includes(x.type)).sort(byNewest);
  const projectDocs = docs.filter((x) => PROJECT_TYPES.includes(x.type));
  const renderDocs = docs.filter((x) => x.type === "renders").sort(byNewest);
  const ownerDocs = docs.filter((x) => x.type === "owner" || x.type === "photos").sort(byNewest);
  const budgetDocs = docs.filter((x) => x.type === "budget" || x.type === "contracts").sort(byNewest);
  const permitApproved = Boolean(permitDoc) || d?.project.permitStatus === "aprobado" || d?.project.permitStatus === "recepcion";
  const receptionDone = Boolean(receptionDoc) || d?.project.permitStatus === "recepcion";

  const tl = d?.timeline ?? [];
  const curIdx = tl.findIndex((t) => t.status !== "completed");
  const stageNum = curIdx === -1 ? tl.length : curIdx + 1;
  const overdue = d ? d.payments.filter((p) => p.status === "overdue") : [];
  const paid = d ? d.payments.filter((p) => p.status === "paid") : [];
  const pending = d ? d.payments.filter((p) => p.status !== "paid").sort((x, y) => x.dueDate.localeCompare(y.dueDate)) : [];
  const budgetTotal = d ? (Number(d.project.totalValue ?? 0) || d.paymentSummary.totalContract) : 0;
  const paidPct = d && budgetTotal > 0 ? Math.round((d.paymentSummary.totalPaid / budgetTotal) * 100) : 0;
  const lastMeeting = meetingsQ.data?.[0];
  const lead = d?.project.leadArchitect || "Arq. Patricio Becar Elissegaray";

  // Próximo paso: un pago atrasado manda; si no, lo que la oficina definió; si no, la etapa en curso
  const next = (() => {
    if (!d) return null;
    if (overdue.length) return { owner: "pago" as const, title: overdue.length === 1 ? `${overdue[0].description} · ${clp(overdue[0].amount)}` : `${overdue.length} pagos pendientes`, text: `Tenía fecha el ${fecha(overdue[0].dueDate)}. Si ya lo realizó, muchas gracias: avísenos y lo registramos. Cualquier duda, conversemos.`, date: null, pay: true };
    if (d.project.nextStep) return { owner: (d.project.ballOwner ?? "oficina") as keyof typeof BALL, title: d.project.nextStep, text: null, date: d.project.nextStepDate ?? null, pay: false };
    const cur = tl[curIdx];
    if (cur) return { owner: (d.project.ballOwner ?? "oficina") as keyof typeof BALL, title: cur.title, text: cur.description, date: cur.date, pay: false };
    return null;
  })();

  const shareText = encodeURIComponent("Estoy trabajando mi proyecto con ArquitectoChile.com y lo sigo paso a paso desde su portal. Se los recomiendo:");

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#263238] flex flex-col" onClickCapture={demo ? (e) => { if ((e.target as HTMLElement).closest("a")) e.preventDefault(); } : undefined}>
      <BrandHeader nav={nav} active={tab} onNav={(k) => setTab(k as TabKey)} badge="Portal del cliente" initials={iniciales(client.name)} avatarColor={C.orange} onLogout={logout} />

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-7 pb-14 space-y-6">
        {me.data.projects.length === 0 && (
          <Panel title="Aún no hay proyectos en su cuenta"><p className="m-0 text-[15px] text-[#5B6573]">Cuando iniciemos su proyecto aparecerá aquí. Si cree que es un error, escríbanos por WhatsApp y lo revisamos.</p></Panel>
        )}

        {me.data.projects.length > 1 && (
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Sus proyectos">
            {me.data.projects.map((p) => (
              <button key={p.id} type="button" role="tab" aria-selected={p.id === projectId} onClick={() => setSelected(p.id)} className={`px-4 py-2 rounded-full text-sm font-semibold border-[1.5px] ${p.id === projectId ? "bg-[#0F172A] text-white border-[#0F172A]" : "bg-white text-[#0F172A] border-[#D5DCE4] hover:border-[#0F172A]"}`}>{p.name}</button>
            ))}
          </div>
        )}

        {data.isLoading && <p className="text-[#5B6573]">Cargando su proyecto...</p>}

        {d && (
          <>
            {/* Encabezado: seguimiento tipo pedido */}
            <section className="rounded-2xl text-white px-6 sm:px-9 py-7 sm:py-8 flex flex-col gap-7" style={blueprintBg()}>
              <div className="flex flex-wrap gap-4 items-end justify-between">
                <div className="min-w-0">
                  <div className="text-[15px] text-[#D6E4F2]">{d.project.permitFileNumber ? `Expediente N° ${d.project.permitFileNumber}` : "Su proyecto"}</div>
                  <h1 className="text-white m-0 mt-1.5 text-[26px] sm:text-[34px] font-extrabold tracking-tight leading-tight">{d.project.name}</h1>
                  {d.project.description && <div className="text-[15px] text-[#D6E4F2] mt-1.5 max-w-[640px]">{d.project.description}</div>}
                </div>
                {tl.length > 0 && (
                  <div className="text-right">
                    <div className="text-[34px] font-extrabold leading-none tabular-nums">Etapa {stageNum} <span className="text-[#D6E4F2] text-[22px] font-bold">de {tl.length}</span></div>
                    {d.project.permitStatus && <div className="text-sm text-[#D6E4F2] mt-1.5">Permiso: <b className="text-white">{PERMIT_STEPS.find((s) => s.key === d.project.permitStatus)?.label}</b></div>}
                  </div>
                )}
              </div>
              {tl.length > 0 ? <Tracker items={tl} /> : <p className="m-0 text-[15px] text-[#D6E4F2]">Estamos preparando el plan de su proyecto; aquí verá cada etapa.</p>}
            </section>

            {/* ---------- Mi proyecto ---------- */}
            {tab === "resumen" && (
              <div className="flex flex-wrap gap-6 items-start">
                <div className="flex-[999_1_560px] min-w-0 flex flex-col gap-6">
                  {next && (
                    <NextStep owner={next.owner} title={next.title} text={next.text} date={next.date}
                      action={next.pay ? <button type="button" onClick={() => setTab("pagos")} className="self-center inline-flex items-center gap-2 border-[1.5px] border-[#1E4E86] text-[#1E4E86] font-bold text-[15px] px-5 py-2.5 rounded-[10px] hover:bg-[#EEF4FA]">Ver detalle</button> : next.owner === "cliente" ? <a href={WHATSAPP_EMPRESA} target="_blank" rel="noreferrer" className="self-center inline-flex items-center gap-2 bg-[#F97316] text-white font-bold text-[15px] px-5 py-3 rounded-[10px] hover:bg-[#EA580C]"><MessageCircle className="w-5 h-5" aria-hidden="true" />Responder</a> : undefined} />
                  )}

                  {/* Hitos: el permiso es el gran logro; la recepción aparece solo cuando existe */}
                  <div className={`grid gap-4 ${receptionDone ? "sm:grid-cols-2" : ""}`}>
                    <section className={`rounded-2xl border-2 p-5 flex items-center gap-4 ${permitApproved ? "bg-[#F0FDF4] border-[#22C55E]" : "bg-white border-dashed border-[#CBD5E1]"}`}>
                      <span className={`w-14 h-14 rounded-full flex items-center justify-center flex-none ${permitApproved ? "bg-[#22C55E] text-white" : "bg-[#F1F5F9] text-[#94A3B8]"}`}><Award className="w-8 h-8" aria-hidden="true" /></span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[17px] font-bold text-[#0F172A]">Permiso de edificación</div>
                        <div className="text-sm text-[#475569]">{permitApproved ? (permitDoc ? `Aprobado · ${fecha(permitDoc.uploadDate)}` : "Aprobado por la Dirección de Obras") : "En camino: es el gran hito de su proyecto. Le avisaremos apenas se apruebe."}</div>
                      </div>
                      {permitDoc && <a href={`/api/portal/documents/${permitDoc.id}/download`} className="text-sm font-bold text-[#15803D] inline-flex items-center gap-1"><Download className="w-4 h-4" aria-hidden="true" />Descargar</a>}
                    </section>
                    {receptionDone && (
                      <section className="rounded-2xl border-2 p-5 flex items-center gap-4 bg-[#F0FDF4] border-[#22C55E]">
                        <span className="w-14 h-14 rounded-full flex items-center justify-center flex-none bg-[#22C55E] text-white"><BadgeCheck className="w-8 h-8" aria-hidden="true" /></span>
                        <div className="flex-1 min-w-0"><div className="text-[17px] font-bold text-[#0F172A]">Recepción final</div><div className="text-sm text-[#475569]">{receptionDoc ? `Obtenida · ${fecha(receptionDoc.uploadDate)}` : "Obtenida"}</div></div>
                        {receptionDoc && <a href={`/api/portal/documents/${receptionDoc.id}/download`} className="text-sm font-bold text-[#15803D] inline-flex items-center gap-1"><Download className="w-4 h-4" aria-hidden="true" />Descargar</a>}
                      </section>
                    )}
                  </div>

                  <Panel title="Lo más reciente" aside={<button type="button" onClick={() => setTab("documentos")} className="text-sm font-bold text-[#C2410C]">Ver todos los documentos</button>}>
                    {docs.length === 0 ? <p className="m-0 text-[15px] text-[#5B6573]">Aquí aparecerán sus planos, renders y documentos en cuanto los publiquemos.</p> : (
                      <div className="flex flex-col gap-2.5">
                        {[...docs].sort((a, b) => b.uploadDate.localeCompare(a.uploadDate)).slice(0, 4).map((doc) => (
                          <DocRow key={doc.id} doc={doc} tone={HITO_TYPES.includes(doc.type) ? "green" : DOM_TYPES.includes(doc.type) ? "orange" : doc.type === "submission" ? "blue" : "plain"} />
                        ))}
                      </div>
                    )}
                  </Panel>

                  {lastMeeting && (
                    <Panel title="Lo acordado en la última reunión" aside={<button type="button" onClick={() => setTab("reuniones")} className="text-sm font-bold text-[#C2410C]">Ver reuniones</button>}>
                      <div className="text-sm text-[#5B6573] mb-2">{lastMeeting.title} · {fecha(lastMeeting.heldAt)}</div>
                      <ul className="m-0 pl-0 list-none flex flex-col gap-1.5">
                        {lastMeeting.agreements.slice(0, 4).map((a) => (
                          <li key={a.id} className="flex items-start gap-2 text-[15px]"><Check className={`w-4 h-4 mt-1 flex-none ${a.status === "done" ? "text-[#15803D]" : "text-[#CBD5E1]"}`} aria-hidden="true" /><span className={a.status === "done" ? "text-[#5B6573] line-through" : "text-[#0F172A]"}>{a.description}</span></li>
                        ))}
                      </ul>
                    </Panel>
                  )}
                </div>

                <aside className="flex-[1_1_320px] min-w-0 flex flex-col gap-5">
                  <Panel title={<><Users className="w-5 h-5 text-[#1E4E86]" aria-hidden="true" />Su equipo</>}>
                    <div className="flex items-center gap-3">
                      <span className="w-14 h-14 rounded-full bg-[#1E4E86] text-white font-extrabold text-lg flex items-center justify-center flex-none">{iniciales(lead.replace(/^Arq\.\s*/, ""))}</span>
                      <div><div className="font-bold text-[#0F172A]">{lead}</div><div className="text-sm text-[#5B6573]">Arquitecto a cargo de su proyecto</div></div>
                    </div>
                    <a href={WHATSAPP_EMPRESA} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#C2410C]"><MessageCircle className="w-4 h-4" aria-hidden="true" />Escribir por WhatsApp</a>
                  </Panel>

                  <Panel title="Pagos">
                    {budgetTotal === 0 ? <p className="m-0 text-sm text-[#5B6573]">Aún no hay pagos registrados.</p> : (
                      <div className="flex items-center gap-5">
                        <div className="w-[84px] h-[84px] rounded-full flex items-center justify-center flex-none" style={{ background: `conic-gradient(#15803D 0 ${paidPct}%, ${C.line} ${paidPct}% 100%)` }} role="img" aria-label={`${paidPct}% pagado`}>
                          <div className="w-[62px] h-[62px] rounded-full bg-white flex items-center justify-center text-[16px] font-extrabold text-[#0F172A]">{paidPct}%</div>
                        </div>
                        <div className="text-sm leading-7">
                          <div><span className="text-[#5B6573]">Pagado</span> <b className="text-[#0F172A]">{clp(d.paymentSummary.totalPaid)}</b></div>
                          <div><span className="text-[#5B6573]">Pendiente</span> <b className="text-[#0F172A]">{clp(d.paymentSummary.totalPending)}</b></div>
                          {pending[0] && <div className="text-[13px] text-[#5B6573] leading-snug">Próximo: {pending[0].description}</div>}
                        </div>
                      </div>
                    )}
                    <button type="button" onClick={() => setTab("pagos")} className="mt-4 text-sm font-bold text-[#C2410C]">Ver pagos y boletas</button>
                  </Panel>

                  <Panel title="Novedades">
                    {d.messages.length === 0 && <p className="m-0 text-sm text-[#5B6573]">Aquí verá los avisos y comprobantes que le enviemos.</p>}
                    <div className="flex flex-col gap-3.5">
                      {d.messages.slice(0, 4).map((m, i) => (
                        <button key={m.id} type="button" onClick={() => setTab("reuniones")} className="flex gap-3 text-left">
                          <span className="w-2 h-2 rounded-full mt-[7px] flex-none" style={{ background: i === 0 ? C.orange : C.blue }} />
                          <span><b className="text-sm text-[#0F172A]">{m.subject}</b><span className="block text-[13px] text-[#5B6573]">{fecha(m.createdAt)} · {MSG_LABEL[m.kind]}</span></span>
                        </button>
                      ))}
                    </div>
                  </Panel>
                </aside>
              </div>
            )}

            {/* ---------- Documentos, por origen ---------- */}
            {tab === "documentos" && (
              <div className="flex flex-col gap-5">
                {(hitoDocs.length > 0 || permitApproved) && (
                  <Box tone="green" icon={<Award className="w-6 h-6 text-[#15803D]" aria-hidden="true" />} title="Hitos del proyecto" note="Los documentos que acreditan su proyecto ante la ley. Guárdelos siempre.">
                    {hitoDocs.length ? hitoDocs.map((x) => <DocRow key={x.id} doc={x} tone="green" />) : <p className="m-0 text-sm text-[#475569]">El permiso está aprobado; subiremos aquí el documento oficial.</p>}
                  </Box>
                )}

                {submissionDocs.length > 0 && (
                  <Box tone="blue" icon={<Send className="w-6 h-6 text-[#1D4ED8]" aria-hidden="true" />} title="Expediente ingresado a la Dirección de Obras" note={`Una copia exacta de lo que entregamos al municipio${d.project.permitFileNumber ? ` (expediente N° ${d.project.permitFileNumber})` : ""}.`}>
                    <DocRow doc={submissionDocs[0]} tone="blue" label={submissionDocs.length > 1 ? "Último ingreso" : "Expediente completo"} />
                    {submissionDocs.length > 1 && (
                      <details className="group rounded-xl border border-[#BFDBFE] bg-white/60 px-4 py-3">
                        <summary className="cursor-pointer list-none flex items-center gap-2 text-sm font-semibold text-[#475569]"><ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform" aria-hidden="true" />Ingresos anteriores ({submissionDocs.length - 1})</summary>
                        <div className="mt-3 flex flex-col gap-2">{submissionDocs.slice(1).map((x) => <DocRow key={x.id} doc={x} />)}</div>
                      </details>
                    )}
                  </Box>
                )}

                {domDocs.length > 0 && (
                  <Box tone="orange" icon={<Landmark className="w-6 h-6 text-[#C2410C]" aria-hidden="true" />} title="De la municipalidad" note="Lo que nos envía la Dirección de Obras. Las observaciones las respondemos nosotros; le contamos el avance en Próximo paso.">
                    {domDocs.map((x) => <DocRow key={x.id} doc={x} tone="orange" />)}
                  </Box>
                )}

                <Box tone="plain" icon={<FileText className="w-6 h-6 text-[#1E4E86]" aria-hidden="true" />} title="Planos y especificaciones" note="Siempre la versión vigente arriba; las anteriores quedan guardadas.">
                  <VersionGroups docs={projectDocs} />
                </Box>

                {renderDocs.length > 0 && (
                  <Box tone="plain" icon={<ImageIcon className="w-6 h-6 text-[#1E4E86]" aria-hidden="true" />} title="Renders de presentación">
                    {renderDocs.map((x) => <DocRow key={x.id} doc={x} />)}
                  </Box>
                )}

                {ownerDocs.length > 0 && (
                  <Box tone="plain" icon={<FolderOpen className="w-6 h-6 text-[#475569]" aria-hidden="true" />} title="Del propietario" note="Antecedentes de su propiedad que usted nos entregó.">
                    {ownerDocs.map((x) => <DocRow key={x.id} doc={x} />)}
                  </Box>
                )}
              </div>
            )}

            {/* ---------- Pagos ---------- */}
            {tab === "pagos" && (
              <div className="flex flex-col gap-5">
                <Panel title="Presupuesto aprobado">
                  <div className="flex flex-wrap gap-6 items-center">
                    <div><div className="text-sm text-[#5B6573]">Total del proyecto</div><div className="text-[28px] font-extrabold text-[#0F172A] tabular-nums">{budgetTotal ? clp(budgetTotal) : "—"}</div>{d.project.budgetApprovedAt && <div className="text-sm text-[#5B6573]">Aprobado por usted el {fecha(d.project.budgetApprovedAt)}</div>}</div>
                    <div className="flex-1 min-w-[220px] grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-[#F0FDF4] p-3"><div className="text-sm text-[#5B6573]">Pagado</div><div className="text-lg font-bold text-[#15803D] tabular-nums">{clp(d.paymentSummary.totalPaid)}</div></div>
                      <div className="rounded-xl bg-[#FFF7ED] p-3"><div className="text-sm text-[#5B6573]">Pendiente</div><div className="text-lg font-bold text-[#C2410C] tabular-nums">{clp(d.paymentSummary.totalPending)}</div></div>
                    </div>
                  </div>
                  {budgetDocs.length > 0 && <div className="mt-4 flex flex-col gap-2">{budgetDocs.map((x) => <DocRow key={x.id} doc={x} />)}</div>}
                </Panel>

                <Panel title="Pagos pendientes">
                  {pending.length === 0 ? <p className="m-0 text-[15px] text-[#5B6573]">No tiene pagos pendientes.</p> : (
                    <ul className="m-0 p-0 list-none divide-y divide-[#E3E8EE]">
                      {pending.map((p) => (
                        <li key={p.id} className="py-3 flex flex-wrap gap-3 items-center justify-between">
                          <div><div className="font-semibold text-[#0F172A]">{p.description}</div><div className="text-sm text-[#5B6573]">{p.triggerStage ? `Se paga ${TRIGGER_LABEL[p.triggerStage] ?? "al avanzar de etapa"} · estimado ${fecha(p.dueDate)}` : `Fecha estimada: ${fecha(p.dueDate)}`}</div></div>
                          <div className="flex items-center gap-3"><span className="font-bold tabular-nums">{clp(p.amount)}</span><span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#C2410C]">{p.status === "overdue" ? "Fecha cumplida" : "Pendiente"}</span></div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>

                <Panel title="Pagos realizados y documentos tributarios">
                  {paid.length === 0 ? <p className="m-0 text-[15px] text-[#5B6573]">Aún no hay pagos realizados.</p> : (
                    <ul className="m-0 p-0 list-none divide-y divide-[#E3E8EE]">
                      {paid.map((p) => (
                        <li key={p.id} className="py-3 flex flex-wrap gap-3 items-center justify-between">
                          <div><div className="font-semibold text-[#0F172A]">{p.description}</div><div className="text-sm text-[#5B6573]">Pagado el {fecha(p.paidDate)}{p.receiptNumber ? ` · ${RECEIPT_LABEL(p.receiptType)} N° ${p.receiptNumber}` : ""}</div></div>
                          <div className="flex items-center gap-3">
                            <span className="font-bold tabular-nums">{clp(p.amount)}</span>
                            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D]">Pagado</span>
                            <a href={`/api/portal/payments/${p.id}/comprobante`} className="inline-flex items-center gap-1 text-sm font-bold text-[#1E4E86]"><Receipt className="w-4 h-4" aria-hidden="true" />Comprobante</a>
                            {p.hasReceipt && <a href={`/api/portal/payments/${p.id}/receipt`} className="inline-flex items-center gap-1 text-sm font-bold text-[#C2410C]"><Receipt className="w-4 h-4" aria-hidden="true" />{RECEIPT_LABEL(p.receiptType)}</a>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              </div>
            )}

            {/* ---------- Reuniones y mensajes ---------- */}
            {tab === "reuniones" && (
              <div className="flex flex-col gap-5">
                <Panel title="Reuniones y acuerdos">
                  {(meetingsQ.data ?? []).length === 0 && <p className="m-0 text-[15px] text-[#5B6573]">Aquí quedará lo conversado en cada reunión y los acuerdos, para que nada se pierda.</p>}
                  <div className="flex flex-col gap-5">
                    {meetingsQ.data?.map((m) => (
                      <div key={m.id} className="border-b border-[#E3E8EE] last:border-0 pb-5 last:pb-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="m-0 text-[17px] font-bold text-[#0F172A]">{m.title}</h3><span className="text-sm text-[#5B6573]">{fecha(m.heldAt)}</span></div>
                        {m.minuteText && <p className="text-[15px] text-[#475569] whitespace-pre-line mt-2 mb-3">{plain(m.minuteText)}</p>}
                        {(["architect", "client"] as const).map((who) => {
                          const items = m.agreements.filter((a) => a.owner === who);
                          if (!items.length) return null;
                          return (
                            <div key={who} className="mt-2">
                              <p className="m-0 text-sm font-bold text-[#1E4E86]">{who === "architect" ? "Lo que haremos nosotros" : "Lo que necesitamos de usted"}</p>
                              <ul className="m-0 mt-1 p-0 list-none flex flex-col gap-1">
                                {items.map((a) => (
                                  <li key={a.id} className="flex items-start gap-2 text-[15px]">
                                    <input type="checkbox" className="mt-1.5" checked={a.status === "done"} disabled={demo || who !== "client" || a.status === "done"} onChange={() => apiRequest("POST", `/api/portal/agreements/${a.id}/done`).then(() => qc.invalidateQueries({ queryKey: ["portal-meetings"] }))} />
                                    <span className={a.status === "done" ? "line-through text-[#94A3B8]" : ""}>{a.description}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })}
                        <a href={`/api/portal/meetings/${m.id}/pdf`} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#C2410C]"><Download className="w-4 h-4" aria-hidden="true" />Descargar minuta (PDF)</a>
                      </div>
                    ))}
                  </div>
                </Panel>
                <Panel title="Mensajes y comprobantes">
                  {d.messages.length === 0 && <p className="m-0 text-[15px] text-[#5B6573]">Aquí verá los mensajes oficiales y comprobantes que le enviemos.</p>}
                  <div className="flex flex-col divide-y divide-[#E3E8EE]">
                    {d.messages.map((m) => (
                      <div key={m.id} className="py-3">
                        <div className="text-[13px] text-[#5B6573]">{MSG_LABEL[m.kind]} · {fecha(m.createdAt)}</div>
                        <div className="font-semibold text-[#0F172A]">{m.subject}</div>
                        <p className="m-0 mt-1 text-[15px] text-[#475569] whitespace-pre-line">{m.body}</p>
                        {m.hasAttachment && <a href={`/api/portal/messages/${m.id}/attachment`} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-[#C2410C]"><Download className="w-4 h-4" aria-hidden="true" />Descargar adjunto</a>}
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>
            )}

            {/* ---------- Recomendar ---------- */}
            {tab === "recomendar" && (
              <div className="flex flex-col gap-5">
                <section className="rounded-2xl text-white p-6 sm:p-8" style={blueprintBg(24)}>
                  <h2 className="m-0 text-[24px] font-extrabold text-white flex items-center gap-2"><Share2 className="w-6 h-6" aria-hidden="true" />Recomiéndenos con quien lo necesite</h2>
                  <p className="mt-2 mb-5 text-[16px] text-[#D6E4F2] max-w-[640px]">Si conoce a alguien que quiera construir, ampliar o regularizar, comparta su enlace personal. Nosotros lo contactamos y usted ve aquí en qué quedó.</p>
                  {refs.data && (
                    <div className="flex flex-wrap gap-3 items-center">
                      <code className="text-sm bg-white/15 rounded-lg px-3 py-2 break-all">{refs.data.link}</code>
                      <button type="button" className="bg-white text-[#0F172A] font-bold text-sm px-4 py-2.5 rounded-[10px]" onClick={() => { navigator.clipboard.writeText(refs.data!.link); setCopied(true); }}>{copied ? "¡Copiado!" : "Copiar enlace"}</button>
                      <a className="bg-[#F97316] text-white font-bold text-sm px-4 py-2.5 rounded-[10px] hover:bg-[#EA580C]" href={`https://wa.me/?text=${shareText}%20${encodeURIComponent(refs.data.link)}`} target="_blank" rel="noreferrer">Compartir por WhatsApp</a>
                    </div>
                  )}
                </section>

                <div className="grid lg:grid-cols-2 gap-5">
                  <Panel title="¿Prefiere dejarnos sus datos?">
                    <div className="flex flex-col gap-2.5">
                      <input className="h-11 rounded-[10px] border-[1.5px] border-[#D5DCE4] px-3" placeholder="Nombre" value={refForm.name} onChange={(e) => setRefForm({ ...refForm, name: e.target.value })} />
                      <input className="h-11 rounded-[10px] border-[1.5px] border-[#D5DCE4] px-3" placeholder="Teléfono o correo" value={refForm.contact} onChange={(e) => setRefForm({ ...refForm, contact: e.target.value })} />
                      <input className="h-11 rounded-[10px] border-[1.5px] border-[#D5DCE4] px-3" placeholder="¿Qué necesita? (opcional)" value={refForm.need} onChange={(e) => setRefForm({ ...refForm, need: e.target.value })} />
                      {refState === "done" && <p className="m-0 text-sm text-[#15803D]">¡Gracias! Lo contactaremos pronto.</p>}
                      {refState === "error" && <p className="m-0 text-sm text-[#B91C1C]">Revise el nombre y el contacto.</p>}
                      <PrimaryButton onClick={sendReferral} disabled={demo || refState === "sending" || refForm.name.trim().length < 2 || refForm.contact.trim().length < 6}>Enviar recomendación</PrimaryButton>
                    </div>
                    {refs.data && refs.data.referrals.length > 0 && (
                      <ul className="mt-5 mb-0 p-0 list-none divide-y divide-[#E3E8EE]">
                        {refs.data.referrals.map((r) => <li key={r.id} className="flex justify-between py-2 text-sm"><span>{r.name}{r.need ? ` · ${r.need}` : ""}</span><span className="font-semibold text-[#1E4E86]">{REF_STATUS[r.status] ?? r.status}</span></li>)}
                      </ul>
                    )}
                  </Panel>

                  <Panel title="Cuéntenos cómo le ha ido">
                    {d.feedbackSent || fbState === "done" ? <p className="m-0 text-[#15803D]">¡Gracias! Recibimos su opinión y la valoramos mucho.</p> : (
                      <div className="flex flex-col gap-3">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button key={n} type="button" aria-label={`${n} estrellas`} onClick={() => setFb({ ...fb, rating: n })}><Star className={`w-7 h-7 ${n <= fb.rating ? "fill-[#F5B400] text-[#F5B400]" : "text-[#CBD5E1]"}`} /></button>
                          ))}
                        </div>
                        <textarea className="w-full rounded-[10px] border-[1.5px] border-[#D5DCE4] p-3 text-[15px] min-h-[100px]" placeholder="¿Cómo ha sido su experiencia con nosotros?" value={fb.comment} onChange={(e) => setFb({ ...fb, comment: e.target.value })} />
                        <label className="flex items-start gap-2 text-sm text-[#475569]"><input type="checkbox" className="mt-1" checked={fb.canPublish} onChange={(e) => setFb({ ...fb, canPublish: e.target.checked })} /><span>Autorizo que ArquitectoChile.com publique mi opinión con mi nombre en su sitio.</span></label>
                        {fbState === "error" && <p className="m-0 text-sm text-[#B91C1C]">No pudimos enviarla. Su comentario debe tener al menos 10 caracteres.</p>}
                        <PrimaryButton onClick={sendFeedback} disabled={demo || fbState === "sending" || fb.comment.trim().length < 10}>{fbState === "sending" ? "Enviando..." : "Enviar mi opinión"}</PrimaryButton>
                      </div>
                    )}
                  </Panel>
                </div>

                <Panel title={<><Sparkles className="w-5 h-5 text-[#1E4E86]" aria-hidden="true" />También podemos ayudarle con</>}>
                  <div className="grid sm:grid-cols-3 gap-4">
                    {OFFERS.map((o) => (
                      <a key={o.title} href={o.href} className="rounded-xl border border-[#E3E8EE] p-4 hover:border-[#F97316] transition-colors">
                        <div className="font-bold text-[#0F172A]">{o.title}</div>
                        <div className="text-sm text-[#5B6573] mt-1">{o.text}</div>
                      </a>
                    ))}
                  </div>
                </Panel>
              </div>
            )}

            {/* Banda de recomendación al pie, siempre visible */}
            {tab !== "recomendar" && (
              <section className="rounded-2xl bg-white border border-[#E3E8EE] px-6 py-5 flex flex-wrap gap-4 items-center justify-between">
                <div className="flex items-center gap-3"><Share2 className="w-6 h-6 text-[#F97316]" aria-hidden="true" /><div><div className="font-bold text-[#0F172A]">¿Le gusta cómo trabajamos?</div><div className="text-sm text-[#5B6573]">Recomiéndenos con un familiar o amigo que lo necesite.</div></div></div>
                <button type="button" onClick={() => setTab("recomendar")} className="bg-[#F97316] text-white font-bold text-[15px] px-5 py-3 rounded-[10px] hover:bg-[#EA580C]">Recomendar</button>
              </section>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function PortalClienteMiProyecto() {
  useSEO({
    title: "Mi proyecto | Portal Cliente - ArquitectoChile.com",
    description: "Documentos, pagos y avance de su proyecto.",
    path: "/portal-cliente/mi-proyecto",
    noindex: true,
  });
  return <OficinaCliente />;
}
