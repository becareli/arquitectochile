import { ArrowRight, FileText, Landmark, Receipt, ClipboardList, KeyRound, ShieldCheck, Smartphone, UserPlus, Compass, FolderOpen } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useSEO } from "@/hooks/useSEO";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { blueprintBg } from "@/components/BrandUI";
import { ReviewsMarquee } from "@/components/portal-prospect-home";
import { OficinaCliente } from "@/pages/portal-cliente-mi-proyecto";
import { PortalEjemploProvider } from "@/components/portal-ejemplo";
import logoImg from "@assets/ArquitectoChile.com_Logo_1771886286621.webp";

/**
 * Presentación pública del portal de clientes. Una sola puerta: todo lleva a /portal-cliente/login,
 * donde la persona entra con Google o su correo (prospecto → sala de ventas; cliente → su proyecto).
 * Colores del sitio (DESIGN.md): #0F172A, naranjo #F97316 con texto blanco, plano azul #1E4E86.
 */
const LOGIN = "/portal-cliente/login";

const INCLUYE = [
  { icon: FileText, title: "Planos y documentos", text: "Planos, especificaciones, renders y certificados de su proyecto, siempre en su última versión y listos para descargar." },
  { icon: Landmark, title: "Su expediente en la DOM", text: "Una línea de tiempo con cada etapa del trámite en la Dirección de Obras: ingreso, observaciones, respuesta y aprobación." },
  { icon: Receipt, title: "Pagos y boletas", text: "Qué está pagado, qué falta y cuándo vence, con sus boletas descargables." },
  { icon: ClipboardList, title: "Actas y minutas", text: "Las observaciones de la DOM y lo acordado en cada reunión, por escrito y ordenado." },
];

const PASOS = [
  { icon: UserPlus, title: "Entre en un clic", text: "Con su cuenta de Google o con un enlace que le llega al correo. Sin contraseñas que recordar." },
  { icon: Compass, title: "Explore y agende", text: "Revise los servicios, descargue el ebook de regalo y agende una asesoría cuando lo necesite." },
  { icon: FolderOpen, title: "Siga su proyecto", text: "Cuando trabajemos juntos, en el mismo lugar se abre su proyecto: planos, trámite, pagos y boletas." },
];

const SEGURIDAD = [
  { icon: KeyRound, text: "Sin contraseñas: entra con Google o con un enlace de un solo uso que vence en 20 minutos." },
  { icon: ShieldCheck, text: "Cada cliente ve solo su propio proyecto. Nadie más tiene acceso a sus planos ni a sus pagos." },
  { icon: Smartphone, text: "Funciona en el celular y en el computador, y su sesión queda abierta en su equipo." },
];

/** ¿Tiene sesión abierta? (no redirige: solo cambia el botón) */
function useHasSession() {
  const q = useQuery({
    queryKey: ["portal-session-check"],
    queryFn: async () => { const r = await fetch("/api/portal/me", { credentials: "include" }); return r.ok; },
    retry: false,
    staleTime: 60_000,
  });
  return q.data === true;
}

/**
 * Llamado principal con dos estados, para que no compita con "Arquitecto a Domicilio" (naranjo):
 * visitante → VERDE "Crear mi cuenta gratis" · con sesión abierta → NARANJO "Entrar a mi portal".
 */
function CTA({ className = "" }: { className?: string }) {
  const has = useHasSession();
  return has ? (
    <a href="/portal-cliente/mi-proyecto" className={`inline-flex items-center gap-2 bg-[#F97316] text-white font-bold text-[16px] px-6 py-3.5 rounded-[10px] hover:bg-[#EA580C] transition-colors ${className}`}>
      Entrar a mi portal<ArrowRight className="w-5 h-5" aria-hidden="true" />
    </a>
  ) : (
    <a href={LOGIN} className={`inline-flex items-center gap-2 bg-[#15803D] text-white font-bold text-[16px] px-6 py-3.5 rounded-[10px] hover:bg-[#166534] transition-colors ${className}`}>
      Crear mi cuenta gratis<ArrowRight className="w-5 h-5" aria-hidden="true" />
    </a>
  );
}

function YaTieneCuenta({ light = false }: { light?: boolean }) {
  const has = useHasSession();
  if (has) return null;
  return <p className={`mt-3 mb-0 text-sm ${light ? "text-[#D6E4F2]" : "text-[#5B6573]"}`}>¿Ya tiene cuenta? <a href={LOGIN} className={`font-semibold underline ${light ? "text-white" : "text-[#0F172A]"}`}>Ingrese aquí</a></p>;
}

export default function ClientPortal() {
  useSEO({
    title: "Portal del Cliente | Su proyecto de arquitectura a la vista - ArquitectoChile.com",
    description: "Portal de clientes de ArquitectoChile.com: planos, expediente en la Dirección de Obras, pagos y boletas de su proyecto en un solo lugar. Entre con Google o su correo, sin contraseñas.",
    path: "/portal-cliente",
  });

  return (
    <div className="min-h-screen bg-white text-[#263238]">
      <Navigation />

      <main>
        {/* 1. Portada: plano azul + logo, un solo llamado */}
        <section className="text-white" style={blueprintBg(28)}>
          <div className="max-w-[1180px] mx-auto px-4 sm:px-8 py-14 sm:py-20 flex flex-col-reverse md:flex-row md:items-center gap-10">
            <div className="flex-1">
              <p className="m-0 text-[13px] font-bold tracking-[0.16em] uppercase text-[#D6E4F2]">Portal del cliente</p>
              <h1 className="m-0 mt-3 text-[34px] sm:text-[46px] font-extrabold leading-[1.08] tracking-tight text-white">
                Su proyecto de arquitectura, claro y a la vista.
              </h1>
              <p className="mt-4 mb-8 max-w-[600px] text-[17px] leading-relaxed text-[#D6E4F2]">
                Planos, trámite en la Dirección de Obras, pagos y boletas en un solo lugar. Entre con Google o su correo, sin contraseñas.
              </p>
              <CTA />
              <YaTieneCuenta light />
            </div>
            <div className="self-center shrink-0 w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 rounded-full bg-white shadow-2xl ring-8 ring-white/15 flex items-center justify-center">
              <img src={logoImg} alt="ArquitectoChile.com" className="w-[82%] h-auto" />
            </div>
          </div>
        </section>

        {/* 2. Qué incluye (solo lo que el portal hace de verdad) */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-8 py-14 sm:py-16">
          <h2 className="m-0 text-[28px] font-bold text-[#0F172A]">Qué encontrará en su portal</h2>
          <p className="mt-2 mb-8 text-[16px] text-[#5B6573] max-w-[640px]">Todo lo que normalmente queda repartido entre correos, WhatsApp y carpetas, ordenado por proyecto.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {INCLUYE.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-[#E3E8EE] p-6 flex flex-col gap-3">
                <span className="w-11 h-11 rounded-lg bg-[#EEF4FA] flex items-center justify-center"><Icon className="w-6 h-6 text-[#1E4E86]" aria-hidden="true" /></span>
                <h3 className="m-0 text-[18px] font-bold text-[#0F172A]">{title}</h3>
                <p className="m-0 text-[15px] leading-relaxed text-[#5B6573]">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Así se ve por dentro: la oficina real del cliente con un proyecto de ejemplo, recorrible */}
        <section className="bg-[#F4F7FA]">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-8 py-14 sm:py-16 grid lg:grid-cols-[1fr_1.35fr] gap-10 items-center">
            <div>
              <h2 className="m-0 text-[28px] font-bold text-[#0F172A]">Así se ve por dentro</h2>
              <p className="mt-3 mb-4 text-[16px] leading-relaxed text-[#5B6573]">
                Esta es la oficina real de un cliente, con un proyecto de ejemplo: en qué etapa va, quién tiene el próximo paso, sus planos por versión, el expediente que entregamos a la Dirección de Obras y sus pagos.
              </p>
              <p className="mt-0 mb-6 text-[15px] text-[#5B6573]"><b className="text-[#0F172A]">Pruébela:</b> haga clic en Documentos, Pagos o Reuniones.</p>
              <CTA />
              <YaTieneCuenta />
              <p className="mt-3 mb-0 text-xs text-[#8A94A1]">Datos de ejemplo, ficticios.</p>
            </div>
            <div className="rounded-xl border border-[#D5DCE4] bg-white shadow-xl overflow-hidden">
              <div className="flex items-center gap-2 px-3 py-2 bg-[#EEF1F5] border-b border-[#D5DCE4]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F87171]" /><span className="w-2.5 h-2.5 rounded-full bg-[#FBBF24]" /><span className="w-2.5 h-2.5 rounded-full bg-[#34D399]" />
                <span className="ml-3 text-xs text-[#5B6573] bg-white rounded px-2 py-0.5 truncate">arquitectochile.com/portal-cliente/mi-proyecto</span>
              </div>
              {/* La oficina real, escalada y con datos de ejemplo: se actualiza sola cuando cambia el portal */}
              <div className="relative h-[420px] sm:h-[560px] overflow-y-auto overflow-x-hidden" role="region" aria-label="Ejemplo de la oficina de un cliente">
                <div className="origin-top-left w-[1280px] scale-[0.27] sm:scale-[0.45] lg:scale-[0.5]" style={{ marginBottom: "-50%" }}>
                  <PortalEjemploProvider><OficinaCliente demo /></PortalEjemploProvider>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Cómo funciona */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-8 py-14 sm:py-16">
          <h2 className="m-0 mb-8 text-[28px] font-bold text-[#0F172A]">Cómo funciona</h2>
          <ol className="m-0 p-0 list-none grid md:grid-cols-3 gap-6">
            {PASOS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative rounded-2xl border border-[#E3E8EE] p-6">
                <span className="text-[13px] font-bold text-[#C2410C]">Paso {i + 1}</span>
                <div className="mt-2 flex items-center gap-3">
                  <Icon className="w-6 h-6 text-[#1E4E86]" aria-hidden="true" />
                  <h3 className="m-0 text-[18px] font-bold text-[#0F172A]">{title}</h3>
                </div>
                <p className="mt-3 mb-0 text-[15px] leading-relaxed text-[#5B6573]">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 5. Seguridad, dicha en simple */}
        <section className="bg-[#0F172A] text-white">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-8 py-14 grid md:grid-cols-[1fr_1.4fr] gap-10 items-start">
            <div>
              <h2 className="m-0 text-[28px] font-bold text-white">Su información, protegida</h2>
              <p className="mt-3 mb-0 text-[16px] leading-relaxed text-[#CBD5E1]">Sus planos, documentos y pagos son privados. El portal está hecho para que solo usted y nuestra oficina los vean.</p>
            </div>
            <ul className="m-0 p-0 list-none space-y-4">
              {SEGURIDAD.map(({ icon: Icon, text }) => (
                <li key={text} className="flex gap-3 text-[16px] leading-relaxed text-[#E2E8F0]">
                  <Icon className="w-6 h-6 shrink-0 text-[#F97316]" aria-hidden="true" />{text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 6. Reseñas reales + cierre */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-8 py-14 sm:py-16 space-y-12">
          <ReviewsMarquee />
          <div className="rounded-2xl text-white px-6 sm:px-10 py-10 text-center" style={blueprintBg(24)}>
            <h2 className="m-0 text-[26px] sm:text-[32px] font-extrabold text-white">Entre a su portal</h2>
            <p className="mt-3 mb-7 text-[16px] text-[#D6E4F2]">Gratis, en un clic, sin contraseñas.</p>
            <CTA />
            <p className="mt-5 mb-0 text-sm text-[#D6E4F2]">¿Dudas sobre el portal? <a href="/contacto" className="underline font-semibold text-white">Escríbanos</a></p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
