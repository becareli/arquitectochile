import sys,os,subprocess,numpy as np
from multiprocessing import Pool
from eng import *
import esc
from esc import SC,WR
DUR=348.2
def bgs(kind):
    import cv2
    y,x=np.mgrid[0:270,0:480].astype(np.float32);d=np.sqrt(((x-240)/300)**2+((y-125)/190)**2);d=np.clip(d,0,1)[...,None]
    a,b={"az":((44,102,168),(24,66,120)),"pap":((250,252,255),(230,239,250)),"no":((24,44,82),(11,19,38))}[kind]
    im=np.array(a,np.float32)*(1-d**1.5)+np.array(b,np.float32)*d**1.5
    im=cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC)+np.random.RandomState(1).uniform(-1.2,1.2,(H,W,1))
    g=(np.array([255,255,255]) if kind!="pap" else np.array([30,78,134]))
    for k in range(0,W,40):al=.085 if k%200==0 else .04;im[:,k]=im[:,k]*(1-al)+g*al
    for k in range(20,H,40):al=.085 if k%200==20 else .04;im[k]=im[k]*(1-al)+g*al
    o=np.zeros((H,W,4),np.uint8);o[...,:3]=np.clip(im,0,255)[...,::-1];o[...,3]=255
    s=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H);s.get_data()[:]=o.tobytes();s.mark_dirty();return s
def caps():
    C=[];cur=[]
    for i,w in enumerate(WR):
        cur.append(w);tx=" ".join(q[3] for q in cur);nx=WR[i+1] if i+1<len(WR) else None
        if nx is None or nx[0]!=w[0] or w[3][-1] in ".?!:" or(w[3][-1]=="," and len(tx)>12) or len(tx)+len(nx[3])>29:C.append(cur);cur=[]
    # une palabras huérfanas
    o=[]
    for c in C:
        if o and len(c)==1 and o[-1][0][0]==c[0][0] and o[-1][-1][3][-1] not in ".?!:" and len(" ".join(q[3] for q in o[-1]+c))<=36:o[-1]=o[-1]+c
        else:o.append(c)
    return o
def setup():
    global B,LOGO,CP
    B={k:bgs(k) for k in("az","pap","no")};esc.PORT[0]=cairo.ImageSurface.create_from_png("foto.png");LOGO=esc.PORT[1]=cairo.ImageSurface.create_from_png("logo_c.png");CP=caps()
def one(ctx,i,T):
    s,f,pap,tr,no=SC[i];e=SC[i+1][0]+.45 if i+1<len(SC) else DUR
    g=G(ctx,T,pap,T);ctx.save();f(g,s,e);ctx.restore()
def frame(ctx,T):
    i=max(k for k in range(len(SC)) if SC[k][0]<=T);s,f,pap,tr,no=SC[i];d=.42
    bg=lambda k:B["pap"] if SC[k][2] else B["no"] if SC[k][4] else B["az"]
    q=eio((T-s)/d) if tr!="cut" else 1
    if q<1 and i>0:
        ctx.save()
        if tr=="up":a,b=(0,-H*q),(0,H*(1-q))
        else:a,b=(-W*q,0),(W*(1-q),0)
        for (dx,dy),k in((a,i-1),(b,i)):
            ctx.save();ctx.translate(dx,dy);ctx.rectangle(0,0,W,H);ctx.clip();ctx.set_source_surface(bg(k),0,0);ctx.paint();one(ctx,k,T);ctx.restore()
        ctx.restore()
    else:
        ctx.set_source_surface(bg(i),0,0);ctx.paint();one(ctx,i,T)
    def over(dark):
        g=G(ctx,T,not dark,T)
        # logo
        g.rr(1716,34,164,116,22,WH,1,None if dark else hx("#C9D8EA"),3);ctx.save();z=132/LOGO.get_width();ctx.translate(1732,92-LOGO.get_height()*z/2);ctx.scale(z,z);ctx.set_source_surface(LOGO,0,0);ctx.paint();ctx.restore()
        # subtítulos
        for n,c in enumerate(CP):
            a=c[0][1]-.06;b=min(c[-1][2]+.5,CP[n+1][0][1]-.06 if n+1<len(CP) else 1e9)
            if a<=T<b:
                z=66;ws=[g.wd(w[3],z) for w in c];sp=18;tot=sum(ws)+sp*(len(ws)-1)
                if tot>1700:z*=1700/tot;ws=[g.wd(w[3],z) for w in c];tot=sum(ws)+sp*(len(ws)-1)
                x=960-tot/2;p=eo((T-a)/.14)
                for w,wd,sg in zip(c,ws,c[1:]+[None]):
                    on=w[1]-.04<=T<(max(w[2],w[1]+.12) if sg is None else min(max(w[2],w[1]+.12),sg[1]-.04));g.tx(w[3],x,985+(1-p)*12,z,(hx("#FF9A4D") if dark else hx("#E85D04")) if on else (WH if dark else NAVY),"l",a=.25+.75*p);x+=wd+sp
                break
    dk=lambda k:not SC[k][2]
    if q<1 and i>0 and dk(i)!=dk(i-1):
        for k,rc in((i-1,(0,0,W*(1-q),H) if tr!="up" else (0,0,W,H*(1-q))),(i,(W*(1-q),0,W*q,H) if tr!="up" else (0,H*(1-q),W,H*q))):
            ctx.save();ctx.rectangle(*rc);ctx.clip();over(dk(k));ctx.restore()
    else:over(dk(i))
    if T<.0:pass
    o=max(1-(DUR-T)/.7,0)
    if o>0:ctx.set_source_rgba(*NAVY,min(1,o));ctx.paint()
def surf():
    s=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H);return s,cairo.Context(s)
def run(a):
    lo,hi,out=a;setup();s,c=surf();tmp=out.replace(".mp4",".t.mp4")
    ff=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","bgr0","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-c:v","libx264","-crf","19","-preset","veryfast","-pix_fmt","yuv420p","-threads","1","-color_primaries","bt709","-color_trc","bt709","-colorspace","bt709","-vf","scale=out_color_matrix=bt709",tmp],stdin=subprocess.PIPE)
    for k in range(lo,hi):frame(c,k/FPS);s.flush();ff.stdin.write(s.get_data())
    ff.stdin.close()
    if ff.wait()==0:os.rename(tmp,out)
def sheet(ts,out,cols=3,w=640):
    from PIL import Image
    setup();s,c=surf();h=w*9//16;m=Image.new("RGB",(w*cols,h*((len(ts)+cols-1)//cols)))
    for n,t in enumerate(ts):
        try:frame(c,t)
        except Exception as x:
            import traceback;traceback.print_exc();print("ERR",t);s,c=surf();continue
        s.flush();im=Image.frombuffer("RGB",(W,H),bytes(s.get_data()),"raw","BGRX",0,1).resize((w,h),Image.LANCZOS);m.paste(im,((n%cols)*w,n//cols*h))
    m.save(out)
if __name__=="__main__":
    if sys.argv[1]=="s":sheet([float(x) for x in sys.argv[3:]],sys.argv[2])
    elif sys.argv[1]=="all":
        os.makedirs("sv",exist_ok=True);N=int(DUR*FPS);n=15*FPS;J=[(a,min(N,a+n),f"sv/{a//n:02d}.mp4") for a in range(0,N,n)]
        J=[j for j in J if not os.path.exists(j[2])]
        with Pool(os.cpu_count()) as p:p.map(run,J,chunksize=1)
        open("sv/l.txt","w").writelines(f"file '{a//n:02d}.mp4'\n" for a in range(0,N,n))
