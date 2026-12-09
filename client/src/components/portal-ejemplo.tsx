import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * Datos de EJEMPLO (ficticios) para mostrar la oficina del cliente sin tocar la base de datos.
 * Se cargan en un caché propio de react-query: la pantalla real del portal los lee como si vinieran del servidor.
 */
const hoy = new Date();
const d = (dias: number) => new Date(hoy.getTime() + dias * 86_400_000).toISOString();

const proyectoA = {
  id: 9001, name: "Ampliación segundo piso · Casa Pérez", description: "Ampliación de 38 m² en segundo piso, La Florida",
  status: "permits", progress: 55, startDate: d(-75), estimatedCompletion: d(60), permitFileNumber: "PE-1234/2026", permitStatus: "observado",
  totalValue: "1800000", ballOwner: "oficina", nextStep: "Respondemos las observaciones de la Dirección de Obras", nextStepDate: d(5), budgetApprovedAt: d(-76), leadArchitect: "Arq. Patricio Becar Elissegaray",
};
const proyectoB = {
  id: 9002, name: "Regularización quincho · Casa Pérez", description: "Regularización Ley 20.898",
  status: "design", progress: 20, startDate: d(-10), estimatedCompletion: d(90), permitFileNumber: null, permitStatus: null,
};

const ME = { client: { id: 1, name: "Juan Pérez", email: "juan.perez@gmail.com", welcomeSeen: true, status: "active" }, projects: [proyectoA, proyectoB] };

const DATA_A = {
  project: proyectoA,
  documents: [
    { id: 5, name: "Acta de observaciones DOM N° 1", type: "observations", fileSize: 310_000, version: 1, uploadDate: d(-3) },
    { id: 7, name: "Expediente ingresado – PE-1234-2026.pdf", type: "submission", fileSize: 18_400_000, version: 1, uploadDate: d(-20) },
    { id: 1, name: "Planta segundo piso – Lámina 1", type: "plans", fileSize: 2_400_000, version: 2, uploadDate: d(-22) },
    { id: 2, name: "Cortes y elevaciones – Lámina 2", type: "plans", fileSize: 1_900_000, version: 2, uploadDate: d(-22) },
    { id: 4, name: "Especificaciones técnicas", type: "specifications", fileSize: 420_000, version: 2, uploadDate: d(-22) },
    { id: 8, name: "Planta segundo piso – Lámina 1", type: "plans", fileSize: 2_100_000, version: 1, uploadDate: d(-50) },
    { id: 9, name: "Cortes y elevaciones – Lámina 2", type: "plans", fileSize: 1_700_000, version: 1, uploadDate: d(-50) },
    { id: 3, name: "Render fachada norte – presentación", type: "renders", fileSize: 3_100_000, version: 2, uploadDate: d(-1) },
    { id: 6, name: "Presupuesto aprobado", type: "budget", fileSize: 250_000, version: 1, uploadDate: d(-76) },
    { id: 10, name: "Escritura y certificado de informaciones previas", type: "owner", fileSize: 900_000, version: 1, uploadDate: d(-74) },
  ],
  payments: [
    { id: 1, description: "Anticipo – firma de contrato (30 %)", amount: "540000", dueDate: d(-75), paidDate: d(-74), status: "paid", receiptType: "Boleta de honorarios", receiptNumber: "412", hasReceipt: true },
    { id: 2, description: "Ingreso del permiso a la DOM (40 %)", amount: "720000", dueDate: d(-20), paidDate: d(-19), status: "paid", receiptType: "Boleta de honorarios", receiptNumber: "419", hasReceipt: true },
    { id: 3, description: "Permiso aprobado (30 %)", amount: "540000", dueDate: d(45), paidDate: null, status: "pending", receiptType: null, receiptNumber: null, hasReceipt: false, triggerStage: "aprobado" },
  ],
  paymentSummary: { totalPaid: 1_260_000, totalPending: 540_000, totalContract: 1_800_000 },
  timeline: [
    { id: 1, title: "Visita y levantamiento", description: "Medición de la casa y revisión de antecedentes (CIP, permisos anteriores).", date: d(-72), status: "completed" },
    { id: 2, title: "Anteproyecto aprobado por usted", description: "Distribución y fachada acordadas en reunión.", date: d(-50), status: "completed" },
    { id: 3, title: "Ingreso del permiso a la DOM", description: "Expediente PE-1234/2026 ingresado a la Dirección de Obras de La Florida.", date: d(-20), status: "completed" },
    { id: 4, title: "Respuesta a observaciones", description: "La DOM pidió aclarar el cálculo de la superficie. Estamos preparando la respuesta.", date: d(5), status: "current" },
    { id: 5, title: "Permiso de edificación aprobado", description: "Se lo enviamos apenas la DOM lo emita.", date: d(30), status: "upcoming" },
    { id: 6, title: "Recepción final", description: "Cuando termine la construcción, tramitamos la recepción.", date: d(150), status: "upcoming" },
  ],
  messages: [
    { id: 1, kind: "notice", subject: "La DOM emitió observaciones", body: "Son observaciones menores sobre la superficie. Las respondemos esta semana; no necesita hacer nada.", hasAttachment: true, createdAt: d(-3) },
    { id: 2, kind: "receipt", subject: "Comprobante de pago N° 419", body: "Recibimos su pago por el ingreso del permiso. Gracias.", hasAttachment: true, createdAt: d(-19) },
  ],
  feedbackSent: false,
};

function seeded() {
  const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, queryFn: async () => null } } });
  qc.setQueryData(["portal-me"], ME);
  qc.setQueryData(["portal-project", 9001], DATA_A);
  qc.setQueryData(["portal-project", 9002], { ...DATA_A, project: proyectoB, documents: DATA_A.documents.slice(2, 3), payments: DATA_A.payments.slice(0, 1).map((p) => ({ ...p, amount: "250000", description: "Anticipo regularización" })), paymentSummary: { totalPaid: 250_000, totalPending: 400_000, totalContract: 650_000 }, timeline: DATA_A.timeline.slice(0, 2).map((t, i) => ({ ...t, status: i === 0 ? "completed" : "current" })), messages: [] });
  qc.setQueryData(["portal-meetings", 9001], [{ id: 1, title: "Reunión de anteproyecto", heldAt: d(-50), minuteText: "Se acordó la distribución del segundo piso y la ventana hacia el norte.", agreements: [{ id: 1, description: "Enviar render corregido con ventana al norte", owner: "architect", status: "done" }, { id: 2, description: "Ingresar el expediente a la DOM de La Florida", owner: "architect", status: "done" }, { id: 3, description: "Enviar fotos del techo actual", owner: "client", status: "done" }] }]);
  qc.setQueryData(["portal-referrals"], { code: "JUAN24", link: "https://arquitectochile.com/?ref=JUAN24", referrals: [] });
  return qc;
}

/** Envuelve la oficina real del cliente con datos de ejemplo. */
export function PortalEjemploProvider({ children }: { children: ReactNode }) {
  const [qc] = useState(seeded);
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}
