#!/usr/bin/env python3
"""
Cotizador de Subdivisión de Terrenos Urbanos — ArquitectoChile.com

Uso:
    python cotizador.py datos.json salida.pdf [--uf 40123.45]

1. calcular(datos)  -> aplica la fórmula del honorario, los derechos (2%) y las alertas.
2. generar_pdf(...) -> arma el presupuesto en PDF con la marca, folio y código QR.

Si hay alertas, el resultado trae "automatico": False y el PDF sale marcado
como BORRADOR para revisión personal de Patricio (nunca se envía solo).
"""
import hashlib
import json
import os
import re
import sys
import urllib.request
from datetime import date, timedelta

import qrcode
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (Paragraph, Table, TableStyle, Spacer, KeepTogether,
                                BaseDocTemplate, Frame, PageTemplate)
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm

AQUI = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- reglas
REGLAS = {
    "piso_uf": 40,                 # honorario mínimo (2 lotes)
    "pct_avaluo": 0.01,            # 1% del avalúo fiscal del terreno
    "uf_lote_extra": 10,           # desde el 3er lote
    "uf_construcciones": 8,        # edificaciones con PE y RF a graficar (art. 2.6.3)
    "uf_afecta": 20,               # división afecta: cesión y perfiles
    "piso_uf_comercial": 80,       # destino comercial / industrial (a validar)
    "pct_derechos": 0.02,          # art. 130 N°1 LGUC
    "validez_dias": 15,
    # Reserva fija en pesos: cabe en la primera transferencia a un destinatario nuevo (CuentaRUT: $200.000).
    # Es parte del total y se descuenta de la Cuota 1.
    "reserva_clp": 200_000,
    "pago": [("Antes de comenzar el trabajo", 0.40), ("Al ingresar el expediente a la DOM", 0.40),
             ("Con la resolución de aprobación", 0.20)],
    # Retención de boletas de honorarios (Ley 21.133). Confirmar cada enero con el contador.
    "retencion": {2025: 14.5, 2026: 15.25, 2027: 16.0, 2028: 17.0},
    "url_verificacion": "https://arquitectochile.com/verificar",
}
COMUNAS_RM = {
    "alhué", "buin", "calera de tango", "cerrillos", "cerro navia", "colina", "conchalí", "curacaví", "el bosque", "el monte",
    "estación central", "huechuraba", "independencia", "isla de maipo", "la cisterna", "la florida", "la granja", "la pintana",
    "la reina", "lampa", "las condes", "lo barnechea", "lo espejo", "lo prado", "macul", "maipú", "maría pinto", "melipilla",
    "ñuñoa", "padre hurtado", "paine", "pedro aguirre cerda", "peñaflor", "peñalolén", "pirque", "providencia", "pudahuel",
    "puente alto", "quilicura", "quinta normal", "recoleta", "renca", "san bernardo", "san joaquín", "san josé de maipo",
    "san miguel", "san pedro", "san ramón", "santiago", "talagante", "tiltil", "vitacura"}


def obtener_uf(respaldo=None):
    """Valor de la UF del día. Prueba 2 fuentes con reintentos; si todas fallan usa
    la última UF guardada en disco; y por último el respaldo (--uf)."""
    import time
    cache = os.path.join(AQUI, "uf_cache.json")
    fuentes = [
        ("https://mindicador.cl/api/uf", lambda j: j["serie"][0]["valor"]),
        ("https://api.boostr.cl/economy/indicator/uf.json", lambda j: j["data"]["value"]),
    ]
    for intento in range(2):
        for url, extraer in fuentes:
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=15) as r:
                    uf = float(extraer(json.load(r)))
                if 10000 < uf < 200000:  # sanidad
                    try:
                        with open(cache, "w") as f:
                            json.dump({"uf": uf, "fecha": date.today().isoformat()}, f)
                    except OSError:
                        pass
                    return uf
            except Exception:
                pass
        time.sleep(2)
    try:  # última UF conocida (la UF varía poco entre días)
        with open(cache) as f:
            return float(json.load(f)["uf"])
    except Exception:
        pass
    if respaldo:
        return float(respaldo)
    raise RuntimeError("No se pudo obtener la UF: indique --uf")


def a_pesos(uf_val, uf):
    """UF -> pesos, redondeado a los $1.000 (el cliente solo ve pesos)."""
    return int(round(float(uf_val) * uf / 1000.0)) * 1000


def repartir_pagos(neto, reglas, reserva=0):
    """Reserva + Cuota 1, 2, 3… en pesos. La reserva sale de la Cuota 1 y la última cuota
    absorbe el redondeo, así que todo suma exactamente el total."""
    cuotas, acum = [], 0
    for i, (cuando, p) in enumerate(reglas):
        v = neto - acum if i == len(reglas) - 1 else int(round(neto * p / 1000.0)) * 1000
        acum += v
        cuotas.append({"clave": f"cuota{i + 1}", "nombre": f"Cuota {i + 1}", "cuando": cuando, "monto": v})
    if reserva and cuotas[0]["monto"] > reserva:  # en un trabajo muy chico no hay reserva aparte
        cuotas[0]["monto"] -= reserva
        cuotas.insert(0, {"clave": "reserva", "nombre": "Reserva", "cuando": "Al aceptar el presupuesto", "monto": reserva})
    return cuotas


TEXTO_RESERVA = ("La reserva aparta su cupo en la agenda y ya está descontada de la Cuota 1: no es un cobro adicional. "
                 "El trabajo comienza al completar la Cuota 1. Si desiste antes de ese momento, se le devuelve completa; "
                 "una vez comenzado el trabajo, no se devuelve.")


def guardar_resultado(salida, res):
    """Deja las cuotas junto al PDF ({folio}.res.json) para que el aviso de respuesta y la cabina usen los mismos montos."""
    ruta = os.path.join(os.path.dirname(os.path.abspath(salida)), f"{os.path.basename(str(res['folio']))}.res.json")
    with open(ruta, "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False)


def pesos_en_texto(texto, uf):
    """Reemplaza «15 UF» por su valor en pesos dentro de un texto para el cliente."""
    return re.sub(r"(\d+(?:[.,]\d+)?) UF",
                  lambda m: clp(a_pesos(float(m.group(1).replace(",", ".")), uf)), texto)


def clp(v):
    return "$" + f"{round(v):,}".replace(",", ".")


def ufmt(v):
    s = f"{v:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return s[:-3] if s.endswith(",00") else s


# ---------------------------------------------------------------- cálculo
def calcular(d, uf):
    R = REGLAS
    alertas = []
    avaluo = float(d.get("avaluo_terreno") or 0)
    sin_avaluo = avaluo <= 0  # el cliente no informó el avalúo: derechos por confirmar
    n = int(d.get("n_lotes", 2))
    destino = d.get("destino", "habitacional").lower()

    # Honorario base
    uf_pct = avaluo * R["pct_avaluo"] / uf
    if destino in ("comercial", "industrial"):
        base = max(R["piso_uf_comercial"], uf_pct)
        alertas.append("Destino comercial/industrial: la fórmula no aplica; revisión personal (piso 80 UF a validar).")
    else:
        base = max(R["piso_uf"], uf_pct)
    extra = max(0, n - 2) * R["uf_lote_extra"]
    constr = R["uf_construcciones"] if d.get("construcciones_con_pe_rf") else 0
    afecta = R["uf_afecta"] if d.get("afecto_utilidad_publica") else 0
    total = round(base + extra + constr + afecta, 2)
    if d.get("uf_total_manual"):  # Patricio fija los honorarios a mano al modificar
        total = round(float(d["uf_total_manual"]), 2)

    # Alertas que detienen el envío automático
    if d.get("comuna", "").strip().lower() not in COMUNAS_RM:
        alertas.append(f"Comuna «{d.get('comuna')}» fuera de la Región Metropolitana: el servicio no cubre ese caso.")
    if d.get("rural"):
        alertas.append("Predio rural (SAG): fuera del alcance del servicio.")
    sup, minimo = float(d.get("superficie_m2", 0)), float(d.get("superficie_predial_minima", 0) or 0)
    if minimo and n and sup / n < minimo:
        if d.get("vivienda_economica_pe_rf") and n == 2:
            alertas.append(f"Lotes bajo el mínimo ({ufmt(sup / n)} m² < {ufmt(minimo)} m²): revisar excepción art. 6.2.4 OGUC (vivienda económica con PE y RF).")
        else:
            alertas.append(f"Cada lote quedaría bajo la superficie predial mínima ({ufmt(sup / n)} m² < {ufmt(minimo)} m²): NO FACTIBLE, responder personalmente.")
    if afecta:
        alertas.append("Predio afecto a utilidad pública: división afecta (DDU 547). Cesión y urbanización se cotizan aparte; revisión personal.")
    if d.get("avaluo_registra_construcciones") and not d.get("construcciones_con_pe_rf"):
        alertas.append("El avalúo detallado registra construcciones, pero se declaran sin PE/RF: revisar antes de cotizar.")

    if sin_avaluo:
        alertas.append("Sin avalúo fiscal del terreno: honorarios con el mínimo y derechos municipales por confirmar. Complete el avalúo en «Modificar».")
    derechos = avaluo * R["pct_derechos"]
    hoy = date.fromisoformat(d["fecha"]) if d.get("fecha") else date.today()
    ret = R["retencion"].get(hoy.year, max(R["retencion"].values()))
    neto_clp = a_pesos(total, uf)
    c_lotes, c_constr, c_afecta = a_pesos(extra, uf), a_pesos(constr, uf), a_pesos(afecta, uf)
    c_base = neto_clp - c_lotes - c_constr - c_afecta
    return {
        "uf": uf, "uf_base": round(base, 2), "uf_pct": round(uf_pct, 2), "uf_lotes": extra, "n_lotes_extra": max(0, n - 2),
        "uf_construcciones": constr, "uf_afecta": afecta, "uf_total": total, "clp_neto": neto_clp,
        "clp_base": c_base, "clp_lotes": c_lotes, "clp_construcciones": c_constr, "clp_afecta": c_afecta,
        "retencion": ret, "clp_bruto": neto_clp / (1 - ret / 100),
        "derechos": derechos, "sin_avaluo": sin_avaluo, "pendiente": bool(d.get("pendiente_notoria")),
        "alertas": alertas, "automatico": not alertas, "fecha": hoy, "validez": hoy + timedelta(days=R["validez_dias"]),
        "pagos": repartir_pagos(neto_clp, R["pago"], R["reserva_clp"]),
    }


def folio_y_huella(d, c):
    base = f"{d.get('nombre')}|{d.get('direccion')}|{d.get('comuna')}|{c['uf_total']}|{c['fecha']}"
    h = hashlib.sha256(base.encode()).hexdigest()
    folio = d.get("folio") or f"SUB-{c['fecha']:%Y%m%d}-{h[:4].upper()}"
    return folio, h[:12]


# ---------------------------------------------------------------- PDF
NAVY, ORANGE, INK, MUTED, LINE, SOFT = (HexColor(x) for x in ("#0F172A", "#F97316", "#1F2937", "#64748B", "#E2E8F0", "#FFF7ED"))


def _fuentes():
    f = os.path.join(AQUI, "fonts")
    for n, a in [("Inter", "Inter-Regular.ttf"), ("Inter-SB", "Inter-SemiBold.ttf"), ("Inter-B", "Inter-Bold.ttf"), ("Inter-XB", "Inter-ExtraBold.ttf")]:
        pdfmetrics.registerFont(TTFont(n, os.path.join(f, a)))


def generar_pdf(d, c, salida):
    _fuentes()
    folio, huella = folio_y_huella(d, c)
    url = f"{REGLAS['url_verificacion']}?folio={folio}&h={huella}"
    qr_png = os.path.join(os.path.dirname(os.path.abspath(salida)), f".qr_{folio}.png")
    qrcode.make(url, box_size=6, border=1).save(qr_png)
    borrador = False  # las alertas se muestran solo en el aviso a Patricio, nunca en el PDF del cliente

    S = lambda name, **k: ParagraphStyle(name, fontName=k.pop("f", "Inter"), fontSize=k.pop("s", 9.4), leading=k.pop("l", 12.8), textColor=k.pop("c", INK), **k)
    H2 = S("h2", f="Inter-B", s=11.2, l=14, c=NAVY, spaceBefore=8, spaceAfter=3)
    P = S("p")
    PS = S("ps", s=8.6, l=12, c=MUTED)
    PB = S("pb", f="Inter-SB")

    def deco(cv, doc):
        W, Hh = LETTER
        cv.saveState()
        cv.setFillColor(NAVY); cv.rect(0, Hh - 30 * mm, W, 30 * mm, fill=1, stroke=0)
        cv.setFillColor(ORANGE); cv.rect(0, Hh - 31.2 * mm, W, 1.2 * mm, fill=1, stroke=0)
        cv.setFillColor(white); cv.roundRect(16 * mm, Hh - 26 * mm, 36 * mm, 22 * mm, 2.5 * mm, fill=1, stroke=0)
        cv.drawImage(ImageReader(os.path.join(AQUI, "logo.png")), 18 * mm, Hh - 24.5 * mm, 32 * mm, 19 * mm, preserveAspectRatio=True, mask="auto")
        cv.setFont("Inter-XB", 15); cv.drawString(58 * mm, Hh - 14 * mm, "Presupuesto · Subdivisión de Terrenos Urbanos")
        cv.setFont("Inter", 9); cv.setFillColor(HexColor("#CBD5E1"))
        cv.drawString(58 * mm, Hh - 20 * mm, f"Folio {folio}  ·  Emitido {c['fecha']:%d-%m-%Y}  ·  Válido hasta {c['validez']:%d-%m-%Y}")
        # pie
        cv.setStrokeColor(LINE); cv.line(16 * mm, 18 * mm, W - 16 * mm, 18 * mm)
        cv.setFillColor(MUTED); cv.setFont("Inter", 7.8)
        cv.drawString(16 * mm, 13 * mm, "ArquitectoChile.com · contacto@arquitectochile.com · +56 9 7931 6827 · La Florida, Santiago")
        cv.drawRightString(W - 16 * mm, 13 * mm, f"Página {doc.page}")
        if borrador:
            cv.setFillColor(HexColor("#DC2626")); cv.setFont("Inter-XB", 10)
            cv.drawRightString(W - 16 * mm, Hh - 26 * mm, "BORRADOR · REVISIÓN PERSONAL")
        cv.restoreState()

    doc = BaseDocTemplate(salida, pagesize=LETTER, leftMargin=16 * mm, rightMargin=16 * mm, topMargin=38 * mm, bottomMargin=24 * mm,
                          title=f"Presupuesto {folio}", author="Patricio Becar Elissegaray · ArquitectoChile.com")
    doc.addPageTemplates([PageTemplate(frames=[Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="f")], onPage=deco)])

    def tabla(filas, widths, head=True, bold_last=False):
        t = Table([[Paragraph(str(x), PB if (head and i == 0) or (bold_last and i == len(filas) - 1) else P) for x in f] for i, f in enumerate(filas)],
                  colWidths=widths, repeatRows=1 if head else 0)
        st = [("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LINEBELOW", (0, 0), (-1, -1), 0.5, LINE),
              ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4)]
        if head:
            st += [("BACKGROUND", (0, 0), (-1, 0), HexColor("#F1F5F9"))]
        if bold_last:
            st += [("BACKGROUND", (0, -1), (-1, -1), SOFT)]
        t.setStyle(TableStyle(st))
        return t

    W = doc.width
    E = []
    trat = d.get("tratamiento", "")
    E.append(tabla([
        ["Mandante", f"{trat} {d['nombre']}".strip()],
        ["Dirección", f"{d['direccion']}, {d['comuna']}"],
        ["Terreno", f"{ufmt(float(d['superficie_m2']))} m² · {d.get('n_lotes', 2)} lotes propuestos · destino {d.get('destino', 'habitacional')}"],
        ["Avalúo fiscal del terreno", "Por confirmar con su certificado de avalúo detallado" if c["sin_avaluo"] else clp(float(d["avaluo_terreno"]))],
    ], [45 * mm, W - 45 * mm], head=False))

    if borrador:
        E.append(Spacer(1, 6))
        E.append(Paragraph("<b>Alertas para revisión personal (no se envía automáticamente):</b><br/>" + "<br/>".join("• " + a for a in c["alertas"]),
                           S("al", c=HexColor("#991B1B"), backColor=HexColor("#FEF2F2"), borderPadding=6)))
        E.append(Spacer(1, 6))

    E.append(Paragraph("1. Descripción y alcance", H2))
    E.append(Paragraph("Subdivisión Predial del terreno señalado, desde el diagnóstico hasta la resolución de aprobación de la Dirección de Obras Municipales:", P))
    items = ["<b>a)</b> Planos: ubicación, situación existente, situación propuesta, perfil oficial de calle, cuadro de superficies y viñeta.",
             "<b>b)</b> Expediente: Solicitud de Subdivisión (formulario único nacional), patente vigente y título profesional del arquitecto.",
             "<b>c)</b> Patrocinio ante la DOM, respuesta a todas las actas de observaciones y gestión de los nuevos roles ante el SII."]
    if c["uf_construcciones"]:
        items.append("<b>d)</b> Graficación de las edificaciones con Permiso de Edificación y Recepción Final y verificación de distanciamientos respecto de los nuevos deslindes (art. 2.6.3 OGUC).")
    for it in items:
        E.append(Paragraph(it, S("li", leftIndent=8)))

    E.append(Paragraph("2. Valor del servicio", H2))
    filas = [["Concepto", "Valor"], [f"Honorario base (2 lotes) · el mayor entre {clp(a_pesos(40, c['uf']))} y el 1% del avalúo del terreno", clp(c["clp_base"])]]
    if c["uf_lotes"]:
        filas.append([f"Lotes adicionales ({c['n_lotes_extra']} × {clp(a_pesos(10, c['uf']))})", clp(c["clp_lotes"])])
    if c["uf_construcciones"]:
        filas.append(["Edificaciones existentes con PE y RF (art. 2.6.3)", clp(c["clp_construcciones"])])
    if c["uf_afecta"]:
        filas.append(["División afecta: cesión y perfiles (DDU 547)", clp(c["clp_afecta"])])
    filas.append(["Roles nuevos en el SII", "Incluido"])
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

    E.append(KeepTogether([Paragraph("3. Costos de terceros estimados (los paga el propietario)", H2), tabla([["Concepto", "Monto estimado"],
                    ["Derechos municipales de subdivisión: 2% del avalúo fiscal del terreno (art. 130 N°1 LGUC)", "Por confirmar*" if c["sin_avaluo"] else clp(c["derechos"])],
                    ["Certificados (CIP, dominio vigente, avalúo detallado)", "Arancel de cada oficina"],
                    ["Archivo de planos en el Conservador de Bienes Raíces", "Arancel del Conservador"]],
                   [W - 42 * mm, 42 * mm])]))
    if c["sin_avaluo"]:
        E.append(Paragraph("* Envíeme su certificado de avalúo fiscal detallado (se obtiene en sii.cl) y le indico el monto exacto de los derechos municipales.", PS))

    E.append(Paragraph("4. Plazos", H2))
    E.append(Paragraph("Planos y expediente listos para ingreso en 14 días hábiles desde la recepción de todos los antecedentes. "
                       "Con la resolución se entrega el legajo para archivar en el Conservador de Bienes Raíces.", P))

    E.append(Paragraph("5. No incluido", H2))
    E.append(Paragraph("Derechos municipales y certificados (arriba), aranceles del Conservador, copias adicionales, levantamiento topográfico, "
                       "permisos de demolición o edificación y recepciones finales, proyectos y obras de urbanización (o su garantía) cuando el predio "
                       "está afecto a utilidad pública, y cualquier ítem no indicado expresamente.", P))

    E.append(Paragraph("6. Condiciones", H2))
    cond = ["Término anticipado por el mandante: comenzado el trabajo y antes del ingreso a la DOM se paga el 50% del total; después del ingreso, el 100%.",
            "Construcciones sin permiso: la subdivisión no las regulariza; el mandante asume su responsabilidad. Su regularización puede cotizarse aparte.",
            f"Validez del presupuesto: {REGLAS['validez_dias']} días (hasta el {c['validez']:%d-%m-%Y}), porque el valor en pesos se fija con la UF del día de emisión y la vigencia del CIP cambia."]
    if c["pendiente"]:
        cond.insert(1, "Topografía: el terreno presenta pendiente notoria. Si la pendiente o la DOM lo exigen, el levantamiento se cotiza aparte "
                       "y el mandante puede elegir libremente al topógrafo.")
    for x in cond:
        E.append(Paragraph("• " + x, S("c", leftIndent=8)))

    E.append(Paragraph("7. Documentos que aporta el propietario", H2))
    E.append(Paragraph("Certificado de Informaciones Previas vigente · plano del terreno con superficie y medidas de deslindes · certificado de dominio vigente · "
                       "certificado de avalúo fiscal detallado · si hay edificaciones recibidas: Permiso de Edificación, Recepción Final y plano de planta.", P))

    E.append(Paragraph("8. Garantía", H2))
    E.append(Paragraph("Respondo, sin costo adicional, todas las observaciones de la Dirección de Obras sobre el expediente que correspondan al arquitecto, "
                       "hasta obtener la resolución.", P))

    # Firma + QR
    firma = os.path.join(AQUI, "rubrica.png")
    firma_cell = [Paragraph("Atentamente,", P)]
    if os.path.exists(firma):
        from reportlab.platypus import Image as RLImage
        firma_cell.append(RLImage(firma, width=48 * mm, height=30 * mm, kind="proportional"))
    else:
        firma_cell.append(Spacer(1, 14 * mm))
    firma_cell += [Paragraph("<b>Patricio Becar Elissegaray</b>", P),
                   Paragraph("Arquitecto Universidad de Chile desde 1999 · Revisor Independiente MINVU", PS)]
    from reportlab.platypus import Image as RLImage
    qr_cell = [RLImage(qr_png, width=24 * mm, height=24 * mm), Paragraph(f"Verifique este presupuesto<br/>Folio {folio}", S("q", s=7.4, l=9.6, c=MUTED, alignment=1))]
    t = Table([[firma_cell, qr_cell]], colWidths=[W - 40 * mm, 40 * mm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "BOTTOM"), ("ALIGN", (1, 0), (1, 0), "CENTER")]))
    E.append(Spacer(1, 10))
    E.append(KeepTogether(t))

    doc.build(E)
    os.remove(qr_png)
    return {"folio": folio, "huella": huella, "url_verificacion": url, "automatico": c["automatico"], "alertas": c["alertas"],
            "uf_total": c["uf_total"], "clp_neto": round(c["clp_neto"]), "derechos": round(c["derechos"]), "sin_avaluo": c["sin_avaluo"], "pagos": c["pagos"]}


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(1)
    datos = json.load(open(sys.argv[1], encoding="utf-8"))
    uf_resp = sys.argv[sys.argv.index("--uf") + 1] if "--uf" in sys.argv else None
    uf = float(uf_resp) if uf_resp else obtener_uf()
    res = generar_pdf(datos, calcular(datos, uf), sys.argv[2])
    guardar_resultado(sys.argv[2], res)
    print(json.dumps(res, ensure_ascii=False, indent=2))
