# Escenas de la sección «dolor» de /regularizacion-inmuebles
import rv,esc,random,math
from rv import *
from eng import *
from PIL import Image
setup()
T=30.;GY=860
def shot(name,bg,f,box=(360,240,1560,960)):
    s,c=surf();c.set_source_surface(rv.B[bg],0,0);c.paint();g=G(c,T,bg=="pap",T);f(g);s.flush()
    Image.frombuffer("RGB",(W,H),bytes(s.get_data()),"raw","BGRX",0,1).crop(box).resize((900,540),Image.LANCZOS).save(f"/tmp/{name}.webp",quality=88);
def uno(g):
    ground(g,GY,300,1620)
    # mesón del banco
    who(g,1255,GY-20,470,"b",0,flip=True,tie=True,face=-.7,ra=(30,-66),la=(-13,-46))
    g.rr(990,GY-210,560,210,10,g.wall,1,g.ink,6);g.rr(960,GY-236,620,34,8,g.wall,1,g.ink,6)
    g.rr(1130,GY-150,280,84,10,WH,1,None);g.tx("BANCO",1270,GY-90,54,NAVY)
    who(g,560,GY,440,"w",0,face=-1.5,la=(-9,-90),ra=(9,-90))
    doc(g,850,440,270,330,0,("RECEPCIÓN","FINAL"),rot=-.06,n=3,z=34)
    RED=hx("#DC2626")
    with g.at(850,480,1,-.06):
        g.ln([(-95,-60),(95,95)],0,0,c=RED,w=17);g.ln([(95,-60),(-95,95)],0,0,c=RED,w=17)
def dos(g):
    ground(g,GY,300,1620)
    house(g,395,GY,1.32,0,ext=0,lit=.35,smk=False)
    who(g,1130,GY,350,"w",0,face=-1.4,la=(-13,-44),ra=(30,-62))
    who(g,1410,GY,370,"b",0,walk=.9,tie=True,face=.7,look=1.2,ra=(24,-58),la=(-20,-50))
    sign(g,1020,GY,.92,0,rot=0) if 0 else None
    for i,x in enumerate((1255,1215)):g.ln([(x,GY-120-i*70),(x+58,GY-120-i*70)],0,0,w=7,c=OR)
    # otras casas en su cabeza
    g.rr(1130,262,390,150,40,WH,1,None);
    for r,x,y in((13,1392,436),(8,1402,464)):g.c.arc(x,y-6,r,0,6.3);g.c.set_source_rgba(*WH,1);g.c.fill()
    p=g.paper;g.paper=True;ink,wall=g.ink,g.wall;g.ink=AZ;g.wall=WH
    for i in range(3):
        house(g,1158+i*118,394,.29,0,lit=0,smk=False)
    g.ink,g.wall=ink,wall;g.paper=p
def tres(g):
    for i in range(22):
        x=(i*397)%1200+360;y=(i*211)%260+260;g.c.arc(x,y,2.6,0,6.3);g.c.set_source_rgba(1,1,1,.55);g.c.fill()
    g.c.arc(520,360,46,0,6.3);g.c.set_source_rgba(*WARM,1);g.c.fill();g.c.arc(541,346,42,0,6.3);g.c.set_source_rgba(*hx("#101B31"),1);g.c.fill()
    ground(g,GY,300,1620);house(g,600,GY,1.2,0,lit=0,ext=0,smk=False);sign(g,1345,GY,1.1,0,rot=.09)
    who(g,520,GY,330,"w",0,sit=True,face=-1.4,la=(4,-62),ra=(12,-76));g.re(462,GY-119,92,119,0,0,fill=g.wall)
shot("dolor-1-banco","az",uno);shot("dolor-2-comprador","az",dos);shot("dolor-3-casa","no",tres)
