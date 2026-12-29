import rv,esc
from rv import *
from PIL import Image
setup()
G.title=lambda *a,**k:None
def shot(name,T,box,bg=True):
    s,c=surf();i=max(k for k in range(len(SC)) if SC[k][0]<=T);p=SC[i]
    c.set_source_surface(rv.B["pap"] if p[2] else rv.B["no"] if p[4] else rv.B["az"],0,0);c.paint();one(c,i,T);s.flush()
    im=Image.frombuffer("RGB",(W,H),bytes(s.get_data()),"raw","BGRX",0,1).crop(box);im.save(f"/home/claude/emb/guia/{name}.png");print(name,im.size)
Q=esc.Q
shot("portada",Q("esto le interesa")+.4,(20,190,1900,860))
shot("nocoincide",Q("Y ese papel es")-.45,(60,190,1860,860))
shot("todos",Q("El problema aparece")-.6,(0,330,1920,860))
shot("banco",Q("quién la autorizó",end=True),(80,170,1800,850))
shot("alcance",Q("Hasta 120 metros")-.9,(120,220,1800,860))
shot("plano",Q("ingreso y seguimiento")-1.2,(380,200,1540,850))
shot("firma",Q("Nada de filas"),(250,200,1700,850))
shot("feliz",Q("su venta sigue en pie",end=True)+.4,(60,200,1880,850))
shot("cumple",Q("la mayoría de edad",end=True)-.45,(20,230,1820,850))
