import { ArrowRight, CalendarCheck, Home, FileCheck2, Ruler, ShieldCheck, Hammer, MessageCircle, Lock } from "lucide-react";
import { BrandHeader, C, Panel, blueprintBg, iniciales } from "@/components/BrandUI";
import { whatsappLink } from "@/lib/site-config";

/**
 * "Sala de ventas" del portal: lo que ve un prospecto (entró con Google o su correo, pero aún no contrata).
 * No muestra ningún proyecto: cuando la oficina lo convierte en cliente, aparece su obra.
 */
const SERVICIOS = [
  { icon: Home, title: "Asesoría a domicilio", text: "Un arquitecto visita su propiedad y le dice qué se puede hacer, cuánto cuesta y por dónde partir.", href: "/servicios-a-domicilio" },
  { icon: FileCheck2, title: "Regularización", text: "Ampliaciones sin permiso: las regularizamos ante la Dirección de Obras para que su propiedad quede al día.", href: "/regularizacion-inmuebles" },
  { icon: Ruler, title: "Diseño y permiso de edificación", text: "Proyecto de arquitectura, permiso y recepción final de su casa o ampliación.", href: "/permiso-edificacion-recepcion-final" },
  { icon: ShieldCheck, title: "Revisor independiente", text: "Informe favorable para que su expediente avance más rápido en la Dirección de Obras.", href: "/revisor-independiente-de-arquitectura" },
  { icon: Hammer, title: "Subdivisión y fusión de terrenos", text: "Divida o una lotes urbanos con todos los trámites resueltos.", href: "/subdivision" },
];

export default function ProspectHome({ name, onLogout }: { name: string; onLogout: () => void }) {
  const first = name.split(" ")[0] || name;
  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#263238]">
      <BrandHeader badge="Portal del cliente" initials={iniciales(name)} avatarColor={C.orange} onLogout={onLogout} />

      <main className="max-w-[1180px] mx-auto px-4 sm:px-8 pt-7 pb-14 space-y-6">
        {/* Bienvenida */}
        <section className="rounded-2xl text-white px-6 sm:px-10 py-8 sm:py-10" style={blueprintBg(24)}>
          <p className="m-0 text-[14px] font-semibold text-[#D6E4F2]">Su cuenta en ArquitectoChile.com ya está creada</p>
          <h1 className="m-0 mt-2 text-[28px] sm:text-[36px] font-extrabold leading-tight tracking-tight text-white">Hola {first}, ¿qué quiere construir, ampliar o regularizar?</h1>
          <p className="mt-3 mb-6 max-w-[640px] text-[16px] leading-relaxed text-[#D6E4F2]">
            Cuéntenos su caso y le orientamos. Cuando trabajemos juntos, aquí mismo verá el avance de su proyecto, sus planos, pagos y boletas.
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="/antes-de-construir/agenda" className="inline-flex items-center gap-2 bg-[#F97015] text-[#1D2530] font-bold text-[15px] px-5 py-3 rounded-[10px] hover:bg-[#EA6A12]">
              <CalendarCheck className="w-5 h-5" aria-hidden="true" />Agendar una asesoría
            </a>
            <a href={whatsappLink(`Hola, soy ${name}. Creé mi cuenta en el portal de ArquitectoChile.com y quiero hacer una consulta.`)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-white/10 border border-white/40 text-white font-semibold text-[15px] px-5 py-3 rounded-[10px] hover:bg-white/20">
              <MessageCircle className="w-5 h-5" aria-hidden="true" />Escribir por WhatsApp
            </a>
          </div>
        </section>

        {/* Servicios */}
        <Panel title="¿En qué le podemos ayudar?">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SERVICIOS.map(({ icon: Icon, title, text, href }) => (
              <a key={href} href={href} className="group rounded-xl border border-[#E3E8EE] p-5 hover:border-[#F97015] hover:shadow-sm transition flex flex-col gap-2">
                <Icon className="w-7 h-7 text-[#1E4E86]" aria-hidden="true" />
                <span className="font-bold text-[#1D2530]">{title}</span>
                <span className="text-sm text-[#5B6573] leading-relaxed flex-1">{text}</span>
                <span className="text-sm font-semibold text-[#C2410C] inline-flex items-center gap-1">Ver servicio<ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" aria-hidden="true" /></span>
              </a>
            ))}
          </div>
        </Panel>

        {/* Lo que se desbloquea al contratar */}
        <Panel title={<><Lock className="w-5 h-5 text-[#8A94A1]" aria-hidden="true" />Su obra, cuando la iniciemos</>}>
          <ul className="m-0 p-0 list-none grid sm:grid-cols-2 gap-x-6 gap-y-2 text-[15px] text-[#5B6573]">
            <li>📐 Planos, especificaciones y renders para descargar</li>
            <li>🗂️ Línea de tiempo del expediente en la Dirección de Obras</li>
            <li>💳 Pagos realizados, pendientes y sus boletas</li>
            <li>📝 Actas de observaciones y minutas de reuniones</li>
          </ul>
          <p className="mt-4 mb-0 text-sm text-[#5B6573]">¿Ya nos contrató? Su proyecto aparecerá aquí apenas lo activemos. Si no lo ve, escríbanos y lo revisamos.</p>
        </Panel>
      </main>
    </div>
  );
}
