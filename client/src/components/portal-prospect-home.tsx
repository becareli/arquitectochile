import { ArrowRight, CalendarCheck, Home, FileCheck2, Ruler, ShieldCheck, Map, PenTool, Stamp, MessageCircle, Lock, Gift, Download, CheckCircle, BookOpen, Star } from "lucide-react";
import { BrandHeader, C, Panel, blueprintBg, iniciales } from "@/components/BrandUI";
import { getAllPosts, formatDate } from "@/lib/blog";
import { GOOGLE_REVIEWS } from "@/lib/google-reviews";
import ebookCover from "@assets/PortadaEbook_1752612398787.png";
import logoImg from "@assets/ArquitectoChile.com_Logo_1771886286621.webp";
import Footer from "@/components/footer";

/**
 * "Sala de ventas" del portal: lo que ve un prospecto (entró con Google o su correo, pero aún no contrata).
 * No muestra ningún proyecto: cuando la oficina lo convierte en cliente, aparece su proyecto.
 * Orden: bienvenida → servicios → regalo (ebook) → artículos del blog → lo que se desbloquea → testimonios.
 */

// WhatsApp de la empresa (CRM con IA), no el número personal
const WHATSAPP_EMPRESA = "56950286387";

const SERVICIOS = [
  { icon: PenTool, title: "Diseño de arquitectura", text: "Diseñamos su casa, ampliación o remodelación a su medida: ideas, planos y renders para ver el resultado antes de construir.", href: "/disenemos-tus-nuevos-espacios" },
  { icon: Stamp, title: "Permiso de edificación y recepción final", text: "Tramitamos su proyecto en la Dirección de Obras, desde el permiso hasta la recepción final.", href: "/permiso-edificacion-recepcion-final" },
  { icon: Home, title: "Asesoría a domicilio", text: "Un arquitecto visita su propiedad y le dice qué se puede hacer, cuánto cuesta y por dónde partir.", href: "/servicios-a-domicilio" },
  { icon: FileCheck2, title: "Regularización", text: "Ampliaciones sin permiso: las regularizamos ante la Dirección de Obras para que su propiedad quede al día.", href: "/regularizacion-inmuebles" },
  { icon: ShieldCheck, title: "Revisor independiente", text: "Informe favorable para que su expediente avance más rápido en la Dirección de Obras.", href: "/revisor-independiente-de-arquitectura" },
  { icon: Map, title: "Subdivisión y fusión de terrenos", text: "Divida o una lotes urbanos con todos los trámites resueltos.", href: "/subdivision" },
];

type Review = { id: number; clientName: string; content: string; rating: number; isGoogleReview?: boolean };

function ReviewCard({ r }: { r: Review }) {
  return (
    <figure className="m-0 w-[300px] sm:w-[340px] shrink-0 bg-white rounded-2xl border border-[#E3E8EE] p-5 flex flex-col gap-3">
      <div className="flex gap-0.5" aria-label={`${r.rating} de 5 estrellas`}>
        {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="w-4 h-4 fill-[#F5B400] text-[#F5B400]" aria-hidden="true" />)}
      </div>
      <blockquote className="m-0 text-[14px] leading-relaxed text-[#263238] line-clamp-5">"{r.content}"</blockquote>
      <figcaption className="mt-auto text-sm font-semibold text-[#0F172A]">{r.clientName}<span className="block text-xs font-normal text-[#8A94A1]">Reseña en Google</span></figcaption>
    </figure>
  );
}

/** Carrusel continuo de reseñas reales de Google (derecha a izquierda; pausa con el mouse). */
export function ReviewsMarquee({ title = "Lo que dicen nuestros clientes" }: { title?: string }) {
  const reviews = (GOOGLE_REVIEWS as Review[]).filter((r) => r.isGoogleReview && r.content);
  if (!reviews.length) return null;
  return (
    <section aria-label="Opiniones de clientes" className="space-y-3">
      <style>{`
        @keyframes ac-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        .ac-marquee { animation: ac-marquee 70s linear infinite; }
        .ac-marquee:hover { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .ac-marquee { animation: none; } }
      `}</style>
      <h2 className="m-0 px-1 text-lg sm:text-xl font-bold text-[#0F172A] flex items-center gap-2">
        <Star className="w-5 h-5 fill-[#F5B400] text-[#F5B400]" aria-hidden="true" />{title}
      </h2>
      <div className="overflow-hidden rounded-2xl" style={{ maskImage: "linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)", WebkitMaskImage: "linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)" }}>
        <div className="ac-marquee flex gap-4 w-max py-1">
          {/* Dos copias seguidas: al llegar a la mitad vuelve al inicio sin que se note el salto */}
          {[...reviews, ...reviews].map((r, i) => <ReviewCard key={`${r.id}-${i}`} r={r} />)}
        </div>
      </div>
    </section>
  );
}

export default function ProspectHome({ name, onLogout }: { name: string; onLogout: () => void }) {
  const first = name.split(" ")[0] || name;
  const articulos = [...getAllPosts()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  const wa = `https://wa.me/${WHATSAPP_EMPRESA}?text=${encodeURIComponent(`Hola, soy ${name}. Creé mi cuenta en el portal de ArquitectoChile.com y quiero hacer una consulta.`)}`;

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#263238]">
      {/* Carrusel continuo de derecha a izquierda; se detiene al pasar el mouse y respeta "reducir movimiento" */}
      <style>{`
        /* Ebook como librillo en perspectiva: portada inclinada + canto de páginas */
        .ac-book-wrap { perspective: 1100px; display: block; }
        .ac-book { position: relative; width: 210px; transform-style: preserve-3d; transform: rotateY(-28deg) rotateX(4deg); transition: transform .5s ease; }
        .ac-book-wrap:hover .ac-book { transform: rotateY(-12deg) rotateX(2deg); }
        .ac-book img { display: block; width: 100%; border-radius: 2px 6px 6px 2px; position: relative; z-index: 2;
          box-shadow: inset 4px 0 6px rgba(0,0,0,.25), 18px 22px 30px rgba(15,23,42,.35); }
        .ac-book::before { content: ""; position: absolute; top: 3px; bottom: 3px; right: -16px; width: 18px; z-index: 1;
          transform: rotateY(60deg); transform-origin: left center;
          background: repeating-linear-gradient(90deg, #fff 0 2px, #e6e9ee 2px 3px); box-shadow: 4px 0 8px rgba(0,0,0,.15); }
        .ac-book::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 7px; z-index: 3; background: linear-gradient(90deg, rgba(0,0,0,.28), rgba(255,255,255,.18), rgba(0,0,0,0)); border-radius: 2px 0 0 2px; }
        @media (min-width: 640px) { .ac-book { width: 240px; } }
      `}</style>

      <BrandHeader badge="Portal del cliente" initials={iniciales(name)} avatarColor={C.orange} onLogout={onLogout} />

      <main className="max-w-[1180px] mx-auto px-4 sm:px-8 pt-7 pb-14 space-y-6">
        {/* 1. Bienvenida con el logo */}
        <section className="rounded-2xl text-white px-6 sm:px-10 py-8 sm:py-10 flex flex-col-reverse md:flex-row md:items-center gap-6" style={blueprintBg(24)}>
          <div className="flex-1">
            <p className="m-0 text-[14px] font-semibold text-[#D6E4F2]">Su cuenta en ArquitectoChile.com ya está creada</p>
            <h1 className="m-0 mt-2 text-[28px] sm:text-[36px] font-extrabold leading-tight tracking-tight text-white">Hola {first}, ¿qué quiere diseñar, construir, ampliar o regularizar?</h1>
            <p className="mt-3 mb-6 max-w-[620px] text-[16px] leading-relaxed text-[#D6E4F2]">
              Diseñamos proyectos de arquitectura a su medida y los tramitamos en la Dirección de Obras hasta la recepción final. Cuéntenos su caso y le orientamos: cuando trabajemos juntos, aquí verá el avance de su proyecto, sus planos, pagos y boletas.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="/antes-de-construir/agenda" className="inline-flex items-center gap-2 bg-[#F97316] text-white font-bold text-[15px] px-5 py-3 rounded-[10px] hover:bg-[#EA580C]">
                <CalendarCheck className="w-5 h-5" aria-hidden="true" />Agendar una asesoría
              </a>
              <a href={wa} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-white/10 border border-white/40 text-white font-semibold text-[15px] px-5 py-3 rounded-[10px] hover:bg-white/20">
                <MessageCircle className="w-5 h-5" aria-hidden="true" />Escribir por WhatsApp
              </a>
            </div>
          </div>
          <div className="self-center shrink-0 w-40 h-40 sm:w-52 sm:h-52 md:w-60 md:h-60 rounded-full bg-white shadow-2xl ring-8 ring-white/15 flex items-center justify-center">
            <img src={logoImg} alt="ArquitectoChile.com" className="w-[82%] h-auto" />
          </div>
        </section>

        {/* 2. Servicios */}
        <Panel title="¿En qué le podemos ayudar?">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SERVICIOS.map(({ icon: Icon, title, text, href }) => (
              <a key={href} href={href} className="group rounded-xl border border-[#E3E8EE] p-5 hover:border-[#F97316] hover:shadow-sm transition flex flex-col gap-2">
                <Icon className="w-7 h-7 text-[#1E4E86]" aria-hidden="true" />
                <span className="font-bold text-[#0F172A]">{title}</span>
                <span className="text-sm text-[#5B6573] leading-relaxed flex-1">{text}</span>
                <span className="text-sm font-semibold text-[#C2410C] inline-flex items-center gap-1">Ver servicio<ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" aria-hidden="true" /></span>
              </a>
            ))}
          </div>
        </Panel>

        {/* 3. Regalo de bienvenida */}
        <section className="bg-white rounded-2xl border-2 border-[#F97316]/40 p-5 sm:p-8 flex flex-col md:flex-row gap-8 items-center">
          <a href="https://www.arquitectochile.cl/ebook" target="_blank" rel="noopener noreferrer" className="ac-book-wrap shrink-0 py-4 px-6" aria-label="Descargar el ebook">
            <div className="ac-book">
              <img src={ebookCover} alt="Portada del ebook ¿Cómo ampliar o remodelar mi casa en Santiago?" loading="lazy" />
            </div>
          </a>
          <div className="flex-1 space-y-3">
            <p className="m-0 text-xs font-bold tracking-[0.18em] uppercase text-[#C2410C] flex items-center gap-1.5"><Gift className="w-4 h-4" aria-hidden="true" />Su regalo de bienvenida</p>
            <h2 className="m-0 text-2xl sm:text-3xl font-extrabold text-[#0F172A] leading-tight">Ebook: ¿Cómo ampliar o remodelar mi casa en Santiago?</h2>
            <ul className="m-0 p-0 list-none space-y-1.5 text-[15px] text-[#5B6573]">
              {["Permisos municipales paso a paso", "Estimación de costos y plazos reales", "Errores frecuentes y cómo evitarlos"].map((t) => (
                <li key={t} className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-[#F97316] shrink-0" aria-hidden="true" />{t}</li>
              ))}
            </ul>
            <a href="https://www.arquitectochile.cl/ebook" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#F97316] text-white font-bold text-[15px] px-5 py-3 rounded-[10px] hover:bg-[#EA580C]">
              <Download className="w-5 h-5" aria-hidden="true" />Descargar mi ebook gratis
            </a>
          </div>
        </section>

        {/* 4. Artículos del blog (para quien aún está informándose) */}
        {articulos.length > 0 && (
          <Panel title={<><BookOpen className="w-5 h-5 text-[#1E4E86]" aria-hidden="true" />Para leer con calma</>} aside={<a href="/blog" className="text-sm font-semibold text-[#C2410C] inline-flex items-center gap-1">Ver todos los artículos<ArrowRight className="w-4 h-4" aria-hidden="true" /></a>}>
            <div className="grid md:grid-cols-3 gap-4">
              {articulos.map((p) => (
                <a key={p.slug} href={`/blog/${p.slug}`} className="group rounded-xl border border-[#E3E8EE] overflow-hidden hover:border-[#F97316] hover:shadow-sm transition flex flex-col">
                  {p.imageUrl ? <img src={p.imageUrl} alt={p.imageAlt || p.title} className="h-36 w-full object-cover" loading="lazy" /> : <div className="h-2" style={blueprintBg(12)} />}
                  <div className="p-4 flex flex-col gap-2 flex-1">
                    <span className="text-xs text-[#8A94A1]">{p.category ? `${p.category} · ` : ""}{formatDate(p.createdAt)}</span>
                    <span className="font-bold text-[#0F172A] leading-snug">{p.title}</span>
                    <span className="text-sm text-[#5B6573] line-clamp-3 flex-1">{p.excerpt}</span>
                    <span className="text-sm font-semibold text-[#C2410C] inline-flex items-center gap-1">Leer artículo<ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" aria-hidden="true" /></span>
                  </div>
                </a>
              ))}
            </div>
          </Panel>
        )}

        {/* 5. Lo que se desbloquea al contratar */}
        <Panel title={<><Lock className="w-5 h-5 text-[#8A94A1]" aria-hidden="true" />Su proyecto, cuando lo iniciemos</>}>
          <ul className="m-0 p-0 list-none grid sm:grid-cols-2 gap-x-6 gap-y-2 text-[15px] text-[#5B6573]">
            <li>📐 Planos, especificaciones y renders para descargar</li>
            <li>🗂️ Línea de tiempo del expediente en la Dirección de Obras</li>
            <li>💳 Pagos realizados, pendientes y sus boletas</li>
            <li>📝 Actas de observaciones y minutas de reuniones</li>
          </ul>
          <p className="mt-4 mb-0 text-sm text-[#5B6573]">¿Ya nos contrató? Su proyecto aparecerá aquí apenas lo activemos. Si no lo ve, escríbanos y lo revisamos.</p>
        </Panel>

        {/* 6. Testimonios en movimiento */}
        <ReviewsMarquee />
      </main>
      <Footer />
    </div>
  );
}
