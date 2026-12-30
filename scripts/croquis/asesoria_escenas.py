# Croquis de /asesoria-arquitectonica-terreno. Usa los dibujos de su VSL.
# Correr en una carpeta con words.json, foto.png y logo_c.png:  python3 .../croquis/asesoria_escenas.py DESTINO
import sys, os
AQ = os.path.dirname(os.path.abspath(__file__)); S_ = os.path.join(AQ, "..")
sys.path[:0] = [os.path.join(S_, d) for d in ("vsl-asesoria", "vsl-permiso", "vsl-regularizacion")]
import rv, dib
from dib import *
from PIL import Image
DEST = sys.argv[1]; T = 30.0; N = "asesoria-arquitectonica-terreno"
dib.PORT[0] = cairo.ImageSurface.create_from_png("foto.png"); BG = {k: rv.bgs(k) for k in ("az", "pap", "no")}
def shot(nom, bg, f, box, size, q=86):
    s, c = rv.surf(); c.set_source_surface(BG[bg], 0, 0); c.paint(); f(G(c, T, bg == "pap", T)); s.flush()
    im = Image.frombuffer("RGB", (W, H), bytes(s.get_data()), "raw", "BGRX", 0, 1).crop(box).resize(size, Image.LANCZOS)
    p = f"{DEST}/{N}-{nom}"; im.save(p, quality=q); print(p, im.size, os.path.getsize(p) // 1024, "KB")
D = ((360, 240, 1560, 960), (900, 540))
def dudas(g):
    cordillera(g, 690, at=-9); ground(g, GY, -60, 1980, at=-9); lote(g, 850, 560, -9); who(g, 640, GY, 440, "w", -9, face=-.8, ra=(9, -88), la=(-9, -88))
    for x, y, z, c in ((840, 520, 150, AZ), (1030, 400, 210, OR), (1270, 560, 160, AZ), (1420, 400, 190, OR)): g.tx("?", x, y, z, c)
def opinan(g):
    ground(g, GY, -60, 1980, at=-9); who(g, 960, GY, 330, "w", -9, face=-.8, la=(-9, -88), ra=(9, -88)); obrero(g, 560, GY, 345, face=.9, ra=(24, -62)); who(g, 1360, GY, 345, "b", -9, flip=True, face=.9, ra=(24, -62))
    g.bub(400, 262, 400, 150, ["“Ese muro se", "bota no más”"], -9, (575, 448), 44); g.bub(1130, 262, 390, 150, ["“¡Ni se le", "ocurra!”"], -9, (1348, 448), 46)
def peor(g):
    g.ln([(200, 560), (560, 590), (760, 680), (900, 800), (1180, 812), (1360, 680), (1640, 590)], -9, .1, smooth=True, w=8); tree(g, 470, 585, 170, -9); house(g, 880, 806, 1.05, -9, lit=.2, smk=False)
    shape(g, [(820, 816), (980, 788), (1160, 796), (1300, 814), (1160, 846), (960, 850)], hx("#7DB3E8"), 5); nube(g, 1050, 356, .5, -9)
    for i in range(9): u = (i * .37) % 1; x = 900 + i * 38; g.ln([(x, 440 + u * 230), (x - 12, 476 + u * 230)], -9, .05, c=MID, w=7)
    g.stamp("AQUÍ NO", 1370, 560, -9, 66, RED, -.1); who(g, 640, 640, 210, "m", -9, face=-1.3, la=(-9, -88), ra=(9, -88))
P_ = ((400, 230, 1520, 860), (720, 405))
def p1(g): fono_agenda(g, 960, 548, .78, -9, .3); cal(g, 620, 520, 1.0, -9, "ENERO", "12", "10:00"); g.tick(1300, 520, -9, 74, GREEN)
def p2(g): ground(g, GY, -60, 1980, at=-9); house(g, 1010, GY, 1.35, -9, lit=.8); arq(g, 640, 400, -9, ra=(24, -66)); who(g, 830, GY, 380, "w", -9, flip=True, face=1.3, ra=(24, -72))
def p3(g):
    ground(g, GY, -60, 1980, at=-9); glow(g, 1090, 500, 380, .5); enredo(g, 1100, 500, 215, -9, .1, q=1, w=11); arq(g, 620, 420, -9, ra=(27, -74))
def p4(g): ground(g, GY, -60, 1980, at=-9); arq(g, 640, 420, -9, ra=(27, -70)); sobre(g, 1040, 520, 1.5, -9); g.tx("PRESUPUESTO", 1040, 720, 52, WH if not g.paper else NAVY); g.tick(1290, 420, -9, 52, GREEN)
C_ = ((560, 330, 1360, 780), (480, 270))
def caso(k, z=2.0):
    def f(g): ico(g, k, 960, 575, z)
    return f
def ampliar(g): ground(g, 760, 400, 1500, at=-9); corte(g, 700, 760, .72, -9); [escalera(h, 330, 0, 6, 34, 31, -9, .1) for h in [g.at(700, 760, .72).__enter__()]]
def subdiv(g): lote_planta(g, 960, 555, 660, 330, -9, div=-9); mini(g, 795, 555, 1.0, MID); mini(g, 1125, 555, 1.0, OR)
def vec(g): ground(g, 760, 400, 1500, at=-9); house(g, 590, 760, .92, -9, lit=.6, smk=False); obra(g, 970, 760, .98); g.ln([(938, 760), (938, 440)], -9, .1, c=OR, w=8, dash=(18, 14))
def negocio(g): ground(g, 760, 400, 1500, at=-9); local(g, 575, 760, .86, -9, "LOCAL"); galpon(g, 975, 760, .82, -9, "")
def terreno(g): cordillera(g, 690, 380, 2400, -9, h=.8); ground(g, 760, 400, 1500, at=-9); cerca(g, 570, 760, 760, 66, -9); tree(g, 700, 760, 170, -9); [g.ln([(a, 760), (a, 680)], -9, .1, c=OR, w=10) for a in (880, 1300)]; g.ln([(880, 706), (1090, 718), (1300, 706)], -9, .1, c=ORL, w=5, smooth=True); g.arr(1090, 470, 1090, 670, -9, .1, w=13, h=34)
def otro(g): enredo(g, 900, 550, 170, -9, .1, w=10, c=OR); g.tx("?", 1190, 640, 260, AZ)
def portada(g):
    cordillera(g, 1000, -120, 1920, -9, h=1.25); ground(g, 1000, -60, 1980, at=-9); lote_ = [g.ln([(a, 1000), (a, 916)], -9, .1, c=OR, w=10) for a in (60, 330)]; g.ln([(60, 940), (195, 952), (330, 940)], -9, .1, c=ORL, w=5, smooth=True)
    tree(g, 395, 1000, 190, -9); house(g, 450, 1000, 1.05, -9, lit=.9, ext=-9, ok=1); local(g, 1120, 1000, .92, -9, "LOCAL"); galpon(g, 1540, 1000, .8, -9, ""); pin(g, 195, 1000, 118, -9)
def og(g):
    g.title("¿No sabe por dónde empezar?|*Voy y le ordeno la idea*", -9, 330, 80); portada(g)
shot("dudas.webp", "pap", dudas, *D); shot("opiniones.webp", "pap", opinan, *D); shot("mal-lugar.webp", "pap", peor, *D)
for i, f in enumerate((p1, p2, p3, p4), 1): shot(f"paso-{i}.webp", "az", f, *P_)
for n, f in (("ampliacion", ampliar), ("terreno-parcela", terreno), ("subdividir", subdiv), ("local-industria", negocio), ("vecino", vec), ("otra-duda", otro)): shot(f"caso-{n}.webp", "pap", f, *C_)
shot("portada.webp", "az", portada, (0, 396, 1920, 1080), (1440, 513)); shot("og.jpg", "az", og, (0, 36, 1920, 1044), (1200, 630), 88)
