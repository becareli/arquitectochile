import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarClock, CreditCard, FileText, Loader2, Play } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { apiRequest } from "@/lib/queryClient";
import { blueprintBg } from "@/components/BrandUI";
import Footer from "@/components/footer";
import logoImg from "@assets/ArquitectoChile.com_Logo_1771886286621.webp";

/**
 * Bienvenida del cliente (se ve una sola vez, al convertirse en cliente).
 * Colores del sitio (DESIGN.md): #0F172A, naranjo #F97316 con texto blanco, plano azul. Trato de usted.
 */
function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

const STEPS = [
  { icon: CalendarClock, title: "En qué va su proyecto", text: "Cada etapa como el seguimiento de un pedido, con el próximo paso y su fecha estimada." },
  { icon: FileText, title: "Sus documentos", text: "Planos por versión, la última arriba; el expediente que entregamos a la DOM y su permiso." },
  { icon: CreditCard, title: "Sus pagos", text: "Presupuesto aprobado, pagos realizados y pendientes, con sus boletas." },
];

type MeData = { client: { name: string; welcomeSeen: boolean }; projects?: { welcomeVideoUrl?: string | null }[]; defaultWelcomeVideo?: string | null };

export default function PortalClienteBienvenida() {
  useSEO({
    title: "Bienvenido | Portal Cliente - ArquitectoChile.com",
    description: "Bienvenida al portal de clientes de ArquitectoChile.com.",
    path: "/portal-cliente/bienvenida",
    noindex: true,
  });

  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const [newsletter, setNewsletter] = useState(true);
  const [saving, setSaving] = useState(false);

  const me = useQuery({
    queryKey: ["portal-me"],
    queryFn: async () => {
      const res = await fetch("/api/portal/me", { credentials: "include" });
      if (res.status === 401) return null;
      return res.json() as Promise<MeData>;
    },
    retry: false,
  });

  if (me.isLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#1E4E86]" /></div>;
  if (!me.data) {
    setTimeout(() => setLocation("/portal-cliente/login"), 0);
    return null;
  }

  const first = me.data.client.name.split(" ")[0];
  const vid = youtubeId(me.data.projects?.[0]?.welcomeVideoUrl || me.data.defaultWelcomeVideo);

  async function enter() {
    setSaving(true);
    await apiRequest("POST", "/api/portal/welcome/seen", { newsletterOptIn: newsletter }).catch(() => undefined);
    // La oficina lee estos datos del caché: se marca la bienvenida como vista para no volver aquí en bucle
    qc.setQueryData<MeData | null>(["portal-me"], (d) => (d ? { ...d, client: { ...d.client, welcomeSeen: true } } : d));
    await qc.invalidateQueries({ queryKey: ["portal-me"] });
    setLocation("/portal-cliente/mi-proyecto");
  }

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#263238] flex flex-col">
      <header className="bg-white border-b border-[#E3E8EE]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <a href="/" className="text-[19px] sm:text-[21px] font-extrabold tracking-tight text-[#0F172A]">ArquitectoChile<span className="text-[#F97316]">.com</span></a>
          <span className="text-[13px] font-semibold text-[#1E4E86] bg-[#EEF4FA] rounded-full px-3 py-1">Portal del cliente</span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1100px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
        {/* Saludo con el logo */}
        <section className="rounded-2xl text-white px-6 sm:px-10 py-8 sm:py-10 flex flex-col-reverse md:flex-row md:items-center gap-6" style={blueprintBg(24)}>
          <div className="flex-1">
            <p className="m-0 text-[14px] font-semibold text-[#D6E4F2]">Bienvenido a su portal</p>
            <h1 className="m-0 mt-2 text-[30px] sm:text-[40px] font-extrabold leading-tight tracking-tight text-white">Hola {first}, gracias por confiar en ArquitectoChile.com</h1>
            <p className="mt-3 mb-0 max-w-[600px] text-[16px] leading-relaxed text-[#D6E4F2]">Desde hoy, todo su proyecto está en un solo lugar: en qué etapa va, quién tiene el próximo paso, sus planos y sus pagos.</p>
          </div>
          <div className="self-center shrink-0 w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-white shadow-2xl ring-8 ring-white/15 flex items-center justify-center">
            <img src={logoImg} alt="ArquitectoChile.com" className="w-[82%] h-auto" />
          </div>
        </section>

        {/* Video de bienvenida, con esquinas redondeadas */}
        <section className="rounded-2xl overflow-hidden shadow-xl border border-[#E3E8EE] bg-[#0F172A]">
          {vid ? (
            <div className="aspect-video">
              <iframe className="w-full h-full" src={`https://www.youtube-nocookie.com/embed/${vid}?rel=0&modestbranding=1&hl=es`} title="Bienvenida del arquitecto Patricio Becar" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen />
            </div>
          ) : (
            <div className="aspect-video flex flex-col items-center justify-center gap-4 text-white text-center px-6" style={blueprintBg(32)}>
              <span className="w-20 h-20 rounded-full bg-white/15 ring-2 ring-white/40 flex items-center justify-center"><Play className="w-9 h-9 ml-1" aria-hidden="true" /></span>
              <div>
                <p className="m-0 text-[18px] font-bold">Video de bienvenida</p>
                <p className="m-0 mt-1 text-[14px] text-[#D6E4F2]">Muy pronto: el arquitecto Patricio Becar le muestra cómo usar su portal.</p>
              </div>
            </div>
          )}
        </section>

        {/* Qué encontrará */}
        <section className="grid sm:grid-cols-3 gap-4">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="bg-white rounded-2xl border border-[#E3E8EE] p-5">
              <span className="w-11 h-11 rounded-lg bg-[#EEF4FA] flex items-center justify-center"><Icon className="w-6 h-6 text-[#1E4E86]" aria-hidden="true" /></span>
              <h2 className="m-0 mt-3 text-[17px] font-bold text-[#0F172A]">{title}</h2>
              <p className="m-0 mt-1.5 text-[15px] leading-relaxed text-[#5B6573]">{text}</p>
            </div>
          ))}
        </section>

        {/* Entrar */}
        <section className="bg-white rounded-2xl border border-[#E3E8EE] p-6 sm:p-8 flex flex-col gap-5">
          <label className="flex items-start gap-3 text-[15px] text-[#475569] cursor-pointer">
            <input type="checkbox" className="mt-1 w-4 h-4 accent-[#F97316]" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} />
            <span>Quiero recibir el boletín de ArquitectoChile.com con consejos para cuidar y valorizar mi propiedad. Puedo cancelarlo cuando quiera.</span>
          </label>
          <button type="button" onClick={enter} disabled={saving}
            className="w-full sm:w-auto sm:self-start inline-flex items-center justify-center gap-2 bg-[#F97316] text-white font-bold text-[17px] px-8 py-4 rounded-[12px] hover:bg-[#EA580C] disabled:opacity-70 transition-colors">
            {saving ? <><Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />Entrando...</> : <>Entrar a mi proyecto<ArrowRight className="w-5 h-5" aria-hidden="true" /></>}
          </button>
        </section>
      </main>
      <Footer />
    </div>
  );
}
