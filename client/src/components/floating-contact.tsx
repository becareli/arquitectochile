import { useLocation } from "wouter";
import { whatsappLink } from "@/lib/site-config";

// Un solo botón flotante de WhatsApp (número de la empresa, atendido por el asistente del CRM).
// Abajo a la derecha, en cualquier página pública, con mensaje inicial según la página.

const HIDDEN_PREFIXES = ["/admin", "/crm", "/portal-cliente", "/formulario", "/antes-de-construir"];

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="w-7 h-7 fill-current">
      <path d="M16.04 3C9.4 3 4 8.33 4 14.9c0 2.3.67 4.45 1.83 6.27L4 29l8.06-1.8a12.2 12.2 0 0 0 3.98.66C22.67 27.86 28 22.53 28 15.96 28 9.4 22.67 3 16.04 3Zm0 22.6c-1.3 0-2.58-.24-3.78-.7l-.46-.17-4.78 1.07 1.1-4.6-.3-.48a9.7 9.7 0 0 1-1.6-5.33c0-5.38 4.37-9.76 9.8-9.76 5.4 0 9.78 4.38 9.78 9.9 0 5.43-4.38 10.07-9.76 10.07Zm5.37-7.3c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.91-2.2-.24-.57-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.47 0 1.45 1.06 2.86 1.21 3.06.15.2 2.09 3.2 5.07 4.48.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
    </svg>
  );
}

const MENSAJES: [string, string][] = [
  ["/revisor-independiente", "Hola, vengo de la página del revisor independiente de arquitectura y quiero consultar por la revisión de mi expediente."],
  ["/regularizacion", "Hola, vengo de la página de regularización de viviendas y quiero consultar por mi caso."],
  ["/fusion-terrenos", "Hola, vengo de la página de fusión de terrenos urbanos y quiero más información."],
  ["/subdivision", "Hola, vengo de la página de subdivisión de terrenos urbanos y quiero más información."],
  ["/asesoria-arquitectonica-terreno", "Hola, vengo de la página de asesoría arquitectónica de terreno y quiero más información."],
  ["/servicios-a-domicilio", "Hola, vengo de la página de asesoría a domicilio y quiero reservar una visita."],
  ["/disenemos-tus-nuevos-espacios", "Hola, vengo de la página de diseño de espacios y quiero consultar por mi proyecto."],
  ["/inspeccion-tecnica-viviendas", "Hola, vengo de la página de inspección técnica de viviendas y quiero más información."],
  ["/tasacion-viviendas-urbanas", "Hola, vengo de la página de tasación de viviendas urbanas y quiero más información."],
  ["/reacondicionamiento-termico", "Hola, vengo de la página de reacondicionamiento térmico y quiero más información."],
  ["/sistema-eifs", "Hola, vengo de la página del sistema EIFS y quiero más información."],
  ["/permiso-edificacion", "Hola, vengo de la página de permiso de edificación y recepción final y quiero más información."],
  ["/calculadora", "Hola, usé una calculadora en arquitectochile.com y quiero consultar por mi caso."],
  ["/obras-menores", "Hola, vengo de la página de obras menores y quiero más información."],
  ["/colaboradores", "Hola, vengo de la página de colaboradores de arquitectochile.com y quiero más información."],
  ["/blog", "Hola, leí un artículo del blog de arquitectochile.com y quiero hacer una consulta."],
  ["/revista", "Hola, leí un artículo de arquitectochile.com y quiero hacer una consulta."],
  ["/casos-de-exito", "Hola, vi los casos de éxito de arquitectochile.com y quiero consultar por mi proyecto."],
];

function mensajePara(location: string) {
  const hit = MENSAJES.find(([prefix]) => location.startsWith(prefix));
  return hit ? hit[1] : undefined;
}

export default function FloatingContact() {
  const [location] = useLocation();
  if (HIDDEN_PREFIXES.some((p) => location.startsWith(p))) return null;

  return (
    <a
      href={whatsappLink(mensajePara(location))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      className="fixed bottom-4 right-4 z-40 flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] text-white shadow-lg hover:scale-105 transition-transform print:hidden"
    >
      <WhatsAppIcon />
    </a>
  );
}
