# Escenas del video de Permiso de Edificación y Recepción Final (los tiempos salen de words.json)
import unicodedata
from obj import *
WR = json.load(open("words.json"))
def nz(s): s = unicodedata.normalize("NFD", s.lower()); return re.sub(r"[^a-z0-9]", "", s)
_N = [nz(w[3]) for w in WR]
def Q(ph, blk=None, end=False, d=0):
    q = [nz(x) for x in ph.split()]
    for i in range(len(_N) - len(q) + 1):
        if _N[i:i + len(q)] == q and (blk is None or WR[i][0] == str(blk)): return (WR[i + len(q) - 1][2] if end else WR[i][1]) + d
    raise KeyError(ph)
SC = []; PORT = [None, None]
def sc(start, paper=False, tr="push", lead=.25, night=0):
    def d(f): SC.append([start - lead, f, paper, tr, night]); return f
    return d
def zoom(g, z, x, y): return g.at(x * (1 - z), y * (1 - z), z)
def ap(g, at, d=.35): return eo(P(g.t, at, d))
NAR = hx("#FF8A33")
# ================= 1 GANCHO
@sc(0, tr="cut", lead=1, night=1)
def a1(g, s, e):
    n = Q("Casi siempre de noche"); k = eio(P(g.t, n, e - n + .3)); z = 1 + .5 * k
    g.title("Una conversación que se repite|en *muchas casas de Chile*", .2, 165, 74, out=n - .1); g.title("Casi siempre, *de noche*", n + .1, 165, 80)
    with zoom(g, z, 1010, 690):
        estrellas(g); luna(g, 1560, 330, 54); ground(g, GY, -300, 2300, at=-2)
        for i, (x, zz) in enumerate(((-30, .82), (330, .95), (1290, .95), (1610, .8))): house(g, x, GY, zz, -2, lit=.55 if i % 2 else .1, smk=False)
        tree(g, 745, GY, 190, -2); house(g, 800, GY, 1.4, -2, lit=1)
def cocina(g, s, triste=0, brazo=0, sheet=False, papel=None):
    glow(g, 860, 470, 620, .34); ground(g, GY, at=s - 2)
    g.re(150, 300, 250, 210, s - 2, .1, fill=hx("#0E1C36")); g.ln([(275, 300), (275, 510)], s - 2, .1, w=5); g.ln([(150, 405), (400, 405)], s - 2, .1, w=5); luna(g, 335, 352, 26)
    g.re(1180, 300, 210, 130, s - 2, .1, fill=g.wall); g.ln([(1285, 300), (1285, 430)], s - 2, .1, w=5)
    refri(g, 1610, GY, 1.05, s - 2, sheet=sheet, papel=papel)
    sentado(g, 560, GY, 400, "w", face=-.5 * triste + .3, ra=(30, -56), la=(20, -56)); sentado(g, 1160, GY, 410, "m", flip=True, face=-.5 * triste + .3, ra=(30, -56), la=(20, -56))
    mesa(g, 640, 1085, GY, 196, s - 2); taza(g, 770, GY - 219, .95); taza(g, 965, GY - 219, .95); lampara(g, 862, 300, 1)
@sc(Q("en la mesa de la cocina"), night=1)
def a2(g, s, e):
    n = Q("cuando los niños"); b = Q("Nos está faltando espacio", 1)
    g.title("Cuando los niños *ya se durmieron*", n - .05, 170, 74, out=b - .25)
    with zoom(g, 1 + .06 * P(g.t, s, e - s), 860, 620):
        cocina(g, s, .9)
        g.bub(170, 190, 680, 130, ["“Nos está faltando espacio”"], b, (600, 395), 46) if g.t > b - .1 else 0
@sc(Q("Viene una guagua en camino"), paper=True)
def a3(g, s, e):
    p = Q("O los papás se vienen", 1); o = Q("O alguien lleva un año"); c = Q("la mesa del comedor", 1)
    g.title("Viene *una guagua* en camino", s + .15, out=p - .2); g.title("Los papás se vienen *del sur*", p, out=o - .2); g.title("Un año trabajando *en el comedor*", o)
    ground(g, GY, at=s)
    if g.t > s:
        with pop(g, 330, GY, s + .2): cuna(g, 0, 0, 1.25, s + .2, con=False); g.note("ya viene…", 0, -270, 62, s + .7)
        who(g, 545, GY, 350, "w", s + .3, face=1.4, la=(3, -50), ra=(8, -52), flip=True)
    if g.t > p - .1:
        who(g, 860, GY, 330, "o", p, face=1.3, ra=(15, -44)); abuela(g, 1010, GY, 305, p + .15, face=1.3, ra=(20, -90)); maleta(g, 770, GY, 1.05); maleta(g, 1105, GY, .85, MID)
    if g.t > o - .1:
        with g.at(0, 0, 1, 0, ap(g, o)):
            sentado(g, 1370, GY, 340, "m", face=-.5, ra=(32, -56), la=(28, -56)); mesa(g, 1435, 1810, GY, 170); notebook(g, 1540, GY - 194, .95); taza(g, 1660, GY - 192, .8); taza(g, 1735, GY - 192, .8)
@sc(Q("Y entonces aparece la pregunta"), night=1)
def a4(g, s, e):
    y = Q("Ya", 1); q = Q("Y por dónde empezamos")
    g.title("Y aparece *la pregunta*", s + .2, 170, 80, out=y - .3)
    with zoom(g, 1.06 + .06 * P(g.t, s, e - s), 860, 620):
        cocina(g, s, 1.2)
        if y - .1 < g.t < q - .1: g.bub(1010, 200, 190, 120, ["Ya."], y - .05, (1125, 392), 54)
        if g.t >= q - .1: g.bub(720, 190, 760, 140, ["¿Y por dónde empezamos?"], q - .1, (1125, 392), 50, hl=0)
@sc(Q("Si usted está en esa pregunta"))
def a5(g, s, e):
    m = Q("En unos minutos"); d = Q("desde esa conversación"); h = Q("hasta su obra terminada")
    g.title("Quédese *conmigo*", Q("quédese conmigo") - .1, 165, 90, out=m - .15); g.title("Le muestro *la ruta completa*", m, 165, 80)
    camino(g, s + .3, h - s)
    g.num("A", 250, 735, s + .3, 66, OR); g.tx("La conversación", 330, 855, 46, WH, at=d)
    g.num("B", 1640, 420, h - .3, 66, GREEN); g.tx("Obra en regla", 1640, 545, 50, WH, at=h + .2)
    if g.t > h - .2:
        with pop(g, 1470, 860, h): house(g, 0, 0, .85, h, d=.5)
    mesa(g, 130, 330, 640, 84, s + .2); taza(g, 200, 534, .6); taza(g, 262, 534, .6)
# ================= 2 PROBLEMA
@sc(Q("A usted no le faltan ganas"), paper=True)
def b1(g, s, e):
    r = Q("Le falta la ruta")
    g.title("No le faltan *ganas*", s + .15, out=r - .1); g.title("Le falta *la ruta*", r, 150, 90)
    ground(g, GY, at=s); who(g, 560, GY, 420, "w", s, face=.3 if g.t > r else 1.3, ra=(12, -80) if g.t > r else (22, -96), la=(-15, -46) if g.t > r else (-22, -96)); hoja(g, 745, 470, .5, .1, s + .4)
    with g.at(1260, GY):
        g.ln([(0, 0), (0, -470)], s + .3, .4, w=14)
        for i, (y, f) in enumerate(((-430, 1), (-330, -1), (-230, 1))):
            p = ap(g, r + i * .12)
            if p > 0:
                with g.at(0, y, p, .03 * f): g.ln([(-30 * f, -36), (230 * f, -36), (280 * f, 0), (230 * f, 36), (-30 * f, 36)], 0, 0, close=True, fill=OR, c=AZ, w=6); g.tx("?", 110 * f, 24, 70, WH)
@sc(Q("El vecino le dice"))
def b2(g, s, e):
    p = Q("Un pariente"); i = Q("En internet"); 
    g.title("Todos le dicen *algo distinto*", s + .2, 150, 76)
    ground(g, GY, at=s); who(g, 960, GY, 330, "w", s - 1, face=-.9, look=math.sin(g.t * 2) * .9, la=(-9, -88), ra=(9, -88))
    who(g, 290, GY, 370, "b", s + .1, face=.9, ra=(24, -62)); g.bub(90, 215, 500, 150, ["“Hable con", "un maestro”"], s + .5, (300, 415), 44)
    who(g, 1590, GY, 370, "o", p, flip=True, face=.9, ra=(24, -62))
    if g.t > p: g.bub(1300, 215, 540, 150, ["“Parta por la", "municipalidad”"], p + .3, (1580, 415), 44)
    if g.t > i:
        with pop(g, 960, 322, i):
            g.sh(-265, -112, 530, 226, 18); g.rr(-265, -112, 530, 226, 18, WH, 1, AZ, 5); g.rr(-265, -112, 530, 42, 18, MID)
            for k in range(3): g.c.new_path(); g.c.arc(-238 + k * 26, -91, 7, 0, 6.3); g.c.set_source_rgba(1, 1, 1, g.a); g.c.fill()
            for k, l in enumerate(("“Sí se puede”", "“No se puede”", "“Depende…”")): g.tx(l, 0, -20 + k * 52, 44, (GREEN, RED, OR)[k], at=i + .4 + k * .45)
def tres(g, ts, on=None, y=520):
    for i, (t, l, sub) in enumerate(zip(ts, ("¿Se puede?", "¿Cómo quedaría?", "¿Cuánto cuesta?"), ("su terreno", "el diseño", "la plata"))):
        p = ap(g, t)
        if p <= 0: continue
        with g.at(350 + i * 610, y, p, 0, p):
            pa, ik, wa = g.paper, g.ink, g.wall; g.paper = True; g.ink = AZ; g.wall = WH
            g.sh(-270, -260, 540, 520, 26); g.rr(-270, -260, 540, 520, 26, WH, 1, OR, 9)
            if i == 0:
                g.ln([(-190, 60), (190, 60)], t, .3, w=7)
                for a in (-150, 150): g.ln([(a, 60), (a, 0)], t + .1, .2, c=OR, w=10)
                g.ln([(-150, 18), (150, 18)], t + .2, .2, c=OR, w=4); g.ln([(-110, 54), (-110, -90), (110, -90), (110, 54)], t + .3, .4, c=AZ, w=6, dash=(14, 12)); g.ln([(-140, -86), (0, -180), (140, -86)], t + .5, .3, c=AZ, w=6, dash=(14, 12))
            if i == 1: planta(g, -10, -70, .52, t + .1, .5)
            if i == 2:
                for a, b in ((-120, 40), (0, 40), (120, 40), (-60, -56), (60, -56), (0, -152)): coin(g, a, b, 46, t + .1 + (40 - b) * .001 + (a + 120) * .0008)
            g.tx(l, 0, 172, 54, NAVY); g.tx(sub, 0, 224, 38, GRIS, f="Inter SemiBold")
            if on and i < len(on) and on[i] is not None: g.tick(225, -215, on[i], 52, GREEN)
            g.paper, g.ink, g.wall = pa, ik, wa
@sc(Q("Y nadie le contesta"), tr="up")
def b3(g, s, e):
    g.title("Las *tres preguntas* que importan", Q("las tres preguntas") - .1, 165, 76)
    tres(g, [Q("Se puede", 2) - .15, Q("Cómo quedaría", 2) - .15, Q("Y cuánto va a costar", 2) - .15])
# ================= 3 HISTORIA
@sc(Q("Piense en una familia"), paper=True)
def c1(g, s, e):
    n = Q("Dos niños en una pieza"); v = Q("y viene el tercero")
    g.title("Piense en *una familia*", s + .15, out=n - .15); g.title("Dos niños en *una pieza*…", n, out=v - .15); g.title("…y viene *el tercero*", v)
    g.re(330, 240, 720, GY - 240, s, .6, fill=CEL, w=8); g.re(820, 320, 150, 130, s + .4, .3, fill=WARM); g.ln([(895, 320), (895, 450)], s + .5, .2, w=4); ground(g, GY, at=s)
    with g.at(560, GY):
        for y in (0, -220): g.re(-170, -96 + y, 350, 46, s + .4, .4, fill=WH); g.re(-60, -106 + y, 246, 58, s + .5, .3, fill=OR if y else MID); g.re(-160, -122 + y, 84, 30, s + .5, .2, fill=WARM)
        for x in (-180, 188): g.ln([(x, 0), (x, -350)], s + .3, .4, w=9)
    who(g, 830, GY, 235, "k", n, la=(-20, -90), ra=(15, -46)); who(g, 950, GY, 190, "k", n + .15, flip=True, face=1.3)
    who(g, 1240, GY, 400, "m", s + .3, face=1.2, ra=(26, -60)); who(g, 1430, GY, 385, "w", s + .4, flip=True, face=1.4, la=(3, -50), ra=(9, -52))
    if g.t > v - .1:
        with pop(g, 1690, GY, v): cuna(g, 0, 0, 1.05, v, con=False); g.tx("3", 0, -215, 110, OR)
@sc(Q("El papá trabaja desde la casa"))
def c2(g, s, e):
    c = Q("con el computador")
    g.title("La oficina de papá: *el comedor*", s + .2)
    glow(g, 960, 520, 620, .22); ground(g, GY, at=s); lampara(g, 1000, 300, .95)
    sentado(g, 640, GY, 440, "m", face=-.4, ra=(32, -57), la=(28, -57)); mesa(g, 730, 1400, GY, 212, s - .2)
    notebook(g, 860, GY - 236, 1.25)
    for i, x in enumerate((1010, 1110, 1290)):
        if g.t > c: 
            with pop(g, x, GY - 235, c + .2 + i * .15): taza(g, 0, 0, 1.05)
    with g.at(1200, GY - 236): g.el(0, -8, 52, c + .4, .3, ry=12, fill=WH, w=5); g.el(-10, -24, 24, c + .5, .2, ry=14, fill=WARM, w=4); g.el(18, -24, 22, c + .55, .2, ry=13, fill=WARM, w=4)
    who(g, 1530, GY, 235, "k", s + .3, flip=True, la=(-20, -92), ra=(20, -92)); who(g, 300, GY, 200, "k", s + .4, walk=g.t * 7, face=1.3)
@sc(Q("Un domingo dibujan"), paper=True)
def c3(g, s, e):
    l = Q("Queda linda")
    g.title("Un domingo, dibujan *la ampliación*", s + .15, z=72, out=l - .15); g.title("Queda *linda*", l, 150, 90)
    with zoom(g, 1 + .05 * P(g.t, s, e - s), 960, 540):
        hoja(g, 960, 545, 1.6, -.03, s - .3, dib=s + .5)
        u = P(g.t, s + .5, 2.5); x = 960 + (-90 + 230 * u) * 1.6 + 30 * math.sin(g.t * 7); y = 545 + 50 * math.cos(g.t * 5.3)
        if g.t < l: pencil(g, x, y, 1.15, .5)
        who(g, 380, 830, 430, "w", s, face=1.3, ra=(24, -62)); who(g, 1560, 830, 440, "m", s + .1, flip=True, face=1.3, ra=(24, -62))
@sc(Q("La pegan en el refrigerador"))
def c4(g, s, e):
    m = Q("Pasa un mes"); a = Q("Pasa un año"); c = Q("La guagua ya camina"); h = Q("la hoja sigue ahí"); u = P(g.t, m, h - m)
    g.title("La pegan en *el refrigerador*", s + .15, out=m - .2); g.title("Pasa *un mes*", m, 150, 90, out=a - .15); g.title("Pasa *un año*", a, 150, 90, out=c - .15); g.title("La guagua *ya camina*", c, out=h - .15); g.title("Y la hoja *sigue ahí*", h, 150, 90)
    k = eio(P(g.t, h - .2, .9))
    with zoom(g, 1 + .12 * k, 1000, 250):
        ground(g, GY, at=s); refri(g, 960, GY, 1.2, s - 1, sheet=True, papel=mix(WH, hx("#F3E3BE"), u))
        if g.t > m - .1:
            i = int(cl((g.t - m) / (c - m)) * 11.99); f = (cl((g.t - m) / (c - m)) * 12) % 1; ms = ("ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPT.", "OCTUBRE", "NOV.", "DIC.")
            cal(g, 440, 470, 1.2, m - .1, ms[i], str(i + 1), "mes" if i == 0 else "meses")
        if g.t < c - .3: who(g, 1290, GY, 390, "w", s, flip=True, face=1.2, ra=(26, -78) if g.t < m else (15, -46))
        if g.t > c - .2:
            w = eio(P(g.t, c - .1, 2)); who(g, lerp(1750, 1330, w), GY, 170, "k", c - .2, flip=True, walk=g.t * 8 if w < 1 else 0, face=1.4, la=(-20, -86), ra=(20, -86))
@sc(Q("No es flojera"), paper=True)
def c5(g, s, e):
    t = Q("no sabe si el terreno"); l = Q("No sabe si la pieza nueva"); c = Q("Y no sabe cuánto cuesta")
    g.title("*No es* flojera", s + .1, 150, 88, out=t - .3); g.title("Hay cosas que esa hoja *no sabe*", t - .2, z=74)
    hoja(g, 960, 560, 1.45, -.02, s - .3)
    for x, y, a, l1, l2 in ((370, 470, t, "¿El terreno", "lo permite?"), (1560, 400, l, "¿Le quita la luz", "al living?"), (1560, 700, c, "¿Cuánto", "cuesta?")):
        if g.t > a - .1:
            with pop(g, x, y, a): g.sh(-235, -100, 470, 200, 24); g.rr(-235, -100, 470, 200, 24, NAVY); g.tx(l1, 0, -14, 50, WH); g.tx(l2, 0, 50, 50, NAR)
            g.ln([(x + (240 if x < 900 else -240), y), (760 if x < 900 else 1165, 560 + (y - 560) * .4)], a + .1, .3, c=OR, w=7)
def consulta(g, x, s, n=1):
    g.re(x - 300, 270, 600, GY - 270, s, .4, fill=g.wall, w=7); g.re(x + 90, 330, 150, 130, s + .2, .3, fill=WARM, w=5); sillon(g, x + 20, GY, 1.05, s + .1)
    g.tx("CONSULTA DENTAL", x - 10, 312, 36, WARM, at=s + .3) if 0 else 0
@sc(Q("Y esto no pasa solo en las casas"))
def c6(g, s, e):
    d = Q("Le pasa a la dentista"); m = Q("Al dueño de un local"); c = Q("Al que encontró el lugar"); k = eio(P(g.t, m - .4, 1)) + eio(P(g.t, c - .4, 1))
    g.title("No pasa *solo en las casas*", s + .15, out=d - .15); g.title("La dentista que necesita *otra consulta*", d, z=70, out=m - .2); g.title("El local que ya no tiene *dónde guardar*", m, z=70, out=c - .2); g.title("El lugar perfecto *para un café*", c, z=76)
    with g.at(-1920 * k, 0):
        ground(g, GY, -100, 6000, at=s - .5)
        consulta(g, 960, s); who(g, 1165, GY, 390, "w", s + .2, flip=True, face=.4, ra=(14, -78))
        if g.t > d:
            for i in range(3): sentado(g, 1400 + i * 150, GY, 300, "obm"[i], flip=True, face=-.3, la=(18, -50), ra=(22, -50))
        local(g, 2420, GY, 2.0, s - 1, "ALMACÉN", MID); who(g, 3440, GY, 380, "o", s, flip=True, face=-.8, la=(-9, -88), ra=(9, -88))
        for i, (x, y) in enumerate(((3560, GY), (3680, GY), (3620, GY - 75))): cajas(g, x, y, .95) if i < 2 else 0
        cajas(g, 2300, GY, 1.1)
        local(g, 4360, GY, 2.0, s - 1, "CAFÉ", OR); who(g, 5400, GY, 385, "m", s, flip=True, face=1.4, la=(-15, -46), ra=(22, -92)); tree(g, 5600, GY, 230, s - 1); mesa(g, 4090, 4270, GY, 110); taza(g, 4180, GY - 134, 1)
@sc(Q("Cambia el proyecto"), paper=True)
def c7(g, s, e):
    p = Q("por dónde se empieza", 3)
    g.title("Cambia el proyecto…", s + .15, 150, 76, out=p - .2)
    ground(g, GY, at=s); house(g, 130, GY, .95, s, ext=s + .2); local(g, 700, GY, .95, s + .1, "ALMACÉN", MID); local(g, 1330, GY, .95, s + .2, "CAFÉ", OR)
    g.note("la pregunta es la misma", 960, 330, 76, Q("pero la pregunta", 3)) if g.t < p - .1 else 0
    g.title("¿Por dónde *se empieza*?", p - .05, 330, 130)
# ================= 4 SOLUCIÓN
@sc(Q("Se empieza por el diseño"))
def d1(g, s, e):
    a = Q("Antes del maestro"); b = Q("antes de los materiales"); c = Q("antes de la municipalidad", 4); k = eio(P(g.t, a - .5, .8))
    g.title("Se empieza por *el diseño*", s + .15, 165, 92)
    glow(g, 960 - 470 * k, 540, 520, .25)
    with g.at(960 - 470 * k, 560, 1 - .12 * k):
        lamina(g, 0, 0, 900, 560, s - .1, -.02)
        with g.at(0, 0, 1, -.02): planta(g, -20, 0, 1.05, s + .2, .9)
        if g.t < a: pencil(g, 60 + 260 * math.sin(g.t * 2.3), 40 + 130 * math.cos(g.t * 3.1), 1.3, .5)
    for i, (t, l) in enumerate(((a, "el maestro"), (b, "los materiales"), (c, "la municipalidad"))):
        p = ap(g, t)
        if p > 0:
            with g.at(1130 + (1 - p) * 60, 400 + i * 170, 1, 0, p):
                g.tx("antes de" if i != 0 else "antes que", 0, -36, 38, ORL, "l", "Inter SemiBold"); g.tx(l, 0, 34, 76, WH, "l")
@sc(Q("Y desde ahí hay un camino"), paper=True, tr="up")
def d2(g, s, e):
    n = Q("Eso es lo que hago", 4); p = Q("Permiso de Edificación", 4); r = Q("Recepción Final", 4)
    g.title("Un camino, *con un orden*", s + .15, out=n - .1); g.title("Mi servicio:", n, 150, 70, out=p - .1); g.title("*Permiso de Edificación* y *Recepción Final*", p - .05, z=70)
    if g.t < n + .3:
        with g.at(0, 0, 1, 0, 1 - P(g.t, n, .3)):
            camino(g, s, 1.6)
            for i, (x, y) in enumerate(((560, 668), (930, 484), (1300, 640))): g.num(i + 1, x, y, s + .4 + i * .3, 54, OR)
    if g.t > n:
        ground(g, GY, at=n); house(g, 725, GY, 1.35, n, lit=1, smk=False)
        doc(g, 370, 510, 380, 480, p - .1, ("PERMISO DE", "EDIFICACIÓN"), rot=-.05, seal=p + .8, z=38); doc(g, 1550, 510, 380, 480, r - .1, ("RECEPCIÓN", "FINAL"), rot=.05, seal=r + .6, z=40)
@sc(Q("acompañarlo por toda esta ruta"))
def d3(g, s, e):
    c = Q("con el diseño incluido")
    g.title("Lo acompaño *toda la ruta*", s + .15, out=c - .15); g.title("Con el diseño *incluido*", c, 150, 86)
    u = P(g.t, s, e - s); ground(g, GY, at=s - .3); x = lerp(330, 760, u)
    tree(g, 150, GY, 210, s); obra(g, 1010, GY, .85) if 0 else 0; house(g, 1330, GY, 1.4, s, ext=None)
    who(g, x, GY, 390, "w", s, walk=g.t * 5, face=1.3); who(g, x + 190, GY, 410, "m", s, walk=g.t * 5 + 1.4, face=1.3, ra=(24, -62)); plano(g, x + 395, GY - 250, .8, -.05)
    if g.t > c: sello(g, "TODO EN UN MISMO PRESUPUESTO", 960, 275, lerp(70, 50, ap(g, Q("en el mismo presupuesto"))), OR, -.02) if g.t > Q("en el mismo presupuesto") else 0
@sc(Q("Traiga su idea como la tenga"), paper=True)
def d4(g, s, e):
    T = [Q("en una servilleta"), Q("en un SketchUp"), Q("en un plano sin medidas"), Q("una imagen hecha")]
    g.title("Traiga su idea *como la tenga*", s + .15, 160, 80)
    for i, (t, l) in enumerate(zip(T, ("Una servilleta", "Un SketchUp", "Un plano sin medidas", "Una imagen con IA"))):
        if g.t < t - .1: continue
        with pop(g, 265 + i * 463, 520, t - .1, 1, (-.03, .02, -.02, .03)[i]):
            if i == 0:
                shape(g, [(-190, -180), (0, -192), (190, -180), (198, 0), (190, 180), (0, 190), (-190, 180), (-198, 0)], hx("#FFFDF7"), 5); g.ln([(-150, -150), (150, -150), (150, 150), (-150, 150)], 0, 0, close=True, c=hx("#D8E4F2"), w=5)
                g.ln([(-90, 80), (-90, -20), (30, -20), (30, 80)], t, .4, close=True, c=AZ, w=7, amp=4); g.ln([(-104, -18), (-30, -90), (46, -18)], t + .2, .3, close=True, c=AZ, w=7, amp=4); g.ln([(32, 80), (32, 10), (116, 10), (116, 80)], t + .4, .4, c=OR, w=8, amp=4)
            else: g.sh(-200, -190, 400, 380, 14); g.rr(-200, -190, 400, 380, 14, WH, 1, AZ, 5)
            if i == 1:
                A, B, C, D = (-110, 70), (40, 120), (150, 50), (0, 6); u = lambda q, h=110: (q[0], q[1] - h)
                for q, f in (((A, B, u(B), u(A)), hx("#E9EEF5")), ((B, C, u(C), u(B)), hx("#CBD9EA"))): g.ln(q, t, .4, close=True, fill=f, w=6, c=AZ)
                R1, R2 = (-35, -80), (75, -138); g.ln([u(A), R1, R2, u(D)], t + .2, .3, close=True, fill=OR, w=6, c=AZ); g.ln([u(B), R1, R2, u(C)], t + .3, .3, close=True, fill=ORL, w=6, c=AZ); g.ln([u(A), u(B), R1], t + .3, .3, close=True, fill=WH, w=6, c=AZ)
            if i == 2: planta(g, -10, -6, .52, t, .5); g.tx("?", 0, 168, 54, OR)
            if i == 3:
                g.rr(-180, -170, 360, 340, 10, hx("#BFD9F2")); g.rr(-180, 60, 360, 110, 10, hx("#A9CF8E")); house(g, -120, 90, .72, t, d=.4, smk=False); 
                for a, b, r in ((120, -120, 30), (150, -80, 16), (88, -84, 13)): g.ln([(a, b - r), (a + r * .25, b - r * .25), (a + r, b), (a + r * .25, b + r * .25), (a, b + r), (a - r * .25, b + r * .25), (a - r, b), (a - r * .25, b - r * .25)], t + .4, .2, close=True, fill=OR, w=.1, c=OR)
        g.tx(l, 265 + i * 463, 795, 40, NAVY, at=t)
@sc(Q("Todo eso me sirve"))
def d5(g, s, e):
    d = Q("Después yo lo diseño completo"); m = Q("con medidas reales"); n = Q("con lo que la norma permite")
    g.title("Así entiendo *lo que usted quiere*", s + .15, z=74, out=d - .15); g.title("Después *lo diseño completo*", d, z=80)
    k = eio(P(g.t, d - .4, .8)); ground(g, GY + 40, at=s)
    if k < 1:
        with g.at(-900 * k, 0, 1, 0, 1 - k):
            who(g, 420, GY + 40, 440, "w", s, face=1.3, ra=(26, -66), la=(-15, -46)); hoja(g, 640, 500, .62, .06, s); g.bub(760, 250, 560, 150, ["“Quiero una pieza más", "y una oficina”"], s + .3, (500, 430), 44)
            foto(g, PORT[0], 1530, 560, 150, s + .2)
    if k > 0:
        with g.at(0, (1 - k) * 700):
            lamina(g, 770, 545, 1040, 620, d - .4); planta(g, 760, 520, 1.12, d, .9, medidas=m)
            g.tick(1385, 400, m, 36, GREEN); g.tx("Medidas reales", 1440, 418, 44, WH, "l", at=m); g.tick(1385, 520, n, 36, GREEN); g.tx("Cumple", 1440, 516, 44, WH, "l", at=n); g.tx("la norma", 1440, 568, 44, WH, "l", at=n)
@sc(Q("Y así llegamos a su obra en regla"), tr="up")
def d6(g, s, e):
    p = Q("con su Permiso de Edificación", 4); r = Q("con su Recepción Final", 4)
    g.title("Del diseño *a su obra en regla*", s + .15)
    ground(g, GY, at=s - .5); tree(g, 150, GY, 220, s - .5); house(g, 600, GY, 1.7, s - .4, lit=1)
    who(g, 1330, GY, 330, "w", s, face=1.4, la=(-20, -98), ra=(20, -98)); who(g, 1480, GY, 350, "m", s + .1, face=1.4); who(g, 1600, GY, 200, "k", s + .2, face=1.4, la=(-20, -95), ra=(20, -95))
    for t, x, y, l, c, ro in ((p, 400, 330, "Permiso", MID, -.06), (r, 1400, 330, "Recepción Final", GREEN, .05)):
        if g.t > t:
            with pop(g, x, y, t): sello(g, l, 0, 0, 58, c, ro)
# ================= 5 AUTORIDAD
@sc(Q("Hola soy Patricio"), paper=True)
def e1(g, s, e):
    u = Q("arquitecto de la Universidad", 5)
    foto(g, PORT[0], 320, 440, 130, s + .15)
    g.tx("Patricio Becar Elissegaray", 510, 410, 76, NAVY, "l", at=s + .35); g.tx("Arquitecto, Universidad de Chile", 510, 492, 52, AZ, "l", "Inter SemiBold", at=u); g.tx("desde el año 1999", 510, 566, 52, OR, "l", at=Q("desde el año"))
    ground(g, GY, at=s + .2); house(g, 1000, GY, .7, s + .5, d=.7); house(g, 1480, GY, .55, s + .7, ext=s + 1.2, ok=1, d=.7, smk=False)
    for x, h in ((900, 150), (1400, 120), (1770, 170)): tree(g, x, GY, h, s + .9)
    g.ln([(250, GY - 6), (560, GY - 6), (250, GY - 150)], s + .6, .6, close=True, w=7, fill=CEL); pencil(g, 660, GY - 4, .85, .75)
@sc(Q("Trabajé en las Direcciones"))
def e2(g, s, e):
    T = [Q("Peñalolén"), Q("Santiago", 5), Q("La Florida")]
    g.title("Trabajé en las *Direcciones de Obras*", s + .15, z=72)
    ground(g, GY, at=s - .3); who(g, 1330, GY - 20, 420, "f", s - .2, face=1.2, ra=(26, -52), la=(-26, -52), tie=True)
    g.rr(960, GY - 210, 760, 210, 10, g.wall, 1, g.ink, 6); g.rr(930, GY - 236, 820, 34, 8, g.wall, 1, g.ink, 6); g.rr(1050, GY - 150, 580, 88, 10, WH, 1, None); g.tx("DIRECCIÓN DE OBRAS", 1340, GY - 90, 48, NAVY)
    for i in range(3): carpeta(g, 1590, GY - 262 - i * 34, .62, (i - 1) * .04, "")
    foto(g, PORT[0], 300, 340, 88, s + .1)
    for i, (t, l) in enumerate(zip(T, ("Peñalolén", "Santiago", "La Florida"))): g.tick(220, 540 + i * 96, t, 32, OR); g.tx(l, 285, 560 + i * 96, 62, WH, "l", at=t)
@sc(Q("Es decir conozco esa ruta"), paper=True)
def e3(g, s, e):
    d = Q("desde la mesa donde"); r = Q("y desde el escritorio")
    g.title("Conozco la ruta *por los dos lados*", s + .15, z=76)
    ground(g, GY, at=s)
    with g.at(0, 0, 1, 0, .25 + .75 * ap(g, d)):
        g.ln([(210, GY), (300, GY - 250)], s, .3, w=8); g.ln([(740, GY), (650, GY - 250)], s, .3, w=8); g.ln([(180, GY - 215), (760, GY - 300), (790, GY - 270), (210, GY - 185)], s, .4, close=True, fill=WH); plano(g, 480, GY - 345, 1.15, -.145)
        who(g, 850, GY, 400, "m", s, flip=True, face=1.2, ra=(32, -70)); g.tx("Donde se dibuja", 480, 300, 52, OR, at=d)
    g.ln([(960, 260), (960, GY)], s + .2, .5, dash=(6, 22), w=8, c=OR)
    with g.at(0, 0, 1, 0, .25 + .75 * ap(g, r)):
        who(g, 1330, GY - 10, 400, "f", s, face=1.1, tie=True, ra=(27, -58)); g.rr(1100, GY - 190, 660, 190, 10, WH, 1, AZ, 6); g.rr(1070, GY - 216, 720, 32, 8, CEL, 1, AZ, 6); carpeta(g, 1600, GY - 280, .72, .03, ""); lens(g, 1530, GY - 300, 62); g.tx("Donde se revisa", 1430, 300, 52, OR, at=r)
# ================= 6 LA RUTA
def paso(g, n, t, s): g.num(n, 190, 155, s, 62, OR); g.tx(t, 285, 180, 74, NAVY if g.paper else WH, "l", at=s + .1)
@sc(Q("Primero su necesidad"))
def f1(g, s, e):
    T = [Q("Le falta una pieza"), Q("Le falta una oficina"), Q("Otra consulta", 6)]
    paso(g, 1, "Su necesidad y su terreno", s + .15)
    ground(g, GY, at=s); who(g, 420, GY, 430, "w", s, face=.9, ra=(24, -66 + 3 * math.sin(g.t * 5))); foto(g, PORT[0], 1700, 690, 105, s + .3)
    for i, (t, l) in enumerate(zip(T, ("¿Una pieza?", "¿Una oficina?", "¿Otra consulta?"))):
        if g.t > t - .1:
            with pop(g, 760 + i * 330, 420, t - .05):
                g.sh(-150, -130, 300, 300, 24); g.rr(-150, -130, 300, 300, 24, WH); pa, ik, wa = g.paper, g.ink, g.wall; g.paper, g.ink, g.wall = True, AZ, WH
                if i == 0: cama(g, 0, 60, .62, t)
                if i == 1: mesa(g, -110, 110, 66, 80, t); notebook(g, -10, -38, .9)
                if i == 2: sillon(g, 10, 70, .5, t)
                g.paper, g.ink, g.wall = pa, ik, wa; g.tx(l, 0, 140, 38, NAVY)
    g.bub(540, 640, 420, 96, ["Me falta espacio…"], s + 1.2, (500, 590), 42) if 0 else 0
@sc(Q("Y revisamos qué permite"), paper=True)
def f2(g, s, e):
    c = Q("cuánto se puede construir"); a = Q("a qué altura"); d = Q("a qué distancia"); r = Q("Y ahí se contesta", 6); si = Q("si se puede", 6)
    g.title("¿Qué permite *su terreno*?", s + .15, out=r - .15); g.title("Primera pregunta: *¿se puede?*", r, z=76)
    ground(g, GY, at=s)
    for x in (430, 1130): g.ln([(x, GY), (x, GY - 80)], s + .1, .2, w=10, c=OR)
    g.ln([(430, GY - 60), (1130, GY - 60)], s + .2, .4, w=4, c=OR)
    house(g, 1240, GY, 1.05, s, lit=.3, smk=False); g.note("el vecino", 1420, 480, 54, d) if g.t > d else 0
    g.re(520, GY - 340, 480, 336, c, .7, c=AZ, dash=(18, 14), w=7, fill=MID, fa=.16); g.tx("m²", 760, GY - 140, 110, AZ, at=c + .3)
    if g.t > a: g.arr(470, GY - 8, 470, GY - 340, a, .4, w=10); g.arr(470, GY - 330, 470, GY - 6, a, .01, w=10) if g.t > a + .4 else 0
    if g.t > d: g.arr(1010, GY - 160, 1128, GY - 160, d, .3, w=9, h=22); g.arr(1120, GY - 160, 1006, GY - 160, d + .3, .01, w=9, h=22) if g.t > d + .3 else 0
    doc(g, 210, 540, 250, 320, s + .3, ("CIP",), rot=-.05, n=4, z=60, seal=s + 1.2)
    if g.t > si - .1:
        with pop(g, 760, 390, si): g.rr(-150, -56, 300, 112, 26, GREEN); g.tick(-90, 0, si, 34, OR) if 0 else 0; g.tx("¡Sí!", 0, 26, 76, WH)
@sc(Q("Segundo el diseño"))
def f3(g, s, e):
    h = Q("la hoja del refrigerador"); c = Q("se convierte en un proyecto"); k = eio(P(g.t, c, 1.1))
    paso(g, 2, "El diseño", s + .15); ground(g, GY + 40, at=s)
    refri(g, 330, GY + 40, 1.05, s - .5, sheet=g.t < h + .3)
    x = lerp(355, 700, eio(P(g.t, h + .3, .8)))
    if g.t > h + .3: hoja(g, x, 560, lerp(.48, .95, eio(P(g.t, h + .3, .8))), .04, 0)
    if g.t > c: g.arr(870, 560, 1010, 560, c, .4, w=16, h=40); lamina(g, 1400, 560, 740, 500, c + .1, .02); planta(g, 1385, 545, .88, c + .3, .7)
@sc(Q("Vemos por dónde entra la luz"), paper=True)
def f4(g, s, e):
    c = Q("cómo se conecta"); a = Q("qué alternativas tiene")
    g.title("Por dónde *entra la luz*", s + .1, out=c - .15); g.title("Cómo se conecta *lo nuevo*", c, out=a - .15); g.title("Qué *alternativas* tiene", a)
    k = eio(P(g.t, a - .3, .9))
    with g.at(-250 * k, 90 * k, 1 - .12 * k):
        ground(g, GY, 60, 1860, at=s); sol = (1560, 330); glow(g, *sol, 190, .9); g.el(*sol, 58, s, .3, c=OR, fill=WARM, w=8)
        for i in range(10):
            q = i * .628 + g.t * .15; g.ln([(sol[0] + 80 * math.cos(q), sol[1] + 80 * math.sin(q)), (sol[0] + 116 * math.cos(q), sol[1] + 116 * math.sin(q))], s + .2, .2, c=OR, w=8, live=True)
        house(g, 520, GY, 1.75, s - .3, ext=c - .1 if g.t > c - .2 else None, lit=.8)
        for i in range(3): g.ln([(1490 - i * 30, 390 + i * 22), (1000 - i * 60, 640 + i * 20)], s + .4 + i * .1, .5, c=OR, w=6, dash=(20, 16))
        if g.t > c: g.el(1070, GY - 100, 62, c + .7, .4, c=OR, w=9)
    if k > 0:
        for i, l in enumerate("ABC"):
            with pop(g, 1520, 360 + i * 200, a + i * .2): g.sh(-190, -84, 380, 168, 18); g.rr(-190, -84, 380, 168, 18, WH, 1, OR if i == 0 else AZ, 6); g.num(l, -130, 0, a, 38, OR if i == 0 else AZ); house(g, -40, 58, .42, 0, ext=0 if i != 1 else None, fl2=0 if i != 0 else None, ok=0, smk=False)
@sc(Q("En el plano usted puede"))
def f5(g, s, e):
    o = Q("En la obra cada cambio"); p = Q("se paga")
    g.title("En el plano, *cambiar es gratis*" if 0 else "En el plano puede *cambiar de idea*", s + .15, z=76, out=o - .15); g.title("En la obra, *cada cambio se paga*", o, z=76)
    ground(g, GY + 30, at=s); q = int((g.t - s) * 1.1) % 2
    lamina(g, 500, 540, 720, 480, s, -.02); planta(g, 480, 530, .84, s + .1, .4, ext=False)
    with g.at(480, 530, .84): g.ln([(110, 180), (330, 180), (330, -70), (110, -70)] if q else [(110, -180), (330, -180), (330, 40), (110, 40)], s, .1, w=12, c=OR, close=True, fill=OR, fa=.2)
    pencil(g, 800, 560 + 40 * math.sin(g.t * 5), 1.1, .5)
    if g.t > o - .1:
        with g.at(0, 0, 1, 0, ap(g, o)): obra(g, 1080, GY + 30, 1.35); obrero(g, 1720, GY + 30, 330, True, face=-.6, ra=(12, -72))
        for i in range(5):
            u = (g.t - p) * .9 - i * .22
            if 0 < u < 1: coin(g, 1330 + i * 70, 480 - 210 * u, 38)
@sc(Q("Ahí se contesta la segunda"), paper=True, tr="up")
def f6(g, s, e):
    c = Q("cómo quedaría construida")
    g.title("Segunda pregunta: *¿cómo quedaría?*", s + .1, z=74); ground(g, GY, at=s); tree(g, 240, GY, 220, s)
    house(g, 560, GY, 1.75, s, ext=s + .2, ok=eio(P(g.t, c, .8))); who(g, 1580, GY, 380, "w", s, flip=True, face=1.4, la=(-20, -96), ra=(20, -96)); who(g, 400, GY, 210, "k", s + .2, la=(-20, -95), ra=(20, -95))
    g.tick(1450, 330, c + .4, 60, GREEN)
@sc(Q("Tercero la plata"))
def f7(g, s, e):
    n = Q("Una obra que está en los sueños"); c = Q("no se puede cotizar"); d = Q("Una obra dibujada sí"); k = eio(P(g.t, d - .3, .7))
    paso(g, 3, "La plata, las lucas" if g.t < n - .1 else "La plata", s + .15); ground(g, GY + 20, at=s)
    if g.t < n + .2:
        for i in range(6): coin(g, 760 + i * 90, 700 - abs(math.sin(g.t * 3 + i * .7)) * 120, 46, s + .2 + i * .07)
    if n - .2 < g.t and k < 1:
        with g.at(-1000 * k, 0, 1, 0, 1 - k):
            who(g, 380, GY + 20, 400, "m", n - .2, face=.9, ra=(10, -80)); 
            for x, y, r in ((520, 480, 14), (570, 440, 22)): g.el(x, y, r, n, .2, fill=DEEP, w=5)
            nube(g, 980, 460, 1.05, n); fantasma(g, 800, 560, .95) if g.t > n else 0
            g.stamp("¿$ ?", 1230, 590, c, 90, OR, -.08)
    if k > 0:
        with g.at((1 - k) * 900, 0): lamina(g, 860, 540, 900, 520, d - .3, -.02); planta(g, 840, 520, .98, d - .2, .4, medidas=d - .2); g.stamp("$ ✓" if 0 else "SÍ SE COTIZA", 1440, 420, d + .5, 64, hx("#5BD08A"), -.06)
@sc(Q("Con los planos y especificaciones"), paper=True)
def f8(g, s, e):
    u = Q("usted le pide precio"); x = Q("exactamente lo mismo"); p = Q("peras con peras"); m = Q("manzanas con manzanas"); k = eio(P(g.t, p - .4, .7))
    g.title("Precio por *exactamente lo mismo*", u, z=76, out=p - .3); g.title("Peras con *peras*", p - .1, 150, 88, out=m - .1); g.title("Manzanas con *manzanas*", m, 150, 88)
    if k < 1:
        with g.at(0, 0, 1, 0, 1 - k):
            ground(g, GY + 20, at=s)
            for i in range(3):
                if g.t > u + i * .3: obrero(g, 420 + i * 540, GY + 20, 370, face=.9, ra=(24, -60), at=u + i * .3)
                doc(g, 610 + i * 540, 540, 190, 240, u + .4 + i * .3, ("PRESUPUESTO",), rot=.03, n=3, z=22); g.tx("$", 610 + i * 540, 560, 84, OR, at=u + .7 + i * .3) if 0 else 0
            plano(g, 220, 330, .95, -.05); g.ln([(400, 330), (1700, 330)], x, .5, c=OR, w=7, dash=(18, 14))
            for i in range(3): plano(g, 610 + i * 540, 330, .62, .02) if g.t > x else 0
    if k > 0:
        with g.at(0, 0, 1, 0, k):
            for i, y in enumerate((400, 660)):
                t = p if i == 0 else m
                if g.t > t - .15:
                    for j in range(3):
                        with pop(g, 560 + j * 400, y + (20 if i == 0 else 0), t - .1 + j * .12): (pera if i == 0 else manzana)(g, 0, 0, 1.25)
                        if j < 2: g.tx("=", 760 + j * 400, y + 40, 100, OR, at=t + .2)
@sc(Q("Esa es la tercera pregunta"))
def f9(g, s, e):
    y = Q("Y con las tres respuestas"); u = Q("usted toma la decisión")
    g.title("Tres preguntas, *tres respuestas*", s + .15, 165, 76, out=u - .15); g.title("Y usted *toma la decisión*", u, 165, 84)
    tres(g, [s - .5] * 3, [y - 1.2 if 0 else s + .3, s + .6, Q("cuánto cuesta", 6)])
@sc(Q("Cuarto el Permiso"), paper=True)
def f10(g, s, e):
    c = Q("Cuando usted dice"); h = Q("hagámoslo ya"); a = Q("ya", 6)
    paso(g, 4, "El Permiso de Edificación", s + .15); ground(g, GY, at=s)
    who(g, 700, GY, 400, "w", s, face=1.4, la=(-15, -46), ra=(22, -96) if g.t > a else (15, -46)); who(g, 900, GY, 420, "m", s + .1, face=1.4, la=(-22, -96) if g.t > h else (-15, -46), ra=(22, -96) if g.t > h else (15, -46))
    who(g, 1060, GY, 220, "k", s + .2, face=1.4, la=(-20, -95), ra=(20, -95)); hoja(g, 1380, 560, .95, .05, s + .2)
    if g.t > c: g.bub(560, 235, 560, 120, ["¡Ya, hagámoslo!"], a - .1, (890, 385), 60, fill=OR, c=WH)
@sc(Q("se desarrolla el proyecto completo"), paper=True, tr="up")
def f11(g, s, e):
    g.title("Se desarrolla *el proyecto completo*", s + .1, z=74)
    ground(g, GY, at=s); lamina(g, 860, 530, 860, 520, s - .2, -.02); planta(g, 840, 515, .94, s, .7, medidas=s + .6); who(g, 240, GY, 420, "m", s - .1, face=1.2, ra=(26, -64), la=(-15, -46))
    x = lerp(700, 1120, .5 + .5 * math.sin(g.t * 1.4)); lens(g, x, 520 + 60 * math.cos(g.t), 105, s + .5)
    for i, t in enumerate(("Planos", "Superficies", "Certificados")): g.tick(1430, 420 + i * 110, s + .8 + i * .5, 34, GREEN); g.tx(t, 1490, 438 + i * 110, 54, NAVY, "l", at=s + .8 + i * .5)
def fila(g, s, n, x0, dx, tipos="womkbawomb", h=300, y=GY, face=-.7):
    for i in range(n):
        k = tipos[i % len(tipos)]; hh = h * (.62 if k == "k" else 1) * (1 - .03 * (i % 3))
        (abuela(g, x0 + i * dx, y, hh, s + i * .06, face=face) if k == "a" else who(g, x0 + i * dx, y, hh, k, s + i * .06, face=face, look=.5))
@sc(Q("Y aquí le voy a hablar con franqueza"))
def f12(g, s, e):
    m = Q("Las municipalidades generalmente"); l = Q("son lentas"); k = eio(P(g.t, m - .3, .7))
    g.title("Se lo digo *con franqueza*", s + .15, 170, 84, out=m - .2); g.title("Las municipalidades están *atochadas*", m, z=72, out=l - .15); g.title("Y son *lentas*", l, 150, 90)
    if k < 1:
        with g.at(0, 0, 1, 0, 1 - k): glow(g, 960, 540, 420, .3); foto(g, PORT[0], 960, 560, 190, s)
    if k > 0:
        with g.at((1 - k) * 700, 0):
            ground(g, GY, at=m - .3); bank(g, 1480, GY, 1.45, m - .3, "MUNICIPALIDAD", c=OR); fila(g, m - .2, 7, 170, 128)
            for i in range(5): carpeta(g, 1130, GY - 52 - i * 62, .72, (i % 3 - 1) * .05, "") if g.t > m + .3 + i * .18 else 0
            clock(g, 860, 340, 84, l - .3, sp=.7) if g.t > l - .3 else 0
@sc(Q("Yo trabajé adentro"), paper=True)
def f13(g, s, e):
    p = Q("pero hasta el día de hoy")
    g.title("Yo trabajé *adentro* y lo entiendo", s + .15, z=76, out=p - .15); g.title("Pero me toca esperar, *igual que a todos*", p, z=70)
    ground(g, GY, at=s); clock(g, 935, 330, 88, s + .2, sp=1.5)
    for i in range(6):
        x = 260 + i * 270
        if i == 3: silla(g, x, GY, 390); foto(g, PORT[0], x + 20, GY - 210, 92, s + .2); 
        else: sentado(g, x, GY, 390, "wobkam"[i], face=-.5, la=(18, -50), ra=(24, -50), at=s + i * .05)
@sc(Q("Por eso no le voy a prometer"))
def f14(g, s, e):
    r = Q("un permiso rápido")
    g.title("No le prometo *un permiso rápido*", s + .15, z=78); ground(g, GY, at=s)
    foto(g, PORT[0], 480, 570, 135, s); u = eo(P(g.t, s + .3, .6))
    with g.at(1180, 520, 1.45 * u, .04 * math.sin(g.t * 3)): cal(g, 0, 0, 1, s + .2, "MAÑANA", "1", "día")
    g.crs(1180, 525, 430, r, hx("#FF7A70"), 26)
@sc(Q("Lo que sí depende de mí"), paper=True)
def f15(g, s, e):
    c = Q("llegue completo"); b = Q("bien hecho"); i = Q("Lo ingreso"); a = Q("quedo atento"); k = eio(P(g.t, i - .2, 1))
    g.title("Lo que *sí depende de mí*", s + .15, out=c - .3); g.title("Que llegue *completo y bien hecho*", c - .1, z=76, out=i - .15); g.title("Lo ingreso", i, 150, 86, out=a - .1); g.title("Y quedo *atento* a la respuesta", a, z=78)
    ground(g, GY, at=s); foto(g, PORT[0], 260, 620, 110, s + .1); bank(g, 1520, GY, 1.3, i - .6, "MUNICIPALIDAD", c=OR) if g.t > i - .6 else 0
    x = lerp(860, 1240, k)
    if k < 1:
        with g.at(x, 600, lerp(1.4, .7, k), 0, 1 - P(g.t, i + .5, .3)):
            for j, rr in enumerate((-.12, .02, .12)): lamina(g, (j - 1) * 60, -120, 190, 220, s + .2 + j * .15, rr)
            carpeta(g, 0, 0, 1.2, 0, "PROYECTO"); g.tick(-150, -20, c + .3, 34, GREEN); g.tick(150, -20, b + .2, 34, GREEN)
    if g.t > a:
        for j in range(3): r = 150 + j * 44 + 8 * math.sin(g.t * 5); g.c.new_path(); g.c.arc(260, 620, r, -.7, .5); g.c.set_line_width(9); g.c.set_source_rgba(*OR, ap(g, a + j * .15) * (.9 - j * .2)); g.c.stroke()
@sc(Q("Si se cumple el plazo"))
def f16(g, s, e):
    c = Q("escribo o llamo"); l = Q("llamo por teléfono")
    g.title("Si se cumple el plazo *y no contestan*…", s + .15, z=70, out=c - .15); g.title("…escribo o *llamo por teléfono*", c, z=76)
    ground(g, GY, at=s); cal(g, 420, 520, 1.5, s, "PLAZO", "✓" if 0 else "0", "días"); foto(g, PORT[0], 960, 560, 130, s + .2)
    sobre(g, 1330, 470, 1.2, c); fono(g, 1640, 590, 1.35, l) if g.t > l - .1 else 0
@sc(Q("Y si hay observaciones"), paper=True)
def f17(g, s, e):
    y = Q("yo las respondo")
    g.title("¿Hay *observaciones*?", s + .15, 150, 84, out=y - .15); g.title("*Yo las respondo*", y, 150, 92)
    ground(g, GY, at=s); who(g, 1390, GY - 20, 440, "f", s - .2, face=-.2, ra=(15, -46), la=(-34, -60), tie=True); g.rr(1110, GY - 200, 600, 200, 10, WH, 1, AZ, 6); g.rr(1080, GY - 226, 660, 34, 8, CEL, 1, AZ, 6); g.tx("DIRECCIÓN DE OBRAS", 1410, GY - 88, 42, NAVY)
    k = eio(P(g.t, y - .3, .9)); carpeta(g, lerp(1020, 700, k), 470, 1.4, -.06, ""); 
    if g.t < y: g.stamp("OBSERVADO", 1020, 510, s + .4, 58, RED, -.12)
    else: g.stamp("RESPONDIDO", 700, 510, y + .4, 54, GREEN, -.08)
    foto(g, PORT[0], 350, 560, 130, s)
@sc(Q("Usted no tiene que hacer ninguna fila"))
def f18(g, s, e):
    t = Q("Ese es mi trabajo"); v = Q("Usted no pierde su valioso")
    g.title("Usted no hace *ninguna fila*", s + .15, out=t - .1); g.title("Ese es *mi trabajo*", t, 150, 90, out=v - .1); g.title("Usted *no pierde su tiempo*", v, z=80)
    glow(g, 760, 560, 560, .3); ground(g, GY, at=s); lampara(g, 760, 320, .9)
    with g.at(740, GY): g.re(-330, -300, 660, 200, s - .2, .4, fill=MID); g.re(-300, -158, 600, 96, s - .1, .3, fill=hx("#3A78BC")); g.re(-385, -215, 88, 215, s - .1, .3, fill=MID); g.re(297, -215, 88, 215, s - .1, .3, fill=MID)
    who(g, 560, GY - 4, 400, "w", s, sit=True, face=1.4, la=(16, -52), ra=(22, -52)); who(g, 730, GY - 4, 410, "m", s + .1, sit=True, face=1.4, la=(16, -52), ra=(22, -52)); who(g, 930, GY - 158, 215, "k", s + .2, face=1.4, la=(-20, -95), ra=(20, -95))
    if g.t > t - .1: foto(g, PORT[0], 1500, 560, 130, t); carpeta(g, 1700, 660, .9, .05, "")
@sc(Q("Quinto la obra"), paper=True)
def f19(g, s, e):
    c = Q("Usted construye con quien elija"); n = Q("porque yo no hago la obra"); m = Q("Y cuando termine viene"); r = Q("la Recepción Final Es"); 
    if g.t < c - .1: paso(g, 5, "La obra y la Recepción Final", s + .15)
    g.title("Construye *con quien usted elija*", c, z=76, out=m - .15); g.title("Y al terminar, *el paso que muchos olvidan*", m, z=68, out=r - .1); g.title("*La Recepción Final*", r, 150, 90)
    ground(g, GY, at=s); k = P(g.t, m - .3, .5)
    if k < 1:
        with g.at(0, 0, 1, 0, 1 - k): obra(g, 640, GY, 1.65)
    if k > 0:
        with g.at(0, 0, 1, 0, k): house(g, 640, GY, 1.65, m - 2)
    obrero(g, 1440, GY, 390, True, face=1.2, ra=(26, -62), at=s); who(g, 330, GY, 380, "w", s + .2, face=1.2, ra=(24, -58)) 
    if g.t > r - .1: doc(g, 1560, 470, 300, 380, r - .1, ("RECEPCIÓN", "FINAL"), rot=.06, z=34, n=4)
@sc(Q("Es cuando la municipalidad certifica"))
def f20(g, s, e):
    c = Q("lo construido"); a = Q("lo que autorizó"); 
    g.title("Lo construido = *lo autorizado*", c, z=78)
    ground(g, GY, at=s); house(g, 180, GY, 1.5, s, ext=s + .2, ok=1); g.tx("=", 1010, 640, 190, NAR, at=a - .5)
    lamina(g, 1460, 550, 640, 440, a - .6, .02); planta(g, 1445, 540, .78, a - .5, .5); g.stamp("AUTORIZADO", 1500, 740, a + .5, 54, GREEN, -.06) if 0 else 0
    g.tick(1010, 380, a + .5, 62, GREEN)
@sc(Q("Sin ella la ley"), night=1)
def f21(g, s, e):
    n = Q("ni darle uso"); c = Q("sea una casa"); b = Q("o un negocio", 6); k = eio(P(g.t, b - .3, .8))
    g.title("Sin Recepción Final, *no se puede habitar*", s + .15, z=68, out=n - .1); g.title("*Ni darle uso*: casa o negocio", n, z=74)
    estrellas(g); luna(g, 1700, 330)
    with g.at(-430 * k, 0):
        ground(g, GY, -100, 2500, at=s - 1); house(g, 860, GY, 1.62, s - 1, lit=0, smk=False); candado(g, 1142, GY - 66, .92)
        who(g, 560, GY, 370, "w", s - 1, face=-1.2, ra=(15, -46), la=(-13, -44)); who(g, 665, GY, 225, "k", s - 1, face=-1.2); cajas(g, 775, GY, .95)
        if k > 0: local(g, 1580, GY, 1.25, b - 1.2, "CAFÉ", OR, lit=0); candado(g, 2005, GY - 76, .85)
@sc(Q("Yo la preparo"), paper=True)
def f22(g, s, e):
    T = [s + .25, Q("la ingreso y respondo"), Q("respondo lo que piden")]; c = Q("hasta que usted obtenga")
    g.title("La preparo, la ingreso *y respondo*", s + .15, z=76, out=c - .15); g.title("Hasta que tenga *su certificado*", c, z=80)
    ground(g, GY, at=s); foto(g, PORT[0], 240, 470, 100, s)
    for i, (t, l) in enumerate(zip(T, ("La preparo", "La ingreso", "Respondo"))): g.tick(400, 380 + i * 92, t, 30, OR); g.tx(l, 455, 399 + i * 92, 54, NAVY, "l", at=t)
    house(g, 960, GY, 1.15, s); who(g, 862, GY, 320, "w", c, face=1.4, la=(-20, -96), ra=(20, -96)) if g.t > c else 0
    doc(g, 1590, 510, 390, 500, c - .1, ("CERTIFICADO DE", "RECEPCIÓN FINAL"), rot=.04, seal=c + 1.2)
# ================= 7 OFERTA
def fono_form(g, x, y, z, at, fill, press=None, send=None):
    p = eo(P(g.t, at, .5))
    if p <= 0: return
    with g.at(x, y + (1 - p) * 500, z):
        g.sh(-190, -370, 380, 740, 50); g.rr(-190, -370, 380, 740, 50, NAVY); g.rr(-172, -350, 344, 700, 36, PAP); g.tx("Cuénteme su idea", 0, -286, 32, NAVY)
        for i, (l, v) in enumerate((("Dirección", "Los Aromos 123"), ("Tipo de obra", "Ampliación"), ("Metros, más o menos", "Hasta 100 m²"), ("¿Tiene los planos?", "Un croquis"))):
            Y = -240 + i * 108; g.tx(l, -146, Y + 22, 21, GRIS, "l", "Inter SemiBold"); g.rr(-150, Y + 32, 300, 56, 12, WH, 1, hx("#C6D6EA"), 3); q = cl(fill * 4 - i)
            if q > 0: g.tx(v[:max(1, int(len(v) * q))], -132, Y + 69, 27, NAVY, "l", "Inter SemiBold")
        b = 1 - (.07 * math.sin(math.pi * cl((g.t - press) / .3)) if press and press < g.t < press + .3 else 0)
        with g.at(0, 250, b): g.rr(-150, -36, 300, 72, 16, OR); g.tx("Pedir mi diagnóstico", 0, 9, 25, WH)
        if send and g.t > send:
            with g.at(0, 0, 1, 0, ap(g, send)): g.rr(-172, -350, 344, 700, 36, PAP); g.tx("¡Recibido!", 0, 90, 48, NAVY); g.tick(0, -60, send + .1, 80)
@sc(Q("Cómo se parte"))
def h1(g, s, e):
    d = Q("Se parte con un diagnóstico"); u = Q("Usted me cuenta su idea"); m = Q("dos minutos")
    g.title("¿Cómo *se parte*?", s + .1, 480, 130, out=d - .15); g.title("Con *un diagnóstico*", d, 150, 86)
    if g.t > d:
        fono_form(g, 960, 548, .84, u - .4, cl((g.t - u) / (e - u - .4))); clock(g, 420, 620, 96, m - .2, sp=4); g.tx("2 minutos", 420, 440, 84, WH, at=m - .1); who(g, 1500, GY + 60, 430, "w", d, flip=True, face=1.3, ra=(26, -70)); hoja(g, 1700, 520, .5, .08, d + .2)
@sc(Q("y yo le respondo cuatro cosas"), paper=True)
def h2(g, s, e):
    T = [Q("En qué punto de la ruta"), Q("Qué documentos le faltan"), Q("Cuánto pagaría"), Q("Y cuánto cobro yo")]
    g.title("Yo le respondo *cuatro cosas*", s + .15, z=78); foto(g, PORT[0], 250, 540, 125, s)
    for i, (t, a, b) in enumerate(zip(T, ("Dónde está hoy", "Qué documentos le faltan", "Cuánto paga en derechos", "Cuánto cobro yo"), ("y qué trámite le corresponde", "para empezar bien", "a la municipalidad, más o menos", "un solo presupuesto, de principio a fin"))):
        y = 290 + i * 158; p = ap(g, t); on = g.t < (T[i + 1] if i < 3 else 1e9) and g.t >= t
        if p > 0:
            with g.at(460 + (1 - p) * 80, y, 1, 0, p): g.sh(0, -62, 1300, 134, 20); g.rr(0, -62, 1300, 134, 20, WH, 1, OR if on else hx("#C9D8EA"), 7 if on else 4); g.num(i + 1, 76, 5, 0, 40, OR if on else AZ); g.tx(a, 150, 0, 54, NAVY, "l"); g.tx(b, 150, 48, 36, GRIS, "l", "Inter SemiBold")
def boton(g, s, y=470, z=78):
    glow(g, 960, y + 60, 700, .25); g.btn(960, y, at=s, z=z, press=s + 1.0)
    for i in range(3): yy = y + 150 + 12 * math.sin(g.t * 7); g.ln([(860, yy + i * 58), (960, yy + 44 + i * 58), (1060, yy + i * 58)], s + .2 + i * .1, .2, c=NAR, w=18, live=True)
@sc(Q("Haga clic en el botón de abajo"), lead=.2, tr="up")
def h3(g, s, e):
    c = Q("cuénteme qué espacio"); h = Q("en su hogar"); n = Q("o en su negocio", 7); k = eio(P(g.t, c - .3, .7))
    g.title("Toque *el botón de abajo*", s + .1, 170, 84, out=c - .2); g.title("¿Qué espacio *le está faltando*?", c, 160, 80)
    if k < 1:
        with g.at(0, 200 * k, 1, 0, 1 - k): boton(g, s)
    if k > 0:
        with g.at(0, 0, 1, 0, k): ground(g, GY, at=c - .2); house(g, 200, GY, 1.4, c, ext=h) ; local(g, 1120, GY, 1.35, n - .3, "SU NEGOCIO") if g.t > n - .3 else 0; g.btn(960, 330, at=c + .5, z=56)
# ================= 8 SIN RIESGO
@sc(Q("El diagnóstico no tiene ningún costo"), paper=True)
def i1(g, s, e):
    o = Q("no lo obliga a nada"); n = Q("No necesita tener planos"); T = [n + .3, Q("ni saber de normas"), Q("ni llegar con todo")]; y = Q("Para eso estoy yo")
    g.title("*Sin costo*", s + .15, 420, 170, out=n - .2); g.note("y sin compromiso", 960, 580, 96, o) if g.t < n - .1 else 0
    g.title("Usted *no necesita*…", n, 150, 80, out=y - .1); g.title("Para eso *estoy yo*", y, 150, 90)
    for i, (t, l) in enumerate(zip(T, ("Tener planos", "Saber de normas", "Tenerlo todo resuelto"))):
        if g.t > t - .1: g.crs(450, 352 + i * 150, 56, t, RED, 13); g.tx(l, 540, 376 + i * 150, 72, NAVY, "l", at=t)
    foto(g, PORT[0], 1560, 560, lerp(120, 170, ap(g, y)), y - .1) if g.t > y - .1 else 0
@sc(Q("Y si su proyecto no necesita permiso"))
def i2(g, s, e):
    o = Q("o le conviene otro camino"); d = Q("se lo digo antes"); 
    g.title("¿No necesita permiso?", s + .15, out=o - .1); g.title("¿Le conviene *otro camino*?", o, out=d - .1); g.title("Se lo digo *antes de que gaste un peso*", d, z=70)
    ground(g, GY, at=s); foto(g, PORT[0], 420, 560, 135, s); who(g, 1480, GY, 420, "w", s, flip=True, face=1.3 if g.t > d else .3, ra=(12, -60))
    g.bub(590, 270, 620, 150, ["Guarde su plata.", "Esto se hace así…"], d + .4, (540, 500), 48) if g.t > d else 0
    with g.at(1420, GY - 252, 1.05): g.rr(-75, -48, 150, 100, 16, OR, 1, WH, 6); g.rr(20, -14, 60, 34, 10, WARM, 1, WH, 5)
    if o < g.t < d + .3: g.arr(800, 740, 960, 480, o, .5, w=14, h=36, bend=.2); g.arr(800, 740, 1120, 620, o + .2, .5, w=14, h=36, bend=-.2, c=ORL)
# ================= 9 IMAGÍNESE
@sc(Q("Imagínese la primera noche"), night=1)
def j1(g, s, e):
    n = Q("en esa pieza nueva"); b = Q("La guagua durmiendo")
    g.title("Imagínese *la primera noche*", s + .15, out=b - .15); g.title("La guagua, *durmiendo*", b, 150, 84)
    with zoom(g, 1 + .08 * P(g.t, s, e - s), 1000, 700):
        glow(g, 640, 560, 620, .4); g.re(330, 250, 1260, GY - 250, s, .5, fill=hx("#1C3E6E"), w=8, c=OR if g.t < n + .8 else WH); ground(g, GY, at=s)
        g.re(1180, 330, 260, 220, s + .1, .3, fill=hx("#0E1C36")); g.ln([(1310, 330), (1310, 550)], s + .2, .2, w=5); luna(g, 1375, 400, 30); lampara(g, 640, 430, .75)
        cuna(g, 860, GY, 1.6, s, con=True); who(g, 520, GY, 395, "w", s, face=1.4, ra=(24, -58)); who(g, 1180, GY, 405, "m", s + .1, flip=True, face=1.4, ra=(24, -60))
        for i in range(3): q = (g.t * .4 + i / 3) % 1; g.tx("z", 830 - q * 40, 600 - q * 110, 34 + 26 * q, WARM, a=1 - q) if g.t > b else 0
@sc(Q("Sus papás del sur"))
def j2(g, s, e):
    m = Q("sin maletas en el pasillo")
    g.title("Sus papás, *instalados*", s + .15, out=m - .1); g.title("Sin maletas *en el pasillo*", m, z=80)
    glow(g, 960, 540, 620, .3); ground(g, GY, at=s); cama(g, 1280, GY, 1.6, s, MID); g.re(1150, 300, 260, 180, s + .1, .3, fill=WARM); g.ln([(1280, 300), (1280, 480)], s + .2, .2, w=5)
    who(g, 560, GY, 400, "o", s, face=1.4, ra=(20, -96) if g.t < m else (15, -46)); abuela(g, 740, GY, 375, s + .1, face=1.4, la=(-15, -46), ra=(22, -58)); who(g, 900, GY, 220, "k", s + .3, flip=True, face=1.4, la=(-20, -95), ra=(20, -95))
    if g.t > m - .3:
        with g.at(260, GY, 1, 0, 1 - P(g.t, m + .7, .5)): maleta(g, -50, 0, 1.2); maleta(g, 90, 0, 1, MID)
@sc(Q("O usted cerrando la puerta"), paper=True)
def j3(g, s, e):
    t = Q("a tres pasos"); 
    g.title("Su oficina, *con puerta*", s + .15, out=t - .1); g.title("A *tres pasos* de la comida", t, z=80)
    ground(g, GY, at=s); g.re(180, 270, 760, GY - 270, s, .5, fill=CEL, w=8); g.re(250, 330, 200, 150, s + .2, .3, fill=WARM)
    sentado(g, 430, GY, 390, "m", face=1.3, la=(28, -57), ra=(32, -57)); mesa(g, 505, 800, GY, 188, s); notebook(g, 620, GY - 212, 1.1); taza(g, 740, GY - 210, .85)
    a = eio(P(g.t, s + .4, 1)); g.ln([(940, GY), (940, 390), (940 + 150 * (1 - a) + .1, 390 + 40 * (1 - a)), (940 + 150 * (1 - a) + .1, GY + 30 * (1 - a))], s, .1, w=9, close=True, fill=OR, live=True)
    refri(g, 1650, GY, .98, s, sheet=False); mesa(g, 1290, 1480, GY, 180); g.ln([(1330, GY - 206), (1440, GY - 206), (1428, GY - 268), (1342, GY - 268)], s + .3, .3, close=True, fill=OR, w=6); smoke(g, 1385, GY - 282, 1)
    for i in range(3): g.tx(str(i + 1), 1035 + i * 95, GY - 30, 84, OR, at=t + i * .22)
@sc(Q("Y si es un negocio"))
def j4(g, s, e):
    p = Q("la primera mañana atendiendo"); n = Q("a sus nuevos clientes")
    g.title("Y si es *un negocio*…", s + .15, out=p - .1); g.title("La primera mañana *en la sala nueva*", p, z=74)
    glow(g, 700, 540, 620, .32); ground(g, GY, at=s); consulta(g, 520, s); who(g, 745, GY, 400, "w", s, flip=True, face=1.4, ra=(24, -60))
    who(g, 690, GY - 40, 330, "o", s + .1, sit=True, flip=True, face=1.3, la=(16, -50), ra=(20, -50)) if 0 else 0
    for i in range(4):
        w = eio(P(g.t, n - .3 + i * .2, 1.2)); x = lerp(2050 + i * 120, 1080 + i * 190, w)
        if w > 0: k = "wobm"[i]; who(g, x, GY, 370 - (i % 2) * 18, k, 0, flip=True, face=1.3, walk=g.t * 8 + i if w < 1 else 0)
@sc(Q("Todo empieza por ordenar"), paper=True)
def j5(g, s, e):
    g.title("Todo empieza por *ordenar la idea*", s + .15, z=76); ground(g, GY + 30, at=s)
    hoja(g, 340, 550, .95, -.04, s); g.arr(520, 550, 640, 550, s + .4, .3, w=16, h=38); lamina(g, 950, 550, 540, 380, s + .5, .02); planta(g, 940, 540, .66, s + .6, .5); g.arr(1250, 550, 1370, 550, s + 1, .3, w=16, h=38); house(g, 1420, 710, .86, s + 1.1, ext=s + 1.3, ok=1, d=.6)
@sc(Q("Haga clic abajo y démosle"), lead=.15, tr="up")
def j6(g, s, e): g.title("Démosle *un orden* a su idea", s + .5, 170, 80); boton(g, s, 460)
# ================= 10 ADVERTENCIA
@sc(Q("Y qué pasa si no se hace nada"), night=1)
def k1(g, s, e):
    n = Q("Nada absolutamente"); p = Q("Ese es el problema")
    g.title("¿Y si *no se hace nada*?", s + .1, 165, 84, out=n - .1); ground(g, GY, at=s - .5); estrellas(g, 14, 190, 180); refri(g, 960, GY, 1.2, s - 1, papel=hx("#EAD9AE"))
    if n - .1 < g.t < p - .1:
        with pop(g, 420, 560, n): g.tx("Nada.", 0, 0, 150, NAR)
        with pop(g, 1500, 560, Q("absolutamente nada")): g.tx("Nada.", 0, 0, 150, NAR)
    g.title("Ese es *el problema*", p, 165, 90)
@sc(Q("La familia sigue creciendo"))
def k2(g, s, e):
    h = Q("y la hoja con su proyecto"); f = Q("sigue ahí mismo")
    g.title("La familia *sigue creciendo*", s + .15, out=h - .1); g.title("Y la hoja *sigue ahí*", h, 150, 86)
    ground(g, GY, at=s); refri(g, 1560, GY, 1.2, s - 1, papel=hx("#E6D3A3"), sw=.02 * math.sin(g.t * 2)); g.el(1589, GY - 235, 120, f, .5, c=OR, w=11) if g.t > f else 0
    for i, (k, h2) in enumerate((("w", 380), ("m", 395), ("k", 250), ("k", 200), ("k", 150), ("o", 370), ("a", 350))):
        x = 200 + i * 165; t = s - .5 if i < 4 else s + .4 + (i - 4) * .5
        if g.t > t: abuela(g, x, GY, h2, t, face=-.2) if k == "a" else who(g, x, GY, h2, k, t, face=.2 if k == "k" else -.4)
@sc(Q("Y si se salta la ruta"), paper=True)
def k3(g, s, e):
    c = Q("la cuenta suele llegar"); v = Q("cuando quiere vender"); b = Q("o pedir un crédito")
    g.title("¿Y si construye *sin permiso*?", s + .15, out=c - .15); g.title("La cuenta *llega después*", c, 150, 86)
    ground(g, GY, at=s); house(g, 410, GY, 1.5, s - .2, ext=s + .4); g.stamp("SIN PERMISO", 1020, 480, Q("sin Permiso de Edificación") + .3, 62, RED, -.1)
    if g.t > v - .1: sign(g, 215, GY, 1.2, v); g.crs(215, GY - 228, 150, v + .7, RED, 18)
    if g.t > b - 1: bank(g, 1560, GY, 1.2, b - .9); g.crs(1560, GY - 150, 230, b + .7, RED, 22)
# ================= 11 CIERRE
@sc(Q("Así que esta noche"), night=1)
def l1(g, s, e):
    v = Q("Vaya al refrigerador"); k = eio(P(g.t, v - .1, 1.6))
    g.title("Esta noche, *haga una cosa*", s + .15, out=v - .1); g.title("Vaya *al refrigerador*", v, 150, 86)
    glow(g, 700, 470, 560, .3); ground(g, GY, at=s); lampara(g, 640, 300, 1); mesa(g, 420, 860, GY, 196); taza(g, 560, GY - 219, .95); taza(g, 730, GY - 219, .95)
    g.re(150, 300, 200, 190, s - 1, .1, fill=hx("#0E1C36")); luna(g, 280, 360, 24); refri(g, 1560, GY, 1.2, s - 1, papel=hx("#EAD9AE")); who(g, lerp(980, 1300, k), GY, 410, "w", s - 1, face=1.1, walk=g.t * 7 if 0 < k < 1 else 0, ra=(27, -72) if k == 1 else (15, -46))
@sc(Q("saque esa hoja"))
def l2(g, s, e):
    c = Q("y cuénteme qué es exactamente"); k = eio(P(g.t, s + .1, .9))
    g.title("Saque *esa hoja*", s + .15, 150, 86, out=c - .1); g.title("Y cuénteme *qué dice*", c, 150, 86)
    hoja(g, lerp(960, 640, eio(P(g.t, c - .3, .8))), 550, lerp(.6, 1.45, k), -.03 * k, 0, papel=hx("#F6EBD0"))
    fono_form(g, 1370, 548, .84, c - .3, cl((g.t - c) / (e - c - .5)))
@sc(Q("Y si su idea todavía"), paper=True)
def l3(g, s, e):
    t = Q("también sirve"); c = Q("Cuéntemela con sus palabras")
    g.title("¿No está en ninguna hoja?", s + .15, out=t - .1); g.title("También *sirve*", t, 150, 90, out=c - .1); g.title("Cuéntemela *con sus palabras*", c, z=78)
    ground(g, GY, at=s); who(g, 520, GY, 430, "m", s, face=1.2, ra=(24, -66 + 3 * math.sin(g.t * 5))); foto(g, PORT[0], 1580, 560, 135, s + .1); g.bub(660, 270, 620, 190, ["“Me falta una pieza", "para mis papás”"], c - .4, (610, 450), 52)
@sc(Q("El botón está aquí abajo"), lead=.2, tr="up")
def l4(g, s, e): g.title("El botón está *aquí abajo*", s + .1, 170, 84); boton(g, s, 460)
# ================= 12 PRUEBA SOCIAL
@sc(Q("Más abajo puede leer"), paper=True)
def m1(g, s, e):
    l = Q("algunos clientes en Google")
    g.title("Lea lo que dicen *mis clientes*", s + .15, z=80)
    with pop(g, 960, 480, s + .1):
        g.sh(-560, -200, 1120, 400, 34); g.rr(-560, -200, 1120, 400, 34, WH, 1, AZ, 5)
        for i in range(5): star(g, -300 + i * 150, -50, 62, s + .5 + i * .14)
        g.tx("Reseñas en Google", 0, 130, 70, NAVY, at=l)
    for i in range(2): y = 735 + 12 * math.sin(g.t * 7); g.ln([(880, y + i * 56), (960, y + 40 + i * 56), (1040, y + i * 56)], l + i * .1, .2, c=OR, w=18, live=True)
@sc(Q("Soy el arquitecto Patricio"), paper=True)
def m2(g, s, e):
    c = Q("Usted ponga la idea"); r = Q("La ruta se la comparto yo"); L = PORT[1]; p = ap(g, s + .1, .5); w = L.get_width()
    if p > 0:
        with g.at(960, 285 - (1 - p) * 40, 500 / w, 0, p): g.c.set_source_surface(L, -w / 2, -L.get_height() / 2); g.c.paint_with_alpha(g.a)
    foto(g, PORT[0], 560, 590, 78, s + .3); g.tx("Patricio Becar Elissegaray", 665, 582, 58, NAVY, "l", at=s + .4); g.tx("Arquitecto, Universidad de Chile, desde 1999", 665, 634, 36, AZ, "l", "Inter SemiBold", at=s + .6)
    g.btn(960, 780, at=c - .1, z=56, press=r + .6); ground(g, GY + 90, 60, 1860, s + .2); house(g, 90, GY + 90, .8, s + .3, ext=s + .6, ok=1); hoja(g, 1500, 780, .5, .06, c); g.arr(1590, 780, 1660, 780, r, .3, w=10, h=24) if 0 else 0
    house(g, 1590, GY + 90, .6, r, ext=r + .3, ok=1, d=.6, smk=False) if g.t > r else 0
SC.sort(key=lambda q: q[0]); SC[0][0] = -1
