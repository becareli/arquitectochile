# Objetos nuevos del video de Asesoría de Arquitectura en Terreno (se suman a los de ../vsl-permiso/obj.py)
from obj import *
NAR = hx("#FF8A33"); PASTO = hx("#7FB77E")
PORT = [None, None]
def ap(g, at, d=.35): return eo(P(g.t, at, d))
def zoom(g, z, x, y): return g.at(x * (1 - z), y * (1 - z), z)
def _res(pts, n):
    L = [0]
    for a, b in zip(pts, pts[1:]): L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    o = []; j = 0
    for i in range(n):
        d = L[-1] * i / (n - 1)
        while j < len(L) - 2 and L[j + 1] < d: j += 1
        f = (d - L[j]) / max(1e-6, L[j + 1] - L[j]); o.append((lerp(pts[j][0], pts[j + 1][0], f), lerp(pts[j][1], pts[j + 1][1], f)))
    return o
_NE = 150
_CASA = _res([(-1.25, .8), (-.8, .8), (-.8, -.05), (-1, -.05), (-.1, -.85), (.55, -.27), (.55, -.05), (-.8, -.05), (.55, -.05), (.55, .8), (-.32, .8), (-.32, .25), (0, .25), (0, .8), (.55, .8), (.55, .12), (1.15, .12), (1.15, .8), (.55, .8), (1.45, .8)], _NE)
_r = random.Random(5); _ph = [_r.uniform(0, 6.28) for _ in range(6)]
_ENR = [((.62 * math.cos(9.1 * u * 6.28 / 3 + _ph[0]) + .38 * math.cos(17 * u * 6.28 / 3 + _ph[1])) * 1.05, (.6 * math.sin(7.3 * u * 6.28 / 3 + _ph[2]) + .4 * math.sin(15.4 * u * 6.28 / 3 + _ph[3])) * .8) for u in (i / (_NE - 1) for i in range(_NE))]
def enredo(g, x, y, r, at=0, dur=1.2, q=0, c=None, w=7, vivo=True):
    """la idea: q=0 enredada, q=1 ordenada en una casa, de un solo trazo"""
    if g.t < at: return
    q = eio(q); a = .07 * (1 - q) * (1 if vivo else 0); pts = []
    for i in range(_NE):
        e = _ENR[i]; k = _CASA[i]; f = eio(cl(q * 1.6 - .6 * i / _NE))
        pts.append((x + r * lerp(e[0] + a * math.sin(g.T * 1.6 + i * .21), k[0], f), y + r * lerp(e[1] + a * math.cos(g.T * 1.3 + i * .17), k[1], f)))
    g.ln(pts, at, dur, c=c or NAR, w=w, smooth=q < .98, live=True, amp=.4)
def pin(g, x, y, r, at=0, salto=True):
    """marcador de mapa con la foto de Patricio; la punta queda en (x, y)"""
    p = eo(P(g.t, at, .45))
    if p <= 0: return
    y -= (1 - p) * 260; cy = y - r * 1.62
    if salto: cy += 5 * math.sin(g.T * 2.2)
    c = g.c; c.new_path(); c.arc(x, y + (1 - p) * 260, r * .34, 0, 6.3); c.set_source_rgba(*NAVY, .22 * p); c.fill()
    c.move_to(x - r * .82, cy + r * .62); c.line_to(x, y); c.line_to(x + r * .82, cy + r * .62); c.close_path(); c.set_source_rgba(*OR, p * g.a); c.fill()
    c.new_path(); c.arc(x, cy, r * 1.09, 0, 6.3); c.set_source_rgba(1, 1, 1, p * g.a); c.fill(); foto(g, PORT[0], x, cy, r, at - 1)
def cordillera(g, y, x1=-60, x2=1980, at=0, a=.9, h=1):
    pts = [(x1, y), (x1 + 170, y - 130), (x1 + 300, y - 70), (x1 + 520, y - 250), (x1 + 690, y - 120), (x1 + 860, y - 200), (x1 + 1060, y - 310), (x1 + 1270, y - 130), (x1 + 1450, y - 220), (x1 + 1680, y - 90), (x1 + 1860, y - 150), (x2 + 130, y)]; pts = [(p, y - (y - w_) * h) for p, w_ in pts]
    g.ln(pts, at, .9, w=5, fill=None if g.paper else mix(g.wall, DEEP, .45), fa=a)
    for px, py, k in ((x1 + 520, y - 250 * h, 1), (x1 + 1060, y - 310 * h, 1.2), (x1 + 1450, y - 220 * h, .8)):
        g.ln([(px - 52 * k, py + 40 * k), (px - 20 * k, py + 30 * k), (px, py + 52 * k), (px + 22 * k, py + 28 * k), (px + 56 * k, py + 42 * k)], at + .6, .3, w=4)
def cerca(g, x1, x2, y, h=74, at=0, c=None):
    n = max(2, int(abs(x2 - x1) / 74))
    for i in range(n + 1): a = lerp(x1, x2, i / n); g.ln([(a, y), (a, y - h)], at + i * .02, .15, w=7, c=c)
    for k in (.38, .8): g.ln([(x1, y - h * k), (x2, y - h * k)], at + .1, .4, w=5, c=c)
def parcela(g, s, casa=True, y=GY):
    cordillera(g, y - 120, at=s); g.ln([(-40, y - 118), (420, y - 160), (980, y - 112), (1500, y - 158), (1960, y - 120)], s + .1, .6, smooth=True, w=5); cerca(g, 60, 560, y, 70, s + .3); cerca(g, 1420, 1880, y, 70, s + .3)
def galpon(g, x, y, z=1, at=0, txt="INDUSTRIA", lit=.7):
    with g.at(x, y, z):
        g.ln([(396, -150), (396, -330), (440, -330), (440, -150)], at + .2, .3, fill=g.wall, close=True); smoke(g, 418, -344, 1.2) if g.t > at + .7 else 0
        g.ln([(0, 0), (0, -190), (0, -270), (150, -190), (150, -270), (300, -190), (300, -270), (450, -190), (450, 0)], at, .6, fill=g.wall, close=True)
        g.re(40, -128, 150, 128, at + .3, .3, fill=mix(g.wall, WARM, .25)); [g.ln([(40, -128 + k * 26), (190, -128 + k * 26)], at + .4, .2, w=3) for k in range(1, 5)]
        for i in range(3): g.re(226 + i * 70, -110, 48, 44, at + .4 + i * .05, .2, w=4, fill=mix(g.wall, WARM, lit))
        g.tx(txt, 316, -26, 34, None, at=at + .5)
def escalera(g, x, y, n=7, dx=40, dy=30, at=0, d=.6, c=OR, w=9, bar=True, fill=None):
    p = [(x, y)]
    for i in range(n): p += [(x + i * dx, y - (i + 1) * dy), (x + (i + 1) * dx, y - (i + 1) * dy)]
    if fill: g.ln(p + [(x + n * dx, y)], at, d, w=0, fill=fill, fa=.5, close=True)
    g.ln(p, at, d, c=c, w=w)
    if bar: g.ln([(x + dx * .4, y - 95 - dy), (x + (n - .5) * dx, y - 95 - n * dy)], at + d * .6, .3, c=c, w=w * .6); [g.ln([(x + (i + .5) * dx, y - (i + 1) * dy), (x + (i + .5) * dx, y - 95 - (i + 1) * dy)], at + d * .7, .2, c=c, w=4) for i in range(0, n, 2)]
def corte(g, x, y, z=1, at=0, esc=None, dos=True):
    """casa en corte, dos pisos, para mostrar la escalera; esc=(instante, x, color, n)"""
    with g.at(x, y, z):
        g.re(0, -190, 620, 190, at, .5, fill=g.wall, w=9)
        if dos: g.re(0, -380, 620, 190, at + .2, .5, fill=g.wall, w=9); g.ln([(-40, -378), (310, -520), (660, -378)], at + .4, .4, close=True, fill=g.wall, w=9)
        g.re(30, -330, 90, 70, at + .5, .2, fill=WARM, w=5); g.re(500, -330, 90, 70, at + .5, .2, fill=WARM, w=5); g.re(30, -140, 90, 70, at + .5, .2, fill=WARM, w=5)
        g.re(210, -262, 190, 42, at + .6, .2, fill=WH, w=5); g.re(214, -290, 60, 30, at + .6, .2, fill=WARM, w=4)
def lote_planta(g, x, y, w, h, at=0, div=None, c=None):
    """terreno visto desde arriba"""
    g.re(x - w / 2, y - h / 2, w, h, at, .7, fill=mix(g.wall, PASTO, .28 if g.paper else .22), w=9, c=c)
    for i in range(9): a = x - w / 2 + 40 + (i * 137) % (w - 80); b = y - h / 2 + 40 + (i * 83) % (h - 80); g.ln([(a - 9, b - 12), (a, b), (a + 9, b - 13)], at + .5, .2, w=3)
    if div is not None: g.ln([(x, y - h / 2 - 34), (x, y + h / 2 + 34)], div, .5, c=OR, w=11, dash=(26, 20))
def mini(g, x, y, z=1, c=AZ, at=0):
    """techo visto desde arriba"""
    with g.at(x, y, z): g.re(-90, -60, 180, 120, at, .4, fill=c, w=6); g.ln([(-90, -60), (-40, 0), (40, 0), (90, -60)], at + .2, .2, w=4); g.ln([(-90, 60), (-40, 0)], at + .2, .2, w=4); g.ln([(90, 60), (40, 0)], at + .2, .2, w=4)
def goma(g, x, y, z=1, rot=0):
    with g.at(x, y, z, rot): g.sh(-90, -46, 180, 92, 14); g.rr(-90, -46, 180, 92, 16, WH, 1, AZ, 6); g.rr(-90, -46, 70, 92, 16, hx("#F9A8B4"), 1, AZ, 6); g.tx("GOMA", 38, 13, 34, AZ)
def ladrillos(g, x, y, z=1, at=0):
    with g.at(x, y, z):
        for f in range(4):
            for k in range(5 - (f == 3) * 2): g.re(k * 62 + (31 if f % 2 else 0), -(f + 1) * 34, 60, 32, at + f * .08 + k * .03, .15, fill=hx("#D98452"), w=4)
def saco(g, x, y, z=1):
    with g.at(x, y, z): shape(g, [(-58, 0), (-64, -38), (-52, -74), (0, -80), (52, -74), (64, -38), (58, 0), (0, 4)], hx("#D8DEE6"), 5); g.tx("CEMENTO", 0, -30, 20, NAVY)
def letrero(g, x, y, lineas, at=0, c=RED, z=50, w=None):
    p = ap(g, at)
    if p <= 0: return
    w = w or max(g.wd(l, z) for l in lineas) + 70; h = len(lineas) * z * 1.18 + 44
    for a in (-w * .3, w * .3): g.ln([(x + a, y), (x + a, y - 120)], at, .2, w=9)
    with g.at(x, y - 110 - h / 2, p, 0, p):
        g.sh(-w / 2, -h / 2, w, h, 14); g.rr(-w / 2, -h / 2, w, h, 16, c, 1, WH, 6)
        for i, l in enumerate(lineas): g.tx(l, 0, -h / 2 + 22 + z * .92 + i * z * 1.18, z, WH)
def mazo(g, x, y, z=1, rot=0):
    with g.at(x, y, z, rot): g.ln([(0, 0), (0, -190)], 0, 0, w=13, c=hx("#C98F5A")); g.rr(-56, -232, 112, 54, 10, hx("#94A3B8"), 1, g.ink, 5)
def escombro(g, x, y, z=1):
    with g.at(x, y, z):
        for a, b, w, h, r in ((-90, -20, 74, 40, .2), (-20, -24, 84, 44, -.15), (60, -18, 66, 36, .3), (10, -62, 60, 38, .5), (-48, -56, 50, 34, -.4)):
            with g.at(a, b, 1, r): g.re(-w / 2, -h / 2, w, h, 0, 0, fill=hx("#D98452"), w=5)
def zapatos(g, x, y, z=1, at=0):
    with pop(g, x, y, at, z):
        for dx in (-190, 60):
            shape(g, [(dx, -120), (dx + 62, -124), (dx + 78, -74), (dx + 150, -46), (dx + 176, -14), (dx + 160, 6), (dx + 4, 6), (dx - 8, -40)], OR if dx > 0 else MID, 7); g.ln([(dx - 6, 8), (dx + 172, 8)], 0, 0, w=13)
            for k in range(3): g.ln([(dx + 66 + k * 22, -84 + k * 13), (dx + 88 + k * 22, -98 + k * 13)], 0, 0, w=5)
def ampolleta(g, x, y, z=1, at=0):
    p = ap(g, at)
    if p <= 0: return
    glow(g, x, y - 30 * z, 330 * z, .75 * p, WARM)
    with g.at(x, y, z * p, 0, p):
        shape(g, [(0, -170), (74, -140), (100, -70), (70, -10), (44, 34), (44, 60), (-44, 60), (-44, 34), (-70, -10), (-100, -70), (-74, -140)], hx("#FFE3A3"), 8)
        g.ln([(-22, 34), (-26, -46), (0, -22), (26, -46), (22, 34)], 0, 0, c=OR, w=7)
        for k in range(3): g.ln([(-40, 74 + k * 17), (40, 70 + k * 17)], 0, 0, w=9)
        for i in range(9):
            a = -3.5 + i * .485; r1 = 132 + 5 * math.sin(g.T * 5); g.ln([(r1 * math.cos(a), -70 + r1 * math.sin(a)), ((r1 + 42) * math.cos(a), -70 + (r1 + 42) * math.sin(a))], 0, 0, c=OR, w=9, live=True)
def sofa(g, x, y, z=1, at=0, c=MID):
    with g.at(x, y, z):
        g.re(-330, -300, 660, 200, at, .4, fill=c); g.re(-300, -158, 600, 96, at + .1, .3, fill=hx("#3A78BC")); g.re(-385, -215, 88, 215, at + .1, .3, fill=c); g.re(297, -215, 88, 215, at + .1, .3, fill=c)
def pieza(g, x, y, z, c, lado):
    """pieza de puzle; lado +1 lengüeta a la derecha, -1 muesca a la izquierda"""
    with g.at(x, y, z):
        r = 34
        if lado > 0: p = [(-110, -110), (110, -110), (110, -36)] + [(110 + r * 1.1 + r * math.cos(a), r * math.sin(a)) for a in (-2.4, -1.5, -.7, 0, .7, 1.5, 2.4)] + [(110, 36), (110, 110), (-110, 110)]
        else: p = [(110, -110), (-110, -110), (-110, -36)] + [(-110 + r * 1.1 + r * math.cos(a), r * math.sin(a)) for a in (-2.4, -1.5, -.7, 0, .7, 1.5, 2.4)] + [(-110, 36), (-110, 110), (110, 110)]
        g.ln(p, 0, 0, close=True, fill=c, w=8)
def libro(g, x, y, z=1, at=0, txt=("NORMA",)):
    with pop(g, x, y, at, z):
        g.sh(-120, -160, 240, 320, 10); g.rr(-120, -160, 240, 320, 12, OR, 1, WH if not g.paper else AZ, 7); g.rr(-120, -160, 34, 320, 8, hx("#C2570C")); g.rr(-66, -110, 160, 96, 8, WH)
        for i, l in enumerate(txt): g.tx(l, 14, -52 + i * 34, 32, NAVY)
def abrigo(g, x, y, z, at):
    """aislación: capa cálida alrededor de la casa (misma base que house)"""
    if g.t < at: return
    with g.at(x, y, z): g.ln([(4, 0), (4, -140), (-30, -140), (170, -276), (372, -140), (336, -140), (336, 0)], at, .9, c=OR, w=17); g.ln([(-8, 0), (-8, -128), (-54, -128), (170, -298), (396, -128), (348, -128), (348, 0)], at + .3, .9, c=ORL, w=6, dash=(10, 14))
def tarjeta(g, x, y, w, h, at, on=False):
    return pop(g, x, y, at)
def cuadro(g, x, y, w, h, c=OR):
    g.sh(x - w / 2, y - h / 2, w, h, 26); g.rr(x - w / 2, y - h / 2, w, h, 26, WH, 1, c, 8)
class papel:
    """dibujar como en papel dentro de una escena azul"""
    def __init__(s, g): s.g = g
    def __enter__(s): g = s.g; s.o = (g.paper, g.ink, g.wall); g.paper = True; g.ink = AZ; g.wall = WH
    def __exit__(s, *e): s.g.paper, s.g.ink, s.g.wall = s.o
def ico(g, k, x, y, z=1):
    """miniaturas de cada caso: lote, casa, local, parcela, vecino, industria"""
    with g.at(x, y, z):
        if k == "lote":
            g.ln([(-170, 60), (170, 60)], 0, 0, w=7)
            for a in (-140, 140): g.ln([(a, 60), (a, -10)], 0, 0, c=OR, w=12)
            g.ln([(-140, 10), (0, 18), (140, 10)], 0, 0, c=OR, w=5, smooth=True)
            for a in (-80, -20, 50, 96): g.ln([(a - 9, 40), (a, 58), (a + 9, 38)], 0, 0, w=4)
        if k == "casa": house(g, -128, 62, .56, -9, lit=0, smk=False, ext=-9); 
        if k == "local": local(g, -150, 62, .68, -9, "LOCAL", OR, lit=0)
        if k == "parcela":
            g.ln([(-180, 20), (-110, -60), (-50, -10), (30, -100), (110, -20), (180, -60)], 0, 0, w=6); g.ln([(-180, 60), (180, 60)], 0, 0, w=6); cerca(g, -170, 170, 60, 46, -9); tree(g, 60, 60, 110, -9)
        if k == "vecino": house(g, -176, 62, .44, -9, lit=0, smk=False); obra(g, -8, 62, .42); g.ln([(-14, 62), (-14, -40)], 0, 0, c=OR, w=7, dash=(12, 10))
        if k == "industria": galpon(g, -150, 62, .64, -9, "")
def semana(g, x, y, at, marcas):
    d = ("LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB")
    for i, l in enumerate(d):
        with pop(g, x + (i - 2.5) * 232, y, at + i * .07):
            g.sh(-104, -170, 208, 340, 18); g.rr(-104, -170, 208, 340, 18, WH, 1, AZ, 5); g.rr(-104, -170, 208, 70, 18, OR); g.tx(l, 0, -118, 42, WH)
            for j in range(2 if i < 5 else 1):
                m = marcas.get((i, j)); yy = -62 + j * 116; oc = m is not None and g.t > m
                g.rr(-82, yy, 164, 92, 12, mix(CEL, OR, ap(g, m)) if m is not None else CEL, 1, hx("#C6D6EA"), 3); g.tx("ocupada" if oc else ("10:00", "17:00")[j], 0, yy + 58, 32 if not oc else 30, WH if oc else NAVY)
def fono_agenda(g, x, y, z, at, fill, press=None, send=None):
    p = eo(P(g.t, at, .5))
    if p <= 0: return
    with g.at(x, y + (1 - p) * 500, z):
        g.sh(-190, -370, 380, 740, 50); g.rr(-190, -370, 380, 740, 50, NAVY); g.rr(-172, -350, 344, 700, 36, PAP); g.tx("Agende su visita", 0, -278, 34, NAVY)
        g.tx("Comuna de la propiedad", -146, -214, 21, GRIS, "l", "Inter SemiBold"); g.rr(-150, -200, 300, 58, 12, WH, 1, hx("#C6D6EA"), 3); v = "Ñuñoa"; q = cl(fill * 2.2)
        if q > 0: g.tx(v[:max(1, int(len(v) * q))], -132, -162, 28, NAVY, "l", "Inter SemiBold")
        g.tx("Tipo de propiedad", -146, -100, 21, GRIS, "l", "Inter SemiBold")
        for i, l in enumerate(("Vivienda", "Local, industria", "Terreno o parcela")):
            on = fill > .55 and i == int(cl((fill - .55) / .45) * 2.99); g.rr(-150, -84 + i * 76, 300, 62, 12, OR if on else WH, 1, OR if on else hx("#C6D6EA"), 3); g.tx(l, 0, -44 + i * 76, 28, WH if on else NAVY, f="Inter SemiBold")
        b = 1 - (.07 * math.sin(math.pi * cl((g.t - press) / .3)) if press and press < g.t < press + .3 else 0)
        with g.at(0, 226, b): g.rr(-150, -42, 300, 84, 16, OR); g.tx("Agendar visita", 0, 11, 32, WH)
        if send and g.t > send:
            with g.at(0, 0, 1, 0, ap(g, send)): g.rr(-172, -350, 344, 700, 36, PAP); g.tx("¡Agendada!", 0, 90, 48, NAVY); g.tick(0, -60, send + .1, 80, GREEN)
def estrellitas(g, x, y, r, at, n=5, paso=.08):
    for i in range(n): star(g, x + (i - (n - 1) / 2) * r * 2.5, y, r, at + i * paso, hx("#F59E0B"))
# ---------- Patricio dibujado: 1,80 m, polera polo, chaleco naranja abierto, algo de barriga, piernas delgadas. Sin casco ni barba (así va a terreno)
PELO = hx("#2B2320"); CAM = hx("#22395F"); PIEL = hx("#E9BE98"); JEAN = hx("#33517E"); CHALECO = [1]
def _rollo(g, m):
    with g.at(m[0] + 1, m[1] - 3, 1, .35): g.rr(-3, -17, 6, 30, 2, WH, 1, AZ, 4); g.ln([(-3, -1), (3, -1)], 0, 0, c=OR, w=6)
def _tabla(g, m):
    with g.at(m[0] + 2, m[1] - 5, 1, -.12): g.rr(-8, -11, 17, 22, 1.5, WH, 1, AZ, 4); [g.ln([(-5, -5 + i * 5), (6, -5 + i * 5)], 0, 0, c=hx("#A9C2E0"), w=4) for i in range(3)]
def _brazo(g, a, e, b):
    q = lambda t: tuple((1 - t) ** 2 * a[k] + 2 * t * (1 - t) * e[k] + t * t * b[k] for k in (0, 1))
    limb(g, [a, e, b], 4.3, PIEL); limb(g, [a, lerpp(a, e, .5), q(.42)], 6.2, CAM)
def arq(g, x, h=410, at=0, flip=False, face=1.2, la=(-16, -46), ra=(16, -46), walk=0, sit=False, look=0, hold=None, y=GY):
    p = eo(P(g.t, at, .35)); h *= 1.05
    if p <= 0: return
    if sit: silla(g, x, y, h, flip)
    hold = {"rollo": _rollo, "tabla": _tabla}.get(hold); bob = abs(math.sin(walk)) * 1.6 if walk else math.sin(g.T * 1.7 + x) * .35; c = g.c
    with g.at(x, y + (1 - p) * 30, h / 100, 0, p):
        if flip: c.scale(-1, 1)
        c.translate(0, -bob); sk = math.sin(walk) * 11 if walk else 0
        if sit: pies = ((16, -3.4), (24, -3.4)); limb(g, [(-3, -36), (14, -37), pies[0]], 4.4, JEAN); limb(g, [(4, -36), (22, -37), pies[1]], 4.4, JEAN)
        else: pies = ((-5 - sk, -3.4), (5 + sk, -3.4)); limb(g, [(-4.6, -43), (-5 - sk * .4, -22), pies[0]], 4.4, JEAN); limb(g, [(4.6, -43), (5 + sk * .4, -22), pies[1]], 4.4, JEAN)
        for k, (a, b) in enumerate(pies): d = 1 if sit or walk or k else -1; shape(g, [(a - 2.8 * d, b - .6), (a + 1.2 * d, b - 1.2), (a + 5.6 * d, b + 1.5), (a + 5.4 * d, b + 3.2), (a - 2.9 * d, b + 3.2)], PELO, 3.5)
        e = lambda a, s: ((a[0] * .62 + s * 13) * .62 + s * 4, (a[1] - 70) * .5 + 5)
        _brazo(g, (-9.6, -70.5), e(la, -1), la)
        # polera polo con algo de barriga
        shape(g, [(-12, -73), (0, -76), (12, -73), (12.2, -62), (13.4, -51), (12.4, -42), (7, -38.6), (0, -37.4), (-7, -38.6), (-12.4, -42), (-13.4, -51), (-12.2, -62)], CAM)
        g.ln([(-7, -44), (0, -41.8), (7, -44)], 0, 0, w=3, smooth=True)
        if CHALECO[0]:
            for s in (-1, 1):
                shape(g, [(s * 5.2, -75.6), (s * 12, -72.8), (s * 12.6, -61), (s * 13.9, -51), (s * 13, -40.6), (s * 8.4, -39.4), (s * 8.2, -52), (s * 6.4, -64)], OR, 4)
                g.ln([(s * 8.6, -50.5), (s * 13.2, -50.5)], 0, 0, c=WARM, w=9)
        else: g.ln([(-10, -44.5), (0, -42.6), (10, -44.5)], 0, 0, w=2.5, smooth=True)
        shape(g, [(-3.4, -79), (3.4, -79), (3.6, -75), (0, -71), (-3.6, -75)], PIEL, 3)
        for s in (-1, 1): shape(g, [(s * 4.2, -77.2), (s * 6.4, -74.4), (s * 3.6, -70.8), (s * .4, -72.2)], CAM, 3)
        g.ln([(0, -71.5), (0, -64.5)], 0, 0, w=3); [(c.new_path(), c.arc(1.1, yy, .45, 0, 6.3), c.set_source_rgba(1, 1, 1, g.a), c.fill()) for yy in (-69.4, -66.4)]
        # cabeza: pelo corto y oscuro, entradas suaves
        for s in (-1, 1): shape(g, [(s * 8.2, -90.6), (s * 10, -91), (s * 9.9, -87.4), (s * 8.3, -86)], PIEL, 3)
        shape(g, [(-9.1, -89.5), (-9.3, -97), (-6.4, -101.8), (0, -103.4), (6.6, -102), (9.4, -97), (9.1, -89.5)], PELO, 3)
        shape(g, [(-7.4, -96), (-4.6, -98.6), (0, -97.4), (4.8, -98.6), (7.5, -96), (8.6, -88.6), (6.4, -80.4), (0, -77.2), (-6.4, -80.4), (-8.6, -88.6)], PIEL)
        c.set_line_cap(1); bl = .15 if (g.T * .37 + x * .013) % 1 > .965 else 1
        for ex in (-3.2, 3.6): c.save(); c.translate(ex + look * 1.5, -89.4); c.scale(1, bl); c.new_path(); c.arc(0, 0, 1.05, 0, 6.3); c.set_source_rgba(*NAVY, g.a); c.fill(); c.restore()
        c.set_source_rgba(*PELO, g.a); c.set_line_width(1.3); c.move_to(-5.2 + look, -92.3); c.line_to(-1.7 + look, -92.6); c.move_to(2 + look, -92.6); c.line_to(5.5 + look, -92.3); c.stroke()
        c.set_source_rgba(*hx("#B98660"), g.a); c.set_line_width(.9); c.move_to(.3 + look, -89.6); c.line_to(1.4 + look, -86.4); c.line_to(-.2 + look, -86.1); c.stroke()
        m = face * 1.7; c.set_source_rgba(*NAVY, g.a); c.set_line_width(1.1); c.move_to(-3 + look, -82.8 - m * .32); c.curve_to(-1.4 + look, -82.8 + m, 1.9 + look, -82.8 + m, 3.4 + look, -82.8 - m * .32); c.stroke()
        if hold: hold(g, ra)
        _brazo(g, (9.6, -70.5), e(ra, 1), ra)
        for q in (la, ra): c.new_path(); c.arc(q[0], q[1], 2.8, 0, 6.3); c.set_source_rgba(*PIEL, g.a); c.fill_preserve(); c.set_source_rgba(*g.ink, g.a); c.set_line_width(4 / g.k); c.stroke()
def marca(g, x, y, r, at=0):
    """marcador de mapa con una casita (sin foto)"""
    p = eo(P(g.t, at, .45))
    if p <= 0: return
    yy = y - (1 - p) * 260; cy = yy - r * 1.62 + 5 * math.sin(g.T * 2.2); c = g.c
    c.new_path(); c.arc(x, y, r * .34, 0, 6.3); c.set_source_rgba(*NAVY, .22 * p); c.fill(); c.move_to(x - r * .82, cy + r * .62); c.line_to(x, yy); c.line_to(x + r * .82, cy + r * .62); c.close_path(); c.set_source_rgba(*OR, p * g.a); c.fill()
    for k, q in ((1.09, OR), (.86, WH)): c.new_path(); c.arc(x, cy, r * k, 0, 6.3); c.set_source_rgba(*q, p * g.a); c.fill()
    with g.at(x, cy + r * .44, r / 105, 0, p): g.ln([(-46, 0), (-46, -46), (0, -88), (46, -46), (46, 0)], 0, 0, close=True, c=AZ, w=9, fill=CEL); g.re(-13, -34, 26, 34, 0, 0, c=AZ, w=6, fill=OR)
def saluda(g, v=6): return (22, -94) if math.sin(g.t * v) > 0 else (18, -98)
