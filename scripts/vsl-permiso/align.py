import json,re,difflib,unicodedata
from guion import T
def nz(s):
    s=unicodedata.normalize("NFD",s.lower());return re.sub(r"[^a-z0-9]","",s)
H0=json.load(open("heard.json"));M=json.load(open("marks.json"));R=[]
for n in T:
    H=[h[1:] for h in H0 if h[0]==n];s=min(m[1] for m in M if m[0]==n);e=max(m[2] for m in M if m[0]==n)
    W=T[n].split();A=[nz(z) for z in W];B=[nz(h[2]) for h in H];st=[None]*len(W);en=[None]*len(W)
    for i,j,k in difflib.SequenceMatcher(None,A,B,False).get_matching_blocks():
        for d in range(k):st[i+d],en[i+d]=H[j+d][0],H[j+d][1]
    miss=[W[i] for i in range(len(W)) if st[i] is None];i=0
    while i<len(W):
        if st[i] is None:
            j=i
            while j<len(W) and st[j] is None:j+=1
            l=en[i-1] if i else s;r=st[j] if j<len(W) else e;tot=sum(len(W[k])+1 for k in range(i,j));c=l
            for k in range(i,j):d=(r-l)*(len(W[k])+1)/tot;st[k]=c;en[k]=c+d;c+=d
            i=j
        else:i+=1
    print(n,"sin calce:",miss);R+=[(n,round(st[i],3),round(en[i],3),W[i]) for i in range(len(W))]
json.dump(R,open("words.json","w"),ensure_ascii=False);print(len(R),"palabras",all(a[1]<=b[1]+.01 for a,b in zip(R,R[1:])))
