# Croquis de /plan-de-obra. Mismo motor y mismos personajes que Permiso y Recepción Final.
# Uso (desde scripts/vsl-regularizacion): PYTHONPATH=.:../croquis python3 ../croquis/plan_obra_escenas.py [carpeta]
from permiso_escenas import *
from esc import pencil


# ---------- objetos nuevos
def hoja(g, x, y, z=1, rot=0, n=3, txt="$ ?"):
    """hoja arrancada de cuaderno, con un número anotado a mano"""
    with g.at(x, y, z, rot):
        g.sh(-90, -115, 180, 230, 6)
        top = [(-90 + i * 15, -115 + (8 if i % 2 else 0)) for i in range(13)]
        g.ln(top + [(90, 115), (-90, 115)], 0, 0, close=True, fill=CREAM, w=4, c=AZ, amp=.5)
        for i in range(7):
            g.ln([(-90, -72 + i * 27), (90, -72 + i * 27)], 0, 0, w=2, c=hx("#B9CFE8"), amp=.3)
        g.ln([(-62, -106), (-62, 113)], 0, 0, w=2, c=hx("#F2B8A0"), amp=.3)
        g.tx(txt, 12, 34, 84, OR)
        g.ln([(-38, 58), (62, 52)], 0, 0, w=6, c=OR)


def iso(g, x, y, k=1, u=300, v=210, h=120, r=95, ext=True):
    """casa en 3D: dos caras a la vista, techo a dos aguas y luz en las ventanas"""
    def p(a, b, c):
        return (x + (a - b) * .87 * k, y - (a + b) * .42 * k - c * k)
    glow(g, *p(u / 2, v / 2, 60), 330 * k, .45)
    # sombra en el suelo
    g.ln([p(-30, -30, 0), p(u + 60, -30, 0), p(u + 60, v + 40, 0), p(-30, v + 40, 0)], 0, 0, close=True, w=0, fill=NAVY, fa=.16)
    der, izq = hx("#2B69AE"), hx("#215592")
    # muros
    g.ln([p(0, 0, 0), p(u, 0, 0), p(u, 0, h), p(0, 0, h)], 0, 0, close=True, fill=der)
    g.ln([p(0, 0, 0), p(0, v, 0), p(0, v, h), p(0, v / 2, h + r), p(0, 0, h)], 0, 0, close=True, fill=izq)
    # techo
    a = 16
    g.ln([p(-a, -a, h - 12), p(u + a, -a, h - 12), p(u + a, v / 2, h + r + 4), p(-a, v / 2, h + r + 4)], 0, 0, close=True, fill=hx("#3A7BC4"))
    for i in range(1, 6):
        t = -a + (u + 2 * a) * i / 6
        g.ln([p(t, -a, h - 12), p(t, v / 2, h + r + 4)], 0, 0, w=2.5)
    g.ln([p(-a, v / 2, h + r + 4), p(-a, v + a, h - 12)], 0, 0, w=7)
    # vanos cara derecha
    def cara(a0, a1, c0, c1, f=WARM):
        g.ln([p(a0, 0, c0), p(a1, 0, c0), p(a1, 0, c1), p(a0, 0, c1)], 0, 0, close=True, fill=f, w=5)
    cara(30, 105, 38, 88); g.ln([p(67, 0, 38), p(67, 0, 88)], 0, 0, w=3.5)
    cara(130, 170, 0, 86, hx("#F2C98A"))
    cara(200, 272, 38, 88); g.ln([p(236, 0, 38), p(236, 0, 88)], 0, 0, w=3.5)
    # vano cara izquierda
    g.ln([p(0, 60, 36), p(0, 150, 36), p(0, 150, 92), p(0, 60, 92)], 0, 0, close=True, fill=WARM, w=5)
    g.ln([p(0, 105, 36), p(0, 105, 92)], 0, 0, w=3.5)
    if ext:  # terraza en naranjo: lo nuevo
        n, lar = -74, 118
        g.ln([p(0, n, 0), p(lar, n, 0), p(lar, -4, 0), p(0, -4, 0)], 0, 0, close=True, c=WH, fill=hx("#C9702B"), w=4)
        for q in ((4, n + 4), (lar - 4, n + 4)):
            g.ln([p(*q, 0), p(*q, 80)], 0, 0, c=ORL, w=7)
        g.ln([p(-8, n - 8, 80), p(lar + 8, n - 8, 80), p(lar + 8, 0, 98), p(-8, 0, 98)], 0, 0, close=True, c=WH, fill=OR, w=5)
    return p


def cota(g, x1, y1, x2, y2, txt, z=34):
    g.ln([(x1, y1), (x2, y2)], 0, 0, c=OR, w=4)
    vert = abs(x1 - x2) < 1
    for a, b in ((x1, y1), (x2, y2)):
        g.ln([(a - 10, b + 10), (a + 10, b - 10)], 0, 0, c=OR, w=5)
    if vert:
        g.tx(txt, x1 - 16, (y1 + y2) / 2, z, OR, rot=-1.5708)
    else:
        g.tx(txt, (x1 + x2) / 2, y1 - 14, z, OR)


def planta(g, x, y, z=1, rot=0):
    with g.at(x, y, z, rot):
        g.sh(-260, -170, 520, 340, 10); g.rr(-260, -170, 520, 340, 10, WH, 1, AZ, 5)
        g.ln([(-170, 130), (-170, -90), (200, -90), (200, 130)], 0, 0, close=True, w=10, c=AZ)
        g.ln([(-20, -90), (-20, 20)], 0, 0, w=8, c=AZ); g.ln([(-170, 20), (-90, 20)], 0, 0, w=8, c=AZ)
        g.ln([(80, 130), (80, 40)], 0, 0, w=8, c=AZ); g.ln([(80, 40), (130, 40)], 0, 0, w=8, c=AZ)
        g.ln([(-60, 20), (-20, 20)], 0, 0, w=8, c=AZ)
        g.re(-140, -66, 66, 56, 0, 0, c=hx("#7DA5D3"), w=4); g.re(20, -60, 100, 44, 0, 0, c=hx("#7DA5D3"), w=4)
        cota(g, -170, -118, 200, -118, "12,50", 34); cota(g, -200, 130, -200, -90, "8,00", 34)


def lista(g, x, y, w=330, h=420, rot=0, tot=True):
    """presupuesto por partidas: nombres, líneas y total"""
    with g.at(x, y, 1, rot):
        g.sh(-w / 2, -h / 2, w, h, 10); g.rr(-w / 2, -h / 2, w, h, 10, WH, 1, AZ, 5)
        g.rr(-w / 2 + 14, -h / 2 + 14, w - 28, 50, 6, NAVY); g.tx("PRESUPUESTO", 0, -h / 2 + 51, 31, WH)
        fil = ("Fundaciones", "Muros", "Techo", "Ventanas", "Agua y luz")
        for i, t in enumerate(fil):
            yy = -h / 2 + 108 + i * 48
            g.tx(t, -w / 2 + 24, yy, 27, NAVY, "l")
            q = (72, 92, 60, 48, 66)[i]
            g.rr(w / 2 - 24 - q, yy - 19, q, 20, 5, hx("#7DB3E8"))
            g.ln([(-w / 2 + 20, yy + 15), (w / 2 - 20, yy + 15)], 0, 0, w=2, c=hx("#C9D8EA"), amp=.3)
        if tot:
            g.rr(-w / 2 + 14, h / 2 - 66, w - 28, 50, 6, OR); g.tx("TOTAL", -w / 2 + 30, h / 2 - 30, 31, WH, "l"); g.tx("$", w / 2 - 34, h / 2 - 28, 36, WH, "r")


def tag(g, x, y, t, rot=0, z=44):
    with g.at(x, y, 1, rot):
        w = g.wd(t, z) + 44
        g.sh(-w / 2, -z * .95, w, z * 1.6, 12); g.rr(-w / 2, -z * .95, w, z * 1.6, 12, OR, 1, WH, 4); g.tx(t, 0, z * .22, z, WH)


# ---------- portada
def portada(g):
    y = 880
    ground(g, y, -20, 1940)
    who(g, 120, y, 310, "w", ra=(26, -66), la=(-15, -46), face=.6)
    hoja(g, 300, y - 250, 1.12, -.07)
    g.arr(430, y - 235, 540, y - 235, 0, 0, w=13, h=36)
    planta(g, 800, y - 245, .84, -.02)
    g.arr(1050, y - 235, 1140, y - 235, 0, 0, w=13, h=36)
    iso(g, 1385, y - 58, .98)
    who(g, 1735, y, 285, "m", face=1.4, la=(-20, -96), ra=(20, -96)); who(g, 1828, y, 180, "k", face=1.4, la=(-18, -90), ra=(15, -46))
    for a, t in ((250, "Su idea"), (800, "Su plan"), (1450, "Su casa")):
        g.c.new_path(); g.c.arc(a, y, 15, 0, 6.3); g.c.set_source_rgba(*OR, 1); g.c.fill_preserve(); g.c.set_source_rgba(1, 1, 1, 1); g.c.set_line_width(6); g.c.stroke()
        g.tx(t, a, y + 92, 66, WH)


def portada_m(g):
    """versión para celular: de la hoja a la casa"""
    y = 965
    ground(g, y, 380, 1540)
    hoja(g, 640, 305, 1.35, -.07)
    planta(g, 1130, 300, .82, .03)
    g.arr(790, 305, 890, 305, 0, 0, w=14, h=38)
    g.arr(1130, 465, 1100, 555, 0, 0, w=14, h=38)
    iso(g, 850, y - 42, .92)
    who(g, 1290, y, 330, "m", face=1.4, la=(-20, -96), ra=(20, -96)); who(g, 1400, y, 208, "k", face=1.4, la=(-18, -90), ra=(15, -46))


# ---------- el problema
def uno(g):
    """el precio llega anotado en una hoja de cuaderno"""
    ground(g, GY, 300, 1620)
    who(g, 520, GY, 400, "m", face=.3, la=(-13, -44), ra=(15, -46)); who(g, 680, GY, 372, "w", face=.3, la=(-13, -44), ra=(28, -64))
    hoja(g, 915, 555, 1.35, -.06)
    who(g, 1210, GY, 410, "o", face=1.2, la=(-32, -66), ra=(15, -46)); casco(g, 1210, GY - .3, 410)
    lote(g, 1330, 230)


def dos(g):
    """a mitad de camino aparece lo que nadie anotó"""
    ground(g, GY, 300, 1620)
    obra(g, 400, GY, 1.2)
    who(g, 1060, GY, 385, "m", face=-1.2, la=(-9, -90), ra=(9, -90)); who(g, 1200, GY, 355, "w", face=-1.2, la=(-13, -44), ra=(15, -46))
    for x, y, t, r in ((1010, 330, "+ IVA", -.07), (1310, 340, "Ventanas", .05), (1390, 470, "Agua", -.05), (1420, 610, "Permiso", .06)):
        tag(g, x, y, t, r, 50)


def tres(g):
    for i in range(22):
        g.c.arc((i * 397) % 1200 + 360, (i * 211) % 240 + 260, 2.6, 0, 6.3); g.c.set_source_rgba(1, 1, 1, .55); g.c.fill()
    ground(g, GY, 300, 1620); obra(g, 830, GY, 1.55)
    who(g, 480, GY, 380, "m", face=-1.2, la=(-13, -44), ra=(15, -46)); who(g, 610, GY, 350, "w", face=-1.2, la=(-13, -44), ra=(15, -46)); who(g, 718, GY, 215, "k", face=-1.2)


# ---------- lo que recibe
Y = 750
BOX, SZ = (480, 270, 1440, 810), (640, 360)


def r1(g): iso(g, 920, Y - 40, .98)
def r2(g): planta(g, 920, 540, 1.24, -.02); pencil(g, 1260, 715, 1.2, .5)
def r3(g): lista(g, 960, 540, 400, 450, -.02)


def r4(g):
    """manual de obra: qué mirar antes de pagar cada etapa"""
    ground(g, Y + 8, 460, 1460)
    with g.at(1255, Y + 6):
        g.ln([(-92, -14), (-84, -62), (-52, -98), (0, -110), (52, -98), (84, -62), (92, -14)], 0, 0, smooth=True, fill=OR, close=True, w=6)
        g.ln([(-22, -106), (-26, -16)], 0, 0, w=5); g.ln([(22, -106), (26, -16)], 0, 0, w=5)
        g.rr(-118, -20, 236, 20, 10, OR, 1, WH, 5)
    with g.at(850, 535, 1, -.03):
        g.sh(-190, -215, 380, 430, 14); g.rr(-190, -215, 380, 430, 14, WH, 1, AZ, 5); g.rr(-190, -215, 44, 430, 12, OR, 1, AZ, 5)
        g.tx("MANUAL", 22, -140, 52, NAVY); g.tx("DE OBRA", 22, -88, 52, NAVY)
        for i in range(4):
            yy = -30 + i * 56
            g.rr(-118, yy - 20, 38, 38, 8, hx("#DCFCE7") if i < 3 else WH, 1, GREEN if i < 3 else hx("#94A3B8"), 4)
            if i < 3: g.ln([(-109, yy), (-101, yy + 9), (-86, yy - 10)], 0, 0, c=GREEN, w=7)
            g.ln([(-58, yy), ((130, 96, 140, 80)[i], yy)], 0, 0, c=hx("#A9C2E0"), w=8, amp=.6)


def r5(g):
    """lo que permite el terreno: el volumen posible en punteado"""
    ground(g, Y, 460, 1460)
    with g.at(0, Y - GY): lote(g, 640, 640)
    house(g, 760, Y, 1.0, lit=.9, smk=False)
    d = (16, 13)
    g.ln([(730, Y - 6), (730, 380), (1180, 380), (1180, Y - 6)], 0, 0, dash=d, c=ORL, w=6)
    g.arr(1225, 570, 1225, 385, 0, 0, c=OR, w=8, h=26); g.arr(1225, 560, 1225, Y - 12, 0, 0, c=OR, w=8, h=26); g.tx("altura", 1330, 580, 46, ORL)
    g.arr(960, 335, 735, 335, 0, 0, c=OR, w=8, h=26); g.arr(950, 335, 1175, 335, 0, 0, c=OR, w=8, h=26)


def r6(g):
    """la ruta legal: qué trámite corresponde"""
    ground(g, Y, 460, 1460)
    who(g, 620, Y, 350, "w", face=1.2, la=(-13, -44), ra=(15, -46))
    g.ln([(960, Y), (960, 330)], 0, 0, w=16)
    for yy, t, s in ((365, "PERMISO", 1), (470, "OBRA MENOR", 1), (575, "REGULARIZACIÓN", 1)):
        c = OR if yy == 365 else hx("#2B69AE")
        g.ln([(850, yy - 42), (1290, yy - 42), (1345, yy), (1290, yy + 42), (850, yy + 42)], 0, 0, close=True, fill=c, w=6)
        g.tx(t, 1070, yy + 15, 42, WH)


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/plan"
    os.makedirs(out, exist_ok=True)
    shot(f"{out}/plan-de-obra-portada.webp", "az", portada, (0, 396, 1920, 1080), (1440, 513))
    shot(f"{out}/plan-de-obra-portada-m.webp", "az", portada_m, (460, 110, 1460, 1030), (900, 828))
    for n, b, f in (("dolor-1-hoja", "az", uno), ("dolor-2-aparece", "az", dos), ("dolor-3-detenida", "no", tres)):
        shot(f"{out}/plan-de-obra-{n}.webp", b, f)
    for i, n in enumerate(("casa-3d", "planta", "presupuesto", "manual", "terreno", "ruta-legal"), 1):
        shot(f"{out}/plan-de-obra-{n}.webp", "az", globals()[f"r{i}"], BOX, SZ)

    def og(g):
        portada(g); g.title("Sepa cuánto cuesta su casa|*antes* de construirla", 0, 190, 84)
    shot(f"{out}/plan-de-obra-og.jpg", "az", og, (0, 36, 1920, 1044), (1200, 630))
