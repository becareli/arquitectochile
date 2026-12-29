import wave,numpy as np,json,re,difflib,unicodedata
from guion import T
from faster_whisper import WhisperModel
m=WhisperModel("medium",device="cpu",compute_type="int8")
w=wave.open("v2_16.wav");a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
def nz(s):
    s=unicodedata.normalize("NFD",s.lower());return re.sub(r"[^a-z0-9]","",s)
R=[]
for n,s,e in json.load(open("marks.json")):
    lo=max(0,s-.15);x=a[int(lo*16000):int((e+.15)*16000)]
    sg,_=m.transcribe(np.pad(x,(0,4800)),language="es",beam_size=5,word_timestamps=True,condition_on_previous_text=False)
    H=[(lo+q.start,lo+q.end,q.word.strip()) for g in sg for q in g.words]
    W=T[n].split();A=[nz(z) for z in W];B=[nz(h[2]) for h in H]
    st=[None]*len(W);en=[None]*len(W)
    for i,j,k in difflib.SequenceMatcher(None,A,B,False).get_matching_blocks():
        for d in range(k):st[i+d],en[i+d]=H[j+d][0],H[j+d][1]
    miss=[W[i] for i in range(len(W)) if st[i] is None]
    st0=[s]+[None]*0
    i=0
    while i<len(W):
        if st[i] is None:
            j=i
            while j<len(W) and st[j] is None:j+=1
            l=en[i-1] if i else s;r=st[j] if j<len(W) else e
            tot=sum(len(W[k])+1 for k in range(i,j));c=l
            for k in range(i,j):
                d=(r-l)*(len(W[k])+1)/tot;st[k]=c;en[k]=c+d;c+=d
            i=j
        else:i+=1
    print(n,"| falta:",miss,"| oido:"," ".join(h[2] for h in H),flush=True)
    R+=[(n,round(st[i],3),round(en[i],3),W[i]) for i in range(len(W))]
json.dump(R,open("words.json","w"),ensure_ascii=False)
