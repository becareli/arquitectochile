#!/usr/bin/env python3
"""
Cotizador de Permiso de Edificación y Recepción Final — ArquitectoChile.com

Uso:
    python cotizador_permiso.py datos.json salida.pdf [--uf 40123.45]

Tarifas aprobadas por Patricio el 31-12-2026 (honorarios líquidos):
  ampliacion · 0,5 UF/m², mínimo $990.000      nueva  · 0,5 UF/m², mínimo $1.490.000
  recepcion  · $500.000, obra ya terminada     manual · locales, oficinas, más de 200 m² o construido sin permiso
La Recepción Final va siempre aparte: se paga cuando la obra está terminada.

Sin m² o en casos manuales el presupuesto queda SIN PRECIO y no se puede aprobar hasta fijarlo en «Modificar».
"""
import hashlib
import json
import os
import re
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
from xml.sax.saxutils import escape
import qrcode
from cotizador import REGLAS as RS, _fuentes, clp, guardar_resultado, obtener_uf, repartir_pagos, ufmt
AQUI = os.path.dirname(os.path.abspath(__file__))
TARIFAS = {"ampliacion": {"uf_m2": 0.50, "minimo": 990_000}, "nueva": {"uf_m2": 0.50, "minimo": 1_490_000}}
RECEPCION = 500_000
M2_MAX = 200          # sobre esta superficie cotiza Patricio a mano
DERECHOS_M2 = 4_000   # 1,5 % de la tabla MINVU, albañilería de calidad media ($480.000 / 120 m²)
DERECHOS_TABLA = "4° trimestre de 2026"   # actualizar junto con DERECHOS_M2
TITULOS = {"ampliacion": "Ampliación de una casa", "nueva": "Casa nueva", "recepcion": "Recepción Final", "manual": "Cotización a mano"}
REGLAS = {"validez_dias": 15, "url_verificacion": RS["url_verificacion"],
          "pago": [("Antes de comenzar el diseño", .40), ("Al ingresar la carpeta a la DOM", .40), ("Con el permiso aprobado", .20)],
          "pago_recepcion": [("Antes de comenzar el trámite", .50), ("Con el certificado en la mano", .50)]}
NAVY, ORANGE, INK, MUTED, LINE, SOFT, BP, OK, RED = (HexColor(x) for x in (
    "#0F172A", "#F97316", "#1F2937", "#52606F", "#D8E0EA", "#FFF7ED", "#1E4E86", "#16A34A", "#DC2626"))
PASO = [HexColor(x) for x in ("#4F93D2", "#2C6CB0", "#163B66", "#16A34A")]
ANCHO, ALTO = LETTER
M = 16 * mm

def tramo_de(d):
    obra, etapa = str(d.get("obra") or ""), str(d.get("etapa") or "")
    if re.search("sin permiso", etapa, re.I):
        return "manual"
    if re.search("termin|en obra", etapa, re.I):
        return "recepcion"
    return "ampliacion" if re.search("ampliaci", obra, re.I) else "nueva" if re.search("casa nueva", obra, re.I) else "manual"


def calcular(d, uf):
    alertas = []
    tramo = d.get("tramo") if d.get("tramo") in TITULOS else tramo_de(d)
    m2 = int(d["m2"]) if d.get("m2") else 0
    manual = int(round(float(d["total_clp_manual"]))) if d.get("total_clp_manual") else 0
    obra, etapa = str(d.get("obra") or ""), str(d.get("etapa") or "")
    if manual:
        neto = manual
    elif tramo == "recepcion":
        neto = RECEPCION
    elif tramo == "manual" or not m2 or m2 > M2_MAX:
        neto = 0
    else:
        neto = max(TARIFAS[tramo]["minimo"], int(round(TARIFAS[tramo]["uf_m2"] * m2 * uf / 10000)) * 10000)

    if re.search("sin permiso", etapa, re.I):
        alertas.append("Construyó sin permiso: vea si le corresponde Regularización antes de cotizarle un permiso.")
    elif tramo == "manual" and not manual:
        alertas.append(f"{obra or 'Otra obra'}: usted cotiza este tipo de obra a mano.")
    if tramo != "recepcion" and not m2 and not manual:
        alertas.append("El cliente no sabe los m²: estímelos con los dormitorios y baños.")
    elif m2 > M2_MAX and tramo in TARIFAS and not manual:
        alertas.append(f"Son {m2} m²: sobre {M2_MAX} m² usted cotiza a mano.")
    if tramo == "recepcion":
        if re.search("en obra", etapa, re.I):
            alertas.append("La obra todavía no termina: se cotizó solo la Recepción Final.")
        if re.search("hubo cambios|no lo s", str(d.get("cambios") or ""), re.I):
            alertas.append("La obra tuvo cambios respecto de los planos, o el cliente no lo sabe: puede necesitar modificar el permiso antes de recibirla.")
        if re.search("casa", obra, re.I) is None or m2 > M2_MAX:
            alertas.append(f"{clp(RECEPCION)} es su precio de partida para una vivienda: confirme si alcanza en este caso.")
    if re.search("no estoy seguro", etapa, re.I):
        alertas.append("El cliente no está seguro de su etapa: confírmela antes de aprobar.")
    if not d.get("comuna"):
        alertas.append("Falta la comuna en la dirección.")

    hoy = date.fromisoformat(d["fecha"]) if d.get("fecha") else date.today()
    ret = RS["retencion"].get(hoy.year, max(RS["retencion"].values()))
    pagos = [] if not neto else (repartir_pagos(neto, REGLAS["pago_recepcion"]) if tramo == "recepcion"
                                 else repartir_pagos(neto, REGLAS["pago"], RS["reserva_clp"]))
    return {"uf": uf, "tramo": tramo, "tramo_titulo": TITULOS[tramo], "m2": m2, "uf_total": round(neto / uf, 2), "clp_neto": neto,
            "retencion": ret, "clp_bruto": neto / (1 - ret / 100), "derechos": m2 * DERECHOS_M2 if tramo != "recepcion" else 0,
            "alertas": alertas, "automatico": not alertas and bool(neto), "fecha": hoy,
            "validez": hoy + timedelta(days=REGLAS["validez_dias"]), "pagos": pagos}


def folio_y_huella(d, c):
    h = hashlib.sha256(f"{d['nombre']}|{d.get('direccion')}|{d.get('comuna')}|{d.get('obra')}|{c['m2']}|{c['clp_neto']}|{c['fecha']}".encode()).hexdigest()
    return d.get("folio") or f"PER-{c['fecha']:%Y%m%d}-{h[:4].upper()}", h[:12]


def generar_pdf(d, c, salida):
    _fuentes()
    pdfmetrics.registerFontFamily("Inter", normal="Inter", bold="Inter-B", italic="Inter", boldItalic="Inter-B")
    folio, huella = folio_y_huella(d, c)
    url = f"{REGLAS['url_verificacion']}?folio={folio}&h={huella}"
    vence = f"{c['validez']:%d-%m-%Y}"
    cv = Canvas(salida, pagesize=LETTER)
    cv.setTitle(f"Diagnóstico y presupuesto {folio}"); cv.setAuthor("Patricio Becar Elissegaray · ArquitectoChile.com")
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

    t, m2 = c["tramo"], c["m2"]
    ampl, rec, menor = t == "ampliacion", t == "recepcion", t == "ampliacion" and m2 <= 100
    obra = {"ampliacion": "Ampliación", "nueva": "Casa nueva", "recepcion": "Recepción Final"}.get(t, str(d.get("obra") or "Obra"))
    reserva = bool(c["pagos"]) and c["pagos"][0]["clave"] == "reserva"
    # ===== página 1
    hb = 214
    plano(ALTO - hb, hb)
    cv.saveState(); p = cv.beginPath(); p.rect(0, ALTO - hb, ANCHO, hb); cv.clipPath(p, stroke=0)
    iw = 486; ih = iw * 513 / 1440
    cv.drawImage(ImageReader(os.path.join(AQUI, "permiso-portada.jpg")), (ANCHO - iw) / 2, ALTO - hb - 6, iw, ih)
    cv.setFillColor(BP); cv.rect(0, ALTO - 70, ANCHO, 68, fill=1, stroke=0); cv.restoreState()
    logo(M, ALTO - 63, 86, 54)
    txt(M + 100, ALTO - 34, "Su diagnóstico y su presupuesto", 21, "Inter-XB", white)
    txt(M + 100, ALTO - 53, f"Folio {folio}   ·   Emitido {c['fecha']:%d-%m-%Y}   ·   Válido hasta {vence}", 9.5, "Inter-SB", HexColor("#DCE7F5"))
    cv.setFillColor(ORANGE); cv.rect(0, ALTO - hb - 4, ANCHO, 4, fill=1, stroke=0)
    y = ALTO - hb - 27
    def cuantos(v, uno, varios):
        v = str(v or "").strip()
        return "" if not re.match(r"\d", v) else f"  ·  {v} {uno if v == '1' else varios}"
    dire = ", ".join(x for x in (d.get("direccion"), d.get("comuna")) if x) or "Dirección por confirmar"
    txt(M, y, dire, ajusta(dire, W, 18, "Inter-XB", 10), "Inter-XB", NAVY)
    linea = (f"Preparado para {d['nombre']}  ·  {obra}{f' de {m2} m²' if m2 else ''}"
             + ("" if rec else cuantos(d.get("dormitorios"), "dormitorio", "dormitorios") + cuantos(d.get("banos"), "baño", "baños")))
    txt(M, y - 16, linea, ajusta(linea, W, 11, "Inter", 8), col=MUTED)

    y -= 40
    txt(M, y, "Su diagnóstico", 14, "Inter-XB", BP)
    y -= 10
    tram = ("<b>Recepción Final</b> de una obra que ya tiene permiso. Es el certificado que permite habitarla legalmente." if rec else
            "<b>Permiso de Obra Menor por ampliación,</b> porque no pasa de 100 m². Al terminar la obra, Recepción Final." if menor else
            "<b>Permiso de Edificación por ampliación,</b> porque pasa de 100 m². Al terminar la obra, Recepción Final." if ampl else
            "<b>Permiso de Edificación de obra nueva.</b> Al terminar la obra, Recepción Final." if t == "nueva" else
            "<b>Permiso de Edificación.</b> Al terminar la obra, Recepción Final.")
    pap = ("<b>El permiso y los planos aprobados,</b> y los certificados de agua, alcantarillado, electricidad y, si tiene, gas." if rec else
           "<b>Certificado de Informaciones Previas (CIP)</b> vigente, y el permiso y la Recepción Final de la casa actual. Le explico cómo pedirlos." if ampl else
           "<b>Certificado de Informaciones Previas (CIP)</b> vigente del terreno. Le explico cómo pedirlo.")
    der = (f"<b>Cerca de {clp(c['derechos'])}.</b> Los paga usted a la municipalidad; no son parte de mis honorarios.*" if t in TARIFAS and c["derechos"] else
           "Los fija y los cobra la municipalidad; no son parte de mis honorarios.")
    filas = [("Su trámite", tram), ("Le falta" if not rec else "Necesitaré", pap), ("Derechos municipales", der)]
    ps = [Paragraph(b, ParagraphStyle("f", fontName="Inter", fontSize=10.5, leading=14.2, textColor=INK)) for _, b in filas]
    hs = [q.wrap(W - 150, 200)[1] + 13 for q in ps]
    caja(M, y - sum(hs), W, sum(hs), None, LINE, r=9, g=1)
    for k, ((a, _), q, h) in enumerate(zip(filas, ps, hs)):
        if k: cv.setStrokeColor(LINE); cv.setLineWidth(1); cv.line(M, y, M + W, y)
        txt(M + 12, y - 17, a, 10.5, "Inter-B", BP); q.drawOn(cv, M + 138, y - h + 6.5); y -= h

    y -= 14; h = 100
    caja(M, y - h, W, h, NAVY, r=12); cv.setFillColor(ORANGE); cv.roundRect(M, y - h, 7, h, 3, fill=1, stroke=0)
    txt(M + 26, y - 25, "Recepción Final: mis honorarios" if rec else "Diseño y permiso: mis honorarios", 12, "Inter-SB", HexColor("#CBD5E1"))
    txt(M + 26, y - 64, clp(c["clp_neto"]) if c["clp_neto"] else "Por definir", 39, "Inter-XB", white)
    txt(M + 26, y - 85, "Líquidos, en pesos y sin reajuste", 10.5, col=HexColor("#CBD5E1"))
    x2 = M + W * .585
    cv.setStrokeColor(HexColor("#334155")); cv.setLineWidth(1); cv.line(x2 - 14, y - 16, x2 - 14, y - h + 16)
    aparte = t in TARIFAS  # el precio de la Recepción Final solo se anticipa en viviendas
    yy = par(x2, y - 14, M + W - x2 - 12, "<b>Un solo trámite</b>" if rec else f"<b>Recepción Final: {clp(RECEPCION)}</b>" if aparte else "<b>Recepción Final: aparte</b>", 12, "Inter-SB", white)
    yy = par(x2, yy - 3, M + W - x2 - 12, "Hasta entregarle su certificado." if rec else "Se paga aparte, recién cuando su obra esté terminada.", 10, col=HexColor("#CBD5E1"))
    if c["clp_neto"]:
        par(x2, yy - 5, M + W - x2 - 12, f"Boleta de honorarios{'' if rec else ' por diseño y permiso'}: bruto {clp(c['clp_bruto'])}, retención {ufmt(c['retencion'])}%.", 9, col=HexColor("#CBD5E1"))
    y -= h + 25

    if c["pagos"]:
        txt(M, y, "Usted paga por avance, no todo al comienzo", 14, "Inter-XB", BP)
        y -= 27; n = len(c["pagos"]); w = W / n
        col = PASO if n > 2 else [PASO[1], PASO[3]]
        cv.setStrokeColor(LINE); cv.setLineWidth(4); cv.line(M + w / 2, y, M + W - w / 2, y)
        base = y
        for i, p in enumerate(c["pagos"]):
            cx = M + w * i + w / 2
            cv.setFillColor(col[i]); cv.setStrokeColor(white); cv.setLineWidth(3); cv.circle(cx, y, 13, fill=1, stroke=1)
            txt(cx, y - 4, str(i + 1), 11.5, "Inter-XB", white, "c")
            txt(cx, y - 31, clp(p["monto"]), 15.5, "Inter-XB", NAVY, "c"); txt(cx, y - 45, p["nombre"], 10.5, "Inter-SB", INK, "c")
            base = min(base, par(cx - w / 2 + 7, y - 49, w - 14, p["cuando"], 10, col=MUTED, al=1))
        y = base - 12
    if reserva:
        t_r = Paragraph(f"<b>La reserva de {clp(c['pagos'][0]['monto'])} no es un cobro adicional:</b> ya está descontada de la Cuota 1. "
                      "Si desiste antes de comenzar, se la devuelvo completa.", ParagraphStyle("r", fontName="Inter", fontSize=10.5, leading=14.5, textColor=INK))
        hh = t_r.wrap(W - 28, 500)[1]; caja(M, y - hh - 16, W, hh + 16, SOFT, HexColor("#FDBA74")); t_r.drawOn(cv, M + 14, y - hh - 8)
        y -= hh + 23
    if t in TARIFAS and c["derechos"]:
        y = par(M, y, W, f"* Referencia: 1,5% del presupuesto calculado con la tabla del MINVU, albañilería de calidad media, {DERECHOS_TABLA} (art. 130 de la LGUC). El monto exacto lo fija la municipalidad.", 8.6, col=MUTED)
    if y < 38: raise ValueError(f"La página 1 no cabe ({y:.0f})")
    pie(1); cv.showPage()

    # ===== página 2
    plano(ALTO - 40, 40); cv.setFillColor(ORANGE); cv.rect(0, ALTO - 43, ANCHO, 3, fill=1, stroke=0)
    txt(M, ALTO - 26, "Así trabajamos" if rec else "De su idea a la Recepción Final", 15, "Inter-XB", white); txt(ANCHO - M, ALTO - 25, "ArquitectoChile.com", 11, "Inter-SB", white, "r")
    y = ALTO - 76; w = W / 4; base = y
    pasos = ([("Revisión", "Comparo la obra con los planos aprobados."), ("Carpeta", "Reúno certificados e informes, y armo la solicitud."),
              ("Ingreso a la DOM", "Presento la carpeta y respondo observaciones."), ("Recepción Final", "Retiro su certificado y se lo entrego.")] if rec else
             [("Conversamos", "Voy a su casa, mido y vemos juntos qué necesita." if ampl else "Vemos su terreno y qué necesita."),
              ("Diseño", "Dibujo su proyecto y lo ajustamos con usted."), ("Permiso", "Ingreso la carpeta a la DOM y respondo observaciones."),
              ("Recepción Final", "Usted construye. Al terminar, pido el certificado.")])
    for i, (a, b) in enumerate(pasos):
        cx = M + w * i + w / 2
        cv.setFillColor(PASO[i]); cv.circle(cx, y, 22, fill=1, stroke=0); icono(i, cx, y)
        if i < 3: flecha(cx + w / 2 - 12, y, 24)
        txt(cx, y - 39, a, 11.5, "Inter-XB", NAVY, "c"); base = min(base, par(cx - w / 2 + 5, y - 43, w - 10, b, 10, col=INK, al=1))
    y = par(M, base - 7, W, "El plazo de revisión lo pone cada Dirección de Obras, y las municipalidades generalmente están atochadas.", 9, col=MUTED, al=1) - 14
    cols = ([(True, "Incluido", ["Visita para comparar obra y planos", "Informe del arquitecto", "Expediente e ingreso a la DOM", "Respuesta a las observaciones", "Retiro del certificado"]),
             (False, "No incluido", ["Derechos municipales y certificados", "Obras o reparaciones pendientes", "Modificar el permiso, si la obra cambió", "Especialidades y sus firmas"])] if rec else
            [(True, "Incluido en diseño y permiso", ["Visita y medidas en el lugar", "Diseño de arquitectura a partir de su idea", "Planos y especificaciones para el permiso",
                                                     "Expediente e ingreso a la DOM", "Respuesta a las observaciones", "Retiro del permiso aprobado"]),
             (False, "No incluido", ["Derechos municipales y certificados", "Cálculo estructural y especialidades", "Planos de detalle para construir", "La construcción de la obra",
                                     f"Recepción Final: {clp(RECEPCION)}, aparte" if t in TARIFAS else "Recepción Final: se cotiza aparte"])])
    cw = (W - 14) / 2; EST = ParagraphStyle("i", fontName="Inter", fontSize=10.5, leading=14, textColor=INK)
    ps = [[Paragraph(t, EST) for t in its] for _, _, its in cols]
    hs = [sum(q.wrap(cw - 44, 200)[1] + 6 for q in L) + 44 for L in ps]; hh = max(hs)
    for k, (ok, tit, _) in enumerate(cols):
        x = M + k * (cw + 14)
        caja(x, y - hh, cw, hh, HexColor("#F0FDF4" if ok else "#FEF2F2"), HexColor("#86EFAC" if ok else "#FCA5A5"))
        txt(x + 16, y - 24, tit, 13, "Inter-XB", NAVY); yy = y - 34
        for q in ps[k]: q.drawOn(cv, x + 32, yy - q.height); marca(x + 16, yy - 11, ok); yy -= q.height + 6
    y -= hh + 24
    txt(M, y, "Reglas claras", 13.5, "Inter-XB", BP); y -= 6
    reglas = ["<b>Si la DOM observa mi trabajo, lo corrijo sin costo.</b> Y si veo que le conviene otro camino, se lo digo antes de que pague."]
    if rec:
        reglas.append("<b>El valor supone que la obra quedó igual a los planos aprobados.</b> Si hubo cambios, primero le informo qué hay que modificar y cuánto cuesta.")
    else:
        reglas += [f"<b>El valor corresponde a {f'{m2} m²' if m2 else 'la superficie conversada'}.</b> Si el proyecto crece, le informo la diferencia antes de seguir.",
                   "<b>El cálculo estructural lo contrata usted aparte.</b> Antes de ingresar la carpeta le digo si su proyecto lo necesita."]
    reglas.append(f"<b>Este presupuesto vale por {REGLAS['validez_dias']} días,</b> hasta el {vence}.")
    for q in reglas:
        cv.setFillColor(ORANGE); cv.circle(M + 4, y - 9.5, 2.6, fill=1, stroke=0); y = par(M + 15, y - 2, W - 15, q, 10.5) - 3
    y -= 9; h = 69
    caja(M, y - h, W, h, BP, r=11); txt(M + 18, y - 25, "¿Cómo aceptar?", 15, "Inter-XB", white)
    par(M + 18, y - 31, W - 36, "Responda <b>«Acepto»</b> al correo donde recibió este presupuesto. Le envío los datos para "
        + ("la reserva" if reserva else "el primer pago") + (" y agendamos la visita." if rec else " y coordinamos el primer encuentro."), 11, col=white)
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
    txt(M + 18, y - 124, "Arquitecto, Universidad de Chile, desde el año 1999", 8.8, col=MUTED)
    qr = qrcode.QRCode(box_size=6, border=1); qr.add_data(url); qr.make(fit=True); mt = qr.get_matrix(); q = 74 / len(mt)
    qx, qy = M + W - 92, y - 92; cv.setFillColor(NAVY)
    for a, fila in enumerate(mt):
        for b, v in enumerate(fila):
            if v: cv.rect(qx + b * q, qy + 74 - (a + 1) * q, q + .05, q + .05, fill=1, stroke=0)
    cv.linkURL(url, (qx, qy, qx + 74, qy + 74))
    par(qx - 138, y - 26, 126, "<b>Compruebe que es auténtico.</b> Escanee el código y verá el folio registrado.", 9.5, col=INK, al=2)
    txt(M + W - 18, y - 106, folio, 8.6, "Inter-SB", INK, "r"); txt(M + W - 18, y - 117, f"Huella {huella}", 7.6, col=MUTED, al="r")
    pie(2); cv.save()
    return {"folio": folio, "huella": huella, "url_verificacion": url, "automatico": c["automatico"], "alertas": c["alertas"],
            "uf_total": c["uf_total"], "clp_neto": c["clp_neto"], "derechos": c["derechos"], "tramo": t, "tramo_titulo": c["tramo_titulo"],
            "m2": m2, "pagos": c["pagos"]}


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(1)
    datos = json.load(open(sys.argv[1], encoding="utf-8"))
    uf = float(sys.argv[sys.argv.index("--uf") + 1]) if "--uf" in sys.argv else obtener_uf()
    res = generar_pdf(datos, calcular(datos, uf), sys.argv[2])
    guardar_resultado(sys.argv[2], res)
    print(json.dumps(res, ensure_ascii=False, indent=2))
