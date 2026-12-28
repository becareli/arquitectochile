import { useState, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { hoyChile, NOMBRE_SERVICIO, proximoPaso, SERVICIOS_PRESUPUESTO, type ServicioPresupuesto } from "@shared/presupuestos";

/** Presupuestos enviados: qué se mandó, a qué dirección, cuánto, en qué va y cuándo toca seguirlo. */

type Fila = { id: number; folio: string | null; service: string; clientName: string; email: string | null; phone: string | null; address: string; comuna: string | null; amount: number | null; sentDate: string; validUntil: string; status: string; automatic: boolean; followDay: number; hasPdf: boolean };

const ESTADOS: Record<string, string> = { enviado: "Enviado", respondio: "Respondió", aceptado: "Aceptado", no_resulto: "No resultó" };
const URL_BASE = "/api/office/admin/presupuestos";
const corta = (f: string) => `${f.slice(8, 10)}-${f.slice(5, 7)}`;
const clp = (n: number | null) => (n == null ? "—" : `$${n.toLocaleString("es-CL")}`);
const vacio = () => ({ service: "revisor", clientName: "", address: "", comuna: "", amount: "", sentDate: hoyChile(), phone: "", email: "", folio: "", automatic: false });
const base64 = (f: File) => new Promise<string>((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = () => mal(r.error); r.readAsDataURL(f); });

const caja: CSSProperties = { background: "#fff", border: "1px solid #E3E8EE", borderRadius: 16, padding: 24, display: "flex", flexDirection: "column", gap: 14, minWidth: 0 };
const boton: CSSProperties = { background: "#F97316", color: "#fff", border: 0, borderRadius: 8, padding: "8px 14px", font: "700 13px Inter, sans-serif", cursor: "pointer" };
const claro: CSSProperties = { background: "#fff", color: "#0F172A", border: "1px solid #C9D3DE", borderRadius: 8, padding: "6px 10px", font: "600 13px Inter, sans-serif", cursor: "pointer" };
const campo: CSSProperties = { border: "1px solid #C9D3DE", borderRadius: 8, padding: "8px 10px", font: "400 14px Inter, sans-serif", width: "100%", boxSizing: "border-box", background: "#fff" };
const rotulo: CSSProperties = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 600, color: "#5B6573" };
const th: CSSProperties = { textAlign: "left", padding: "8px 10px", fontSize: 12, textTransform: "uppercase", letterSpacing: ".06em", color: "#5B6573", borderBottom: "2px solid #E3E8EE", whiteSpace: "nowrap" };
const td: CSSProperties = { padding: "10px", borderBottom: "1px solid #EEF2F6", fontSize: 14, verticalAlign: "top" };

export default function Presupuestos() {
  const qc = useQueryClient();
  const { data = [], isError, isLoading } = useQuery({ queryKey: ["presupuestos"], queryFn: async () => { const r = await fetch(URL_BASE, { credentials: "include" }); if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Fila[]>; }, refetchInterval: 120_000 });
  const [form, setForm] = useState<ReturnType<typeof vacio> | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cerrados, setCerrados] = useState(false);
  const [buscar, setBuscar] = useState("");

  const enviar = async (method: string, url: string, body?: unknown) => {
    setError(""); setBusy(true);
    try { await apiRequest(method, url, body); await qc.invalidateQueries({ queryKey: ["presupuestos"] }); return true; }
    catch (e) { setError(/"error":"([^"]+)"/.exec((e as Error).message)?.[1] ?? "No se pudo guardar."); return false; }
    finally { setBusy(false); }
  };
  const leer = async (f: File) => { if (f.size > 3 * 1024 * 1024) { setError("El PDF supera los 3 MB."); return null; } return base64(f); };
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const archivo = pdf ? await leer(pdf) : undefined;
    if (archivo === null) return;
    const { amount, ...resto } = form;
    if (await enviar("POST", URL_BASE, { ...resto, ...(amount ? { amount: Number(amount) } : {}), ...(archivo ? { pdf: archivo } : {}) })) { setForm(null); setPdf(null); }
  };

  const texto = buscar.trim().toLowerCase();
  const abiertos = data.filter((b) => b.status === "enviado" || b.status === "respondio");
  const filas = (cerrados || texto ? data : abiertos).filter((b) => !texto || [b.address, b.comuna, b.clientName, b.folio].join(" ").toLowerCase().includes(texto));
  const set = (k: keyof ReturnType<typeof vacio>) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => f && { ...f, [k]: e.target.value });

  return (
    <div style={caja}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <b style={{ fontSize: 18, color: "#0F172A" }}>{abiertos.length} por cerrar · {clp(abiertos.reduce((t, b) => t + (b.amount ?? 0), 0))}</b>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <input style={{ ...campo, width: 220 }} placeholder="Buscar dirección o cliente" aria-label="Buscar presupuesto" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
          <label style={{ fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={cerrados} onChange={(e) => setCerrados(e.target.checked)} /> Ver cerrados</label>
          <button type="button" style={boton} onClick={() => { setForm(form ? null : vacio()); setPdf(null); setError(""); }}>{form ? "Cerrar" : "Agregar presupuesto"}</button>
        </div>
      </div>

      {form && (
        <form onSubmit={guardar} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(200px,100%),1fr))", gap: 10, background: "#F4F7FA", borderRadius: 12, padding: 14 }}>
          <label style={rotulo}>Servicio<select style={campo} value={form.service} onChange={set("service")}>{SERVICIOS_PRESUPUESTO.map((s) => <option key={s} value={s}>{NOMBRE_SERVICIO[s]}</option>)}</select></label>
          <label style={rotulo}>Cliente<input required style={campo} value={form.clientName} onChange={set("clientName")} /></label>
          <label style={rotulo}>Dirección exacta (calle y número)<input required minLength={5} style={campo} value={form.address} onChange={set("address")} /></label>
          <label style={rotulo}>Comuna<input style={campo} value={form.comuna} onChange={set("comuna")} /></label>
          <label style={rotulo}>Monto en pesos<input inputMode="numeric" style={campo} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/\D/g, "") })} /></label>
          <label style={rotulo}>Fecha de envío<input type="date" required style={campo} value={form.sentDate} onChange={set("sentDate")} /></label>
          <label style={rotulo}>Teléfono<input style={campo} value={form.phone} onChange={set("phone")} /></label>
          <label style={rotulo}>Correo<input type="email" style={campo} value={form.email} onChange={set("email")} /></label>
          <label style={rotulo}>Folio (si tiene)<input style={campo} value={form.folio} onChange={set("folio")} /></label>
          <label style={rotulo}>PDF del presupuesto<input type="file" accept="application/pdf" style={campo} onChange={(e) => setPdf(e.target.files?.[0] ?? null)} /></label>
          <label style={{ fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={form.automatic} onChange={(e) => setForm({ ...form, automatic: e.target.checked })} /> Ya salió por el sistema (tiene correos automáticos)</label>
          <button type="submit" style={{ ...boton, alignSelf: "end" }} disabled={busy}>Guardar</button>
        </form>
      )}
      {error && <div role="alert" style={{ color: "#B91C1C", fontSize: 14 }}>{error}</div>}

      {isError ? <p>No se pudieron cargar los presupuestos.</p> : isLoading ? <p>Cargando…</p> : !filas.length ? <p style={{ color: "#5B6573", margin: 0 }}>No hay presupuestos que mostrar.</p> : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
            <thead><tr>{["Enviado", "Dirección y cliente", "Monto", "Estado", "Próximo paso", "PDF", ""].map((t) => <th key={t || "x"} style={th}>{t}</th>)}</tr></thead>
            <tbody>
              {filas.map((b) => {
                const p = proximoPaso(b);
                const vencido = b.status === "enviado" && b.validUntil < hoyChile();
                return (
                  <tr key={b.id}>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>{corta(b.sentDate)}<div style={{ fontSize: 12, color: vencido ? "#B91C1C" : "#5B6573" }}>{vencido ? "venció" : "vence"} {corta(b.validUntil)}</div></td>
                    <td style={td}><b>{[b.address, b.comuna].filter(Boolean).join(", ")}</b><div style={{ fontSize: 13, color: "#5B6573" }}>{b.clientName} · {NOMBRE_SERVICIO[b.service as ServicioPresupuesto] ?? b.service}{b.folio ? ` · ${b.folio}` : ""}{b.phone ? <> · <a href={`tel:${b.phone.replace(/\s/g, "")}`}>{b.phone}</a></> : null}</div></td>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>{clp(b.amount)}</td>
                    <td style={td}><select style={{ ...campo, width: 128 }} aria-label={`Estado de ${b.address}`} value={b.status} disabled={busy} onChange={(e) => enviar("PATCH", `${URL_BASE}/${b.id}`, { status: e.target.value })}>{Object.entries(ESTADOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></td>
                    <td style={td}>
                      <div style={{ fontWeight: 600, color: p.atrasado ? "#C2410C" : "#0F172A" }}>{p.accion}{p.fecha ? ` · ${corta(p.fecha)}` : ""}</div>
                      {!b.automatic && b.status === "enviado" && <button type="button" style={{ ...claro, marginTop: 4 }} disabled={busy} onClick={() => enviar("PATCH", `${URL_BASE}/${b.id}`, { seguido: true })}>Ya lo hice</button>}
                    </td>
                    <td style={td}>{b.hasPdf
                      ? <a href={`${URL_BASE}/${b.id}/pdf`} target="_blank" rel="noreferrer" style={{ fontWeight: 700, color: "#C2410C" }}>Ver</a>
                      : <label style={{ ...claro, display: "inline-block" }}>Subir<input type="file" accept="application/pdf" style={{ display: "none" }} onChange={async (e) => { const f = e.target.files?.[0]; const c = f && (await leer(f)); if (c) enviar("PATCH", `${URL_BASE}/${b.id}`, { pdf: c }); }} /></label>}</td>
                    <td style={td}><button type="button" style={{ ...claro, color: "#B91C1C" }} disabled={busy} aria-label={`Borrar presupuesto de ${b.address}`} onClick={() => { if (window.confirm(`¿Borrar el presupuesto de ${b.address}? También se borra su PDF.`)) enviar("DELETE", `${URL_BASE}/${b.id}`); }}>Borrar</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
