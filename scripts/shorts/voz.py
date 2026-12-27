# Prepara la voz de Patricio para un Short: recorta silencios largos, normaliza y reubica las palabras (words.json de faster-whisper) en timing.json.
# Ajustar R (regiones de voz de ffmpeg silencedetect) y SCENE_END para cada grabación.
import json,subprocess
w=json.load(open('words.json'))
R=[(15.86,21.11),(23.30,28.92),(31.59,34.26),(35.11,37.42),(39.42,48.65),(50.41,56.55),(57.65,69.93),(71.30,78.85)]
SCENE_END={1,4,6}
pre,post=0.10,0.22
cur=0.6;segs=[]
for i,(s,e) in enumerate(R):
    a,b=s-pre,e+post
    segs.append((a,b,cur));cur+=b-a
    cur+= (1.2 if i==6 else 0.55) if i in SCENE_END else 0.32
cur+=2.9
def remap(t):
    for a,b,c in segs:
        if a-0.6<=t<=b+0.6: return c+min(max(t,a),b)-a
    raise Exception(t)
ws=w[2:];out=[];prev=None
for i,x in enumerate(ws):
    t=x['w']
    if t=='Elise': prev=x; continue
    if t=='Garay,': t='Elissegaray,'; x=dict(x,s=prev['s'])
    if t=='edificación': t='Edificación'
    if t=='permiso' and i+2<len(ws) and ws[i+2]['w']=='edificación': t='Permiso'
    s,e=x['s'],x['e']
    reg=min(R,key=lambda r:0 if r[0]<=e<=r[1] else min(abs(e-r[0]),abs(e-r[1]))); e=min(e,reg[1]+0.1)
    s=max(s,reg[0]-0.02); s=max(s,e-1.0)
    out.append(dict(w=t,s=round(remap(s),2),e=round(remap(e),2)));prev=x
json.dump(dict(words=out,dur=round(cur,2)),open('timing.json','w'),ensure_ascii=False)
print(round(cur,2),len(out),[(o['w'],o['s']) for o in out if o['w'] in ('Con','Una','Antes','Y','En','Soy')])
parts=''
for k,(a,b,c) in enumerate(segs):
    d=int(c*1000);parts+=f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st={b-a-0.06:.3f}:d=0.06,adelay={d}|{d}[s{k}];"
mix=''.join(f'[s{k}]' for k in range(len(segs)))
fc=parts+f"{mix}amix=inputs={len(segs)}:normalize=0,apad=whole_dur={cur},highpass=f=80,loudnorm=I=-15:TP=-1.5:LRA=9[v]"
subprocess.run(['ffmpeg','-v','error','-y','-i','voz.m4a','-filter_complex',fc,'-map','[v]','-ac','1','-ar','48000','-t',str(cur),'vozlimpia.wav'],check=True)
