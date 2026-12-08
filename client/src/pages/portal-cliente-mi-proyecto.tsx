import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, CheckCircle, Clock, CreditCard, Download, FileText, Home, Loader2, LogOut, Mail, MessagesSquare, Receipt, Share2, Sparkles, Star } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { BrandHeader, C, FileGlyph, Panel, PrimaryButton, PulseDot, StageBars, blueprintBg, iniciales } from "@/components/BrandUI";
import { apiRequest } from "@/lib/queryClient";
import ProspectHome from "@/components/portal-prospect-home";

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
};
type Me = { client: { id: number; name: string; email: string; welcomeSeen: boolean; status?: string }; projects: Project[] };
type Msg = { id: number; kind: "official" | "receipt" | "notice"; subject: string; body: string; hasAttachment: boolean; createdAt: string };
type Doc = { id: number; name: string; type: string; fileSize: number | null; version: number; uploadDate: string };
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

const PERMIT_STEPS: { key: string; label: string }[] = [
  { key: "ingresado", label: "Ingresado" },
  { key: "observado", label: "Observado" },
  { key: "reingresado", label: "Reingresado" },
  { key: "aprobado", label: "Aprobado" },
  { key: "recepcion", label: "Recepción final" },
];
const DOC_ORDER = ["plans", "renders", "specifications", "observations", "permits", "contracts", "photos", "other"];
const MSG_LABEL: Record<string, string> = { official: "Oficial", receipt: "Comprobante", notice: "Aviso" };
const OFFERS = [
  { title: "Informe de tu propiedad 360", text: "Un diagnóstico completo de tu propiedad: normativa, potencial de ampliación y riesgos. Próximamente.", cta: "Quiero saber más" },
  { title: "Asesoría de arquitectura a domicilio", text: "Una visita para evaluar mejoras, ampliaciones o regularizaciones en otra propiedad tuya o de un familiar.", cta: "Agendar asesoría" },
  { title: "Regularización de viviendas", text: "Si conoces a alguien con una construcción sin permiso, podemos ayudarlo a regularizarla.", cta: "Recomendar" },
];

const STATUS_LABEL: Record<string, string> = {
  planning: "Planificación",
  design: "Diseño",
  permits: "Permisos",
  construction: "Construcción",
  completed: "Terminado",
};
const DOC_LABEL: Record<string, string> = {
  plans: "Planos",
  contracts: "Contratos",
  permits: "Permisos",
  specifications: "Especificaciones",
  renders: "Renders",
  observations: "Actas de observaciones",
  photos: "Fotos",
  other: "Otros",
};

const clp = (n: number | string) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(Number(n));
const fecha = (d: string | null) => (d ? new Date(d).toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const size = (b: number | null) => (b ? (b > 1_000_000 ? `${(b / 1_000_000).toFixed(1)} MB` : `${Math.round(b / 1000)} KB`) : "");

async function getJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url, { credentials: "include" });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

type TabKey = "resumen" | "documentos" | "pagos" | "timeline" | "reuniones" | "mensajes" | "opinion" | "recomienda" | "servicios";
type RefData = { code: string; link: string; referrals: { id: number; name: string; need: string | null; status: string; createdAt: string }[] };
type Meeting = { id: number; title: string; heldAt: string; minuteText: string | null; agreements: { id: number; description: string; owner: string; status: string }[] };
const plain = (t: string | null) => (t ?? "").replace(/^#+\s*/gm, "").replace(/\*\*/g, "");
const REF_STATUS: Record<string, string> = { new: "Recibida", contacted: "Contactada", client: "Ya es cliente", discarded: "Cerrada" };

export default function PortalClienteMiProyecto() {
  useSEO({
    title: "Mi proyecto | Portal Cliente - ArquitectoChile.com",
    description: "Documentos, pagos y avance de tu proyecto.",
    path: "/portal-cliente/mi-proyecto",
    noindex: true,
  });

  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<TabKey>("resumen");
  const [selected, setSelected] = useState<number | null>(null);
  const qc = useQueryClient();
  const [fb, setFb] = useState({ rating: 5, comment: "", canPublish: true, referralName: "", referralContact: "" });
  const [refForm, setRefForm] = useState({ name: "", contact: "", need: "" });
  const [refState, setRefState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [copied, setCopied] = useState(false);
  const [fbState, setFbState] = useState<"idle" | "sending" | "done" | "error">("idle");

  const me = useQuery({ queryKey: ["portal-me"], queryFn: () => getJson<Me>("/api/portal/me"), retry: false });
  const refs = useQuery({
    queryKey: ["portal-referrals"],
    queryFn: () => getJson<RefData>("/api/portal/referrals"),
    enabled: tab === "recomienda",
    retry: false,
  });
  const meetingsQ = useQuery({
    queryKey: ["portal-meetings", selected ?? me.data?.projects[0]?.id ?? null],
    queryFn: () => getJson<Meeting[]>(`/api/portal/projects/${selected ?? me.data?.projects[0]?.id}/meetings`),
    enabled: tab === "reuniones" && Boolean(selected ?? me.data?.projects[0]?.id),
    retry: false,
  });
  const projectId = selected ?? me.data?.projects[0]?.id ?? null;
  const data = useQuery({
    queryKey: ["portal-project", projectId],
    queryFn: () => getJson<ProjectData>(`/api/portal/projects/${projectId}`),
    enabled: projectId !== null,
    retry: false,
  });

  async function logout() {
    await apiRequest("POST", "/api/portal/auth/logout").catch(() => undefined);
    setLocation("/portal-cliente/login");
  }

  if (me.isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>;
  }
  if (!me.data) {
    // Sin sesión: se pide un enlace nuevo
    setTimeout(() => setLocation("/portal-cliente/login"), 0);
    return null;
  }

  // Prospecto (aún no contrata): ve la sala de ventas, nunca proyectos
  if (me.data.client.status === "prospect") {
    return <ProspectHome name={me.data.client.name} onLogout={logout} />;
  }

  if (!me.data.client.welcomeSeen) {
    setTimeout(() => setLocation("/portal-cliente/bienvenida"), 0);
    return null;
  }

  async function sendReferral() {
    setRefState("sending");
    try {
      await apiRequest("POST", "/api/portal/referrals", {
        name: refForm.name,
        contact: refForm.contact,
        ...(refForm.need ? { need: refForm.need } : {}),
      });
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
      await apiRequest("POST", `/api/portal/projects/${projectId}/feedback`, {
        rating: fb.rating,
        comment: fb.comment,
        canPublish: fb.canPublish,
        ...(fb.referralName ? { referralName: fb.referralName } : {}),
        ...(fb.referralContact ? { referralContact: fb.referralContact } : {}),
      });
      setFbState("done");
      qc.invalidateQueries({ queryKey: ["portal-project", projectId] });
    } catch {
      setFbState("error");
    }
  }

  const d = data.data;
  const tabs: { key: TabKey; label: string; icon: typeof FileText }[] = [
    { key: "documentos", label: "Documentos", icon: FileText },
    { key: "pagos", label: "Pagos y boletas", icon: CreditCard },
    { key: "timeline", label: "Expediente y avance", icon: Calendar },
    { key: "reuniones", label: "Reuniones", icon: MessagesSquare },
    { key: "mensajes", label: "Mensajes", icon: Mail },
    { key: "opinion", label: "Tu opinión", icon: Star },
    { key: "recomienda", label: "Recomienda", icon: Share2 },
    { key: "servicios", label: "Para ti", icon: Sparkles },
  ];

  const nav = [{ key: "resumen", label: "Mi proyecto" }, ...tabs.map((t) => ({ key: t.key, label: t.label }))];
  const steps = d ? d.timeline.map((t) => ({ label: t.title, date: fecha(t.date) })) : [];
  const curStep = d ? Math.max(0, d.timeline.findIndex((t) => t.status !== "completed")) : 0;
  const pct = d ? (d.project.progress ?? (d.timeline.length ? Math.round((d.timeline.filter((t) => t.status === "completed").length / d.timeline.length) * 100) : 0)) : 0;
  const overdue = d ? d.payments.filter((p) => p.status === "overdue") : [];
  const nextPay = d ? d.payments.filter((p) => p.status === "pending").sort((x, y) => x.dueDate.localeCompare(y.dueDate))[0] : undefined;
  const paidPct = d && d.paymentSummary.totalContract > 0 ? Math.round((d.paymentSummary.totalPaid / d.paymentSummary.totalContract) * 100) : 0;
  const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < 7 * 86_400_000;
  const docTiles = d ? [...d.documents].sort((x, y) => y.uploadDate.localeCompare(x.uploadDate)) : [];

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#263238]">
      <BrandHeader nav={nav} active={tab} onNav={(k) => setTab(k as TabKey)} badge="Portal del cliente" initials={iniciales(me.data.client.name)} avatarColor={C.orange} onLogout={logout} />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-7 pb-14 space-y-6">
        {me.data.projects.length === 0 && (
          <Panel title="Aún no hay proyectos en su cuenta"><p className="m-0 text-[15px] text-[#5B6573]">Si cree que es un error, escríbanos por WhatsApp y lo revisamos.</p></Panel>
        )}

        {me.data.projects.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {me.data.projects.map((p) => (
              <button key={p.id} type="button" onClick={() => setSelected(p.id)} className={`px-4 py-2 rounded-full text-sm font-semibold border-[1.5px] ${p.id === projectId ? "bg-[#1D2530] text-white border-[#1D2530]" : "bg-white text-[#1D2530] border-[#D5DCE4]"}`}>{p.name}</button>
            ))}
          </div>
        )}

        {data.isLoading && <p className="text-[#5B6573]">Cargando su proyecto...</p>}

        {d && (
          <>
            <section className="rounded-2xl text-white px-7 sm:px-9 py-8 flex flex-col gap-6" style={blueprintBg()}>
              <div className="flex flex-wrap gap-4 items-end justify-between">
                <div>
                  <div className="text-[15px] text-[#D6E4F2]">{d.project.permitFileNumber ? `Expediente N° ${d.project.permitFileNumber}` : STATUS_LABEL[d.project.status] ?? "Su proyecto"}</div>
                  <h1 className="text-white m-0 mt-1.5 text-[28px] sm:text-[34px] font-extrabold tracking-tight">{d.project.name}</h1>
                  {d.project.description && <div className="text-[15px] text-[#D6E4F2] mt-1.5 max-w-[640px]">{d.project.description}</div>}
                </div>
                <div className="text-right">
                  <div className="text-5xl font-extrabold leading-none tabular-nums" style={{ color: C.orange }}>{pct}%</div>
                  <div className="text-sm text-[#D6E4F2] mt-1">del camino recorrido</div>
                </div>
              </div>
              {steps.length > 0 ? <StageBars stages={steps} current={curStep} dark /> : (
                <div className="h-2 rounded bg-white/25 overflow-hidden"><div className="h-full bg-[#F97015]" style={{ width: `${pct}%` }} /></div>
              )}
            </section>

            {tab === "resumen" && (
              <div className="flex flex-wrap gap-6 items-start">
                <div className="flex-[999_1_560px] min-w-0 flex flex-col gap-6">
                  {overdue.length > 0 ? (
                    <section className="bg-white rounded-2xl border-2 border-[#F97015] px-6 py-5 flex gap-4 items-center flex-wrap">
                      <PulseDot />
                      <div className="flex-1 min-w-[240px]"><div className="text-[17px] font-bold text-[#1D2530]">Tiene {overdue.length === 1 ? "un pago atrasado" : `${overdue.length} pagos atrasados`}</div><div className="text-sm text-[#5B6573] mt-1">{overdue[0].description}, {clp(overdue[0].amount)}. Sin él no podemos avanzar a la siguiente etapa.</div></div>
                      <PrimaryButton onClick={() => setTab("pagos")}>Ver pagos</PrimaryButton>
                    </section>
                  ) : d.timeline[curStep] && d.timeline[curStep].status !== "completed" ? (
                    <section className="bg-white rounded-2xl border-2 border-[#F97015] px-6 py-5 flex gap-4 items-center flex-wrap">
                      <PulseDot color={C.orange} />
                      <div className="flex-1 min-w-[240px]"><div className="text-[17px] font-bold text-[#1D2530]">Ahora estamos en: {d.timeline[curStep].title}</div><div className="text-sm text-[#5B6573] mt-1">{d.timeline[curStep].description ?? "Le avisaremos por correo cuando haya algo que usted deba hacer."}</div></div>
                    </section>
                  ) : null}

                  <Panel title="Planos y documentos" aside={<span className="text-[13px] text-[#5B6573]">Siempre la versión vigente</span>}>
                    {docTiles.length === 0 && <p className="m-0 text-[15px] text-[#5B6573]">Aquí aparecerán sus planos, especificaciones y renders en cuanto los publiquemos.</p>}
                    <div className="grid gap-3.5" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,170px),1fr))" }}>
                      {docTiles.slice(0, 8).map((doc) => (
                        <a key={doc.id} href={`/api/portal/documents/${doc.id}/download`} className="border border-[#E3E8EE] rounded-xl overflow-hidden hover:border-[#1D2530] bg-white">
                          <div className="h-[104px] bg-[#F4F7FA] flex items-center justify-center relative">
                            <FileGlyph name={doc.name} size="lg" />
                            {isNew(doc.uploadDate) && <span className="absolute top-2 left-2 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F97015] text-[#1D2530]">Nuevo</span>}
                          </div>
                          <div className="px-3 py-2.5"><div className="text-sm font-semibold text-[#1D2530] line-clamp-2">{doc.name}</div><div className="text-xs text-[#5B6573]">{DOC_LABEL[doc.type] ?? doc.type} · versión {doc.version}</div></div>
                        </a>
                      ))}
                    </div>
                    {docTiles.length > 8 && <button type="button" onClick={() => setTab("documentos")} className="mt-4 text-sm font-bold text-[#C2410C]">Ver los {docTiles.length} documentos</button>}
                  </Panel>
                </div>

                <aside className="flex-[1_1_340px] min-w-0 flex flex-col gap-5">
                  <Panel title="Pagos">
                    {d.paymentSummary.totalContract === 0 ? <p className="m-0 text-sm text-[#5B6573]">Aún no hay pagos registrados.</p> : (
                      <div className="flex items-center gap-5">
                        <div className="w-[88px] h-[88px] rounded-full flex items-center justify-center flex-none" style={{ background: `conic-gradient(${C.navy} 0 ${paidPct}%, ${C.line} ${paidPct}% 100%)` }} role="img" aria-label={`${paidPct}% pagado`}>
                          <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center text-[17px] font-extrabold text-[#1D2530]">{paidPct}%</div>
                        </div>
                        <div className="text-sm leading-7">
                          <div><span className="text-[#5B6573]">Pagado</span> <b className="text-[#1D2530]">{clp(d.paymentSummary.totalPaid)}</b></div>
                          <div><span className="text-[#5B6573]">Pendiente</span> <b className="text-[#1D2530]">{clp(d.paymentSummary.totalPending)}</b></div>
                          {nextPay && <div className="text-[13px] text-[#5B6573] leading-snug">Próximo: {nextPay.description}, {fecha(nextPay.dueDate)}</div>}
                        </div>
                      </div>
                    )}
                    <button type="button" onClick={() => setTab("pagos")} className="mt-4 text-sm font-bold text-[#C2410C]">Ver pagos y boletas</button>
                  </Panel>
                  <Panel title="Últimas novedades">
                    {d.messages.length === 0 && <p className="m-0 text-sm text-[#5B6573]">Aquí verá los avisos y comprobantes que le enviemos.</p>}
                    <div className="flex flex-col gap-3.5">
                      {d.messages.slice(0, 4).map((m, i) => (
                        <button key={m.id} type="button" onClick={() => setTab("mensajes")} className="flex gap-3 text-left">
                          <span className="w-2 h-2 rounded-full mt-[7px] flex-none" style={{ background: i === 0 ? C.orange : C.blue }} />
                          <span><b className="text-sm text-[#1D2530]">{m.subject}</b><span className="block text-[13px] text-[#5B6573]">{fecha(m.createdAt)} · {MSG_LABEL[m.kind]}</span></span>
                        </button>
                      ))}
                    </div>
                  </Panel>
                  <section className="bg-[#E8F2FA] rounded-2xl p-5">
                    <div className="text-sm font-bold text-[#1D2530]">¿Tiene una duda?</div>
                    <div className="text-sm text-[#263238] mt-1">Escríbanos y el equipo de ArquitectoChile.com le responde en el día.</div>
                    <a href="https://wa.me/56950286387" target="_blank" rel="noreferrer" className="inline-block mt-2.5 text-sm font-bold text-[#C2410C]">Escribir por WhatsApp</a>
                  </section>
                </aside>
              </div>
            )}

            {tab === "documentos" && (
              <Panel title="Planos y documentos" aside={<span className="text-[13px] text-[#5B6573]">Siempre la versión vigente</span>}>
                {d.documents.length === 0 && <p className="m-0 text-[15px] text-[#5B6573]">Todavía no hay documentos publicados.</p>}
                {DOC_ORDER.filter((tp) => d.documents.some((x) => x.type === tp) || (tp === "other" && d.documents.some((x) => !DOC_ORDER.includes(x.type)))).map((tp) => (
                  <div key={tp} className="mb-6 last:mb-0">
                    <h3 className="text-base font-bold text-[#1D2530] mb-3 mt-0">{DOC_LABEL[tp]}</h3>
                    <div className="grid gap-3.5" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,180px),1fr))" }}>
                      {d.documents.filter((x) => x.type === tp || (tp === "other" && !DOC_ORDER.includes(x.type))).map((doc) => (
                        <a key={doc.id} href={`/api/portal/documents/${doc.id}/download`} className="border border-[#E3E8EE] rounded-xl overflow-hidden hover:border-[#1D2530] bg-white">
                          <div className="h-[104px] bg-[#F4F7FA] flex items-center justify-center relative">
                            <FileGlyph name={doc.name} size="lg" />
                            {isNew(doc.uploadDate) && <span className="absolute top-2 left-2 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F97015] text-[#1D2530]">Nuevo</span>}
                          </div>
                          <div className="px-3 py-2.5"><div className="text-sm font-semibold text-[#1D2530] line-clamp-2">{doc.name}</div><div className="text-xs text-[#5B6573]">Versión {doc.version} · {fecha(doc.uploadDate)}{size(doc.fileSize) ? ` · ${size(doc.fileSize)}` : ""}</div></div>
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </Panel>
            )}

            {tab === "pagos" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">Pagado</p><p className="text-xl font-bold text-green-700">{clp(d.paymentSummary.totalPaid)}</p></CardContent></Card>
                  <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">Pendiente</p><p className="text-xl font-bold text-amber-700">{clp(d.paymentSummary.totalPending)}</p></CardContent></Card>
                  <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">Total del proyecto</p><p className="text-xl font-bold text-gray-900">{clp(d.paymentSummary.totalContract)}</p></CardContent></Card>
                </div>
                <Card>
                  <CardContent className="pt-6 divide-y">
                    {d.payments.length === 0 && <p className="text-gray-500">Aún no hay pagos registrados.</p>}
                    {d.payments.map((p) => (
                      <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div>
                          <p className="font-medium text-gray-900">{p.description}</p>
                          <p className="text-xs text-gray-500">
                            {p.status === "paid" ? `Pagado el ${fecha(p.paidDate)}` : `Vence el ${fecha(p.dueDate)}`}
                            {p.receiptNumber && ` · ${p.receiptType === "factura" ? "Factura" : "Boleta"} N° ${p.receiptNumber}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{clp(p.amount)}</span>
                          <Badge variant={p.status === "paid" ? "default" : "outline"} className={p.status === "overdue" ? "border-red-400 text-red-700" : ""}>
                            {p.status === "paid" ? "Pagado" : p.status === "overdue" ? "Atrasado" : "Pendiente"}
                          </Badge>
                          {p.hasReceipt && (
                            <Button asChild size="sm" variant="outline">
                              <a href={`/api/portal/payments/${p.id}/receipt`}><Receipt className="w-4 h-4 mr-1" /> {p.receiptType === "factura" ? "Factura" : "Boleta"}</a>
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            )}

            {tab === "timeline" && (
              <Card>
                <CardHeader><CardTitle className="text-lg">Expediente y avance</CardTitle></CardHeader>
                <CardContent className="space-y-5">
                  {d.project.permitStatus && (
                    <div className="rounded-lg bg-blue-50 p-4">
                      <p className="text-sm font-medium text-blue-900 mb-3">
                        Estado de tu expediente{d.project.permitFileNumber ? ` N° ${d.project.permitFileNumber}` : ""}
                      </p>
                      <div className="flex items-center gap-1 overflow-x-auto">
                        {PERMIT_STEPS.map((st, i) => {
                          const cur = PERMIT_STEPS.findIndex((x) => x.key === d.project.permitStatus);
                          const done = i < cur, active = i === cur;
                          return (
                            <div key={st.key} className="flex items-center gap-1">
                              <span className={`px-2 py-1 rounded-full text-xs whitespace-nowrap ${active ? "bg-blue-600 text-white" : done ? "bg-green-100 text-green-800" : "bg-white text-gray-400 border"}`}>
                                {done ? "✓ " : ""}{st.label}
                              </span>
                              {i < PERMIT_STEPS.length - 1 && <span className="text-gray-300">›</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {d.timeline.length === 0 && <p className="text-gray-500">El cronograma se publicará pronto.</p>}
                  {d.timeline.map((t) => (
                    <div key={t.id} className="flex gap-3">
                      {t.status === "completed" ? <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" /> : <Clock className={`w-5 h-5 mt-0.5 ${t.status === "current" ? "text-blue-600" : "text-gray-400"}`} />}
                      <div>
                        <p className={`font-medium ${t.status === "upcoming" ? "text-gray-500" : "text-gray-900"}`}>{t.title}</p>
                        <p className="text-xs text-gray-500">{fecha(t.date)}{t.status === "current" && " · En curso"}</p>
                        {t.description && <p className="text-sm text-gray-600 mt-1">{t.description}</p>}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {tab === "reuniones" && (
              <div className="space-y-4">
                {meetingsQ.data?.length === 0 && (
                  <Card><CardContent className="pt-6 text-gray-500">Aquí quedará la bitácora de nuestras reuniones, con lo conversado y los acuerdos.</CardContent></Card>
                )}
                {meetingsQ.data?.map((m) => (
                  <Card key={m.id}>
                    <CardHeader>
                      <CardTitle className="text-base">{m.title}</CardTitle>
                      <p className="text-xs text-gray-500">{fecha(m.heldAt)}</p>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm text-gray-700 whitespace-pre-line">{plain(m.minuteText)}</p>
                      <Button asChild size="sm" variant="outline">
                        <a href={`/api/portal/meetings/${m.id}/pdf`}><Download className="w-4 h-4 mr-1" /> Descargar minuta (PDF)</a>
                      </Button>
                      {(["architect", "client"] as const).map((who) => {
                        const items = m.agreements.filter((a) => a.owner === who);
                        if (!items.length) return null;
                        return (
                          <div key={who}>
                            <p className="text-sm font-semibold text-blue-900">{who === "architect" ? "Lo que hará el arquitecto" : "Lo que necesitamos de ti"}</p>
                            <ul className="space-y-1 mt-1">
                              {items.map((a) => (
                                <li key={a.id} className="flex items-start gap-2 text-sm">
                                  <input
                                    type="checkbox"
                                    className="mt-1"
                                    checked={a.status === "done"}
                                    disabled={who !== "client" || a.status === "done"}
                                    onChange={() => apiRequest("POST", `/api/portal/agreements/${a.id}/done`).then(() => qc.invalidateQueries({ queryKey: ["portal-meetings"] }))}
                                  />
                                  <span className={a.status === "done" ? "line-through text-gray-400" : ""}>{a.description}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {tab === "mensajes" && (
              <Card>
                <CardHeader><CardTitle className="text-lg">Mensajes y comprobantes</CardTitle></CardHeader>
                <CardContent className="divide-y">
                  {d.messages.length === 0 && <p className="text-gray-500">Aquí verás los mensajes oficiales y comprobantes que te enviemos.</p>}
                  {d.messages.map((m) => (
                    <div key={m.id} className="py-3 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{MSG_LABEL[m.kind]}</Badge>
                        <span className="text-xs text-gray-500">{fecha(m.createdAt)}</span>
                      </div>
                      <p className="font-medium text-gray-900">{m.subject}</p>
                      <p className="text-sm text-gray-600 whitespace-pre-line">{m.body}</p>
                      {m.hasAttachment && (
                        <Button asChild size="sm" variant="outline">
                          <a href={`/api/portal/messages/${m.id}/attachment`}><Download className="w-4 h-4 mr-1" /> Descargar adjunto</a>
                        </Button>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {tab === "opinion" && (
              <Card>
                <CardHeader><CardTitle className="text-lg">Cuéntanos cómo te fue</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {d.feedbackSent || fbState === "done" ? (
                    <p className="text-green-700">¡Gracias! Recibimos tu opinión y la valoramos mucho.</p>
                  ) : (
                    <>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} type="button" aria-label={`${n} estrellas`} onClick={() => setFb({ ...fb, rating: n })}>
                            <Star className={`w-7 h-7 ${n <= fb.rating ? "fill-yellow-400 text-yellow-500" : "text-gray-300"}`} />
                          </button>
                        ))}
                      </div>
                      <textarea className="w-full border rounded-md p-3 text-sm min-h-[110px]" placeholder="¿Cómo fue tu experiencia con nosotros?" value={fb.comment} onChange={(e) => setFb({ ...fb, comment: e.target.value })} />
                      <label className="flex items-start gap-2 text-sm text-gray-700">
                        <input type="checkbox" className="mt-1" checked={fb.canPublish} onChange={(e) => setFb({ ...fb, canPublish: e.target.checked })} />
                        <span>Autorizo que ArquitectoChile publique mi opinión (con mi nombre) en su sitio.</span>
                      </label>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <input className="border rounded-md p-2 text-sm" placeholder="¿A quién podríamos ayudar? (nombre, opcional)" value={fb.referralName} onChange={(e) => setFb({ ...fb, referralName: e.target.value })} />
                        <input className="border rounded-md p-2 text-sm" placeholder="Su teléfono o correo (opcional)" value={fb.referralContact} onChange={(e) => setFb({ ...fb, referralContact: e.target.value })} />
                      </div>
                      {fbState === "error" && <p className="text-sm text-red-600">No pudimos enviarla. Revisa que tu comentario tenga al menos 10 caracteres.</p>}
                      <Button onClick={sendFeedback} disabled={fbState === "sending" || fb.comment.trim().length < 10}>
                        {fbState === "sending" ? "Enviando..." : "Enviar mi opinión"}
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {tab === "recomienda" && (
              <div className="space-y-4">
                <Card>
                  <CardHeader><CardTitle className="text-lg">Recomienda a alguien que lo necesite</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-gray-600">Si conoces a alguien que quiera regularizar, ampliar o construir, comparte tu enlace personal. Nosotros nos encargamos de contactarlo.</p>
                    {refs.data && (
                      <div className="flex flex-wrap gap-2 items-center">
                        <code className="text-xs bg-gray-100 rounded px-2 py-1 break-all">{refs.data.link}</code>
                        <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(refs.data!.link); setCopied(true); }}>
                          {copied ? "¡Copiado!" : "Copiar enlace"}
                        </Button>
                        <Button asChild size="sm">
                          <a href={`https://wa.me/?text=${encodeURIComponent(`Te recomiendo ArquitectoChile.com. Cuéntales qué necesitas aquí: ${refs.data.link}`)}`} target="_blank" rel="noreferrer">Compartir por WhatsApp</a>
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-base">¿Prefieres dejarme sus datos?</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid sm:grid-cols-3 gap-2">
                      <input className="border rounded-md p-2 text-sm" placeholder="Nombre" value={refForm.name} onChange={(e) => setRefForm({ ...refForm, name: e.target.value })} />
                      <input className="border rounded-md p-2 text-sm" placeholder="Teléfono o correo" value={refForm.contact} onChange={(e) => setRefForm({ ...refForm, contact: e.target.value })} />
                      <input className="border rounded-md p-2 text-sm" placeholder="¿Qué necesita? (opcional)" value={refForm.need} onChange={(e) => setRefForm({ ...refForm, need: e.target.value })} />
                    </div>
                    {refState === "done" && <p className="text-sm text-green-700">¡Gracias! Lo contactaremos pronto.</p>}
                    {refState === "error" && <p className="text-sm text-red-600">Revisa el nombre y el contacto.</p>}
                    <Button size="sm" onClick={sendReferral} disabled={refState === "sending" || refForm.name.trim().length < 2 || refForm.contact.trim().length < 6}>Enviar recomendación</Button>
                  </CardContent>
                </Card>
                {refs.data && refs.data.referrals.length > 0 && (
                  <Card>
                    <CardHeader><CardTitle className="text-base">Tus recomendaciones</CardTitle></CardHeader>
                    <CardContent className="divide-y">
                      {refs.data.referrals.map((r) => (
                        <div key={r.id} className="flex justify-between py-2 text-sm">
                          <span>{r.name}{r.need ? ` · ${r.need}` : ""}</span>
                          <Badge variant="outline">{REF_STATUS[r.status] ?? r.status}</Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {tab === "servicios" && (
              <div className="grid sm:grid-cols-3 gap-3">
                {OFFERS.map((o) => (
                  <Card key={o.title}>
                    <CardHeader className="pb-2"><CardTitle className="text-base">{o.title}</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm text-gray-600">{o.text}</p>
                      <Button size="sm" variant="outline" onClick={() => setLocation("/contacto")}>{o.cta}</Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
