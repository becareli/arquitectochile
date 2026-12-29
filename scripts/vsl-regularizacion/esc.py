from eng import *
import unicodedata
WR=json.load(open("words.json"))
def nz(s):s=unicodedata.normalize("NFD",s.lower());return re.sub(r"[^a-z0-9]","",s)
_N=[nz(w[3]) for w in WR]
def Q(ph,blk=None,end=False,d=0):
    q=[nz(x) for x in ph.split()]
    for i in range(len(_N)-len(q)+1):
        if _N[i:i+len(q)]==q and(blk is None or WR[i][0]==blk):return (WR[i+len(q)-1][2] if end else WR[i][1])+d
    raise KeyError(ph)
SC=[]
def pencil(g,x,y,z,rot):
    with g.at(x,y,z,rot):g.rr(-15,-210,30,170,4,OR,1,AZ,5);g.ln([(-15,-40),(0,0),(15,-40)],0,0,close=True,fill=SKIN,w=5);g.rr(-15,-236,30,28,6,WARM,1,AZ,5)
def sc(start,paper=False,tr="push",lead=.25,night=0):
    def d(f):SC.append([start-lead,f,paper,tr,night]);return f
    return d
def cam(g,x,y,z):return g.at(960-x*z,540-y*z,z)
def drift(g,s,e,a=1.,b=1.06,x=960,y=560):
    z=lerp(a,b,cl((g.t-s)/(e-s)));return cam(g,lerp(x,960,0)+(0),y-(20/z if 0 else 0),z) if 0 else g.at(x*(1-z),y*(1-z),z)
GY=800
# ---------- 1 GANCHO
@sc(0,tr="cut",lead=1)
def a1(g,s,e):
    c=Q("pero hay una ampliación");z=1+.12*eio(P(g.t,c-.2,1.4));k=eio(P(g.t,c-.2,1.4))
    g.title("¿Ya tiene *comprador* para su casa?",.1,150,80,out=c-.3)
    g.title("La *ampliación* que nunca se regularizó",c+.3,150,72)
    with g.at(-k*115,-k*96,z):
        ground(g,GY,at=-2);tree(g,95,GY,200,-2);tree(g,1690,GY,210,-1.5)
        house(g,620,GY,1.55,at=-1.6,ext=c+.1)
        sign(g,310,GY,1.05,at=-.5);h=eio(P(g.t,.3,1.9))
        who(g,500+60,GY,285,"w",-1,ra=(24,-62) ,face=1.2);who(g,lerp(1980,1500,h),GY,300,"b",0,flip=True,walk=g.t*8 if h<.99 else 0,tie=True,ra=(26,-60))
    if g.t>c+.8:g.note("sin papeles",1320,545,74,c+.9)
@sc(Q("porque el banco de su comprador"),paper=True)
def a2(g,s,e):
    d=Q("el certificado de Recepción Final",blk="1")
    g.title("El banco va a pedir *un papel*",s+.2)
    ground(g,GY,at=s);bank(g,480,GY,1.55,s+.05)
    who(g,860,GY,270,"f",s+.3,ra=(32,-64),tie=True)
    q=1+.03*math.sin(g.t*3);
    with g.at(1360,520,q):doc(g,0,0,430,560,d-.35,rot=.045,seal=d+1.0)
    g.arr(1000,560,1110,520,Q("va a pedir"),.4,bend=-.2)
@sc(Q("Y sin él la venta se cae"),tr="push")
def a3(g,s,e):
    c=Q("cae",blk="1");f=P(g.t,c-.1,.35)**2
    ground(g,GY,at=s-1);tree(g,1600,GY,220,s-1);house(g,960,GY,1.45,s-1,lit=1-f,ext=s-1)
    g.title("Sin él, *la venta se cae*",s+.2)
    who(g,860,GY,280,"w",s-1,face=-1.2,la=(-8,-92) if f>.5 else (-15,-46),ra=(8,-92) if f>.5 else (15,-46))
    sign(g,520,GY,1.35,s-1,rot=-f*1.45)
    if g.t>c+.25:
        q=P(g.t,c+.25,.5)
        for i in range(7):
            a=math.pi+i*math.pi/6;g.c.arc(300+math.cos(a)*(60+150*q),GY-10+math.sin(a)*60*q,9*(1-q)+1,0,6.3);g.c.set_source_rgba(1,1,1,.7*(1-q));g.c.fill()
@sc(Q("Le explico cómo"),paper=True)
def a4(g,s,e):
    g.title("Se lo explico *paso por paso*",s+.2);h=Q("cómo saber hoy mismo")
    X=[330,680,1030];Y=[620,480,620]
    g.ln([(330,620),(500,500),(680,480),(860,560),(1030,620),(1130,590),(1230,560)],s+.3,2.6,w=7,smooth=True,dash=(4,22),c=AZ)
    for i in range(3):
        t=s+.5+i*.55;g.num(i+1,X[i],Y[i],t,78)
    ground(g,GY,at=s);tree(g,125,GY,180,s+.2);house(g,1240,GY,1.15,s+.3,ext=s+.9,ok=eio(P(g.t,Q("su casa califica",blk="1b"),.7)))
    g.stamp("¿CALIFICA?",1560,360,Q("califica",blk="1b"),66,OR,-.08)
# ---------- 2 PROBLEMA
@sc(Q("Usted no hizo nada raro"))
def b1(g,s,e):
    p=Q("una pieza más");f=Q("un segundo piso");q=Q("un quincho");f2=Q("lo construyó");m=Q("como casi todo el mundo")
    k=eio(P(g.t,m-.3,1.3));z=lerp(1.1,.62,k)
    g.title("Usted no hizo *nada raro*",s+.2,out=p-.3)
    for t,a,b in(("Una *pieza* más",p,f),("Un *segundo piso*",f,q),("Un *quincho* para la familia",q,m-.35)):g.title(t,a-.05,out=b-.27)
    g.title("Como *casi todo el mundo*",m)
    with g.at(960-1000*z,GY-GY*z,z):
        ground(g,GY,-900,2900,at=s-1)
        if k>0:
            for i,(x,a) in enumerate(((-560,1),(150,2),(1500,3),(2150,1))):
                t0=m-.1+i*.18;house(g,x,GY,1.25,t0,ext=t0+.35 if a&1 else None,fl2=t0+.4 if a&2 else None,d=.5,smk=False)
        house(g,820,GY,1.35,s-1,ext=p,fl2=f,qui=q)
        if k<1:tree(g,1650,GY,220,s-1)
        who(g,660,GY,165,"k",q+.7,la=(-20,-95),ra=(20,-95));who(g,590,GY,250,"m",q+.5,ra=(24,-52));who(g,760,GY,240,"w",f2,ra=(20,-70))
@sc(Q("El problema aparece"),paper=True)
def b2(g,s,e):
    c=Q("La casa que usted conoce");p=Q("la que dice el papel");m=Q("Y ese papel es")
    g.title("La casa *no coincide* con el papel",c,out=m-.3);g.title("El problema aparece *al vender*",s+.2,out=c-.3);g.title("Y ese papel es *el que manda*",m)
    k=eio(P(g.t,m-.2,.8))
    with g.at(-k*260,k*60,1,0,1-.55*k):
        ground(g,GY,90,900,at=s);house(g,230,GY,1.35,s,ext=s+.4,fl2=s+.55,d=.7);g.note("la que usted conoce",500,300,58,c+.4)
        if g.t<c+.6:sign(g,150,GY,.95,s+.2)
    with g.at(1370-k*330,520+k*95,1+.02*k):
        doc(g,0,0,560,560,s+.5 if g.t<p-1 else s+.5,("PLANO MUNICIPAL",),rot=.03,n=0,z=36)
        if g.t>s+1:
            with g.at(0,0,1,.03):
                house(g,-190,190,1.12,s+1,lit=0,d=.6,smk=False);g.ln([(-170,225),(170,225)],s+1.4,.4,w=4);g.ln([(-170,214),(-170,236)],s+1.4,.1,w=4);g.ln([(170,214),(170,236)],s+1.6,.1,w=4)
        if k>0:g.ln([(-95,-310),(-115,-420),(-50,-365),(0,-440),(50,-365),(115,-420),(95,-310)],m+.35,.6,c=OR,w=11,close=True,fill=OR,fa=.25)
    n=Q("ya no coincide")
    if g.t<m:
        g.ln([(930,490),(1050,490)],n,.2,c=OR,w=16);g.ln([(930,540),(1050,540)],n+.08,.2,c=OR,w=16);g.ln([(1035,440),(945,590)],n+.2,.25,c=OR,w=16)
# ---------- 3 AGITA
@sc(Q("Le cuento cómo suele ir"))
def c1(g,s,e):
    a=Q("Usted encuentra comprador");p=Q("Se ponen de acuerdo");t=Q("Todo bien");b=Q("hasta el día en que");d=eio(P(g.t,b,1))
    g.title("Usted encuentra *comprador*",a-.1,out=p-.25);g.title("Se ponen *de acuerdo* en el precio",p,out=b-.3);g.title("Hasta que el *banco* pide el certificado",b+.1)
    ground(g,GY,at=s);tree(g,140,GY,200,s);house(g,230,GY,1.35,s,ext=s+.3,d=.6,lit=1-.75*d);
    if d<1:
        with g.at(0,0,1,0,1-d):sign(g,1020,GY,1.05,s+.4)
    w=eio(P(g.t,a,1.3));ok=g.t>p+.2;y=-60+4*math.sin(g.t*9) if ok and g.t<b else -60
    who(g,1210,GY,300,"w",s+.2,face=lerp(1.2,-.6,d),ra=(25,y) if ok else (15,-46));who(g,lerp(2050,1375,w),GY,312,"b",s,flip=True,tie=True,walk=g.t*8 if 0<w<1 else 0,face=lerp(1.2,-.4,d),ra=(27,y) if ok else (15,-46))
    if ok and d<.5:g.note("¡trato hecho!",1300,380,88,p+.5)
    if d>0:
        with g.at(1680,lerp(-200,GY,d),1.0):bank(g,0,0,1.02,b-1.5)
@sc(Q("Usted dice"),paper=True)
def c2(g,s,e):
    r=Q("Y el banco responde");f=Q("esa pieza del fondo",blk="3");q=Q("quién la autorizó")
    g.ln([(80,GY),(1840,GY)],s,.6);g.re(760,610,620,190,s,.5,fill=CEL);g.re(730,590,680,26,s+.1,.4,fill=WH)
    who(g,470,GY,365,"w",s,face=-.6 if g.t<r else -1.1,ra=(18,-62) if g.t<r else (22,-88),la=(-18,-62) if g.t<r else (-15,-46))
    with g.at(0,0):who(g,1560,GY,375,"f",s,flip=True,tie=True,face=-.2,ra=(26,-60),la=(-10,-50))
    g.bub(110,190,790,176,["¿Pero cómo, si la casa","es de toda la vida?"],s+.6,(470,412),48) if g.t<q+9 else 0
    g.bub(930,190,820,176,["Sí, pero esa pieza del fondo…","¿quién la autorizó?"] if g.t>q else ["Sí, pero esa pieza del fondo…"],r+.55,(1540,404),48,fill=NAVY,c=WH,hl=1)
    with g.at(1070,590,.62):house(g,-240,0,1,s+.3,ext=s+.5,lit=.6,d=.5,smk=False)
    x=eio(P(g.t,f-.3,.7));lens(g,lerp(1300,1170,x),lerp(420,545,x),62,f-.4)
@sc(Q("Ahí la venta se frena"),tr="push")
def c3(g,s,e):
    o=Q("El comprador que tiene",blk="3");n=Q("no se queda esperando");w=eio(P(g.t,n-.4,2.6))
    g.title("Ahí la venta *se frena*",s+.15,out=o-.2);g.title("Él tiene *otras tres casas* en su lista",o+.1,out=n-.2);g.title("Y no se queda *esperando*",n)
    k=eio(P(g.t,o-.2,1.1))
    with g.at(-1000*k,0):
        ground(g,GY,-100,3000,at=s-1);house(g,230,GY,1.4,s-1,ext=s-1,lit=.5);sign(g,130,GY,1,s-1);who(g,1010,GY,290,"w",s-1,face=-1,flip=g.t<s-9)
        for i in range(3):
            house(g,1480+i*430,GY,.86,o+.2+i*.3,d=.6,smk=False);g.tick(1625+i*430,GY-330,o+1.1+i*.25,34)
        who(g,1250+1650*w,GY,305,"b",s-1,walk=g.t*9 if 0<w<1 else 0,flip=False,tie=True,face=.6,ra=(20,-62))
    g.stamp("VENTA FRENADA",690,420,Q("frena",blk="3"),84) if g.t<o else 0
@sc(Q("Y usted queda con la casa"),tr="push",night=1)
def c4(g,s,e):
    a=Q("con el aviso");q=Q("con ese quincho");m=Q("la mayoría de edad")
    g.title("Y usted queda *con la casa*",s+.2,out=a-.2);g.title("con *el aviso*",a,out=q-.25);g.title("y con el quincho *“provisorio”*",q)
    k=eio(P(g.t,q-.3,1));z=1+.25*k
    with g.at(-60*k,-GY*.25*k,z):
        for i in range(16):
            x=(i*397)%1840+40;y=(i*211)%330+230;g.c.arc(x,y,2.5+1.3*math.sin(g.T*2+i),0,6.3);g.c.set_source_rgba(1,1,1,.55);g.c.fill()
        ground(g,GY,at=s-1);house(g,800,GY,1.45,s-1,lit=0,ext=s-1,qui=s-1);
        with g.at(0,0,1,0,1-k):sign(g,1650,GY,1.1,s-1,rot=.07)
        who(g,700,GY,250,"w",s-1,sit=True,face=-1.1,la=(4,-60),ra=(12,-74));g.re(660,GY-92,70,92,s-1,.1,fill=g.wall)
        if g.t>m-1.4:
            t=m-1.3
            with g.at(597,GY-290):
                g.re(-62,-54,124,54,t,.35,fill=WARM,w=4);g.ln([(-62,-30),(-30,-20),(0,-32),(32,-20),(62,-30)],t+.2,.3,c=OR,w=6,smooth=True)
                g.tx("18",0,-62,74,OR,at=t+.35)
                if g.t>t+.6:
                    for x in(-22,22):glow(g,x,-132,34,.7);g.c.arc(x,-130+2*math.sin(g.T*13+x),6,0,6.3);g.c.set_source_rgba(*WARM,1);g.c.fill()
    g.note("¡feliz cumpleaños, quincho!",330,300,60,m-.2) if g.t>m-.2 else 0
@sc(Q("Mientras más pasa el tiempo"),paper=True)
def c5(g,s,e):
    r=Q("más se enreda");h=Q("Hay que hacerlo con apuro");c=Q("con el comprador mirando")
    g.title("Mientras más tiempo, *más se enreda*",s+.2,out=h-.2);g.title("Y todo hay que hacerlo *con apuro*",h)
    ground(g,GY,at=s);clock(g,960,500,215,s+.1,sp=lerp(3,15,P(g.t,r,2)))
    rr=random.Random(4);pts=[];
    for i in range(46):
        a=i*2.4;R=250+95*math.sin(i*1.3);pts.append((960+R*1.35*math.cos(a)+rr.uniform(-40,40),500+R*.85*math.sin(a)+rr.uniform(-20,20)))
    g.ln(pts,r-.6,5.5,c=OR,w=5,smooth=True)
    who(g,330,GY,330,"w",s+.2,face=-1.2,la=(-9,-90),ra=(9,-90),walk=0);who(g,1600,GY,350,"b",s+.3,flip=True,tie=True,face=-.7,ra=(14,-70),la=(-14,-46))
    if g.t>c:
        with g.at(1548,GY-247,1):g.el(0,0,24,c,.2,c=OR,w=6,fill=WH);g.arr(1430,430,1520,530,c+.1,.35,bend=.2)
@sc(Q("La buena noticia"))
def c6(g,s,e):
    m=Q("a muchísima gente");l=Q("el Estado hizo una ley")
    g.title("La *buena noticia*",s+.15,out=m-.3);g.title("Le pasa a *muchísima gente*",m,out=l-.3);g.title("Tanto, que hay *una ley* para esto",l)
    k=P(g.t,s,e-s);n=0
    for r,(y,z,x0,st) in enumerate(((470,.5,120,300),(620,.68,-20,400),(800,.92,60,520))):
        ground(g,y,40,1880,at=s,w=5)
        for i in range(6):
            x=x0+i*st
            if x>1720:break
            n+=1;L=eio(P(g.t,s+.5+((i*7+r*5)%13)*.2,.5));house(g,x,y,z,s-.6,lit=L,ext=s-.3 if (i+r)%2 else None,fl2=s-.3 if (i+r)%3==0 else None,qui=None,d=.5,smk=False)
    if g.t>l-.1:
        doc(g,960,560,440,520,l,("LEY 20.898",),rot=-.03,seal=l+.9,z=54,n=5)
# ---------- 4 SOLUCIÓN
@sc(Q("la mal llamada Ley del Mono"),paper=True)
def d1(g,s,e):
    v=Q("Y el servicio es");k=eio(P(g.t,v-.2,.8))
    with g.at(0,-250*k,1):
        p=eo(P(g.t,s+.3,.4));g.note("la mal llamada",640,330,84,s+.25)
        with g.at(960,520,lerp(1.25,1-.28*k,p),0,p):g.tx("LEY DEL MONO",0,0,210,NAVY)
        # mono colgando
        a=math.sin(g.t*2.6)*.28
        if g.t>s+.7:
            with g.at(1330+140*k,532+12*k,1.0*(1-.36*k),a,eo(P(g.t,s+.7,.3))):
                BR=hx("#8A5A3B");shape(g,[(0,-10),(-16,30),(10,70),(0,112)],None,9,False)
                shape(g,[(-34,120),(0,104),(34,120),(38,176),(0,200),(-38,176)],BR);shape(g,[(-18,140),(0,130),(18,140),(20,172),(0,186),(-20,172)],SKIN,3)
                limb(g,[(-32,130),(-72,150),(-66,196)],9,BR);limb(g,[(32,130),(74,138),(82,92)],9,BR)
                for x in(-38,38):shape(g,[(x-13,226),(x,213),(x+13,226),(x,240)],SKIN)
                shape(g,[(-36,226),(0,194),(36,226),(28,258),(0,270),(-28,258)],BR);shape(g,[(-24,232),(0,220),(24,232),(20,254),(0,263),(-20,254)],SKIN,3)
                for x in(-9,9):g.c.arc(x,234,3.4,0,6.3);g.c.set_source_rgba(*NAVY,1);g.c.fill()
                g.ln([(-9,247),(0,253),(9,247)],0,0,w=4,smooth=True,c=NAVY)
    g.title("*Regularización* de su inmueble",v,560,94)
    if g.t>v:
        ground(g,GY+20,360,1560,v,.6);house(g,700,GY+20,.62,v+.2,ext=v+.4,ok=eio(P(g.t,v+1.3,.7)),d=.5,smk=False);g.tick(1080,740,v+1.7,44)
        g.note("Ley 20.898",1290,760,66,v+.9)
@sc(Q("Su resultado es simple"))
def d2(g,s,e):
    r=Q("reconocida por la municipalidad");m=Q("en la mano");k=eio(P(g.t,r-.1,1))
    g.title("El resultado es *simple*",s+.15,out=Q("que su ampliación quede")-.2);g.title("Su ampliación, *reconocida*",Q("que su ampliación quede"),out=m-.4);g.title("Y el papel, *en su mano*",m-.1)
    ground(g,GY,at=s-.5);tree(g,190,GY,220,s-.5);house(g,330,GY,1.6,s-.6,ext=s-.3,ok=k)
    if g.t<m-.4:g.stamp("APROBADO",1000,480,r+.7,72,OR,-.1)
    u=eio(P(g.t,m-.3,.6));who(g,1330,GY,325,"w",s,face=lerp(.6,1.4,u),ra=(20,lerp(-46,-108,u)),la=(-15,-46))
    if u>0:
        with g.at(1330+82,GY-325*1.42,u,0,u):doc(g,0,0,200,248,m-.4,rot=.08,seal=m+.3,n=4,fall=False)
    who(g,1590,GY,345,"m",s+.1,face=1.2,la=(-20,lerp(-46,-100,u)),ra=(20,lerp(-46,-100,u)))
@sc(Q("Con su regularización lista"))
def d3(g,s,e):
    v=Q("su venta sigue en pie");f=1-eo(P(g.t,s+.2,.8));k=eio(P(g.t,v-.6,1.2))
    g.title("Su venta *sigue en pie*",v)
    ground(g,GY,at=s-1);tree(g,1760,GY,220,s-1);house(g,900,GY,1.5,s-1,ext=s-1,ok=1);sign(g,470,GY,1.4,s-1,rot=-1.45*f)
    who(g,740,GY,310,"w",s-1,face=1.3,ra=(26,-62),la=(-15,-46));who(g,lerp(-200,205,k),GY,322,"b",s-1,tie=True,walk=g.t*8 if 0<k<1 else 0,face=1.3,ra=(22,-88) if k==1 else (15,-46))
    if g.t>v+.7:key(g,760,430,1.1,v+.7,-.4+.1*math.sin(g.t*4))
# ---------- 5 AUTORIDAD
@sc(Q("Soy el arquitecto"),paper=True)
def e1(g,s,e):
    foto(g,PORT[0],300,430,120,s+.15)
    g.tx("Patricio Becar Elissegaray",470,400,74,NAVY,"l",at=s+.35);u=Q("de la Universidad de Chile")
    g.tx("Arquitecto, Universidad de Chile",470,480,50,AZ,"l","Inter SemiBold",at=u-.3)
    g.tx("desde 1999",1310,480,50,OR,"l",at=u+.2);g.ln([(1306,500),(1440,505),(1584,498)],u+.5,.4,c=OR,w=6)
    ground(g,GY,at=s+.2)
    for i,(x,h) in enumerate(((170,.42),(1000,.7),(1480,.55))):
        if i:house(g,x,GY,h,s+.5+i*.2,ext=s+1+i*.2,ok=1,d=.7,smk=i==1)
    for x,h in((880,150),(1395,120),(1770,170)):tree(g,x,GY,h,s+.9)
    # escuadra y lápiz
    g.ln([(250,GY-6),(560,GY-6),(250,GY-190)],s+.6,.6,close=True,w=7,fill=CEL);g.ln([(290,GY-34),(430,GY-34),(290,GY-118)],s+.9,.4,close=True,w=4,fill=PAP);pencil(g,640,GY-4,.95,.75)
def mini(g):
    foto(g,PORT[0],150,880-20,58,0) if 0 else 0
@sc(Q("Trabajé dentro"))
def e2(g,s,e):
    m=Q("estuve al otro lado")
    g.title("Trabajé *dentro* de las Direcciones de Obras",s+.2,z=64,out=m-.3);g.title("Estuve al *otro lado del mesón*",m)
    k=eio(P(g.t,m-.2,1))
    ground(g,GY+10,at=s-.5);g.re(150,235,560,420,s-.4,.5,fill=DEEP);g.tx("DIRECCIÓN DE OBRAS",430,300,36,WARM,at=s+.1)
    for i in range(3):
        g.ln([(190,400+i*110),(670,400+i*110)],s,.3,w=4)
        for j in range(9):g.re(205+j*50,400+i*110-66-(j*13%17),34,66+(j*13%17),s+.1+j*.03,.2,w=3,fill=(MID,WARM,g.wall)[(i+j)%3])
    who(g,lerp(1280,560,k) if 0 else 520,GY-20,400,"m",s,face=.8,ra=(26,-58),la=(-12,-54))
    g.re(330,620,640,190,s-.3,.5,fill=g.wall);g.re(300,596,700,28,s-.2,.4,fill=hx("#3A78BC"))
    with g.at(700,560):g.re(-70,-6,140,38,s+.3,.3,fill=WH,c=AZ);g.re(-55,-26,130,24,s+.4,.3,fill=WARM,c=AZ)
    for i,(kd,x) in enumerate((("w",1130),("o",1330),("b",1530),("m",1730))):who(g,x,GY+10,370-(i%2)*18,kd,s+.2+i*.12,flip=True,face=-.5-.2*(i%2),ra=(18,-58) if i==0 else (15,-46))
    if g.t>m+.3:g.arr(720,250,560,340,m+.3,.5,bend=.25,w=10);g.note("acá estaba yo",880,250,76,m+.4)
@sc(Q("Sé qué mira"),paper=True)
def e3(g,s,e):
    o=Q("por qué la devuelve");b=Q("con observaciones")
    g.title("Sé *qué mira* el funcionario",s+.15,out=o-.25);g.title("Y por qué la devuelve *con observaciones*",o,z=70)
    with drift(g,s,e,1,1.07):
        g.sh(330,250,1260,560,20);g.rr(330,250,1260,560,20,WARM,1,AZ,6);g.rr(330,210,360,70,16,WARM,1,AZ,6);g.rr(334,262,1252,40,0,WARM);g.tx("EXPEDIENTE",510,262,38,NAVY)
        g.rr(400,320,560,450,8,WH,1,AZ,4);g.rr(1000,320,520,450,8,WH,1,AZ,4)
        # planta
        for q in(((440,700),(440,380),(760,380),(760,500),(910,500),(910,700)),):g.ln(q,s,.9,close=True,w=9)
        g.ln([(600,380),(600,560)],s+.5,.3,w=7);g.ln([(440,560),(540,560)],s+.6,.2,w=7);g.ln([(760,500),(760,610)],s+.6,.2,w=7)
        g.ln([(540,560),(545,615),(600,620)],s+.7,.3,w=3,smooth=True);g.ln([(440,735),(910,735)],s+.8,.4,w=3)
        for i in range(8):g.ln([(1040,380+i*46),(1470-(i%3)*80,380+i*46)],s+.2+i*.05,.3,c=hx("#A9C2E0"),w=7)
        if g.t>b-.5:
            for i,(x,y,r) in enumerate(((830,600,95),(1200,430,120),(1180,610,110))):g.el(x,y,r,b-.4+i*.25,.35,ry=r*.5,c=RED,w=8)
    a=g.t*1.3;lens(g,900+330*math.sin(a*.8),520+90*math.cos(a),105,s+.2) if g.t<b-.5 else 0
@sc(Q("Hoy además soy Revisor"),paper=True,tr="up")
def e4(g,s,e):
    a=Q("un arquitecto autorizado");r=Q("para revisar expedientes");m=Q("antes de que lleguen")
    foto(g,PORT[0],250,395,92,s+.1)
    g.tx("Revisor Independiente de Arquitectura",385,390,64,NAVY,"l",at=s+.3);g.tx("Autorizado por el Ministerio de Vivienda y Urbanismo",385,455,42,AZ,"l","Inter SemiBold",at=a)
    g.ln([(150,GY),(1780,GY)],s+.2,.6);
    with g.at(0,0):
        x=lerp(420,1000,eio(P(g.t,r+.7,.9)));x=lerp(x,1440,eio(P(g.t,m+.5,1.0)))
        bank(g,1590,GY,.93,s+.4,"MUNICIPALIDAD",c=OR);tree(g,180,GY,180,s+.3);who(g,820,GY,270,"m",s+.5,face=1,ra=(28,-52))
        if x<1430:
            with g.at(x,GY-70,.8,0,1-P(g.t,m+1.3,.2)):doc(g,0,-40,190,220,s+.9,("EXPEDIENTE",),n=4,z=24,seal=r+1.7)
        if r+.5<g.t<m+.5:lens(g,1000,GY-120,64,r+.6)
# ---------- 6A BANCO
@sc(Q("Primero por qué el banco"))
def f1(g,s,e):
    c=Q("Cuando alguien compra");h=Q("la casa queda de garantía")
    g.title("¿Por qué el banco *pide ese papel*?",s+.15,out=h-.3);g.title("La casa queda *de garantía*",h)
    ground(g,GY,at=s-.5);bank(g,430,GY,1.5,s-.5);house(g,1180,GY,1.45,s,ext=None)
    k=eio(P(g.t,h,.9))
    if g.t>h-.1:
        for i in range(9):
            x=lerp(760,1190,i/8);y=640+50*math.sin(i/8*math.pi);
            if i/8<=k:g.el(x,y,31,h+i*.08,.2,ry=19,c=OR,w=9)
    if c<g.t<h+.2:
        q=P(g.t,c,1.6);
        for i in range(4):
            p=cl(q*1.5-i*.17)
            if 0<p<1:coin(g,lerp(740,1250,p),560-190*math.sin(p*math.pi),36,0)
    g.arr(700,345,1120,345,c+.1,.6,w=8) if g.t<h else 0
    g.note("crédito hipotecario",910,305,66,c+.5,rot=-.02) if g.t<h else 0
@sc(Q("Si una parte de la casa"),paper=True)
def f2(g,s,e):
    n=Q("no existe en los registros");b=Q("el banco no sabe bien")
    g.title("Una parte *no existe* en los registros",n-.2,z=72,out=b-.2);g.title("El banco *no sabe* qué está garantizando",b,z=70)
    a=.45+.3*math.sin(g.t*4)
    ground(g,GY,at=s-.3);tree(g,250,GY,220,s);house(g,420,GY,1.7,s-.4,ext=None)
    if g.t>s+.2:
        with g.at(420,GY,1.7,0,a if g.t>n else 1):g.ln([(322,0),(322,-112),(470,-112),(470,0)],s+.2,.6,c=OR,fill=OR,fa=.2,dash=(14,12),close=True)
        for i in range(3):g.tx("?",1080+i*62,590-i*26-10*math.sin(g.t*3+i),120+i*24,OR,at=n+.3+i*.2)
    who(g,1560,GY,430,"f",s,flip=True,tie=True,face=-.9,ra=(9,-82) if g.t>b else (15,-46))
@sc(Q("Por eso pide el certificado"),tr="up")
def f3(g,s,e):
    d=Q("Es el papel que dice");a=Q("aprobado");t=Q("terminado")
    g.title("El papel que dice *“todo está en regla”*",d-.1,z=70)
    with drift(g,s,e,1,1.05):
        glow(g,960,540,620,.28);tree(g,230,GY,220,s);ground(g,GY,at=s);house(g,1340,GY,1.05,s+.2,ext=s+.4,ok=1)
        doc(g,760,540,520,600,s+.1,rot=-.02,n=0)
        for i,(l,q) in enumerate((("Aprobado",a),("Terminado",t))):
            if g.t<=q-.1:
                g.el(610,500+i*130,38,s+.5+i*.15,.4,c=hx('#A9C2E0'),w=5);g.ln([(680,500+i*130),(930-i*30,500+i*130)],s+.6+i*.15,.4,c=hx('#A9C2E0'),w=9)
            if g.t>q-.1:g.tick(610,500+i*130,q,40);g.tx(l,680,518+i*130,56,NAVY,"l",at=q-.05)
@sc(Q("No lo pide para molestarlo"),paper=True)
def f4(g,s,e):
    p=Q("lo pide para proteger");k=eio(P(g.t,p-.1,.6))
    g.title("No es para *molestarlo*",s+.1,out=p-.2);g.title("Es para *proteger su plata*",p)
    ground(g,GY,at=s);bank(g,470,GY,1.35,s-.2);who(g,860,GY,340,"f",s,tie=True,face=.8,ra=(24,-58))
    with g.at(1330,520,1+.02*math.sin(g.t*3)):
        for i in range(3):
            for j in range(4-i):coin(g,-110+j*74+i*37,170-i*62,38,s+.3+i*.12+j*.05)
        if k>0:g.ln([(0,-250),(110,-205),(235,-190),(225,60),(120,210),(0,280),(-120,210),(-225,60),(-235,-190),(-110,-205)],p,.8,c=OR,w=14,smooth=True,close=True,fill=OR,fa=.12)
# ---------- 6B LEY
@sc(Q("La Ley del Mono permite"))
def h1(g,s,e):
    a=Q("aunque nunca hayan");k=eio(P(g.t,a+1.6,.8))
    g.title("Regulariza construcciones *antiguas*",s+.2,z=74,out=a-.2);g.title("Aunque *nunca* hayan tenido permiso",a,z=74)
    with drift(g,s,e,1,1.05,900,700):
        ground(g,GY,at=s-.4);tree(g,170,GY,230,s-.4);house(g,340,GY,1.5,s-.4,ext=s,fl2=s+.2,qui=None)
        doc(g,1400,520,400,500,s+.5,("PERMISO DE","EDIFICACIÓN"),rot=.05,n=5)
        g.crs(1400,560,330,a+.2,RED,16) if g.t<a+99 else 0
@sc(Q("Y hoy tiene más alcance"),paper=True)
def h2(g,s,e):
    c=Q("Sirve para ampliaciones");d=Q("del 28 de noviembre")
    g.title("Hoy tiene *más alcance* que nunca",s+.15,out=c-.2);g.title("Construidas *antes* de esta fecha",c)
    g.ln([(160,GY-60),(1760,GY-60)],s+.1,1,w=9);z=.8
    for i,(x,y) in enumerate(((330,"1990"),(640,"2005"),(950,"2016"))):
        g.ln([(x,GY-78),(x,GY-42)],s+.3+i*.15,.15,w=7);g.tx(y,x,GY+12,44,GRIS,at=s+.4+i*.15);house(g,x-110,GY-66,.74,s+.5+i*.25,ext=s+.8+i*.25,ok=eio(P(g.t,c+.5+i*.3,.5)),d=.5,smk=False);g.tick(x+30,GY-330,c+.7+i*.3,34)
    cal(g,1440,500,1.35,d-.2,"NOVIEMBRE","28","2025")
    g.ln([(1440,GY-90),(1440,GY-28)],d,.2,w=12,c=OR);g.arr(1400,GY-20,1130,GY-20,d+.6,.5,w=10) if 0 else 0
@sc(Q("Hasta 120 metros"))
def h3(g,s,e):
    b=Q("Entre 120 y 180");n=Q("no paga derechos");m=Q("paga la mitad")
    g.title("Hasta *120 m²*: sin derechos municipales",s+.15,z=66,out=b-.25);g.title("De *120 a 180 m²*: paga la mitad",b,z=70)
    def box(x,y,w,d,h,at,c,f,a):
        # caja isométrica
        A=(x,y);B=(x+w,y-w*.5);C=(x+w-d,y-w*.5-d*.5);D=(x-d,y-d*.5);u=lambda p:(p[0],p[1]-h)
        g.ln([A,B,u(B),u(A)],at,.5,c=c,close=True,fill=f,fa=a*.7);g.ln([A,D,u(D),u(A)],at+.1,.5,c=c,close=True,fill=f,fa=a*.45);g.ln([u(A),u(B),u(C),u(D)],at+.2,.5,c=c,close=True,fill=f,fa=a)
    q=eio(P(g.t,b,.6));
    with g.at(0,0,1,0,1-.45*q):
        box(520,800,270,230,120,s-.1,WH,MID,1);g.tx("120 m²",540,578,66,WH,at=s+.3);g.tx("$0",430,370,140,hx("#FF8A33"),at=n);g.note("en derechos",660,365,64,n+.2)
    if g.t>b-.1:
        box(1330,800,385,300,150,b,WH,MID,1);g.tx("180 m²",1372,505,88,WH,at=b+.3);g.tx("50%",1010,340,140,hx("#FF8A33"),at=m);g.note("de los derechos",1010,415,64,m+.2)
@sc(Q("Incluye también pequeños"),paper=True)
def h4(g,s,e):
    p=Q("Y el plazo para acogerse");y=Q("fines del año 2029");k=eio(P(g.t,p-.2,.8))
    g.title("También *pequeños negocios*",s+.15,out=p-.25);g.title("Plazo: hasta fines de *2029*",p)
    with g.at(-k*1920,0):
        ground(g,GY,at=s-.2)
        with g.at(620,GY,1.5):
            g.re(0,-190,440,190,s-.1,.5,fill=WH);g.re(26,-120,190,90,s+.2,.4,fill=WARM);g.re(290,-130,96,130,s+.3,.4,fill=CEL)
            for i in range(8):g.ln([(-14+i*58.5,-176),(44+i*58.5,-176),(40+i*58.5,-136),(15+i*58.5,-124),(-12+i*58.5,-136)],s+.3+i*.04,.25,w=4,close=True,fill=OR if i%2==0 else WH,smooth=False)
            g.re(80,-244,280,54,s+.2,.4,fill=WH);g.tx("ALMACÉN",220,-203,40,NAVY,at=s+.5)
            for i in range(4):g.el(52+i*44,-52,15,s+.6+i*.05,.2,c=OR,w=4,fill=ORL)
        who(g,470,GY,330,"o",s+.2,face=1.3,ra=(22,-88));who(g,1470,GY,320,"w",s+.4,flip=True,face=1,ra=(20,-52));tree(g,1700,GY,230,s)
    if k>0:
        with g.at((1-k)*1920,0):
            g.ln([(200,640),(1720,640)],p,.8,w=10);q=eio(P(g.t,p+.6,y-p+.4));g.ln([(300,640),(300+1240*q+1,640)],p+.4,.01,c=OR,w=20)
            for i in range(4):
                x=300+i*413;g.el(x,640,20,p+.2+i*.12,.2,fill=WH,w=8);g.tx(str(2026+i),x,750,64 if i<3 else 110,GRIS if i<3 else OR,at=p+.3+i*.15 if i<3 else y+.5)
            house(g,200+1140*q,600,.8,p+.2,ext=p+.3,ok=1,d=.5,smk=False)
@sc(Q("No todas las casas califican"),tr="up")
def h5(g,s,e):
    t=[Q("cuándo se construyó"),Q("cuántos metros cuadrados tiene"),Q("cuánto vale la propiedad")]
    g.title("*No todas* las casas califican",s+.15,out=Q("Se miran tres cosas")-.2);g.title("Se miran *tres cosas*",Q("Se miran tres cosas"))
    for i,(q,l1,l2) in enumerate(zip(t,("¿Cuándo?","¿Cuántos m²?","¿Cuánto vale?"),("fecha de construcción","de la ampliación","avalúo en el SII"))):
        x=350+i*610;on=eo(P(g.t,q-.1,.4));p=eo(P(g.t,s+.2+i*.15,.4))
        with g.at(x,530-14*on,p*(1+.03*on),0,p):
            g.sh(-265,-290,530,600,26);g.rr(-265,-290,530,600,26,WH,1,OR if on>.5 else None,10)
            g.paper=True;o=g.ink;w=g.wall;g.ink=AZ;g.wall=WH
            if on>0:
                g.tx(l1,0,165,60,NAVY,at=q);g.tx(l2,0,228,36,GRIS,f="Inter SemiBold",at=q+.2)
                if i==0:cal(g,0,-80,.86,q,"AÑO","2012")
                if i==1:
                    g.re(-130,-190,260,200,q,.5,fill=CEL);g.ln([(-130,40),(130,40)],q+.4,.3,w=5,c=OR);g.ln([(-130,24),(-130,56)],q+.4,.1,w=5,c=OR);g.ln([(130,24),(130,56)],q+.6,.1,w=5,c=OR);g.tx("m²",0,-62,96,AZ,at=q+.4)
                if i==2:house(g,-150,30,.88,q,ext=None,d=.5,smk=False);coin(g,130,-190,46,q+.6)
            else:g.tx(str(i+1),0,60,230,CEL)
            g.paper=False;g.ink=o;g.wall=w
# ---------- 6C PASOS
def paso(g,n,tit,s):
    g.num(n,0,0,s,62,OR);g.tx(tit,92,24,72,NAVY if g.paper else WH,"l",at=s+.1)
@sc(Q("Cómo funciona"),paper=True)
def i1(g,s,e):
    d=Q("el diagnóstico Usted me cuenta");r=Q("yo reviso si califica");b=Q("antes de que gaste");k=eio(P(g.t,d-.6,.7))
    g.title("¿Cómo funciona? En *cuatro pasos*",s+.1,520,92,out=d-.7)
    if g.t<d:
        for i in range(4):g.num(i+1,600+i*240,680,s+.5+i*.12,64)
    if k>0:
        with g.at(0,(1-k)*900):
            with g.at(170,160):paso(g,1,"Diagnóstico",d-.5)
            ground(g,GY,at=d-.5);who(g,420,GY,420,"w",d-.4,face=1.1,ra=(24,-68+4*math.sin(g.t*5)),la=(-15,-46));foto(g,PORT[0],1610,330,80,d-.2)
            g.bub(560,300,560,150,["“Tengo una pieza","sin regularizar…”"],d+.5,(520,470),42)
            with g.at(1360,560):
                g.sh(-190,-140,380,350,14);g.rr(-190,-140,380,350,14,WH,1,AZ,5)
                for i,l in enumerate(("Año","Metros","Avalúo")):g.tx(l,-150,-60+i*96,44,NAVY,"l","Inter SemiBold",at=d);g.tick(130,-74+i*96,r+.2+i*.3,30)
            g.stamp("ANTES DE GASTAR UN PESO",830,640,b,44,OR,-.03)
@sc(Q("los planos Dibujo"),paper=True,lead=.85)
def i2(g,s,e):
    m=Q("con sus medidas")
    with g.at(170,160):paso(g,2,"Planos",s+.4)
    with drift(g,s,e,1,1.08,960,560):
        g.sh(420,240,1080,590,10);g.rr(420,240,1080,590,10,WH,1,AZ,5)
        t=s+.7
        g.ln([(560,700),(560,340),(980,340),(980,700)],t,1.1,close=True,w=12);g.ln([(980,700),(1300,700),(1300,450),(980,450)],t+.8,.8,w=12,c=OR,close=True,fill=OR,fa=.12)
        g.ln([(760,340),(760,520)],t+.6,.3,w=9);g.ln([(560,520),(680,520)],t+.7,.3,w=9);g.ln([(840,520),(980,520)],t+.8,.3,w=9);g.ln([(680,520),(684,592),(750,598)],t+.9,.3,w=4,smooth=True)
        g.re(590,370,110,70,t+1,.3,w=4);g.re(820,370,120,80,t+1.1,.3,w=4);g.el(700,630,38,t+1.2,.3,w=4);g.re(1130,520,120,80,t+1.4,.3,w=4)
        for a,b,l in(((560,755),(980,755),"7,00"),((980,755),(1300,755),"5,30")):
            g.ln([a,b],m,.4,w=4);[g.ln([(q[0]-9,q[1]+9),(q[0]+9,q[1]-9)],m+.2,.1,w=5) for q in(a,b)];g.tx(l,(a[0]+b[0])/2,745,34,NAVY,at=m+.3,f="Inter SemiBold")
        g.ln([(1370,450),(1370,700)],m+.3,.3,w=4);g.tx("4,20",1420,590,34,NAVY,at=m+.5,f="Inter SemiBold")
    x=lerp(620,1300,.5+.5*math.sin(g.t*1.1));y=600+90*math.cos(g.t*1.7)
    with g.at(x,y,1.25,.6):g.rr(-15,-210,30,170,4,OR,1,AZ,5);g.ln([(-15,-40),(0,0),(15,-40)],0,0,close=True,fill=SKIN,w=5);g.rr(-15,-236,30,28,6,WARM,1,AZ,5)
@sc(Q("ingreso y seguimiento"),lead=.8)
def i3(g,s,e):
    q=Q("Aquí es donde la gente");y=Q("Esa parte la hago yo");k=eio(P(g.t,y-.2,.6))
    with g.at(170,160):paso(g,3,"Ingreso y seguimiento" if g.t<q else "Aquí la gente pierde meses" if g.t<y-.1 else "Esa parte la hago yo",s+.4)
    ground(g,GY,at=s);bank(g,1480,GY,1.4,s,"DIRECCIÓN DE OBRAS")
    if k<1:
        with g.at(0,0,1,0,1-k):
            for i in range(5):
                ph=g.t*.9+i*1.26;u=math.sin(ph);who(g,640+u*430,GY+(i%2)*12,270+(i%3)*16,("w","m","o","b","m")[i],s+.4+i*.1,flip=math.cos(ph)<0,walk=g.t*9+i,face=-1,ra=(20,-58))
            if g.t>q:
                for i in range(4):cal(g,330+i*225,345,.5,q+.5+i*.35,("MARZO","ABRIL","MAYO","JUNIO")[i],"?")
    if k>0:
        foto(g,PORT[0],690,470,105,y-.1);u=eio(P(g.t,y+.1,1.2));
        with g.at(lerp(840,1290,u),590-100*math.sin(u*3.14),.9):doc(g,0,0,210,250,y-.2,("EXPEDIENTE",),n=4,z=26,fall=False)
        who(g,340,GY,300,"w",y,sit=False,face=1.3,la=(-20,-98),ra=(20,-98))
@sc(Q("el certificado La municipalidad"),lead=.85)
def i4(g,s,e):
    r=Q("reconoce su construcción");c=Q("casa saneada");k=eio(P(g.t,r,1))
    with g.at(170,160):paso(g,4,"Certificado",s+.4)
    ground(g,GY,at=s-.3);tree(g,180,GY,220,s);house(g,330,GY,1.6,s-.2,ext=s+.1,ok=k)
    doc(g,1450,500,440,550,s+.6,rot=.04,seal=r+.4);
    if g.t>c-.2:
        for i in range(12):
            a=i*.524;q=P(g.t,c-.2,.7);g.c.move_to(610+math.cos(a)*(330+60*q),600+math.sin(a)*(260+50*q));g.c.line_to(610+math.cos(a)*(330+110*q),600+math.sin(a)*(260+90*q));g.c.set_line_width(7);g.c.set_source_rgba(*WARM,1-q);g.c.stroke()
        g.note("casa saneada",1070,330,92,c)
@sc(Q("Y usted junta unos pocos"),paper=True)
def i5(g,s,e):
    f=Q("y firma");n=Q("Nada de filas")
    g.title("Usted junta unos papeles *y firma*",s+.1,out=n-.2);g.title("*Nada de filas*",n)
    ground(g,GY,at=s-.2);g.ln([(330,GY),(330,GY-190),(400,GY-330),(760,GY-330),(830,GY-190),(830,GY)],s-.1,.7,smooth=False,close=True,fill=hx("#C9DCF2"));g.ln([(330,GY-120),(830,GY-120)],s+.3,.3,w=5)
    who(g,560,GY+6,470,"w",s,sit=True,face=1.4,ra=(30,-52),la=(-18,-56))
    with g.at(1120,GY):
        g.re(-250,-190,520,24,s,.4,fill=WH);g.ln([(-210,-166),(-210,0)],s+.2,.2);g.ln([(230,-166),(230,0)],s+.2,.2)
        for i in range(3):
            with g.at(-110+i*22,-214-i*12,1):g.re(-80,-4,170,16,s+.3+i*.12,.25,fill=WH,w=4)
        g.ln([(120,-190),(120,-252),(180,-252),(180,-190)],s+.4,.3,fill=OR,w=5);g.ln([(180,-238),(206,-226),(180,-206)],s+.5,.2,w=5,smooth=True);smoke(g,150,-262,.6)
    if g.t>f-.1:
        with g.at(1420,400):g.sh(-190,-120,380,240,12);g.rr(-190,-120,380,240,12,WH,1,AZ,5);g.ln([(-140,60),(140,60)],f-.1,.2,w=4);g.ln([(-120,30),(-90,-40),(-70,40),(-40,-20),(-20,34),(20,-30),(40,30),(80,0),(130,20)],f,.7,c=AZ,w=8,smooth=True)
# ---------- 6D HONESTAS
@sc(Q("Tres cosas honestas"))
def j1(g,s,e):
    d=Q("los derechos municipales los cobra");m=Q("y dependen de los metros");c=Q("se los calculo");k=eio(P(g.t,d-.5,.6))
    g.title("*Tres cosas* honestas",s+.1,480,120,out=d-.6)
    if k>0:
        with g.at(0,(1-k)*900):
            with g.at(170,160):g.num(1,0,0,d-.5,62,OR);g.tx("Los derechos los cobra la municipalidad",92,22,60,WH,"l",at=d-.4)
            ground(g,GY,at=d-.5);bank(g,440,GY,1.3,d-.5,"MUNICIPALIDAD",c=OR)
            with g.at(1060,540):
                doc(g,0,0,400,500,d+.3,("DERECHOS",),n=0,z=46)
                if g.t>m-.1:g.ln([(-130,170),(-130,40),(120,40),(120,170)],m,.5,c=AZ,close=True,fill=CEL,w=6);g.tx("m²",-5,132,72,AZ,at=m+.2)
                g.tx("$",0,-20,150,OR,at=d+.7)
            if g.t>c-.2:
                with g.at(1520,540):g.sh(-150,-200,300,400,26);g.rr(-150,-200,300,400,26,NAVY,1,WH,5);g.rr(-120,-170,240,80,10,WARM);g.tx("$ ✓" if 0 else "sin sorpresas",0,-120,30,NAVY,at=c+.3);[g.rr(-120+(i%3)*84,-64+(i//3)*84,70,66,12,OR if i==8 else MID) for i in range(9)]
@sc(Q("no todo se puede"),lead=.75)
def j2(g,s,e):
    f=Q("se lo digo de frente")
    with g.at(170,160):g.num(2,0,0,s+.3,62,OR);g.tx("No todo se puede regularizar",92,22,64,WH,"l",at=s+.4)
    ground(g,GY,at=s-.2);house(g,250,GY,1.35,s,ext=s+.3);who(g,1080,GY,390,"w",s+.2,face=.2,ra=(15,-46));g.crs(785,722,130,Q("no califica",blk="6D"),RED,18)
    foto(g,PORT[0],1610,560,105,s+.3);g.bub(1010,235,620,150,["Si no califica,","se lo digo de frente"],f-.4,(1560,440),46,hl=1)
@sc(Q("los plazos de la municipalidad"),lead=.75)
def j3(g,s,e):
    m=Q("así que no le voy a prometer");r=Q("le doy un plazo realista")
    with g.at(170,160):g.num(3,0,0,s+.3,62,OR);g.tx("Los plazos no los controlo yo" if g.t<m-.1 else "Sin fechas mágicas" if g.t<r-.2 else "Un plazo realista",92,22,64,WH,"l",at=s+.4)
    ground(g,GY,at=s-.2);k=eio(P(g.t,r-.3,.7))
    with g.at(0,0,1,0,1-k):
        with g.at(960,GY):
            g.ln([(-150,-150),(150,-150),(120,0),(-120,0)],s+.1,.5,close=True,fill=NAVY);g.re(-210,-176,420,30,s+.2,.4,fill=NAVY);g.ln([(-138,-110),(138,-110)],s+.3,.3,c=OR,w=16)
        u=eo(P(g.t,m-.1,.7))
        if u>0:
            for i in range(9):
                a=g.t*1.4+i*.7;star(g,960+math.cos(a)*(210+i*22)*u,430+math.sin(a*1.3)*130*u,16+i%3*6,m,WARM)
            with g.at(960,lerp(700,440,u),1,.08*math.sin(g.t*4)):cal(g,0,0,1,m-.1,"MAÑANA","¡LISTO!"[:0]+"✓"[:0]+"1")
            g.crs(960,440,330,m+1.3,RED,18)
    if k>0:
        g.ln([(260,560),(1660,560)],r-.2,.6,w=9)
        for i,l in enumerate(("Ingreso","Observaciones","Certificado")):g.tick(360+i*600,560,r+.1+i*.3,48,OR);g.tx(l,360+i*600,670,52,WH,at=r+.2+i*.3)
# ---------- 7 OFERTA
@sc(Q("Entonces si quiere vender"),paper=True)
def k1(g,s,e):
    f=Q("sin que lo frene");d=Q("el primer paso es");k=eio(P(g.t,d,.9))
    g.title("Venda su casa *sin que nada lo frene*",s+.3,z=76,out=d-.2);g.title("El primer paso: *el diagnóstico*",d)
    ground(g,GY,at=s-.4);house(g,760,GY,1.55,s-.4,ext=s,ok=k);sign(g,290,GY,1.3,s,);who(g,570,GY,330,"w",s,face=1.2);who(g,1650,GY,330,"m",s+.2,flip=True,face=1.2)
    if f<g.t:
        with g.at(1370,GY-170-360*k,1,0,1-k):g.c.arc(0,60,62,0,6.3);g.c.set_source_rgba(*NAVY,g.a);g.c.fill();g.ln([(-34,20),(-34,-40),(0,-70),(34,-40),(34,20)],f,.3,c=NAVY,w=16,smooth=True)
    g.tick(1370,GY-250,d+.7,56)
@sc(Q("Haga clic en el botón de abajo"),lead=.2)
def k2(g,s,e):
    f=Q("cuénteme de su casa en");m=Q("dos minutos");r=Q("Yo respondo");k=eio(P(g.t,f-.3,.8))
    g.title("Toque *el botón de abajo*",s+.1,out=f-.3)
    if k<1:
        with g.at(960,540+k*500,1.45,0,1-k):g.btn(0,0,at=s,press=s+1.15)
        if k<.5:finger(g,1190,600,s+.2,s+1.1)
    if k>0:
        phone(g,960,540,.93,f-.3,fill=cl((g.t-f)/(r-f-.9)),press=r-.7,send=r-.35)
        g.tx("2 minutos",430,470,96,WH,at=m-.1);clock(g,430,640,92,m-.1,sp=4)
        if g.t>r:
            g.tx("Yo le respondo:",1490,390,52,WH,at=r)
            q=Q("qué se puede regularizar y");n=Q("y qué no")
            g.tick(1290,490,q,34);g.tx("qué se puede",1345,508,56,WH,"l",at=q);g.crs(1290,600,50,n,hx("#FF8A8A"),11);g.tx("y qué no",1345,618,56,WH,"l",at=n)
@sc(Q("Qué arriesga"),paper=True)
def k3(g,s,e):
    n=Q("Nada",blk="8");c=Q("Si su casa no califica");q=Q("antes de que usted pague");k=eio(P(g.t,c-.2,.7))
    g.title("¿Qué arriesga?",s+.1,lerp(420,150,k) if g.t>c-.2 else 420,110,out=c)
    p=eo(P(g.t,n,.3))
    if p>0 and k<1:
        with g.at(960,640,lerp(1.5,1,p),0,p*(1-k)):g.tx("NADA",0,60,260,OR)
    g.title("Se lo digo *antes* de que usted pague",c+.2,z=76)
    if k>0:
        ground(g,GY,at=c-.2);foto(g,PORT[0],520,460,110,c);who(g,1350,GY,400,"w",c-.1,face=1.2,flip=True,ra=(14,-58));g.bub(640,250,560,130,["Su casa no califica"] if g.t<q else ["Guarde su plata"],c+.5,(640,470),48)
        with g.at(1294,GY-238,1.05):g.rr(-75,-48,150,100,16,OR,1,AZ,6);g.rr(20,-14,60,34,10,WARM,1,AZ,5)
# ---------- 9 LÓGICA
@sc(Q("Piénselo así"))
def l1(g,s,e):
    a=Q("lo peor que le puede");h=Q("enterarse hoy");m=Q("Lo mejor dejar")
    g.title("Piénselo *así*",s+.1,out=a-.1);g.title("Lo peor: *enterarse hoy*, con calma",a+.05)
    ground(g,GY,at=s-.2);tree(g,200,GY,210,s);house(g,270,GY,1.12,s,ext=s+.2);g.re(925,GY-132,100,132,s+.1,.3,fill=g.wall)
    g.re(1010,GY-150,330,20,s+.2,.3,fill=g.wall);g.ln([(1060,GY-130),(1060,GY)],s+.3,.2);g.ln([(1290,GY-130),(1290,GY)],s+.3,.2)
    who(g,980,GY,370,"w",s+.1,sit=True,face=.8,ra=(26,-50));foto(g,PORT[0],1590,560,95,h-.2);g.bub(1130,280,560,140,["Esto es lo que","se puede hacer"],h+.4,(1550,470),44)
    with g.at(1200,GY-150):g.ln([(0,0),(0,-52),(54,-52),(54,0)],s+.4,.3,fill=OR,w=5);smoke(g,28,-62,.6)
@sc(Q("Lo mejor dejar de tener"),paper=True)
def l2(g,s,e):
    j=Q("justo cuando más");n=Q("cuando necesita vender",blk="9a");cu=Q("es decir");f=P(g.t,cu,.55)**2;sw=.09*math.sin(g.t*2.5)*(1-f)
    g.title("Lo mejor: *sacarse ese peso* de encima",s+.15,z=72)
    ground(g,GY,at=s-.2);house(g,1180,GY,1.35,s,ext=s+.1,ok=eio(P(g.t,cu+.3,.6)));sign(g,1000,GY,1,cu+.3)
    who(g,600,GY,285,"w",s,face=lerp(-.9,1.4,eio(P(g.t,cu+.2,.4))),look=0,ra=(20,-98) if g.t>cu+.4 else (15,-46),la=(-20,-98) if g.t>cu+.4 else (-15,-46))
    X=600-420*eo(P(g.t,cu,.6))
    if g.t<cu+.1:g.ln([(600,190),(600+200*math.sin(sw),350)],s,.2,w=7,live=True)
    with g.at(X if f else 600+200*math.sin(sw),lerp(350,GY-150,f),.95,sw):g.ln([(-100,0),(100,0),(145,150),(-145,150)],s+.1,.4,close=True,fill=NAVY);g.re(-30,-34,60,34,s+.2,.2,fill=NAVY);g.tx("SIN PAPELES",0,100,36,WH,at=s+.4)
def final_btn(g,s,extra=0):
    g.btn(960,520,at=s,z=70,press=s+.9);g.arr(960,650,960,800,s+.3,.35,c=RED,w=18,h=46) if 0 else 0
@sc(Q("Haga clic abajo ahora"),lead=.15,tr="up")
def l3(g,s,e):
    glow(g,960,500,700,.25);g.btn(960,430,at=s,z=78,press=s+1.0)
    for i in range(3):
        y=590+12*math.sin(g.t*7);g.ln([(860+0,y+i*62),(960,y+44+i*62),(1060,y+i*62)],s+.2+i*.1,.2,c=hx("#FF8A33"),w=18,live=True)
# ---------- 10 ADVERTENCIA
@sc(Q("Y una advertencia honesta"),paper=True)
def m1(g,s,e):
    c=Q("un comprador no espera")
    g.title("Una advertencia *honesta*",s+.15,out=c-.2);g.title("Un comprador *no espera* eternamente",c,z=74)
    w=eio(P(g.t,Q("eternamente"),1.6))
    ground(g,GY,at=s-.2);sign(g,330,GY,1.4,s-.1);house(g,480,GY,1.35,s-.1,ext=s+.1);who(g,1250+700*w,GY,400,"b",s,tie=True,face=-.9,flip=w==0,ra=(12,-70) if w==0 else (15,-46),walk=g.t*9 if 0<w<1 else 0)
    if w==0:clock(g,1500,410,105,s+.4,sp=5)
@sc(Q("Y esta ley aunque se alargó"),tr="push")
def m2(g,s,e):
    t=Q("Tiene plazo");p=Q("Pasada esa fecha");d=Q("se vuelve más difícil");c=Q("más caro",blk="10")
    g.title("La ley es *transitoria*",s+.15,out=t-.15);g.title("*Tiene plazo*",t,out=p-.2);g.title("Después, *ya no hay atajo*",p+.1,out=d-.15);g.title("Más difícil *y más caro*",d)
    k=eio(P(g.t,p-.1,.8))
    with g.at(0,0,1,0,1-k):hourglass(g,620,530,1.75,s,P(g.t,s,p-s));cal(g,1300,520,1.5,t-.2,"FINES DE",__import__("os").environ.get("VSL_PLAZO","2029"))
    if k>0:
        with g.at(0,0,1,0,k):
            pts=[(150,800),(420,790),(560,690),(760,672),(880,590),(1080,574),(1200,490),(1420,474),(1560,430)];g.ln(pts,p,1.2,w=9);g.ln([(150,806),(1780,806)],p,.6,w=6)
            u=P(g.t,p+.6,e-p);i=min(7,int(u*8));f=u*8-i;x=lerp(pts[i][0],pts[i+1][0],f);y=lerp(pts[i][1],pts[i+1][1],f);who(g,x,y+4,210,"w",p+.3,walk=g.t*6,face=-1.1,la=(-14,-60),ra=(18,-60))
            with g.at(1660,420):doc(g,0,0,150,180,p+.5,("",),n=5,z=16)
            for j in range(4):coin(g,1200+j*88,700,40,c+j*.1)
# ---------- 11 CIERRE
@sc(Q("Así que si no quiere"),tr="push")
def n1(g,s,e):
    c=Q("le cueste la venta");k=eio(P(g.t,s+.8,1.6))
    g.title("Que *esa pieza del fondo*…",s+.2,out=c-.15);g.title("…no le cueste *la venta*",c)
    with g.at(-250*k,-160*k,1+.2*k):
        ground(g,GY,at=s-1);house(g,620,GY,1.6,s-1,ext=s-1);sign(g,430,GY,1.25,s-1);tree(g,1650,GY,230,s-1)
@sc(Q("haga clic en el botón y pida"),paper=True,lead=.15,tr="up")
def n2(g,s,e):
    d=Q("diagnóstico ahora");phone(g,1390,545,.93,s-.2,fill=1,press=d+.2,send=d+.6);
    g.tx("Pida su",250,410,96,NAVY,"l",at=s+.1);g.tx("diagnóstico",250,520,120,OR,"l",at=s+.25);g.tx("hoy",250,625,96,NAVY,"l",at=d+.3)
    g.arr(850,690,1150,765,s+.7,.5,c=RED,w=18,h=48,bend=.18);finger(g,1420,800,s+.6,d+.2)
# ---------- 12 PRUEBA SOCIAL
@sc(Q("No me crea a mí"),lead=.3)
def o1(g,s,e):
    l=Q("Lea lo que dicen");a=Q("aquí abajo",blk="12")
    g.title("No me crea *a mí*",s+.1,out=l-.15);g.title("Lea lo que dicen *mis clientes*",l)
    with g.at(960,480):
        g.sh(-560,-210,1120,400,34);p=eo(P(g.t,s+.2,.4))
        with g.at(0,0,p,0,p):
            g.rr(-560,-210,1120,400,34,WH)
            for i in range(5):star(g,-300+i*150,-60,62,s+.6+i*.14)
            g.tx("Reseñas en Google",0,120,70,NAVY,at=l+.4)
    if g.t>a-.1:
        for i in range(2):
            y=720+12*math.sin(g.t*7);g.ln([(880,y+i*56),(960,y+40+i*56),(1040,y+i*56)],a+i*.1,.2,c=hx("#FF8A33"),w=18,live=True)
@sc(Q("Soy Patricio Becar",blk="12"),paper=True)
def o2(g,s,e):
    c=Q("Cuénteme de su casa");L=PORT[1];p=eo(P(g.t,s+.1,.5));w=L.get_width()
    if p>0:
        with g.at(960,300-(1-p)*40,560/w,0,p):g.c.set_source_surface(L,-w/2,-L.get_height()/2);g.c.paint_with_alpha(g.a)
    foto(g,PORT[0],560,600,78,s+.3);g.tx("Patricio Becar Elissegaray",665,592,58,NAVY,"l",at=s+.4);g.tx("Arquitecto, Universidad de Chile, desde 1999",665,644,36,AZ,"l","Inter SemiBold",at=s+.6)
    g.btn(960,800,at=c-.1,z=56,press=c+1.6)
    ground(g,GY+90,60,1860,s+.2);house(g,90,GY+90,.8,s+.3,ext=s+.6,ok=1);
    house(g,1480,GY+90,.72,s+.5,ext=s+.8,ok=1);tree(g,1420,GY+90,150,s+.7);tree(g,540,GY+90,130,s+.7)
PORT=[None,None]
SC.sort(key=lambda q:q[0]);SC[0][0]=-1
