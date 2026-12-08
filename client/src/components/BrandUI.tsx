import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import logoImg from "@assets/ArquitectoChile.com_Logo_1771886286621.webp";

/**
 * Piezas visuales comunes de los paneles (administración, colaboradores y clientes).
 * Colores del sitio web (DESIGN.md): "plano azul" #1E4E86 con grilla blanca,
 * azul oscuro #0F172A para textos fuertes y naranjo #F97316 (texto blanco) solo para acciones.
 */
export const C = {
  navy: "#0F172A", orange: "#F97316", orangeText: "#C2410C", blueprint: "#1E4E86", blue: "#1E7DBE",
  ink: "#263238", muted: "#5B6573", surface: "#F4F7FA", line: "#E3E8EE", red: "#DC2626",
};

export const blueprintBg = (cell = 32): React.CSSProperties => ({
  backgroundColor: C.blueprint,
  backgroundImage: "linear-gradient(rgba(255,255,255,.11) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.11) 1px,transparent 1px)",
  backgroundSize: `${cell}px ${cell}px`,
});

export const clp = (n: number | string) => `$${Math.round(Number(n)).toLocaleString("es-CL")}`;
export const fecha = (d: string | Date | null, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => (d ? new Date(d).toLocaleDateString("es-CL", opts) : "sin fecha");
export const diasHasta = (d: string | null) => (d ? Math.ceil((new Date(d).getTime() - Date.now()) / 86_400_000) : null);
export function plazoTexto(d: string | null) {
  const n = diasHasta(d);
  if (n === null) return { text: "Sin fecha", color: C.muted };
  if (n < 0) return { text: `Atrasado ${-n} día${-n === 1 ? "" : "s"}`, color: C.red };
  if (n === 0) return { text: "Se entrega hoy", color: C.orangeText };
  if (n === 1) return { text: "Se entrega mañana", color: C.orangeText };
  return { text: `Entrega en ${n} días`, color: n <= 3 ? C.orangeText : C.muted };
}

export type NavItem = { key: string; label: string };

/** Barra superior: logo, pestañas, "Volver al sitio" y la persona. */
export function BrandHeader({ nav, active, onNav, badge, initials, avatarColor = C.navy, onLogout, navTour }: { nav?: NavItem[]; active?: string; onNav?: (k: string) => void; badge?: string; initials?: string; avatarColor?: string; onLogout?: () => void; navTour?: string }) {
  const [menu, setMenu] = useState(false);
  return (
    <header className="bg-white border-b border-[#E3E8EE] sticky top-0 z-30">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-3 flex items-center gap-4 sm:gap-7 flex-wrap">
        {/* Nombre de marca en texto: el logo a tamaño de barra se ve diminuto (mínimo 120 px según la guía) */}
        <a href="/" aria-label="Ir al sitio de ArquitectoChile.com" className="text-[19px] sm:text-[21px] font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap leading-none">
          ArquitectoChile<span className="text-[#F97316]">.com</span>
        </a>
        {badge && <span className="hidden sm:inline ml-2 text-[13px] font-semibold text-[#155E9A] bg-[#E8F2FA] px-2.5 py-1 rounded-full">{badge}</span>}
        {nav && (
          <nav data-tour={navTour} className="flex gap-1 flex-wrap order-3 sm:order-none w-full sm:w-auto" aria-label="Secciones">
            {nav.map((n) => (
              <button key={n.key} type="button" onClick={() => onNav?.(n.key)} aria-current={active === n.key ? "page" : undefined}
                className={`px-3.5 py-2 rounded-lg text-[15px] font-semibold transition-colors ${active === n.key ? "text-[#0F172A] bg-[#F4F7FA] shadow-[inset_0_-3px_0_#F97316]" : "text-[#5B6573] hover:text-[#0F172A]"}`}>
                {n.label}
              </button>
            ))}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-4 text-sm">
          <a href="/" className="text-[#5B6573] hover:text-[#0F172A] flex items-center gap-1"><ChevronLeft className="w-4 h-4" aria-hidden="true" />Volver al sitio</a>
          {initials && (
            <div className="relative">
              <button type="button" onClick={() => setMenu(!menu)} aria-label="Mi cuenta" aria-expanded={menu}
                className="w-9 h-9 rounded-full text-white font-bold text-[13px] flex items-center justify-center" style={{ background: avatarColor }}>{initials}</button>
              {menu && onLogout && (
                <div className="absolute right-0 mt-2 bg-white border border-[#E3E8EE] rounded-xl shadow-lg py-1 w-40 z-40">
                  <button type="button" onClick={onLogout} className="w-full text-left px-4 py-2 text-sm hover:bg-[#F4F7FA]">Cerrar sesión</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export const iniciales = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "AC";

/** Punto rojo que late: solo para lo que de verdad requiere acción. */
export function PulseDot({ color = C.red }: { color?: string }) {
  return <span className="inline-block w-2.5 h-2.5 rounded-full motion-safe:animate-pulse flex-none" style={{ background: color }} aria-hidden="true" />;
}

/** Ficha de archivo: el tipo se reconoce por color y sigla (PDF rojo, DWG/IFC azul, imágenes verdes). */
export function FileGlyph({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const ext = (name.split(".").pop() || "").toUpperCase().slice(0, 4);
  const bg = ext === "PDF" ? "#DC2626" : ["DWG", "IFC", "PLN", "PLA", "RVT", "DXF"].includes(ext) ? C.blue : ["JPG", "JPEG", "PNG", "WEBP"].includes(ext) ? "#15803D" : ["DOC", "DOCX"].includes(ext) ? "#1D4ED8" : ["XLS", "XLSX", "CSV"].includes(ext) ? "#166534" : "#5B6573";
  const dims = size === "sm" ? "w-9 h-11 text-[10px] pb-1.5" : size === "lg" ? "w-14 h-[68px] text-xs pb-2" : "w-10 h-12 text-[11px] pb-1.5";
  return (
    <div className={`${dims} rounded-md text-white font-extrabold flex items-end justify-center flex-none relative`} style={{ background: bg }} aria-hidden="true">
      <span className="absolute top-0 right-0 w-3 h-3 bg-white/35 rounded-bl-md" />
      {ext || "ARCH"}
    </div>
  );
}

export function Pill({ tone, children }: { tone: "green" | "red" | "blue" | "orange" | "gray"; children: ReactNode }) {
  const map = { green: "bg-[#DCFCE7] text-[#166534]", red: "bg-[#FEE2E2] text-[#991B1B]", blue: "bg-[#E8F2FA] text-[#155E9A]", orange: "bg-[#FFF1E6] text-[#9A3412]", gray: "bg-[#F1F4F7] text-[#475260]" };
  return <span className={`text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${map[tone]}`}>{children}</span>;
}

/** Barras de etapas: lo hecho en marino, la etapa actual en naranjo, lo que viene en gris. */
export function StageBars({ stages, current, dark = false }: { stages: readonly string[] | { label: string; date?: string }[]; current: number; dark?: boolean }) {
  const items = (stages as (string | { label: string; date?: string })[]).map((s) => (typeof s === "string" ? { label: s } : s));
  return (
    <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}>
      {items.map((s, i) => {
        const done = i < current, now = i === current;
        const bar = now ? C.orange : done ? (dark ? "#fff" : C.navy) : dark ? "rgba(255,255,255,.25)" : C.line;
        const text = now ? (dark ? "#fff" : C.orangeText) : done ? (dark ? "#fff" : C.navy) : dark ? "#AFC4DA" : "#8A94A1";
        return (
          <li key={s.label} aria-current={now ? "step" : undefined}>
            <div className="h-2 rounded" style={{ background: bar }} />
            <div className="text-xs mt-1.5 leading-tight" style={{ color: text, fontWeight: now ? 700 : 500 }}>{s.label}</div>
            {"date" in s && s.date && <div className="text-[11px] mt-0.5" style={{ color: dark ? "#AFC4DA" : C.muted }}>{s.date}</div>}
          </li>
        );
      })}
    </ol>
  );
}

/** Línea de tiempo grande con círculos (vista principal del colaborador). */
export function BigTimeline({ steps }: { steps: { label: string; date: string; state: "done" | "now" | "next" }[] }) {
  const doneCount = steps.filter((s) => s.state === "done").length;
  const pct = steps.length > 1 ? Math.min(100, (doneCount / (steps.length - 1)) * 100) : 0;
  return (
    <div className="relative mt-2 overflow-x-auto">
      <div className="relative min-w-[560px]">
        <div className="absolute left-6 right-6 top-[22px] h-[3px] bg-[#E3E8EE]" />
        <div className="absolute left-6 top-[22px] h-[3px] bg-[#0F172A]" style={{ width: `calc((100% - 48px) * ${pct / 100})` }} />
        <ol className="relative grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0,1fr))` }}>
          {steps.map((s, i) => (
            <li key={s.label} className="flex flex-col items-center text-center gap-2" aria-current={s.state === "now" ? "step" : undefined}>
              <div className="w-12 h-12 rounded-full border-[3px] flex items-center justify-center font-extrabold text-[15px]"
                style={s.state === "done" ? { background: C.navy, borderColor: C.navy, color: "#fff" } : s.state === "now" ? { background: "#fff", borderColor: C.orange, color: C.orangeText } : { background: "#fff", borderColor: C.line, color: "#8A94A1" }}>
                {s.state === "done" ? "✓" : i + 1}
              </div>
              <div className="text-sm font-bold text-[#0F172A]">{s.label}</div>
              <div className="text-xs text-[#5B6573]">{s.date}</div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function Panel({ title, aside, children, tone, className = "", ...rest }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; tone?: "alert"; className?: string } & Omit<React.HTMLAttributes<HTMLElement>, "title">) {
  return (
    <section {...rest} className={`bg-white rounded-2xl border p-5 sm:p-6 ${tone === "alert" ? "border-[#F5C2C2]" : "border-[#E3E8EE]"} ${className}`}>
      {(title || aside) && (
        <div className="flex items-baseline justify-between gap-3 mb-4 flex-wrap">
          {title && <h2 className="m-0 text-lg sm:text-xl font-bold text-[#0F172A] flex items-center gap-2.5">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ value, label, note, accent }: { value: ReactNode; label: string; note?: string; accent?: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E3E8EE] px-5 py-4">
      <div className="text-[13px] text-[#5B6573]">{label}</div>
      <div className="text-[34px] sm:text-[40px] font-extrabold leading-tight mt-1 tabular-nums" style={{ color: accent ? C.orangeText : C.navy }}>{value}</div>
      {note && <div className="text-[13px] text-[#5B6573] mt-0.5">{note}</div>}
    </div>
  );
}

export function PrimaryButton({ children, className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...rest} className={`bg-[#F97316] text-white font-bold text-[15px] px-5 py-3 rounded-[10px] hover:bg-[#EA580C] disabled:opacity-50 focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] ${className}`}>{children}</button>;
}
export function GhostButton({ children, className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...rest} className={`bg-white border-[1.5px] border-[#D5DCE4] text-[#0F172A] font-semibold text-[15px] px-4 py-2.5 rounded-[10px] hover:border-[#0F172A] disabled:opacity-50 ${className}`}>{children}</button>;
}

/** Panel lateral que se desliza (detalle de una tarea o cotización). */
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-[#0F172A]/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-[640px] h-full bg-[#F4F7FA] overflow-y-auto shadow-2xl motion-safe:animate-[slidein_.25s_ease-out]">
        <div className="sticky top-0 bg-white border-b border-[#E3E8EE] px-6 py-4 flex items-center justify-between z-10">
          <h2 className="m-0 text-lg font-bold text-[#0F172A]">{title}</h2>
          <button type="button" onClick={onClose} className="text-[#5B6573] hover:text-[#0F172A] text-sm font-semibold">Cerrar</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

/**
 * Guía de bienvenida sobre la pantalla real: el fondo se difumina y oscurece,
 * la zona explicada queda iluminada y una tarjeta muestra el paso (1 de 5, 2 de 5…).
 * Cada paso apunta a un elemento con data-tour="nombre".
 */
export type TourStep = { target: string; title: string; body: string };
export function GuidedTour({ steps, onFinish, finishLabel = "Comenzar" }: { steps: TourStep[]; onFinish: () => void; finishLabel?: string }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const step = steps[i];
  useLayoutEffect(() => {
    const el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null;
    if (!el) { setRect(null); return; }
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    const measure = () => setRect(el.getBoundingClientRect());
    const t = setTimeout(measure, 350);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => { clearTimeout(t); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
  }, [step.target]);
  useEffect(() => { card.current?.focus(); }, [i]);
  const pad = 10;
  const r = rect ? { x: rect.left - pad, y: rect.top - pad, w: rect.width + pad * 2, h: rect.height + pad * 2 } : null;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const cardW = Math.min(400, vw - 32);
  let cx = 16, cy = 16;
  if (r) {
    const below = r.y + r.h + 16, above = r.y - 16;
    if (vh - below > 260) { cy = below; cx = r.x; }
    else if (above > 260) { cy = above - 250; cx = r.x; }
    else if (vw - (r.x + r.w) > cardW + 24) { cx = r.x + r.w + 16; cy = r.y; }
    else { cx = Math.max(16, r.x - cardW - 16); cy = r.y; }
    cx = Math.min(Math.max(16, cx), vw - cardW - 16);
    cy = Math.min(Math.max(16, cy), vh - 270);
  } else { cx = (vw - cardW) / 2; cy = vh / 3; }
  const veil = "absolute bg-[#0F172A]/60 backdrop-blur-[3px] transition-all duration-300";
  return (
    <div className="fixed inset-0 z-[60]" aria-live="polite">
      {r ? (
        <>
          <div className={veil} style={{ left: 0, top: 0, width: "100%", height: Math.max(0, r.y) }} />
          <div className={veil} style={{ left: 0, top: r.y + r.h, width: "100%", bottom: 0 }} />
          <div className={veil} style={{ left: 0, top: r.y, width: Math.max(0, r.x), height: r.h }} />
          <div className={veil} style={{ left: r.x + r.w, top: r.y, right: 0, height: r.h }} />
          <div className="absolute rounded-2xl pointer-events-none transition-all duration-300" style={{ left: r.x, top: r.y, width: r.w, height: r.h, boxShadow: "0 0 0 4px #F97316" }} />
        </>
      ) : <div className={`${veil} inset-0`} />}
      <div ref={card} tabIndex={-1} role="dialog" aria-label={`Paso ${i + 1} de ${steps.length}: ${step.title}`}
        className="absolute bg-white rounded-2xl p-6 shadow-2xl outline-none motion-safe:animate-[fadeup_.3s_ease-out]" style={{ left: cx, top: cy, width: cardW }}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#C2410C] bg-[#FFF1E6] px-2.5 py-1 rounded-full">Paso {i + 1} de {steps.length}</span>
          <button type="button" onClick={onFinish} className="text-[13px] text-[#5B6573] hover:text-[#0F172A]">Saltar guía</button>
        </div>
        <h3 className="mt-3.5 mb-1.5 text-[22px] font-extrabold text-[#0F172A]">{step.title}</h3>
        <p className="m-0 text-[15px] leading-relaxed text-[#263238]">{step.body}</p>
        <div className="flex items-center gap-2 mt-5">
          {steps.map((_, k) => <span key={k} className="h-2 rounded transition-all" style={{ width: k === i ? 22 : 8, background: k === i ? C.orange : k < i ? C.navy : C.line }} />)}
          <div className="ml-auto flex gap-2">
            {i > 0 && <GhostButton onClick={() => setI(i - 1)} className="!py-2 !text-sm">Atrás</GhostButton>}
            <PrimaryButton onClick={() => (i === steps.length - 1 ? onFinish() : setI(i + 1))} className="!py-2 !text-sm">{i === steps.length - 1 ? finishLabel : "Siguiente"}</PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Botón de Google (Google Identity Services). Solo aparece si el servidor tiene el ID de Google configurado. */
export function GoogleButton({ endpoint, onSuccess, onError, onReady }: { endpoint: string; onSuccess: (data: any) => void; onError: (status: number) => void; onReady?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/portal/config", { credentials: "include" }).then((r) => (r.ok ? r.json() : null)).then((cfg) => {
      if (cancelled || !cfg?.googleClientId) return;
      const boot = () => {
        const g = (window as any).google?.accounts?.id;
        if (!g || !box.current) return;
        g.initialize({
          client_id: cfg.googleClientId,
          callback: async (resp: { credential: string }) => {
            const { apiRequest } = await import("@/lib/queryClient");
            try { const res = await apiRequest("POST", endpoint, { credential: resp.credential }); onSuccess(await res.json()); }
            catch (e) { const m = String(e).match(/^(\d{3})/); onError(m ? Number(m[1]) : 0); }
          },
        });
        g.renderButton(box.current, { theme: "outline", size: "large", width: Math.min(400, box.current.clientWidth || 360), text: "continue_with", locale: "es", shape: "rectangular" });
        setReady(true);
        onReady?.();
      };
      if ((window as any).google?.accounts?.id) return boot();
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = boot;
      document.head.appendChild(s);
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [endpoint, onSuccess, onError, onReady]);
  return <div ref={box} className={ready ? "min-h-[44px]" : ""} />;
}

/** Ilustración del plano para la pantalla de ingreso (casa con cotas, eje, norte y timbre de aprobado). */
export function BlueprintHouse() {
  return (
    <svg viewBox="0 0 620 400" className="w-full max-w-[560px]" aria-hidden="true" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 330H600" strokeWidth="5" />
      <path d="M30 338l12 12M70 338l12 12M110 338l12 12M150 338l12 12M190 338l12 12M230 338l12 12M270 338l12 12M310 338l12 12M350 338l12 12M390 338l12 12M430 338l12 12M470 338l12 12M510 338l12 12M550 338l12 12" strokeWidth="1.2" opacity=".55" />
      <path d="M110 330V170L250 90L390 170V330" strokeWidth="3.5" />
      <path d="M390 330V210H540V330" strokeWidth="3.5" />
      <path d="M380 210L465 160L550 210" strokeWidth="3" />
      <path d="M160 200h60v50h-60zM280 200h60v50h-60zM420 240h50v40h-50z" strokeWidth="2" />
      <path d="M220 330V270h60v60" strokeWidth="2.5" />
      <path d="M190 200v50M310 200v50" strokeWidth="1" />
      <path d="M250 40V380" strokeWidth="1" strokeDasharray="6 6" opacity=".6" />
      <path d="M110 375H390" strokeWidth="1.2" />
      <path d="M104 381l12-12M384 381l12-12" strokeWidth="1.6" />
      <path d="M110 368v14M390 368v14" strokeWidth="1" />
      <path d="M572 64v-34M572 30l-8 16M572 30l8 16" strokeWidth="2" />
      <circle cx="572" cy="56" r="20" strokeWidth="1.2" />
      <g transform="rotate(-12 505 118)"><rect x="440" y="94" width="130" height="48" rx="8" stroke="#F97316" strokeWidth="3" /><path d="M458 118l14 12 24-26" stroke="#F97316" strokeWidth="3.5" /><path d="M510 112h44M510 126h30" stroke="#F97316" strokeWidth="3" /></g>
    </svg>
  );
}

/** Pantalla de ingreso común: plano a la izquierda, formulario a la derecha. */
export function AccessLayout({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-wrap bg-white text-[#263238]">
      <section className="flex-[1_1_520px] min-h-[380px] text-white px-8 sm:px-16 py-12 flex flex-col justify-between gap-10" style={blueprintBg(24)}>
        <BlueprintHouse />
        <div className="max-w-[520px]">
          <h1 className="text-white m-0 text-[34px] sm:text-[44px] leading-[1.08] font-extrabold tracking-tight">Todo su proyecto, en un solo plano.</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-[#D6E4F2]">Planos, plazos, pagos y equipo de trabajo, al día y a la vista. Para clientes, colaboradores y la administración de ArquitectoChile.com.</p>
        </div>
      </section>
      <section className="flex-[1_1_440px] flex items-center justify-center px-6 sm:px-8 py-12">
        <div className="w-full max-w-[400px] flex flex-col gap-5">
          <img src={logoImg} alt="ArquitectoChile.com" className="h-20 w-auto self-start -ml-1" />
          <div>
            <h2 className="m-0 text-[28px] font-extrabold text-[#0F172A] tracking-tight">{title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#5B6573]">{intro}</p>
          </div>
          {children}
          <a href="/" className="text-sm font-semibold text-[#5B6573] hover:text-[#0F172A] flex items-center gap-1 mt-1"><ChevronLeft className="w-4 h-4" aria-hidden="true" />Volver a arquitectochile.com</a>
        </div>
      </section>
    </div>
  );
}
