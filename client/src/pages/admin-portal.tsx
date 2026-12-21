import { BrandHeader } from "@/components/BrandUI";
import AdminCabina from "@/pages/admin-cabina";
import { logoutAdmin } from "@/components/AdminGate";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useSEO } from "@/hooks/useSEO";
import { apiRequest } from "@/lib/queryClient";
import OfficeTab from "@/pages/admin-oficina";
import ArchiveTab from "@/pages/admin-archivo";
import { DISCIPLINES, DOC_KINDS, stdFileName, extensionOf, projectFolderName } from "@shared/classification";

type Client = { id: number; name: string; email: string; phone: string | null; status: string; lastLogin: string | null };
type Project = { id: number; name: string; code: string | null; address: string | null; comuna: string | null; serviceLine: string | null; status: string; progress: number | null; permitStatus: string | null; permitFileNumber: string | null; welcomeVideoUrl: string | null; totalValue: string | null; ballOwner: string | null; nextStep: string | null; nextStepDate: string | null; budgetApprovedAt: string | null; leadArchitect: string | null };
type Doc = { id: number; name: string; stdName: string | null; type: string; version: number; visibleToClient: boolean };
type Pay = { id: number; description: string; amount: string; dueDate: string; status: string; receiptNumber: string | null };
type Hito = { id: number; title: string; date: string; status: string };
type PermitEvent = { id: number; kind: string; date: string; comuna: string | null; note: string | null };
type Full = { project: Project; documents: Doc[]; payments: Pay[]; timeline: Hito[]; permitEvents?: PermitEvent[] };
const PERMIT_LABEL: Record<string, string> = { ingresado: "Ingreso a la DOM", observado: "Observaciones de la DOM", reingresado: "Reingreso con respuestas", aprobado: "Permiso aprobado", recepcion: "Recepción final" };
const SERVICE_LINE_OPTIONS: [string, string][] = [["permiso", "Permiso de Edificación"], ["recepcion", "Recepción Final"], ["regularizacion", "Regularización"], ["revisor", "Revisor Independiente"], ["subdivision", "Subdivisión y fusión"], ["asesoria", "Asesorías"], ["diseno", "Diseño"], ["inspeccion", "Inspección técnica"], ["informes", "Informes técnicos e ITO"], ["obra", "Construcción y obras"], ["infraestructura", "Infraestructura y licitaciones"], ["publicidad", "Letreros y patentes"], ["otro", "Otros"]];
const hoyISO = () => new Date().toLocaleDateString("en-CA");

const get = async <T,>(url: string): Promise<T> => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};
const send = async (method: string, url: string, body?: unknown) => (await apiRequest(method, url, body)).json();

// Sube un archivo a la carpeta privada de clientes y devuelve su ruta interna
async function uploadPrivate(file: File): Promise<{ path: string; size: number }> {
  const { uploadUrl, internalPath } = await send("POST", "/api/portal/admin/upload-url");
  const put = await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
  if (!put.ok) throw new Error("No se pudo subir el archivo");
  return { path: internalPath, size: file.size };
}

// El tipo decide en qué recuadro lo ve el cliente: verde (hitos), azul (expediente), naranjo (municipalidad), proyecto, propietario
const DOC_TYPES: [string, string][] = [
  ["plans", "Planos"], ["specifications", "Especificaciones"], ["renders", "Render de presentación"],
  ["permit_approved", "★ Permiso de edificación aprobado (verde)"], ["final_reception", "★ Recepción final (verde)"],
  ["observations", "Acta de observaciones DOM (naranjo)"], ["resolutions", "Resolución o certificado municipal (naranjo)"],
  ["budget", "Presupuesto aprobado"], ["contracts", "Contrato"], ["owner", "Del propietario"], ["photos", "Fotos"], ["other", "Otros"],
];
const dateOnly = (v: string | null | undefined) => (v ? v.slice(0, 10) : "");

// Une varios PDF en uno (expediente ingresado a la DOM), en el navegador
async function mergePdfs(files: File[]): Promise<File> {
  const { PDFDocument } = await import("pdf-lib");
  const out = await PDFDocument.create();
  for (const f of files) {
    const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((pg) => out.addPage(pg));
  }
  const bytes = await out.save();
  return new File([bytes], "expediente.pdf", { type: "application/pdf" });
}
const PERMIT: [string, string][] = [["", "Sin expediente"], ["ingresado", "Ingresado"], ["observado", "Observado"], ["reingresado", "Reingresado"], ["aprobado", "Aprobado"], ["recepcion", "Recepción final"]];
const sel = "border rounded-md p-2 text-sm bg-white";

function ProjectPanel({ clientId, projectId }: { clientId: number; projectId: number }) {
  const qc = useQueryClient();
  const key = ["admin-project", projectId];
  const { data } = useQuery({ queryKey: key, queryFn: () => get<Full>(`/api/portal/admin/projects/${projectId}`) });
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); setMsg(ok); refresh(); } catch (e) { setMsg(`Error: ${(e as Error).message}`); }
  };

  const [st, setSt] = useState<Partial<Project> | null>(null);
  const [doc, setDoc] = useState({ name: "", type: "plans", version: 1, visible: true, discipline: "", docKind: "" });
  const [docFile, setDocFile] = useState<File | null>(null);
  const [pay, setPay] = useState({ description: "", amount: "", dueDate: "", triggerStage: "" });
  const [permitForm, setPermitForm] = useState({ kind: "ingresado", date: hoyISO(), note: "" });
  const [hito, setHito] = useState({ title: "", date: "", status: "upcoming" });
  const [mail, setMail] = useState({ subject: "", body: "", kind: "official" });
  const [mailFile, setMailFile] = useState<File | null>(null);
  const [recFile, setRecFile] = useState<{ id: number; file: File | null; type: string; number: string } | null>(null);
  const [expFiles, setExpFiles] = useState<File[]>([]);
  const [expName, setExpName] = useState("");

  if (!data) return <p className="text-sm text-gray-500">Cargando proyecto...</p>;
  const p = { ...data.project, ...st };

  return (
    <div className="space-y-4">
      {msg && <p className="text-sm bg-blue-50 border border-blue-200 rounded p-2">{msg}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{p.code ? `${p.code} · ` : ""}{p.name}</CardTitle>
          {p.code ? <p className="text-xs text-gray-500">Carpeta: {projectFolderName(p.code, p.address, p.name)}</p> : <p className="text-xs text-orange-700">Este proyecto aún no tiene código: usa "Asignar códigos" en la pestaña Archivo.</p>}
        </CardHeader>
        <CardContent className="pb-0">
          <div className="grid sm:grid-cols-2 gap-2">
            <Input placeholder="Calle y número (ej. Av. Los Toros 1234)" value={p.address ?? ""} onChange={(e) => setSt({ ...st, address: e.target.value })} />
            <Input placeholder="Comuna (su DOM revisa el expediente)" value={p.comuna ?? ""} onChange={(e) => setSt({ ...st, comuna: e.target.value })} />
            <select className={sel} value={p.serviceLine ?? ""} onChange={(e) => setSt({ ...st, serviceLine: e.target.value || null })}>
              <option value="">Línea de negocio (para la cabina)</option>
              {SERVICE_LINE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Estado y expediente</CardTitle></CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-2">
          <select className={sel} value={p.status} onChange={(e) => setSt({ ...st, status: e.target.value })}>
            {["planning", "design", "permits", "construction", "completed"].map((s) => <option key={s}>{s}</option>)}
          </select>
          <Input type="number" min={0} max={100} placeholder="Avance %" value={p.progress ?? 0} onChange={(e) => setSt({ ...st, progress: Number(e.target.value) })} />
          <select className={sel} value={p.permitStatus ?? ""} onChange={(e) => setSt({ ...st, permitStatus: e.target.value || null })}>
            {PERMIT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <Input placeholder="N° de expediente" value={p.permitFileNumber ?? ""} onChange={(e) => setSt({ ...st, permitFileNumber: e.target.value })} />
          <Input className="sm:col-span-2" placeholder="Video de bienvenida de este proyecto (YouTube, opcional)" value={p.welcomeVideoUrl ?? ""} onChange={(e) => setSt({ ...st, welcomeVideoUrl: e.target.value })} />
          <p className="sm:col-span-2 text-xs font-semibold text-gray-700 mt-2 mb-0">Lo primero que ve el cliente: el próximo paso</p>
          <select className={sel} value={p.ballOwner ?? ""} onChange={(e) => setSt({ ...st, ballOwner: e.target.value || null })}>
            <option value="">¿Quién tiene la pelota?</option>
            <option value="oficina">Lo estamos haciendo (oficina)</option>
            <option value="cliente">Le toca al cliente</option>
            <option value="dom">Esperando a la DOM</option>
          </select>
          <Input type="date" title="Fecha estimada del próximo paso" value={dateOnly(p.nextStepDate)} onChange={(e) => setSt({ ...st, nextStepDate: e.target.value || null })} />
          <Input className="sm:col-span-2" placeholder="Próximo paso (ej. Respondemos las observaciones de la DOM)" value={p.nextStep ?? ""} onChange={(e) => setSt({ ...st, nextStep: e.target.value })} />
          <p className="sm:col-span-2 text-xs font-semibold text-gray-700 mt-2 mb-0">Presupuesto y equipo</p>
          <Input placeholder="Total del presupuesto (solo números)" value={p.totalValue ?? ""} onChange={(e) => setSt({ ...st, totalValue: e.target.value.replace(/[^\d]/g, "") })} />
          <Input type="date" title="Fecha en que el cliente aprobó el presupuesto" value={dateOnly(p.budgetApprovedAt)} onChange={(e) => setSt({ ...st, budgetApprovedAt: e.target.value || null })} />
          <Input className="sm:col-span-2" placeholder="Arquitecto a cargo (por defecto: Arq. Patricio Becar Elissegaray)" value={p.leadArchitect ?? ""} onChange={(e) => setSt({ ...st, leadArchitect: e.target.value })} />
          <Button className="sm:col-span-2" disabled={!st} onClick={() => run(() => send("PATCH", `/api/portal/admin/projects/${projectId}`, {
            status: p.status, progress: p.progress ?? 0,
            ...(p.address ? { address: p.address } : {}),
            ...(p.comuna ? { comuna: p.comuna } : {}),
            ...(p.serviceLine ? { serviceLine: p.serviceLine } : {}),
            ...(p.permitStatus ? { permitStatus: p.permitStatus } : {}),
            ...(p.permitFileNumber ? { permitFileNumber: p.permitFileNumber } : {}),
            ...(p.welcomeVideoUrl ? { welcomeVideoUrl: p.welcomeVideoUrl } : {}),
            ballOwner: p.ballOwner || null, nextStep: p.nextStep || null,
            nextStepDate: p.nextStepDate ? `${dateOnly(p.nextStepDate)}T12:00:00` : null,
            budgetApprovedAt: p.budgetApprovedAt ? `${dateOnly(p.budgetApprovedAt)}T12:00:00` : null,
            leadArchitect: p.leadArchitect || null,
            ...(p.totalValue ? { totalValue: p.totalValue } : {}),
          }).then(() => setSt(null)), "Proyecto actualizado")}>Guardar</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Hitos del permiso · Radar DOM</CardTitle>
          <p className="text-xs text-gray-500">Registre cada paso con su fecha real. Con estos datos la Torre de control calcula cuántos días demora cada DOM y cuánto observa.{!p.comuna && <b className="text-orange-700"> Falta indicar la comuna del proyecto.</b>}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {(data.permitEvents ?? []).length === 0 && <p className="text-sm text-gray-500">Aún no hay hitos registrados.</p>}
          {(data.permitEvents ?? []).map((e, i, all) => {
            const next = all[i + 1];
            const dias = Math.max(0, Math.floor(((next ? new Date(next.date).getTime() : Date.now()) - new Date(e.date).getTime()) / 86_400_000));
            return (
              <div key={e.id} className="flex items-start gap-3 text-sm border-l-4 border-[#1E7DBE] pl-3">
                <div className="flex-1">
                  <div className="font-semibold">{PERMIT_LABEL[e.kind] ?? e.kind} · {new Date(e.date).toLocaleDateString("es-CL")}</div>
                  <div className="text-xs text-gray-500">{e.comuna ? `DOM ${e.comuna} · ` : ""}{next ? `${dias} días hasta el siguiente hito` : e.kind === "recepcion" ? "Trámite cerrado" : `Hace ${dias} días`}</div>
                  {e.note && <div className="text-xs text-gray-700 mt-0.5">{e.note}</div>}
                </div>
                <button type="button" className="text-xs text-red-700" onClick={() => run(() => send("DELETE", `/api/portal/admin/permit-events/${e.id}`), "Hito eliminado")}>Quitar</button>
              </div>
            );
          })}
          <div className="grid sm:grid-cols-3 gap-2">
            <select className={sel} value={permitForm.kind} onChange={(e) => setPermitForm({ ...permitForm, kind: e.target.value })}>
              {Object.entries(PERMIT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <Input type="date" value={permitForm.date} max={hoyISO()} onChange={(e) => setPermitForm({ ...permitForm, date: e.target.value })} />
            <Input placeholder="Nota (opcional)" value={permitForm.note} onChange={(e) => setPermitForm({ ...permitForm, note: e.target.value })} />
          </div>
          <Button disabled={!permitForm.date} onClick={() => run(() => send("POST", `/api/portal/admin/projects/${projectId}/permit-events`, { kind: permitForm.kind, date: `${permitForm.date}T12:00:00`, ...(permitForm.note ? { note: permitForm.note } : {}) }).then(() => setPermitForm({ kind: permitForm.kind, date: hoyISO(), note: "" })), "Hito registrado")}>Registrar hito</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Documentos</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {data.documents.map((d) => (
            <div key={d.id} className="flex justify-between text-sm"><span>{d.stdName ?? d.name} · v{d.version}</span><Badge variant="outline">{d.visibleToClient ? "Visible" : "Oculto"}</Badge></div>
          ))}
          <div className="grid sm:grid-cols-2 gap-2">
            <Input placeholder="Nombre (ej. Plano planta 1° piso.pdf)" value={doc.name} onChange={(e) => setDoc({ ...doc, name: e.target.value })} />
            <select className={sel} value={doc.type} onChange={(e) => setDoc({ ...doc, type: e.target.value })}>{DOC_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <select className={sel} value={doc.discipline} onChange={(e) => setDoc({ ...doc, discipline: e.target.value })}>
              <option value="">Disciplina (para el nombre estándar)</option>
              {DISCIPLINES.map((d) => <option key={d.code} value={d.code}>{d.code} · {d.label}</option>)}
            </select>
            <select className={sel} value={doc.docKind} onChange={(e) => setDoc({ ...doc, docKind: e.target.value })}>
              <option value="">Tipo de documento</option>
              {DOC_KINDS.map((d) => <option key={d.code} value={d.code}>{d.code} · {d.label}</option>)}
            </select>
            {p.code && doc.discipline && doc.docKind && doc.name.length >= 2 && (
              <p className="text-xs text-gray-600 sm:col-span-2">Se guardará como: <b>{stdFileName({ code: p.code, discipline: doc.discipline, kind: doc.docKind, description: doc.name.replace(/\.[A-Za-z0-9]{1,8}$/, ""), version: 1, ext: extensionOf(docFile?.name ?? doc.name) })}</b> (la versión se asigna sola: si ya existe esta lámina, sube a V02, V03...)</p>
            )}
            <input type="file" onChange={(e) => setDocFile(e.target.files?.[0] ?? null)} />
            <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={doc.visible} onChange={(e) => setDoc({ ...doc, visible: e.target.checked })} /> Visible para el cliente</label>
          </div>
          <Button disabled={!docFile || doc.name.length < 2} onClick={() => run(async () => {
            const up = await uploadPrivate(docFile!);
            await send("POST", `/api/portal/admin/projects/${projectId}/documents`, { name: doc.name, fileName: docFile!.name, type: doc.type, fileUrl: up.path, fileSize: up.size, version: doc.version, visibleToClient: doc.visible, ...(doc.discipline ? { discipline: doc.discipline } : {}), ...(doc.docKind ? { docKind: doc.docKind } : {}) });
            setDocFile(null); setDoc({ ...doc, name: "", version: 1 });
          }, "Documento subido")}>Subir documento</Button>

          <div className="mt-4 rounded-md border border-blue-200 bg-blue-50 p-3 space-y-2">
            <p className="text-sm font-semibold text-blue-900 m-0">Expediente ingresado a la DOM (copia para el cliente)</p>
            <p className="text-xs text-gray-600 m-0">Elija todos los PDF que subió al municipio, en orden. Se unen en un solo PDF y el cliente lo ve en el recuadro azul. Suba aparte los planos y especificaciones como documentos normales.</p>
            <Input placeholder={`Nombre (ej. Expediente ingresado ${p.permitFileNumber ?? ""})`} value={expName} onChange={(e) => setExpName(e.target.value)} />
            <input type="file" accept="application/pdf" multiple onChange={(e) => setExpFiles(Array.from(e.target.files ?? []))} />
            {expFiles.length > 0 && <p className="text-xs text-gray-700 m-0">{expFiles.length} PDF: {expFiles.map((f) => f.name).join(" + ")}</p>}
            <Button disabled={expFiles.length === 0} onClick={() => run(async () => {
              const merged = expFiles.length === 1 ? expFiles[0] : await mergePdfs(expFiles);
              const up = await uploadPrivate(merged);
              await send("POST", `/api/portal/admin/projects/${projectId}/documents`, { name: expName.trim() || `Expediente ingresado${p.permitFileNumber ? ` ${p.permitFileNumber}` : ""}.pdf`, type: "submission", fileName: "expediente.pdf", fileUrl: up.path, fileSize: up.size, version: 1, visibleToClient: true });
              setExpFiles([]); setExpName("");
            }, "Expediente unido y publicado para el cliente")}>Unir y publicar expediente</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Pagos y boletas</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {data.payments.map((x) => (
            <div key={x.id} className="space-y-2 border-b pb-2">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span>{x.description} · ${Number(x.amount).toLocaleString("es-CL")} · vence {new Date(x.dueDate).toLocaleDateString("es-CL")}</span>
                <Badge variant="outline">{x.status}{x.receiptNumber ? ` · N° ${x.receiptNumber}` : ""}</Badge>
              </div>
              {x.status === "paid" && <a className="text-sm font-semibold underline" href={`/api/portal/admin/payments/${x.id}/comprobante`}>Descargar comprobante</a>}
              {(x.status !== "paid" || !x.receiptNumber) && (recFile?.id === x.id ? (
                <div className="grid sm:grid-cols-4 gap-2">
                  <select className={sel} value={recFile.type} onChange={(e) => setRecFile({ ...recFile, type: e.target.value })}><option value="boleta">Boleta de honorarios</option><option value="factura_exenta">Factura exenta</option><option value="factura">Factura</option></select>
                  <Input placeholder="N°" value={recFile.number} onChange={(e) => setRecFile({ ...recFile, number: e.target.value })} />
                  <input type="file" onChange={(e) => setRecFile({ ...recFile, file: e.target.files?.[0] ?? null })} />
                  <Button size="sm" onClick={() => run(async () => {
                    const up = recFile.file ? await uploadPrivate(recFile.file) : null;
                    await send("PATCH", `/api/portal/admin/payments/${x.id}`, {
                      status: "paid", ...(x.status !== "paid" ? { paidDate: new Date().toISOString() } : {}), receiptType: recFile.type,
                      ...(recFile.number ? { receiptNumber: recFile.number } : {}), ...(up ? { receiptUrl: up.path } : {}), notify: true,
                    });
                    setRecFile(null);
                  }, x.status === "paid" ? "Boleta guardada y avisada al cliente" : "Pago registrado y comprobante enviado al cliente")}>{x.status === "paid" ? "Guardar boleta y avisar" : "Marcar pagado y avisar"}</Button>
                </div>
              ) : <Button size="sm" variant="outline" onClick={() => setRecFile({ id: x.id, file: null, type: "boleta", number: "" })}>{x.status === "paid" ? "Adjuntar boleta" : "Registrar pago"}</Button>)}
            </div>
          ))}
          <div className="grid sm:grid-cols-3 gap-2">
            <Input placeholder="Descripción" value={pay.description} onChange={(e) => setPay({ ...pay, description: e.target.value })} />
            <select className={sel} aria-label="Se cobra al llegar a" value={pay.triggerStage} onChange={(e) => setPay({ ...pay, triggerStage: e.target.value })}>
              <option value="">Se cobra en la fecha indicada</option>
              {[["elaboracion", "En elaboración"], ["revision_cliente", "Revisión del cliente"], ["dom", "Ingreso a la DOM"], ["observado", "Observado"], ["derechos", "Cálculo de derechos"], ["aprobado", "Permiso aprobado"], ["ejecutado", "Proyecto ejecutado"]].map(([v, l]) => <option key={v} value={v}>Se cobra al llegar a: {l}</option>)}
            </select>
            <Input placeholder="Monto (solo números)" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} />
            <Input type="date" value={pay.dueDate} onChange={(e) => setPay({ ...pay, dueDate: e.target.value })} />
          </div>
          <Button disabled={!pay.description || !pay.amount || !pay.dueDate} onClick={() => run(async () => {
            await send("POST", `/api/portal/admin/projects/${projectId}/payments`, { description: pay.description, amount: pay.amount, dueDate: pay.dueDate, ...(pay.triggerStage ? { triggerStage: pay.triggerStage } : {}) }); setPay({ description: "", amount: "", dueDate: "", triggerStage: "" });
          }, "Pago agregado")}>Agregar cobro</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Línea de tiempo</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {data.timeline.map((h) => (
            <div key={h.id} className="flex justify-between items-center text-sm">
              <span>{h.title} · {new Date(h.date).toLocaleDateString("es-CL")}</span>
              <select className={sel} value={h.status} onChange={(e) => run(() => send("PATCH", `/api/portal/admin/timeline/${h.id}`, { status: e.target.value }), "Hito actualizado")}>
                <option value="completed">Completado</option><option value="current">En curso</option><option value="upcoming">Próximo</option>
              </select>
            </div>
          ))}
          <div className="grid sm:grid-cols-3 gap-2">
            <Input placeholder="Hito (ej. Ingreso a la DOM)" value={hito.title} onChange={(e) => setHito({ ...hito, title: e.target.value })} />
            <Input type="date" value={hito.date} onChange={(e) => setHito({ ...hito, date: e.target.value })} />
            <select className={sel} value={hito.status} onChange={(e) => setHito({ ...hito, status: e.target.value })}><option value="upcoming">Próximo</option><option value="current">En curso</option><option value="completed">Completado</option></select>
          </div>
          <Button disabled={!hito.title || !hito.date} onClick={() => run(async () => {
            await send("POST", `/api/portal/admin/projects/${projectId}/timeline`, hito); setHito({ title: "", date: "", status: "upcoming" });
          }, "Hito agregado")}>Agregar hito</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Enviar mensaje al cliente</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <div className="grid sm:grid-cols-2 gap-2">
            <Input placeholder="Asunto" value={mail.subject} onChange={(e) => setMail({ ...mail, subject: e.target.value })} />
            <select className={sel} value={mail.kind} onChange={(e) => setMail({ ...mail, kind: e.target.value })}><option value="official">Mensaje oficial</option><option value="receipt">Comprobante</option><option value="notice">Aviso</option></select>
          </div>
          <textarea className="w-full border rounded-md p-2 text-sm min-h-[90px]" placeholder="Mensaje" value={mail.body} onChange={(e) => setMail({ ...mail, body: e.target.value })} />
          <input type="file" onChange={(e) => setMailFile(e.target.files?.[0] ?? null)} />
          <Button disabled={mail.subject.length < 3 || mail.body.length < 3} onClick={() => run(async () => {
            const up = mailFile ? await uploadPrivate(mailFile) : null;
            const r = await send("POST", "/api/portal/admin/messages", { clientId, projectId, ...mail, ...(up ? { attachmentUrl: up.path } : {}) });
            setMail({ subject: "", body: "", kind: "official" }); setMailFile(null);
            if (!r.emailed) throw new Error("Guardado en el portal, pero el correo no salió (falta configurar SMTP)");
          }, "Mensaje guardado y enviado por correo")}>Enviar</Button>
        </CardContent>
      </Card>
    </div>
  );
}

function ClientsTab() {
  const qc = useQueryClient();
  const clients = useQuery({ queryKey: ["admin-clients"], queryFn: () => get<Client[]>("/api/portal/admin/clients") });
  const [cid, setCid] = useState<number | null>(null);
  const [pid, setPid] = useState<number | null>(null);
  const [nc, setNc] = useState({ name: "", email: "", phone: "" });
  const [np, setNp] = useState({ name: "", description: "" });
  const [note, setNote] = useState<string | null>(null);
  const projects = useQuery({ queryKey: ["admin-client-projects", cid], queryFn: () => get<Project[]>(`/api/portal/admin/clients/${cid}/projects`), enabled: cid !== null });
  const fail = (e: unknown) => setNote(`Error: ${(e as Error).message}`);

  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <div className="space-y-3">
        <Card>
          <CardHeader><CardTitle className="text-base">Nuevo cliente</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Input placeholder="Nombre" value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} />
            <Input type="email" placeholder="Correo (con el que entrará)" value={nc.email} onChange={(e) => setNc({ ...nc, email: e.target.value })} />
            <Input placeholder="Teléfono (opcional)" value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} />
            <Button className="w-full" disabled={nc.name.length < 2 || !nc.email} onClick={() => send("POST", "/api/portal/admin/clients", { name: nc.name, email: nc.email, ...(nc.phone ? { phone: nc.phone } : {}) })
              .then(() => { setNc({ name: "", email: "", phone: "" }); qc.invalidateQueries({ queryKey: ["admin-clients"] }); }).catch(fail)}>Crear cliente</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Clientes</CardTitle></CardHeader>
          <CardContent className="space-y-1">
            {clients.data?.map((c) => (
              <button key={c.id} onClick={() => { setCid(c.id); setPid(null); setNote(null); }} className={`w-full text-left rounded p-2 text-sm ${cid === c.id ? "bg-blue-50" : "hover:bg-gray-50"}`}>
                <p className="font-medium flex items-center gap-2">{c.name}{c.status === "prospect" && <span className="text-[11px] font-semibold uppercase tracking-wide bg-orange-100 text-orange-700 rounded px-1.5 py-0.5">Prospecto</span>}</p><p className="text-xs text-gray-500">{c.email}{c.lastLogin ? " · ya ingresó" : ""}</p>
              </button>
            ))}
            {clients.data?.length === 0 && <p className="text-sm text-gray-500">Aún no hay clientes.</p>}
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-2 space-y-4">
        {note && <p className="text-sm bg-yellow-50 border border-yellow-200 rounded p-2 break-all">{note}</p>}
        {cid && (
          <Card>
            <CardHeader><CardTitle className="text-base">Proyectos del cliente</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {clients.data?.find((c) => c.id === cid)?.status === "prospect" && (
                <div className="rounded border border-orange-200 bg-orange-50 p-3 text-sm space-y-2">
                  <p className="m-0">Esta persona creó su cuenta sola y aún es <b>prospecto</b>: ve servicios y agenda, pero ningún proyecto.</p>
                  <Button size="sm" onClick={() => send("PATCH", `/api/portal/admin/clients/${cid}`, { status: "active" })
                    .then((r) => { setNote(r.emailed ? "Convertido en cliente. Le avisamos por correo que su portal está activo." : "Convertido en cliente. (El correo de aviso no se pudo enviar.)"); qc.invalidateQueries({ queryKey: ["admin-clients"] }); }).catch(fail)}>Convertir en cliente</Button>
                </div>
              )}
              <Button size="sm" variant="outline" onClick={() => send("POST", `/api/portal/admin/clients/${cid}/invite`)
                .then((r) => setNote(r.sent ? "Invitación enviada por correo." : `El correo no está configurado. Envía este enlace al cliente (vence en 20 minutos): ${r.link}`)).catch(fail)}>Enviar invitación de acceso</Button>
              <div className="flex flex-wrap gap-2">
                {projects.data?.map((p) => <Button key={p.id} size="sm" variant={pid === p.id ? "default" : "outline"} onClick={() => setPid(p.id)}>{p.name}</Button>)}
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <Input placeholder="Nombre del proyecto" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} />
                <Input placeholder="Descripción (opcional)" value={np.description} onChange={(e) => setNp({ ...np, description: e.target.value })} />
              </div>
              <Button size="sm" disabled={np.name.length < 2} onClick={() => send("POST", "/api/portal/admin/projects", { clientId: cid, name: np.name, ...(np.description ? { description: np.description } : {}) })
                .then(() => { setNp({ name: "", description: "" }); qc.invalidateQueries({ queryKey: ["admin-client-projects", cid] }); }).catch(fail)}>Crear proyecto</Button>
            </CardContent>
          </Card>
        )}
        {cid && pid && <ProjectPanel key={pid} clientId={cid} projectId={pid} />}
        {!cid && <p className="text-sm text-gray-500">Elige un cliente de la lista, o crea uno nuevo.</p>}
      </div>
    </div>
  );
}

type Ref = { id: number; referrer: string; name: string; contact: string; need: string | null; note: string | null; source: string; status: string; rewardNote: string | null; createdAt: string };
function ReferralsTab() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-referrals"], queryFn: () => get<Ref[]>("/api/portal/admin/referrals") });
  const patch = (id: number, body: object) => send("PATCH", `/api/portal/admin/referrals/${id}`, body).then(() => qc.invalidateQueries({ queryKey: ["admin-referrals"] }));
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Recomendaciones recibidas</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {data?.length === 0 && <p className="text-sm text-gray-500">Aún no hay recomendaciones.</p>}
        {data?.map((r) => (
          <div key={r.id} className="border rounded-md p-3 space-y-2 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <p><b>{r.name}</b> · {r.contact}{r.need ? ` · ${r.need}` : ""}</p>
              <select className={sel} value={r.status} onChange={(e) => patch(r.id, { status: e.target.value })}>
                <option value="new">Nueva</option><option value="contacted">Contactada</option><option value="client">Ya es cliente</option><option value="discarded">Cerrada</option>
              </select>
            </div>
            <p className="text-xs text-gray-500">Recomendada por {r.referrer} · {r.source === "link" ? "enlace personal" : "portal"} · {new Date(r.createdAt).toLocaleDateString("es-CL")}</p>
            <Input defaultValue={r.rewardNote ?? ""} placeholder="Agradecimiento acordado (nota interna)" onBlur={(e) => e.target.value !== (r.rewardNote ?? "") && patch(r.id, { rewardNote: e.target.value })} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

type Fb = { id: number; clientName: string; rating: number; comment: string; canPublish: boolean; referralName: string | null; referralContact: string | null; createdAt: string };
function FeedbackTab() {
  const { data } = useQuery({ queryKey: ["admin-feedback"], queryFn: () => get<Fb[]>("/api/portal/admin/feedback") });
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Opiniones de clientes</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {data?.length === 0 && <p className="text-sm text-gray-500">Aún no hay opiniones.</p>}
        {data?.map((f) => (
          <div key={f.id} className="border rounded-md p-3 text-sm space-y-1">
            <p><b>{f.clientName}</b> · {"★".repeat(f.rating)} <Badge variant="outline">{f.canPublish ? "Autoriza publicar" : "No publicar"}</Badge></p>
            <p className="text-gray-700">{f.comment}</p>
            {f.referralName && <p className="text-xs text-gray-500">Recomienda a: {f.referralName} {f.referralContact ?? ""}</p>}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

type Mtg = { id: number; kind: string; title: string; heldAt: string; platform: string | null; source: string; status: string; clientId: number | null; leadId: number | null; projectId: number | null; clientName: string | null; leadName: string | null };
type Agr = { id: number; description: string; owner: string; status: string };
type MtgFull = { meeting: Mtg & { summary: string | null; minuteText: string | null; recordingUrl: string | null }; agreements: Agr[] };
type LeadLite = { id: number; name: string; email: string };

function MeetingEditor({ id, onChange }: { id: number; onChange: () => void }) {
  const qc = useQueryClient();
  const key = ["admin-meeting", id];
  const { data } = useQuery({ queryKey: key, queryFn: () => get<MtgFull>(`/api/portal/admin/meetings/${id}`) });
  const clients = useQuery({ queryKey: ["admin-clients"], queryFn: () => get<Client[]>("/api/portal/admin/clients") });
  const leads = useQuery({ queryKey: ["admin-leads-lite"], queryFn: () => get<LeadLite[]>("/api/leads") });
  const [minute, setMinute] = useState<string | null>(null);
  const [newA, setNewA] = useState({ description: "", owner: "architect" });
  const [note, setNote] = useState<string | null>(null);
  const clientId = data?.meeting.clientId ?? null;
  const projects = useQuery({ queryKey: ["admin-client-projects", clientId], queryFn: () => get<Project[]>(`/api/portal/admin/clients/${clientId}/projects`), enabled: clientId !== null });
  const refresh = () => { qc.invalidateQueries({ queryKey: key }); onChange(); };
  const run = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); setNote(ok); refresh(); } catch (e) { setNote(`Error: ${(e as Error).message}`); } };
  if (!data) return <p className="text-sm text-gray-500">Cargando...</p>;
  const m = data.meeting;
  const patch = (b: object, ok: string) => run(() => send("PATCH", `/api/portal/admin/meetings/${id}`, b), ok);

  return (
    <div className="space-y-3">
      {note && <p className="text-sm bg-blue-50 border border-blue-200 rounded p-2">{note}</p>}
      <div className="grid sm:grid-cols-2 gap-2">
        <select className={sel} value={m.clientId ?? ""} onChange={(e) => patch({ clientId: e.target.value ? Number(e.target.value) : null, projectId: null, leadId: null }, "Asignada")}>
          <option value="">Cliente: sin asignar</option>
          {clients.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className={sel} value={m.projectId ?? ""} disabled={!m.clientId} onChange={(e) => patch({ projectId: e.target.value ? Number(e.target.value) : null }, "Proyecto asignado")}>
          <option value="">Proyecto: general</option>
          {projects.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className={sel} value={m.leadId ?? ""} disabled={Boolean(m.clientId)} onChange={(e) => patch({ leadId: e.target.value ? Number(e.target.value) : null }, "Lead asignado")}>
          <option value="">Lead (si aún no es cliente)</option>
          {Array.isArray(leads.data) && leads.data.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        {m.recordingUrl && <a className="text-sm underline self-center" href={m.recordingUrl} target="_blank" rel="noreferrer">Ver grabación</a>}
      </div>
      <p className="text-xs text-gray-500">Revisa la minuta antes de publicarla: viene del resumen automático y puede traer comentarios internos.</p>
      <textarea className="w-full border rounded-md p-2 text-sm min-h-[160px]" value={minute ?? m.minuteText ?? ""} onChange={(e) => setMinute(e.target.value)} placeholder="Minuta para el cliente" />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={minute === null} onClick={() => patch({ minuteText: minute }, "Minuta guardada").then(() => setMinute(null))}>Guardar minuta</Button>
        <Button asChild size="sm" variant="outline"><a href={`/api/portal/admin/meetings/${id}/pdf`} target="_blank" rel="noreferrer">Ver PDF de la minuta</a></Button>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold">Acuerdos</p>
        {data.agreements.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className={`flex-1 ${a.status === "done" ? "line-through text-gray-400" : ""}`}>{a.description}</span>
            <select className={sel} value={a.owner} onChange={(e) => run(() => send("PATCH", `/api/portal/admin/agreements/${a.id}`, { owner: e.target.value }), "Acuerdo actualizado")}>
              <option value="architect">Arquitecto</option><option value="client">Cliente</option>
            </select>
            <Button size="sm" variant="outline" onClick={() => run(() => send("PATCH", `/api/portal/admin/agreements/${a.id}`, { status: a.status === "done" ? "pending" : "done" }), "Acuerdo actualizado")}>{a.status === "done" ? "Reabrir" : "Cumplido"}</Button>
            <Button size="sm" variant="outline" onClick={() => run(() => send("DELETE", `/api/portal/admin/agreements/${a.id}`), "Acuerdo eliminado")}>Quitar</Button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Input className="flex-1 min-w-[200px]" placeholder="Nuevo acuerdo" value={newA.description} onChange={(e) => setNewA({ ...newA, description: e.target.value })} />
          <select className={sel} value={newA.owner} onChange={(e) => setNewA({ ...newA, owner: e.target.value })}><option value="architect">Arquitecto</option><option value="client">Cliente</option></select>
          <Button size="sm" disabled={newA.description.length < 3} onClick={() => run(async () => { await send("POST", `/api/portal/admin/meetings/${id}/agreements`, newA); setNewA({ ...newA, description: "" }); }, "Acuerdo agregado")}>Agregar</Button>
        </div>
      </div>

      <Button disabled={minute !== null || (!m.clientId && !m.leadId)} onClick={() => run(async () => {
        const r = await send("POST", `/api/portal/admin/meetings/${id}/publish`);
        if (!r.emailed) throw new Error("Publicada en el portal, pero el correo no salió (falta configurar SMTP)");
      }, "Minuta publicada y enviada por correo")}>
        {m.status === "published" ? "Reenviar minuta" : "Publicar y enviar minuta"}
      </Button>
      {minute !== null && <p className="text-xs text-amber-700">Guarda la minuta antes de publicar.</p>}
    </div>
  );
}

function MeetingsTab() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [sel_, setSel] = useState<number | null>(null);
  const [nm, setNm] = useState({ title: "", heldAt: "" });
  const { data } = useQuery({ queryKey: ["admin-meetings", filter], queryFn: () => get<Mtg[]>(`/api/portal/admin/meetings?filter=${filter}`) });
  const reload = () => qc.invalidateQueries({ queryKey: ["admin-meetings"] });
  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <div className="space-y-3">
        <div className="flex gap-1 flex-wrap">
          {[["all", "Todas"], ["draft", "Por revisar"], ["unassigned", "Sin asignar"]].map(([k, l]) => <Button key={k} size="sm" variant={filter === k ? "default" : "outline"} onClick={() => setFilter(k)}>{l}</Button>)}
        </div>
        <Card><CardContent className="pt-4 space-y-1">
          {data?.length === 0 && <p className="text-sm text-gray-500">No hay reuniones.</p>}
          {data?.map((m) => (
            <button key={m.id} onClick={() => setSel(m.id)} className={`w-full text-left rounded p-2 text-sm ${sel_ === m.id ? "bg-blue-50" : "hover:bg-gray-50"}`}>
              <p className="font-medium">{m.title}</p>
              <p className="text-xs text-gray-500">{new Date(m.heldAt).toLocaleDateString("es-CL")} · {m.clientName ?? m.leadName ?? "Sin asignar"} · {m.status === "published" ? "Publicada" : "Borrador"}</p>
            </button>
          ))}
        </CardContent></Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Registrar reunión a mano</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Input placeholder="Título" value={nm.title} onChange={(e) => setNm({ ...nm, title: e.target.value })} />
            <Input type="date" value={nm.heldAt} onChange={(e) => setNm({ ...nm, heldAt: e.target.value })} />
            <Button size="sm" disabled={nm.title.length < 2 || !nm.heldAt} onClick={() => send("POST", "/api/portal/admin/meetings", nm).then((r) => { setNm({ title: "", heldAt: "" }); setSel(r.id); reload(); })}>Crear</Button>
          </CardContent>
        </Card>
      </div>
      <div className="lg:col-span-2">
        {sel_ ? <MeetingEditor key={sel_} id={sel_} onChange={reload} /> : <p className="text-sm text-gray-500">Elige una reunión para revisar su minuta y sus acuerdos.</p>}
      </div>
    </div>
  );
}

const ADMIN_TABS = [
  { key: "inicio", label: "Cabina" }, { key: "clientes", label: "Clientes" }, { key: "oficina", label: "Oficina" }, { key: "reuniones", label: "Reuniones" },
  { key: "archivo", label: "Archivo" }, { key: "referidos", label: "Referidos" }, { key: "opiniones", label: "Opiniones" },
];

export default function AdminPortal() {
  useSEO({ title: "Panel de administración | ArquitectoChile.com", description: "Administración del portal de clientes y la oficina digital.", path: "/admin/portal", noindex: true });
  const [tab, setTab] = useState<string>("inicio");
  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#263238]">
      <BrandHeader nav={ADMIN_TABS} active={tab} onNav={setTab} badge="Administración" initials="AC" onLogout={logoutAdmin} />
      <main className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-7 pb-14 space-y-4">
        {tab === "inicio" && <AdminCabina go={setTab} />}
        {tab === "clientes" && <ClientsTab />}
        {tab === "reuniones" && <MeetingsTab />}
        {tab === "oficina" && <OfficeTab />}
        {tab === "archivo" && <ArchiveTab />}
        {tab === "referidos" && <ReferralsTab />}
        {tab === "opiniones" && <FeedbackTab />}
      </main>
    </div>
  );
}
