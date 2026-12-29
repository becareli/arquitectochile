import numpy as np,json
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
SR=48000
V=wavfile.read("voz48.wav")[1].astype(np.float32);A=wavfile.read("add48.wav")[1].astype(np.float32)
P=[("1",V,14.80,29.70,.39),("1b",V,31.71,37.35,.55),("2",V,43.74,63.41,.55),("3",V,69.55,117.99,.28),
("4a",V,125.50,140.26,.34),("4b",V,176.82,180.95,.7),("5a",V,187.58,192.55,.38),("5b",V,200.02,222.26,.7),
("6A",V,232.34,258.95,.55),("6Ba",A,9.05,15.40,.30),("6Bb",A,28.63,54.0,.30),("6Bc",A,57.92,70.45,.6),
("6C",V,343.93,380.92,.55),("6D",V,386.29,417.75,.7),("7",V,423.42,441.3,.35),("8",V,446.88,452.62,.6),
("9a",V,458.22,473.25,.30),("9b",V,476.40,478.15,.6),("10",A,88.37,104.55,.5),("11a",V,504.92,508.66,.16),
("11b",V,515.93,519.95,.6),("12",V,523.82,535.0,0)]
def rmsdb(x):
    n=480;k=len(x)//n;return 20*np.log10(np.sqrt((x[:k*n].reshape(k,n)**2).mean(1))+1e-7)
def lvl(x):
    d=rmsdb(x);d=d[d>-42];return 10*np.log10((10**(d/10)).mean())
def tidy(x,mx=.46,to=.32):
    d=rmsdb(x)<-44;out=[];i=0;n=480;pos=0
    while i<len(d):
        if d[i]:
            j=i
            while j<len(d) and d[j]:j+=1
            L=(j-i)*.01
            if i>0 and j<len(d) and L>mx:
                a=(i*n)+int(to*.55*SR);b=(j*n)-int(to*.45*SR);out.append((pos,a));pos=b
            i=j
        else:i+=1
    out.append((pos,len(x)));y=[]
    f=int(.008*SR);w=np.linspace(0,1,f,dtype=np.float32)
    for a,b in out:
        c=x[a:b].copy();c[:f]*=w;c[-f:]*=w[::-1];y.append(c)
    return np.concatenate(y)
out=[];marks=[];t=0
hp=butter(2,75,"hp",fs=SR,output="sos")
for n,S,a,b,g in P:
    x=sosfilt(hp,S[int(a*SR):int(b*SR)]).astype(np.float32)
    f=int(.02*SR);w=np.linspace(0,1,f,dtype=np.float32);x[:f]*=w;x[-f:]*=w[::-1]
    x=tidy(x);x*=10**((-20-lvl(x))/20)
    marks.append((n,round(t,3),round(t+len(x)/SR,3)));out+=[x,np.zeros(int(g*SR),np.float32)];t+=len(x)/SR+g
y=np.concatenate([np.zeros(int(.35*SR),np.float32)]+out+[np.zeros(int(3.6*SR),np.float32)])
marks=[(n,a+.35,b+.35) for n,a,b in marks]
wavfile.write("v2raw.wav",SR,y);json.dump(marks,open("marks.json","w"));print(marks,len(y)/SR)
