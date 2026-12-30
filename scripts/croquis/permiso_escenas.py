# Croquis de /permiso-edificacion-recepcion-final y storyboard de su VSL.
# Mismo motor que la VSL de regularización. Uso (desde scripts/vsl-regularizacion):
#   PYTHONPATH=. python3 ../croquis/permiso_escenas.py web        -> /tmp/permiso-*.webp
#   PYTHONPATH=. python3 ../croquis/permiso_escenas.py board DIR  -> cuadros del storyboard
import sys, os, math
import rv
from rv import *
from eng import *
from PIL import Image

T = 30.0
GY = 860
GREEN = hx("#16A34A")
BGS = {k: rv.bgs(k) for k in ("az", "pap", "no")}


def shot(out, bg, f, box=(360, 240, 1560, 960), size=(900, 540)):
    s, c = surf()
    c.set_source_surface(BGS[bg], 0, 0)
    c.paint()
    f(G(c, T, bg == "pap", T))
    s.flush()
    im = Image.frombuffer("RGB", (W, H), bytes(s.get_data()), "raw", "BGRX", 0, 1).crop(box).resize(size, Image.LANCZOS)
    im.save(out, quality=88)
    print(out, im.size)


# ---------- objetos nuevos
def casco(g, x, y, h, flip=False):
    """casco de obra sobre un personaje de alto h con los pies en y"""
    k = h / 100
    with g.at(x, y, k):
        if flip:
            g.c.scale(-1, 1)
        shape(g, [(-10.5, -93), (-9, -101), (0, -106), (9, -101), (10.5, -93), (0, -94.5)], OR, 4)
        g.ln([(-12, -93), (15, -93)], 0, 0, w=5, c=OR)


def carpeta(g, x, y, z=1, rot=0, txt="EXPEDIENTE"):
    with g.at(x, y, z, rot):
        g.sh(-110, -80, 220, 165, 10)
        g.ln([(-110, -80), (-40, -80), (-24, -100), (60, -100), (72, -80), (110, -80), (110, 84), (-110, 84)], 0, 0, close=True, fill=ORL, w=5, c=AZ)
        g.rr(-92, -92, 180, 40, 4, WH, 1, AZ, 3)
        g.rr(-110, -66, 220, 150, 10, OR, 1, AZ, 5)
        if txt:
            g.tx(txt, 0, 24, 30, WH)


def lote(g, x, w=560, at=0):
    """terreno con estacas y lienza"""
    for a in (0, w):
        g.ln([(x + a, GY), (x + a, GY - 78)], 0, 0, w=9, c=OR)
    g.ln([(x, GY - 58), (x + w / 2, GY - 48), (x + w, GY - 58)], 0, 0, w=4, c=ORL, smooth=True)
    for i in range(6):
        a = x + 50 + i * (w - 100) / 5
        g.ln([(a - 8, GY - 16), (a, GY - 2), (a + 8, GY - 18)], 0, 0, w=3)


def fantasma(g, x, y, z):
    """casa imaginada, en línea de puntos"""
    d = (14, 13)
    with g.at(x, y, z, 0, .8):
        g.ln([(20, 0), (20, -150), (320, -150), (320, 0)], 0, 0, dash=d, c=ORL, w=5)
        g.ln([(-6, -146), (170, -252), (346, -146)], 0, 0, close=True, dash=d, c=ORL, w=5)
        for a in (52, 226):
            g.re(a, -108, 70, 60, 0, 0, dash=d, c=ORL, w=4)
        g.ln([(150, 0), (150, -92), (198, -92), (198, 0)], 0, 0, dash=d, c=ORL, w=4)


def obra(g, x, y, z=1):
    """casa a medio construir: muros, cerchas y andamio"""
    with g.at(x, y, z):
        g.ln([(20, 0), (20, -150), (320, -150), (320, 0)], 0, 0, fill=g.wall, close=True)
        for i in range(1, 5):
            g.ln([(20, -i * 30), (320, -i * 30)], 0, 0, w=2.5)
            for j in range(6):
                a = 20 + (j + (.5 if i % 2 else 0)) * 55
                if 24 < a < 316:
                    g.ln([(a, -i * 30), (a, -(i - 1) * 30)], 0, 0, w=2.5)
        g.re(60, -110, 66, 62, 0, 0, fill=DEEP if not g.paper else CEL, w=5)
        g.re(228, -110, 66, 62, 0, 0, fill=DEEP if not g.paper else CEL, w=5)
        g.re(152, -94, 46, 94, 0, 0, fill=DEEP if not g.paper else CEL, w=5)
        g.ln([(-6, -146), (170, -252), (346, -146)], 0, 0, w=6, c=OR)
        g.ln([(-6, -148), (346, -148)], 0, 0, w=6, c=OR)
        for a in (60, 115, 170, 225, 280):
            top = -252 + abs(a - 170) * 106 / 176
            g.ln([(a, -148), (a, top)], 0, 0, w=4, c=OR)
        for a in (346, 420):
            g.ln([(a, 0), (a, -205)], 0, 0, w=5)
        for b in (-70, -140, -200):
            g.ln([(336, b), (430, b)], 0, 0, w=7, c=ORL)
        g.ln([(346, 0), (420, -70), (346, -140)], 0, 0, w=3)


def camioneta(g, x, y, z=1, flip=False):
    with g.at(x, y, z):
        if flip:
            g.c.scale(-1, 1)
        g.ln([(-170, -46), (-170, -104), (10, -104), (10, -168), (92, -168), (134, -104), (186, -94), (186, -46)], 0, 0, close=True, fill=g.wall)
        g.ln([(28, -108), (28, -152), (84, -152), (112, -108)], 0, 0, close=True, w=4, fill=WARM)
        for i in range(3):
            g.ln([(-196 - i * 6, -116 - i * 13), (4, -116 - i * 13)], 0, 0, w=8, c=OR if i % 2 == 0 else ORL)
        for a in (-108, 118):
            g.el(a, -38, 36, 0, 0, fill=NAVY, w=6)
            g.el(a, -38, 13, 0, 0, fill=WH, w=3)


def candado(g, x, y, z=1, c=RED):
    with g.at(x, y, z):
        g.ln([(-26, -34), (-26, -62), (0, -84), (26, -62), (26, -34)], 0, 0, smooth=True, w=13)
        g.rr(-44, -38, 88, 76, 12, c, 1, WH, 5)
        g.c.arc(0, -6, 9, 0, 6.3); g.c.set_source_rgba(1, 1, 1, 1); g.c.fill()
        g.ln([(0, -4), (0, 18)], 0, 0, w=7, c=WH)


def cajas(g, x, y, z=1):
    with g.at(x, y, z):
        for a, b, w, h in ((-74, 0, 92, 74), (24, 0, 80, 62), (-52, -78, 76, 58)):
            g.re(a, b - h, w, h, 0, 0, fill=hx("#D9A066"), w=5)
            g.ln([(a + w / 2, b - h), (a + w / 2, b - h + 24)], 0, 0, w=6, c=WARM)


def plano(g, x, y, z=1, rot=0):
    with g.at(x, y, z, rot):
        g.sh(-150, -105, 300, 210, 8); g.rr(-150, -105, 300, 210, 8, WH, 1, AZ, 5)
        g.ln([(-110, 70), (-110, -66), (50, -66), (50, 70)], 0, 0, close=True, w=8, c=AZ)
        g.ln([(-30, -66), (-30, 6)], 0, 0, w=6, c=AZ); g.ln([(-110, 6), (-62, 6)], 0, 0, w=6, c=AZ)
        g.ln([(50, 70), (114, 70), (114, -14), (50, -14)], 0, 0, w=8, c=OR, fill=OR, fa=.16)
        g.ln([(-110, 88), (114, 88)], 0, 0, w=3, c=AZ)


def sello(g, txt, x, y, z=46, c=GREEN, rot=-.07):
    with g.at(x, y, 1, rot):
        w = g.wd(txt, z) + 56
        g.sh(-w / 2, -z * .95, w, z * 1.6, 12); g.rr(-w / 2, -z * .95, w, z * 1.6, 14, c, 1, WH, 5); g.tx(txt, 0, z * .22, z, WH)


# ---------- página
def portada(g):
    y = 880
    ground(g, y, -20, 1940)
    # 1 el proyecto
    who(g, 130, y, 300, "m", ra=(26, -64), la=(-15, -46), face=1.2); casco(g, 130, y - .3, 300)
    plano(g, 330, y - 222, .95, -.04)
    # 2 la obra
    obra(g, 640, y, 1.2)
    # 3 la casa recibida
    house(g, 1215, y, 1.36, lit=1, smk=False)
    who(g, 1745, y, 300, "w", face=1.4, la=(-20, -96), ra=(20, -96))
    who(g, 1846, y, 186, "k", face=1.4, la=(-20, -92), ra=(16, -46))
    for a, t in ((290, "Su proyecto"), (850, "Permiso"), (1450, "Recepción Final")):
        g.c.new_path(); g.c.arc(a, y, 15, 0, 6.3); g.c.set_source_rgba(*OR, 1); g.c.fill_preserve(); g.c.set_source_rgba(1, 1, 1, 1); g.c.set_line_width(6); g.c.stroke()
        g.tx(t, a, y + 92, 66, WH)


def uno(g):
    ground(g, GY, 300, 1620)
    who(g, 1270, GY - 20, 470, "f", face=-.5, ra=(15, -46), la=(-34, -60), tie=True)
    g.rr(990, GY - 210, 560, 210, 10, g.wall, 1, g.ink, 6); g.rr(960, GY - 236, 620, 34, 8, g.wall, 1, g.ink, 6)
    g.rr(1050, GY - 152, 440, 84, 10, WH, 1, None); g.tx("DIRECCIÓN DE OBRAS", 1270, GY - 96, 38, NAVY)
    who(g, 560, GY, 440, "m", face=-1.5, la=(-9, -90), ra=(9, -90))
    carpeta(g, 905, 535, 1.45, -.07, "")
    g.arr(1040, 385, 770, 385, 0, 0, c=ORL, w=12, h=36, bend=.16)
    g.stamp("DEVUELTA", 905, 575, 0, 62, RED, -.12)


def dos(g):
    ground(g, GY, 300, 1620)
    lote(g, 420, 470); fantasma(g, 500, GY, .95)
    who(g, 985, GY, 340, "w", face=-1.4, la=(-13, -44), ra=(30, -66))
    camioneta(g, 1330, GY, 1.12)
    for i, a in enumerate((1100, 1070)):
        g.ln([(a - 6, GY - 46 - i * 34), (a + 40, GY - 46 - i * 34)], 0, 0, w=7, c=OR)
    g.bub(1130, 330, 380, 150, ["“Tomé", "otra obra”"], 0, (1385, 640), 46)


def tres(g):
    for i in range(22):
        g.c.arc((i * 397) % 1200 + 360, (i * 211) % 240 + 260, 2.6, 0, 6.3); g.c.set_source_rgba(1, 1, 1, .55); g.c.fill()
    g.c.new_path(); g.c.arc(1440, 350, 46, -1.9, 2.2); g.c.curve_to(1452, 372, 1458, 330, 1440 + 46 * math.cos(-1.9), 350 + 46 * math.sin(-1.9))
    g.c.close_path(); g.c.set_source_rgba(*WARM, 1); g.c.fill()
    ground(g, GY, 300, 1620); house(g, 860, GY, 1.62, lit=0, smk=False)
    candado(g, 1142, GY - 66, .92)
    who(g, 560, GY, 370, "w", face=-1.2, ra=(15, -46), la=(-13, -44)); who(g, 665, GY, 225, "k", face=-1.2)
    cajas(g, 775, GY, .95)


def ruta(g):
    """una familia mira su casa sin saber por dónde empezar"""
    ground(g, GY, 300, 1620); house(g, 880, GY, 1.5, lit=.9, smk=False)
    who(g, 480, GY, 385, "m", face=1.2, la=(-13, -44), ra=(15, -46)); who(g, 625, GY, 355, "w", face=1.2, la=(-13, -44), ra=(30, -62))
    who(g, 735, GY, 215, "k", face=1.2)
    lens(g, 1150, 600, 128); g.tx("?", 1150, 652, 156, ORL)


WEB = [("permiso-dolor-ruta", "az", ruta), ("permiso-dolor-1-carpeta", "az", uno), ("permiso-dolor-2-constructor", "az", dos), ("permiso-dolor-3-casa", "no", tres)]

if __name__ == "__main__":
    if sys.argv[1] == "web":
        for n, b, f in WEB:
            shot(f"/tmp/{n}.webp", b, f)
        shot("/tmp/portada-permiso.webp", "az", portada, (0, 396, 1920, 1080), (1440, 513))

        def og(g):
            portada(g); g.title("Su permiso y su *Recepción Final*|sin dar vueltas en la municipalidad", 0, 190, 84)
        shot("/tmp/og-permiso-recepcion-final.jpg", "az", og, (0, 36, 1920, 1044), (1200, 630))
    else:
        import permiso_board
        permiso_board.run(sys.argv[2])
