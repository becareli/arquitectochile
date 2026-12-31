import { useState, type CSSProperties } from "react";
import { apiRequest } from "@/lib/queryClient";

/**
 * Registrar la reserva desde la ficha del lead: con un clic crea el cliente, su proyecto y sus cuotas
 * en el portal, y le envía el comprobante por correo.
 */

type Pago = { clave: string; nombre: string; cuando: string; monto: number };
export type PresupuestoLead = { folio: string; servicio: Servicio; total: number | null; pagos: Pago[] | null };
type Servicio = "subdivision" | "fusion" | "regularizacion" | "permiso" | "revisor" | "otro";
type Resultado = { emailed: boolean; paymentId: number; whatsapp: string; code: string | null };

const RESERVA = 200_000;
const NOMBRE: Record<Servicio, string> = { subdivision: "Subdivisión de terreno", fusion: "Fusión de terrenos", regularizacion: "Regularización de inmueble", permiso: "Permiso de Edificación", revisor: "Revisión independiente de arquitectura", otro: "Proyecto" };
const clp = (n: number) => `$${Math.round(n).toLocaleString("es-CL")}`;
const miles = (n: number) => Math.round(n / 1000) * 1000;

const detectar = (texto: string | null): Servicio => (/subdivi/i.test(texto ?? "") ? "subdivision" : /fusi[oó]n/i.test(texto ?? "") ? "fusion" : /regulariz/i.test(texto ?? "") ? "regularizacion" : /permiso|recepci[oó]n final/i.test(texto ?? "") ? "permiso" : /revis/i.test(texto ?? "") ? "revisor" : "otro");

/** Mismas reglas que los presupuestos automáticos, para casos sin presupuesto registrado. */
export function planDePagos(servicio: Servicio, total: number): Pago[] {
  if (!(total > 0)) return [];
  const cuotas: [string, number][] = servicio === "revisor"
    ? (() => { const ini = total > 500_000 ? Math.max(500_000, Math.ceil(total / 2000) * 1000) : total; return [["Antes de comenzar la revisión", ini], ["Contra el informe favorable", total - ini]]; })()
    : (() => { const a = miles(total * 0.4); return [["Antes de comenzar el trabajo", a], [servicio === "otro" ? "Al avanzar el proyecto" : "Al ingresar el expediente a la DOM", a], [servicio === "otro" ? "Al terminar" : "Con la resolución de aprobación", total - 2 * a]]; })();
  const out: Pago[] = cuotas.filter(([, m]) => m > 0).map(([cuando, monto], i) => ({ clave: `cuota${i + 1}`, nombre: `Cuota ${i + 1}`, cuando, monto }));
  if (out[0].monto > RESERVA) { out[0].monto -= RESERVA; out.unshift({ clave: "reserva", nombre: "Reserva", cuando: "Al aceptar el presupuesto", monto: RESERVA }); }
  return out;
}

export default function ReservaForm({ lead, btn, ghost, input, onDone }: {
  lead: { id: number; name: string; address?: string | null; service: string | null; email: string | null; value: number | null; presupuesto?: PresupuestoLead | null };
  btn: CSSProperties; ghost: CSSProperties; input: CSSProperties; onDone: () => void;
}) {
  const p = lead.presupuesto;
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Santiago" });
  const [open, setOpen] = useState(false);
  const [servicio, setServicio] = useState<Servicio>(p?.servicio ?? detectar(lead.service));
  const [nombre, setNombre] = useState(() => [NOMBRE[p?.servicio ?? detectar(lead.service)], lead.address].filter(Boolean).join(" · "));
  const [fecha, setFecha] = useState(hoy);
  const [total, setTotal] = useState(String(p?.total ?? (lead.value ? Math.round(lead.value) : "")));
  const [pagos, setPagos] = useState<Pago[]>(() => p?.pagos ?? planDePagos(p?.servicio ?? detectar(lead.service), Number(p?.total ?? lead.value ?? 0)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState<Resultado | null>(null);
  const [copiado, setCopiado] = useState(false);

  const box: CSSProperties = { background: "#fff", border: "1px solid #E3E8EE", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 12 };
  const lab: CSSProperties = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 600, color: "#5B6573" };
  const suma = pagos.reduce((t, x) => t + (x.monto || 0), 0);
  const correoOk = /^\S+@\S+\.\S+$/.test(lead.email ?? "");
  const listo = correoOk && nombre.trim().length > 1 && Boolean(fecha) && pagos.length > 0 && pagos.every((x) => x.monto > 0) && suma === Number(total);

  if (ok) return (
    <div style={{ ...box, background: "#F0FDF4", borderColor: "#BBF7D0" }} role="status">
      <b style={{ color: "#15803D" }}>Reserva registrada{ok.code ? ` · ${ok.code}` : ""}</b>
      <span style={{ fontSize: 14 }}>{ok.emailed ? "El comprobante salió al correo del cliente y ya está en su portal." : "El comprobante está en su portal, pero el correo NO salió (falta configurar el correo del servidor). Descárguelo y envíelo usted."}</span>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <a href={`/api/portal/admin/payments/${ok.paymentId}/comprobante`} style={{ ...btn, textDecoration: "none", display: "inline-flex", alignItems: "center" }}>Descargar comprobante</a>
        <button type="button" style={{ ...ghost, minHeight: 44 }} onClick={() => navigator.clipboard.writeText(ok.whatsapp).then(() => setCopiado(true)).catch(() => undefined)}>{copiado ? "Mensaje copiado" : "Copiar mensaje para WhatsApp"}</button>
      </div>
      <textarea readOnly aria-label="Mensaje para WhatsApp" value={ok.whatsapp} style={{ ...input, minHeight: 110, resize: "vertical" }} />
    </div>
  );

  if (!open) return <button type="button" style={{ ...btn, background: "#15803D", color: "#fff" }} onClick={() => setOpen(true)}>Registrar reserva recibida</button>;

  const recalcular = (s: Servicio, t: string) => setPagos(p?.pagos && s === p.servicio && Number(t) === p.total ? p.pagos : planDePagos(s, Number(t)));
  return (
    <div style={box}>
      <b style={{ color: "#0F172A" }}>Registrar reserva</b>
      <span style={{ fontSize: 13, color: "#5B6573" }}>Hágalo cuando vea el dinero en su cuenta. Se crea su portal con todas las cuotas y se le envía el comprobante a <b>{lead.email || "—"}</b>.</span>
      {!correoOk && <span style={{ fontSize: 13, color: "#B91C1C", fontWeight: 600 }}>Falta un correo válido. Complételo abajo, guarde los cambios y vuelva a abrir la ficha.</span>}
      <label style={lab}>Nombre del proyecto (lo ve el cliente)<input style={input} value={nombre} onChange={(e) => setNombre(e.target.value)} /></label>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10 }}>
        <label style={lab}>Servicio
          <select style={input} value={servicio} onChange={(e) => { const s = e.target.value as Servicio; setServicio(s); recalcular(s, total); }}>{(Object.keys(NOMBRE) as Servicio[]).map((s) => <option key={s} value={s}>{NOMBRE[s]}</option>)}</select>
        </label>
        <label style={lab}>Total neto ($)<input style={input} inputMode="numeric" value={total} onChange={(e) => { const t = e.target.value.replace(/\D/g, ""); setTotal(t); recalcular(servicio, t); }} /></label>
        <label style={lab}>Fecha en que recibió el pago<input style={input} type="date" max={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
      </div>
      {pagos.map((x, i) => (
        <label key={x.clave} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 140px", gap: 10, alignItems: "center", fontSize: 14 }}>
          <span><b>{x.nombre}</b> <span style={{ color: "#5B6573" }}>{x.cuando.charAt(0).toLowerCase() + x.cuando.slice(1)}</span>{i === 0 && <span style={{ color: "#15803D", fontWeight: 700 }}> · recibida</span>}</span>
          <input style={{ ...input, textAlign: "right" }} inputMode="numeric" aria-label={`Monto ${x.nombre}`} value={String(x.monto || "")} onChange={(e) => setPagos(pagos.map((y, j) => (j === i ? { ...y, monto: Number(e.target.value.replace(/\D/g, "")) } : y)))} />
        </label>
      ))}
      {pagos.length > 0 && suma !== Number(total) && <span style={{ fontSize: 13, color: "#B91C1C", fontWeight: 600 }}>Las cuotas suman {clp(suma)} y el total es {clp(Number(total))}.</span>}
      {error && <span role="alert" style={{ fontSize: 13, color: "#B91C1C", fontWeight: 600 }}>{error}</span>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" style={{ ...btn, background: "#15803D", color: "#fff", opacity: listo && !busy ? 1 : 0.5 }} disabled={!listo || busy} onClick={async () => {
          setBusy(true); setError("");
          try {
            const r = await apiRequest("POST", `/api/office/admin/leads/${lead.id}/reserva`, { servicio, ...(p?.folio ? { folio: p.folio } : {}), projectName: nombre.trim(), paidDate: `${fecha}T12:00:00-03:00`, pagos });
            setOk(await r.json()); onDone();
          } catch (e) {
            const m = (e as Error).message; let texto = "No se pudo registrar. Intente de nuevo.";
            try { texto = JSON.parse(m.slice(m.indexOf("{"))).error ?? texto; } catch { /* respuesta sin detalle */ }
            setError(texto);
          } finally { setBusy(false); }
        }}>{busy ? "Registrando…" : `Confirmar ${pagos[0] ? clp(pagos[0].monto) : ""} y enviar comprobante`}</button>
        <button type="button" style={{ ...ghost, minHeight: 44 }} disabled={busy} onClick={() => setOpen(false)}>Cancelar</button>
      </div>
    </div>
  );
}
