#!/usr/bin/env python3
"""
Cotizador de Regularización (Ley del Mono) — ArquitectoChile.com

Uso:
    python cotizador_regularizacion.py datos.json salida.pdf [--uf 40123.45]

Tres precios fijos en pesos según los m² sin permiso, más la vía normal (la fija Patricio en «Modificar»):
  m120  · hasta 120 m²               m180  · entre 120 y 180 m²
  micro · microempresa inofensiva o equipamiento social
  normal· fuera de la Ley del Mono: permiso de edificación y recepción final

LEY_VIGENTE: cambiar a True el día que la ley nueva (boletín 18.189-14) se publique en el Diario Oficial,
después de confirmar tramos, avalúo, fecha y plazo con el texto publicado.

Toda alerta deja el caso en revisión personal: nada llega al cliente sin aprobación.
"""
import json
import os
import sys
from datetime import date, timedelta

from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.platypus import (BaseDocTemplate, Frame, KeepTogether, PageTemplate,
                                Paragraph, Spacer, Table, TableStyle)
import hashlib
from xml.sax.saxutils import escape
import qrcode

from cotizador import (REGLAS as REGLAS_SUB, _fuentes, a_pesos, clp, obtener_uf,
                       repartir_pagos, ufmt,
                       TEXTO_RESERVA, guardar_resultado)

AQUI = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- reglas
LEY_VIGENTE = False
TRAMOS = {
    "m120":   {"precio": 1_180_000, "titulo": "Hasta 120 m²"},
    "m180":   {"precio": 1_890_000, "titulo": "Entre 120 y 180 m²"},
    "micro":  {"precio": 2_490_000, "titulo": "Microempresa o equipamiento social"},
    "normal": {"precio": 2_490_000, "titulo": "Vía normal: permiso y recepción final"},
}
REGLAS = {
    "validez_dias": 15,
    "pago": [("Antes de comenzar el trabajo", 0.40), ("Al ingresar el expediente a la DOM", 0.40),
             ("Con la aprobación de la DOM", 0.20)],
    "reserva_clp": REGLAS_SUB["reserva_clp"],
    "retencion": REGLAS_SUB["retencion"],
    "url_verificacion": REGLAS_SUB["url_verificacion"],
}
# Respuestas del formulario de la página -> claves internas
M2 = {"Hasta 120 m²": "m120", "Entre 120 y 180 m²": "m180", "Más de 180 m²": "mas", "Microempresa o equipamiento": "micro", "No lo sé": "nose"}
CUANDO = {"Antes de febrero de 2016": "antes2016", "Entre febrero de 2016 y noviembre de 2025": "hasta2025",
          "Después de noviembre de 2025": "despues", "No lo sé": "nose"}


def calcular(d, uf):
    alertas = []
    m2 = M2.get(d.get("m2"), d.get("m2") or "nose")
    cuando = CUANDO.get(d.get("cuando"), d.get("cuando") or "nose")
    tramo = d.get("tramo") if d.get("tramo") in TRAMOS else None
    if not tramo:
        tramo = "normal" if m2 == "mas" or cuando == "despues" else m2 if m2 in TRAMOS else "m120"
    T = TRAMOS[tramo]
    manual = int(round(float(d["total_clp_manual"]))) if d.get("total_clp_manual") else 0
    neto = manual or T["precio"]

    # Alertas: detienen el envío automático
    if tramo == "normal" and not manual:
        alertas.append("Queda fuera de la Ley del Mono (más de 180 m² o construido después de noviembre de 2025): va por la vía normal. Fije el valor en «Modificar».")
    if m2 == "nose":
        alertas.append("El cliente no sabe los m²: se cotizó el primer tramo. Confírmelos antes de aprobar.")
    if cuando == "nose":
        alertas.append("El cliente no sabe cuándo se construyó: pida una prueba de la fecha (fotos, boletas, contribuciones).")
    if tramo != "normal" and not LEY_VIGENTE:
        alertas.append("La ley nueva aún no se publica en el Diario Oficial: solo se puede ingresar hoy si es anterior al 4 de febrero de 2016 y cumple los topes actuales."
                       if cuando == "antes2016" else
                       "La ley nueva aún no se publica en el Diario Oficial: este caso depende de ella para ingresar.")
    if not d.get("tiene_avaluo"):
        alertas.append("Falta el certificado de avalúo fiscal: revise el tope en UF antes de aprobar.")

    hoy = date.fromisoformat(d["fecha"]) if d.get("fecha") else date.today()
    ret = REGLAS["retencion"].get(hoy.year, max(REGLAS["retencion"].values()))
    return {
        "uf": uf, "tramo": tramo, "tramo_titulo": T["titulo"], "m2": m2, "cuando": cuando,
        "uf_total": round(neto / uf, 2), "clp_neto": neto, "retencion": ret, "clp_bruto": neto / (1 - ret / 100),
        "derechos": 0, "alertas": alertas, "automatico": not alertas, "fecha": hoy,
        "validez": hoy + timedelta(days=REGLAS["validez_dias"]),
        "pagos": repartir_pagos(neto, REGLAS["pago"], REGLAS["reserva_clp"]),
    }


def folio_y_huella(d, c):
    base = f"{d.get('nombre')}|{d.get('direccion')}|{d.get('comuna')}|{c['clp_neto']}|{c['fecha']}"
    h = hashlib.sha256(base.encode()).hexdigest()
    folio = d.get("folio") or f"REG-{c['fecha']:%Y%m%d}-{h[:4].upper()}"
    return folio, h[:12]


NAVY, ORANGE, INK, MUTED, LINE, SOFT, BP = (HexColor(x) for x in
                                            ("#0F172A", "#F97316", "#1F2937", "#64748B", "#E2E8F0", "#FFF7ED", "#1E4E86"))


def generar_pdf(d, c, salida):
    _fuentes()
    folio, huella = folio_y_huella(d, c)
    url = f"{REGLAS['url_verificacion']}?folio={folio}&h={huella}"
    qr_png = os.path.join(os.path.dirname(os.path.abspath(salida)), f".qr_{folio}.png")
    qrcode.make(url, box_size=6, border=1).save(qr_png)

    S = lambda name, **k: ParagraphStyle(name, fontName=k.pop("f", "Inter"), fontSize=k.pop("s", 9.4),
                                         leading=k.pop("l", 12.8), textColor=k.pop("c", INK), **k)
    H2 = S("h2", f="Inter-B", s=11.2, l=14, c=NAVY, spaceBefore=8, spaceAfter=3)
    P, PS, PB = S("p"), S("ps", s=8.6, l=12, c=MUTED), S("pb", f="Inter-SB")

    def deco(cv, doc):
        W, Hh = LETTER
        cv.saveState()
        cv.setFillColor(BP); cv.rect(0, Hh - 30 * mm, W, 30 * mm, fill=1, stroke=0)
        cv.setStrokeColor(HexColor("#2F64A0")); cv.setLineWidth(0.4)  # cuadrícula de plano
        for x in range(0, int(W), 20):
            cv.line(x, Hh - 30 * mm, x, Hh)
        cv.setFillColor(ORANGE); cv.rect(0, Hh - 31.2 * mm, W, 1.2 * mm, fill=1, stroke=0)
        cv.setFillColor(white); cv.roundRect(16 * mm, Hh - 26 * mm, 36 * mm, 22 * mm, 2.5 * mm, fill=1, stroke=0)
        cv.drawImage(ImageReader(os.path.join(AQUI, "logo.png")), 18 * mm, Hh - 24.5 * mm, 32 * mm, 19 * mm,
                     preserveAspectRatio=True, mask="auto")
        cv.setFillColor(white); cv.setFont("Inter-XB", 15)
        cv.drawString(58 * mm, Hh - 14 * mm, "Diagnóstico y presupuesto · Regularización")
        cv.setFont("Inter", 9); cv.setFillColor(HexColor("#DCE7F5"))
        cv.drawString(58 * mm, Hh - 20 * mm, f"Folio {folio}  ·  Emitido {c['fecha']:%d-%m-%Y}  ·  Válido hasta {c['validez']:%d-%m-%Y}")
        cv.setStrokeColor(LINE); cv.line(16 * mm, 18 * mm, W - 16 * mm, 18 * mm)
        cv.setFillColor(MUTED); cv.setFont("Inter", 7.8)
        cv.drawString(16 * mm, 13 * mm, "ArquitectoChile.com · contacto@arquitectochile.com · +56 9 7931 6827 · La Florida, Santiago")
        cv.drawRightString(W - 16 * mm, 13 * mm, f"Página {doc.page}")
        cv.restoreState()

    doc = BaseDocTemplate(salida, pagesize=LETTER, leftMargin=16 * mm, rightMargin=16 * mm, topMargin=38 * mm,
                          bottomMargin=24 * mm, title=f"Presupuesto {folio}",
                          author="Patricio Becar Elissegaray · ArquitectoChile.com")
    doc.addPageTemplates([PageTemplate(frames=[Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="f")], onPage=deco)])

    def tabla(filas, widths, head=True, bold_last=False):
        t = Table([[Paragraph(str(x), PB if (head and i == 0) or (bold_last and i == len(filas) - 1) else P) for x in f]
                   for i, f in enumerate(filas)], colWidths=widths, repeatRows=1 if head else 0)
        st = [("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LINEBELOW", (0, 0), (-1, -1), 0.5, LINE),
              ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4)]
        if head:
            st.append(("BACKGROUND", (0, 0), (-1, 0), HexColor("#F1F5F9")))
        if bold_last:
            st.append(("BACKGROUND", (0, -1), (-1, -1), SOFT))
        t.setStyle(TableStyle(st))
        return t

    W = doc.width
    normal = c["tramo"] == "normal"
    E = [tabla([
        ["Mandante", escape(str(d["nombre"]))],
        ["Propiedad", escape(", ".join(x for x in (d.get("direccion"), d.get("comuna")) if x))],
        ["Superficie a regularizar", {"m120": "Hasta 120 m²", "m180": "Entre 120 y 180 m²", "mas": "Más de 180 m²",
                                      "micro": "Microempresa o equipamiento social"}.get(c["m2"], "Por confirmar en el levantamiento")],
    ], [45 * mm, W - 45 * mm], head=False)]

    E.append(Paragraph("1. Lo que usted obtiene", H2))
    if normal:
        E.append(Paragraph("Su construcción queda reconocida por la municipalidad con permiso de edificación y recepción final. "
                           "Por su fecha o su superficie, su caso se tramita por la vía normal y no por la Ley del Mono.", P))
    else:
        E.append(Paragraph("Su construcción queda reconocida por la municipalidad: permiso y recepción final en un solo trámite, por la Ley 20.898, "
                           "conocida como Ley del Mono. Es el papel que pide el banco cuando su comprador necesita un crédito hipotecario.", P))
        if not LEY_VIGENTE:
            E.append(Spacer(1, 3))
            E.append(Paragraph("La ampliación de esta ley (hasta 180 m² y construcciones anteriores al 28 de noviembre de 2025) fue despachada por el Congreso "
                               "el 1 de diciembre de 2026 y rige desde su publicación en el Diario Oficial. Mientras tanto dejamos listos el levantamiento, "
                               "los planos y el expediente, e ingresamos apenas su caso pueda acogerse.", PS))

    E.append(Paragraph("2. Alcance del servicio", H2))
    for it in ["<b>a)</b> Revisión de antecedentes: permisos y recepciones anteriores, CIP, avalúo fiscal y fecha de construcción.",
               "<b>b)</b> Levantamiento en terreno de lo construido, con sus medidas.",
               "<b>c)</b> Planos, especificaciones resumidas e informe técnico firmado por arquitecto.",
               "<b>d)</b> Expediente completo, ingreso a la Dirección de Obras y respuesta a sus observaciones.",
               "<b>e)</b> Retiro y entrega de su certificado" + (" de recepción final." if normal else " de regularización, que equivale a permiso y recepción final.")]:
        E.append(Paragraph(it, S("li", leftIndent=8)))

    E.append(Paragraph("3. Valor del servicio", H2))
    E.append(tabla([["Concepto", "Valor"], [f"Regularización · {c['tramo_titulo']}", clp(c["clp_neto"])],
                    ["<b>Total neto</b>", f"<b>{clp(c['clp_neto'])}</b>"]], [W - 32 * mm, 32 * mm], bold_last=True))
    E.append(Spacer(1, 3))
    E.append(Paragraph(f"Valor fijo en pesos: no se reajusta hasta el {c['validez']:%d-%m-%Y}. "
                       f"Se emite boleta de honorarios con la retención vigente ({ufmt(c['retencion'])}%): monto bruto {clp(c['clp_bruto'])}.", PS))
    E.append(Spacer(1, 4))
    E.append(tabla([["Pago", "Cuándo se paga", "Monto"]] + [[p["nombre"], p["cuando"], clp(p["monto"])] for p in c["pagos"]]
                   + [["<b>Total neto</b>", "", f"<b>{clp(c['clp_neto'])}</b>"]],
                   [28 * mm, W - 60 * mm, 32 * mm], bold_last=True))
    if c["pagos"][0]["clave"] == "reserva":
        E.append(Spacer(1, 3))
        E.append(Paragraph(TEXTO_RESERVA, PS))

    derechos = ("Los fija la DOM" if normal else {"m120": "Sin costo en este tramo", "m180": "La mitad del valor normal"}.get(c["tramo"], "Los fija la DOM")
                if LEY_VIGENTE else "Los fija la DOM según la ley vigente al ingresar")
    E.append(KeepTogether([Paragraph("4. Costos de terceros (los paga el propietario)", H2), tabla([["Concepto", "Monto"],
        ["Derechos municipales", derechos],
        ["Certificados (CIP, dominio vigente, avalúo)", "Arancel de cada oficina"],
        ["Obras o certificados de instalaciones que exija la DOM", "Solo si se piden"]],
        [W - 66 * mm, 66 * mm])]))

    E.append(Paragraph("5. Plazos", H2))
    E.append(Paragraph("Planos y expediente listos para ingreso en 15 días hábiles desde la visita y la recepción de todos los antecedentes. "
                       "El plazo de la Dirección de Obras no depende de nosotros.", P))

    E.append(Paragraph("6. No incluido", H2))
    E.append(Paragraph("Derechos y certificados (arriba), proyectos de especialidades, obras de reparación o adecuación, demoliciones, "
                       "trámites en el Conservador de Bienes Raíces y cualquier ítem no indicado expresamente.", P))

    E.append(Paragraph("7. Condiciones", H2))
    for x in ["El valor corresponde al tramo indicado. Si el levantamiento muestra otra superficie o destino, se lo informamos antes de seguir.",
              "Término anticipado por el mandante: comenzado el trabajo y antes del ingreso a la DOM se paga el 50% del total; después del ingreso, el 100%.",
              f"Validez del presupuesto: {REGLAS['validez_dias']} días (hasta el {c['validez']:%d-%m-%Y})."]:
        E.append(Paragraph("• " + x, S("c", leftIndent=8)))

    E.append(Paragraph("8. Garantía", H2))
    E.append(Paragraph("Si la Dirección de Obras observa los planos o el expediente que preparamos, los corregimos sin costo adicional. "
                       "Y si al revisar sus antecedentes vemos que su caso no califica, se lo decimos antes de que pague.", P))

    from reportlab.platypus import Image as RLImage
    firma = os.path.join(AQUI, "rubrica.png")
    firma_cell = [Paragraph("Atentamente,", P)]
    firma_cell.append(RLImage(firma, width=48 * mm, height=30 * mm, kind="proportional") if os.path.exists(firma) else Spacer(1, 14 * mm))
    firma_cell += [Paragraph("<b>Patricio Becar Elissegaray</b>", P),
                   Paragraph("Arquitecto Universidad de Chile desde 1999 · Revisor Independiente de Arquitectura MINVU", PS)]
    qr_cell = [RLImage(qr_png, width=24 * mm, height=24 * mm),
               Paragraph(f"Verifique este presupuesto<br/>Folio {folio}", S("q", s=7.4, l=9.6, c=MUTED, alignment=1))]
    t = Table([[firma_cell, qr_cell]], colWidths=[W - 40 * mm, 40 * mm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "BOTTOM"), ("ALIGN", (1, 0), (1, 0), "CENTER")]))
    E += [Spacer(1, 10), KeepTogether(t)]

    doc.build(E)
    os.remove(qr_png)
    return {"folio": folio, "huella": huella, "url_verificacion": url, "automatico": c["automatico"],
            "alertas": c["alertas"], "uf_total": c["uf_total"], "clp_neto": round(c["clp_neto"]), "derechos": 0,
            "tramo": c["tramo"], "tramo_titulo": c["tramo_titulo"], "cuando": c["cuando"], "m2": c["m2"],
            "ley_vigente": LEY_VIGENTE, "pagos": c["pagos"]}


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(1)
    datos = json.load(open(sys.argv[1], encoding="utf-8"))
    uf_resp = sys.argv[sys.argv.index("--uf") + 1] if "--uf" in sys.argv else None
    uf = float(uf_resp) if uf_resp else obtener_uf()
    res = generar_pdf(datos, calcular(datos, uf), sys.argv[2])
    guardar_resultado(sys.argv[2], res)
    print(json.dumps(res, ensure_ascii=False, indent=2))
