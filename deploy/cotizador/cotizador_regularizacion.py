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
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph
import hashlib
from xml.sax.saxutils import escape
import qrcode

from cotizador import (REGLAS as REGLAS_SUB, _fuentes, a_pesos, clp, obtener_uf,
                       guardar_resultado, repartir_pagos, ufmt)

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


# ---------------------------------------------------------------- PDF
NAVY, ORANGE, INK, MUTED, LINE, SOFT, BP, OK, RED = (HexColor(x) for x in (
    "#0F172A", "#F97316", "#1F2937", "#52606F", "#D8E0EA", "#FFF7ED", "#1E4E86", "#16A34A", "#DC2626"))
PASO = [HexColor(x) for x in ("#4F93D2", "#2C6CB0", "#163B66", "#16A34A")]
ANCHO, ALTO = LETTER
M = 16 * mm


def generar_pdf(d, c, salida):
    """Dos páginas dibujadas a medida: 1) qué obtiene y cuánto vale; 2) cómo se hace, condiciones y firma."""
    _fuentes()
    pdfmetrics.registerFontFamily("Inter", normal="Inter", bold="Inter-B", italic="Inter", boldItalic="Inter-B")
    folio, huella = folio_y_huella(d, c)
    url = f"{REGLAS['url_verificacion']}?folio={folio}&h={huella}"
    normal = c["tramo"] == "normal"
    vence = f"{c['validez']:%d-%m-%Y}"
    cv = Canvas(salida, pagesize=LETTER)
    cv.setTitle(f"Presupuesto {folio}"); cv.setAuthor("Patricio Becar Elissegaray · ArquitectoChile.com")
    W = ANCHO - 2 * M

    def txt(x, y, t, s=10.5, f="Inter", col=INK, al="l"):
        cv.setFont(f, s); cv.setFillColor(col)
        {"l": cv.drawString, "c": cv.drawCentredString, "r": cv.drawRightString}[al](x, y, t)

    def par(x, y, w, t, s=10.5, f="Inter", col=INK, l=None, al=0):
        """Párrafo con el borde superior en y; devuelve el borde inferior."""
        p = Paragraph(t, ParagraphStyle("p", fontName=f, fontSize=s, leading=l or s * 1.42, textColor=col, alignment=al))
        h = p.wrap(w, 2000)[1]; p.drawOn(cv, x, y - h)
        return y - h

    def ajusta(t, w, s, f, minimo):
        while s > minimo and pdfmetrics.stringWidth(t, f, s) > w:
            s -= 0.5
        return s

    def caja(x, y, w, h, fill=None, borde=None, r=9, g=1.2):
        cv.setLineWidth(g)
        if fill: cv.setFillColor(fill)
        if borde: cv.setStrokeColor(borde)
        cv.roundRect(x, y, w, h, r, fill=1 if fill else 0, stroke=1 if borde else 0)

    def marca(x, y, ok, s=5):
        cv.saveState(); cv.setStrokeColor(OK if ok else RED); cv.setLineWidth(2); cv.setLineCap(1); cv.setLineJoin(1)
        if ok:
            p = cv.beginPath(); p.moveTo(x, y + s * .5); p.lineTo(x + s * .55, y); p.lineTo(x + s * 1.6, y + s * 1.35); cv.drawPath(p)
        else:
            cv.line(x, y, x + s * 1.2, y + s * 1.2); cv.line(x, y + s * 1.2, x + s * 1.2, y)
        cv.restoreState()

    def flecha(x, y, w=22):
        cv.setFillColor(RED); p = cv.beginPath()
        for i, q in enumerate(((0, 3), (w * .5, 3), (w * .5, 8.5), (w, 0), (w * .5, -8.5), (w * .5, -3), (0, -3))):
            (p.lineTo if i else p.moveTo)(x + q[0], y + q[1])
        p.close(); cv.drawPath(p, fill=1, stroke=0)

    def plano(y, h):
        cv.saveState(); p = cv.beginPath(); p.rect(0, y, ANCHO, h); cv.clipPath(p, stroke=0)
        cv.setFillColor(BP); cv.rect(0, y, ANCHO, h, fill=1, stroke=0)
        cv.setStrokeColor(HexColor("#2F64A0")); cv.setLineWidth(0.4)
        for i in range(0, int(ANCHO), 20): cv.line(i, y, i, y + h)
        for i in range(0, int(h), 20): cv.line(0, y + h - i, ANCHO, y + h - i)
        cv.restoreState()

    def logo(x, y, w, h):
        caja(x, y, w, h, white, r=7)
        cv.drawImage(ImageReader(os.path.join(AQUI, "logo.png")), x + 6, y + 5, w - 12, h - 10, preserveAspectRatio=True, mask="auto")

    def pie(n):
        cv.setStrokeColor(LINE); cv.setLineWidth(.6); cv.line(M, 34, ANCHO - M, 34)
        txt(M, 21, "ArquitectoChile.com  ·  contacto@arquitectochile.com  ·  +56 9 7931 6827", 8.5, col=MUTED)
        txt(ANCHO - M, 21, f"Folio {folio}  ·  {n} de 2", 8.5, col=MUTED, al="r")

    def icono(n, x, y):
        """Iconos de trazo, centrados en (x, y)."""
        cv.saveState(); cv.translate(x, y); cv.setStrokeColor(white); cv.setLineWidth(1.8); cv.setLineCap(1); cv.setLineJoin(1)
        def ln(*q):
            p = cv.beginPath(); p.moveTo(*q[0])
            for a in q[1:]: p.lineTo(*a)
            cv.drawPath(p)
        if n in (0, 3):
            ln((-13, 1), (-2, 11), (9, 1)); ln((-10, 3), (-10, -10), (-1, -10))
            cv.circle(6, -5, 5.5, fill=0)
            if n == 0: ln((10, -9), (14, -13))
            else: ln((3.2, -5), (5.4, -7.2), (9, -2.8))
        elif n == 1:
            cv.rect(-10, -10, 20, 20, fill=0); ln((-10, 0), (-2, 0)); ln((3, 0), (10, 0)); ln((0, 10), (0, 4)); ln((0, -10), (0, -4))
        else:
            ln((-13, 4), (0, 12), (13, 4), (-13, 4))
            for a in (-9, -3, 3, 9): ln((a, 4), (a, -7))
            ln((-13, -10), (13, -10))
        cv.restoreState()

    # ============================================================ página 1
    hb = 224
    plano(ALTO - hb, hb)
    ih = ANCHO * 560 / 1820
    cv.saveState(); p = cv.beginPath(); p.rect(0, ALTO - hb, ANCHO, hb); cv.clipPath(p, stroke=0)
    cv.drawImage(ImageReader(os.path.join(AQUI, "regularizacion-portada.jpg")), 0, ALTO - hb - 6, ANCHO, ih)
    cv.setFillColor(BP); cv.rect(0, ALTO - 72, ANCHO, 72, fill=1, stroke=0); cv.restoreState()
    logo(M, ALTO - 64, 86, 54)
    txt(M + 100, ALTO - 35, "Presupuesto de Regularización", 21, "Inter-XB", white)
    txt(M + 100, ALTO - 54, f"Folio {folio}   ·   Emitido {c['fecha']:%d-%m-%Y}   ·   Válido hasta {vence}", 9.5, "Inter-SB", HexColor("#DCE7F5"))
    cv.setFillColor(ORANGE); cv.rect(0, ALTO - hb - 4, ANCHO, 4, fill=1, stroke=0)

    y = ALTO - hb - 29
    dire = ", ".join(x for x in (d.get("direccion"), d.get("comuna")) if x)
    txt(M, y, dire, ajusta(dire, W, 18, "Inter-XB", 10), "Inter-XB", NAVY)
    sup = {"m120": "Hasta 120 m² por regularizar", "m180": "Entre 120 y 180 m² por regularizar", "mas": "Más de 180 m² por regularizar",
           "micro": "Microempresa o equipamiento social"}.get(c["m2"], "Superficie por confirmar en el levantamiento")
    linea = f"Preparado para {d['nombre']}  ·  {sup}"
    txt(M, y - 17, linea, ajusta(linea, W, 11, "Inter", 8), col=MUTED)

    y -= 44
    txt(M, y, "Lo que usted obtiene", 14, "Inter-XB", BP)
    y = par(M, y - 9, W, ("<b>Su construcción reconocida por la municipalidad</b>, con permiso de edificación y Recepción Final. "
                          "Por su fecha o su superficie, su caso va por la vía normal y no por la Ley del Mono." if normal else
                          "<b>Su construcción reconocida por la municipalidad</b>: permiso y Recepción Final en un solo trámite, por la Ley del Mono "
                          "(Ley 20.898). Es el papel que pide el banco cuando su comprador necesita un crédito hipotecario."), 11.5)

    # precio
    y -= 16; h = 104
    caja(M, y - h, W, h, NAVY, r=12)
    cv.setFillColor(ORANGE); cv.roundRect(M, y - h, 7, h, 3, fill=1, stroke=0)
    txt(M + 26, y - 27, "Valor total de mis honorarios", 12, "Inter-SB", HexColor("#CBD5E1"))
    txt(M + 26, y - 67, clp(c["clp_neto"]), 41, "Inter-XB", white)
    txt(M + 26, y - 88, "Líquidos, en pesos y sin reajuste", 10.5, col=HexColor("#CBD5E1"))
    x2 = M + W * .60
    cv.setStrokeColor(HexColor("#334155")); cv.setLineWidth(1); cv.line(x2 - 16, y - 18, x2 - 16, y - h + 18)
    yy = par(x2, y - 18, M + W - x2 - 16, f"<b>{escape(c['tramo_titulo'])}</b>", 12, "Inter-SB", white)
    par(x2, yy - 6, M + W - x2 - 16, f"Boleta de honorarios: monto bruto {clp(c['clp_bruto'])}, con la retención de {ufmt(c['retencion'])}%.", 10, col=HexColor("#CBD5E1"))
    y -= h + 28

    # pagos
    txt(M, y, "Usted paga por avance, no todo al comienzo", 14, "Inter-XB", BP)
    y -= 30; n = len(c["pagos"]); w = W / n
    cv.setStrokeColor(LINE); cv.setLineWidth(4); cv.line(M + w / 2, y, M + W - w / 2, y)
    col = PASO[-n:] if n < 4 else PASO
    base = y
    for i, p in enumerate(c["pagos"]):
        cx = M + w * i + w / 2
        cv.setFillColor(col[i]); cv.setStrokeColor(white); cv.setLineWidth(3); cv.circle(cx, y, 13, fill=1, stroke=1)
        txt(cx, y - 4, str(i + 1), 11.5, "Inter-XB", white, "c")
        txt(cx, y - 32, clp(p["monto"]), 15.5, "Inter-XB", NAVY, "c")
        txt(cx, y - 47, p["nombre"], 10.5, "Inter-SB", INK, "c")
        base = min(base, par(cx - w / 2 + 7, y - 51, w - 14, p["cuando"], 10, col=MUTED, al=1))
    y = base - 18

    if c["pagos"][0]["clave"] == "reserva":
        t = Paragraph(f"<b>La reserva de {clp(c['pagos'][0]['monto'])} no es un cobro adicional:</b> aparta su cupo y ya está descontada de la Cuota 1. "
                      "El trabajo comienza al completar la Cuota 1. Si desiste antes, se la devuelvo completa; una vez comenzado el trabajo, no se devuelve.",
                      ParagraphStyle("r", fontName="Inter", fontSize=10.5, leading=15, textColor=INK))
        hh = t.wrap(W - 28, 500)[1]
        caja(M, y - hh - 20, W, hh + 20, SOFT, HexColor("#FDBA74")); t.drawOn(cv, M + 14, y - hh - 10)
        y -= hh + 34
    if not normal and not LEY_VIGENTE:
        y = par(M, y, W, "<b>Sobre la ley nueva.</b> El Congreso la despachó el 1 de diciembre de 2026 y rige desde su publicación en el Diario Oficial. "
                         "Si su caso depende de ella, dejo listos el levantamiento, los planos y el expediente, e ingreso apenas pueda acogerse.", 10, col=MUTED)
    if y < 40:
        raise ValueError(f"La página 1 no cabe ({y:.0f})")
    pie(1); cv.showPage()

    # ============================================================ página 2
    plano(ALTO - 40, 40); cv.setFillColor(ORANGE); cv.rect(0, ALTO - 43, ANCHO, 3, fill=1, stroke=0)
    txt(M, ALTO - 26, "Así trabajamos", 15, "Inter-XB", white)
    txt(ANCHO - M, ALTO - 25, "ArquitectoChile.com", 11, "Inter-SB", white, "r")
    y = ALTO - 76; w = W / 4
    pasos = [("Diagnóstico", "Reviso permisos anteriores, CIP, avalúo y fecha."),
             ("Medidas y planos", "Mido en terreno y dibujo lo construido. 15 días hábiles.*"),
             ("Ingreso a la DOM", "Presento el expediente y respondo observaciones."),
             ("Recepción Final", "Retiro su certificado y se lo entrego.")]
    base = y
    for i, (a, b) in enumerate(pasos):
        cx = M + w * i + w / 2
        cv.setFillColor(PASO[i]); cv.circle(cx, y, 22, fill=1, stroke=0); icono(i, cx, y)
        if i < 3: flecha(cx + w / 2 - 12, y, 24)
        txt(cx, y - 39, a, 11.5, "Inter-XB", NAVY, "c")
        base = min(base, par(cx - w / 2 + 5, y - 43, w - 10, b, 10, col=INK, al=1))
    y = par(M, base - 7, W, "* Desde la visita y la entrega de todos los antecedentes. El plazo de revisión lo pone la Dirección de Obras.", 9, col=MUTED, al=1) - 14

    # incluido / no incluido
    der = ("los fija la municipalidad" if normal or not LEY_VIGENTE else
           {"m120": "sin costo en su tramo", "m180": "la mitad del valor normal"}.get(c["tramo"], "los fija la municipalidad"))
    cols = [(True, "Incluido", ["Visita y levantamiento con medidas", "Planos y especificaciones resumidas", "Informe técnico firmado por arquitecto",
                                "Expediente e ingreso a la DOM", "Respuesta a las observaciones", "Retiro del certificado"]),
            (False, "No incluido", [f"Derechos municipales: {der}", "Certificados (CIP, dominio vigente, avalúo)", "Proyectos de especialidades",
                                    "Obras de reparación o demolición", "Trámites en el Conservador"])]
    cw = (W - 14) / 2; EST = ParagraphStyle("i", fontName="Inter", fontSize=10.5, leading=14, textColor=INK)
    ps = [[Paragraph(t, EST) for t in its] for _, _, its in cols]
    hs = [sum(q.wrap(cw - 44, 200)[1] + 6 for q in L) + 44 for L in ps]; hh = max(hs)
    for k, (ok, tit, _) in enumerate(cols):
        x = M + k * (cw + 14)
        caja(x, y - hh, cw, hh, HexColor("#F0FDF4" if ok else "#FEF2F2"), HexColor("#86EFAC" if ok else "#FCA5A5"))
        txt(x + 16, y - 24, tit, 13, "Inter-XB", NAVY); yy = y - 34
        for q in ps[k]:
            q.drawOn(cv, x + 32, yy - q.height); marca(x + 16, yy - 11, ok); yy -= q.height + 6
    y -= hh + 24

    txt(M, y, "Reglas claras", 13.5, "Inter-XB", BP); y -= 6
    for t in ["<b>Si la DOM observa mi trabajo, lo corrijo sin costo.</b> Y si al revisar sus antecedentes veo que su caso no califica, se lo digo antes de que pague.",
              "<b>El valor corresponde al tramo indicado.</b> Si el levantamiento muestra otra superficie o destino, se lo informo antes de seguir.",
              "<b>Si usted termina antes el encargo:</b> con el trabajo comenzado y antes del ingreso a la DOM se paga el 50% del total; después del ingreso, el 100%.",
              f"<b>Este presupuesto vale por {REGLAS['validez_dias']} días,</b> hasta el {vence}."]:
        cv.setFillColor(ORANGE); cv.circle(M + 4, y - 9.5, 2.6, fill=1, stroke=0)
        y = par(M + 15, y - 2, W - 15, t, 10.5) - 3

    # aceptar
    y -= 9; h = 69
    caja(M, y - h, W, h, BP, r=11)
    txt(M + 18, y - 25, "¿Cómo aceptar?", 15, "Inter-XB", white)
    reserva = c["pagos"][0]["clave"] == "reserva"
    par(M + 18, y - 31, W - 36, "Responda <b>«Acepto»</b> al correo donde recibió este presupuesto. Le envío los datos para "
        + ("la reserva y agendamos la visita." if reserva else "el primer pago y agendamos la visita."), 11, col=white)
    y -= h + 12

    # firma + QR
    h = 134
    if y - h < 40:
        raise ValueError(f"La página 2 no cabe ({y - h:.0f})")
    caja(M, y - h, W, h, None, LINE, r=11)
    firma = os.path.join(AQUI, "rubrica.png")
    if os.path.exists(firma):
        cv.drawImage(ImageReader(firma), M + 14, y - 98, 160, 95, preserveAspectRatio=True, anchor="w", mask="auto")
    txt(M + 18, y - 111, "Patricio Becar Elissegaray", 11.5, "Inter-XB", NAVY)
    txt(M + 18, y - 124, "Arquitecto, Universidad de Chile, desde 1999  ·  Revisor Independiente de Arquitectura", 8.8, col=MUTED)
    qr = qrcode.QRCode(box_size=6, border=1); qr.add_data(url); qr.make(fit=True); mt = qr.get_matrix(); q = 74 / len(mt)
    qx, qy = M + W - 92, y - 92; cv.setFillColor(NAVY)
    for a, fila in enumerate(mt):
        for b, v in enumerate(fila):
            if v: cv.rect(qx + b * q, qy + 74 - (a + 1) * q, q + .05, q + .05, fill=1, stroke=0)
    cv.linkURL(url, (qx, qy, qx + 74, qy + 74))
    par(qx - 138, y - 26, 126, "<b>Compruebe que es auténtico.</b> Escanee el código y verá el folio registrado.", 9.5, col=INK, al=2)
    txt(M + W - 18, y - 106, folio, 8.6, "Inter-SB", INK, "r"); txt(M + W - 18, y - 117, f"Huella {huella}", 7.6, col=MUTED, al="r")
    pie(2); cv.save()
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
