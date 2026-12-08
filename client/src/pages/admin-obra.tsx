import { useState, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Drawer } from "@/components/BrandUI";

/**
 * Tablero de obra: cada proyecto es una tarjeta y su columna dice en qué está y a quién le toca.
 * Muestra el reloj del plazo de la DOM, las cuotas (●●○) y la bitácora. Se mueve arrastrando.
 */

type Pay = { id: number; description: string; amount: number; status: string; dueDate: string; triggerStage: string | null; triggeredAt: string | null };
type Card = {
  id: number; code: string | null; name: string; client: string; phone: string | null; email: string | null; comuna: string | null; line: string | null;
  stage: string; turn: string; days: number; permitFileNumber: string | null; progress: number;
  clock: null | { start: string; deadline: string; used: number; total: number; left: number; business: boolean; custom: boolean };
  payments: Pay[]; log: { at: string; who: string; action: string; detail: string | null }[];
};
type Obra = { stages: { key: string; label: string; turn: string }[]; defaultDomDays: number; cards: Card[] };

const K = { navy: "#0F172A", orange: "#F97316", orangeText: "#C2410C", blue: "#1E7DBE", blueLight: "#4FA3DB", deep: "#1E4E86", muted: "#5B6573", line: "#E3E8EE", soft: "#EEF2F6", surface: "#F4F7FA", red: "#B91C1C" };
const STAGE_COLOR: Record<string, string> = { elaboracion: K.blue, revision_cliente: K.blueLight, dom: K.deep, observado: K.red, derechos: K.orange, aprobado: K.navy, ejecutado: "#8A94A0", pausa: "#8A94A0" };
const TURN_STYLE: Record<string, { bg: string; fg: string }> = { Nosotros: { bg: "#FFF1E6", fg: "#9A3412" }, Cliente: { bg: "#E8F2FA", fg: "#155E9A" }, DOM: { bg: K.soft, fg: K.navy } };
const BOARD = ["elaboracion", "revision_cliente", "dom", "observado", "derechos", "aprobado"];
const plata = (n: number) => (Math.abs(n) >= 1_000_000 ? `$${(n / 1_000_000).toLocaleString("es-CL", { maximumFractionDigits: 1 })} M` : `$${Math.round(n).toLocaleString("es-CL")}`);
const fechaCL = (d: string | Date) => new Date(d).toLocaleDateString("es-CL");
export const waLink = (phone: string | null, text: string) => { let d = (phone ?? "").replace(/\D/g, ""); if (d.length === 9 && d.startsWith("9")) d = `56${d}`; return `https://wa.me/${d}?text=${encodeURIComponent(text)}`; };

/** Mensaje sugerido al cliente según la etapa (se abre en WhatsApp para revisarlo antes de enviar). */
function messageFor(c: Card) {
  const saludo = `Estimado/a ${c.client}:`;
  const firma = "\n\nSaludos cordiales,\nArquitectoChile.com";
  const cuota = c.payments.find((p) => p.status !== "paid" && p.triggerStage === "derechos");
  switch (c.stage) {
    case "revision_cliente": return `${saludo} le enviamos el proyecto ${c.name} para su revisión. Quedamos atentos a sus comentarios o a su visto bueno para ingresarlo a la Dirección de Obras.${firma}`;
    case "dom": return `${saludo} el expediente de ${c.name} fue ingresado a la Dirección de Obras${c.comuna ? ` de ${c.comuna}` : ""}${c.clock ? ` el ${fechaCL(c.clock.start)}` : ""}. Le avisaremos apenas tengamos respuesta.${firma}`;
    case "observado": return `${saludo} la Dirección de Obras emitió observaciones al expediente de ${c.name}. Ya estamos preparando las respuestas y le mantendremos informado.${firma}`;
    case "derechos": return `${saludo} la Dirección de Obras${c.comuna ? ` de ${c.comuna}` : ""} calculó los derechos municipales del proyecto ${c.name}. Para continuar el trámite, debe pagarlos en la municipalidad; le enviamos el detalle del monto.${cuota ? `\n\nJunto con esto le adjuntamos nuestra boleta de honorarios por «${cuota.description}» (${plata(cuota.amount)}).` : ""}${firma}`;
    case "aprobado": return `${saludo} ¡buenas noticias! El permiso de ${c.name} fue aprobado por la Dirección de Obras. Le contamos los próximos pasos.${firma}`;
    default: return `${saludo} le escribimos por el proyecto ${c.name}.${firma}`;
  }
}

export default function TableroObra({ go }: { go: (tab: string) => void }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["obra"], queryFn: async () => { const r = await fetch("/api/office/admin/obra", { credentials: "include" }); if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Obra>; }, refetchInterval: 120_000 });
  const [dragId, setDragId] = useState<number | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [moveDate, setMoveDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [note, setNote] = useState("");
  const [plazo, setPlazo] = useState<{ days: string; business: boolean } | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["obra"] }); qc.invalidateQueries({ queryKey: ["cabina"] }); };
  const { data: trello } = useQuery({ queryKey: ["trello-estado"], queryFn: async () => { const r = await fetch("/api/office/admin/trello", { credentials: "include" }); return r.ok ? (r.json() as Promise<{ enabled: boolean; verified: boolean; webhook: boolean; missingLists: string[]; error?: string }>) : null; } });
  const [trelloMsg, setTrelloMsg] = useState<string | null>(null);
  const patch = async (id: number, body: object) => { await apiRequest("PATCH", `/api/office/admin/obra/${id}`, body); refresh(); };

  if (!data) return <p style={{ color: K.muted }}>Cargando el tablero de obra…</p>;
  const label = (k: string) => data.stages.find((s) => s.key === k)?.label ?? k;
  const open = data.cards.find((c) => c.id === openId) ?? null;
  const ghost: CSSProperties = { background: "#fff", color: K.navy, border: "1px solid #C9D3DE", borderRadius: 8, padding: "8px 12px", font: "600 13px Inter, sans-serif", cursor: "pointer", textDecoration: "none", display: "inline-flex", alignItems: "center", minHeight: 40 };
  const btn: CSSProperties = { ...ghost, background: K.orange, border: 0, fontWeight: 700 };
  const input: CSSProperties = { border: "1px solid #C9D3DE", borderRadius: 8, padding: "9px 12px", font: "14px Inter, sans-serif", minWidth: 0 };
  const paused = data.cards.filter((c) => c.stage === "pausa");
  const done = data.cards.filter((c) => c.stage === "ejecutado");

  const MiniCard = ({ c }: { c: Card }) => {
    const paid = c.payments.filter((p) => p.status === "paid").length;
    const urgent = c.clock && c.clock.left <= 3;
    const pct = c.clock ? Math.min(100, (100 * c.clock.used) / c.clock.total) : 0;
    const t = TURN_STYLE[c.turn];
    return (
      <div draggable onDragStart={(e) => { setDragId(c.id); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { setDragId(null); setOver(null); }}
        style={{ background: "#fff", border: `1px solid ${urgent ? K.red : K.line}`, borderRadius: 10, padding: 10, cursor: "grab", opacity: dragId === c.id ? 0.4 : 1, boxShadow: "0 1px 2px rgba(29,37,48,.06)" }}>
        <button type="button" onClick={() => { setOpenId(c.id); setPlazo(null); setNote(""); }} aria-label={`Abrir ${c.name}`} style={{ all: "unset", cursor: "pointer", display: "flex", flexDirection: "column", gap: 6, width: "100%" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: K.navy }}>{c.code ? `${c.code} · ` : ""}{c.name}</span>
          <span style={{ fontSize: 12, color: K.muted }}>{[c.client, c.comuna].filter(Boolean).join(" · ")}</span>
          <span style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {t && <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: t.bg, color: t.fg }}>Le toca: {c.turn}</span>}
            <span style={{ fontSize: 11, fontWeight: 600, color: c.days >= 15 ? K.orangeText : K.muted }}>{c.days === 0 ? "hoy" : `${c.days} d aquí`}</span>
          </span>
          {c.clock && (
            <span style={{ display: "block" }}>
              <span style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: c.clock.left < 0 ? K.red : urgent ? K.orangeText : K.navy }}>
                <span>Plazo DOM: día {c.clock.used} de {c.clock.total}{c.clock.business ? " hábiles" : ""}</span>
                <span>{c.clock.left < 0 ? `vencido ${-c.clock.left} d` : `quedan ${c.clock.left}`}</span>
              </span>
              <span style={{ display: "block", height: 6, background: K.soft, borderRadius: 3, marginTop: 4 }}><span style={{ display: "block", height: 6, width: `${pct}%`, borderRadius: 3, background: c.clock.left < 0 ? K.red : pct >= 80 ? K.orange : K.blue }} /></span>
            </span>
          )}
          {c.payments.length > 0 && (
            <span style={{ display: "flex", gap: 3, alignItems: "center", fontSize: 11, color: K.muted }}>
              {c.payments.map((p) => <span key={p.id} title={`${p.description} · ${plata(p.amount)}`} style={{ width: 9, height: 9, borderRadius: "50%", background: p.status === "paid" ? K.navy : p.triggeredAt ? K.orange : "transparent", border: `1.5px solid ${p.status === "paid" ? K.navy : K.orange}` }} />)}
              <span style={{ marginLeft: 4 }}>{paid}/{c.payments.length} cuotas</span>
            </span>
          )}
        </button>
      </div>
    );
  };

  return (
    <div id="obra" style={{ background: "#fff", border: `1px solid ${K.line}`, borderRadius: 16, padding: 24, display: "flex", flexDirection: "column", gap: 12, scrollMarginTop: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: K.navy }}>Tablero de obra</h3>
        <div style={{ display: "flex", gap: 12, fontSize: 12, color: K.muted, flexWrap: "wrap", alignItems: "center" }}>
          <span>Arrastre cada proyecto a su etapa · el reloj DOM y los cobros se actualizan solos</span>
          {trello && (trello.enabled && trello.webhook
            ? <span style={{ fontWeight: 700, color: "#155E9A" }} title={trello.missingLists.length ? `Faltan columnas en Trello: ${trello.missingLists.join(", ")}` : "Los cambios se reflejan en ambos lados"}>⇄ Sincronizado con Trello{trello.missingLists.length ? " (revisar columnas)" : ""}</span>
            : trello.enabled
              ? <button type="button" style={{ ...btn, minHeight: 0, padding: "4px 10px", fontSize: 12 }} onClick={() => apiRequest("POST", "/api/office/admin/trello/conectar").then(() => { setTrelloMsg("Trello conectado"); qc.invalidateQueries({ queryKey: ["trello-estado"] }); }).catch((e) => setTrelloMsg(`No se pudo conectar: ${(e as Error).message}`))}>Activar sincronización con Trello</button>
              : <span title="Falta guardar la llave de Trello en el servidor">Trello: sin conectar</span>)}
          {trelloMsg && <span style={{ color: K.orangeText }}>{trelloMsg}</span>}
          <label style={{ display: "flex", gap: 6, alignItems: "center" }}>Fecha del movimiento <input type="date" value={moveDate} max={new Date().toLocaleDateString("en-CA")} onChange={(e) => setMoveDate(e.target.value)} style={{ ...input, padding: "4px 8px", fontSize: 12 }} /></label>
        </div>
      </div>
      {data.cards.length === 0 && <p style={{ fontSize: 14, color: K.muted, margin: 0 }}>Aún no hay proyectos. Créelos en Clientes → proyecto; aparecerán aquí en «En elaboración».</p>}
      <div style={{ overflowX: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6,minmax(170px,1fr))", gap: 12, minWidth: 1080 }}>
          {BOARD.map((k) => {
            const items = data.cards.filter((c) => c.stage === k);
            const isOver = over === k && dragId !== null;
            const st = data.stages.find((s) => s.key === k)!;
            return (
              <div key={k} onDragOver={(e) => { e.preventDefault(); if (over !== k) setOver(k); }} onDragLeave={() => setOver((o) => (o === k ? null : o))}
                onDrop={(e) => { e.preventDefault(); const c = data.cards.find((x) => x.id === dragId); setDragId(null); setOver(null); if (c && c.stage !== k) patch(c.id, { stage: k, date: `${moveDate}T12:00:00` }); }}
                style={{ background: isOver ? "#E8F2FA" : K.surface, outline: isOver ? `2px dashed ${K.blue}` : "none", borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 10, minHeight: 180 }}>
                <div style={{ borderTop: `4px solid ${STAGE_COLOR[k]}`, paddingTop: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><b style={{ fontSize: 14, color: K.navy }}>{st.label}</b><span style={{ fontSize: 12, color: K.muted }}>{items.length}</span></div>
                  <div style={{ fontSize: 11, color: K.muted }}>Le toca: {st.turn}</div>
                </div>
                {items.length === 0 && <div style={{ fontSize: 12, color: K.muted }}>{isOver ? "Suelte aquí" : "—"}</div>}
                {items.map((c) => <MiniCard key={c.id} c={c} />)}
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(360px,100%),1fr))", gap: 12 }}>
        {(["pausa", "ejecutado"] as const).map((k) => {
          const items = k === "pausa" ? paused : done;
          const isOver = over === k && dragId !== null;
          const visible = k === "pausa" || showDone;
          return (
            <div key={k} onDragOver={(e) => { e.preventDefault(); if (over !== k) setOver(k); }} onDragLeave={() => setOver((o) => (o === k ? null : o))}
              onDrop={(e) => { e.preventDefault(); const c = data.cards.find((x) => x.id === dragId); setDragId(null); setOver(null); if (c && c.stage !== k) patch(c.id, { stage: k, date: `${moveDate}T12:00:00` }); }}
              style={{ background: isOver ? "#E8F2FA" : K.surface, outline: isOver ? `2px dashed ${K.blue}` : "none", borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <b style={{ fontSize: 14, color: K.navy }}>{k === "pausa" ? "En pausa" : "Proyectos ejecutados"} <span style={{ fontWeight: 400, color: K.muted }}>({items.length})</span></b>
                {k === "ejecutado" && <button type="button" style={{ ...ghost, minHeight: 0, padding: "4px 10px", fontSize: 12 }} onClick={() => setShowDone(!showDone)}>{showDone ? "Ocultar" : "Ver todos"}</button>}
              </div>
              <div style={{ fontSize: 12, color: K.muted }}>{k === "pausa" ? "Proyectos detenidos: ni perdidos ni terminados. Suelte aquí para pausar." : "Suelte aquí un proyecto terminado para archivarlo."}</div>
              {visible && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: 8 }}>{items.map((c) => <MiniCard key={c.id} c={c} />)}</div>}
            </div>
          );
        })}
      </div>

      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open ? `${open.code ? `${open.code} · ` : ""}${open.name}` : "Proyecto"}>
        {open && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontSize: 13, color: K.muted }}>{open.client}{open.comuna ? ` · ${open.comuna}` : ""}{open.permitFileNumber ? ` · expediente ${open.permitFileNumber}` : ""} · en «{label(open.stage)}» hace {open.days} días</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {open.phone && <a href={waLink(open.phone, messageFor(open))} target="_blank" rel="noreferrer" style={btn}>WhatsApp al cliente: mensaje de «{label(open.stage)}» ↗</a>}
              {open.email && <a href={`mailto:${open.email}?subject=${encodeURIComponent(open.name)}&body=${encodeURIComponent(messageFor(open))}`} style={ghost}>Correo</a>}
              <button type="button" style={ghost} onClick={() => go("clientes")}>Ficha completa →</button>
            </div>
            {!open.phone && <div style={{ fontSize: 12, color: K.orangeText }}>El cliente no tiene teléfono registrado: agréguelo en Clientes para usar WhatsApp.</div>}

            <div style={{ background: "#fff", borderRadius: 12, padding: 14, display: "flex", flexDirection: "column", gap: 8 }}>
              <b style={{ fontSize: 14, color: K.navy }}>Mover a otra etapa</b>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {data.stages.filter((s) => s.key !== open.stage).map((s) => <button key={s.key} type="button" style={{ ...ghost, minHeight: 0, padding: "6px 10px", fontSize: 12 }} onClick={() => patch(open.id, { stage: s.key, date: `${moveDate}T12:00:00` })}>{s.label}</button>)}
              </div>
              <div style={{ fontSize: 12, color: K.muted }}>Se registra con la fecha {fechaCL(`${moveDate}T12:00:00`)} (cámbiela arriba del tablero si el movimiento fue otro día).</div>
            </div>

            <div style={{ background: "#fff", borderRadius: 12, padding: 14, display: "flex", flexDirection: "column", gap: 8 }}>
              <b style={{ fontSize: 14, color: K.navy }}>Plazo de la DOM</b>
              {open.clock ? <div style={{ fontSize: 13 }}>Ingresó el {fechaCL(open.clock.start)} · vence el <b>{fechaCL(open.clock.deadline)}</b> ({open.clock.left < 0 ? `vencido hace ${-open.clock.left} días` : `quedan ${open.clock.left} días${open.clock.business ? " hábiles" : ""}`})</div> : <div style={{ fontSize: 13, color: K.muted }}>El reloj corre cuando el proyecto está en «En la DOM».</div>}
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <input style={{ ...input, width: 90 }} inputMode="numeric" aria-label="Días de plazo" placeholder={String(data.defaultDomDays)} value={plazo?.days ?? (open.clock?.custom ? String(open.clock.total) : "")} onChange={(e) => setPlazo({ days: e.target.value.replace(/\D/g, ""), business: plazo?.business ?? open.clock?.business ?? true })} />
                <select style={input} aria-label="Tipo de días" value={(plazo?.business ?? open.clock?.business ?? true) ? "h" : "c"} onChange={(e) => setPlazo({ days: plazo?.days ?? "", business: e.target.value === "h" })}><option value="h">días hábiles</option><option value="c">días corridos</option></select>
                <button type="button" style={btn} disabled={!plazo} onClick={() => patch(open.id, { ...(plazo?.days ? { domDays: Number(plazo.days) } : {}), domBusinessDays: plazo?.business ?? true }).then(() => setPlazo(null))}>Guardar plazo</button>
              </div>
              <div style={{ fontSize: 12, color: K.muted }}>Sin un plazo propio se usan {data.defaultDomDays} días. Los días hábiles descuentan fines de semana y feriados de fecha fija.</div>
            </div>

            <div style={{ background: "#fff", borderRadius: 12, padding: 14, display: "flex", flexDirection: "column", gap: 6 }}>
              <b style={{ fontSize: 14, color: K.navy }}>Cuotas del proyecto</b>
              {open.payments.length === 0 && <div style={{ fontSize: 13, color: K.muted }}>Sin cuotas. Agréguelas en la ficha completa; puede ligar cada una a una etapa (p. ej. «Cálculo de derechos»).</div>}
              {open.payments.map((p) => (
                <div key={p.id} style={{ display: "flex", gap: 8, fontSize: 13, alignItems: "center" }}>
                  <span style={{ width: 10, height: 10, borderRadius: "50%", background: p.status === "paid" ? K.navy : p.triggeredAt ? K.orange : "transparent", border: `1.5px solid ${p.status === "paid" ? K.navy : K.orange}` }} />
                  <span style={{ flex: 1 }}>{p.description}{p.triggerStage ? <span style={{ color: K.muted }}> · al llegar a «{label(p.triggerStage)}»</span> : null}</span>
                  <b>{plata(p.amount)}</b><span style={{ fontSize: 12, color: p.status === "paid" ? K.muted : p.triggeredAt ? K.orangeText : K.muted, width: 80, textAlign: "right" }}>{p.status === "paid" ? "pagada" : p.triggeredAt ? "cobrar ahora" : "pendiente"}</span>
                </div>
              ))}
            </div>

            <div style={{ background: "#fff", borderRadius: 12, padding: 14, display: "flex", flexDirection: "column", gap: 8 }}>
              <b style={{ fontSize: 14, color: K.navy }}>Bitácora</b>
              <div style={{ display: "flex", gap: 6 }}>
                <input style={{ ...input, flex: 1 }} aria-label="Nueva nota" placeholder="Ej. Reingresé el expediente con las respuestas" value={note} onChange={(e) => setNote(e.target.value)} />
                <button type="button" style={btn} disabled={note.length < 2} onClick={() => apiRequest("POST", `/api/office/admin/obra/${open.id}/nota`, { text: note }).then(() => { setNote(""); refresh(); })}>Anotar</button>
              </div>
              {open.log.length === 0 && <div style={{ fontSize: 13, color: K.muted }}>Sin registros aún.</div>}
              {open.log.map((l, i) => (
                <div key={i} style={{ fontSize: 13, borderTop: `1px solid ${K.soft}`, paddingTop: 6 }}>
                  <span style={{ color: K.muted, fontSize: 12 }}>{new Date(l.at).toLocaleString("es-CL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {l.who}</span>
                  <div><b style={{ color: K.navy }}>{l.action}</b>{l.detail ? ` · ${l.detail}` : ""}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
