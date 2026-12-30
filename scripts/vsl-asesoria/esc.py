# Escenas del video de Asesoría de Arquitectura en Terreno (los tiempos salen de words.json)
import unicodedata, dib
from dib import *
WR = json.load(open("words.json"))
def nz(s): s = unicodedata.normalize("NFD", s.lower()); return re.sub(r"[^a-z0-9]", "", s)
_N = [nz(w[3]) for w in WR]
def Q(ph, blk=None, end=False, d=0):
    q = [nz(x) for x in ph.split()]
    for i in range(len(_N) - len(q) + 1):
        if _N[i:i + len(q)] == q and (blk is None or WR[i][0] == str(blk)): return (WR[i + len(q) - 1][2] if end else WR[i][1]) + d
    raise KeyError(ph)
SC = []; PORT = dib.PORT
def sc(start, paper=False, tr="push", lead=.25, night=0):
    def d(f): SC.append([start - lead, f, paper, tr, night]); return f
    return d
# ================= 1 GANCHO
@sc(0, tr="cut", lead=1)
def a1(g, s, e):
    T = [Q("Un terreno vacío"), Q("Una casa que quedó"), Q("Un local que hay"), Q("Una parcela recién"), Q("Un vecino que está", 1)]
    k = sum(eio(P(g.t, t - .35, .75)) for t in T[1:]); g.t += 0
    for i, l in enumerate(("Un terreno *vacío*", "Una casa que *quedó chica*", "Un local *por adaptar*", "Una parcela *recién comprada*", "Un vecino *demasiado cerca*")):
        g.title(l, T[i] - (.05 if i else 1), 160, 86, out=T[i + 1] - .3 if i < 4 else None)
    with g.at(-620 * k, 0): [cordillera(g, GY, -120 + i * 2010, 1920 + i * 2010, -3, h=1.45) for i in (2, 1, 0)]
    with g.at(-1920 * k, 0):
        ground(g, GY, -100, 9800, at=-3)
        if k < 1: lote(g, 520, 880); tree(g, 300, GY, 230, -3); tree(g, 1660, GY, 180, -3); letrero(g, 960, GY, ["VENDIDO"], -3, OR, 52) if 0 else 0
        if 0 < k < 2:
            house(g, 1920 + 620, GY, 1.7, -3, lit=.6)
            for i, (kk, h, x) in enumerate((("w", 330, 2320), ("k", 200, 2430), ("k", 160, 2510), ("m", 345, 3300), ("o", 315, 3430), ("k", 185, 3535))): who(g, x, GY, h, kk, T[1] + .1 + i * .09, face=-.3)
        if 1 < k < 3: local(g, 3840 + 520, GY, 1.75, -3, "SE ARRIENDA", MID, lit=.15); cajas(g, 3840 + 390, GY, 1.1); who(g, 3840 + 1460, GY, 390, "o", T[2] + .1, flip=True, face=-.2, ra=(12, -80))
        if 2 < k < 4.01:
            with g.at(5760, 0): cerca(g, 80, 800, GY, 86, -3); cerca(g, 1150, 1840, GY, 86, -3); tree(g, 380, GY, 270, -3); tree(g, 1500, GY, 220, -3); tree(g, 1640, GY, 170, -3); key(g, 900, 520, 1.5, T[3] + .5, -.3)
        if k > 3:
            with g.at(7680, 0): u = eio(P(g.t, T[4], 1.6)); house(g, 230, GY, 1.55, -3, lit=.8); obra(g, lerp(1150, 860, u), GY, 2.15); g.ln([(806, GY), (806, GY - 330)], T[4] + .4, .4, c=OR, w=9, dash=(20, 16)); who(g, 190, GY, 330, "w", T[4] + .1, face=-1.1, ra=(9, -88), la=(-9, -88))
@sc(Q("Son problemas distintos"), paper=True)
def a2(g, s, e):
    t = Q("pero todos empiezan igual"); k = eio(P(g.t, t - .1, .8))
    g.title("Problemas *distintos*…", s + .1, 160, 84, out=t - .15); g.title("…que *empiezan igual*", t, 160, 88)
    for i, (n, l) in enumerate((("lote", "Terreno"), ("casa", "Casa"), ("local", "Local"), ("parcela", "Parcela"), ("vecino", "Vecino"))):
        x = 250 + i * 355; p = ap(g, s + .15 + i * .1)
        if p > 0:
            with g.at(lerp(x, 960, k * .25), lerp(500, 420, k), p * lerp(1, .74, k), 0, p): cuadro(g, 0, 0, 326, 330); ico(g, n, 0, -20, .8); g.tx(l, 0, 124, 42, NAVY)
    if k > 0:
        ground(g, GY + 40, at=t); who(g, 960, GY + 40, 230, "w", t + .1, face=.1)
        for i in range(5): x = lerp(250 + i * 355, 960, .25); g.arr(x, 560, lerp(x, 960, .72), 625, t + .25 + i * .06, .3, w=8, h=20)
@sc(Q("Con una persona parada"))
def a3(g, s, e):
    v = Q("dándole vueltas a una idea"); p = Q("y sin saber por dónde partir")
    g.title("Alguien frente a *su propiedad*", s + .1, z=80, out=v - .15); g.title("Dándole vueltas *a una idea*", v, 150, 84, out=p - .15); g.title("Sin saber *por dónde partir*", p, 150, 84)
    with zoom(g, 1 + .05 * P(g.t, s, e - s), 900, 640):
        ground(g, GY, -60, 1980, at=s - 1); lote(g, 1090, 640); tree(g, 1810, GY, 210, s - 1); who(g, 560, GY, 430, "m", s - .3, face=-.1 if g.t < p else -.5, ra=(9, -84) if g.t > v else (15, -46), look=.8)
        enredo(g, 760, 370, 150, v - .1, 1.6)
        for i, r in enumerate((13, 20)): g.el(640 + i * 34, 420 - i * 16, r, v - .1, .2, c=NAR, w=5) if g.t > v else 0
        if g.t > p:
            for i, (x, y) in enumerate(((1180, 560), (1400, 480), (1620, 580))):
                with pop(g, x, y, p + i * .16): g.tx("?", 0, 0, 170, NAR if i == 1 else WH)
@sc(Q("Si esa persona es usted"), paper=True)
def a4(g, s, e):
    q = Q("quédese conmigo"); g.title("¿Esa persona *es usted*?", s + .1, 160, 88, out=q - .15); g.title("Quédese *conmigo*", q, 160, 96)
    glow(g, 960, 560, 480, .5); ground(g, GY, at=s); arq(g, 960, 480, s, face=1.4, ra=saluda(g)); clock(g, 1460, 560, 118, Q("unos minutos", 1), sp=3); enredo(g, 450, 560, 170, s + .2, 1.2)
# ================= 2 PROBLEMA
@sc(Q("En la cabeza la idea"))
def b1(g, s, e):
    c = Q("se ve clarita"); g.title("En la cabeza, *clarita*", s + .1, 150, 90); ground(g, GY, at=s); who(g, 420, GY, 440, "w", s, face=1.4, ra=(15, -46))
    for i, r in enumerate((14, 22, 30)): g.el(560 + i * 52, 400 - i * 22, r, s + .3 + i * .1, .2, fill=DEEP, w=5)
    nube(g, 1140, 480, 1.35, s + .5)
    if g.t > c - .2:
        with g.at(900, 590): house(g, 0, 0, 1.18, c - .2, ext=c + .2, d=.6, smk=False)
@sc(Q("Pero uno se para"), paper=True)
def b2(g, s, e):
    p = Q("aparecen las preguntas"); g.title("Pero en *el lugar*…", s + .1, 150, 88, out=p - .15); g.title("…aparecen *las preguntas*", p, 150, 84)
    ground(g, GY, at=s); cordillera(g, 680, at=s - .5); lote(g, 760, 900); who(g, 470, GY, 420, "w", s, face=-.8, ra=(9, -88), la=(-9, -88))
    for i, (x, y, z) in enumerate(((820, 560, 150), (1060, 430, 200), (1330, 570, 160), (1580, 440, 190), (640, 380, 120))):
        if g.t > p:
            with pop(g, x, y, p + i * .1, 1, .12 * math.sin(i * 2.1)): g.tx("?", 0, 0, z, OR if i % 2 else AZ)
@sc(Q("Dónde pongo la casa"))
def b3(g, s, e):
    g.title("¿Dónde pongo *la casa*?", s + .1, 150, 88); lote_planta(g, 960, 545, 1240, 560, s - .6)
    P_ = ((620, 430), (1290, 450), (960, 660), (640, 640)); n = int(max(0, g.t - s) / .42) % 4
    for i, (x, y) in enumerate(P_): mini(g, x, y, 1.15, None if 0 else (OR if i == n else MID)) if i == n else g.re(x - 104, y - 69, 208, 138, s, .1, c=NAR, w=5, dash=(14, 12))
@sc(Q("Dónde cabe la escalera"), paper=True)
def b4(g, s, e):
    g.title("¿Dónde cabe *la escalera*?", s + .1, 150, 88); corte(g, 620, GY + 20, 1.12, s - .5); k = [0, 250, 470][int(max(0, g.t - s) / .5) % 3]
    with g.at(620, GY + 20, 1.12): escalera(g, 60 + k * .72, 0, 6, 34, 31, s, .3, bar=False); g.tx("?", 150 + k * .72, -220, 110, OR)
    ground(g, GY + 20, at=s - .4)
@sc(Q("Cuánto me dejan construir"))
def b5(g, s, e):
    g.title("¿Cuánto *me dejan construir*?", s + .1, 150, 84); ground(g, GY, at=s - .4); u = .5 + .5 * math.sin((g.t - s) * 3.2 - 1.2); h = lerp(180, 470, u); w = lerp(420, 760, u)
    g.ln([(400, GY), (400, 250), (1520, 250), (1520, GY)], s, .5, c=WH, w=5, dash=(22, 16))
    g.ln([(960 - w / 2, GY), (960 - w / 2, GY - h), (960, GY - h - 90), (960 + w / 2, GY - h), (960 + w / 2, GY)], s, .1, close=True, fill=g.wall, c=OR, w=9, live=True)
    for d in (-1, 1): g.arr(960 + d * (w / 2 + 14), 640, 960 + d * (w / 2 + 84), 640, s + .1, .2, w=11, h=26)
    g.arr(960, GY - h - 104, 960, GY - h - 164, s + .1, .2, w=11, h=26) if h < 350 else 0; g.tx("¿m²?", 960, 690, 110, WH)
@sc(Q("Este terreno se podrá dividir"), paper=True)
def b6(g, s, e):
    d = Q("dividir en dos"); k = eio(P(g.t, d + .3, .6)) * 46; g.title("¿Se podrá *dividir en dos*?", s + .1, 150, 86)
    if k == 0: lote_planta(g, 960, 545, 1100, 540, s - .5, div=d - .1)
    else: lote_planta(g, 685 - k, 545, 550, 540, s - 2); lote_planta(g, 1235 + k, 545, 550, 540, s - 2); g.tx("A", 685 - k, 590, 150, OR); g.tx("B", 1235 + k, 590, 150, OR)
@sc(Q("Y lo que está haciendo el vecino"))
def b7(g, s, e):
    p = Q("estará permitido"); g.title("¿Y lo del vecino, *está permitido*?", s + .1, 150, 76); ground(g, GY, at=s - .4); house(g, 210, GY, 1.5, s - .5, lit=.7); obra(g, 930, GY, 2.05); obrero(g, 1720, GY, 300, True, face=1.2, ra=(26, -70), at=s)
    g.ln([(830, GY), (830, 330)], s + .3, .4, c=NAR, w=9, dash=(20, 16)); who(g, 740, GY, 290, "w", s, face=-1, look=1); g.tx("?", 830, 310, 150, NAR, at=p)
# ================= 3 LA DUDA
@sc(Q("Entonces usted pregunta"), paper=True)
def c1(g, s, e):
    m = Q("El maestro le dice"); c = Q("su cuñado le dice"); v = Q("El vecino asegura"); g.title("Entonces *pregunta*", s + .1, 150, 84, out=m - .1); g.title("Y todos le dicen *algo distinto*", m, 150, 76)
    ground(g, GY, at=s); who(g, 960, GY, 320, "w", s - .2, face=-.7, look=-.9 if g.t < c else .9 if g.t < v else 0, la=(-9, -88), ra=(9, -88))
    obrero(g, 270, GY, 370, face=.9, ra=(24, -62), at=m - .3) if g.t > m - .3 else 0; g.bub(80, 220, 470, 150, ["“Ese muro se", "bota no más”"], m + .3, (290, 420), 44)
    if g.t > c - .2: who(g, 1300, GY, 375, "b", c - .2, flip=True, face=.9, ra=(24, -62)); g.bub(1000, 220, 440, 150, ["“¡Ni se le", "ocurra!”"], c + .3, (1290, 415), 46)
    if g.t > v - .2: who(g, 1690, GY, 365, "o", v - .2, flip=True, face=1.2, ra=(24, -62)); g.bub(1330, 392, 330, 0, [], 1e9, (0, 0)) if 0 else 0
@sc(Q("El vecino asegura"))
def c2(g, s, e):
    n = Q("nunca le pidieron permiso"); g.title("“A mí *nunca me pidieron permiso*”", n - .1, 150, 72); ground(g, GY, at=s); cerca(g, 860, 1120, GY, 210, s); who(g, 560, GY, 430, "w", s - .2, face=-.4, ra=(9, -86), look=.8)
    who(g, 1300, GY, 430, "o", s, flip=True, face=1.4, ra=(28, -66 + 3 * math.sin(g.t * 6))); obra(g, 1440, GY, 1.1)
@sc(Q("Todos opinan"), paper=True)
def c3(g, s, e):
    n = Q("Pero ninguno va a responder"); m = Q("si sale mal"); g.title("Todos *opinan*", s + .05, 150, 92, out=n - .15); g.title("Ninguno *responde* si sale mal", n, 150, 80)
    ground(g, GY, at=s); k = eio(P(g.t, n + .2, 1.6)); pr = (("m", 360, 1), ("b", 365, -1), ("o", 355, 1))
    for i, (kk, h, d) in enumerate(pr):
        x0 = (1180, 1410, 1640)[i]; x = x0 + 900 * k; who(g, x, GY, h, kk, s, flip=k == 0, face=1.2, ra=(26, -80) if k == 0 else (15, -46), walk=g.t * 9 + i if 0 < k < 1 else 0)
        if k == 0: g.bub(x0 - 105, 250 + (i % 2) * 70, 200, 96, ["bla, bla"], s + .1 + i * .12, (x0 - 10, 430), 40)
    casa_x = 330; house(g, casa_x, GY, 1.35, s - .5, lit=.4 if g.t < m else 0, smk=False); who(g, 960, GY, 380, "w", s - .2, face=-1.1 if g.t > n else 0)
    if g.t > m - .1: g.ln([(casa_x + 180, GY - 190), (casa_x + 210, GY - 150), (casa_x + 185, GY - 110), (casa_x + 222, GY - 60), (casa_x + 200, GY)], m - .1, .3, c=RED, w=12); g.ln([(casa_x + 210, GY - 150), (casa_x + 262, GY - 128)], m + .1, .2, c=RED, w=9)
@sc(Q("Y pasan los meses"))
def c4(g, s, e):
    T = [Q("el terreno sigue vacío"), Q("El local sigue cerrado"), Q("Y la casa sigue igual")]; M = ("ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPT.", "OCTUBRE", "NOV.", "DIC."); i = int(cl((g.t - s) / (e - s)) * 11.9)
    g.title("Y pasan *los meses*", s + .1, 150, 88); ground(g, GY + 20, at=s)
    cal(g, 960, 350, .82, s, M[i], str(i + 1), "mes" if i == 0 else "meses")
    if g.t > T[0] - .2:
        with pop(g, 330, GY + 20, T[0] - .2): lote(g, -250, 480) if 0 else 0; [g.ln([(a, 0), (a, -84)], 0, 0, c=OR, w=10) for a in (-220, 220)]; g.ln([(-220, -60), (0, -48), (220, -60)], 0, 0, c=ORL, w=4, smooth=True); [g.ln([(a - 12, -30 - 40 * cl(i / 11)), (a, 0), (a + 13, -34 - 46 * cl(i / 11))], 0, 0, w=5) for a in range(-180, 200, 52)]; g.tx("Vacío", 0, -190, 60, NAR)
    if g.t > T[1] - .2:
        with pop(g, 960, GY + 20, T[1] - .2): local(g, -200, 0, .92, 0, "CERRADO", MID, lit=0); candado(g, 118, -42, .6)
    if g.t > T[2] - .2:
        with pop(g, 1590, GY + 20, T[2] - .2): house(g, -190, 0, 1.12, 0, lit=.5, smk=False); [who(g, (-250, 215, 265)[j], 0, (170, 230, 120)[j], "kwk"[j], 0, face=-.6) for j in range(3)]
@sc(Q("Pero hay algo peor que esperar"), night=1)
def c5(g, s, e):
    p = Q("es partir sin orden"); g.title("Hay algo *peor que esperar*", s + .1, 150, 86, out=p - .15); g.title("Partir *sin orden*", p, 150, 104)
    ground(g, GY, at=s); estrellas(g, 16, 190, 200)
    if g.t < p: clock(g, 960, 520, 170, s, sp=1.5)
    else:
        enredo(g, 960, 540, 260, p - .1, .9, w=9)
        for i, (x, y, r) in enumerate(((400, 640, -.5), (1520, 640, .4), (560, 420, .3), (1370, 400, -.4))):
            with pop(g, x, y, p + .1 + i * .1, 1, r): (plano(g, 0, 0, .9) if i == 0 else mazo(g, 0, 90, 1.1) if i == 1 else g.tx("4°", 0, 0, 120, WH) if i == 2 else g.tx("1°", 0, 0, 120, WH))
@sc(Q("Poner la casa en el peor lugar"), paper=True)
def c6(g, s, e):
    p = Q("el peor lugar"); g.title("La casa en *el peor lugar*", s + .1, 150, 84); cordillera(g, 560, 700, 1980, s - .5)
    g.ln([(-40, 520), (330, 540), (620, 620), (900, 790), (1200, 800), (1480, 640), (1960, 560)], s - .3, .7, smooth=True, w=8); tree(g, 180, 530, 170, s); tree(g, 1720, 600, 160, s)
    with g.at(880, 796, 1, .05): house(g, 0, 0, 1.0, s + .1, lit=.2, smk=False)
    shape(g, [(820, 806), (980, 778), (1160, 786), (1300, 804), (1160, 832), (960, 836)], hx("#7DB3E8"), 5); nube(g, 1060, 330, .5, s + .3)
    for i in range(9): u = (g.t * 1.5 + i * .37) % 1; x = 900 + i * 40; g.ln([(x, 420 + u * 280), (x - 12, 456 + u * 280)], s + .4, .05, c=MID, w=7, live=True)
    g.el(1600, 300, 54, s, .2, fill=WARM, c=OR, w=8); who(g, 520, 590, 230, "w", s + .2, face=-1.3, la=(-9, -88), ra=(9, -88), look=.8); g.stamp("AQUÍ NO", 1350, 560, p + .5, 66, RED, -.1)
@sc(Q("Botar un muro"))
def c7(g, s, e):
    d = Q("la escalera no cabía"); g.title("Botar *un muro*…", s + .1, 150, 88, out=d - .2); g.title("…y la escalera *no cabía*", d - .1, 150, 84); ground(g, GY, at=s)
    k = P(g.t, s + .9, .15)
    if g.t < d - .5:
        g.re(900, 330, 90, GY - 330, s - .5, .1, fill=hx("#D98452")) if k < 1 else (escombro(g, 950, GY, 1.7), escombro(g, 1130, GY, 1.1)); q = -.9 + 1.3 * abs(math.sin((g.t - s) * 3)); obrero(g, 620, GY, 420, face=.6, ra=(26, -66), la=(20, -58)); mazo(g, 730, GY - 262, 1.15, q)
        for i in range(6):
            u = cl((g.t - s - .9) / .6)
            if 0 < u < 1: g.re(960 + math.cos(i * 1.1) * 260 * u, 520 - math.sin(i * 1.1) * 240 * u + 330 * u * u, 40, 26, 0, 0, fill=hx("#D98452"), w=4)
    else:
        g.re(560, 300, 800, GY - 300, d - .6, .3, fill=g.wall, w=10); escalera(g, 640, GY, 13, 66, 47, d - .4, .8, OR, 11, bar=False); g.crs(1400, 380, 170, d + .7, hx("#FF7A70"), 26); obrero(g, 1590, GY, 360, True, face=-1, ra=(12, -82))
@sc(Q("Comprar los materiales"), paper=True)
def c8(g, s, e):
    n = Q("ahí no se podía construir"); g.title("Comprar *los materiales*…", s + .1, 150, 82, out=n - .2); g.title("…donde *no se podía* construir", n - .1, 150, 80); ground(g, GY, at=s)
    ladrillos(g, 250, GY, 1.45, s); [saco(g, 770 + (i % 3) * 132 - (i // 3) * -65, GY - (i // 3) * 80, 1.05) for i in range(5)]; camioneta(g, 1500, GY, 1.35, True) if g.t < n else 0
    if g.t > n - .1: letrero(g, 1530, GY, ["AQUÍ NO SE PUEDE", "CONSTRUIR"], n - .1, RED, 56)
    who(g, 1165, GY, 340, "m", s, face=1 if g.t < n else -1.2, la=(-9, -88) if g.t > n else (-15, -46), ra=(9, -88) if g.t > n else (15, -46))
@sc(Q("Esos errores no se borran"))
def c9(g, s, e):
    g.title("Esos errores *no se borran con goma*", s + .1, 150, 72); ground(g, GY, at=s); obra(g, 560, GY, 2.1); a = math.sin(g.t * 9) * 90
    goma(g, 960 + a, 560 + a * .12, 1.7, -.22)
    for i in range(7): u = (g.t * .9 + i / 7) % 1; g.c.new_path(); g.c.arc(880 + i * 34 + a * .3, 640 + u * 150, 6, 0, 6.3); g.c.set_source_rgba(*hx("#F9A8B4"), 1 - u); g.c.fill()
# ================= 4 LA SOLUCIÓN
@sc(Q("Por eso existe la Asesoría"), paper=True, tr="up")
def d1(g, s, e):
    g.title("Asesoría de Arquitectura|*en Terreno*", s + .2, 190, 96)
    with g.at(960, 640, 1): g.ln([(-640, 90), (-300, -60), (330, -90), (660, 60), (270, 190), (-330, 200)], s, .7, close=True, fill=mix(WH, PASTO, .3), w=8); g.ln([(-440, 30), (-80, 80), (60, 200)], s + .3, .4, w=5, smooth=True); g.ln([(-80, 80), (240, 20), (560, 20)], s + .35, .4, w=5, smooth=True); mini(g, -250, 20, .7, MID, s + .4); mini(g, 330, 80, .7, MID, s + .5); mini(g, 80, -10, .7, MID, s + .55)
    marca(g, 965, 700, 104, s + .9)
@sc(Q("Yo voy a su propiedad"))
def d2(g, s, e):
    r = Q("la recorremos juntos"); o = Q("y le ordeno la idea"); g.title("Voy *a su propiedad*", s + .05, 150, 88, out=r - .15); g.title("La recorremos *juntos*", r, 150, 88, out=o - .15); g.title("Y le ordeno *la idea*", o, 150, 92)
    ground(g, GY, at=s); k = eio(P(g.t, o - .3, .7))
    if k < 1:
        with g.at(0, 0, 1, 0, 1 - k):
            house(g, 1130, GY, 1.6, s - .5, lit=.8); tree(g, 1830, GY, 200, s); u = eio(P(g.t, s, r - s)); x = lerp(180, 760, u) + 260 * P(g.t, r, o - r); arq(g, x, 400, s - .5, walk=g.t * 7 if g.t < r - .1 or g.t > r + .1 else 0, hold="rollo")
            who(g, 930 + 210 * P(g.t, r, o - r), GY, 370, "w", s - .2, face=1.3, flip=g.t < r, walk=g.t * 7 if g.t > r else 0, ra=(22, -92) if g.t < r else (15, -46)); g.ln([(180, GY - 14), (720, GY - 14)], s, 1, c=ORL, w=7, dash=(6, 24)) if g.t < r + .3 else 0
    if k > 0:
        with g.at(0, 0, 1, 0, k): glow(g, 960, 520, 520, .4); enredo(g, 960, 520, 300, o - 1, .1, q=P(g.t, o + .15, 1.1), w=10); arq(g, 370, 430, o - .5, ra=(27, -74), face=1.3); who(g, 1560, GY, 400, "w", o - .6, flip=True, face=1.4 if g.t > o + .7 else .2, ra=(20, -96) if g.t > o + .8 else (15, -46), la=(-20, -96) if g.t > o + .8 else (-15, -46))
def tres(g, ts, ls, dib_, y=530, tic=None):
    for i, (t, l) in enumerate(zip(ts, ls)):
        p = ap(g, t)
        if p > 0:
            with g.at(350 + i * 610, y, p, 0, p), papel(g):
                cuadro(g, 0, 0, 540, 510); dib_[i](g, t); [g.tx(q, 0, 160 + j * 56, 50, NAVY) for j, q in enumerate(l)]
                if tic and tic[i]: g.tick(225, -215, tic[i], 52, GREEN)
def _q1(g, t): house(g, -170, 60, .8, t, d=.5, ext=t + .3, smk=False, lit=.6)
def _q2(g, t): [(cuadro(g, a, -60, 130, 190, OR if a == 0 else hx("#C6D6EA")), g.tx("ABC"[i], a, -100, 50, OR if a == 0 else GRIS), mini(g, a, -20, .52, OR if a == 0 else MID)) for i, a in enumerate((-160, 0, 160))]
def _q3(g, t): [g.ln([(-190 + i * 90, 60 - i * 58), (-100 + i * 90, 60 - i * 58), (-100 + i * 90, 2 - i * 58)], t + .1 + i * .1, .2, w=9, c=OR if i == 0 else AZ) for i in range(4)]; g.num(1, -146, -4, t + .3, 38, OR)
@sc(Q("Usted termina la visita con claridad"))
def d3(g, s, e):
    T = [Q("Qué se puede hacer", 4), Q("qué le conviene", 4), Q("y cuál es el primer paso", 4)]; g.title("Usted termina *con claridad*", s + .05, 165, 84)
    tres(g, [t - .15 for t in T], (["Qué se", "puede hacer"], ["Qué le", "conviene"], ["El primer", "paso"]), (_q1, _q2, _q3), tic=[t + .5 for t in T]); glow(g, 960, 540, 560, .5 * (1 - P(g.t, T[0] - .3, .3))) if g.t < T[0] else 0
    if g.t < T[0] - .1: ampolleta(g, 960, 610, 1.4, s + .2)
@sc(Q("Me pongo en sus zapatos"), paper=True)
def d4(g, s, e): g.title("Me pongo *en sus zapatos*", s + .05, 150, 90); ground(g, GY - 60, at=s); arq(g, 930, 400, s + .3, y=GY - 150, face=1.4, la=(-22, -60), ra=(22, -60)); zapatos(g, 960, GY - 72, 2.1, s + .05)
@sc(Q("En la Asesoría de Arquitectura en Terreno", 4))
def d5(g, s, e):
    n = Q("no le mando a nadie"); v = Q("Voy yo mismo"); u = Q("usted habla directamente"); i_ = Q("sin intermediarios"); g.title("No le mando *a nadie*", n - .05, 150, 90, out=v - .12); g.title("*Voy yo*", v, 150, 110, out=u - .15); g.title("Usted habla *conmigo*", u, 150, 90)
    ground(g, GY, at=s); g.title("Asesoría en *Terreno*", s + .05, 150, 90, out=n - .2)
    if g.t < v - .1:
        for i in range(3):
            who(g, 560 + i * 400, GY, 390, "mbf"[i], s + i * .08, face=.2)
            if g.t > n: g.crs(560 + i * 400, 600, 250, n + .15 + i * .12, hx("#FF7A70"), 24)
    elif g.t < u - .1: glow(g, 960, 540, 520, .5); arq(g, 960, 560, v - .1, face=1.4, la=(-14, -46), ra=(5, -62))
    else:
        who(g, 470, GY, 430, "w", u - .2, face=1.4, ra=(26, -64)); arq(g, 1450, 430, u - .2, flip=True, face=1.3, ra=(24, -60)); g.ln([(640, 560), (950, 540), (1230, 560)], u, .5, c=NAR, w=13, smooth=True)
        for q in range(3): a = lerp(650, 1220, (g.t * .7 + q / 3) % 1); g.c.new_path(); g.c.arc(a, 550, 13, 0, 6.3); g.c.set_source_rgba(1, 1, 1, 1); g.c.fill()
        if g.t > i_: who(g, 935, GY, 300, "f", i_, face=-.2); g.crs(935, 660, 220, i_ + .25, hx("#FF7A70"), 22)
# ================= 5 QUIÉN LE HABLA
@sc(Q("Soy Patricio Becar", 5), paper=True, tr="up")
def e1(g, s, e):
    u = Q("arquitecto de la Universidad de Chile"); d = Q("desde el año"); glow(g, 500, 550, 420, .4); foto(g, PORT[0], 500, 560, 230, s)
    g.tx("Patricio Becar", 800, 430, 100, NAVY, "l", at=s + .15); g.tx("Elissegaray", 800, 535, 100, OR, "l", at=s + .3); g.tx("Arquitecto, Universidad de Chile", 804, 632, 50, AZ, "l", "Inter SemiBold", at=u); g.tx("Desde el año 1999", 804, 712, 60, NAVY, "l", at=d); g.ln([(804, 735), (1330, 732)], d + .3, .4, c=OR, w=9)
@sc(Q("Trabajé en las Direcciones de Obras"))
def e2(g, s, e):
    T = [Q("Peñalolén", 5), Q("Santiago", 5), Q("La Florida", 5)]; g.title("Trabajé en *Direcciones de Obras*", s + .05, 150, 78); ground(g, GY, at=s); X = 150 + sum(eio(P(g.t, t - .35, .5)) * d for t, d in zip(T, (90, 540, 540)))
    for i, (t, l) in enumerate(zip(T, ("PEÑALOLÉN", "SANTIAGO", "LA FLORIDA"))): bank(g, 420 + i * 540, GY, 1.12, s + i * .12, l, lit=1 if g.t > t else .1, c=OR if g.t > t else None); g.tick(420 + i * 540, 390, t + .1, 40, GREEN)
    arq(g, X, 330, s, y=GY + 34, walk=g.t * 9 if any(t - .35 < g.t < t + .15 for t in T) else 0, hold="rollo")
@sc(Q("Conozco los dos lados del mesón"), paper=True)
def e3(g, s, e):
    p = Q("el de la persona que llega"); m = Q("y el de la municipalidad que revisa"); g.title("Los *dos lados* del mesón", s + .05, 150, 86); ground(g, GY, at=s)
    arq(g, lerp(960, 250, eio(P(g.t, p - .3, .6))) if g.t < m - .3 else lerp(250, 1640, eio(P(g.t, m - .3, .9))), 420, s + .1, walk=g.t * 9 if p - .3 < g.t < p + .3 or m - .3 < g.t < m + .6 else 0, flip=g.t > m + .5 or p - .3 < g.t < p + .3, hold="rollo"); who(g, 1290, GY - 20, 440, "f", s, flip=True, face=.5, ra=(22, -60), la=(15, -46), tie=True); who(g, 500, GY, 430, "w", s, face=.8, ra=(26, -62)); hoja(g, 690, 470, .52, .08, s + .3)
    g.rr(840, GY - 200, 330, 200, 10, WH, 1, AZ, 6); g.rr(810, GY - 226, 390, 34, 8, CEL, 1, AZ, 6); g.tx("DIRECCIÓN", 1005, GY - 108, 40, NAVY); g.tx("DE OBRAS", 1005, GY - 60, 40, NAVY)
    lens(g, 1100, 470, 62, m) if g.t > m else 0
# ================= 6 CÓMO LE AYUDO
@sc(Q("Me llaman por cosas"))
def f0(g, s, e):
    g.title("Me llaman por cosas *muy distintas*", s + .05, 150, 74); fono(g, 960, 560, 1.7, s)
    for i, n in enumerate(("casa", "parcela", "lote", "industria", "vecino", "local")):
        a = -2.62 + i * 1.047 if 0 else 0; x = (330, 330, 1590, 1590, 660, 1260)[i]; y = (380, 700, 380, 700, 330, 330)[i] if i < 4 else 0
        if i < 4:
            with pop(g, x, y, s + .2 + i * .13), papel(g): cuadro(g, 0, 0, 400, 270, OR); ico(g, n, 0, 6, .9)
@sc(Q("Si usted tiene una casa y necesita ampliarla"), paper=True)
def f1(g, s, e):
    c = Q("dónde poner la escalera"); d = Q("y cómo se podrían distribuir"); g.title("¿Su casa *quedó chica*?", s + .05, 150, 86, out=c - .15); g.title("Dónde va *la escalera*", c, 150, 86, out=d - .15); g.title("Cómo se *distribuyen* los espacios", d, 150, 76); k = eio(P(g.t, d - .3, .7))
    if k < 1:
        with g.at(0, 0, 1, 0, 1 - k):
            ground(g, GY + 20, at=s - .3); u = P(g.t, s + .5, .7); corte(g, 780, GY + 20, 1.12, s - .5); arq(g, 400, 410, s, y=GY + 20, ra=(27, -80) if g.t > c else (15, -46), hold=None if g.t > c else "tabla")
            if g.t > c - .1:
                with g.at(780, GY + 20, 1.12): escalera(g, 380, 0, 6, 34, 31, c, .8, fill=ORL)
                g.tick(1360, 380, c + .8, 50, GREEN)
    if k > 0:
        with g.at(0, 0, 1, 0, k):
            lamina(g, 960, 540, 1240, 560, d - .3); g.re(420, 330, 1080, 420, d - .2, .6, c=AZ, w=13)
            Z = (("Cocina", 420, 330, 330, 210), ("Comedor", 420, 540, 330, 210), ("Living", 750, 330, 380, 420), ("Dormitorio", 1130, 330, 370, 210), ("Escritorio", 1130, 540, 370, 210))
            for i, (l, x, y, w, h) in enumerate(Z):
                p = ap(g, d + .2 + i * .22)
                if p > 0: g.rr(x + 9, y + 9, w - 18, h - 18, 10, OR if i == 4 else CEL, p); g.tx(l, x + w / 2, y + h / 2 + 16, 46, WH if i == 4 else NAVY, a=p)
@sc(Q("Si tiene un terreno vacío o una parcela"))
def f2(g, s, e):
    c = Q("lo caminamos"); m = Q("Le muestro por dónde"); o = Q("y cómo organizar lo que usted imagina"); g.title("¿Un terreno o *una parcela*?", s + .05, 150, 84, out=c - .15); g.title("*Lo caminamos*", c, 150, 96, out=m - .15); g.title("Por dónde *empezar a construir*", m, 150, 78, out=o - .15); g.title("Y cómo *organizar* lo que imagina", o, 150, 74)
    parcela(g, s - .5); g.el(1640, 320, 60, s, .3, fill=WARM, c=OR, w=8); ground(g, GY, at=s - .4); tree(g, 230, GY, 230, s); u = P(g.t, c, m - c + .4); x = lerp(330, 760, eio(u)); w_ = g.t * 7 if 0 < u < 1 else 0; arq(g, x, 370, s, walk=w_, ra=(27, -80) if g.t > m else (15, -46)); who(g, x + 190, GY, 330, "m", s, face=1.2, walk=w_, ra=(15, -46) if g.t < m else (24, -84))
    if g.t > m: g.re(1090, GY - 16, 520, 20, m, .3, c=NAR, w=8, fill=OR, fa=.4); g.arr(1350, 440, 1350, GY - 50, m + .2, .4, w=15, h=38) if g.t < o else 0
    if g.t > o: fantasma(g, 1100, GY - 16, 1.35) if g.t < o + .8 else house(g, 1100, GY - 16, 1.35, o + .7, d=.8)
@sc(Q("Si quiere subdividir"), paper=True)
def f3(g, s, e):
    m = Q("o sacarle el mejor partido"); r = Q("Revisamos qué tan factible"); a = Q("y qué alternativas tiene") - .55; g.title("¿Quiere *subdividir*?", s + .05, 150, 88, out=m - .15); g.title("¿O sacarle *el mejor partido*?", m, 150, 80, out=r - .15); g.title("Vemos si *es factible*", r, 150, 86, out=a - .15); g.title("Y qué *alternativas* tiene", a, 150, 84)
    k = eio(P(g.t, a - .3, .7))
    if k < 1:
        with g.at(0, 0, 1, 0, 1 - k): lote_planta(g, 900, 540, 1000, 520, s - .4, div=s + .5); mini(g, 640, 540, 1.3, MID, m) if g.t > m else 0; mini(g, 1150, 420, 1.1, OR, m + .2) if g.t > m else 0; mini(g, 1150, 660, 1.1, OR, m + .35) if g.t > m else 0; lens(g, lerp(640, 1160, .5 + .5 * math.sin((g.t - r) * 1.8 - 1.5)), 540, 125, r) if g.t > r else 0
    if k > 0:
        with g.at(0, 0, 1, 0, k):
            for i, l in enumerate("ABC"):
                with pop(g, 370 + i * 590, 540, a - .1 + i * .2):
                    cuadro(g, 0, 0, 530, 500, OR if i == 1 else hx("#C6D6EA")); g.num(l, -200, -190, 0, 40, OR if i == 1 else AZ); lote_planta(g, 0, 30, 430, 310, 0, div=0 if i == 0 else None)
                    if i == 0: mini(g, -110, 30, .8, MID); mini(g, 110, 30, .8, MID)
                    if i == 1: [mini(g, a_, b_, .62, OR) for a_ in (-120, 0, 120) for b_ in (-40, 90)]
                    if i == 2: mini(g, 0, 30, 1.55, MID)
@sc(Q("Si tiene un local comercial"))
def f4(g, s, e):
    i_ = Q("o una industria"); n = Q("miramos qué necesita su negocio"); x = Q("y qué le va a exigir la norma"); g.title("¿Un *local* o una *industria*?", s + .05, 150, 82, out=n - .15); g.title("Qué necesita *su negocio*", n, 150, 86, out=x - .15); g.title("Y qué le exige *la norma*", x, 150, 86)
    ground(g, GY, at=s - .3); local(g, 130, GY, 1.45, s, "SU LOCAL"); galpon(g, 1130, GY, 1.45, i_ - .2) if g.t > i_ - .2 else 0; arq(g, 975, 330, s + .2, ra=(24, -88) if g.t > x else (15, -46), hold=None if g.t > x else "tabla", look=math.sin(g.t * 1.6) if g.t < x else 0)
    if g.t > n:
        for j, l in enumerate(("Espacio", "Accesos", "Bodega")): p = ap(g, n + .15 + j * .2); (g.rr(150 + j * 210, 300, 196, 70, 35, WH, p), g.tx(l, 248 + j * 210, 348, 40, NAVY, a=p)) if p > 0 else 0
    libro(g, 1085, 300, .5, x, ("NORMA", "OGUC")) if g.t > x else 0
@sc(Q("Y si tiene un problema con el vecino"), paper=True)
def f5(g, s, e):
    x = Q("le explico qué dice la normativa"); a = Q("Así usted conversa con argumentos"); r = Q("y no con rabia"); g.title("¿Un problema *con el vecino*?", s + .05, 150, 80, out=x - .15); g.title("Le explico *la normativa*", x, 150, 86, out=a - .15); g.title("Conversa con *argumentos*…", a, 150, 84, out=r - .12); g.title("…y *no con rabia*", r, 150, 88)
    ground(g, GY, at=s - .3); cerca(g, 860, 1060, GY, 230, s); cal_ = g.t > a - .1; who(g, 600, GY, 420, "w", s, face=1.2 if cal_ else -1.5, ra=(24, -64) if cal_ else (22, -90), la=(-15, -46) if cal_ else (-22, -90)); who(g, 1320, GY, 430, "b", s, flip=True, face=1.1 if g.t > a + .6 else -1.5, ra=(15, -46) if cal_ else (22, -88), la=(-15, -46) if cal_ else (-22, -88))
    if not cal_:
        for q, xx in enumerate((600, 1320)): g.ln([(xx - 34, 330), (xx - 10, 296), (xx + 6, 330), (xx + 34, 292)], s + .3, .2, c=RED, w=11)
    if x < g.t < a - .1: arq(g, 230, 400, x - .2, ra=(26, -74)); libro(g, 430 if 0 else 960, 420, .9, x, ("NORMA", "OGUC"))
    if cal_: g.bub(560, 215, 520, 120, ["“La norma dice que…”"], a + .1, (640, 390), 44)
@sc(Q("La visita es sencilla"))
def f6(g, s, e):
    c = Q("usted me cuenta"); y = Q("yo escucho"); r = Q("y recorremos el lugar"); a = Q("Sin apuro"); q = Q("Me hace todas las preguntas"); g.title("La visita es *sencilla*", s + .05, 150, 90, out=c - .1); g.title("Usted me *cuenta*", c, 150, 90, out=y - .1); g.title("Yo *escucho*", y, 150, 96, out=r - .1); g.title("Recorremos *el lugar*", r, 150, 90, out=a - .1); g.title("*Sin apuro*", a, 150, 104, out=q - .12); g.title("Todas *sus preguntas*, una por una", q, 150, 74)
    ground(g, GY, at=s - .3); k = eio(P(g.t, r - .2, .5)) * (1 - eio(P(g.t, a - .25, .4)))
    if k < .99:
        with g.at(0, 0, 1, 0, 1 - k):
            sentado(g, 470, GY, 420, "w", face=1.2, ra=(30, -60 + 3 * math.sin(g.t * 5)), la=(24, -56)); mesa(g, 560, 1170, GY, 196, s - .3); taza(g, 700, GY - 219, .95); taza(g, 1030, GY - 219, .95); hoja(g, 865, GY - 232, .3, 1.45, s) if 0 else 0; arq(g, 1290, 420, s, flip=True, sit=True, face=1.3, la=(20, -52), ra=(26, -56) if g.t < y or g.t > r else (11, -80))
            if g.t < y: g.bub(560, 240, 420, 130, ["“Mire, lo que", "yo quiero es…”"], c, (540, 440), 44) if g.t > c else 0
            elif g.t < r:
                for j in range(3): rr = 105 + j * 38 + 8 * math.sin(g.t * 5); g.c.new_path(); g.c.arc(1290, 430, rr, 2.6, 3.7); g.c.set_line_width(10); g.c.set_source_rgba(*NAR, ap(g, y + j * .12) * (.95 - j * .2)); g.c.stroke()
            elif q > g.t > a - .1: clock(g, 865, 400, 105, a - .1, sp=.25)
            elif g.t >= q:
                for j in range(4):
                    t = q + .25 + j * .5
                    if g.t > t:
                        with pop(g, 640 + j * 150, 420, t): g.rr(-62, -80, 124, 150, 18, WH); g.tx("?", 0, 34, 116, OR); g.tick(44, 62, t + .45, 27, GREEN)
    if k > .01:
        with g.at(0, 0, 1, 0, k): house(g, 1040, GY, 1.55, r - 2, lit=.8); w = P(g.t, r - .2, 2); arq(g, 330 + 200 * w, 400, r - 2, walk=g.t * 7, hold="rollo"); who(g, 540 + 200 * w, GY, 380, "w", r - 2, face=1.3, walk=g.t * 7)
@sc(Q("Si tiene planos o certificados"), paper=True)
def f7(g, s, e):
    n = Q("Si no los tiene"); i_ = Q("la visita se hace igual"); g.title("¿Tiene *planos* o certificados?", s + .05, 150, 78, out=n - .15); g.title("¿No los tiene? *No se preocupe*", n, 150, 76, out=i_ - .12); g.title("La visita *se hace igual*", i_, 150, 88)
    k = eio(P(g.t, n - .1, .8)); arq(g, 960, 420, n + .1, face=1.4, la=(-24, -62), ra=(24, -62)); mesa(g, 240, 1680, GY, 180, s - .3); ground(g, GY, at=s - .3)
    if k < 1:
        with g.at(0, -500 * k, 1, 0, 1 - k): plano(g, 560, 440, 1.35, -.08); doc(g, 960, 420, 270, 340, s + .15, ("CERTIFICADO",), rot=.04, z=32, n=4, seal=s + .8); plano(g, 1360, 440, 1.35, .07)
    if k > 0: g.tx("Sin papeles", 620, 480, 76, GRIS, at=n); g.ln([(400, 456), (850, 452)], n + .4, .3, c=OR, w=9) if 0 else 0; taza(g, 1260, GY - 204, 1.2); g.tick(1420, 440, i_ + .3, 72, GREEN)
@sc(Q("Y si para responderle algo"))
def f8(g, s, e):
    d = Q("se lo digo"); p = Q("dónde pedirlo"); g.title("¿Falta *un documento*?", s + .05, 150, 86, out=d - .12); g.title("Se lo digo, y *dónde pedirlo*", d, 150, 82); ground(g, GY, at=s - .3); arq(g, 330, 420, s, ra=(26, -72) if g.t < d else (28, -82)); doc(g, 760, 500, 300, 390, s + .2, ("CERTIFICADO",), rot=-.04, n=4, z=36) ; g.tx("?", 800, 690, 200, OR, at=s + .7) if g.t < p else g.tick(840, 640, p + .4, 56, GREEN)
    bank(g, 1500, GY, 1.35, d, "MUNICIPALIDAD", c=OR) if g.t > d else 0; g.arr(960, 540, 1190, 590, d + .5, .5, w=16, h=40, bend=-.15)
@sc(Q("A veces siento que llego"), paper=True)
def f9(g, s, e):
    p = Q("un poco como un psicólogo"); o = Q("porque lo primero que hay que ordenar"); i_ = Q("es la idea del propietario"); g.title("Llego como *arquitecto*…", s + .05, 150, 84, out=p - .2); g.title("…y termino *un poco psicólogo*", p - .1, 150, 78, out=o - .1); g.title("Lo primero que hay que *ordenar*…", o, 150, 74, out=i_ - .12); g.title("…es *la idea*", i_, 150, 104)
    ground(g, GY, at=s - .3); sofa(g, 640, GY, 1.1, s - .2)
    with g.at(640, GY - 168, 1, -1.42): who(g, 0, 190, 400, "m", s, face=.6, la=(-9, -58), ra=(9, -58))
    arq(g, 1370, 430, s, flip=True, sit=True, la=(16, -50), ra=(20, -54), hold="tabla")
    enredo(g, 720, 380, 170, p - .3, 1.1, q=P(g.t, i_ - .1, 1.1), w=9, c=OR)
@sc(Q("Y a veces basta con"))
def f10(g, s, e):
    E_ = Q("La escalera por ejemplo"); c = Q("la casa mirando hacia"); t = Q("y de pronto todo calza") - .3; g.title("A veces basta *una buena idea*", s + .05, 150, 80, out=E_ - .15); g.title("La escalera, *en otro lugar*", E_, 150, 84, out=c - .15); g.title("La casa, *mirando hacia otro lado*", c, 150, 72, out=t - .15); g.title("Y de pronto *todo calza*", t, 150, 88)
    if g.t < E_ - .1: ampolleta(g, 960, 610, 1.45, s + .1)
    elif g.t < c - .1:
        with papel(g):
            lamina(g, 960, 540, 1180, 560, E_ - .1); g.re(460, 320, 1000, 440, E_ - .1, .2, c=AZ, w=13); g.ln([(960, 320), (960, 560)], E_, .1, c=AZ, w=10); u = eio(P(g.t, Q("en otro lugar") - .1, .8)); x = lerp(900, 480, u)
            g.re(490, 480 - 140, 130, 260, E_, .1, c=hx("#C6D6EA"), w=5, dash=(12, 10)) if u < 1 else 0
            for i in range(8): g.re(x + 10, 345 + i * 32, 130, 32, 0, 0, c=OR, w=6, fill=ORL, live=True) if 0 else g.ln([(x + 10, 345 + i * 32), (x + 140, 345 + i * 32), (x + 140, 377 + i * 32), (x + 10, 377 + i * 32)], 0, 0, close=True, c=OR, w=6, fill=hx("#FFE1C4"), live=True)
            g.tick(1420, 330, Q("en otro lugar") + .8, 50, GREEN)
    elif g.t < t - .1:
        ground(g, GY, at=c); g.el(1600, 340, 66, c, .2, fill=WARM, c=OR, w=9); glow(g, 1600, 340, 260, .6); tree(g, 260, GY, 210, c - 1); u = eio(P(g.t, c + .5, .9)); sx = lerp(-1, 1, u); sx = sx if abs(sx) > .06 else .06
        g.c.save(); g.c.translate(940, 0); g.c.scale(sx, 1); house(g, -300, GY, 1.7, c - 2, lit=.25 + .75 * u, ext=c - 2, ok=1); g.c.restore(); g.arr(760, 330, 1180, 330, c + .4, .6, w=15, h=38, bend=-.22)
    else:
        u = eio(P(g.t, t + .1, .5)); glow(g, 960, 540, 520, .55 * u); pieza(g, lerp(640, 850, u), 540, 1.75, OR, 1); pieza(g, lerp(1400, 850 + 385, u), 540, 1.75, MID, -1); g.tick(1500, 330, t + .7, 60, GREEN)
@sc(Q("Más de una persona me ha dicho"), paper=True)
def f11(g, s, e):
    c = Q("Ha sido muy clarificadora"); p = Q("Para eso voy"); g.title("Lo que me dicen *al despedirse*", s + .05, 150, 76, out=c - .15); g.title("*Para eso voy*", p, 150, 104)
    ground(g, GY, at=s - .3); house(g, 90, GY, 1.15, s - .3); who(g, 620, GY, 410, "w", s, face=1.5, ra=(24, -92) if math.sin(g.t * 6) > 0 else (20, -96)); who(g, 780, GY, 425, "m", s, face=1.4, ra=(15, -46)); arq(g, 1700, 420, s, flip=True, face=1.4, ra=saluda(g, 5))
    g.bub(880, 215, 700, 190, ["“Ha sido muy", "clarificadora su visita”"], c - .05, (850, 420), 54, fill=OR, c=WH)
@sc(Q("Y no me crea solo a mí"), tr="up")
def f12(g, s, e):
    t = Q("Le cuento tres casos"); g.title("No me crea *solo a mí*", s + .05, 150, 90, out=t - .12); g.title("Tres casos *de mis reseñas*", t, 150, 86); estrellitas(g, 960, 420, 62, s + .1)
    for i, l in enumerate(("El muro", "El vecino", "La fachada")):
        if g.t > t:
            with pop(g, 400 + i * 560, 660, t + .1 + i * .14), papel(g): cuadro(g, 0, 0, 500, 190); g.num(i + 1, -170, 0, 0, 52, OR); g.tx(l, -96, 20, 56, NAVY, "l")
def caso(g, n, s): g.num(n, 140, 142, s, 56, OR)
@sc(Q("Un cliente quería abrir"), paper=True)
def f13(g, s, e):
    n = Q("y no sabía si había"); r = Q("revisé los pilares"); d = Q("le dije qué refuerzo"); m = Q("Vimos los materiales"); et = Q("las etapas"); p = Q("y qué podía pasar"); caso(g, 1, s); g.title("Abrir una *puerta en un muro*", s + .05, 150, 80, out=n - .12); g.title("¿Hay que *reforzarlo*?", n, 150, 86, out=r - .12); g.title("Revisé *pilares y cadenas*", r, 150, 82, out=d - .12); g.title("Este es *el refuerzo*", d, 150, 86, out=m - .15); g.title("Y vimos *mucho más*", m, 150, 86)
    ground(g, GY, at=s - .3); X = 520 if g.t < m - .2 else lerp(520, 170, eio(P(g.t, m - .2, .6)))
    with g.at(X, 0):
        g.re(0, 260, 880, GY - 260, s - .3, .6, fill=hx("#FBE3D0"), w=9)
        for f in range(1, 9): g.ln([(0, 260 + f * 60), (880, 260 + f * 60)], s, .4, w=3); [g.ln([(k * 110 + (55 if f % 2 else 0), 260 + f * 60), (k * 110 + (55 if f % 2 else 0), 200 + f * 60)], s + .1, .2, w=3) for k in range(1, 8)]
        hi = g.t > r - .1; [g.re(a, 260, 56, GY - 260, s, .3, fill=OR if hi and g.t < d else hx("#CBD5E1"), w=7) for a in (0, 824)]; g.re(0, 260, 880, 50, s, .3, fill=OR if hi and g.t < d else hx("#CBD5E1"), w=7)
        g.re(340, 420, 200, GY - 420, s + .3, .5, c=OR, w=9, dash=(22, 16), fill=WH if g.t > d else None)
        if g.t > d: g.re(290, 370, 300, 52, d, .3, fill=OR, w=7); g.re(290, 420, 50, GY - 420, d + .15, .3, fill=OR, w=7); g.re(540, 420, 50, GY - 420, d + .15, .3, fill=OR, w=7)
        g.tx("?", 440, 660, 190, OR, at=n) if n < g.t < d else 0; lens(g, 440 + 390 * math.sin((g.t - r) * 1.6 - 1.4), 330, 95, r) if r < g.t < d else 0
    if g.t < m - .2: who(g, 330, GY, 360, "o", s, face=-.4 if g.t < d else 1.3, ra=(24, -64)); arq(g, 1590, 400, Q("Fui") - .1, flip=True, ra=(27, -80), hold=None)
    else: [(g.tick(1180, 400 + i * 130, t, 38, GREEN), g.tx(l, 1250, 422 + i * 130, 62, NAVY, "l", at=t)) for i, (t, l) in enumerate(((m, "Materiales"), (et, "Etapas"), (p, "Riesgos de no hacerlo")))]
@sc(Q("En otro caso una clienta"))
def f14(g, s, e):
    v = Q("Vimos en qué le afectaba"); a = Q("le di unos consejos"); caso(g, 2, s); g.title("La construcción *del vecino*", s + .05, 150, 82, out=v - .15); g.title("Vimos en qué *le afectaba*", v, 150, 84, out=a - .15); g.title("Y cómo *aislar mejor* su casa", a, 150, 80)
    ground(g, GY, at=s - .3); k = eio(P(g.t, a - .4, .7)); X = lerp(330, 640, k); house(g, X, GY, lerp(1.45, 1.75, k), s - .3, lit=lerp(.4, 1, k), smk=k > .5); abrigo(g, X, GY, 1.75, a + .3)
    if k < 1:
        with g.at(700 * k, 0, 1, 0, 1 - k): obra(g, 940, GY, 2.1); g.ln([(880, GY), (880, 320)], s + .3, .4, c=NAR, w=9, dash=(20, 16)); lens(g, 880, 540 + 60 * math.sin(g.t * 2), 105, v) if g.t > v else 0
    who(g, lerp(190, 440, k), GY, 370, "w", s, face=lerp(-1.1, 1.5, k), ra=(15, -46) if k < 1 else (20, -96), la=(-15, -46) if k < 1 else (-20, -96)); arq(g, 1480, 400, a + .3, flip=True, ra=(27, -78))
@sc(Q("En otro caso otro cliente"), paper=True)
def f15(g, s, e):
    c = Q("Vimos cómo se podía hacer"); r = Q("qué resultado podía esperar"); p = Q("y cuáles eran los pasos") - .3; caso(g, 3, s); g.title("Ampliar y *cambiar la fachada*", s + .05, 150, 78, out=c - .15); g.title("*Cómo* se podía hacer", c, 150, 86, out=r - .12); g.title("Qué *resultado* esperar", r, 150, 86, out=p - .12); g.title("Y cuáles eran *los pasos*", p, 150, 84)
    ground(g, GY, at=s - .3); u = eio(P(g.t, r - .3, .7)); house(g, 330, GY, 1.5, s - .3, fl2=c if g.t > c else None, ext=c + .3 if g.t > c else None, ok=u, lit=.7); plano(g, 1420, 410, 1.35, .05) if c < g.t < p else 0; who(g, 200, GY, 360, "m", s, face=1.2 if g.t > r else .2, ra=(22, -92) if g.t > r else (15, -46))
    if g.t > p - .1: [(g.num(i + 1, 1220 + i * 190, 660 - i * 110, p + i * .22, 62, OR), g.ln([(1220 + i * 190 + 66, 640 - i * 110), (1220 + i * 190 + 128, 600 - i * 110)], p + .15 + i * .22, .2, c=AZ, w=9) if i < 2 else 0) for i in range(3)]
@sc(Q("Sabe para quién recomienda"))
def f16(g, s, e):
    n = Q("Para los que"); g.title("¿Para quién *la recomienda*?", s + .05, 165, 80); estrellitas(g, 960, 310, 44, s + .1)
    if g.t > n - .1:
        with pop(g, 960, 590, n - .1), papel(g): cuadro(g, 0, 0, 1240, 380); g.tx("Para los que", 0, -40, 78, NAVY); g.tx("“no saben por dónde empezar”", 0, 74, 70, OR)
@sc(Q("Y después"), paper=True)
def f17(g, s, e):
    n = Q("si lo suyo"); d = Q("En los días siguientes"); c = Q("y como ya conozco el lugar"); a = Q("no es un número al aire"); g.title("¿Y *después*?", s + .05, 150, 92, out=n - .1); g.title("Si necesita *proyecto o trámite*…", n, 150, 74, out=d - .15); g.title("Le envío *mi presupuesto*", d, 150, 84, out=c - .15); g.title("Ya *conozco el lugar*", c, 150, 86, out=a - .12); g.title("No es un *número al aire*", a, 150, 84)
    ground(g, GY, at=s - .3); arq(g, 300, 410, s, ra=(26, -66) if d - .1 < g.t < c else (15, -46), hold=None if g.t > d - .1 else "rollo")
    if g.t < d - .1: plano(g, 860, 520, 1.6, -.04); carpeta(g, 1360, 530, 1.4, .05, "TRÁMITE")
    elif g.t < c - .1: u = eio(P(g.t, Q("le envío mi presupuesto") - .1, 1.2)); cal(g, 700 if 0 else 1000, 330, .0001, d, "", "", "") if 0 else 0; sobre(g, lerp(520, 1180, u), 520 - 120 * math.sin(math.pi * u), 1.25, d); who(g, 1560, GY, 410, "w", d - .5, flip=True, face=1.3, ra=(24, -66)); g.tx("PRESUPUESTO", lerp(520, 1180, u), 694 - 120 * math.sin(math.pi * u), 40, NAVY, at=d + .2)
    else:
        house(g, 620, GY, 1.4, c - .5); pin(g, 1010 if 0 else 560, GY, 90, c - .2) if 0 else 0; k = P(g.t, a, 1.5); y = lerp(560, 300, k)
        with pop(g, 1450, y, c): g.ln([(0, 110), (-14, 190), (8, 260)], 0, 0, w=5, smooth=True); shape(g, [(0, -120), (92, -76), (96, 24), (0, 110), (-96, 24), (-92, -76)], OR, 7); g.tx("$ ?", 0, 28, 84, WH)
        g.crs(1450, y, 300, a + .6, RED, 24)
# ================= 7 OFERTA
@sc(Q("Si usted también quiere ordenar"), tr="up")
def h1(g, s, e):
    d = Q("dé el primer paso"); g.title("Ordene *su idea*", s + .05, 150, 92, out=d - .12); g.title("Dé *el primer paso*", d, 150, 92); ground(g, GY, at=s); enredo(g, 960, 500, 270, s - .5, .1, q=P(g.t, s + .7, 1.1), w=10); who(g, 420, GY, 420, "w", s, face=1.3, ra=(24, -64)); [who(g, 1430 + i * 170, GY, (420, 390)[i], "mo"[i], s + i * .1, flip=True, face=1.3) for i in range(2)]
def boton(g, s, y=470, z=78, txt="Agendar mi visita"):
    glow(g, 960, y + 60, 700, .25); g.btn(960, y, txt, at=s, z=z, press=s + 1.0)
    for i in range(3): yy = y + 150 + 12 * math.sin(g.t * 7); g.ln([(860, yy + i * 58), (960, yy + 44 + i * 58), (1060, yy + i * 58)], s + .2 + i * .1, .2, c=NAR, w=18, live=True)
@sc(Q("haga clic en el botón de abajo"), lead=.2)
def h2(g, s, e):
    c = Q("indique la comuna"); p = Q("y pida su visita", 7); r = Q("Del resto me encargo yo"); g.title("Toque *el botón de abajo*", s + .05, 165, 86, out=c - .15); g.title("Su *comuna* y el tipo de propiedad", c, 150, 72, out=p - .12); g.title("Y pida *su visita*", p, 150, 90, out=r - .12); g.title("Del resto *me encargo yo*", r, 150, 86); k = eio(P(g.t, c - .3, .5))
    if k < 1:
        with g.at(0, 200 * k, 1, 0, 1 - k): boton(g, s)
    if g.t > c - .3:
        fono_agenda(g, lerp(960, 560, eio(P(g.t, r - .3, .6))), 556, .86, c - .4, cl((g.t - c) / (p - c)), press=p + .1, send=p + .7)
        if g.t > r - .2: ground(g, GY + 30, 860, 1880, at=r - .2); house(g, 1290, GY + 30, 1.2, r - .2, d=.5); arq(g, lerp(960, 1190, eio(P(g.t, r, .9))), 340, r - .2, y=GY + 30, walk=g.t * 9 if g.t < r + .9 else 0, hold="rollo")
# ================= 8 POR QUÉ ES PAGADA
@sc(Q("las cuentas claras"), paper=True)
def i1(g, s, e):
    p = Q("Esta asesoría es pagada"); w = Q("y le explico por qué"); g.title("Las cuentas *claras*", s + .05, 165, 92, out=p - .15); g.title("Es *pagada*", p, 165, 110, out=w - .1); g.title("Le explico *por qué*", w, 165, 92); foto(g, PORT[0], 960, 560, 185, s); [coin(g, 960 + d * (420 + (j % 2) * 120), 440 + j * 110, 56, p + j * .07) for d in (-1, 1) for j in range(3)]
@sc(Q("Opiniones gratis"))
def i2(g, s, e):
    l = Q("Lo que yo le llevo"); g.title("Opiniones *gratis* ya tiene varias", s + .05, 150, 74, out=l - .15); g.title("Lo mío *es distinto*", l, 150, 92); ground(g, GY, at=s); k = eio(P(g.t, l - .3, .7))
    if k < 1:
        for i in range(3):
            with g.at(0, 0, 1, 0, 1 - k): who(g, 480 + i * 480, GY, 380, "mbo"[i], s + i * .1, face=.8, ra=(24, -72)); g.bub(360 + i * 480, 250, 260, 120, ["$0"], s + .2 + i * .18, (490 + i * 480, 415), 66)
    if k > 0:
        with g.at(0, 0, 1, 0, k): glow(g, 960, 540, 520, .45); arq(g, 960, 520, l - .3, face=1.4, la=(-26, -66), ra=(26, -66)); plano(g, 480, 560, 1.4, -.08); libro(g, 1440, 550, 1, l, ("NORMA", "OGUC"))
@sc(Q("Le dedico entre"), paper=True)
def i3(g, s, e):
    p = Q("en su propiedad", 8); t = Q("y pongo todo lo que sé"); g.title("*45 minutos a 1 hora*", s + .05, 150, 90, out=t - .15); g.title("*Todo lo que sé*, para su idea", t, 150, 78); ground(g, GY, at=s - .2)
    if g.t < t - .1:
        clock(g, 620, 510, 215, s, sp=0); u = P(g.t, s + .4, 2.2); g.c.new_path(); g.c.move_to(620, 510); g.c.arc(620, 510, 178, -1.57, -1.57 + 6.28 * lerp(0, .97, eio(u))); g.c.close_path(); g.c.set_source_rgba(*OR, .35); g.c.fill(); house(g, 1100, GY, 1.4, s); arq(g, 960, 370, p - .2, ra=saluda(g)) if g.t > p - .2 else 0
    else:
        enredo(g, 1330, 500, 230, t - .3, .3, q=P(g.t, t + .6, 1.4), w=10, c=OR); arq(g, 420, 440, t - .4, face=1.3, ra=(26, -72)); g.arr(640, 540, 950, 520, t, .5, w=18, h=46)
@sc(Q("Mi tiempo vale"))
def i4(g, s, e):
    y = Q("y el suyo también"); n = Q("Por eso ninguno de los dos"); g.title("Mi tiempo *vale*", s + .05, 150, 96, out=y - .12); g.title("Y el suyo *también*", y, 150, 96, out=n - .15); g.title("Ninguno *lo va a perder*", n, 150, 86); arq(g, 560, 260, s, y=545, face=1.3); clock(g, 560, 670, 120, s, sp=1); ground(g, GY + 40, at=s) if 0 else 0
    if g.t > y - .1: who(g, 1360, 545, 260, "w", y - .1, face=1.3); clock(g, 1360, 670, 120, y, sp=1)
    if g.t > n: g.tx("=", 960, 700, 190, NAR, at=n); g.tick(960, 420, n + .4, 66, GREEN)
@sc(Q("el valor se le confirma"), paper=True)
def i5(g, s, e):
    n = Q("no lo obliga a contratarme"); g.title("El valor *se confirma al agendar*", s + .05, 150, 74, out=n - .4); g.title("*No lo obliga* a contratarme", n - .3, 150, 80)
    if g.t < n - .4: fono_agenda(g, 960, 556, .86, s - .2, 1, send=s + .8)
    else: ground(g, GY, at=n - .4); arq(g, 420, 430, n - .4, face=1.4, la=(-24, -64), ra=(24, -64)); who(g, 1420, GY, 430, "m", n - .4, face=1.4, la=(-20, -92), ra=(20, -92)); doc(g, 920, 510, 320, 420, n - .3, ("CONTRATO",), n=5, z=42); g.stamp("SIN COMPROMISO", 920, 560, n + .5, 58, GREEN, -.12)
@sc(Q("Si lo que tiene en mente"))
def i6(g, s, e):
    d = Q("se lo voy a decir"); a = Q("aunque yo me quede"); g.title("¿Y si *no le conviene*?", s + .05, 150, 88, out=d - .12); g.title("*Se lo voy a decir*", d, 150, 96, out=a - .15); g.title("Aunque me quede *sin el proyecto*", a, 150, 74); ground(g, GY, at=s); arq(g, 430, 430, s, face=.5, ra=(24, -62)); who(g, 1480, GY, 420, "w", s, flip=True, face=.1 if g.t < d + .5 else 1.1, ra=(24, -60)); hoja(g, 1290, 520, .5, -.08, s + .2)
    g.bub(610, 250, 560, 150, ["Guarde su plata:", "así no le conviene."], d + .1, (560, 480), 46); k = eio(P(g.t, a + .1, 1.6)); carpeta(g, lerp(860, 990, k), 610 + 112 * k * k, 1.0, .55 * k, "PROYECTO") if g.t > a - .1 else 0
# ================= 9 IMAGÍNESE
@sc(Q("Imagínese el día siguiente"), paper=True)
def j1(g, s, e):
    v = Q("usted vuelve a pararse"); t = Q("el terreno es el mismo"); m = Q("el muro es el mismo"); a = Q("pero ahora usted mira y ve"); g.title("Imagínese *el día siguiente*", s + .05, 150, 82, out=v - .15); g.title("El *mismo lugar*", v, 150, 92, out=t - .12); g.title("El *mismo terreno*", t, 150, 92, out=m - .12); g.title("El *mismo muro*", m, 150, 92, out=a - .15); g.title("Pero ahora *usted ve*", a, 150, 92)
    ground(g, GY, at=s - .3); cordillera(g, 680, at=s - .5); g.el(330, 330, 60, s, .3, fill=WARM, c=OR, w=8); lote(g, 760, 900); g.re(1500, GY - 170, 260, 170, s - .3, .2, fill=hx("#FBE3D0"), w=7); g.el(1630, GY - 85, 175, m, .3, ry=125, c=OR, w=10) if m < g.t < a else 0; who(g, 470, GY, 420, "w", s, face=.3 if g.t < a else 1.5, ra=(15, -46) if g.t < a else (24, -86))
    if g.t > a: fantasma(g, 930, GY, 1.6)
@sc(Q("Aquí va la entrada"))
def j2(g, s, e):
    a = Q("allá la escalera"); p = Q("Esto se hace primero"); q = Q("y esto se hace después"); o = Q("La idea ya no da vueltas"); r = Q("tiene un orden"); g.title("Aquí, *la entrada*", s + .05, 150, 90, out=a - .1); g.title("Allá, *la escalera*", a, 150, 90, out=p - .12); g.title("Esto se hace *primero*", p, 150, 88, out=q - .1); g.title("Y esto, *después*", q, 150, 90, out=o - .15); g.title("Ya *no da vueltas*", o, 150, 90, out=r - .1); g.title("Tiene *un orden*", r, 150, 104)
    if g.t < o - .15:
        ground(g, GY + 20, at=s - .3); X, Y, Z = 640, GY + 20, 1.12; corte(g, X, Y, Z, s - .5)
        with g.at(X, Y, Z):
            g.re(150, -120, 70, 120, s, .3, fill=OR, w=7)
            if g.t > a: escalera(g, 330, 0, 6, 34, 31, a, .6, fill=ORL)
        g.arr(520, 620, 780, 740, s + .1, .4, w=15, h=38) if g.t < p else 0; g.arr(1480, 560, 1260, 690, a + .1, .4, w=15, h=38) if a < g.t < p else 0
        if g.t > p: g.num(1, 846, 620, p, 54, OR); 
        if g.t > q: g.num(2, 980, 480, q, 58, AZ); g.num(3, 1200, 480, q + .25, 58, AZ)
        who(g, 380, GY + 20, 390, "w", s, face=1.4, ra=(26, -80))
    else: glow(g, 960, 520, 540, .5); enredo(g, 960, 510, 310, o - 1, .1, q=P(g.t, o + .1, 1.1), w=11); who(g, 360, GY, 400, "w", o - .4, face=1.4, la=(-20, -96), ra=(20, -96)); ground(g, GY, at=o - .2)
@sc(Q("haga clic abajo"), lead=.18, tr="up")
def j3(g, s, e): g.title("Pida *su visita*", s + .05, 170, 96); boton(g, s, 450)
# ================= 10 ADVERTENCIA
@sc(Q("Piense en esto"), paper=True)
def k1(g, s, e):
    n = Q("no cuesta plata"); c = Q("Cambiar cuando ya está construido"); d = Q("sí que cuesta dinero"); g.title("Piense *en esto*", s + .05, 150, 92, out=Q("cambiar una idea") - .1); g.title("Cambiar *una idea*…", Q("cambiar una idea"), 150, 86, out=n - .1); g.title("…*no cuesta plata*", n, 150, 92, out=c - .15); g.title("Cambiarla *ya construida*…", c, 150, 80, out=d - .1); g.title("…*sí cuesta*", d, 150, 104)
    ground(g, GY, at=s - .2); hoja(g, 460, 510, 1.15, -.04, s, dib=s + .1); pencil(g, 640 + 20 * math.sin(g.t * 6), 560, 1.1, .5) if g.t < c else 0; g.tx("$0", 740, 700, 100, GREEN, at=n)
    if g.t > c - .2:
        obra(g, 900, GY, 1.75); obrero(g, 1720, GY, 350, True, face=-.7, ra=(12, -80), at=c); mazo(g, 1560, GY - 180, 1, -.5 + .5 * math.sin(g.t * 6))
        for i in range(8):
            u = (g.t - d) * .8 - i * .13
            if 0 < u < 1: coin(g, 960 + (i * 97) % 560, 460 - 230 * u, 42)
@sc(Q("Y usted va a tomar una decisión"), night=1)
def k2(g, s, e):
    v = Q("con visita o sin visita"); c = Q("con claridad", 10); a = Q("o a ciegas"); g.title("La decisión *la tomará igual*", s + .05, 150, 78, out=v - .12); g.title("Con visita o *sin visita*", v, 150, 86, out=c - .3); g.title("*Con claridad*…", c - .1, 150, 96, out=a - .1); g.title("…o *a ciegas*", a, 150, 96)
    ground(g, GY, at=s); (g.arr(800, 560, 520, 560, v - .3, .5, w=20, h=50), g.arr(1120, 560, 1400, 560, v, .5, w=20, h=50, c=hx("#7C8AA5"))) if g.t < c - .2 else 0
    if g.t < c - .2: who(g, 960, GY, 360, "m", s, face=-.2, look=math.sin(g.t * 2.4)); g.tx("Con visita", 420, 470, 70, NAR, at=v); g.tx("Sin visita", 1500, 470, 70, hx("#A9B6CC"), at=v + .4)
    else:
        glow(g, 440, 540, 460, .6); house(g, 270, GY, 1.05, c - .4); who(g, 690, GY, 360, "m", c - .3, face=1.5, la=(-20, -96), ra=(20, -96)); ampolleta(g, 520, 370, .62, c)
        if g.t > a - .1:
            w = g.t * 5; x = 1330 + 60 * math.sin(g.t * 1.5); who(g, x, GY, 360, "m", a - .1, face=-1, la=(-26, -72), ra=(26, -72)); g.rr(x - 38, GY - 335, 76, 26, 8, OR); g.tx("?", 1580, 520, 170, NAR, at=a)
# ================= 11 TERCER LLAMADO
@sc(Q("Así que no le pregunte"), paper=True)
def l1(g, s, e):
    p = Q("Pida su visita ahora"); g.title("No le pregunte *a una persona más*", s + .05, 150, 72, out=p - .12); g.title("Pida su visita *ahora*", p, 150, 92); ground(g, GY, at=s); k = eio(P(g.t, p - .2, .5)); [who(g, x + (600 if x > 960 else -600) * k, GY, 370, kk, s + i * .06, flip=x > 960, face=.8, ra=(24, -74)) for i, (x, kk) in enumerate(((330, "m"), (1330, "b"), (1590, "o")))]
    who(g, 720, GY, 400, "w", s, face=-.6 if g.t < p else 1.4, la=(-9, -90) if g.t < p else (-15, -46), ra=(9, -90) if g.t < p else (24, -78)); g.btn(1210, 560, "Agendar mi visita", p, 66, press=p + .7) if g.t > p else 0
@sc(Q("Las hago yo mismo"))
def l2(g, s, e):
    c = Q("así que caben pocas"); g.title("Las hago *yo mismo*", s + .05, 150, 92, out=c - .12); g.title("Caben *pocas a la semana*", c, 150, 82)
    if g.t < c - .15: glow(g, 960, 540, 500, .45); arq(g, 960, 540, s - .1, face=1.4, la=(-16, -46), ra=(5, -62))
    else: semana(g, 960, 540, c - .2, {(0, 0): c + .5, (1, 1): c + .65, (2, 0): c + .8, (4, 1): c + .95, (3, 0): c + 1.1, (5, 0): c + 1.25, (0, 1): c + 1.4})
@sc(Q("y si su propiedad queda"), paper=True)
def l3(g, s, e):
    v = Q("vemos la opción de una videollamada"); g.title("¿Queda *muy lejos*?", s + .05, 150, 92, out=v - .12); g.title("Lo vemos por *videollamada*", v, 150, 80); ground(g, GY, at=s); cordillera(g, 690, 900, 1980, s - .3); house(g, 1500, GY - 6, .72, s); g.ln([(420, GY - 20), (1000, GY - 60), (1480, GY - 20)], s + .2, .7, c=OR, w=9, smooth=True, dash=(8, 26)); arq(g, 300, 400, s, look=.6) if g.t < v - .1 else 0
    if g.t > v - .15:
        with pop(g, 760, 505, v - .1): g.sh(-430, -270, 860, 520, 24); g.rr(-430, -270, 860, 520, 26, NAVY, 1, AZ, 6); g.rr(-404, -244, 808, 468, 14, MID); g.c.save(); g.c.rectangle(-404, -244, 808, 468); g.c.clip(); arq(g, -130, 640, 0, y=470, face=1.4, ra=saluda(g, 4)); g.c.restore(); g.rr(150, 20, 230, 180, 12, DEEP, 1, WH, 4); g.c.save(); g.c.rectangle(150, 20, 230, 180); g.c.clip(); who(g, 265, 330, 300, "w", 0, face=1.3); g.c.restore()
@sc(Q("El botón está aquí abajo"), lead=.2, tr="up")
def l4(g, s, e): g.title("El botón está *aquí abajo*", s + .05, 170, 88); boton(g, s)
# ================= 12 RESEÑAS Y DESPEDIDA
@sc(Q("Más abajo puede leer"), paper=True)
def m1(g, s, e):
    v = Q("Va a ver que hay una palabra"); c = Q("claro", 12); a = Q("una asesoría clara"); q = Q("Eso es lo que quiero dejarle"); g.title("Lea lo que dicen *mis clientes*", s + .05, 150, 78, out=v - .15); g.title("Una palabra *se repite*…", v, 150, 82, out=c - .12); g.title("*Claridad*", c, 150, 120, out=a - .12) if 0 else 0; g.title("Una asesoría *clara*", a, 150, 92, out=q - .12); g.title("Eso quiero *dejarle a usted*", q, 150, 82)
    for i, (l, x, y) in enumerate((("claro", 380, 400), ("clara", 960, 400), ("claro y conciso", 1540, 400), ("claramente", 380, 660), ("clara y precisa", 960, 660), ("esclarecedora", 1540, 660))):
        with pop(g, x, y, s + .2 + i * .13):
            hi = g.t > c - .05; cuadro(g, 0, 0, 530, 220, OR if hi else hx("#C6D6EA")); [star(g, -96 + j * 48, -50, 21, s + .3 + i * .13 + j * .04, hx("#F59E0B")) for j in range(5)]
            if hi: g.tx(l, 0, 58, 64, OR, at=c + i * .1)
            else: g.ln([(-190, 20), (190, 20)], s + .4, .3, c=hx("#C6D6EA"), w=12); g.ln([(-190, 62), (90, 62)], s + .5, .3, c=hx("#C6D6EA"), w=12)
@sc(Q("Soy Patricio Becar", 12), paper=True, tr="up")
def m2(g, s, e):
    u = Q("Usted muéstreme el lugar"); y = Q("y yo le ayudo a ordenar"); n = Q("Nos vemos en su domicilio"); L = PORT[1]; p = ap(g, s + .1, .5); z = 420 / L.get_width(); k = eio(P(g.t, u - .3, .7))
    g.c.save(); g.c.translate(960 - 210, lerp(210, 185, k)); g.c.scale(z, z); g.c.set_source_surface(L, 0, 0); g.c.paint_with_alpha(p); g.c.restore()
    ground(g, GY + 40, at=s); foto(g, PORT[0], 620, 600, 92, s + .2); g.tx("Patricio Becar Elissegaray", 745, 585, 60, NAVY, "l", at=s + .3); g.tx("Arquitecto, Universidad de Chile, desde el año 1999", 747, 638, 36, AZ, "l", "Inter SemiBold", at=s + .4)
    g.btn(960, 765, "Agendar mi visita", at=u, z=56, press=n + .5) if g.t > u else 0
    house(g, 60, GY + 40, .95, u, lit=.8) if g.t > u else 0; enredo(g, 1690, 742, 116, u, .8, q=P(g.t, y + .3, 1.2), c=OR, w=8)
