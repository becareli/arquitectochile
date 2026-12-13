// Informe PDF de carga de ocupación: se arma en el navegador con pdf-lib (sin servidor y sin tokens).
import { PDFDocument, PDFFont, PDFName, PDFPage, PDFString, StandardFonts, rgb } from "pdf-lib";

export type FilaInforme = { destino: string; m2: number; m2PorPersona: number; personas: number; vivienda: boolean };
export type DatosInforme = {
  proyecto: string;
  comuna: string;
  arquitecto: string;
  filas: FilaInforme[];
  equipamiento: number;
  total: number;
  usoPublico: boolean;
  avisos?: string[];
  fecha?: Date;
};

const NAVY = rgb(0x1d / 255, 0x25 / 255, 0x30 / 255);
const ORANGE = rgb(0xf9 / 255, 0x70 / 255, 0x15 / 255);
const INK = rgb(0x26 / 255, 0x32 / 255, 0x38 / 255);
const MUTED = rgb(0x5b / 255, 0x65 / 255, 0x73 / 255);
const SURFACE = rgb(0xf4 / 255, 0xf7 / 255, 0xfa / 255);
const LINE = rgb(0xd5 / 255, 0xdb / 255, 0xe3 / 255);
const WHITE = rgb(1, 1, 1);

const fmt = (n: number) => n.toLocaleString("es-CL", { maximumFractionDigits: 1 });

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) > width && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function link(page: PDFPage, x: number, y: number, w: number, h: number, url: string) {
  const ctx = page.doc.context;
  const annot = ctx.register(
    ctx.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: [x, y, x + w, y + h],
      Border: [0, 0, 0],
      A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
    }),
  );
  const annots = page.node.lookup(PDFName.of("Annots"));
  if (annots && "push" in annots) (annots as unknown as { push: (r: unknown) => void }).push(annot);
  else page.node.set(PDFName.of("Annots"), ctx.obj([annot]));
}

export async function crearInformePdf(d: DatosInforme, logoSrc: string | ArrayBuffer): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle("Informe de carga de ocupación");
  pdf.setAuthor("Patricio Becar Elissegaray, ArquitectoChile.com");
  let page = pdf.addPage([595.28, 841.89]);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = page.getWidth();
  const M = 48;
  const CW = W - 2 * M;

  // Cabecera navy con el logo sobre placa blanca
  page.drawRectangle({ x: 0, y: 742, width: W, height: 100, color: NAVY });
  try {
    const bytes = typeof logoSrc === "string" ? await fetch(logoSrc).then((r) => r.arrayBuffer()) : logoSrc;
    const logo = await pdf.embedPng(bytes);
    const h = 52;
    const w = (logo.width / logo.height) * h;
    page.drawRectangle({ x: M - 8, y: 766, width: w + 16, height: h + 12, color: WHITE });
    page.drawImage(logo, { x: M, y: 772, width: w, height: h });
    link(page, M - 8, 766, w + 16, h + 12, "https://arquitectochile.com/");
  } catch {
    page.drawText("ArquitectoChile.com", { x: M, y: 790, size: 16, font: bold, color: WHITE });
  }
  page.drawText("Informe de carga de ocupación", { x: 220, y: 800, size: 20, font: bold, color: WHITE });
  page.drawText("Calculado con la tabla del art. 4.2.4 de la OGUC", { x: 220, y: 780, size: 10.5, font: reg, color: rgb(0.8, 0.84, 0.88) });
  page.drawRectangle({ x: 0, y: 738, width: W, height: 4, color: ORANGE });

  let y = 708;
  const fecha = (d.fecha ?? new Date()).toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" });
  const datos: [string, string][] = [
    ["Proyecto", d.proyecto || "Sin nombre"],
    ["Comuna", d.comuna || "No indicada"],
    ["Preparado para", d.arquitecto],
    ["Fecha", fecha],
  ];
  for (const [k, v] of datos) {
    page.drawText(k, { x: M, y, size: 10, font: bold, color: MUTED });
    page.drawText(v.replace(/²/g, "2").slice(0, 80), { x: M + 100, y, size: 10.5, font: reg, color: INK });
    y -= 15;
  }

  // Resultado
  y -= 14;
  const boxH = 84;
  page.drawRectangle({
    x: M, y: y - boxH, width: CW, height: boxH,
    color: d.usoPublico ? rgb(1, 0.96, 0.92) : SURFACE,
    borderColor: d.usoPublico ? ORANGE : LINE, borderWidth: 1.5,
  });
  page.drawText("RESULTADO", { x: M + 16, y: y - 22, size: 9, font: bold, color: MUTED });
  const limite = d.equipamiento >= 90 && d.equipamiento <= 100; // bajo el umbral, pero cerca
  page.drawText(limite ? "No es de uso público, pero está en el límite" : d.usoPublico ? "Es edificio de uso público" : "No es edificio de uso público", {
    x: M + 16, y: y - 44, size: 18, font: bold, color: NAVY,
  });
  const linea =
    `Carga de ocupación de equipamiento: ${fmt(d.equipamiento)} personas` +
    (d.total !== d.equipamiento ? ` (total con vivienda: ${fmt(d.total)} personas)` : "") +
    ". Umbral: más de 100 personas en destino de equipamiento (OGUC art. 1.1.2).";
  let yy = y - 62;
  for (const l of wrap(linea, reg, 10, CW - 32)) {
    page.drawText(l, { x: M + 16, y: yy, size: 10, font: reg, color: INK });
    yy -= 13;
  }
  y -= boxH + 24;

  // Tabla de sectores
  const cols = [M, M + 280, M + 350, M + 425];
  page.drawRectangle({ x: M, y: y - 6, width: CW, height: 22, color: NAVY });
  ["Destino", "m2", "m2/persona", "Personas"].forEach((h, i) =>
    page.drawText(h, { x: cols[i] + 6, y: y + 1, size: 9.5, font: bold, color: WHITE }),
  );
  y -= 24;
  for (const f of d.filas.slice(0, 14)) {
    const nombre = (f.destino + (f.vivienda ? " (no cuenta)" : "")).replace(/²/g, "2");
    const ls = wrap(nombre, reg, 9.5, 268);
    ls.forEach((l, i) => page.drawText(l, { x: cols[0] + 6, y: y - i * 12, size: 9.5, font: reg, color: INK }));
    page.drawText(fmt(f.m2), { x: cols[1] + 6, y, size: 9.5, font: reg, color: INK });
    page.drawText(fmt(f.m2PorPersona), { x: cols[2] + 6, y, size: 9.5, font: reg, color: INK });
    page.drawText(fmt(f.personas), { x: cols[3] + 6, y, size: 9.5, font: bold, color: INK });
    y -= 12 * ls.length + 6;
    page.drawLine({ start: { x: M, y: y + 3 }, end: { x: M + CW, y: y + 3 }, thickness: 0.5, color: LINE });
    y -= 4;
  }

  // Qué significa para el proyecto
  y -= 14;
  page.drawText("Qué significa para el proyecto", { x: M, y, size: 13, font: bold, color: NAVY });
  y -= 20;
  const puntos = [
    limite
      ? "Hoy el informe favorable es voluntario, pero si la carga de equipamiento llega a superar las 100 personas pasa a ser obligatorio (LGUC art. 116 bis): conviene confirmarlo con los planos."
      : d.usoPublico
      ? "El informe favorable de revisor independiente de arquitectura es obligatorio para el permiso (LGUC art. 116 bis)."
      : "El informe favorable de revisor independiente de arquitectura es voluntario, pero trae beneficios concretos.",
    "La DOM debe pronunciarse en 15 días hábiles en vez de 25 cuando se acompaña el informe favorable (LGUC art. 118, Ley 21.826).",
    "Los derechos municipales del permiso se reducen en 30 % (LGUC art. 116 bis y art. 130). En muchos proyectos ese ahorro cubre buena parte de la revisión.",
    "Desde la Ley 21.718, el revisor responde solidariamente con el arquitecto: el expediente llega a la DOM revisado con criterio de DOM.",
  ];
  for (const p of puntos) {
    page.drawCircle({ x: M + 4, y: y + 3.5, size: 2.5, color: ORANGE });
    for (const l of wrap(p, reg, 10, CW - 18)) {
      page.drawText(l, { x: M + 14, y, size: 10, font: reg, color: INK });
      y -= 13;
    }
    y -= 3;
  }

  const nuevaPagina = (alto: number) => {
    if (y - alto < 86) {
      page = pdf.addPage([595.28, 841.89]);
      y = 790;
    }
  };

  // Casos límite
  for (const a of d.avisos ?? []) {
    const ls = wrap(a, bold, 10, CW - 24);
    nuevaPagina(ls.length * 13 + 20);
    page.drawRectangle({ x: M, y: y - ls.length * 13 - 6, width: CW, height: ls.length * 13 + 16, color: rgb(1, 0.97, 0.86), borderColor: rgb(0.85, 0.65, 0.2), borderWidth: 1 });
    ls.forEach((l, i) => page.drawText(l, { x: M + 12, y: y - i * 13, size: 10, font: bold, color: rgb(0.45, 0.3, 0.02) }));
    y -= ls.length * 13 + 22;
  }

  // Documentos a preparar
  const docs = [
    "Certificado de Informaciones Previas (CIP) vigente.",
    "Solicitud de permiso en el formulario único nacional del MINVU que corresponda.",
    "Planos de arquitectura con cuadro de superficies por recinto y destino.",
    "Cálculo de carga de ocupación por recinto (como el de este informe, con superficie útil).",
    "Especificaciones técnicas y proyectos de especialidades que exija el permiso.",
    "Informe favorable del revisor independiente de arquitectura en el formato tipo del MINVU (DDU 514).",
  ];
  nuevaPagina(24 + docs.length * 13.5);
  y -= 4;
  page.drawText("Documentos para preparar el ingreso", { x: M, y, size: 13, font: bold, color: NAVY });
  y -= 20;
  docs.forEach((doc, i) => {
    page.drawText(`${i + 1}.`, { x: M, y, size: 10, font: bold, color: ORANGE });
    page.drawText(doc, { x: M + 16, y, size: 10, font: reg, color: INK });
    y -= 13.5;
  });
  y -= 8;

  // Aviso
  nuevaPagina(16);
  y -= 6;
  for (const l of wrap(
    "Cálculo referencial con la tabla del art. 4.2.4 de la OGUC. La carga definitiva depende del proyecto, de la superficie útil de cada recinto y del criterio de la DOM. Hoteles y hogares se cuentan como equipamiento.",
    reg, 8.5, CW,
  )) {
    page.drawText(l, { x: M, y, size: 8.5, font: reg, color: MUTED });
    y -= 11;
  }

  // Pie con la firma
  page.drawRectangle({ x: 0, y: 0, width: W, height: 80, color: SURFACE });
  page.drawRectangle({ x: 0, y: 80, width: W, height: 2, color: ORANGE });
  page.drawText("Patricio Becar Elissegaray", { x: M, y: 58, size: 12, font: bold, color: NAVY });
  page.drawText("Arquitecto U. de Chile · Revisor independiente de arquitectura, MINVU Rol 237-13", { x: M, y: 44, size: 9.5, font: reg, color: INK });
  const contacto = "+56 9 7931 6827 · contacto@arquitectochile.com · arquitectochile.com";
  page.drawText(contacto, { x: M, y: 30, size: 9.5, font: reg, color: INK });
  link(page, M, 26, reg.widthOfTextAtSize(contacto, 9.5), 14, "https://arquitectochile.com/revisor-independiente-de-arquitectura");
  page.drawText("¿Quiere el informe favorable? Responda el correo con el CIP y los planos y le envío un presupuesto.", {
    x: M, y: 14, size: 8.5, font: bold, color: rgb(0xc2 / 255, 0x41 / 255, 0x0c / 255),
  });

  return pdf.save();
}

export function aBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)));
  return btoa(bin);
}
