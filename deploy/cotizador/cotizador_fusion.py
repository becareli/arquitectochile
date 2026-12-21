#!/usr/bin/env python3
"""
Cotizador de Fusión de Terrenos Urbanos — ArquitectoChile.com

Uso:
    python cotizador_fusion.py datos.json salida.pdf [--uf 40123.45]

1. calcular(datos)  -> honorario según el segmento del cliente, extras y alertas.
2. generar_pdf(...) -> presupuesto en PDF con la marca, folio y código QR.

Segmentos (los elige el cliente en el formulario):
  propietario  · ampliar o construir su casa      -> base 17 UF (≈ $700.000), +4 UF por predio adicional
  constructor  · condominio o casas para vender   -> base 25 UF, +4 UF por predio adicional
  inmobiliaria · edificio o venta a inmobiliaria  -> mínimo 40 UF; Patricio fija el valor
                 (0,3%–0,5% del valor comercial del paño) en «Modificar»
  no_sabe      · se cotiza como propietario y se ofrece el Informe de cabida express

Topografía (opcional, la fija Patricio en «Modificar»): costo del topógrafo + 25 % de coordinación,
en pesos y fuera del total en UF de honorarios.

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
import qrcode

from cotizador import (COMUNAS_RM, REGLAS as REGLAS_SUB, _fuentes, a_pesos, clp, obtener_uf,
                       pesos_en_texto, repartir_pagos, ufmt,
                       TEXTO_RESERVA, guardar_resultado)

AQUI = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- reglas
SEGMENTOS = {
    "propietario":  {"base": 17, "extra": 4,  "titulo": "Propietario",
                     "cabida": "Informe de cabida express: $197.000"},
    "constructor":  {"base": 25, "extra": 4, "titulo": "Constructor",
                     "cabida": "Estudio de cabida profesional: desde 15 UF"},
    "inmobiliaria": {"base": 40, "extra": 0,  "titulo": "Inmobiliaria",
                     "cabida": "Estudio de cabida con volumetría y unidades: desde 40 UF"},
}
REGLAS = {
    "uf_construcciones": 8,
    "margen_topografia": 0.25,  # coordinación del topógrafo     # construcciones con permiso y recepción que graficar
    "validez_dias": 15,
    "pago": REGLAS_SUB["pago"],  # 40/40/20, igual que subdivisión
    "reserva_clp": REGLAS_SUB["reserva_clp"],
    "retencion": REGLAS_SUB["retencion"],
    "url_verificacion": REGLAS_SUB["url_verificacion"],
}
NOMBRE_SEG = {"no_sabe": "propietario"}


def calcular(d, uf):
    alertas = []
    seg_in = (d.get("segmento") or "propietario").lower()
    seg = NOMBRE_SEG.get(seg_in, seg_in)
    if seg not in SEGMENTOS:
        seg = "propietario"
    S = SEGMENTOS[seg]
    n = max(2, int(d.get("n_predios", 2) or 2))

    base = S["base"]
    extra = max(0, n - 2) * S["extra"]
    constr = REGLAS["uf_construcciones"] if d.get("construcciones") == "con_permiso" else 0
    total = round(base + extra + constr, 2)
    if d.get("uf_total_manual"):  # Patricio fija los honorarios a mano al modificar
        total = round(float(d["uf_total_manual"]), 2)

    # Alertas: detienen el envío automático
    if seg == "inmobiliaria" and not d.get("uf_total_manual"):
        alertas.append("Inmobiliaria: honorario mínimo de 40 UF. Fije el valor (0,3%–0,5% del valor comercial del paño) en «Modificar».")
    if seg_in == "no_sabe":
        alertas.append("El cliente aún no sabe qué construir: ofrézcale el Informe de cabida express.")
    if d.get("dueno") == "distintos":
        alertas.append("Los predios son de dueños distintos: deben quedar a un solo nombre antes de fusionar (DDU 124).")
    if d.get("construcciones") == "sin_permiso":
        alertas.append("Hay construcciones sin permiso: evaluar regularización antes o en paralelo.")
    if d.get("construcciones") == "no_sabe":
        alertas.append("El cliente no sabe si hay construcciones con permiso: confirmar antes de enviar.")
    if (d.get("comuna") or "").strip().lower() not in COMUNAS_RM:
        alertas.append(f"Comuna «{d.get('comuna')}» fuera de la Región Metropolitana: el servicio no cubre ese caso.")
    if n >= 4:
        alertas.append("Cuatro o más predios: confirme el número exacto con el cliente.")
    if not d.get("tiene_cip"):
        alertas.append("No adjuntó CIP: revise zona, afectación e incentivos normativos antes de aprobar.")

    topo_costo = float(d.get("topografia_clp") or 0)
    topo = round(topo_costo * (1 + REGLAS["margen_topografia"])) if topo_costo > 0 else 0

    hoy = date.fromisoformat(d["fecha"]) if d.get("fecha") else date.today()
    ret = REGLAS["retencion"].get(hoy.year, max(REGLAS["retencion"].values()))
    neto = a_pesos(total, uf)
    c_extra, c_constr = a_pesos(extra, uf), a_pesos(constr, uf)
    c_base = neto - c_extra - c_constr
    return {
        "uf": uf, "segmento": seg, "segmento_cliente": seg_in, "seg_titulo": S["titulo"], "cabida": S["cabida"],
        "uf_base": base, "uf_predios": extra, "n_predios_extra": max(0, n - 2), "uf_extra_unit": S["extra"],
        "uf_construcciones": constr, "uf_total": total, "topografia_clp": topo, "clp_neto": neto,
        "clp_base": c_base, "clp_predios": c_extra, "clp_construcciones": c_constr,
        "retencion": ret, "clp_bruto": neto / (1 - ret / 100), "derechos": 0,
        "alertas": alertas, "automatico": not alertas, "fecha": hoy,
        "validez": hoy + timedelta(days=REGLAS["validez_dias"]),
        "pagos": repartir_pagos(neto, REGLAS["pago"], REGLAS["reserva_clp"]),
    }


def folio_y_huella(d, c):
    base = f"{d.get('nombre')}|{d.get('direccion')}|{d.get('comuna')}|{c['uf_total']}|{c['fecha']}"
    h = hashlib.sha256(base.encode()).hexdigest()
    folio = d.get("folio") or f"FUS-{c['fecha']:%Y%m%d}-{h[:4].upper()}"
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
        cv.drawString(58 * mm, Hh - 14 * mm, "Diagnóstico y presupuesto · Fusión de Terrenos")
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
    n = max(2, int(d.get("n_predios", 2) or 2))
    dirs = [x for x in d.get("direcciones", []) if x] or [d.get("direccion", "")]
    E = [tabla([
        ["Mandante", d["nombre"]],
        ["Predios a fusionar", "<br/>".join(dirs) + f"<br/>{d.get('comuna', '')}"],
        ["Número de predios", str(n)],
    ], [45 * mm, W - 45 * mm], head=False)]

    E.append(Paragraph("1. Lo que gana con la fusión", H2))
    E.append(Paragraph("Sus predios pasan a ser uno solo, con un solo rol. El artículo 63 de la Ley General de Urbanismo y Construcciones "
                       "aumenta en un 30% el coeficiente de constructibilidad del predio fusionado. La altura, la densidad y las demás "
                       "normas de su Certificado de Informaciones Previas siguen aplicando, y el beneficio no rige en zonas con "
                       "incentivos normativos del Plan Regulador.", P))
    m2a, m2d = d.get("calc_m2_antes"), d.get("calc_m2_despues")
    if m2a and m2d:
        E.append(Spacer(1, 4))
        E.append(Paragraph(f"Según su cálculo en nuestra página: <b>{ufmt(float(m2a))} m²</b> hoy por separado y hasta "
                           f"<b>{ufmt(float(m2d))} m²</b> de constructibilidad fusionado. Lo confirmamos con su CIP.", P))

    E.append(Paragraph("2. Alcance del servicio", H2))
    for it in ["<b>a)</b> Revisión del CIP de cada predio y del dominio: un solo propietario, zona y afectaciones.",
               "<b>b)</b> Plano de fusión: situación anterior, situación actual, perfil oficial, cuadro de superficies y viñeta.",
               "<b>c)</b> Solicitud de fusión (formulario único nacional), patrocinio ante la DOM y respuesta a todas las observaciones.",
               "<b>d)</b> Resolución de fusión y solicitud del rol único ante el SII (Formulario 2118)."]:
        E.append(Paragraph(it, S("li", leftIndent=8)))
    if c["uf_construcciones"]:
        E.append(Paragraph("<b>e)</b> Graficación de las construcciones con Permiso de Edificación y Recepción Final.", S("li2", leftIndent=8)))

    E.append(Paragraph("3. Valor del servicio", H2))
    filas = [["Concepto", "Valor"], ["Fusión de 2 predios: plano, expediente, tramitación DOM y resolución", clp(c["clp_base"])]]
    if c["uf_predios"]:
        filas.append([f"Predios adicionales ({c['n_predios_extra']} × {clp(a_pesos(c['uf_extra_unit'], c['uf']))})", clp(c["clp_predios"])])
    if c["uf_construcciones"]:
        filas.append(["Construcciones con permiso y recepción que graficar", clp(c["clp_construcciones"])])
    filas.append(["Rol único en el SII", "Incluido"])
    filas.append(["<b>Total neto</b>", f"<b>{clp(c['clp_neto'])}</b>"])
    E.append(tabla(filas, [W - 32 * mm, 32 * mm], bold_last=True))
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

    if c["topografia_clp"]:
        E.append(Spacer(1, 4))
        E.append(tabla([["Adicional: levantamiento topográfico", "Monto"],
                        ["Topógrafo de confianza, coordinado por ArquitectoChile.com (se paga al encargarlo)", clp(c["topografia_clp"])]],
                       [W - 40 * mm, 40 * mm]))

    E.append(KeepTogether([Paragraph("4. Costos de terceros (los paga el propietario)", H2), tabla([["Concepto", "Monto"],
        ["Derechos municipales de fusión: 1 cuota de ahorro CORVI", "Monto bajo, lo fija la DOM"],
        ["Certificados (CIP, dominio vigente, avalúo)", "Arancel de cada oficina"],
        ["Inscripción de la fusión en el Conservador de Bienes Raíces", "Arancel del Conservador"]],
        [W - 52 * mm, 52 * mm])]))

    E.append(Paragraph("5. Complemento opcional", H2))
    E.append(Paragraph(f"¿Quiere saber cuánto se puede construir en el terreno fusionado? {pesos_en_texto(c['cabida'], c['uf'])}. Pídalo al aceptar este presupuesto.", P))

    E.append(Paragraph("6. Plazos", H2))
    E.append(Paragraph("Plano y expediente listos para ingreso en 10 días hábiles desde la recepción de todos los antecedentes. "
                       "El plazo de la DOM no depende de nosotros; como referencia, una fusión de tres lotes en Santiago se aprobó "
                       "en 3,5 meses desde el ingreso, con una ronda de observaciones.", P))

    E.append(Paragraph("7. No incluido", H2))
    E.append(Paragraph("Derechos y certificados (arriba), aranceles del Conservador, " + ("" if c["topografia_clp"] else "levantamiento topográfico (si la DOM lo pide, se lo cotizamos), ") + "regularización de "
                       "construcciones sin permiso, permisos de edificación y cualquier ítem no indicado expresamente.", P))

    E.append(Paragraph("8. Condiciones", H2))
    for x in ["Todos los predios deben quedar a nombre de un mismo propietario antes del ingreso (persona, sociedad o sucesión).",
              "Término anticipado por el mandante: comenzado el trabajo y antes del ingreso a la DOM se paga el 50% del total; después del ingreso, el 100%.",
              f"Validez del presupuesto: {REGLAS['validez_dias']} días (hasta el {c['validez']:%d-%m-%Y})."]:
        E.append(Paragraph("• " + x, S("c", leftIndent=8)))

    E.append(Paragraph("9. Garantía", H2))
    E.append(Paragraph("Si la Dirección de Obras observa el plano que preparamos, lo corregimos sin costo adicional hasta obtener la resolución.", P))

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
            "segmento": c["segmento"], "segmento_cliente": c["segmento_cliente"], "topografia_clp": c["topografia_clp"],
            "pagos": c["pagos"]}


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(1)
    datos = json.load(open(sys.argv[1], encoding="utf-8"))
    uf_resp = sys.argv[sys.argv.index("--uf") + 1] if "--uf" in sys.argv else None
    uf = float(uf_resp) if uf_resp else obtener_uf()
    res = generar_pdf(datos, calcular(datos, uf), sys.argv[2])
    guardar_resultado(sys.argv[2], res)
    print(json.dumps(res, ensure_ascii=False, indent=2))
