# Doce croquis pequeños para el camino del punto A al punto B
# Uso (desde scripts/vsl-regularizacion): PYTHONPATH=.:../croquis python3 ../croquis/permiso_pasos.py
from permiso_escenas import *
from esc import pencil

Y = 750
BOX, SZ = (480, 270, 1440, 810), (560, 315)


def gr(g): ground(g, Y, 460, 1460)


def p1(g):
    gr(g); house(g, 850, Y, 1.25, lit=.9, smk=False); who(g, 670, Y, 340, "m", ra=(30, -62), face=1.2)
    lens(g, 1090, 580, 110)
    g.tx("?", 1090, 622, 130, ORL)


def p2(g):
    gr(g)
    with g.at(0, Y - GY): lote(g, 520, 430)
    fantasma(g, 560, Y, 1.02)
    doc(g, 1200, 535, 330, 400, 0, ("CIP",), rot=.05, seal=0, z=78, n=4)


def p3(g):
    gr(g); plano(g, 960, 520, 2.0, -.03); pencil(g, 1215, 600, 1.25, .55)


def p4(g):
    gr(g)
    for i, (x, r) in enumerate(((840, -.16), (960, .02), (1080, .15))): doc(g, x, 470, 220, 290, 0, (), rot=r, n=5, z=20)
    carpeta(g, 960, 610, 1.75, 0, "")
    g.tx("CARPETA", 960, 660, 62, WH)


def p5(g):
    gr(g); bank(g, 1190, Y, 1.12, 0, "MUNICIPALIDAD", c=OR)
    who(g, 610, Y, 350, "m", ra=(30, -62), face=1.2); carpeta(g, 795, 540, .95, -.05, "")
    g.arr(800, 415, 975, 445, 0, 0, w=13, h=36, bend=-.2)


def p6(g):
    gr(g); who(g, 750, Y - 14, 420, "f", face=.4, tie=True, ra=(32, -56))
    g.rr(560, Y - 170, 800, 170, 10, g.wall, 1, g.ink, 6); g.rr(530, Y - 194, 860, 32, 8, g.wall, 1, g.ink, 6)
    carpeta(g, 1100, 480, 1.25, .04, ""); lens(g, 1130, 470, 92, c=WH)


def p7(g):
    gr(g); doc(g, 830, 520, 330, 400, 0, ("DERECHOS",), rot=-.05, z=46, n=4)
    for i, (x, y) in enumerate(((1080, 700), (1190, 700), (1300, 700), (1135, 604), (1245, 604), (1190, 508))): coin(g, x, y, 50)


def p8(g):
    glow(g, 960, 540, 420, .45); doc(g, 960, 540, 390, 470, 0, ("PERMISO DE", "EDIFICACIÓN"), rot=-.03, seal=0, z=42, n=4)


def p9(g):
    gr(g); who(g, 848, Y, 380, "w", face=1.3, ra=(27, -58), la=(-15, -46)); who(g, 1062, Y, 390, "k", flip=True, face=1.3, ra=(27, -57), la=(-15, -46)); casco(g, 1062, Y - .3, 390, True)
    for a, b, c, d in ((932, 480, 916, 446), (956, 472, 956, 432), (980, 480, 996, 446)): g.ln([(a, b), (c, d)], 0, 0, c=ORL, w=10)


def p10(g):
    gr(g); obra(g, 640, Y, 1.42)


def p11(g):
    """agua, electricidad y gas"""
    for x, c in ((690, hx("#4F93D2")), (960, OR), (1230, hx("#DC2626"))):
        g.sh(x - 112, 385, 224, 290, 22); g.rr(x - 112, 385, 224, 290, 22, WH, 1, AZ, 5); g.tick(x + 88, 660, 0, 38, GREEN)
    g.ln([(690, 425), (752, 535), (735, 592), (690, 612), (645, 592), (628, 535)], 0, 0, smooth=True, close=True, fill=hx("#4F93D2"), c=AZ, w=6)
    g.ln([(980, 420), (905, 535), (955, 535), (935, 622), (1018, 495), (966, 495)], 0, 0, close=True, fill=OR, c=AZ, w=6)
    g.ln([(1230, 420), (1290, 505), (1285, 580), (1230, 615), (1175, 580), (1172, 520), (1205, 500)], 0, 0, smooth=True, close=True, fill=hx("#DC2626"), c=AZ, w=6)
    g.ln([(1230, 520), (1257, 568), (1230, 600), (1203, 568)], 0, 0, smooth=True, close=True, fill=ORL, c=AZ, w=4)


def p12(g):
    gr(g); house(g, 520, Y, 1.35, lit=1, smk=False); doc(g, 1220, 530, 310, 390, 0, ("RECEPCIÓN", "FINAL"), rot=.05, seal=0, z=38, n=4)


# ---------- versión vertical para celular (el dibujo va a la izquierda del texto)
MB, MS = (700, 200, 1220, 880), (390, 510)


def m1(g): gr(g); house(g, 768, Y, 1.1, lit=.9, smk=False); lens(g, 965, 575, 115); g.tx("?", 965, 620, 140, ORL)
def m2(g): gr(g); doc(g, 960, 520, 360, 450, 0, ("CIP",), rot=-.03, seal=0, z=100, n=4)
def m3(g): gr(g); plano(g, 960, 490, 1.42, -.04); pencil(g, 1015, 730, 1.3, .5)
def m4(g): p4(g)
def m5(g):
    gr(g); bank(g, 960, Y, 1.0, 0, "MUNICIPALIDAD", c=OR); carpeta(g, 960, 300, .82, -.05, ""); g.ln([(960, 372), (960, 408)], 0, 0, c=ORL, w=12)
def m6(g): gr(g); carpeta(g, 945, 590, 1.35, -.03, ""); lens(g, 960, 540, 105, c=WH)
def m7(g):
    gr(g); doc(g, 960, 430, 330, 380, 0, ("DERECHOS",), rot=-.04, z=46, n=3)
    for x, y in ((860, 700), (960, 700), (1060, 700)): coin(g, x, y, 48)
def m8(g): glow(g, 960, 540, 380, .45); doc(g, 960, 540, 380, 480, 0, ("PERMISO DE", "EDIFICACIÓN"), rot=-.03, seal=0, z=42, n=4)
def m9(g): p9(g)
def m10(g): gr(g); obra(g, 735, Y, 1.02)
def m11(g):
    with g.at(960, 0):
        for y, k in ((355, 0), (540, 1), (725, 2)):
            with g.at(0, y, .56):
                with g.at((-690, -960, -1230)[k], -530):
                    g.c.save(); g.c.rectangle((690, 960, 1230)[k] - 134, 370, 268, 345); g.c.clip(); p11(g); g.c.restore()
def m12(g): gr(g); house(g, 775, Y, 1.0, lit=1, smk=False); doc(g, 990, 385, 250, 290, 0, ("RECEPCIÓN", "FINAL"), rot=.05, seal=0, z=33, n=3)


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/pasos"
    os.makedirs(out, exist_ok=True)
    G_ = globals()
    for i in range(1, 13):
        shot(f"{out}/permiso-paso-{i:02d}.webp", "az", G_[f"p{i}"], BOX, SZ)
        shot(f"{out}/permiso-paso-{i:02d}-m.webp", "az", G_[f"m{i}"], MB, MS)
