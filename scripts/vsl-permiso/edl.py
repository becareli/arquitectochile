import numpy as np,json
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
SR=48000
V=wavfile.read("voz48.wav")[1].astype(np.float32)/32768
# (bloque, inicio, fin, pausa después)  — segundos sobre la grabación original
P=[("1",11.35,18.42,.26),("1",22.10,24.20,.42),("1",24.70,55.55,.75),
("2",61.45,84.40,.75),("3",88.85,141.80,.75),
("4",146.63,153.40,.40),("4",154.90,195.15,.75),
("5",199.36,217.76,.16),("5",220.88,223.70,.75),
("6",232.46,247.80,.45),("6",250.70,260.56,.38),("6",264.06,401.60,.80),
("7",410.10,419.15,.40),("7",422.84,445.45,.70),
("8",448.76,466.85,.70),
("9",472.70,490.60,.38),("9",494.80,509.05,.75),
("10",511.83,515.90,.42),("10",530.42,548.70,.70),
("11",553.02,569.95,.42),("11",573.02,575.05,.75),
("12",581.08,587.25,.45),("12",602.58,603.06,.03),("12",604.04,609.80,.35),("12",614.04,619.80,0)]
def rms(x,n=480):
    k=len(x)//n;return 20*np.log10(np.sqrt((x[:k*n].reshape(k,n)**2).mean(1))+1e-7)
def lvl(x):
    d=rms(x);d=d[d>-42];return 10*np.log10((10**(d/10)).mean())
def tidy(x,mx=.52,to=.42):
    d=rms(x)<-42;out=[];i=0;n=480;pos=0
    while i<len(d):
        if d[i]:
            j=i
            while j<len(d) and d[j]:j+=1
            if i>0 and j<len(d) and (j-i)*.01>mx:
                a=i*n+int(to*.55*SR);b=j*n-int(to*.45*SR);out.append((pos,a));pos=b
            i=j
        else:i+=1
    out.append((pos,len(x)));y=[];f=int(.008*SR);w=np.linspace(0,1,f,dtype=np.float32)
    for a,b in out:
        c=x[a:b].copy();c[:f]*=w;c[-f:]*=w[::-1];y.append(c)
    return np.concatenate(y)
hp=butter(2,75,"hp",fs=SR,output="sos");out=[];M=[];t=.35
for n,a,b,g in P:
    x=sosfilt(hp,V[int(a*SR):int(b*SR)]).astype(np.float32);f=int(.015*SR);w=np.linspace(0,1,f,dtype=np.float32);x[:f]*=w;x[-f:]*=w[::-1]
    x=tidy(x);x*=10**((-20-lvl(x))/20);M.append((n,round(t,3),round(t+len(x)/SR,3)));out+=[x,np.zeros(int(g*SR),np.float32)];t+=len(x)/SR+g
y=np.concatenate([np.zeros(int(.35*SR),np.float32)]+out+[np.zeros(int(3.4*SR),np.float32)])
wavfile.write("v2raw.wav",SR,y);json.dump(M,open("marks.json","w"));print(len(y)/SR,t);print(M)
