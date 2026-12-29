import math,random,json,re,functools
import cairocffi as cairo
W,H,FPS=1920,1080,30
def hx(s):return tuple(int(s[i:i+2],16)/255 for i in(1,3,5))
AZ=hx("#1E4E86");NAVY=hx("#0F172A");OR=hx("#F97316");ORL=hx("#FDBA74");WARM=hx("#F6D9A0");WH=(1,1,1);RED=hx("#DC2626")
PAP=hx("#F4F8FD");CEL=hx("#E3EDF9");CREAM=hx("#FFF4E8");MID=hx("#2F68AA");GRIS=hx("#64748B");DEEP=hx("#173F72");SKIN=hx("#F3D3B4")
def cl(x,a=0.,b=1.):return a if x<a else b if x>b else x
def eo(x):x=cl(x);return 1-(1-x)**3
def eio(x):x=cl(x);return x*x*(3-2*x)
def lerp(a,b,t):return a+(b-a)*t
def P(t,at,d):return cl((t-at)/d) if d>0 else float(t>=at)
@functools.lru_cache(200000)
def poly(pts,smooth,close,seed,amp):
    p=list(pts)
    if close:p=p+[p[0]]
    out=[]
    if smooth and len(p)>2:
        n=len(p)
        for i in range(n-1):
            p0=p[i-1] if i>0 else (p[-2] if close else p[0]);p1=p[i];p2=p[i+1];p3=p[i+2] if i+2<n else (p[1] if close else p[-1])
            k=max(4,int(math.hypot(p2[0]-p1[0],p2[1]-p1[1])/14))
            for j in range(k):
                t=j/k;t2=t*t;t3=t2*t
                out.append(tuple(.5*(2*p1[d]+(p2[d]-p0[d])*t+(2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*t2+(3*p1[d]-p0[d]-3*p2[d]+p3[d])*t3) for d in(0,1)))
        out.append(p[-1])
    else:
        for (a,b),(c,d) in zip(p,p[1:]):
            k=max(1,int(math.hypot(c-a,d-b)/38))
            for j in range(k):out.append((a+(c-a)*j/k,b+(d-b)*j/k))
        out.append(p[-1])
    r=random.Random(hash((pts,seed)));o=[]
    ph=r.uniform(0,6.28);s=0;last=out[0]
    for i,(x,y) in enumerate(out):
        s+=math.hypot(x-last[0],y-last[1]);last=(x,y)
        o.append((x+amp*(math.sin(s/47+ph)+r.uniform(-.45,.45)),y+amp*(math.cos(s/53+ph*1.7)+r.uniform(-.45,.45))))
    if close:o[-1]=o[0]
    L=[0]
    for a,b in zip(o,o[1:]):L.append(L[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
    return tuple(o),tuple(L)
FACES={}
class G:
    def __init__(s,ctx,t,paper=False,T=0):
        s.c=ctx;s.t=t;s.paper=paper;s.T=T;s.seed=int(T*5)%3;s.ink=AZ if paper else WH;s.wall=WH if paper else hx("#27609F");s.k=1
        s.a=1
    # ---- trazo
    def ln(s,pts,at=0,dur=.6,c=None,w=6,fill=None,smooth=False,close=False,fa=1.,amp=1.3,dash=None,live=False):
        t=s.t
        if t<at:return
        if live:pts=tuple((round(x,1),round(y,1)) for x,y in pts)
        else:pts=tuple((float(x),float(y)) for x,y in pts)
        o,L=poly(pts,smooth,close,s.seed,amp/s.k)
        p=eo(P(t,at,dur));c=c or s.ink;x=s.c
        if fill is not None:
            f=cl((p-.45)/.5)
            if f>0:
                x.move_to(*o[0])
                for q in o[1:]:x.line_to(*q)
                x.close_path();x.set_source_rgba(*fill,fa*f*s.a);x.fill()
        if w<=0:return
        g=p*L[-1];x.move_to(*o[0])
        if p>=1:
            for q in o[1:]:x.line_to(*q)
            if close:x.close_path()
        else:
            for i in range(1,len(o)):
                if L[i]<=g:x.line_to(*o[i])
                else:
                    f=(g-L[i-1])/max(1e-6,L[i]-L[i-1]);x.line_to(lerp(o[i-1][0],o[i][0],f),lerp(o[i-1][1],o[i][1],f));break
        x.set_line_width(w/s.k);x.set_line_cap(1);x.set_line_join(1);x.set_source_rgba(*c,s.a)
        if dash:x.set_dash([d/s.k for d in dash])
        x.stroke()
        if dash:x.set_dash([])
    def re(s,x,y,bw,bh,at=0,dur=.6,**k):s.ln([(x,y),(x+bw,y),(x+bw,y+bh),(x,y+bh)],at,dur,close=True,**k)
    def el(s,cx,cy,r,at=0,dur=.5,ry=None,**k):
        ry=ry or r;s.ln([(cx+r*math.cos(a*math.pi/5-1.57),cy+ry*math.sin(a*math.pi/5-1.57)) for a in range(10)],at,dur,smooth=True,close=True,**k)
    def arr(s,x1,y1,x2,y2,at=0,dur=.5,c=OR,w=8,h=26,bend=0):
        mx,my=(x1+x2)/2-(y2-y1)*bend,(y1+y2)/2+(x2-x1)*bend
        s.ln([(x1,y1),(mx,my),(x2,y2)],at,dur,c=c,w=w,smooth=True)
        a=math.atan2(y2-my,x2-mx)
        s.ln([(x2-h*math.cos(a-.55),y2-h*math.sin(a-.55)),(x2,y2),(x2-h*math.cos(a+.55),y2-h*math.sin(a+.55))],at+dur*.6,.25,c=c,w=w)
    def chk(s,x,y,z,at=0,c=OR,w=12):s.ln([(x-z*.5,y),(x-z*.12,y+z*.38),(x+z*.55,y-z*.45)],at,.35,c=c,w=w)
    def crs(s,x,y,z,at=0,c=RED,w=11):s.ln([(x-z/2,y-z/2),(x+z/2,y+z/2)],at,.2,c=c,w=w);s.ln([(x+z/2,y-z/2),(x-z/2,y+z/2)],at+.15,.2,c=c,w=w)
    # ---- grupo transformado
    def at(s,x,y,z=1,rot=0,a=1):return _T(s,x,y,z,rot,a)
    def rr(s,x,y,w,h,r,fill,a=1,stroke=None,lw=4):
        c=s.c;c.new_sub_path()
        for cx,cy,q in((x+w-r,y+r,-1),(x+w-r,y+h-r,0),(x+r,y+h-r,1),(x+r,y+r,2)):c.arc(cx,cy,r,q*math.pi/2,(q+1)*math.pi/2)
        c.close_path()
        if fill:c.set_source_rgba(*fill,a*s.a);c.fill_preserve() if stroke else c.fill()
        if stroke:c.set_source_rgba(*stroke,s.a);c.set_line_width(lw/s.k);c.stroke()
    def sh(s,x,y,w,h,r=18):
        for i in range(5):s.rr(x-6+i*1.5,y+8+i*2.5,w+12-3*i,h+10-2*i,r,NAVY,.055)
    # ---- texto
    def tx(s,txt,x,y,z,c=None,al="c",f="Inter ExtraBold",a=1,at=None,rot=0):
        if at is not None:
            p=eo(P(s.t,at,.3))
            if p<=0:return 0
            a*=p;y+=(1-p)*18
        X=s.c;X.select_font_face(f);X.set_font_size(z);xb,yb,ew,eh,xa,ya=X.text_extents(txt)
        ox=-xa/2 if al=="c" else 0 if al=="l" else -xa
        X.save();X.translate(x,y)
        if rot:X.rotate(rot)
        X.move_to(ox,0);X.set_source_rgba(*(c or(NAVY if s.paper else WH)),a*s.a);X.show_text(txt);X.restore();return xa
    def wd(s,txt,z,f="Inter ExtraBold"):
        s.c.select_font_face(f);s.c.set_font_size(z);return s.c.text_extents(txt)[4]
    def title(s,txt,at=0,y=150,z=76,out=None,x=960,al="c"):
        """*palabra* = naranja; entra palabra por palabra"""
        t=s.t
        if t<at or(out and t>out+.25):return
        fo=1 if not out else 1-P(t,out,.25)
        z=min([z]+[z*1440/max(1,s.wd(l.replace('*',''),z)) for l in txt.split('|')])
        for li,l in enumerate(txt.split("|")):
            it=[];o=False
            for w in l.split(" "):
                st=w.startswith("*") or o;o=(w.startswith("*") or o) and not w.rstrip(".,?!:").endswith("*");it.append((w.replace("*",""),st))
            sp=z*.27;ws=[s.wd(w,z) for w,_ in it];tot=sum(ws)+sp*(len(ws)-1);X=x-tot/2 if al=="c" else x
            for i,(w,o2) in enumerate(it):
                p=eo(P(t,at+.07*i+.12*li,.32))
                if p>0:s.tx(w,X,y+li*z*1.14+(1-p)*34,z,(OR if s.paper else hx("#FF8A33")) if o2 else None,"l",a=p*fo)
                X+=ws[i]+sp
    def note(s,txt,x,y,z=52,at=0,c=None,rot=-.04,dur=None,al="c"):
        if s.t<at:return
        p=P(s.t,at,dur or .02*len(txt)+.15);X=s.c;X.save();X.translate(x,y);X.rotate(rot);w=s.wd(txt,z,"Caveat");ox=-w/2 if al=="c" else 0
        X.rectangle(ox-8,-z*1.1,(w+20)*p,z*1.7);X.clip();s.tx(txt,ox,0,z,c or(OR if s.paper else ORL),"l","Caveat");X.restore()
    def bub(s,x,y,w,h,lines,at,tail,z=42,fill=WH,c=NAVY,hl=None):
        p=eo(P(s.t,at,.28))
        if p<=0:return
        with s.at(tail[0],tail[1],.6+.4*p,0,p):
            X=x-tail[0];Y=y-tail[1];s.sh(X,Y,w,h,30)
            s.c.move_to(X+w*.35,Y+h-4) if tail[1]>y else s.c.move_to(X+w*.35,Y+4)
            bx=cl(-X,60,w-60)+X;yy=Y+h-3 if tail[1]>y else Y+3
            s.c.move_to(bx-26,yy);s.c.line_to(0,0);s.c.line_to(bx+26,yy);s.c.close_path();s.c.set_source_rgba(*fill,s.a);s.c.fill()
            s.rr(X,Y,w,h,30,fill)
            for i,l in enumerate(lines):s.tx(l,X+w/2,Y+h/2+z*.35+(i-(len(lines)-1)/2)*z*1.22,z,OR if hl==i else c,f="Inter SemiBold" if hl!=i else "Inter ExtraBold")
    def stamp(s,txt,x,y,at,z=70,c=RED,rot=-.12):
        p=P(s.t,at,.16)
        if c==RED and not s.paper:c=hx('#FF7A70')
        if p<=0:return
        with s.at(x,y,lerp(1.9,1,eo(p)),rot,p):
            w=s.wd(txt,z)+60;s.rr(-w/2,-z*.85,w,z*1.42,14,WH if s.paper else DEEP,.88);s.rr(-w/2,-z*.85,w,z*1.42,14,None,1,c,9);s.tx(txt,0,z*.22,z,c)
    def btn(s,x,y,txt="Pedir mi diagnóstico",at=0,z=46,press=None):
        p=eo(P(s.t,at,.35))
        if p<=0:return
        k=1+.018*math.sin(s.t*4)
        if press and press<=s.t<press+.3:k*=1-.07*math.sin(math.pi*(s.t-press)/.3)
        with s.at(x,y,p*k,0,p):
            w=s.wd(txt,z)+100;s.sh(-w/2,-z,w,z*2,20)
            if press and s.t>press:
                q=P(s.t,press,.6);s.rr(-w/2-40*q,-z-40*q,w+80*q,2*z+80*q,22+30*q,None,1,(1,.6,.25) if q<1 else OR,(1-q)*10+.01)
            s.rr(-w/2,-z,w,z*2,20,OR);s.tx(txt,0,z*.35,z,WH)
    def tick(s,x,y,at,r=26,c=OR):
        p=eo(P(s.t,at,.25))
        if p>0:
            with s.at(x,y,p,0,p):
                s.rr(-r,-r,2*r,2*r,r,c);s.c.move_to(-r*.42,0);s.c.line_to(-r*.1,r*.36);s.c.line_to(r*.46,-r*.36);s.c.set_line_width(r*.24);s.c.set_line_cap(1);s.c.set_line_join(1);s.c.set_source_rgba(1,1,1,s.a);s.c.stroke()
    def num(s,n,x,y,at,r=44,c=AZ):
        p=eo(P(s.t,at,.3))
        if p>0:
            with s.at(x,y,p,0,p):s.rr(-r,-r,2*r,2*r,r,c);s.tx(str(n),0,r*.38,r*1.1,WH)
class _T:
    def __init__(s,g,x,y,z,r,a):s.g,s.v=g,(x,y,z,r,a)
    def __enter__(s):
        g=s.g;x,y,z,r,a=s.v;z=max(z,.01);s.o=(g.k,g.a);g.c.save();g.c.translate(x,y)
        if r:g.c.rotate(r)
        g.c.scale(z,z);g.k*=z;g.a*=a;return g
    def __exit__(s,*e):s.g.c.restore();s.g.k,s.g.a=s.o
# =================== objetos
def glow(g,x,y,r,a=.5,c=WARM):
    q=cairo.RadialGradient(x,y,0,x,y,r);q.add_color_stop_rgba(0,*c,a*g.a);q.add_color_stop_rgba(1,*c,0);g.c.set_source(q);g.c.arc(x,y,r,0,6.3);g.c.fill()
def tree(g,x,y,h=190,at=0):
    sw=math.sin(g.T*1.1+x)*3
    g.ln([(x,y),(x+1,y-h*.5)],at,.3,w=5)
    g.el(x+sw,y-h*.7,h*.29,at+.15,.5,ry=h*.31,w=5,fill=g.wall,fa=.85)
    g.ln([(x+sw-h*.14,y-h*.72),(x+sw-h*.05,y-h*.62),(x+sw+h*.07,y-h*.75)],at+.5,.3,w=3,smooth=True)
def win(g,x,y,w,h,at,lit):
    g.re(x,y,w,h,at,.35,w=5,fill=mix(DEEP if not g.paper else CEL,WARM,lit))
    g.ln([(x+w/2,y),(x+w/2,y+h)],at+.2,.2,w=4);g.ln([(x,y+h/2),(x+w,y+h/2)],at+.25,.2,w=4)
def mix(a,b,t):return tuple(lerp(p,q,t) for p,q in zip(a,b))
def smoke(g,x,y,s=1):
    for i in range(3):
        q=(g.T*.35+i/3)%1
        if g.a>0:g.c.arc(x+math.sin(q*5+i)*12*s,y-q*90*s,(6+q*13)*s,0,6.3);g.c.set_line_width(3/g.k);g.c.set_source_rgba(*g.ink,(1-q)*.6*g.a);g.c.stroke()
def house(g,x,y,z=1,at=0,lit=1,ext=None,ok=0,fl2=None,qui=None,d=1.,smk=True):
    """base en y; ext/fl2/qui = instante en que aparece cada ampliación; ok 0..1 = regularizada"""
    ec=mix(OR,g.ink,ok) ;ef=mix(OR,g.wall,ok);fa=lerp(.30,1,ok);das=(16,11) if ok<.5 else None
    with g.at(x,y,z):
        if lit>0:glow(g,170,-110,330,.42*lit*P(g.t,at+.4*d,.8))
        if qui is not None and g.t>=qui:
            g.ln([(-232,0),(-232,-128)],qui,.3,c=ec);g.ln([(-46,0),(-46,-128)],qui+.05,.3,c=ec)
            g.ln([(-256,-122),(-140,-178),(-22,-122)],qui+.15,.4,c=ec,close=True,fill=ef,fa=fa)
            g.ln([(-170,-44),(-108,-44),(-116,-20),(-162,-20)],qui+.3,.3,c=g.ink,w=5,close=True);g.ln([(-158,-20),(-166,0)],qui+.4,.1,w=4);g.ln([(-120,-20),(-112,0)],qui+.4,.1,w=4)
            if g.t>qui+.6:smoke(g,-139,-52,.55)
        g.ln([(232,-214),(232,-292),(264,-292),(264,-192)],at+.3*d,.3*d,fill=g.wall)
        g.ln([(20,0),(20,-150),(320,-150),(320,0)],at,.5*d,fill=g.wall,close=True)
        if fl2 is not None and g.t>=fl2:
            g.re(66,-262,208,112,fl2,.5,c=ec,fill=mix(g.wall,ef,.45 if ok<.5 else 1),dash=None)
            q=g.ink;win(g,96,-232,54,50,fl2+.25,lit);win(g,190,-232,54,50,fl2+.3,lit)
            r=-112*eo(P(g.t,fl2,.5))
        else:r=0
        g.ln([(-6,-146),(170,-252),(346,-146)] if not r else [(40,-146+r),(170,-226+r),(300,-146+r)],at+.25*d if not r else 0,.45*d if not r else 0,fill=g.wall,close=True,live=bool(r))
        win(g,52,-108,74,60,at+.5*d,lit);win(g,226,-108,68,60,at+.6*d,lit)
        g.ln([(150,0),(150,-78),(174,-96),(198,-78),(198,0)],at+.45*d,.4*d,w=5,fill=mix(g.wall,WARM,lit*.9))
        if g.t>at+.5*d:g.c.arc(189,-40,4,0,6.3);g.c.set_source_rgba(*g.ink,g.a);g.c.fill()
        if smk and lit>.3 and g.t>at+d and fl2 is None:smoke(g,248,-300,.8)
        if ext is not None and g.t>=ext:
            g.ln([(322,0),(322,-112),(470,-112),(470,0)],ext,.6,c=ec,fill=ef,fa=fa,dash=das,close=True);g.ln([(312,-118),(486,-104)],ext+.35,.3,c=ec,w=8)
            win(g,362,-84,66,48,ext+.4,lit)
def ground(g,y,x1=60,x2=1860,at=0,dur=.8,w=6):g.ln([(x1,y),((x1+x2)/2,y+2),(x2,y)],at,dur,w=w)
def sign(g,x,y,z=1,at=0,txt="SE VENDE",rot=0,c=None):
    with g.at(x,y,z,rot):
        g.ln([(-70,0),(-70,-150)],at,.25);g.ln([(70,0),(70,-150)],at+.05,.25)
        p=eo(P(g.t,at+.15,.3))
        if p>0:
            with g.at(0,-190,p):g.rr(-122,-44,244,88,12,c or WH,1,OR if g.paper else None,6);g.tx(txt,0,17,46,WH if c else NAVY)
def limb(g,pts,w,col):
    c=g.c
    for ww,cc in((w+2*5.5/g.k,g.ink),(w,col)):
        c.move_to(*pts[0]);c.curve_to(*[v for p in(lerpp(pts[0],pts[1],.66),lerpp(pts[2],pts[1],.66),pts[2]) for v in p]);c.set_line_width(ww);c.set_line_cap(1);c.set_source_rgba(*cc,g.a);c.stroke()
HAIR=hx("#7B4A2D")
def lerpp(a,b,t):return(lerp(a[0],b[0],t),lerp(a[1],b[1],t))
def shape(g,pts,col,lw=5.5,close=True):
    c=g.c;o,_=poly(tuple(pts),True,close,g.seed,.5/g.k);c.move_to(*o[0])
    for q in o[1:]:c.line_to(*q)
    if col:c.set_source_rgba(*col,g.a);c.fill_preserve()
    c.set_source_rgba(*g.ink,g.a);c.set_line_width(lw/g.k);c.set_line_join(1);c.stroke()
SKC={"w":(WARM,MID),"m":(hx("#5B8FCB"),NAVY),"b":(WH,NAVY),"k":(OR,NAVY),"f":(NAVY,NAVY),"o":(hx("#8FB4DE"),DEEP)}
def who(g,x,y,h,kind="m",at=0,flip=False,face=1,la=(-15,-46),ra=(15,-46),walk=0,sit=False,tie=False,look=0,hold=None):
    """h alto px; manos la/ra en % del alto respecto de los pies"""
    p=eo(P(g.t,at,.35))
    if p<=0:return
    top,pan=SKC[kind];bob=abs(math.sin(walk))*1.6 if walk else math.sin(g.T*1.7+x)*.35
    if kind=="b":top=hx("#DCE8F6")
    with g.at(x,y+(1-p)*30,h/100,0,p):
        if flip:g.c.scale(-1,1)
        g.c.translate(0,-bob)
        sk=math.sin(walk)*11 if walk else 0
        if sit:
            limb(g,[(-3,-36),(14,-37),(16,-2)],7,pan);limb(g,[(4,-36),(22,-37),(24,-2)],7,pan)
        else:
            limb(g,[(-4,-43),(-5-sk*.4,-22),(-6-sk,-2)],7.5,pan);limb(g,[(4,-43),(5+sk*.4,-22),(6+sk,-2)],7.5,pan)
        e=lambda a,s:((a[0]*.62+s*13)*.62+s*4,(a[1]-70)*.5+5)
        limb(g,[(-9,-70),e(la,-1),la],5.2,top)
        if kind=="w":shape(g,[(-10,-73),(0,-76),(10,-73),(9,-55),(14,-34),(0,-32),(-14,-34),(-9,-55)],top)
        else:shape(g,[(-12,-73),(0,-76),(12,-73),(11,-54),(10,-40),(0,-39),(-10,-40),(-11,-54)],top)
        if tie:shape(g,[(0,-73),(3,-68),(1.8,-53),(0,-50),(-1.8,-53),(-3,-68)],OR,2.5)
        if kind=="w":shape(g,[(-9,-92),(-6,-101),(4,-103),(11,-95),(12.5,-84),(14,-74),(8,-71),(0,-74),(-8,-71),(-14,-74),(-12,-84)],HAIR,4)
        shape(g,[(0,-99),(7,-96),(8.6,-88),(5.5,-80),(0,-77.5),(-5.5,-80),(-8.6,-88),(-7,-96)],SKIN)
        if kind=="w":shape(g,[(-9.4,-88),(-7,-98),(2,-102),(9.4,-96),(9.6,-87),(6,-93),(1,-96),(-4,-93)],HAIR,.01)
        elif kind=="k":shape(g,[(-9,-90),(-9,-98),(0,-103),(9,-98),(9,-90),(3,-95),(-3,-94)],DEEP,3)
        elif kind=="o":shape(g,[(-9.4,-86),(-10,-95),(-6,-98),(-7.5,-90)],WH,3);shape(g,[(9.4,-86),(10,-95),(6,-98),(7.5,-90)],WH,3)
        else:shape(g,[(-9.2,-88),(-9,-98),(-2,-103),(7,-101),(9.4,-89),(5.5,-95),(-4,-95.5)],DEEP,3)
        c=g.c;c.set_source_rgba(*NAVY,g.a)
        bl=.15 if (g.T*.37+x*.013)%1>.965 else 1
        for ex in(-3,3.4):c.save();c.translate(ex+look*1.5,-88.5);c.scale(1,bl);c.arc(0,0,1.05,0,6.3);c.fill();c.restore()
        c.set_line_width(1.1);c.set_line_cap(1);m=face*1.9;c.move_to(-3+look,-83.3-m*.35);c.curve_to(-1.5+look,-83.3+m,2+look,-83.3+m,3.4+look,-83.3-m*.35);c.stroke()
        if face<0:
            c.move_to(-4.8+look,-91.4);c.line_to(-1.8+look,-92.4);c.move_to(5+look,-91.4);c.line_to(2.2+look,-92.4);c.set_line_width(.9);c.stroke()
        limb(g,[(9,-70),e(ra,1),ra],5.2,top)
        for q in(la,ra):c.arc(q[0],q[1],2.9,0,6.3);c.set_source_rgba(*SKIN,g.a);c.fill_preserve();c.set_source_rgba(*g.ink,g.a);c.set_line_width(4/g.k);c.stroke()
        if hold:hold(g,ra)
def doc(g,x,y,w,h,at=0,tit=("CERTIFICADO DE","RECEPCIÓN FINAL"),rot=0,seal=None,n=5,z=None,fall=True):
    p=eo(P(g.t,at,.45))
    if p<=0:return
    with g.at(x,y-(1-p)*(160 if fall else 0),1,rot-(1-p)*.12,p):
        g.sh(-w/2,-h/2,w,h,10);g.rr(-w/2,-h/2,w,h,10,WH,1,AZ,5)
        z=z or w*.088
        for i,l in enumerate(tit):g.tx(l,0,-h/2+z*1.75+i*z*1.22,z,NAVY)
        y0=-h/2+z*(1.6+1.22*len(tit))+z*.7;gp=(h/2-y0-h*.12)/max(1,n)
        for i in range(n):g.ln([(-w*.4,y0+i*gp),(w*(.4 if i%3!=2 else .12),y0+i*gp)],at+.3+i*.06,.3,c=hx("#A9C2E0"),w=6,amp=.6)
        if seal is not None:
            q=eo(P(g.t,seal,.2))
            if q>0:
                with g.at(w*.24,h*.3,lerp(1.9,1,q),-.2,q):
                    r=w*.17;g.c.arc(0,0,r,0,6.3);g.c.set_source_rgba(*OR,.13*g.a);g.c.fill();g.el(0,0,r,c=OR,w=7,dur=0);g.el(0,0,r*.78,c=OR,w=3,dur=0);g.chk(0,2,r*.85,c=OR,dur=0) if False else g.ln([(-r*.4,0),(-r*.1,r*.32),(r*.42,-r*.34)],0,0,c=OR,w=10)
def bank(g,x,y,z=1,at=0,txt="BANCO",lit=.6,c=None):
    with g.at(x,y,z):
        g.re(-180,-190,360,190,at,.5,fill=g.wall)
        for i in range(5):
            a=-150+i*68;g.re(a,-186,28,170,at+.25+i*.05,.3,w=5,fill=mix(g.wall,WARM,.0))
            if i<4:g.rr(a+38,-150,20,90,9,WARM,lit*P(g.t,at+.6,.4))
        g.re(-206,-18,412,20,at+.3,.3,fill=g.wall);g.re(-206,-222,412,34,at+.35,.3,fill=g.wall)
        g.ln([(-216,-224),(0,-326),(216,-224)],at+.4,.4,close=True,fill=c or g.wall);g.tx(txt,0,-243,42 if len(txt)<7 else 30 if len(txt)<15 else 24,WH if c else None,at=at+.6)
def lens(g,x,y,r,at=0,c=OR):
    p=eo(P(g.t,at,.3))
    if p<=0:return
    g.ln([(x+r*.7,y+r*.72),(x+r*1.55,y+r*1.6)],at,.2,c=c,w=22);g.c.arc(x,y,r,0,6.3);g.c.set_source_rgba(1,1,1,.16*p);g.c.fill();g.el(x,y,r,at,.35,c=c,w=12)
def clock(g,x,y,r,at=0,sp=0,c=None):
    g.el(x,y,r,at,.5,w=9,fill=WH if g.paper else DEEP,c=c)
    if g.t<at+.4:return
    for i in range(12):
        a=i*math.pi/6;g.c.move_to(x+r*.82*math.cos(a),y+r*.82*math.sin(a));g.c.line_to(x+r*.9*math.cos(a),y+r*.9*math.sin(a))
    g.c.set_line_width(4/g.k);g.c.set_source_rgba(*g.ink,g.a);g.c.stroke()
    a=g.t*sp;
    for an,l,w,cc in((a/12-1.2,.5,10,g.ink),(a-1.57,.72,8,OR)):g.c.move_to(x,y);g.c.line_to(x+r*l*math.cos(an),y+r*l*math.sin(an));g.c.set_line_width(w/g.k);g.c.set_line_cap(1);g.c.set_source_rgba(*cc,g.a);g.c.stroke()
def phone(g,x,y,z=1,at=0,fill=0,press=None,send=None):
    p=eo(P(g.t,at,.5))
    if p<=0:return
    with g.at(x,y+(1-p)*500,z):
        g.sh(-190,-370,380,740,50);g.rr(-190,-370,380,740,50,NAVY);g.rr(-172,-350,344,700,36,PAP)
        g.tx("Cuénteme de su casa",0,-286,29,NAVY)
        for i,(l,v) in enumerate((("Comuna","La Florida"),("Metros ampliados","45 m²"),("Año de construcción","2012"),("Teléfono","+56 9 ···· ····"))):
            Y=-240+i*108;g.tx(l,-146,Y+22,20,GRIS,"l","Inter SemiBold");g.rr(-150,Y+32,300,56,12,WH,1,hx("#C6D6EA"),3)
            q=cl(fill*4-i)
            if q>0:g.tx(v[:max(1,int(len(v)*q))],-132,Y+69,26,NAVY,"l","Inter SemiBold")
        b=1-(.07*math.sin(math.pi*cl((g.t-press)/.3)) if press and press<g.t<press+.3 else 0)
        with g.at(0,250,b):g.rr(-150,-36,300,72,16,OR);g.tx("Pedir mi diagnóstico",0,9,25,WH)
        if send and g.t>send:
            q=eo(P(g.t,send,.3))
            with g.at(0,0,1,0,q):g.rr(-172,-350,344,700,36,PAP);g.tx("¡Recibido!",0,90,48,NAVY)
            g.tick(0,-60,send+.1,80)
def finger(g,x,y,at,to):
    """mano indicadora simple"""
    if g.t<at:return
    q=eio(P(g.t,at,to-at));X=lerp(x+260,x,q);Y=lerp(y+260,y,q);Y+=10*math.sin(math.pi*P(g.t,to,.3))
    with g.at(X,Y,1.15,-.35):
        shape(g,[(-10,4),(0,-6),(10,4),(12,52),(36,56),(56,68),(58,104),(40,142),(-6,142),(-34,108),(-44,84),(-30,78),(-11,92)],SKIN,6)
def foto(g,POR,x,y,r,at=0):
    p=eo(P(g.t,at,.4))
    if p<=0:return
    with g.at(x,y,p,0,p):
        s=2*r/463;g.c.save();g.c.scale(s,s);g.c.translate(-232.5,-296);g.c.set_source_surface(POR,0,0);g.c.get_source().set_filter(cairo.FILTER_GOOD);g.c.paint_with_alpha(g.a);g.c.restore()
def hourglass(g,x,y,z,at,q):
    with g.at(x,y,z):
        for a,b in(((-80,-140),(80,-140)),((-80,140),(80,140))):g.ln([a,b],at,.3,w=12)
        g.ln([(-62,-134),(-56,-70),(-6,0),(-56,70),(-62,134)],at+.1,.5,smooth=True);g.ln([(62,-134),(56,-70),(6,0),(56,70),(62,134)],at+.1,.5,smooth=True)
        if g.t>at+.5:
            c=g.c;h=lerp(96,10,q);w=lambda v:8+50*(v/100)**.8
            c.move_to(-w(h),-h);c.line_to(w(h),-h);c.line_to(0,-4);c.close_path();c.set_source_rgba(*OR,g.a);c.fill()
            h2=lerp(6,74,q);c.move_to(-54,130);c.line_to(54,130);c.line_to(0,130-h2);c.close_path();c.fill()
            c.move_to(0,-4);c.line_to(0,128);c.set_line_width(4);c.set_source_rgba(*OR,g.a);c.stroke()
def cal(g,x,y,z,at,top,big,sub=""):
    p=eo(P(g.t,at,.4))
    if p<=0:return
    with g.at(x,y,z*p,0,p):
        g.sh(-150,-140,300,300,20);g.rr(-150,-140,300,300,20,WH,1,AZ,5);g.rr(-150,-140,300,76,20,OR);g.c.rectangle(-150,-90,300,26);g.c.set_source_rgba(*OR,g.a);g.c.fill()
        g.tx(top,0,-88,40,WH);g.tx(big,0,68 if sub else 84,128 if len(big)<3 else 100,NAVY)
        if sub:g.tx(sub,0,128,40,GRIS)
        for a in(-80,80):g.rr(a-8,-164,16,46,8,AZ)
def key(g,x,y,z,at,rot=0,c=OR):
    with g.at(x,y,z,rot):g.el(0,0,34,at,.3,c=c,w=12);g.ln([(34,0),(140,0)],at+.15,.25,c=c,w=12);g.ln([(104,0),(104,30)],at+.3,.1,c=c,w=12);g.ln([(136,0),(136,38)],at+.3,.1,c=c,w=12)
def star(g,x,y,r,at,c=OR):
    p=eo(P(g.t,at,.3))
    if p<=0:return
    with g.at(x,y,p,(1-p)*-1.2,p):
        for i in range(10):
            a=i*math.pi/5-math.pi/2;q=r if i%2==0 else r*.44;(g.c.move_to if i==0 else g.c.line_to)(q*math.cos(a),q*math.sin(a))
        g.c.close_path();g.c.set_line_join(1);g.c.set_source_rgba(*c,g.a);g.c.set_line_width(8);g.c.stroke_preserve();g.c.fill()
def coin(g,x,y,r,at=0):
    p=eo(P(g.t,at,.3))
    if p>0:
        with g.at(x,y,p):g.el(0,0,r,0,0,fill=OR,c=g.ink,w=6);g.tx("$",0,r*.42,r*1.2,WH)
