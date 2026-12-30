# Objetos del video de Permiso de Edificación y Recepción Final
import eng
from eng import *
GY = 800
GREEN = hx("#16A34A")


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


def pop(g, x, y, at, z=1, rot=0, d=.35):
    p = eo(P(g.t, at, d)); return g.at(x, y, z * (.7 + .3 * p), rot, p)


def pencil(g, x, y, z, rot):
    with g.at(x, y, z, rot):
        g.rr(-15, -210, 30, 170, 4, OR, 1, AZ, 5); g.ln([(-15, -40), (0, 0), (15, -40)], 0, 0, close=True, fill=SKIN, w=5); g.rr(-15, -236, 30, 28, 6, WARM, 1, AZ, 5)


def abuela(g, *a, **k):
    h, eng.HAIR = eng.HAIR, hx("#E8E4DC"); who(g, a[0], a[1], a[2], "w", *a[3:], **k); eng.HAIR = h


def hoja(g, x, y, z=1, rot=0, at=0, dib=None, papel=None):
    """hoja de cuaderno con la ampliación dibujada; dib = instante en que se dibuja"""
    p = eo(P(g.t, at, .35))
    if p <= 0: return
    with g.at(x, y, z, rot, p):
        g.sh(-150, -190, 300, 380, 6); g.rr(-150, -190, 300, 380, 6, papel or WH, 1, AZ, 4)
        for i in range(11):
            g.ln([(-140, -140 + i * 31), (140, -140 + i * 31)], 0, 0, c=hx("#C6D8EE"), w=2.5, amp=.2)
        g.ln([(-112, -186), (-112, 186)], 0, 0, c=hx("#F4B9A7"), w=3, amp=.2)
        for i in range(6): g.c.arc(-132, -150 + i * 60, 7, 0, 6.3); g.c.set_source_rgba(*AZ, .35 * g.a); g.c.fill()
        d = dib if dib is not None else -9; k = 1.6 if dib is not None else 0
        g.ln([(-84, 90), (-84, -6), (36, -6), (36, 90)], d, k * .5, close=True, c=AZ, w=7)
        g.ln([(-98, -4), (-24, -74), (50, -4)], d + k * .4, k * .4, close=True, c=AZ, w=7)
        g.re(-62, 22, 32, 30, d + k * .7, k * .2, c=AZ, w=5); g.ln([(0, 90), (0, 38), (24, 38), (24, 90)], d + k * .8, k * .2, c=AZ, w=5)
        g.ln([(38, 90), (38, 14), (118, 14), (118, 90)], d + k, k * .5, close=True, c=OR, w=8, fill=OR, fa=.18); g.re(62, 36, 32, 28, d + k * 1.4, k * .2, c=OR, w=5)


def refri(g, x, y, z=1, at=0, sheet=True, sw=0, papel=None):
    """refrigerador; base al centro en (x, y)"""
    with g.at(x, y, z):
        g.re(-125, -470, 250, 462, at, .5, fill=g.wall, w=7); g.ln([(-125, -330), (125, -330)], at + .2, .3, w=5)
        g.ln([(-98, -420), (-98, -365)], at + .3, .2, w=10); g.ln([(-98, -300), (-98, -180)], at + .3, .2, w=10)
        for a in (-90, 90): g.ln([(a, -8), (a, 0)], at, .1, w=9)
        if sheet:
            hoja(g, 24, -196, .46, .04 + sw, at + .3, papel=papel)
            g.c.new_path(); g.c.arc(24, -280, 9, 0, 6.3); g.c.set_source_rgba(*OR, P(g.t, at + .4, .2) * g.a); g.c.fill()


def silla(g, x, y, h, flip=False):
    k = h / 100
    with g.at(x, y, k):
        if flip: g.c.scale(-1, 1)
        g.ln([(-12, 0), (-13, -66)], 0, 0, w=6); g.ln([(-12, -33), (12, -33), (12, 0)], 0, 0, w=6)


def sentado(g, x, y, h, kind, flip=False, **k):
    silla(g, x, y, h, flip); (abuela(g, x, y, h, flip=flip, sit=True, **k) if kind == "a" else who(g, x, y, h, kind, flip=flip, sit=True, **k))


def mesa(g, x1, x2, y, alto=190, at=0):
    g.ln([(x1 + 40, y), (x1 + 40, y - alto)], at, .2, w=8); g.ln([(x2 - 40, y), (x2 - 40, y - alto)], at, .2, w=8); g.re(x1, y - alto - 22, x2 - x1, 24, at, .4, fill=g.wall)


def taza(g, x, y, z=1, humo=True):
    with g.at(x, y, z):
        g.ln([(-22, -44), (-18, 0), (18, 0), (22, -44)], 0, 0, close=True, fill=OR, w=5); g.ln([(21, -34), (38, -28), (19, -12)], 0, 0, w=5, smooth=True)
        if humo: smoke(g, 0, -52, .45)


def lampara(g, x, y, z=1):
    with g.at(x, y, z):
        glow(g, 0, 60, 380, .5); t = min(-70, (212 - y) / z); g.ln([(-26, t), (26, t)], 0, 0, w=9); g.ln([(0, t), (0, -40)], 0, 0, w=4); g.ln([(-26, -40), (26, -40), (66, 14), (-66, 14)], 0, 0, close=True, fill=OR); g.c.arc(0, 18, 17, 0, 3.15); g.c.set_source_rgba(*WARM, g.a); g.c.fill()


def notebook(g, x, y, z=1, flip=False):
    with g.at(x, y, z):
        if flip: g.c.scale(-1, 1)
        g.ln([(-60, 0), (60, 0)], 0, 0, w=9); g.ln([(56, -4), (84, -84), (-26, -84), (-52, -4)], 0, 0, close=True, fill=DEEP if not g.paper else CEL, w=5)


def bebe(g, x, y, z=1):
    """guagua durmiendo, envuelta"""
    with g.at(x, y, z):
        b = 1 + .02 * math.sin(g.T * 2); shape(g, [(-10, -22), (30, -30 * b), (80, -22), (92, 0), (60, 14), (0, 14), (-16, 0)], WARM, 5)
        g.c.new_path(); g.c.arc(-26, -10, 24, 0, 6.3); g.c.set_source_rgba(*SKIN, g.a); g.c.fill_preserve(); g.c.set_source_rgba(*g.ink, g.a); g.c.set_line_width(5 / g.k); g.c.stroke()
        for a in (-34, -20): g.ln([(a - 5, -10), (a, -6), (a + 5, -10)], 0, 0, w=3, c=NAVY, smooth=True)
        g.ln([(-30, -31), (-24, -40), (-18, -33)], 0, 0, w=4, c=HAIR, smooth=True)


def cuna(g, x, y, z=1, at=0, con=True):
    with g.at(x, y, z):
        if con: bebe(g, -14, -92, .9)
        g.ln([(-120, 0), (-120, -170)], at, .3, w=8); g.ln([(120, 0), (120, -170)], at, .3, w=8); g.ln([(-120, -52), (120, -52)], at + .1, .3, w=7); g.ln([(-120, -132), (120, -132)], at + .1, .3, w=6)
        for i in range(1, 8): g.ln([(-120 + i * 30, -52), (-120 + i * 30, -132)], at + .2 + i * .03, .15, w=4)


def maleta(g, x, y, z=1, c=OR):
    with g.at(x, y, z):
        g.ln([(-20, -112), (-20, -140), (20, -140), (20, -112)], 0, 0, w=7); g.rr(-58, -112, 116, 106, 12, c, 1, g.ink, 6); g.ln([(-28, -108), (-28, -10)], 0, 0, w=4); g.ln([(28, -108), (28, -10)], 0, 0, w=4)
        for a in (-36, 36): g.c.arc(a, -2, 7, 0, 6.3); g.c.set_source_rgba(*g.ink, g.a); g.c.fill()


def cama(g, x, y, z=1, at=0, c=None):
    with g.at(x, y, z):
        g.ln([(-190, 0), (-190, -170)], at, .3, w=9); g.ln([(190, 0), (190, -96)], at, .3, w=9); g.re(-186, -88, 372, 54, at + .1, .4, fill=WH); g.re(-60, -98, 246, 66, at + .2, .4, fill=c or OR); g.re(-174, -118, 92, 34, at + .3, .3, fill=WARM)


def local(g, x, y, z=1, at=0, txt="CAFÉ", c=OR, lit=.9):
    """fachada de un local con toldo"""
    with g.at(x, y, z):
        if lit: glow(g, 220, -90, 330, .3 * lit * P(g.t, at + .4, .5))
        g.re(0, -200, 440, 200, at, .5, fill=g.wall); g.re(26, -122, 210, 92, at + .2, .4, fill=mix(g.wall, WARM, lit)); g.re(290, -130, 96, 130, at + .3, .4, fill=mix(g.wall, WARM, lit * .7))
        for i in range(8): g.ln([(-14 + i * 58.5, -186), (44 + i * 58.5, -186), (40 + i * 58.5, -146), (15 + i * 58.5, -134), (-12 + i * 58.5, -146)], at + .3 + i * .03, .2, w=4, close=True, fill=c if i % 2 == 0 else WH)
        p = eo(P(g.t, at + .3, .3))
        if p > 0:
            with g.at(220, -232, p): g.rr(-165, -34, 330, 66, 10, WH, 1, AZ, 5); g.tx(txt, 0, 16, 44, NAVY)


def sillon(g, x, y, z=1, at=0):
    """sillón dental con lámpara"""
    with g.at(x, y, z):
        g.ln([(-20, 0), (-20, -70)], at, .2, w=16); g.ln([(-80, 0), (40, 0)], at, .2, w=9)
        g.ln([(-150, -230), (-104, -240), (-40, -110), (120, -96), (124, -62), (-66, -70)], at + .1, .5, close=True, fill=mix(g.wall, WARM, .85), w=6)
        g.ln([(-190, 0), (-190, -330), (-60, -350)], at + .3, .4, w=6); g.ln([(-84, -364), (-22, -350), (-34, -318), (-92, -336)], at + .5, .2, close=True, fill=OR, w=5)


def estrellas(g, n=22, y0=190, h=330):
    for i in range(n):
        g.c.new_path(); g.c.arc((i * 397) % 1840 + 40, (i * 211) % h + y0, 2.4 + 1.2 * math.sin(g.T * 2 + i), 0, 6.3); g.c.set_source_rgba(1, 1, 1, .55 * g.a); g.c.fill()


def luna(g, x, y, r=46):
    g.c.new_path(); g.c.arc(x, y, r, -1.9, 2.2); g.c.curve_to(x + r * .26, y + r * .48, x + r * .4, y - r * .43, x + r * math.cos(-1.9), y + r * math.sin(-1.9)); g.c.close_path(); g.c.set_source_rgba(*WARM, g.a); g.c.fill()


def planta(g, x, y, z=1, at=0, d=1., medidas=None, ext=True):
    """planta dibujada en papel, con la ampliación en naranjo"""
    with g.at(x, y, z):
        t = at
        g.ln([(-300, 180), (-300, -180), (110, -180), (110, 180)], t, .9 * d, close=True, w=12, c=AZ)
        g.ln([(-100, -180), (-100, 0)], t + .5 * d, .3 * d, w=9, c=AZ); g.ln([(-300, 0), (-180, 0)], t + .6 * d, .3 * d, w=9, c=AZ); g.ln([(-20, 0), (110, 0)], t + .7 * d, .3 * d, w=9, c=AZ); g.ln([(-180, 0), (-176, 72), (-110, 78)], t + .8 * d, .3 * d, w=4, c=AZ, smooth=True)
        g.re(-270, -150, 110, 70, t + .9 * d, .3 * d, w=4, c=AZ); g.re(-50, -150, 120, 80, t + 1. * d, .3 * d, w=4, c=AZ); g.el(-160, 110, 38, t + 1.1 * d, .3 * d, w=4, c=AZ)
        if ext: g.ln([(110, 180), (330, 180), (330, -70), (110, -70)], t + .9 * d, .7 * d, w=12, c=OR, close=True, fill=OR, fa=.14); g.re(180, 0, 100, 70, t + 1.4 * d, .3 * d, w=4, c=OR)
        if medidas is not None:
            m = medidas
            for a, b, l in (((-300, 232), (110, 232), "7,00"), ((110, 232), (330, 232), "3,60")):
                g.ln([a, b], m, .4, w=4, c=AZ)
                for q in (a, b): g.ln([(q[0] - 9, q[1] + 9), (q[0] + 9, q[1] - 9)], m + .2, .1, w=5, c=AZ)
                g.tx(l, (a[0] + b[0]) / 2, 222, 34, NAVY, at=m + .3, f="Inter SemiBold")


def lamina(g, x, y, w, h, at=0, rot=0):
    """hoja de plano en blanco"""
    p = eo(P(g.t, at, .35))
    if p > 0:
        with g.at(x, y, 1, rot, p): g.sh(-w / 2, -h / 2, w, h, 10); g.rr(-w / 2, -h / 2, w, h, 10, WH, 1, AZ, 5)


def obrero(g, x, y, h, flip=False, **k):
    who(g, x, y, h, "k" if k.pop("chico", 0) else "m", flip=flip, **k); casco(g, x, y - .3, h, flip)


def pera(g, x, y, z=1, c=None):
    with g.at(x, y, z):
        shape(g, [(0, -74), (18, -52), (24, -22), (46, 10), (38, 48), (0, 62), (-38, 48), (-46, 10), (-24, -22), (-18, -52)], c or hx("#9CC25A"), 6); g.ln([(0, -74), (8, -100)], 0, 0, w=7, c=HAIR); shape(g, [(8, -88), (30, -104), (46, -90), (26, -78)], GREEN, 3)


def manzana(g, x, y, z=1):
    with g.at(x, y, z):
        shape(g, [(0, -38), (26, -48), (52, -24), (48, 24), (22, 58), (0, 52), (-22, 58), (-48, 24), (-52, -24), (-26, -48)], RED, 6); g.ln([(0, -38), (6, -70)], 0, 0, w=7, c=HAIR); shape(g, [(6, -56), (28, -74), (44, -60), (24, -48)], GREEN, 3)


def nube(g, x, y, z=1, at=0):
    p = eo(P(g.t, at, .4))
    if p > 0:
        with g.at(x, y, z, 0, p):
            shape(g, [(-330, 60), (-360, -30), (-270, -110), (-150, -170), (0, -190), (150, -175), (270, -115), (350, -30), (320, 70), (180, 130), (0, 140), (-190, 128)], WH if g.paper else DEEP, 6)


def sobre(g, x, y, z=1, at=0):
    with pop(g, x, y, at, z):
        g.sh(-130, -85, 260, 170, 10); g.rr(-130, -85, 260, 170, 10, WH, 1, AZ, 6); g.ln([(-126, -80), (0, 22), (126, -80)], 0, 0, w=6, c=AZ)


def fono(g, x, y, z=1, at=0):
    with pop(g, x, y, at, z, .12 * math.sin(g.t * 22) * (math.sin(g.t * 2.4) > 0)):
        shape(g, [(-96, -56), (-58, -92), (-20, -50), (-40, -14), (14, 40), (50, 20), (92, 58), (56, 96), (10, 92), (-80, 4)], OR, 7)


def camino(g, at=0, d=2., k=1.):
    pts = [(250, 735), (520, 700), (690, 560), (900, 480), (1090, 600), (1290, 640), (1500, 500), (1640, 420)]
    g.ln(pts, at, d, w=74, c=MID if not g.paper else hx("#CFE0F3"), smooth=True); g.ln(pts, at + .1, d, w=8, c=ORL if not g.paper else OR, smooth=True, dash=(4, 26))
