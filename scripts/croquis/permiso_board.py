# Diez cuadros clave de la VSL de Permiso de Edificación y Recepción Final
from permiso_escenas import *

LOGO = None; FOTO = None


def png(p, w):
    im = Image.open(p).convert("RGBA"); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); im.save("/tmp/_b.png")
    return cairo.ImageSurface.create_from_png("/tmp/_b.png")


def pon(g, s, x, y):
    g.c.set_source_surface(s, x, y); g.c.paint()


def f1(g):
    ground(g, GY - 40, 60, 1860); house(g, 725, GY - 40, 1.35, lit=1, smk=False)
    doc(g, 380, 520, 380, 470, 0, ("PERMISO DE", "EDIFICACIÓN"), rot=-.05, seal=0, z=38)
    doc(g, 1540, 520, 380, 470, 0, ("RECEPCIÓN", "FINAL"), rot=.05, seal=0, z=40)
    g.num(1, 205, 300, 0, 50, OR); g.num(2, 1365, 300, 0, 50, OR)


def f2(g):
    with g.at(0, -60): uno(g)


def f3(g):
    with g.at(0, -60): dos(g)


def f4(g):
    ground(g, GY - 60, 60, 1860)
    cal(g, 560, 500, 1.55, 0, "DÍAS HÁBILES", "5")
    carpeta(g, 1290, 560, 2.1, .05, ""); g.stamp("INADMISIBLE", 1290, 600, 0, 84, RED, -.1)


def f5(g):
    y = GY - 60
    ground(g, y, 60, 1860); tree(g, 150, y, 220); house(g, 600, y, 1.7, lit=1)
    who(g, 1330, y, 330, "w", face=1.4, la=(-20, -98), ra=(20, -98)); who(g, 1480, y, 350, "m", face=1.4); who(g, 1600, y, 200, "k", face=1.4, la=(-20, -95), ra=(20, -95))
    sello(g, "Permiso", 395, 330, 56, MID); sello(g, "Recepción Final", 1330, 330, 56, GREEN, .05)


def f6(g):
    y = GY - 60
    ground(g, y, 60, 1860)
    who(g, 1330, y - 20, 420, "f", face=1.2, ra=(26, -52), la=(-26, -52), tie=True)
    g.rr(960, y - 210, 760, 210, 10, g.wall, 1, g.ink, 6); g.rr(930, y - 236, 820, 34, 8, g.wall, 1, g.ink, 6)
    g.rr(1050, y - 150, 580, 88, 10, WH, 1, None); g.tx("DIRECCIÓN DE OBRAS", 1340, y - 90, 48, NAVY)
    for i in range(3): carpeta(g, 1590, y - 262 - i * 34, .62, (i - 1) * .04, "")
    pon(g, FOTO, 210, 300)
    g.tx("Arquitecto, Universidad de Chile", 170, 690, 40, WH, "l"); g.tx("desde el año 1999", 170, 742, 40, ORL, "l")


def f7(g):
    y = GY - 60
    ground(g, y, 60, 1860); plano(g, 860, 520, 2.5, -.02)
    lens(g, 1085, 560, 150)
    who(g, 330, y, 400, "m", face=1.2, ra=(26, -64), la=(-15, -46))
    for i, t in enumerate(("Planos", "Superficies", "Certificados")):
        g.tick(1430, 400 + i * 110, 0, 34, GREEN); g.tx(t, 1490, 418 + i * 110, 54, NAVY, "l")


def f8(g):
    """el camino del punto A al punto B"""
    pts = [(250, 735), (520, 700), (690, 560), (900, 480), (1090, 600), (1290, 640), (1500, 500), (1640, 420)]
    g.ln(pts, 0, 0, w=74, c=MID, smooth=True); g.ln(pts, 0, 0, w=8, c=ORL, smooth=True, dash=(4, 26))
    for x, y, n, t, dy in ((560, 668, 1, "Preparación", 130), (930, 484, 2, "Permiso", -78), (1300, 640, 3, "Obra", 124)):
        g.num(n, x, y, 0, 50, OR); g.tx(t, x, y + dy, 50, WH)
    for x, y, t, c in ((250, 735, "A", OR), (1640, 420, "B", GREEN)):
        g.c.new_path(); g.num(t, x, y, 0, 66, c)
    g.tx("Su idea", 250, 855, 50, WH); g.tx("Las llaves", 1640, 540, 50, WH)
    house(g, 1520, 850, .8, lit=1, smk=False); key(g, 1700, 330, .7, 0, -.5, ORL)


def f9(g):
    with g.at(0, -60): tres(g)


def f10(g):
    y = GY - 60
    ground(g, y, 60, 1860); lote(g, 150, 1) if 0 else None
    obra(g, 180, y, 1.25); house(g, 1200, y, 1.4, lit=1); who(g, 1770, y, 320, "w", face=1.4, la=(-15, -46), ra=(-22, -70))
    g.btn(960, 420, "Pedir mi diagnóstico", z=64)


B = [
    ("1 · Gancho", "az", f3, "Su obra, *parada por una carpeta*", "Es una carpeta de papeles."),
    ("3 · La historia", "az", f2, "Llega un acta: *no calza un número*", "Y la carpeta vuelve."),
    ("4 · La solución", "az", f5, "De la idea *a las llaves*", "del punto A al punto B."),
    ("5 · Autoridad", "az", f6, "Estuve *del otro lado del mesón*", "revisando carpetas como la suya."),
    ("6 · El camino", "az", f8, "Doce pasos, *tres etapas*", "Se los resumo en tres etapas."),
    ("6 · La trampa", "pap", f4, "Incompleta, *no entra*", "en los primeros cinco días hábiles"),
    ("6 · El permiso", "pap", f7, "La reviso *antes que ellos*", "digan lo mismo."),
    ("9 · Imagínese", "pap", f1, "Dos papeles *y duerme tranquilo*", "los dos papeles en el cajón."),
    ("10 · Advertencia", "no", f9, "Sin Recepción Final, *no se puede habitar*", "lo dice la ley."),
    ("7, 9 y 11 · Llamados", "az", f10, "El primer paso es *el diagnóstico*", "Haga clic en el botón de abajo"),
]


def run(d):
    global LOGO, FOTO
    I = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../client/public/images/")
    LOGO = png(I + "logo-recortado.webp", 132); FOTO = png(I + "patricio-circulo.png", 300)
    os.makedirs(d, exist_ok=True); L = []
    for n, (k, b, f, t, sub) in enumerate(B, 1):
        def dib(g, f=f, t=t, sub=sub):
            f(g); g.title(t, 0, 150, 78 if len(t) < 44 else 70)
            g.rr(1716, 34, 164, 116, 22, WH, 1, hx("#C9D8EA"), 3); pon(g, LOGO, 1732, 92 - LOGO.get_height() / 2)
            g.tx(sub, 960, 985, 62, NAVY if g.paper else WH)
        o = f"{d}/{n:02d}.png"; shot(o, b, dib, (0, 0, W, H), (960, 540)); L.append((k, o))
    from PIL import ImageDraw, ImageFont
    ft = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf", 24); w, h, m, c = 780, 439, 20, 44
    S = Image.new("RGB", (2 * w + 3 * m, 5 * (h + c + m) + m), "white"); D = ImageDraw.Draw(S)
    for i, (k, o) in enumerate(L):
        x, y = m + (i % 2) * (w + m), m + (i // 2) * (h + c + m)
        D.text((x, y + 6), k, (15, 23, 42), ft); S.paste(Image.open(o).resize((w, h), Image.LANCZOS), (x, y + c))
    S.save(f"{d}/storyboard.jpg", quality=88)
