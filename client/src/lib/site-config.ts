// Datos de contacto del sitio en UN solo lugar.
// WhatsApp = número de la empresa (+56 9 5028 6387). El teléfono (tel:) sigue siendo el personal.

export const CONTACT = {
  phoneDisplay: "+56 9 7931 6827",
  phoneE164: "+56979316827", // para enlaces tel:
  whatsappNumber: "56950286387", // para enlaces wa.me (sin + ni espacios)
  email: "contacto@arquitectochile.com",
} as const;

export function whatsappLink(message = "Hola, quiero hacer una consulta sobre mi proyecto") {
  return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

// ID de medición de Google Analytics 4 (propiedad "Pagina ArquitectoChile").
export const GA_MEASUREMENT_ID = "G-25B82C475Z";
