// Datos de contacto del sitio en UN solo lugar.
// WhatsApp de captación = número de la empresa (CRM con IA). El número personal queda solo para llamadas.

export const CONTACT = {
  phoneDisplay: "+56 9 7931 6827",
  phoneE164: "+56979316827", // para enlaces tel:
  whatsappNumber: "56950286387", // WhatsApp de la empresa (wa.me, sin + ni espacios)
  email: "contacto@arquitectochile.com",
} as const;

export function whatsappLink(message = "Hola, vengo desde arquitectochile.com y quiero hacer una consulta.") {
  return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

// ID de medición de Google Analytics 4 (propiedad "Pagina ArquitectoChile").
export const GA_MEASUREMENT_ID = "G-25B82C475Z";
