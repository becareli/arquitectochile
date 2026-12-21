"""PRESUPUESTO FORMAL EN PDF del revisor independiente de arquitectura.

Una sola página A4 con la marca de ArquitectoChile.com: logo circular, datos del proyecto,
honorarios en pesos, forma de pago, alcance, beneficios, vigencia, firma y código QR de
verificación (folio + código, que se comprueban en arquitectochile.com/verificar).

Si existe servicio/recursos/rubrica.png (la rúbrica de Patricio sobre fondo transparente),
se usa en vez de la firma caligráfica.
"""
import io
import math
import os
from datetime import date, datetime, timedelta

from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

RECURSOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "recursos")
URL_SITIO = "https://www.arquitectochile.com/"
URL_VERIFICAR = "https://arquitectochile.com/verificar"

NAVY, NARANJO, AZUL, VERDE = HexColor("#0F172A"), HexColor("#F97316"), HexColor("#1E4E86"), HexColor("#15803D")
TEXTO, GRIS, LINEA, FONDO = HexColor("#1F2937"), HexColor("#64748B"), HexColor("#E2E8F0"), HexColor("#F8FAFC")
TINTA = HexColor("#1B2F7A")  # azul de lápiz pasta

_fuentes = False


def _registrar_fuentes():
    global _fuentes
    if _fuentes:
        return
    for nombre, archivo in [("Inter", "Inter-Regular.ttf"), ("Inter-SB", "Inter-SemiBold.ttf"),
                            ("Inter-B", "Inter-Bold.ttf"), ("Firma", "MrsSaintDelafield-Regular.ttf")]:
        pdfmetrics.registerFont(TTFont(nombre, os.path.join(RECURSOS, archivo)))
    _fuentes = True


def clp(n) -> str:
    return "$" + f"{int(round(float(n))):,}".replace(",", ".")


def _fecha(v) -> date:
    if isinstance(v, date):
        return v
    for formato in ("%Y-%m-%d", "%d-%m-%Y"):
        try:
            return datetime.strptime(str(v)[:10], formato).date()
        except ValueError:
            pass
    return date.today()


RETENCION = {2025: 14.5, 2026: 15.25, 2027: 16.0, 2028: 17.0}  # Ley 21.133; confirmar cada enero


RESERVA = 200_000  # cabe en la primera transferencia a un destinatario nuevo; se descuenta de la Cuota 1


def pago_inicial(total: float) -> int:
    """Misma regla que el correo: $500.000 o la mitad (redondeada a miles) si el total es mayor."""
    total = int(round(total))
    return max(500_000, math.ceil(total / 2000) * 1000) if total > 500_000 else total


def generar(d: dict) -> bytes:
    """d: folio, codigo, fecha, validez_dias, nombre, proyecto, direccion, comuna, destino,
    superficie_m2, tramite, total, inicial (opcional), desglose (lista), nota, ajustado."""
    _registrar_fuentes()
    W, H = A4
    M = 46  # margen
    emitido = _fecha(d.get("fecha") or date.today())
    vence = emitido + timedelta(days=int(d.get("validez_dias") or 7))
    total = float(d["total"])
    inicial = int(d.get("inicial") or pago_inicial(total))
    saldo = int(round(total)) - inicial
    folio, codigo = str(d["folio"]), str(d["codigo"])
    url_qr = f"{URL_VERIFICAR}?folio={folio}&h={codigo}"

    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4, pageCompression=1)
    c.setTitle(f"Presupuesto {folio} · Revisión independiente de arquitectura")
    c.setAuthor("Patricio Becar Elissegaray · ArquitectoChile.com")
    c.setSubject(str(d.get("proyecto") or ""))

    def texto(x, y, s, fuente="Inter", tam=9.5, color=TEXTO, derecha=False, centro=False):
        c.setFont(fuente, tam)
        c.setFillColor(color)
        (c.drawRightString if derecha else c.drawCentredString if centro else c.drawString)(x, y, s)

    def parrafo(x, y, s, ancho, fuente="Inter", tam=9.2, inter=12.6, color=TEXTO):
        for linea in simpleSplit(s, fuente, tam, ancho):
            texto(x, y, linea, fuente, tam, color)
            y -= inter
        return y

    def check(x, y, color=VERDE):
        c.setStrokeColor(color)
        c.setLineWidth(1.8)
        c.setLineCap(1)
        c.setLineJoin(1)
        p = c.beginPath()
        p.moveTo(x, y + 3.6)
        p.lineTo(x + 3, y + 0.6)
        p.lineTo(x + 8.2, y + 7.4)
        c.drawPath(p, stroke=1, fill=0)

    # ── Cabecera azul marino con el logo circular ───────────────────────────────
    # Con mucho desglose o nota se compacta la cabecera y la firma, para que todo quepa en una hoja
    compacto = (0 if d.get("ajustado") else len(d.get("desglose") or [])) + (2 if str(d.get("nota") or "").strip() else 0) >= 1
    sube = 24 if compacto else 0
    alto_cab = 108 - sube
    c.setFillColor(NAVY)
    c.rect(0, H - alto_cab, W, alto_cab, stroke=0, fill=1)
    c.setFillColor(NARANJO)
    c.rect(0, H - alto_cab - 4, W, 4, stroke=0, fill=1)
    d_logo = 84 - sube * 0.75
    xl, yl = M, H - alto_cab + (alto_cab - d_logo) / 2
    c.drawImage(ImageReader(os.path.join(RECURSOS, "logo-circular.png")), xl, yl, d_logo, d_logo, mask="auto")
    c.linkURL(URL_SITIO, (xl, yl, xl + d_logo, yl + d_logo), relative=0)
    xr = W - M
    texto(xr, H - 38 + sube * 0.4, "PRESUPUESTO DE HONORARIOS", "Inter-B", 19, white, derecha=True)
    texto(xr, H - 57 + sube * 0.6, "Revisión independiente de arquitectura", "Inter-SB", 11.5, NARANJO, derecha=True)
    texto(xr, H - 76 + sube * 0.75, f"Folio {folio}   ·   Emitido {emitido:%d-%m-%Y}", "Inter", 9, HexColor("#CBD5E1"), derecha=True)
    texto(xr, H - 90 + sube * 0.9, f"Válido hasta el {vence:%d-%m-%Y}", "Inter-SB", 9, white, derecha=True)

    # ── Destinatario y datos del proyecto ───────────────────────────────────────
    y = H - alto_cab - (22 if compacto else 28)
    nombre = " ".join(p.capitalize() for p in str(d.get("nombre") or "").split())
    texto(M, y, "Señor(a)", "Inter", 9, GRIS)
    texto(M, y - 15, nombre or "—", "Inter-B", 12.5, NAVY)
    y -= 36
    ubic = ", ".join(x for x in [d.get("direccion"), d.get("comuna")] if x)
    sup = d.get("superficie_m2")
    ancho = W - 2 * M
    celdas = [[("Proyecto", d.get("proyecto") or "—", ancho)],
              [("Ubicación", ubic or "—", ancho)],
              [("Destino", d.get("destino") or "—", ancho * 0.3),
               ("Superficie", f"{float(sup):,.0f} m2".replace(",", ".") if sup else "Por confirmar", ancho * 0.3),
               ("Trámite", d.get("tramite") or "Permiso de edificación", ancho * 0.4)]]
    c.setFillColor(FONDO)
    c.roundRect(M, y - 3 * 30 + 6, ancho, 3 * 30 + 4, 8, stroke=0, fill=1)
    for fila in celdas:
        x = M + 12
        for k, v, w in fila:
            texto(x, y, k.upper(), "Inter-SB", 6.8, GRIS)
            texto(x, y - 12, simpleSplit(str(v), "Inter-SB", 9.6, w - 20)[0], "Inter-SB", 9.6, TEXTO)
            x += w
        y -= 30
    y -= 10
    y = parrafo(M, y, "Según los antecedentes recibidos, le presento mi propuesta para revisar el expediente y emitir el "
                "informe favorable de revisor independiente de arquitectura (LGUC y OGUC).", ancho)

    # ── Caja de honorarios ─────────────────────────────────────────────────────
    y -= 10
    alto = 100
    desglose = [] if d.get("ajustado") else list(d.get("desglose") or [])
    if desglose:
        alto += 14 * len(desglose) + 8
    yb = y - alto
    c.setFillColor(HexColor("#FFF7ED"))
    c.roundRect(M, yb, ancho, alto, 10, stroke=0, fill=1)
    c.setFillColor(NARANJO)
    c.roundRect(M, yb, 6, alto, 3, stroke=0, fill=1)
    texto(M + 22, y - 24, "HONORARIOS", "Inter-SB", 8.5, GRIS)
    texto(M + 22, y - 56, clp(total), "Inter-B", 30, NAVY)
    tasa = RETENCION.get(emitido.year, max(RETENCION.values()))
    bruto = round(total / (1 - tasa / 100))
    texto(M + 22, y - 72, "Valor neto en pesos chilenos. No incluye impuestos.", "Inter-SB", 8.8, TEXTO)
    texto(M + 22, y - 85, f"Se emite boleta de honorarios: la retención ({str(tasa).replace('.', ',')} % en {emitido.year}) se agrega al valor.",
          "Inter", 8, GRIS)
    texto(M + ancho - 18, y - 85, f"Boleta bruta aprox.: {clp(bruto)}", "Inter", 8, GRIS, derecha=True)
    xp = M + ancho - 200
    texto(xp, y - 24, "FORMA DE PAGO", "Inter-SB", 8.5, GRIS)
    pagos = [("Reserva", "al aceptar", RESERVA), ("Cuota 1", "antes de comenzar", inicial - RESERVA)] if inicial > RESERVA else [("Cuota 1", "al aceptar", inicial)]
    if saldo > 0:
        pagos.append(("Cuota 2", "contra informe", saldo))
    for i, (nombre_pago, cuando, monto) in enumerate(pagos):
        yp = y - 40 - i * 15
        texto(xp, yp, nombre_pago, "Inter-SB", 9, TEXTO)
        texto(xp + 42, yp, cuando, "Inter", 8.2, GRIS)
        texto(M + ancho - 18, yp, clp(monto), "Inter-B", 9.8, NAVY, derecha=True)
    if desglose:
        yd = y - 104
        c.setStrokeColor(HexColor("#FED7AA"))
        c.setLineWidth(0.6)
        c.line(M + 22, yd + 10, M + ancho - 18, yd + 10)
        for x in desglose:
            texto(M + 22, yd - 2, str(x.get("concepto", "")), "Inter", 8.5, GRIS)
            texto(M + ancho - 18, yd - 2, clp(x.get("monto", 0)), "Inter", 8.5, GRIS, derecha=True)
            yd -= 14
    y = yb - 10
    nota = str(d.get("nota") or "").strip()
    if nota:
        y = parrafo(M, y - 6, nota, ancho, "Inter-SB", 9.2, 12.6, AZUL) - 2

    # ── Alcance: incluye / no incluye / plazos ──────────────────────────────────
    y -= 12
    col = (ancho - 24) / 2
    texto(M, y, "Su revisión incluye", "Inter-B", 11, NAVY)
    texto(M + col + 24, y, "Lo que gana su proyecto", "Inter-B", 11, NAVY)
    incluye = ["Checklist completo del expediente.",
               "Observaciones en una sola entrega, sin goteo.",
               "Informe favorable en el formato oficial del MINVU.",
               "Una reunión de trabajo, si es necesaria."]
    gana = ["La DOM debe pronunciarse en 15 días hábiles en vez de 25 (art. 118 LGUC).",
            "Rebaja de 30 % en los derechos municipales del permiso (art. 116 bis LGUC).",
            "Un expediente revisado antes de ingresar: menos observaciones y reingresos."]
    y1 = y2 = y - 20
    for s in incluye:
        check(M, y1 - 1)
        y1 = parrafo(M + 15, y1, s, col - 15) - 3
    for s in gana:
        check(M + col + 24, y2 - 1, NARANJO)
        y2 = parrafo(M + col + 39, y2, s, col - 15) - 3
    y = min(y1, y2) - 6
    y = parrafo(M, y, "Plazos: 7 días hábiles para la primera revisión y 3 días hábiles para emitir el informe una vez "
                "subsanadas las observaciones. No incluye courier ni gestión municipal.", ancho, tam=8.6, inter=11.6, color=GRIS)

    if inicial > RESERVA:
        y = parrafo(M, y - 3, "Reserva: aparta su cupo en la agenda y ya está descontada de la Cuota 1. La revisión comienza al completar la Cuota 1. "
                    "Si desiste antes, se le devuelve completa; una vez comenzada, no se devuelve.", ancho, tam=8.6, inter=11.6, color=GRIS)

    # ── Vigencia ───────────────────────────────────────────────────────────────
    y -= 0 if compacto else 6
    alto_v = 58
    c.setFillColor(NAVY)
    c.roundRect(M, y - alto_v, ancho, alto_v, 8, stroke=0, fill=1)
    texto(M + 16, y - 19, f"Vigente hasta el {vence:%d-%m-%Y}.", "Inter-B", 10.5, NARANJO)
    texto(M + 16, y - 35, "Pasada esa fecha, me reservo el derecho de actualizar el valor, y el inicio queda sujeto a mi agenda.",
          "Inter", 8.6, white)
    texto(M + 16, y - 49, "Para aceptar, responda el correo con el que recibió este presupuesto y le envío los datos "
          + ("de la reserva." if inicial > RESERVA else "de pago."),
          "Inter-SB", 8.6, white)

    # ── Firma (tipo tinta) y QR de verificación ────────────────────────────────
    pie = 34
    yf = pie + 14
    if not compacto:
        texto(M, yf + 112, "Atentamente,", "Inter", 9.2, TEXTO)
    rubrica = os.path.join(RECURSOS, "rubrica.png")
    if os.path.exists(rubrica):
        c.drawImage(ImageReader(rubrica), M - 12, yf + 22, 140, 62 if compacto else 88, mask="auto", preserveAspectRatio=True, anchor="sw")
    else:
        c.saveState()
        c.translate(M + 4, yf + 44)
        c.rotate(5)
        c.setFillColor(TINTA)
        c.setFont("Firma", 40)
        c.drawString(0, 0, "Patricio Becar")
        c.setStrokeColor(TINTA)
        c.setLineWidth(1.1)
        c.setLineCap(1)
        p = c.beginPath()  # rasgo bajo la firma
        p.moveTo(6, -8)
        p.curveTo(60, -16, 130, -4, 168, -12)
        c.drawPath(p, stroke=1, fill=0)
        c.restoreState()
    c.setStrokeColor(GRIS)
    c.setLineWidth(0.6)
    c.line(M, yf + 34, M + 210, yf + 34)
    texto(M, yf + 20, "Patricio Becar Elissegaray", "Inter-B", 10, NAVY)
    texto(M, yf + 7, "Arquitecto U. de Chile · desde 1999", "Inter", 8.4, GRIS)
    texto(M, yf - 5, "Revisor independiente de arquitectura · Registro MINVU N° 237-13", "Inter", 8.4, GRIS)

    lado = 78
    xq = W - M - lado
    yq = yf + 4
    qr = QrCodeWidget(url_qr, barLevel="M")
    b = qr.getBounds()
    dib = Drawing(lado, lado, transform=[lado / (b[2] - b[0]), 0, 0, lado / (b[3] - b[1]), 0, 0])
    dib.add(qr)
    renderPDF.draw(dib, c, xq, yq)
    c.linkURL(url_qr, (xq, yq, xq + lado, yq + lado), relative=0)
    texto(xq - 10, yq + lado - 8, "Verifique su autenticidad", "Inter-SB", 8.6, NAVY, derecha=True)
    texto(xq - 10, yq + lado - 22, "Escanee el código o ingrese a", "Inter", 8, GRIS, derecha=True)
    texto(xq - 10, yq + lado - 34, "arquitectochile.com/verificar", "Inter-SB", 8, AZUL, derecha=True)
    texto(xq - 10, yq + lado - 50, f"Folio {folio}", "Inter", 8, GRIS, derecha=True)
    texto(xq - 10, yq + lado - 62, f"Código {codigo}", "Inter", 8, GRIS, derecha=True)

    # ── Pie ────────────────────────────────────────────────────────────────────
    c.setFillColor(NAVY)
    c.rect(0, 0, W, pie, stroke=0, fill=1)
    pie_txt = "ArquitectoChile.com  ·  contacto@arquitectochile.com  ·  +56 9 7931 6827  ·  Vicuña Mackenna Poniente N° 7735, La Florida"
    texto(W / 2, 13, pie_txt, "Inter", 8, HexColor("#CBD5E1"), centro=True)
    c.linkURL(URL_SITIO, (0, 0, W, pie), relative=0)

    c.showPage()
    c.save()
    return buf.getvalue()
