import PDFDocument from "pdfkit";
import { and, asc, eq } from "drizzle-orm";
import { db } from "./db";
import { clientPayments, clientProjects, clients } from "@shared/schema";
import { fechaLarga, loadLogo } from "./minuta-pdf";

/**
 * Comprobante de recepción de un pago, en PDF. Se genera al vuelo con los datos del portal,
 * así que siempre se puede volver a descargar. No reemplaza la boleta de honorarios.
 */

const NAVY = "#0F172A", ORANGE = "#F97316", INK = "#263238", MUTED = "#5B6573", PANEL = "#F4F7FA", GREEN = "#15803D";
export const clp = (n: number | string) => `$${Math.round(Number(n)).toLocaleString("es-CL")}`;
const METODO: Record<string, string> = { transfer: "Transferencia bancaria", check: "Cheque", cash: "Efectivo" };

/** Devuelve el PDF si el pago existe, está pagado y (si se indica) pertenece a ese cliente. */
export async function comprobanteDePago(paymentId: number, clientId?: number): Promise<{ pdf: Buffer; filename: string; numero: string } | null> {
  const [row] = await db
    .select({ pay: clientPayments, project: clientProjects, client: clients })
    .from(clientPayments)
    .innerJoin(clientProjects, eq(clientProjects.id, clientPayments.projectId))
    .innerJoin(clients, eq(clients.id, clientProjects.clientId))
    .where(and(eq(clientPayments.id, paymentId), clientId === undefined ? undefined : eq(clientProjects.clientId, clientId)))
    .limit(1);
  if (!row || row.pay.status !== "paid" || !row.pay.paidDate) return null;
  const todos = await db.select().from(clientPayments).where(eq(clientPayments.projectId, row.project.id)).orderBy(asc(clientPayments.dueDate), asc(clientPayments.id));
  const numero = `${row.project.code ?? `P${row.project.id}`}-${String(row.pay.id).padStart(4, "0")}`;
  const pdf = await construir({ numero, ...row, todos });
  return { pdf, numero, filename: `Comprobante-${numero}.pdf` };
}

type Datos = {
  numero: string;
  pay: typeof clientPayments.$inferSelect;
  project: typeof clientProjects.$inferSelect;
  client: typeof clients.$inferSelect;
  todos: (typeof clientPayments.$inferSelect)[];
};

function construir({ numero, pay, project, client, todos }: Datos): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50, info: { Title: `Comprobante de pago ${numero}`, Author: "ArquitectoChile.com" } });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    const x = 50, w = doc.page.width - 100;

    const logo = loadLogo();
    if (logo) doc.image(logo, x, 44, { height: 52 });
    doc.font("Helvetica-Bold").fontSize(20).fillColor(NAVY).text("Comprobante de pago", x, 52, { width: w, align: "right" });
    doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(`N° ${numero}`, x, 78, { width: w, align: "right" });
    doc.moveTo(x, 108).lineTo(x + w, 108).lineWidth(2).strokeColor(ORANGE).stroke();

    // Monto recibido
    doc.roundedRect(x, 126, w, 78, 8).fillColor("#F0FDF4").fill();
    doc.font("Helvetica-Bold").fontSize(9).fillColor(GREEN).text("RECIBIMOS SU PAGO", x + 18, 140);
    doc.fontSize(28).fillColor(NAVY).text(clp(pay.amount), x + 18, 156);
    doc.font("Helvetica").fontSize(10.5).fillColor(INK).text(fechaLarga(new Date(pay.paidDate!)), x, 166, { width: w - 18, align: "right" });

    const filas: [string, string][] = [
      ["Recibido de", client.name],
      ["Concepto", pay.description],
      ["Proyecto", project.name],
      ...(project.address || project.comuna ? ([["Dirección", [project.address, project.comuna].filter(Boolean).join(", ")]] as [string, string][]) : []),
      ...(pay.paymentMethod ? ([["Medio de pago", METODO[pay.paymentMethod] ?? pay.paymentMethod]] as [string, string][]) : []),
    ];
    let y = 224;
    for (const [k, v] of filas) {
      doc.font("Helvetica").fontSize(10.5);
      const h = Math.max(20, doc.heightOfString(v, { width: w - 120 }) + 8);
      doc.font("Helvetica-Bold").fontSize(9.5).fillColor(NAVY).text(k, x, y, { width: 110 });
      doc.font("Helvetica").fontSize(10.5).fillColor(INK).text(v, x + 120, y, { width: w - 120 });
      y += h;
    }

    // Estado de cuenta: qué se pagó y qué queda
    y += 14;
    doc.font("Helvetica-Bold").fontSize(13).fillColor(NAVY).text("Su plan de pagos", x, y);
    y += 24;
    const fila = (a: string, b: string, c: string, opt: { fuerte?: boolean; fondo?: string; color?: string } = {}) => {
      doc.font(opt.fuerte ? "Helvetica-Bold" : "Helvetica").fontSize(10);
      const h = Math.max(22, doc.heightOfString(a, { width: w - 210 }) + 11);
      if (opt.fondo) doc.rect(x, y, w, h).fillColor(opt.fondo).fill();
      doc.fillColor(INK).text(a, x + 10, y + 6, { width: w - 210 });
      doc.fillColor(opt.color ?? MUTED).text(b, x + w - 190, y + 6, { width: 80 });
      doc.fillColor(INK).text(c, x + w - 110, y + 6, { width: 100, align: "right" });
      y += h;
      doc.moveTo(x, y).lineTo(x + w, y).lineWidth(0.5).strokeColor("#E2E8F0").stroke();
    };
    let pagado = 0, total = 0;
    for (const p of todos) {
      const ok = p.status === "paid";
      total += Number(p.amount);
      if (ok) pagado += Number(p.amount);
      fila(p.description, ok ? "Pagado" : "Pendiente", clp(p.amount), { fuerte: p.id === pay.id, fondo: p.id === pay.id ? "#FFF7ED" : undefined, color: ok ? GREEN : MUTED });
    }
    fila("Total neto del presupuesto", "", clp(total), { fuerte: true, fondo: PANEL });
    fila("Saldo pendiente a la fecha", "", clp(total - pagado), { fondo: PANEL });

    doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(
      "Este documento acredita la recepción del dinero y no reemplaza la boleta de honorarios, que se emite por separado."
      + (/^reserva/i.test(pay.description) ? " La reserva aparta su cupo y ya está descontada de la Cuota 1. El trabajo comienza al completar la Cuota 1; si desiste antes, se le devuelve completa." : ""),
      x, y + 16, { width: w, lineGap: 2 });

    // Pie (dentro del margen inferior: se anula para que pdfkit no agregue otra hoja)
    doc.page.margins.bottom = 0;
    const fy = doc.page.height - 56;
    doc.moveTo(x, fy).lineTo(x + w, fy).lineWidth(0.7).strokeColor("#757F8A").stroke();
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(NAVY).text("ArquitectoChile.com", x, fy + 9, { lineBreak: false, link: "https://arquitectochile.com" });
    doc.font("Helvetica").fillColor(MUTED).text("Arq. Patricio Becar Elissegaray · contacto@arquitectochile.com · La Florida, Santiago", x, fy + 21, { width: w, lineBreak: false });
    doc.end();
  });
}
