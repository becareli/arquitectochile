# Casas de /plan-de-obra: renders propios de Patricio llevados a croquis de línea blanca.
# Cada casa llega recortada (sp_<nombre>.png, con transparencia) y aquí se le agrega suelo, árboles y personas.
# Uso (desde scripts/vsl-regularizacion): PYTHONPATH=.:../croquis python3 ../croquis/plan_obra_casas.py <carpeta sp> <salida>
from permiso_escenas import *
SP, OUT = sys.argv[1], sys.argv[2]
_im = {}


def sp(g, n, x, y, k):
    """pega la casa: (x, y) es la esquina superior izquierda y k la escala sobre 1440 px"""
    s = _im.setdefault(n, g_surface(f"{SP}/sp_{n}.png"))
    g.c.save(); g.c.translate(x, y); g.c.scale(k / 2, k / 2); g.c.set_source_surface(s, 0, 0); g.c.paint(); g.c.restore()


def g_surface(p):
    return cairo.ImageSurface.create_from_png(p)


def amalia(g):
    ground(g, 792, 40, 1880)
    for x, h in ((150, 300), (270, 230), (1640, 330), (1770, 250)): tree(g, x, 792, h)
    glow(g, 900, 640, 520, .28)
    sp(g, "amalia", 100, 118, 1.36)
    who(g, 300, 868, 140, "w", face=1.2); who(g, 354, 872, 94, "b", face=1.2)


def antonia(g):
    ground(g, 800, 40, 1880)
    for x, h in ((130, 330), (1800, 300)): tree(g, x, 800, h)
    glow(g, 960, 560, 560, .25)
    sp(g, "antonia", 190, 215, 1.08)
    who(g, 1500, 880, 185, "m", face=1.2, flip=True); who(g, 1570, 884, 176, "w", face=1.2, flip=True)


def anastasia(g):
    ground(g, 800, 40, 1880)
    for x, h in ((190, 300), (310, 390), (1560, 330), (1690, 420), (1810, 280)): tree(g, x, 800, h)
    glow(g, 840, 560, 560, .28)
    sp(g, "anastasia", 210, 110, 1.1)
    who(g, 1330, 872, 172, "m", face=1.2, flip=True); who(g, 1392, 876, 108, "b", face=1.2)


def hero(g):
    ground(g, 830, 0, 1920)
    for x, h in ((120, 300), (235, 380)): tree(g, x, 830, h)
    glow(g, 900, 640, 620, .3)
    sp(g, "anastasia2", 330, 150, 1.15)
    who(g, 1330, 958, 190, "m", face=1.2, flip=True); who(g, 1402, 962, 180, "w", face=1.2, flip=True); who(g, 1460, 964, 116, "b", face=1.2)


def corte(g):
    glow(g, 960, 540, 760, .22)
    sp(g, "corte", 190, 25, 1.06)


def hero_m(g):
    ground(g, 830, 0, 1920)
    glow(g, 760, 560, 560, .3)
    sp(g, "anastasia2", 330, 150, 1.15)
    who(g, 620, 1010, 215, "m", face=1.2); who(g, 702, 1014, 204, "w", face=1.2); who(g, 768, 1016, 130, "b", face=1.2)


def og(g):
    hero(g); g.title("Vea su casa *antes*|de construirla", 0, 150, 92)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for n in ("amalia", "antonia", "anastasia"):
        shot(f"{OUT}/plan-de-obra-casa-{n}.webp", "az", globals()[n], (120, 90, 1800, 1035), (1200, 675))
    shot(f"{OUT}/plan-de-obra-hero.webp", "az", hero, (0, 200, 1920, 1020), (1600, 683))
    shot(f"{OUT}/plan-de-obra-hero-m.webp", "az", hero_m, (400, 270, 1400, 1070), (900, 720))
    shot(f"{OUT}/plan-de-obra-por-dentro.webp", "az", corte, (120, 90, 1800, 1035), (1200, 675))
    shot(f"{OUT}/plan-de-obra-og.jpg", "az", og, (0, 36, 1920, 1044), (1200, 630))
