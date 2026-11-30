import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, Upload, FileText, Droplet, Users, MessageSquare } from "lucide-react";
import { ProjectChat } from "@/components/ProjectChat";
import { useSEO } from "@/hooks/useSEO";
import { apiRequest } from "@/lib/queryClient";
import { DOC_KINDS } from "@shared/classification";
import {
  AccessLayout, BigTimeline, BrandHeader, C, Drawer, FileGlyph, GhostButton, GoogleButton, GuidedTour, Panel, Pill,
  PrimaryButton, PulseDot, blueprintBg, clp, diasHasta, fecha, iniciales, plazoTexto, type TourStep,
} from "@/components/BrandUI";

type Task = {
  id: number; title: string; status: string; dueDate: string | null; project: string | null; projectCode: string | null; fee: string | null; feeStatus: string;
  deliverableFormat: string; revision: number; createdAt: string; completedAt: string | null; kickoffRequired: boolean; acceptedAt: string | null;
  advancePercent: number; advancePaidAt: string | null; kickoffDoneAt: string | null; returnedNote: string | null; files: number;
};
type Collab = { onboarded: boolean; canDo3d: boolean; name: string; email: string; specialty: string; isCoordinator: boolean; phone: string | null; description: string | null; linkedinUrl: string | null; cvName: string | null; titleCertName: string | null; titleVerified: boolean; hasPhoto: boolean; publishConsent: boolean; memberSince: string };
type Me = { collaborator: Collab; tasks: Task[]; fees: { pending: number; paid: number } };
type Detail = {
  task: { id: number; title: string; description: string | null; status: string; dueDate: string | null; project: string | null; bim: boolean; discipline: string | null; deliverableFormat: string; revision: number; fee: string | null; feeStatus: string; kickoffRequired: boolean; acceptedAt: string | null; advancePercent: number; advancePaidAt: string | null; kickoffAt: string | null; kickoffLink: string | null; kickoffDoneAt: string | null; deliveryDays: number | null };
  files: { id: number; name: string; stdName: string | null; version: number; kind: string; uploadedAt: string; reviewedBy: string | null; approvedBy: string | null; returnedNote: string | null }[];
  comments: { id: number; author: string; body: string; createdAt: string }[];
  events: { id: number; type: string; text: string; createdAt: string }[];
};
type TeamTask = { id: number; title: string; status: string; dueDate: string | null; deliverableFormat: string; revision: number; collaborator: string; specialty: string; project: string; bim: boolean };
type RfqItem = { id: number; title: string; discipline: string; project: string | null; quoteDeadline: string | null; rfqStatus: string; inviteStatus: string; myQuote: { amount: string; deliveryDays: number } | null };
type RfqDetail = { rfq: { id: number; title: string; requirements: string; deliverableFormat: string; quoteDeadline: string | null; status: string; project: string | null }; inviteStatus: string; files: { id: number; name: string }[]; quote: { amount: string; deliveryDays: number; advancePercent: number; paymentNotes: string | null; notes: string | null } | null };

const STATUS: Record<string, string> = { todo: "Por empezar", doing: "En curso", review: "En revisión", done: "Aprobada" };
const FEE: Record<string, string> = { pending: "Por pagar", invoiced: "Boleta recibida, por pagar", paid: "Pagado" };
const INVITE: Record<string, { label: string; tone: "orange" | "blue" | "gray" | "green" | "red" }> = {
  invited: { label: "Esperando su oferta", tone: "orange" }, quoted: { label: "Oferta enviada", tone: "blue" }, declined: { label: "Declinada", tone: "gray" },
  awarded: { label: "Adjudicada a usted", tone: "green" }, not_selected: { label: "No seleccionada", tone: "gray" },
};
const send = async (method: string, url: string, body?: unknown) => (await apiRequest(method, url, body)).json();
const getJson = async <T,>(url: string) => { const r = await fetch(url, { credentials: "include" }); if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<T>; };

/* ---------- Ingreso ---------- */

function Login() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [gErr, setGErr] = useState<string | null>(null);
  const [gReady, setGReady] = useState(false);
  const ready = useCallback(() => setGReady(true), []);
  const qc = useQueryClient();
  const ok = useCallback(() => { qc.invalidateQueries({ queryKey: ["office-me"] }); }, [qc]);
  const fail = useCallback((s: number) => setGErr(s === 403 ? "Ese correo de Google no está registrado en la red de colaboradores. Ingrese con el correo con que fue invitado." : "No pudimos entrar con Google. Use el enlace por correo."), []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    try { await send("POST", "/api/office/auth/request", { email }); } catch { /* respuesta genérica igual */ }
    setState("sent");
  };
  return (
    <AccessLayout title="Oficina digital" intro="Ingrese con su cuenta de Google o con un enlace a su correo. No necesita contraseña.">
      {state === "sent" ? (
        <div className="rounded-2xl bg-[#F4F7FA] p-6 text-center space-y-2">
          <CheckCircle className="w-10 h-10 text-[#15803D] mx-auto" aria-hidden="true" />
          <p className="font-semibold text-[#1D2530]">Revise su correo</p>
          <p className="text-sm text-[#5B6573]">Si {email} está registrado, le enviamos un botón para entrar. Vence en 20 minutos. Mire también en spam.</p>
        </div>
      ) : (
        <>
          <GoogleButton endpoint="/api/office/auth/google" onSuccess={ok} onError={fail} onReady={ready} />
          {gErr && <p className="text-sm text-[#991B1B]">{gErr}</p>}
          {gReady && <div className="flex items-center gap-3 text-[13px] text-[#8A94A1]"><span className="flex-1 h-px bg-[#E3E8EE]" />o con su correo<span className="flex-1 h-px bg-[#E3E8EE]" /></div>}
          <form onSubmit={submit} className="flex flex-col gap-3">
            <label htmlFor="correo" className="text-sm font-semibold text-[#1D2530]">Correo electrónico</label>
            <input id="correo" type="email" required placeholder="nombre@correo.cl" value={email} onChange={(e) => setEmail(e.target.value)}
              className="h-[50px] rounded-[10px] border-[1.5px] border-[#D5DCE4] px-3.5 text-base text-[#1D2530] focus:outline-none focus:border-[#1D2530]" />
            <PrimaryButton type="submit" disabled={state === "sending"} className="h-[52px]">{state === "sending" ? "Enviando..." : "Enviarme el enlace de ingreso"}</PrimaryButton>
            <p className="text-[13px] text-[#5B6573] m-0">Su sesión queda abierta 90 días en este equipo.</p>
          </form>
        </>
      )}
    </AccessLayout>
  );
}

/* ---------- Detalle de una tarea (panel lateral) ---------- */

function TaskPanel({ id, onChange }: { id: number; onChange: () => void }) {
  const qc = useQueryClient();
  const key = ["office-task", id];
  const { data } = useQuery({ queryKey: key, queryFn: () => getJson<Detail>(`/api/office/tasks/${id}`) });
  const docs = useQuery({ queryKey: ["office-task-docs", id], queryFn: () => getJson<{ docKind: string; docSlug: string; version: number }[]>(`/api/office/tasks/${id}/documents`).catch(() => []) });
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [docKind, setDocKind] = useState("");
  const [desc, setDesc] = useState("");
  const [existing, setExisting] = useState("");
  const refresh = () => { qc.invalidateQueries({ queryKey: key }); qc.invalidateQueries({ queryKey: ["office-task-docs", id] }); onChange(); };
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try { await fn(); setMsg(ok); refresh(); } catch (e) { setMsg(`No se pudo completar: ${(e as Error).message}`); } finally { setBusy(false); }
  };
  if (!data) return <p className="text-sm text-[#5B6573]">Cargando...</p>;
  const t = data.task;
  const closed = t.status === "done";
  const due = plazoTexto(t.dueDate);
  const upload = (file: File, kind: "deliverable" | "invoice" = "deliverable") => run(async () => {
    const { uploadUrl, internalPath } = await send("POST", "/api/office/upload-url");
    const put = await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
    if (!put.ok) throw new Error("no se pudo subir el archivo");
    await send("POST", `/api/office/tasks/${id}/files`, { name: file.name, path: internalPath, size: file.size, kind, ...(kind === "deliverable" && t.project && t.discipline
      ? existing ? { docKind: existing.split("|")[0], docSlug: existing.split("|")[1] } : { docKind: docKind || (t.deliverableFormat === "3d" ? "MOD" : "PLA"), description: desc || undefined }
      : {}) });
  }, kind === "invoice" ? "Boleta recibida. ArquitectoChile.com fue avisado." : "Entrega subida. El sistema le asignó su código y versión.");

  return (
    <div className="space-y-5">
      <div className="rounded-2xl p-5 text-white" style={blueprintBg(24)}>
        <div className="text-sm text-[#D6E4F2]">{t.project ?? "Sin proyecto asignado"}</div>
        <div className="text-2xl font-extrabold mt-1">{t.title}</div>
        <div className="flex flex-wrap gap-2 mt-3">
          <Pill tone="gray">{STATUS[t.status]}</Pill>
          {!closed && <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white" style={{ color: due.color }}>{due.text}</span>}
          <Pill tone="blue">{t.deliverableFormat === "3d" ? "Entrega 3D / modelo" : "Entrega 2D / planos"}</Pill>
          {t.bim && <Pill tone="blue">Proyecto BIM</Pill>}
          {t.revision > 0 && <Pill tone="orange">Modificación {t.revision}</Pill>}
        </div>
      </div>

      {t.kickoffRequired && !t.kickoffDoneAt && (
        <Panel title={<><PulseDot color={C.orange} />Arranque del proyecto</>}>
          <ol className="space-y-3 text-sm">
            <li className="flex gap-3"><span className="font-bold w-5">{t.acceptedAt ? "✓" : "1"}</span><div>Confirme las condiciones: <b>{t.fee ? clp(t.fee) : "—"}</b>, plazo de <b>{t.deliveryDays ?? "—"} días</b> desde la reunión de inicio{t.advancePercent ? `, anticipo de ${t.advancePercent}% (${clp((Number(t.fee ?? 0) * t.advancePercent) / 100)})` : ", sin anticipo"}.
              {!t.acceptedAt && <div className="mt-2"><PrimaryButton disabled={busy} onClick={() => run(() => send("POST", `/api/office/tasks/${id}/accept`), "Condiciones aceptadas.")}>Acepto las condiciones</PrimaryButton></div>}</div></li>
            {t.advancePercent > 0 && <li className="flex gap-3"><span className="font-bold w-5">{t.advancePaidAt ? "✓" : "2"}</span><div>{t.advancePaidAt ? "Anticipo pagado." : "ArquitectoChile.com registra el pago del anticipo. Suba su boleta en esta tarea."}</div></li>}
            <li className="flex gap-3"><span className="font-bold w-5">{t.kickoffAt ? "✓" : "3"}</span><div>{t.kickoffAt ? <>Reunión de inicio: <b>{new Date(t.kickoffAt).toLocaleString("es-CL", { dateStyle: "full", timeStyle: "short" })}</b> {t.kickoffLink && <a className="text-[#C2410C] font-semibold underline" href={t.kickoffLink}>Unirme</a>}</> : "Le avisaremos la fecha de la reunión de inicio."}</div></li>
            <li className="flex gap-3"><span className="font-bold w-5">4</span><div>Después de la reunión empieza a correr su plazo.</div></li>
          </ol>
        </Panel>
      )}

      {t.description && <Panel title="Requerimientos"><p className="text-[15px] leading-relaxed whitespace-pre-wrap m-0">{t.description}</p></Panel>}

      <Panel title="Entregas" aside={t.fee ? <span className="text-sm text-[#5B6573]">Honorario <b className="text-[#1D2530]">{clp(t.fee)}</b> · {FEE[t.feeStatus]}</span> : undefined}>
        {data.files.length === 0 && <p className="text-sm text-[#5B6573] mt-0">Todavía no hay archivos. Suba su primera entrega abajo.</p>}
        <div className="grid sm:grid-cols-2 gap-3">
          {data.files.map((f) => (
            <a key={f.id} href={`/api/office/files/${f.id}/download`} className="flex gap-3 items-center rounded-xl border border-[#E3E8EE] p-3 hover:border-[#1D2530] bg-white">
              <FileGlyph name={f.stdName ?? f.name} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#1D2530] truncate">{f.stdName ?? f.name}</div>
                <div className="text-xs text-[#5B6573]">{f.kind === "invoice" ? "Boleta o factura" : `Versión ${f.version}`} · {fecha(f.uploadedAt)}</div>
                <div className="mt-1">{f.kind === "invoice" ? <Pill tone="gray">Boleta</Pill> : f.approvedBy ? <Pill tone="green">Aprobado</Pill> : f.returnedNote ? <Pill tone="red">Devuelto</Pill> : <Pill tone="blue">En revisión</Pill>}</div>
                {f.returnedNote && <div className="text-xs text-[#991B1B] mt-1">“{f.returnedNote}”</div>}
              </div>
            </a>
          ))}
        </div>
        {!closed && (
          <div className="mt-4 rounded-xl border-2 border-dashed border-[#D5DCE4] p-4 space-y-3">
            {t.project && t.discipline && (
              <div className="flex flex-wrap gap-2 text-sm">
                <select aria-label="Qué está entregando" className="border rounded-lg p-2 bg-white" value={existing} onChange={(e) => setExisting(e.target.value)}>
                  <option value="">Documento nuevo</option>
                  {(docs.data ?? []).map((d) => <option key={`${d.docKind}|${d.docSlug}`} value={`${d.docKind}|${d.docSlug}`}>Corrección de {d.docSlug.replace(/-/g, " ")} (quedará en versión {d.version})</option>)}
                </select>
                {!existing && (
                  <>
                    <select aria-label="Tipo de documento" className="border rounded-lg p-2 bg-white" value={docKind || (t.deliverableFormat === "3d" ? "MOD" : "PLA")} onChange={(e) => setDocKind(e.target.value)}>
                      {DOC_KINDS.filter((k) => k.code !== "BOL").map((k) => <option key={k.code} value={k.code}>{k.label}</option>)}
                    </select>
                    <Input className="w-60" placeholder="Nombre, ej. Planta sanitaria 1er piso" value={desc} onChange={(e) => setDesc(e.target.value)} />
                  </>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-3 items-center">
              <label className="cursor-pointer inline-flex items-center gap-2 bg-[#F97015] text-[#1D2530] font-bold px-4 py-2.5 rounded-[10px]">
                <Upload className="w-4 h-4" aria-hidden="true" />{busy ? "Subiendo..." : "Subir entrega"}
                <input type="file" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
              </label>
              <span className="text-xs text-[#5B6573]">El código y la versión los pone el sistema.{t.deliverableFormat === "3d" ? " Suba el .pln y su exportación IFC." : ""}</span>
            </div>
          </div>
        )}
        {t.fee && t.feeStatus !== "paid" && (
          <label className="mt-3 cursor-pointer inline-flex items-center gap-2 text-sm font-semibold text-[#C2410C]">
            <FileText className="w-4 h-4" aria-hidden="true" />Subir mi boleta o factura
            <input type="file" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f, "invoice"); e.target.value = ""; }} />
          </label>
        )}
        {!closed && t.status !== "review" && data.files.some((f) => f.kind !== "invoice") && (
          <div className="mt-4"><GhostButton disabled={busy} onClick={() => run(() => send("PATCH", `/api/office/tasks/${id}/status`, { status: "review" }), "Enviado a revisión. Le avisaremos el resultado.")}>Listo, enviar a revisión</GhostButton></div>
        )}
        {t.status === "todo" && <div className="mt-2"><button type="button" className="text-sm font-semibold text-[#5B6573] underline" onClick={() => run(() => send("PATCH", `/api/office/tasks/${id}/status`, { status: "doing" }), "Marcada en curso.")}>Marcar como en curso</button></div>}
      </Panel>

      <Panel title="Mensajes de esta tarea">
        <div className="space-y-2 mb-3">
          {data.comments.length === 0 && <p className="text-sm text-[#5B6573] m-0">Sin mensajes. Escriba si tiene una duda.</p>}
          {data.comments.map((c) => (
            <div key={c.id} className={`text-sm rounded-xl p-3 ${c.author === "admin" ? "bg-[#F4F7FA]" : "bg-[#FFF7ED] ml-8"}`}>
              <div className="text-xs text-[#5B6573] mb-0.5">{c.author === "admin" ? "ArquitectoChile.com" : "Usted"} · {fecha(c.createdAt)}</div>
              <p className="whitespace-pre-wrap m-0">{c.body}</p>
            </div>
          ))}
        </div>
        <Textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Escriba una duda o un aviso" />
        <PrimaryButton className="mt-2 !py-2" disabled={busy || !comment.trim()} onClick={() => run(async () => { await send("POST", `/api/office/tasks/${id}/comments`, { body: comment }); setComment(""); }, "Mensaje enviado.")}>Enviar mensaje</PrimaryButton>
      </Panel>

      <Panel title="Historial">
        <ol className="border-l-2 border-[#F97015] pl-4 space-y-2 text-sm m-0">
          {data.events.map((ev) => <li key={ev.id}><span className="text-[#5B6573]">{fecha(ev.createdAt)}</span> · {ev.text}</li>)}
        </ol>
      </Panel>
      {msg && <p className="text-sm font-semibold text-[#1D2530] bg-white rounded-xl border p-3">{msg}</p>}
    </div>
  );
}

/* ---------- Cotización (panel lateral) ---------- */

function RfqForm({ id, onDone }: { id: number; onDone: () => void }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["office-rfq", id], queryFn: () => getJson<RfqDetail>(`/api/office/rfqs/${id}`) });
  const [f, setF] = useState<{ amount: string; days: string; advance: string; pay: string; notes: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  if (!data) return <p className="text-sm text-[#5B6573]">Cargando...</p>;
  const form = f ?? { amount: data.quote ? String(Math.round(Number(data.quote.amount))) : "", days: data.quote ? String(data.quote.deliveryDays) : "", advance: data.quote ? String(data.quote.advancePercent) : "0", pay: data.quote?.paymentNotes ?? "", notes: data.quote?.notes ?? "" };
  const open = data.rfq.status === "open" && data.inviteStatus !== "declined";
  const refresh = () => { qc.invalidateQueries({ queryKey: ["office-rfq", id] }); qc.invalidateQueries({ queryKey: ["office-rfqs"] }); onDone(); };
  const submit = async () => {
    try {
      await send("PUT", `/api/office/rfqs/${id}/quote`, { amount: Number(form.amount), deliveryDays: Number(form.days), advancePercent: Number(form.advance || 0), paymentNotes: form.pay || null, notes: form.notes || null });
      setMsg("Oferta enviada. Puede corregirla mientras la solicitud siga abierta."); refresh();
    } catch (e) { setMsg(`No se pudo enviar: ${(e as Error).message}`); }
  };
  const st = INVITE[data.inviteStatus] ?? INVITE.invited;
  return (
    <div className="space-y-5">
      <div className="rounded-2xl p-5 text-white" style={blueprintBg(24)}>
        <div className="text-sm text-[#D6E4F2]">{data.rfq.project ?? "Proyecto"}</div>
        <div className="text-2xl font-extrabold mt-1">{data.rfq.title}</div>
        <div className="flex flex-wrap gap-2 mt-3"><Pill tone={st.tone}>{st.label}</Pill><Pill tone="blue">{data.rfq.deliverableFormat === "3d" ? "Entrega 3D" : "Entrega 2D"}</Pill>{data.rfq.quoteDeadline && <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white text-[#C2410C]">Ofertar antes del {fecha(data.rfq.quoteDeadline, { day: "numeric", month: "long" })}</span>}</div>
      </div>
      <Panel title="Lo que se necesita"><p className="text-[15px] leading-relaxed whitespace-pre-wrap m-0">{data.rfq.requirements}</p>
        {data.files.length > 0 && <div className="grid sm:grid-cols-2 gap-3 mt-4">{data.files.map((fl) => <a key={fl.id} href={`/api/office/rfq-files/${fl.id}/download`} className="flex gap-3 items-center rounded-xl border border-[#E3E8EE] p-3 hover:border-[#1D2530]"><FileGlyph name={fl.name} size="sm" /><span className="text-sm font-semibold text-[#1D2530] truncate">{fl.name}</span></a>)}</div>}
      </Panel>
      {open ? (
        <Panel title="Su oferta">
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="text-sm font-semibold text-[#1D2530]">Monto total (CLP)<Input type="number" min={1} value={form.amount} onChange={(e) => setF({ ...form, amount: e.target.value })} className="mt-1" /></label>
            <label className="text-sm font-semibold text-[#1D2530]">Plazo en días<Input type="number" min={1} value={form.days} onChange={(e) => setF({ ...form, days: e.target.value })} className="mt-1" /></label>
            <label className="text-sm font-semibold text-[#1D2530]">Anticipo %<Input type="number" min={0} max={100} value={form.advance} onChange={(e) => setF({ ...form, advance: e.target.value })} className="mt-1" /></label>
          </div>
          <label className="block text-sm font-semibold text-[#1D2530] mt-3">Forma de pago<Input placeholder="Ej. 50% al inicio y 50% contra entrega" value={form.pay} onChange={(e) => setF({ ...form, pay: e.target.value })} className="mt-1" /></label>
          <label className="block text-sm font-semibold text-[#1D2530] mt-3">Observaciones<Textarea rows={3} placeholder="Qué incluye su oferta y qué necesita del cliente" value={form.notes} onChange={(e) => setF({ ...form, notes: e.target.value })} className="mt-1" /></label>
          <p className="text-xs text-[#5B6573]">El plazo corre desde la reunión de inicio. Nadie más ve su oferta.</p>
          <div className="flex flex-wrap gap-2">
            <PrimaryButton disabled={!Number(form.amount) || !Number(form.days)} onClick={submit}>{data.quote ? "Actualizar oferta" : "Enviar oferta"}</PrimaryButton>
            <GhostButton onClick={async () => { const reason = window.prompt("¿Por qué no puede ofertar? (opcional)") ?? ""; try { await send("POST", `/api/office/rfqs/${id}/decline`, { reason }); refresh(); } catch (e) { setMsg(`No se pudo: ${(e as Error).message}`); } }}>No puedo ofertar</GhostButton>
          </div>
        </Panel>
      ) : data.quote && <Panel title="Su oferta"><p className="m-0 text-[15px]"><b>{clp(data.quote.amount)}</b> en {data.quote.deliveryDays} días.</p></Panel>}
      {msg && <p className="text-sm font-semibold text-[#1D2530] bg-white rounded-xl border p-3">{msg}</p>}
    </div>
  );
}

/* ---------- Línea de tiempo de una tarea ---------- */

function taskSteps(t: Task) {
  const steps: { label: string; date: string; done: boolean }[] = [{ label: "Asignado", date: fecha(t.createdAt), done: true }];
  if (t.kickoffRequired) {
    steps.push({ label: "Condiciones", date: t.acceptedAt ? fecha(t.acceptedAt) : "Por aceptar", done: Boolean(t.acceptedAt) });
    if (t.advancePercent > 0) steps.push({ label: "Anticipo", date: t.advancePaidAt ? fecha(t.advancePaidAt) : "Pendiente", done: Boolean(t.advancePaidAt) });
    steps.push({ label: "Arranque", date: t.kickoffDoneAt ? fecha(t.kickoffDoneAt) : "Por agendar", done: Boolean(t.kickoffDoneAt) });
  }
  const working = t.status === "review" || t.status === "done";
  steps.push({ label: t.returnedNote ? "Corrección" : "Diseño", date: working ? "Listo" : t.dueDate ? `Hasta ${fecha(t.dueDate)}` : "En curso", done: working });
  steps.push({ label: "Revisión", date: t.status === "done" ? "Listo" : t.status === "review" ? "Ahora" : "Después", done: t.status === "done" });
  steps.push({ label: "Aprobado", date: t.completedAt ? fecha(t.completedAt) : "Pendiente", done: t.status === "done" });
  if (t.fee) steps.push({ label: "Pago", date: t.feeStatus === "paid" ? "Pagado" : "Al aprobar", done: t.feeStatus === "paid" });
  const nowIdx = steps.findIndex((s) => !s.done);
  return steps.map((s, i) => ({ label: s.label, date: s.date, state: (s.done ? "done" : i === nowIdx ? "now" : "next") as "done" | "now" | "next" }));
}

/* ---------- Mi semana ---------- */

function MiSemana({ data, rfqs, openTask, openRfq, goChat }: { data: Me; rfqs: RfqItem[]; openTask: (id: number) => void; openRfq: (id: number) => void; goChat: () => void }) {
  const open = data.tasks.filter((t) => t.status !== "done");
  const next = [...open].sort((a, b) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9"))[0];
  const actions: { tone: "red" | "orange"; title: string; text: string; onClick: () => void }[] = [];
  open.filter((t) => t.returnedNote).forEach((t) => actions.push({ tone: "red", title: `Corrija: ${t.title}`, text: `“${t.returnedNote}”`, onClick: () => openTask(t.id) }));
  open.filter((t) => (diasHasta(t.dueDate) ?? 1) < 0).forEach((t) => actions.push({ tone: "red", title: `Entrega atrasada: ${t.title}`, text: `Vencía el ${fecha(t.dueDate)}. Avise si necesita más plazo.`, onClick: () => openTask(t.id) }));
  open.filter((t) => t.kickoffRequired && !t.acceptedAt).forEach((t) => actions.push({ tone: "orange", title: `Acepte las condiciones: ${t.title}`, text: "Ganó este proyecto. Confirme para arrancar.", onClick: () => openTask(t.id) }));
  rfqs.filter((r) => r.rfqStatus === "open" && r.inviteStatus === "invited").forEach((r) => actions.push({ tone: "orange", title: `Nueva cotización: ${r.title}`, text: r.quoteDeadline ? `Oferte antes del ${fecha(r.quoteDeadline, { day: "numeric", month: "long" })}` : "Revise y envíe su oferta", onClick: () => openRfq(r.id) }));
  const n = next ? diasHasta(next.dueDate) : null;
  const feesTotal = data.fees.pending + data.fees.paid;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-6 items-stretch">
        <section data-tour="entrega" className="flex-[999_1_560px] min-w-0 rounded-2xl text-white p-7 sm:p-8 flex flex-col gap-5" style={blueprintBg()}>
          <div className="text-[15px] text-[#D6E4F2]">{next ? "Su próxima entrega" : "Su semana"}</div>
          {next ? (
            <>
              <div className="flex items-end gap-7 flex-wrap">
                <div>
                  <div className="text-[64px] font-extrabold leading-none tabular-nums" style={{ color: n !== null && n < 0 ? "#FCA5A5" : C.orange }}>{n === null ? "—" : Math.abs(n)}</div>
                  <div className="text-[15px] text-[#D6E4F2] mt-1">{n === null ? "sin fecha" : n < 0 ? "días de atraso" : n === 1 ? "día restante" : "días restantes"}</div>
                </div>
                <div className="flex-1 min-w-[240px]">
                  <div className="text-2xl font-bold">{next.title}</div>
                  <div className="text-[15px] text-[#D6E4F2] mt-1">{[next.projectCode, next.project].filter(Boolean).join(" ")}{next.dueDate ? `, entrega el ${fecha(next.dueDate, { weekday: "long", day: "numeric", month: "long" })}` : ""}</div>
                </div>
              </div>
              <div className="flex gap-2.5 flex-wrap">
                <PrimaryButton onClick={() => openTask(next.id)} className="inline-flex items-center gap-2"><Upload className="w-[18px] h-[18px]" aria-hidden="true" />Subir entrega</PrimaryButton>
                <button type="button" onClick={() => openTask(next.id)} className="bg-white/10 text-white font-semibold text-[15px] px-5 py-3 rounded-[10px] hover:bg-white/20">Ver requerimientos</button>
              </div>
            </>
          ) : <div className="text-2xl font-bold">No tiene entregas pendientes. Revise las oportunidades nuevas en "Mis proyectos".</div>}
        </section>
        <Panel data-tour="acciones" tone={actions.length ? "alert" : undefined} className="flex-[1_1_320px] min-w-0" title={<>{actions.length > 0 && <PulseDot />}{actions.length ? "Acción requerida" : "Todo al día"}</>}>
          {actions.length === 0 && <p className="text-[15px] text-[#5B6573] m-0">No hay nada pendiente de su parte. Buen trabajo.</p>}
          <div className="flex flex-col gap-3">
            {actions.slice(0, 4).map((a, i) => (
              <button key={i} type="button" onClick={a.onClick} className={`text-left rounded-xl p-3.5 hover:ring-2 hover:ring-[#1D2530]/20 ${a.tone === "red" ? "bg-[#FEF2F2]" : "bg-[#FFF7ED]"}`}>
                <div className={`text-[15px] font-bold ${a.tone === "red" ? "text-[#991B1B]" : "text-[#9A3412]"}`}>{a.title}</div>
                <div className="text-sm text-[#263238] mt-1">{a.text}</div>
              </button>
            ))}
          </div>
        </Panel>
      </div>

      {next && (
        <Panel data-tour="linea" title={`Línea de tiempo${next.projectCode ? ` del ${next.projectCode}` : ""}`} aside={<span className="text-[13px] text-[#5B6573]">{next.title}</span>}>
          <BigTimeline steps={taskSteps(next)} />
        </Panel>
      )}

      <div className="flex flex-wrap gap-6 items-start">
        <Panel className="flex-[999_1_560px] min-w-0" title="Sus tareas abiertas" aside={<span className="text-[13px] text-[#5B6573]">El sistema nombra y versiona cada archivo por usted</span>}>
          {open.length === 0 && <p className="text-[15px] text-[#5B6573] m-0">No tiene tareas abiertas.</p>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {open.map((t) => {
              const d = plazoTexto(t.dueDate);
              return (
                <button key={t.id} type="button" onClick={() => openTask(t.id)} className="text-left border border-[#E3E8EE] rounded-xl overflow-hidden hover:border-[#1D2530] bg-white">
                  <div className="h-24 bg-[#F4F7FA] flex items-center justify-center relative">
                    <FileGlyph name={t.deliverableFormat === "3d" ? "modelo.ifc" : "plano.pdf"} size="lg" />
                    <span className="absolute top-2 right-2">{t.returnedNote ? <Pill tone="red">Devuelto</Pill> : t.status === "review" ? <Pill tone="blue">En revisión</Pill> : t.kickoffRequired && !t.kickoffDoneAt ? <Pill tone="orange">Por arrancar</Pill> : <Pill tone="gray">{STATUS[t.status]}</Pill>}</span>
                  </div>
                  <div className="px-3 py-2.5">
                    <div className="text-sm font-semibold text-[#1D2530]">{t.title}</div>
                    <div className="text-xs text-[#5B6573]">{t.projectCode ?? t.project ?? "Sin proyecto"} · {t.files} archivo{t.files === 1 ? "" : "s"}</div>
                    <div className="text-xs font-bold mt-1" style={{ color: d.color }}>{d.text}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>
        <div className="flex-[1_1_320px] min-w-0 flex flex-col gap-6">
          <Panel data-tour="honorarios" title="Honorarios">
            {feesTotal === 0 ? <p className="text-sm text-[#5B6573] m-0">Aparecerán aquí cuando se acuerde un honorario.</p> : (
              <>
                <div className="flex justify-between text-sm"><span className="text-[#5B6573]">Total acordado</span><b className="text-[#1D2530]">{clp(feesTotal)}</b></div>
                <div className="h-2.5 rounded bg-[#E3E8EE] my-3 overflow-hidden"><div className="h-full bg-[#1E7DBE]" style={{ width: `${(data.fees.paid / feesTotal) * 100}%` }} /></div>
                <div className="flex justify-between text-[13px] text-[#5B6573]"><span>Pagado {clp(data.fees.paid)}</span><span>Por pagar {clp(data.fees.pending)}</span></div>
              </>
            )}
          </Panel>
          <Panel title="Su equipo">
            <p className="text-sm text-[#5B6573] mt-0">Converse con las personas que trabajan en sus mismos proyectos.</p>
            <GhostButton onClick={goChat} className="inline-flex items-center gap-2"><MessageSquare className="w-4 h-4" aria-hidden="true" />Abrir conversaciones</GhostButton>
          </Panel>
        </div>
      </div>
    </div>
  );
}

/* ---------- Mis proyectos ---------- */

function MiniPlan({ seed }: { seed: number }) {
  const w = 60 + (seed * 17) % 40, y = 35 + (seed * 11) % 30, x = 40 + (seed * 13) % 30, x2 = Math.min(100, x + 40 + (seed % 3) * 8);
  return (
    <svg width="150" height="110" viewBox="0 0 150 110" fill="none" stroke="#fff" strokeLinecap="round" aria-hidden="true">
      <rect x="10" y="10" width={w} height="90" strokeWidth="3" />
      <path d={`M10 ${y}H${x}M${x} 10V100`} strokeWidth="2" />
      <rect x={x2} y="40" width="40" height="60" strokeWidth="3" />
      <path d={`M10 106H${x2 + 40}`} strokeWidth="1" />
      <circle cx={x + 14} cy={y + 20} r="6" stroke={C.orange} strokeWidth="2.5" />
    </svg>
  );
}

function MisProyectos({ data, rfqs, openTask, openRfq }: { data: Me; rfqs: RfqItem[]; openTask: (id: number) => void; openRfq: (id: number) => void }) {
  const c = data.collaborator;
  const open = data.tasks.filter((t) => t.status !== "done");
  const done = data.tasks.filter((t) => t.status === "done");
  const offers = rfqs.filter((r) => r.rfqStatus === "open" && r.inviteStatus !== "declined");
  const past = rfqs.filter((r) => r.rfqStatus !== "open" || r.inviteStatus === "declined");
  const team = useQuery({ queryKey: ["office-team"], queryFn: () => getJson<TeamTask[]>("/api/office/team") });
  return (
    <div className="space-y-11">
      <section className="-mx-4 sm:-mx-8 -mt-7 px-4 sm:px-8 py-10 text-white" style={blueprintBg()}>
        <div className="flex flex-wrap gap-10 items-end justify-between">
          <div className="max-w-[560px]">
            <h1 className="text-white m-0 text-[32px] sm:text-[40px] leading-tight font-extrabold tracking-tight">{c.name}</h1>
            <p className="mt-2 text-[17px] text-[#D6E4F2]">{c.specialty}. Parte de la red de ArquitectoChile.com desde {fecha(c.memberSince, { month: "long", year: "numeric" })}.</p>
          </div>
          <div className="flex gap-11 flex-wrap">
            <div><div className="text-5xl font-extrabold leading-none tabular-nums">{done.length}</div><div className="text-sm text-[#D6E4F2] mt-1.5">trabajos aprobados</div></div>
            <div><div className="text-5xl font-extrabold leading-none tabular-nums">{open.length}</div><div className="text-sm text-[#D6E4F2] mt-1.5">en curso</div></div>
            <div><div className="text-5xl font-extrabold leading-none tabular-nums" style={{ color: C.orange }}>{offers.filter((o) => o.inviteStatus === "invited").length}</div><div className="text-sm text-[#D6E4F2] mt-1.5">oportunidades nuevas</div></div>
          </div>
        </div>
      </section>

      <section data-tour="oportunidades">
        <div className="flex items-center gap-3 mb-4">{offers.some((o) => o.inviteStatus === "invited") && <PulseDot />}<h2 className="m-0 text-2xl font-extrabold text-[#1D2530] tracking-tight">Oportunidades para cotizar</h2></div>
        {offers.length === 0 && <p className="text-[15px] text-[#5B6573]">Cuando haya un proyecto de su especialidad le llegará un correo y aparecerá aquí.</p>}
        <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,380px),1fr))" }}>
          {offers.map((o) => {
            const d = diasHasta(o.quoteDeadline);
            const urgent = d !== null && d <= 2;
            const st = INVITE[o.inviteStatus] ?? INVITE.invited;
            return (
              <article key={o.id} className={`bg-white rounded-2xl border-[1.5px] p-6 flex flex-col gap-4 ${o.inviteStatus === "invited" ? "border-[#F97015]" : "border-[#E3E8EE]"}`}>
                <div className="flex gap-4 items-start">
                  <div className="w-14 h-14 rounded-xl bg-[#E8F2FA] flex items-center justify-center flex-none"><Droplet className="w-7 h-7 text-[#1E7DBE]" aria-hidden="true" /></div>
                  <div className="flex-1 min-w-0"><div className="text-[19px] font-bold text-[#1D2530]">{o.title}</div><div className="text-sm text-[#5B6573] mt-0.5">{o.project ?? "Proyecto de la oficina"}</div></div>
                  <Pill tone={st.tone}>{st.label}</Pill>
                </div>
                {o.myQuote && <div className="bg-[#F4F7FA] rounded-xl px-3.5 py-2.5 text-sm">Su oferta: <b>{clp(o.myQuote.amount)}</b> en {o.myQuote.deliveryDays} días</div>}
                {o.quoteDeadline && (
                  <div>
                    <div className="flex justify-between text-sm"><span className="text-[#5B6573]">Plazo para ofertar</span><b style={{ color: urgent ? C.red : C.orangeText }}>{d !== null && d < 0 ? "Vencido" : d === 0 ? "Vence hoy" : `Quedan ${d} día${d === 1 ? "" : "s"}`}</b></div>
                    <div className="h-2 rounded bg-[#E3E8EE] mt-2 overflow-hidden"><div className="h-full" style={{ width: `${Math.max(8, Math.min(100, 100 - ((d ?? 0) / 10) * 100))}%`, background: urgent ? C.red : C.orangeText }} /></div>
                  </div>
                )}
                <div className="flex gap-2.5 flex-wrap">
                  <PrimaryButton onClick={() => openRfq(o.id)} className="flex-1">{o.myQuote ? "Revisar mi oferta" : "Preparar cotización"}</PrimaryButton>
                  <GhostButton onClick={() => openRfq(o.id)}>Ver antecedentes</GhostButton>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="m-0 mb-4 text-2xl font-extrabold text-[#1D2530] tracking-tight">En curso</h2>
        <div className="bg-white rounded-2xl border border-[#E3E8EE]">
          {open.length === 0 && <p className="p-6 text-[15px] text-[#5B6573] m-0">Sin trabajos en curso.</p>}
          {open.map((t, i) => {
            const steps = taskSteps(t);
            const pct = Math.round((steps.filter((s) => s.state === "done").length / steps.length) * 100);
            const d = plazoTexto(t.dueDate);
            return (
              <button key={t.id} type="button" onClick={() => openTask(t.id)} className={`w-full text-left flex items-center gap-5 px-6 py-4 flex-wrap hover:bg-[#F4F7FA] ${i ? "border-t border-[#EEF2F6]" : ""}`}>
                {t.projectCode && <span className="text-[13px] font-bold text-[#155E9A] bg-[#E8F2FA] px-2.5 py-1 rounded-md">{t.projectCode}</span>}
                <span className="text-base font-semibold text-[#1D2530] min-w-[200px]">{t.title}</span>
                <span className="flex-1 min-w-[220px] flex items-center gap-3">
                  <span className="flex-1 h-2 rounded bg-[#E3E8EE] overflow-hidden"><span className="block h-full bg-[#1D2530]" style={{ width: `${pct}%` }} /></span>
                  <span className="text-[13px] text-[#5B6573] min-w-[90px]">{steps.find((s) => s.state === "now")?.label ?? "Listo"}</span>
                </span>
                <b className="text-sm min-w-[130px] text-right" style={{ color: d.color }}>{d.text}</b>
              </button>
            );
          })}
        </div>
      </section>

      {(team.data?.length ?? 0) > 0 && (
        <section>
          <h2 className="m-0 mb-1.5 text-2xl font-extrabold text-[#1D2530] tracking-tight flex items-center gap-2"><Users className="w-6 h-6" aria-hidden="true" />{c.isCoordinator ? "Coordinación BIM" : "Quiénes trabajan con usted"}</h2>
          <p className="text-[15px] text-[#5B6573] mt-0 mb-4">{c.isCoordinator ? "Todas las tareas de los proyectos BIM." : "Las demás especialidades de sus proyectos: así sabe de quién depende su trabajo."}</p>
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,300px),1fr))" }}>
            {Array.from(new Set(team.data!.map((r) => r.project))).map((p) => (
              <Panel key={p} title={p}>
                <ul className="m-0 p-0 list-none space-y-2.5">
                  {team.data!.filter((r) => r.project === p).map((r) => (
                    <li key={r.id} className="flex items-center gap-3 text-sm">
                      <span className="w-8 h-8 rounded-full bg-[#1E7DBE] text-white text-xs font-bold flex items-center justify-center flex-none">{iniciales(r.collaborator)}</span>
                      <span className="flex-1 min-w-0"><b className="text-[#1D2530]">{r.specialty}</b><span className="block text-xs text-[#5B6573] truncate">{r.title}</span></span>
                      <Pill tone={r.status === "done" ? "green" : r.status === "review" ? "blue" : "gray"}>{STATUS[r.status]}</Pill>
                    </li>
                  ))}
                </ul>
              </Panel>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-baseline justify-between mb-4 flex-wrap gap-2">
          <h2 className="m-0 text-2xl font-extrabold text-[#1D2530] tracking-tight">Trabajos realizados</h2>
          {done.length > 0 && <span className="text-sm text-[#5B6573]">{done.length} aprobado{done.length === 1 ? "" : "s"}</span>}
        </div>
        {done.length === 0 && <p className="text-[15px] text-[#5B6573]">Aquí se irá armando su portafolio con cada trabajo aprobado.</p>}
        <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,270px),1fr))" }}>
          {done.map((t) => (
            <button key={t.id} type="button" onClick={() => openTask(t.id)} className="text-left bg-white rounded-2xl border border-[#E3E8EE] overflow-hidden hover:border-[#1D2530]">
              <div className="h-[150px] flex items-center justify-center" style={blueprintBg(16)}><MiniPlan seed={t.id} /></div>
              <div className="px-4.5 py-4 px-4">
                <div className="flex justify-between items-center"><span className="text-[13px] font-bold text-[#155E9A]">{t.projectCode ?? "Trabajo"}</span><Pill tone="green">Aprobado</Pill></div>
                <div className="text-base font-bold text-[#1D2530] mt-2">{t.title}</div>
                <div className="text-sm text-[#5B6573] mt-0.5">{t.project ?? ""}{t.completedAt ? `, ${fecha(t.completedAt, { month: "long", year: "numeric" })}` : ""}</div>
              </div>
            </button>
          ))}
        </div>
        {past.length > 0 && <p className="text-sm text-[#5B6573] mt-5">Cotizaciones cerradas: {past.map((p) => `${p.title} (${(INVITE[p.inviteStatus] ?? INVITE.invited).label.toLowerCase()})`).join(", ")}.</p>}
      </section>
    </div>
  );
}

/* ---------- Mi perfil ---------- */

function CredentialRow({ kind, label, hint, accept, current, onDone, setMsg }: { kind: "cv" | "title" | "photo"; label: string; hint: string; accept: string; current: string | null | boolean; onDone: () => void; setMsg: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setMsg("El archivo supera los 10 MB."); return; }
    setBusy(true);
    try {
      const { uploadUrl, internalPath } = await send("POST", "/api/office/upload-url");
      const put = await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      if (!put.ok) throw new Error("no se pudo subir el archivo");
      await send("POST", "/api/office/credentials", { kind, name: file.name, path: internalPath });
      setMsg(`${label}: guardado.`); onDone();
    } catch (e) { setMsg(`No se pudo guardar: ${(e as Error).message}`); } finally { setBusy(false); }
  };
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[#E3E8EE] p-3">
      <FileGlyph name={typeof current === "string" ? current : kind === "photo" ? "foto.jpg" : "doc.pdf"} size="sm" />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-[#1D2530] flex items-center gap-2">{label} {current ? <Pill tone="green">Subido</Pill> : <Pill tone="orange">Pendiente</Pill>}</div>
        <div className="text-xs text-[#5B6573] truncate">{typeof current === "string" ? current : hint}</div>
      </div>
      {current && <a className="text-sm font-semibold text-[#C2410C]" href={`/api/office/credentials/${kind}/download`}>Ver</a>}
      <label className="cursor-pointer text-sm font-semibold rounded-lg border-[1.5px] border-[#D5DCE4] px-3 py-1.5 hover:border-[#1D2530]">
        {busy ? "Subiendo..." : current ? "Reemplazar" : "Subir"}
        <input type="file" accept={accept} className="sr-only" disabled={busy} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
    </div>
  );
}

function MiPerfil({ me, onSaved }: { me: Collab; onSaved: () => void }) {
  const [f, setF] = useState({ phone: me.phone ?? "", description: me.description ?? "", linkedinUrl: me.linkedinUrl ?? "" });
  const [msg, setMsg] = useState<string | null>(null);
  const save = async () => {
    try { await send("PATCH", "/api/office/profile", { phone: f.phone || null, description: f.description || null, linkedinUrl: f.linkedinUrl || null }); setMsg("Perfil guardado."); onSaved(); }
    catch (e) { setMsg(`No se pudo guardar: ${(e as Error).message}`); }
  };
  const consent = async (v: boolean) => {
    try { await send("PATCH", "/api/office/profile", { publishConsent: v }); setMsg(v ? "Gracias. Su perfil podrá mostrarse en la red." : "Listo. Su perfil dejó de ser público."); onSaved(); }
    catch (e) { setMsg(`No se pudo guardar: ${(e as Error).message}`); }
  };
  return (
    <div className="grid lg:grid-cols-2 gap-6 items-start">
      <Panel title="Datos de contacto">
        <div className="space-y-3">
          <label className="block text-sm font-semibold text-[#1D2530]">Teléfono<Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="mt-1" /></label>
          <label className="block text-sm font-semibold text-[#1D2530]">LinkedIn<Input placeholder="https://www.linkedin.com/in/..." value={f.linkedinUrl} onChange={(e) => setF({ ...f, linkedinUrl: e.target.value })} className="mt-1" /></label>
          <label className="block text-sm font-semibold text-[#1D2530]">Experiencia y software<Textarea rows={4} placeholder="Especialidad, años de experiencia y programas (AutoCAD, Revit, ArchiCAD...)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="mt-1" /></label>
          <PrimaryButton onClick={save}>Guardar perfil</PrimaryButton>
        </div>
      </Panel>
      <div className="space-y-6">
        <Panel title="Credenciales">
          <p className="text-sm text-[#5B6573] mt-0">Solo las ve la administración, para validar al equipo. No pedimos cédula de identidad.</p>
          <div className="space-y-2.5">
            <CredentialRow kind="cv" label="Currículum" hint="PDF o Word, hasta 10 MB" accept=".pdf,.doc,.docx" current={me.cvName} onDone={onSaved} setMsg={setMsg} />
            <CredentialRow kind="title" label="Certificado de título" hint="PDF o foto, hasta 10 MB" accept=".pdf,.jpg,.jpeg,.png" current={me.titleCertName ? `${me.titleCertName}${me.titleVerified ? ", verificado" : ", en revisión"}` : null} onDone={onSaved} setMsg={setMsg} />
            <CredentialRow kind="photo" label="Foto de perfil" hint="Puede usar la de su LinkedIn" accept=".jpg,.jpeg,.png,.webp" current={me.hasPhoto} onDone={onSaved} setMsg={setMsg} />
          </div>
        </Panel>
        <Panel title="Perfil público">
          <label className="flex items-start gap-3 cursor-pointer text-sm leading-relaxed">
            <input type="checkbox" className="mt-1 w-4 h-4 accent-[#F97015]" checked={me.publishConsent} onChange={(e) => consent(e.target.checked)} />
            <span>Autorizo que ArquitectoChile.com muestre mi nombre, especialidad, foto y LinkedIn en la red de colaboradores y en su sitio web. Mi CV, título y datos de contacto nunca se publican. Puedo retirar esta autorización cuando quiera.</span>
          </label>
        </Panel>
      </div>
      {msg && <p className="lg:col-span-2 text-sm font-semibold text-[#1D2530] bg-white rounded-xl border p-3 m-0">{msg}</p>}
    </div>
  );
}

/* ---------- Bienvenida: guía sobre la pantalla + compromisos ---------- */

const TOUR: TourStep[] = [
  { target: "entrega", title: "Su próxima entrega, siempre a la vista", body: "El número grande son los días que le quedan. Con \"Subir entrega\" envía sus planos y el sistema les pone código y versión solo." },
  { target: "acciones", title: "Lo urgente, en rojo", body: "Correcciones, cotizaciones nuevas o condiciones por aceptar aparecen aquí con un punto rojo. Atiéndalas primero." },
  { target: "linea", title: "La línea de tiempo", body: "Cada etapa con su fecha: asignación, arranque, diseño, revisión, aprobación y pago. El círculo naranjo marca dónde está hoy." },
  { target: "honorarios", title: "Honorarios claros", body: "Lo acordado, lo pagado y lo que falta. Suba su boleta dentro de cada tarea y le avisamos al pagar." },
  { target: "nav", title: "Sus proyectos y oportunidades", body: "En \"Mis proyectos\" verá las nuevas solicitudes de cotización, lo que tiene en curso y su portafolio de trabajos aprobados." },
];
const COMMITMENTS = [
  "Los datos de los clientes y de sus proyectos son confidenciales: los uso solo para este trabajo y no los comparto.",
  "Entrego mi trabajo por esta plataforma, en el plazo acordado, y aviso con anticipación si necesito más tiempo.",
  "Reviso lo que entrego antes de subirlo y corrijo las observaciones que me hagan.",
  "El honorario, el plazo y la forma de pago se acuerdan por escrito en cada proyecto, antes de empezar.",
  "Los planos y documentos que elaboro para un proyecto se entregan al cliente a través de ArquitectoChile.com.",
];

function Compromisos({ me, onDone }: { me: Collab; onDone: () => void }) {
  const [f, setF] = useState({ phone: me.phone ?? "", linkedinUrl: me.linkedinUrl ?? "", canDo3d: me.canDo3d });
  const [ok, setOk] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const finish = async () => {
    try { await send("POST", "/api/office/onboarding/complete", { accepted: true, phone: f.phone || null, linkedinUrl: f.linkedinUrl || null, description: me.description, canDo3d: f.canDo3d }); onDone(); }
    catch (e) { setMsg(`No se pudo guardar: ${(e as Error).message}`); }
  };
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#1D2530]/60 backdrop-blur-[3px]" role="dialog" aria-modal="true" aria-label="Compromisos de trabajo">
      <div className="bg-white rounded-2xl w-full max-w-[560px] max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-6 text-white rounded-t-2xl" style={blueprintBg(24)}>
          <div className="text-sm text-[#D6E4F2]">Último paso</div>
          <h2 className="text-white m-0 mt-1 text-2xl font-extrabold">Bienvenido a la red, {me.name.split(" ")[0]}</h2>
        </div>
        <div className="p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-sm font-semibold text-[#1D2530]">Teléfono<Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="mt-1" /></label>
            <label className="text-sm font-semibold text-[#1D2530]">LinkedIn (opcional)<Input value={f.linkedinUrl} onChange={(e) => setF({ ...f, linkedinUrl: e.target.value })} className="mt-1" /></label>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="w-4 h-4 accent-[#F97015]" checked={f.canDo3d} onChange={(e) => setF({ ...f, canDo3d: e.target.checked })} />También entrego en 3D o modelo BIM</label>
          <div>
            <h3 className="m-0 mb-2 text-base font-bold text-[#1D2530]">Compromisos de trabajo</h3>
            <ol className="m-0 pl-5 space-y-1.5 text-sm leading-relaxed">{COMMITMENTS.map((c) => <li key={c}>{c}</li>)}</ol>
          </div>
          <label className="flex items-start gap-2 text-sm font-semibold text-[#1D2530]"><input type="checkbox" className="mt-0.5 w-4 h-4 accent-[#F97015]" checked={ok} onChange={(e) => setOk(e.target.checked)} />Leí y acepto estos compromisos.</label>
          <PrimaryButton disabled={!ok} onClick={finish} className="w-full">Entrar a la oficina</PrimaryButton>
          {msg && <p className="text-sm text-[#991B1B] m-0">{msg}</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------- Página ---------- */

type View = "semana" | "proyectos" | "chat" | "perfil";

export default function Oficina() {
  useSEO({ title: "Oficina digital | ArquitectoChile.com", description: "Oficina digital de los colaboradores de ArquitectoChile.com.", path: "/oficina", noindex: true });
  const qc = useQueryClient();
  const [view, setView] = useState<View>("semana");
  const [task, setTask] = useState<number | null>(null);
  const [rfq, setRfq] = useState<number | null>(null);
  const [tourDone, setTourDone] = useState(false);
  const { data, isLoading, isError } = useQuery({ queryKey: ["office-me"], queryFn: () => getJson<Me>("/api/office/me"), retry: false });
  const rfqs = useQuery({ queryKey: ["office-rfqs"], queryFn: () => getJson<RfqItem[]>("/api/office/rfqs"), enabled: Boolean(data) });
  const reload = useCallback(() => { qc.invalidateQueries({ queryKey: ["office-me"] }); qc.invalidateQueries({ queryKey: ["office-rfqs"] }); }, [qc]);
  const nav = useMemo(() => [{ key: "semana", label: "Mi semana" }, { key: "proyectos", label: "Mis proyectos" }, { key: "chat", label: "Conversaciones" }, { key: "perfil", label: "Mi perfil" }], []);

  if (isLoading) return <div className="min-h-screen flex items-center justify-center text-[#5B6573]">Cargando...</div>;
  if (isError || !data) return <Login />;
  const logout = async () => { await send("POST", "/api/office/auth/logout"); qc.clear(); window.location.href = "/oficina"; };
  const onboarding = !data.collaborator.onboarded;
  const list = rfqs.data ?? [];

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#263238]">
      <BrandHeader navTour="nav" nav={nav} active={view} onNav={(k) => setView(k as View)} badge="Oficina digital" initials={iniciales(data.collaborator.name)} avatarColor={C.blue} onLogout={logout} />
      <main className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-7 pb-14">
        {view === "semana" && <MiSemana data={data} rfqs={list} openTask={setTask} openRfq={setRfq} goChat={() => setView("chat")} />}
        {view === "proyectos" && <MisProyectos data={data} rfqs={list} openTask={setTask} openRfq={setRfq} />}
        {view === "chat" && <Panel title="Conversaciones por proyecto"><ProjectChat base="/api/office/chats" /></Panel>}
        {view === "perfil" && <MiPerfil me={data.collaborator} onSaved={reload} />}
      </main>
      <Drawer open={task !== null} onClose={() => setTask(null)} title="Detalle de la tarea">{task !== null && <TaskPanel key={task} id={task} onChange={reload} />}</Drawer>
      <Drawer open={rfq !== null} onClose={() => setRfq(null)} title="Solicitud de cotización">{rfq !== null && <RfqForm key={rfq} id={rfq} onDone={reload} />}</Drawer>
      {onboarding && view === "semana" && !tourDone && <GuidedTour steps={TOUR} onFinish={() => setTourDone(true)} finishLabel="Continuar" />}
      {onboarding && tourDone && <Compromisos me={data.collaborator} onDone={reload} />}
    </div>
  );
}
