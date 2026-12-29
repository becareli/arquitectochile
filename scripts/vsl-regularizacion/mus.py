import numpy as np,subprocess,json,re
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,fftconvolve
import sys;sys.path.insert(0,".")
from esc import SC,Q
SR=48000;DUR=348.2;N=int(DUR*SR);R=np.random.RandomState(7)
B1=Q("la mal llamada Ley del Mono")-.35;B2=Q("Entonces si quiere vender")-.35
ev=[]
def on(ch,p,t,d,v,h=.008):
    t=max(0,t+R.normal(0,h));v=int(np.clip(v+R.normal(0,3),1,127));ev.append((int(t*SR),1,ch,p,v));ev.append((int((t+d)*SR),0,ch,p,0))
# canales: 0 piano 1 cuerdas 2 pizzicato 3 bajo 4 guitarra 5 celesta 6 corno/pad 9 batería
pre=[(2,0,0,0),(2,1,48,0),(2,2,45,0),(2,3,32,0),(2,4,24,0),(2,5,8,0),(2,6,89,0),(2,9,0,1),(3,0,45,0),(3,1,60,0),(3,2,35,0),(3,4,66,0),(3,5,70,0)]
ev+=[(0,t,ch,a,b) for t,ch,a,b in pre]
def seg(a,b,bpm,prog,fn):
    n=round((b-a)/(240/bpm));bar=(b-a)/n
    for i in range(n):fn(a+i*bar,bar,i,n,*prog[i%len(prog)])
Am=(45,(57,60,64));F=(41,(53,57,60));C=(48,(55,60,64));Gm=(43,(55,59,62));Dm=(38,(57,62,65));E7=(40,(56,59,64));Em=(40,(55,59,64));G=(43,(55,59,62));Dd=(38,(57,62,66));Bm=(47,(54,59,62));A=(45,(57,61,64))
def ten(t,b,i,n,ba,ch):
    q=b/8;lv=.75+.25*min(1,i/ (n*.6));last=i>=n-3
    for k,j in enumerate((0,2,1,2,0,2,1,2)):
        if not last:on(2,ch[j]+(12 if k in(3,7) else 0),t+k*q,q*.7,58*lv+(10 if k%4==0 else 0))
    on(3,ba,t,b*.45,62*lv);on(3,ba,t+b*.5,b*.4,50*lv)
    if i>=4:
        for p in ch:on(1,p,t,b*1.02,30+14*lv)
    if i%2==0:on(0,ch[2]+12,t,b,46);on(0,ch[1]+12,t+3*q,b*.6,38)
    if last:
        for p in ch:on(0,p,t,b*.95,50)
def cal(t,b,i,n,ba,ch):
    q=b/8;dens=(i//8)%3
    for k,j in enumerate((0,1,2,1,0,2,1,2)):on(4,ch[j]+(12 if j==0 and k==4 else 0),t+k*q,q*2.2,52+(9 if k%4==0 else 0))
    on(3,ba,t,b*.6,58);on(3,ba+7 if ba<45 else ba-5,t+b*.625,b*.3,44)
    if dens!=0:
        for p in ch:on(1,p,t,b*1.03,34)
    m=[(ch[2]+12,0),(ch[1]+12,3),(ch[2]+12,4),(ch[0]+24 if dens==2 else ch[0]+12,6)]
    if dens!=1:
        for p,k in m[:2+(i%2)*2]:on(0,p,t+k*q,q*3,50)
    else:
        for p,k in m[:3]:on(5,p+12,t+k*q,q*3,34)
    if i>3:
        for k in range(8):on(9,70,t+k*q,.1,24+(10 if k%2 else 0),.004)
        on(9,37,t+b*.25*1,.1,20);on(9,37,t+b*.75,.1,24)
def ale(t,b,i,n,ba,ch):
    q=b/8;lv=.72+.28*min(1,i/(n*.7));fin=i==n-1
    if fin:
        for p in ch+tuple(x+12 for x in ch):on(0,p,t,b*1.6,64);on(1,p,t,b*1.6,52)
        on(3,ba,t,b*1.5,70);on(9,49,t,2,46);return
    for k,j in enumerate((0,1,2,1,2,1,0,1)):on(0,ch[j]+12,t+k*q,q*1.6,(58+(10 if k%4==0 else 0))*lv)
    for k in(0,3,4,6):on(3,ba,t+k*q,q*1.1,70*lv)
    for p in ch:on(1,p+(12 if i>=n//2 else 0),t,b*1.03,46*lv)
    for k in range(8):on(4,ch[k%3],t+k*q,q*1.3,46*lv)
    if i>=2:
        on(9,36,t,.2,62*lv);on(9,36,t+4*q,.2,56*lv);on(9,39 if 0 else 38,t+2*q,.2,34*lv);on(9,38,t+6*q,.2,38*lv)
        for k in range(8):on(9,42,t+k*q,.1,30*lv+(8 if k%2 else 0),.004)
    if i%8==0 and i:on(9,49,t,1.5,36)
seg(0,B1,92,[Am,F,Dm,E7,Am,F,C,Gm],ten)
seg(B1,B2,88,[C,G,Am,F,C,Em,F,G],cal)
seg(B2,DUR-3.2,100,[Dd,A,Bm,G],ale)
ev=sorted(ev,key=lambda e:(e[0],{2:0,3:0,0:1,1:2}[e[1]]))
subprocess.run(["syn/r","/usr/share/sounds/sf2/TimGM6mb.sf2",str(N),"m.raw"],input="\n".join(" ".join(map(str,e)) for e in ev).encode(),check=True)
m=np.fromfile("m.raw",np.float32).reshape(-1,2)
# sala
ln=int(1.7*SR);ir=R.randn(ln,2)*np.exp(-np.linspace(0,7,ln))[:,None];ir=sosfilt(butter(2,[250,5200],"bp",fs=SR,output="sos"),ir,axis=0);ir/=np.sqrt((ir**2).sum(0))
wet=np.stack([fftconvolve(m[:,c],ir[:,c])[:N] for c in(0,1)],1);m=m+.30*wet
m=sosfilt(butter(2,70,"hp",fs=SR,output="sos"),m,axis=0)
# hueco para la voz 1-4k
bp=sosfilt(butter(2,[1100,3800],"bp",fs=SR,output="sos"),m,axis=0);m=m-.45*bp
m/=np.sqrt((m**2).mean());m*=10**(-20/20)
# ---------- efectos
fx=np.zeros((N,2),np.float32)
def put(x,t,g):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    x=x[:N-i];fx[i:i+len(x)]+=(x[:,None] if x.ndim==1 else x)*g
def whoosh(d=.5):
    n=int(d*SR);x=R.randn(n);t=np.linspace(0,1,n);e=np.sin(np.pi*t**.8)**2;lo=sosfilt(butter(2,[300,1400],"bp",fs=SR,output="sos"),x);hi=sosfilt(butter(2,[1200,4500],"bp",fs=SR,output="sos"),x);y=(lo*(1-t)+hi*t*.6)*e;p=np.linspace(.2,.8,n);return np.stack([y*(1-p),y*p],1)
def thud():
    n=int(.35*SR);t=np.arange(n)/SR;return np.sin(2*np.pi*(95*t-60*t*t))*np.exp(-t*16)+.35*sosfilt(butter(2,1800,"lp",fs=SR,output="sos"),R.randn(n))*np.exp(-t*55)
def pop(f=620):
    n=int(.09*SR);t=np.arange(n)/SR;return np.sin(2*np.pi*(f*t+1800*t*t))*np.exp(-t*45)*np.minimum(1,t*600)
def bell(fs=(1046.5,1318.5)):
    n=int(1.1*SR);y=np.zeros(n);t=np.arange(n)/SR
    for i,f in enumerate(fs):
        u=np.maximum(0,t-i*.09);y+=(np.sin(2*np.pi*f*u)+.3*np.sin(2*np.pi*2.76*f*u)*np.exp(-u*9))*np.exp(-u*5)*(u>0)
    return y
def click():
    n=int(.03*SR);return R.randn(n)*np.exp(-np.arange(n)/SR*260)
for s,*_ in SC[1:]:put(whoosh(),s-.02,.16)
src=open("esc.py").read()
for ph,b in (("cae","1"),("frena","3"),("autorizó",None)):put(thud(),Q(ph,blk=b)+.05,.45)
put(thud(),Q("su casa califica",blk="1b")+.2,.35);put(thud(),Q("reconocida por la")+.7,.45);put(thud(),Q("es decir")+.5,.55);put(thud(),Q("hasta el día en que")+.95,.4);put(thud(),Q("Nada",blk="8")+.05,.5)
for ph in("Una pieza más","un segundo piso","un quincho"):
    try:put(pop(),Q(ph.lower()),.22)
    except KeyError:pass
for ph in("cuándo se construyó","cuántos metros cuadrados tiene","cuánto vale","aprobado","terminado"):put(pop(760),Q(ph),.2)
for ph in("La buena noticia","su venta sigue en pie","casa saneada"):put(bell(),Q(ph),.10)
put(bell((784,1046.5,1318.5)),Q("la mayoría de edad"),.09)
for t in(Q("Haga clic en el botón de abajo")+1.13,Q("Haga clic abajo ahora")+.98,Q("diagnóstico ahora")+.2,Q("Cuénteme de su casa",blk="12")+1.6):put(click(),t,.35);put(click(),t+.09,.2)
for i in range(5):put(pop(500+i*90),Q("No me crea a mí")+.35+i*.14,.16)
t=Q("Mientras más pasa el tiempo")
while t<Q("La buena noticia")-.4:put(click(),t,.10);t+=.5
# ---------- mezcla con ducking
v=wavfile.read("v2.wav")[1].astype(np.float32)/32768
if v.ndim>1:v=v.mean(1)
v=np.pad(v,(0,max(0,N-len(v))))[:N]
h=480;e=np.sqrt((v[:N//h*h].reshape(-1,h)**2).mean(1));sp=(e>.012).astype(float);g=np.zeros(len(sp));c=0.
for i,s in enumerate(np.maximum.reduce([np.roll(sp,-k) for k in range(0,12)])):c+=(s-c)*(.10 if s>c else .018);g[i]=c
g=np.interp(np.arange(N),np.arange(len(g))*h,g)
mv=10**((-29.5+7.5*(1-g)-(-20))/20)*1.0
tt=np.arange(N)/SR;mv*=np.clip((DUR-tt)/1.6,0,1)*np.clip(tt/.6,0.3,1)
mm=m*mv[:,None]
for x in(B1,B2):pass
y=v[:,None]+mm+fx*.55
wavfile.write("mix.wav",SR,(np.clip(y,-1.4,1.4)).astype(np.float32));wavfile.write("bed.wav",SR,(mm+fx*.55).astype(np.float32))
r=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9);a=g>.9
print("voz",r(v[a]),"musica bajo voz",r(mm[a]),"musica sola",r(mm[g<.3]),"fx",r(fx),B1,B2)
