import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { C, FileGlyph, Panel, PrimaryButton, PulseDot, Stat, StageBars, blueprintBg, clp, fecha, plazoTexto } from "@/components/BrandUI";

type Dash = {
  stages: string[];
  kpis: { activeProjects: number; bimProjects: number; dueThisWeek: number; openRfqs: number; quotes: number; feesOwed: number; invoices: number; incomeMonth: number; receivable: number; overdueCount: number; permitsInProcess: number };
  permits: { id: number; code: string | null; name: string; comuna: string | null; status: string; waitingOn: "DOM" | "nosotros"; days: number | null }[];
  radar: { comuna: string; reviews: number; avgDays: number; observedPct: number }[];
  projects: { id: number; code: string | null; name: string; bim: boolean; stage: number; nextDue: string | null; openTasks: number }[];
  attention: { tone: "red" | "orange"; title: string; detail: string; action: string; tab: string }[];
  recentFiles: { id: number; name: string; kind: string; who: string; at: string }[];
};

const saludo = () => { const h = new Date().getHours(); return h < 12 ? "Buenos días" : h < 20 ? "Buenas tardes" : "Buenas noches"; };
const millones = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toLocaleString("es-CL", { maximumFractionDigits: 1 })} M` : clp(n));

/** Inicio del panel de administración: lo importante arriba y en grande, lo secundario abajo. */
export default function AdminInicio({ go }: { go: (tab: string) => void }) {
  const { data, isError } = useQuery({ queryKey: ["office-dashboard"], queryFn: async () => { const r = await fetch("/api/office/admin/dashboard", { credentials: "include" }); if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Dash>; }, refetchInterval: 60_000 });
  if (isError) return <Panel title="No se pudo cargar el resumen"><p className="m-0 text-[15px] text-[#5B6573]">El servidor no respondió. Si acaba de publicar cambios, actualice el servidor y recargue esta página.</p></Panel>;
  if (!data) return <p className="text-[#5B6573]">Cargando el resumen...</p>;
  const k = data.kpis;
  const n = data.attention.length;
  const first = data.attention[0];
  return (
    <div className="space-y-6">
      <section className="rounded-2xl text-white px-7 sm:px-8 py-7 flex flex-wrap gap-6 items-center justify-between" style={blueprintBg()}>
        <div>
          <div className="text-[15px] text-[#D6E4F2] first-letter:uppercase">{new Date().toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" })}</div>
          <h1 className="text-white m-0 mt-1.5 text-[28px] sm:text-[32px] font-extrabold tracking-tight">{saludo()}. {n === 0 ? "No hay acciones pendientes." : `Hoy tiene ${n} acci${n === 1 ? "ón pendiente" : "ones pendientes"}.`}</h1>
        </div>
        {n > 0 && <PrimaryButton onClick={() => go(first.tab)} className="motion-safe:animate-pulse">Revisar ahora</PrimaryButton>}
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Ingresos del mes" value={millones(k.incomeMonth)} note="Pagos de clientes recibidos" />
        <Stat label="Por cobrar" value={millones(k.receivable)} note={k.overdueCount ? `${k.overdueCount} cobro${k.overdueCount === 1 ? "" : "s"} vencido${k.overdueCount === 1 ? "" : "s"}` : "Nada vencido"} accent={k.overdueCount > 0} />
        <Stat label="Permisos en trámite" value={k.permitsInProcess} note={`${data.permits.filter((p) => p.waitingOn === "nosotros").length} esperan nuestra respuesta`} accent={data.permits.some((p) => p.waitingOn === "nosotros")} />
        <Stat label="Proyectos activos" value={k.activeProjects} note={k.bimProjects ? `${k.bimProjects} con BIM` : "Ninguno con BIM"} />
        <Stat label="Entregas en 7 días" value={k.dueThisWeek} note="De los colaboradores" accent={k.dueThisWeek > 0} />
        <Stat label="Cotizaciones abiertas" value={k.openRfqs} note={`${k.quotes} oferta${k.quotes === 1 ? "" : "s"} recibida${k.quotes === 1 ? "" : "s"}`} />
        <Stat label="Honorarios por pagar" value={millones(k.feesOwed)} note={`${k.invoices} boleta${k.invoices === 1 ? "" : "s"} recibida${k.invoices === 1 ? "" : "s"}`} />
      </section>

      <div className="flex flex-wrap gap-6 items-start">
        <Panel className="flex-[999_1_560px] min-w-0" title="Proyectos en curso" aside={<button type="button" onClick={() => go("archivo")} className="text-sm font-semibold text-[#C2410C]">Ver archivo completo</button>}>
          {data.projects.length === 0 && <p className="text-[15px] text-[#5B6573] m-0">Aún no hay proyectos con tareas. Cree un cliente y su proyecto, y luego asigne tareas en "Oficina".</p>}
          {data.projects.map((p, i) => {
            const d = plazoTexto(p.nextDue);
            return (
              <div key={p.id} className={`py-4 ${i ? "border-t border-[#EEF2F6]" : ""}`}>
                <div className="flex items-center gap-3 flex-wrap">
                  {p.code && <span className="text-xs font-bold text-[#155E9A] bg-[#E8F2FA] px-2 py-0.5 rounded-md">{p.code}</span>}
                  <span className="text-base font-semibold text-[#0F172A]">{p.name}</span>
                  {p.bim && <span className="text-[13px] text-[#5B6573]">BIM</span>}
                  <span className="ml-auto text-[13px] font-bold" style={{ color: p.nextDue ? d.color : C.muted }}>{p.nextDue ? d.text : `${p.openTasks} tarea${p.openTasks === 1 ? "" : "s"} sin fecha`}</span>
                </div>
                <div className="mt-3"><StageBars stages={data.stages} current={p.stage} /></div>
              </div>
            );
          })}
        </Panel>

        <aside className="flex-[1_1_340px] min-w-0 flex flex-col gap-5">
          <Panel tone={n ? "alert" : undefined} title={<>{n > 0 && <PulseDot />}{n ? "Requiere su atención" : "Todo al día"}</>}>
            {n === 0 && <p className="text-sm text-[#5B6573] m-0">No hay entregas por revisar, cotizaciones por decidir ni anticipos pendientes.</p>}
            <div className="flex flex-col gap-3">
              {data.attention.map((a, i) => (
                <div key={i} className={`flex gap-3 items-center p-3 rounded-xl ${a.tone === "red" ? "bg-[#FEF2F2]" : "bg-[#FFF7ED]"}`}>
                  <div className="flex-1 min-w-0"><div className={`text-sm font-semibold ${a.tone === "red" ? "text-[#991B1B]" : "text-[#9A3412]"}`}>{a.title}</div><div className="text-[13px] text-[#5B6573]">{a.detail}</div></div>
                  <button type="button" onClick={() => go(a.tab)} className="text-[13px] font-bold bg-[#0F172A] text-white px-3 py-2 rounded-lg">{a.action}</button>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Permisos en trámite">
            {data.permits.length === 0 && <p className="text-sm text-[#5B6573] m-0">No hay expedientes en la DOM. Registre los hitos en la ficha de cada proyecto (Clientes → proyecto → Hitos del permiso).</p>}
            {data.permits.map((p, i) => {
              const ours = p.waitingOn === "nosotros";
              return (
                <div key={p.id} className={`flex gap-3 items-center py-2.5 ${i ? "border-t border-[#EEF2F6]" : ""}`}>
                  <span className={`w-2.5 h-2.5 rounded-full flex-none ${ours ? "bg-[#C2410C]" : "bg-[#1E7DBE]"}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-[#0F172A] truncate">{p.code ? `${p.code} · ` : ""}{p.name}</div>
                    <div className="text-xs text-[#5B6573]">{p.comuna ? `DOM ${p.comuna} · ` : ""}{ours ? "Esperan nuestra respuesta" : "En revisión de la DOM"}</div>
                  </div>
                  <span className={`text-[13px] font-bold ${ours ? "text-[#C2410C]" : "text-[#155E9A]"}`}>{p.days === null ? "sin fecha" : `${p.days} días`}</span>
                </div>
              );
            })}
          </Panel>
          <Panel title="Radar DOM">
            {data.radar.length === 0 ? (
              <p className="text-sm text-[#5B6573] m-0">Se llena solo a medida que registra ingresos y respuestas de la DOM. Con unas pocas revisiones verá cuántos días demora cada comuna y cuánto observa.</p>
            ) : (
              <table className="w-full text-[13px]">
                <thead><tr className="text-left text-[#5B6573]"><th className="font-semibold pb-1.5">Comuna</th><th className="font-semibold pb-1.5 text-right">Días prom.</th><th className="font-semibold pb-1.5 text-right">Observa</th></tr></thead>
                <tbody>
                  {data.radar.map((r) => (
                    <tr key={r.comuna} className="border-t border-[#EEF2F6]">
                      <td className="py-2 font-semibold text-[#0F172A]">{r.comuna} <span className="font-normal text-[#5B6573]">({r.reviews})</span></td>
                      <td className="py-2 text-right font-bold text-[#155E9A]">{r.avgDays}</td>
                      <td className="py-2 text-right font-bold" style={{ color: r.observedPct >= 50 ? "#C2410C" : "#0F172A" }}>{r.observedPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
          <Panel title="Archivos recién subidos">
            {data.recentFiles.length === 0 && <p className="text-sm text-[#5B6573] m-0">Aún no hay archivos de colaboradores.</p>}
            {data.recentFiles.map((f, i) => (
              <div key={f.id} className={`flex gap-3 items-center py-2.5 ${i ? "border-t border-[#EEF2F6]" : ""}`}>
                <FileGlyph name={f.name} size="sm" />
                <div className="min-w-0 flex-1"><div className="text-[13px] font-semibold text-[#0F172A] truncate">{f.name}</div><div className="text-xs text-[#5B6573]">{f.kind === "invoice" ? "Boleta" : f.who} · {fecha(f.at)}</div></div>
              </div>
            ))}
          </Panel>
          {first && (
            <section className="bg-[#E8F2FA] rounded-2xl p-5 flex gap-3.5 items-start">
              <Sparkles className="w-7 h-7 text-[#1E7DBE] flex-none" aria-hidden="true" />
              <div><div className="text-sm font-bold text-[#0F172A]">Siguiente paso sugerido</div><div className="text-sm text-[#263238] mt-1">{first.title}. {first.detail}.</div>
                <button type="button" onClick={() => go(first.tab)} className="mt-2.5 text-sm font-bold text-[#C2410C]">{first.action} ahora</button></div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
