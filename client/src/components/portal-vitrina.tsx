import { useLayoutEffect, useRef, useState } from "react";
import oficinaImg from "@assets/portal/oficina-ejemplo.webp";
import "@fontsource/caveat/700.css"; // letra "a mano", incluida en el sitio (no depende de Google Fonts)

/**
 * Vitrina del portal: la oficina del cliente como un producto (imagen grande, inclinada, con sombra)
 * y alrededor tarjetas sueltas con flechas rojas curvas "a mano alzada" que señalan cada parte.
 * Las flechas se calculan en el navegador: miden dónde queda cada punto de la imagen YA inclinada.
 */
type Nota = {
  id: string;
  titulo: string;
  texto: string;
  lado: "izq" | "der";
  // Punto de la imagen al que apunta (fracciones de ancho y alto de la captura)
  fx: number;
  fy: number;
  // Posición de la tarjeta en la vitrina (px, sobre un lienzo de 1180 de ancho y 860 de alto)
  top: number;
  left: number;
  giro: number;
};

const NOTAS: Nota[] = [
  { id: "dom", titulo: "Su expediente en la DOM", texto: "En qué etapa va el trámite, como el seguimiento de un pedido.", lado: "izq", fx: 0.5, fy: 0.22, top: 0, left: 40, giro: -3 },
  { id: "renders", titulo: "Imágenes y renders", texto: "El render de cada versión, para ver su proyecto antes de construirlo.", lado: "izq", fx: 0.3, fy: 0.6, top: 330, left: 0, giro: 2 },
  { id: "planos", titulo: "Planos y documentos", texto: "Siempre la versión vigente arriba, lista para descargar.", lado: "izq", fx: 0.3, fy: 0.79, top: 610, left: 60, giro: -2 },
  { id: "pagos", titulo: "Pagos y boletas", texto: "Lo pagado, lo pendiente y sus boletas, sin preguntar.", lado: "der", fx: 0.76, fy: 0.6, top: 200, left: 930, giro: 3 },
  { id: "actas", titulo: "Actas y minutas", texto: "Lo que se acordó en cada reunión, por escrito.", lado: "der", fx: 0.35, fy: 0.93, top: 640, left: 860, giro: -2.5 },
];

type Flecha = { id: string; d: string; head: string };

export default function PortalVitrina() {
  const lienzo = useRef<HTMLDivElement>(null);
  const puntos = useRef<Record<string, HTMLSpanElement | null>>({});
  const notas = useRef<Record<string, HTMLDivElement | null>>({});
  const imagen = useRef<HTMLDivElement>(null);
  const [flechas, setFlechas] = useState<Flecha[]>([]);
  const [size, setSize] = useState({ w: 1180, h: 820 });

  useLayoutEffect(() => {
    const calc = () => {
      const box = lienzo.current?.getBoundingClientRect();
      if (!box || box.width < 900) return setFlechas([]);
      setSize({ w: box.width, h: box.height });
      const out: Flecha[] = [];
      for (const n of NOTAS) {
        const p = puntos.current[n.id]?.getBoundingClientRect();
        const c = notas.current[n.id]?.getBoundingClientRect();
        if (!p || !c) continue;
        const ex = p.left + p.width / 2 - box.left, ey = p.top + p.height / 2 - box.top;
        // Sale del borde de la tarjeta que mira a la imagen
        // Sale del lado de la tarjeta más cercano a la imagen
        const cx = c.left + c.width / 2 - box.left, cy = c.top + c.height / 2 - box.top;
        const sx = n.lado === "izq" ? c.right - box.left - 10 : c.left - box.left + 10;
        const sy = cy + (ey > cy ? c.height * 0.35 : -c.height * 0.2);
        // Curva tipo plumón que se abre hacia AFUERA del producto y luego entra a la página
        const img = imagen.current?.getBoundingClientRect();
        const ix = img ? img.left + img.width / 2 - box.left : box.width / 2, iy = img ? img.top + img.height / 2 - box.top : box.height / 2;
        const dx = ex - sx, dy = ey - sy, dist = Math.hypot(dx, dy) || 1;
        let nx = -dy / dist, ny = dx / dist;
        const midx = (sx + ex) / 2, midy = (sy + ey) / 2;
        if ((midx + nx - ix) ** 2 + (midy + ny - iy) ** 2 < (midx - ix) ** 2 + (midy - iy) ** 2) { nx = -nx; ny = -ny; }
        const mx = midx + nx * dist * 0.32, my = midy + ny * dist * 0.32;
        void cx;
        const d = `M${sx},${sy} Q${mx},${my} ${ex},${ey}`;
        // Punta: dos trazos cortos en la dirección de llegada
        const ang = Math.atan2(ey - my, ex - mx), L = 18, a = 0.5;
        const h1 = `M${ex - L * Math.cos(ang - a)},${ey - L * Math.sin(ang - a)} L${ex},${ey} L${ex - L * Math.cos(ang + a)},${ey - L * Math.sin(ang + a)}`;
        out.push({ id: n.id, d, head: h1 });
      }
      setFlechas(out);
    };
    calc();
    const img = lienzo.current?.querySelector("img");
    img?.addEventListener("load", calc);
    window.addEventListener("resize", calc);
    const t = setTimeout(calc, 400);
    return () => { window.removeEventListener("resize", calc); img?.removeEventListener("load", calc); clearTimeout(t); };
  }, []);

  return (
    <div>
      {/* Tipografía de "mano de arquitecto" solo para los títulos de las notas */}
      <style>{`.ac-mano{font-family:'Caveat',cursive;}`}</style>

      {/* Escritorio: imagen inclinada al centro, notas a los lados, flechas medidas */}
      <div ref={lienzo} className="relative hidden lg:block mx-auto" style={{ maxWidth: 1180, height: 860 }}>
        <div className="absolute left-1/2 top-[70px] -translate-x-1/2" style={{ width: 600, perspective: "2000px" }}>
          <div ref={imagen} className="relative rounded-2xl overflow-hidden bg-white" style={{ transform: "rotateX(12deg) rotateY(18deg) rotateZ(-4deg)", transformStyle: "preserve-3d", boxShadow: "-40px 60px 80px -20px rgba(15,23,42,.45), 0 0 0 1px rgba(15,23,42,.08)" }}>
            <img src={oficinaImg} alt="Oficina del cliente en el portal de ArquitectoChile.com, con un proyecto de ejemplo" className="block w-full h-auto" />
            {NOTAS.map((n) => (
              <span key={n.id} ref={(el) => { puntos.current[n.id] = el; }} aria-hidden="true" className="absolute w-1 h-1" style={{ left: `${n.fx * 100}%`, top: `${n.fy * 100}%` }} />
            ))}
          </div>
        </div>

        {NOTAS.map((n) => (
          <div key={n.id} ref={(el) => { notas.current[n.id] = el; }}
            className="absolute w-[230px] bg-white rounded-2xl border border-[#E3E8EE] px-5 py-4 shadow-[0_10px_30px_-10px_rgba(15,23,42,.35)]"
            style={{ top: n.top, left: n.left, transform: `rotate(${n.giro}deg)`, zIndex: 2 }}>
            <div className="ac-mano text-[30px] leading-none text-[#0F172A]">{n.titulo}</div>
            <p className="m-0 mt-1.5 text-[14px] leading-snug text-[#5B6573]">{n.texto}</p>
          </div>
        ))}

        <svg className="absolute inset-0 pointer-events-none z-[3]" width="100%" height="100%" viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
          <defs>
            {/* Leve temblor del trazo para que parezca dibujado a mano */}
            <filter id="ac-plumon" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" />
              <feDisplacementMap in="SourceGraphic" scale="3.5" />
            </filter>
          </defs>
          <g filter="url(#ac-plumon)" fill="none" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            {flechas.map((f) => (
              <g key={f.id}><path d={f.d} /><path d={f.head} /></g>
            ))}
          </g>
        </svg>
      </div>

      {/* Celular y tablet: imagen levemente inclinada y notas debajo */}
      <div className="lg:hidden">
        <div className="mx-auto max-w-[520px]" style={{ perspective: "1400px" }}>
          <img src={oficinaImg} alt="Oficina del cliente en el portal de ArquitectoChile.com, con un proyecto de ejemplo" className="block w-full h-auto rounded-xl"
            style={{ transform: "rotateX(8deg) rotateY(8deg) rotateZ(-2deg)", boxShadow: "-20px 30px 50px -15px rgba(15,23,42,.45)" }} />
        </div>
        <div className="mt-10 grid sm:grid-cols-2 gap-4">
          {NOTAS.map((n) => (
            <div key={n.id} className="bg-white rounded-2xl border border-[#E3E8EE] px-5 py-4" style={{ transform: `rotate(${n.giro / 2}deg)` }}>
              <div className="ac-mano text-[28px] leading-none text-[#0F172A]"><span className="text-[#DC2626]">→ </span>{n.titulo}</div>
              <p className="m-0 mt-1.5 text-[14px] leading-snug text-[#5B6573]">{n.texto}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
