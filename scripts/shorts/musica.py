# Guitarra suave original (cuerda pulsada sintetizada), sin derechos de terceros. Uso: python3 musica.py salida.wav segundos
import sys,numpy as np,wave
out,D=sys.argv[1],float(sys.argv[2]);R=48000;n=int(D*R);x=np.zeros(n+R*4);rng=np.random.default_rng(3)
def pluck(m,t,v,d=2.6):
    f=440*2**((m-69)/12);N=int(R/f);b=rng.uniform(-1,1,N);b=np.convolve(np.r_[b,b],np.ones(9)/9,'same')[:N];L=int(d*R);y=np.zeros(L)
    for i in range(0,L,N):
        k=min(N,L-i);y[i:i+k]=b[:k];b=.996*.5*(b+np.roll(b,1))
    y*=np.minimum(1,np.arange(L)/150)*np.linspace(1,0,L);i=int(t*R)
    if i<n:x[i:i+L]+=(v*y)[:len(x)-i]
C=[(43,59,62,67),(50,57,62,66),(40,55,59,64),(48,55,60,64)];q=60/88;t=0;i=0
while t<D-2.5:
    c=C[i%4];pluck(c[0],t,.9,3.2)
    for j,k in enumerate((1,2,3,2,1,3,2)):pluck(c[k],t+(j+1)*q/2+rng.normal(0,.006),.42+.1*(j%2))
    t+=4*q;i+=1
for j,m in enumerate((43,55,59,62,67)):pluck(m,min(t,D-2.6)+j*.05,.7,3)
x=x[:n];x/=abs(x).max();x*=.35*np.minimum(1,(n-np.arange(n))/(R*1.2))
w=wave.open(out,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((x*32767).astype('<i2').tobytes())
