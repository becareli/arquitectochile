// Mano alzada: trazos de pluma con ancho variable, rellenos planos tipo acuarela
let seed=7; const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}; const rr=(a,b)=>a+(b-a)*R();
const setSeed=s=>{seed=s};
const W='#fff',OR='#FF8A2B',NV='#14305f',WALL='#2F5FA3',WALL2='#28518E',ROOF='#3B6DB3',LIT='#F0C66B',TEAL='#3F7A82',DTEAL='#326A74',CREAM='#FBF0DE';
const n1=x=>x.toFixed(1);
function cat(p,closed,k=8){const o=[],n=p.length,g=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];
 for(let i=0;i<(closed?n:n-1);i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);for(let j=0;j<k;j++){const t=j/k,t2=t*t,t3=t2*t;o.push([0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3)))}}
 o.push(closed?o[0].slice():p[n-1]);return o}
function pen(pts,{c=W,w=3,o=1}={}){ // polígono de ancho variable
 const L=[],Rr=[],ph=rr(0,9),f=rr(.02,.05);let d=0;const N=pts.length;
 for(let i=0;i<N;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(N-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;if(i)d+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
  const e=Math.min(1,.55+.45*Math.min(i,N-1-i)/3);const ww=w/2*e*(1+.22*Math.sin(d*f+ph)+.1*Math.sin(d*f*3.1+ph*2));
  L.push([pts[i][0]-dy*ww,pts[i][1]+dx*ww]);Rr.unshift([pts[i][0]+dy*ww,pts[i][1]-dx*ww])}
 return `<path d="M${L.concat(Rr).map(p=>n1(p[0])+' '+n1(p[1])).join('L')}Z" fill="${c}" opacity="${o}" stroke="${c}" stroke-width=".5" stroke-linejoin="round"/>`}
function ln(x1,y1,x2,y2,s={}){const l=Math.hypot(x2-x1,y2-y1)||1,ov=s.ov??Math.min(5,l*.02),ux=(x2-x1)/l,uy=(y2-y1)/l,n=Math.max(3,Math.round(l/45)),a=s.j??Math.min(1.7,l*.012);
 const p=[];for(let i=0;i<=n;i++){const t=i/n;const X=x1-ux*ov*rr(.3,1)*(i==0)+(x2-x1)*t+ux*ov*rr(.3,1)*(i==n),Y=y1-uy*ov*(i==0)+(y2-y1)*t+uy*ov*(i==n);const q=rr(-a,a);p.push([X-uy*q,Y+ux*q])}return pen(cat(p,false,6),s)}
const cv=(p,s={},closed=false)=>pen(cat(p,closed),s);
const P=(p,fill,o=1)=>`<path d="M${p.map(q=>n1(q[0])+' '+n1(q[1])).join('L')}Z" fill="${fill}" opacity="${o}"/>`;
function poly(p,fill,s={},o=1){let r=fill?P(p,fill,o):'';if(s)for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];r+=ln(a[0],a[1],b[0],b[1],s)}return r}
const blob=(p,fill,s,o=1)=>{const q=cat(p,true);return P(q,fill,o)+(s?pen(q,s):'')};
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const quad=(q,u,v)=>lerp(lerp(q[0],q[1],u),lerp(q[3],q[2],u),v); // q: supIzq,supDer,infDer,infIzq
function win(q,u0,v0,u1,v1,{fill=LIT,mu=[.5],mv=[],w=2.8,c=W}={}){const g=(u,v)=>quad(q,u0+(u1-u0)*u,v0+(v1-v0)*v);let r=poly([g(0,0),g(1,0),g(1,1),g(0,1)],fill,{w,c});
 mu.forEach(m=>{r+=ln(...g(m,0),...g(m,1),{w:w*.7,c,ov:0})});mv.forEach(m=>{r+=ln(...g(0,m),...g(1,m),{w:w*.7,c,ov:0})});return r}
function scr(x,y,w,s={}){const p=[],n=Math.round(w/5);for(let i=0;i<=n;i++)p.push([x+i*w/n,y+(i%2?-1:1)*rr(1.5,4.5)]);return cv(p,{w:1.3,o:.75,...s})}
function bush(x,y,rx,ry,{fill=TEAL,c=W,w=2.4}={}){const n=Math.max(9,Math.round((rx+ry)/6)),p=[];for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+.5)/n*6.283,k=rr(.93,1.06);p.push([x+Math.cos(a)*rx*.86*k,y+Math.sin(a)*ry*.84*k]);p.push([x+Math.cos(b)*rx*1.03*k,y+Math.sin(b)*ry*1.04*k])}
 return blob(p,fill,{w,c})+scr(x-rx*.5,y+ry*.1,rx*.75,{c})+scr(x-rx*.15,y+ry*.38,rx*.7,{c})}
function cyp(x,y,w,h){const p=[[x,y-h],[x+w*.33,y-h*.72],[x+w*.5,y-h*.36],[x+w*.36,y-h*.12],[x,y],[x-w*.36,y-h*.12],[x-w*.5,y-h*.36],[x-w*.33,y-h*.72]];let r=blob(p,TEAL,{w:2.6});for(let i=0;i<9;i++){const yy=y-h*rr(.12,.8),k=rr(-.24,.24)*w;r+=ln(x+k,yy,x+k+5,yy-rr(14,26),{w:1.3,o:.55})}return r}
function tree(x,y,h,s=1){let r=P([[x-9*s,y],[x-6*s,y-h],[x+7*s,y-h],[x+10*s,y]],'#6E6C86')+ln(x-9*s,y,x-6*s,y-h,{w:2.5})+ln(x+10*s,y,x+7*s,y-h,{w:2.5})+ln(x,y-8,x+1,y-h+5,{w:1.2,o:.6});
 return r+bush(x-34*s,y-h-14*s,48*s,36*s)+bush(x+36*s,y-h-10*s,46*s,34*s,{fill:DTEAL})+bush(x+2*s,y-h-50*s,56*s,42*s)}
function mount(p,base,fill='#2B5C9C',o=.9){let r=P([...p,[p[p.length-1][0],base],[p[0][0],base]],fill,o);for(let i=0;i<p.length-1;i++)r+=ln(...p[i],...p[i+1],{w:2.2,o:.8});
 for(let i=1;i<p.length-1;i++)if(p[i][1]<p[i-1][1]&&p[i][1]<p[i+1][1]){const [x,y]=p[i];r+=cv([[x-1,y+4],[x-9,y+26],[x-3,y+36],[x-17,y+58]],{w:1.5,o:.55})+ln(x+4,y+6,x+32,y+50,{w:1.4,o:.5})}return r}
// Persona de espaldas (o de frente, sin rostro). x,y = pies
function person(x,y,h,{hair='#4A2A20',skin='#F3C6A5',top='#BFD9FF',leg='#1B2F63',dress=null,longHair=false,aL=.35,aR=.35,upL=false,upR=false,o=1}={}){
 const k=h/200,T=(a,b)=>[x+a*k,y+b*k],s={w:2.1*Math.max(.7,Math.sqrt(k))};let r='';
 const arm=(sg,a,up)=>{const pts=up?[T(sg*24,-140),T(sg*44,-150),T(sg*50,-182)]:[T(sg*24,-140),T(sg*(30+16*a),-112),T(sg*(26+38*a),-84)];
  return pen(cat(pts,false),{c:W,w:15*k+4})+pen(cat(pts,false),{c:dress||top,w:15*k})+`<circle cx="${n1(pts[2][0])}" cy="${n1(pts[2][1])}" r="${n1(6*k)}" fill="${skin}"/>`};
 r+=arm(-1,aL,upL)+arm(1,aR,upR);
 if(dress){[-9,9].forEach(q=>{r+=P([T(q-5,-52),T(q+5,-52),T(q+4,-5),T(q-4,-5)],skin);r+=blob([T(q-7,-6),T(q+7,-6),T(q+8,2),T(q-8,2)],W)});
  r+=blob([T(-18,-152),T(18,-152),T(23,-138),T(17,-108),T(33,-52),T(0,-47),T(-33,-52),T(-17,-108),T(-23,-138)],dress,s);r+=ln(...T(-6,-95),...T(-11,-58),{w:1.1,o:.6})+ln(...T(8,-95),...T(12,-60),{w:1.1,o:.6})}
 else{r+=poly([T(-21,-92),T(21,-92),T(19,-4),T(4,-4),T(0,-74),T(-4,-4),T(-19,-4)],leg,{w:1.5,o:.55});[-12,12].forEach(q=>{r+=blob([T(q-9,-5),T(q+9,-5),T(q+10,3),T(q-10,3)],W)});
  r+=blob([T(-20,-154),T(20,-154),T(28,-140),T(25,-88),T(0,-85),T(-25,-88),T(-28,-140)],top,s)}
 r+=P([T(-6,-164),T(6,-164),T(6,-150),T(-6,-150)],skin);
 r+=`<ellipse cx="${n1(x)}" cy="${n1(y-179*k)}" rx="${n1(17*k)}" ry="${n1(19*k)}" fill="${hair}"/>`;
 if(longHair)r+=blob([T(-17,-184),T(0,-197),T(17,-184),T(19,-140),T(0,-134),T(-19,-140)],hair);
 r+=pen(cat([T(-18,-172),T(-15,-192),T(0,-200),T(15,-192),T(18,-172)],false),{w:1.8,o:.85});
 return `<g opacity="${o}">${r}</g>`}
function dog(x,y,k=1,f=1){const T=(a,b)=>[x+a*k*f,y+b*k];const s={w:1.6,c:'#dfe7f5'};let r='';[-26,-16,16,25].forEach(q=>{r+=P([T(q-3.5,-22),T(q+3.5,-22),T(q+3,0),T(q-3,0)],W)});
 r+=cv([T(28,-38),T(38,-46),T(40,-62)],{w:5*k});r+=blob([T(-32,-44),T(0,-46),T(29,-42),T(31,-24),T(0,-20),T(-30,-22)],W,s);r+=blob([T(2,-45),T(20,-44),T(19,-33),T(5,-34)],'#C8794A');
 r+=blob([T(-52,-50),T(-42,-64),T(-28,-60),T(-25,-44),T(-36,-38),T(-50,-41)],W,s);r+=blob([T(-34,-63),T(-25,-60),T(-23,-44),T(-30,-45)],'#D9853B');r+=`<circle cx="${T(-42,0)[0]}" cy="${T(0,-53)[1]}" r="${2*k}" fill="#1b2440"/><circle cx="${T(-52,0)[0]}" cy="${T(0,-46)[1]}" r="${3*k}" fill="#1b2440"/>`;return r}
const tx=(x,y,s,t,{c='#FFB067',r=0,a='start',w=700}={})=>`<text x="${x}" y="${y}" font-family="Caveat" font-weight="${w}" font-size="${s}" fill="${c}" text-anchor="${a}" transform="rotate(${r} ${x} ${y})">${t}</text>`;
function arrow(p,{c='#FFB067',w=3,h=17}={}){const q=cat(p,false),e=q[q.length-1],b=q[q.length-5],a=Math.atan2(e[1]-b[1],e[0]-b[0]);return pen(q,{c,w})+[-.5,.5].map(d=>ln(e[0],e[1],e[0]-Math.cos(a+d)*h,e[1]-Math.sin(a+d)*h,{c,w,ov:0})).join('')}
function num(x,y,n){return `<circle cx="${x}" cy="${y}" r="25" fill="#F97316"/>`+pen(cat(Array.from({length:12},(_,i)=>[x+Math.cos(i/12*6.283)*26,y+Math.sin(i/12*6.283)*25.5]),true),{w:3})+`<text x="${x}" y="${y+11}" font-family="Inter" font-weight="800" font-size="30" fill="#fff" text-anchor="middle">${n}</text>`}
function grass(x0,x1,y0,y1,n){let r='';for(let i=0;i<n;i++){const x=rr(x0,x1),y=rr(y0,y1);r+=ln(x,y,x-2,y-9,{w:1.2,o:.45})+ln(x+5,y,x+6,y-11,{w:1.2,o:.45})}return r}
function stars(l){return l.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/>`).join('')}
const wrap=(w,h,body,defs='',tex=.5)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}
<filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="26"/></filter><filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="tx" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .016" numOctaves="4" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  1.6 0 0 0 -.55"/></filter>
<filter id="gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .9 0 0 0 -.42"/></filter></defs>${body}
<rect width="${w}" height="${h}" filter="url(#tx)" opacity="${tex*.35}" style="mix-blend-mode:multiply"/><rect width="${w}" height="${h}" filter="url(#gr)" opacity="${tex*.18}" style="mix-blend-mode:soft-light"/></svg>`;
const sky=`<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1C4A86"/><stop offset=".45" stop-color="#3A5584"/><stop offset=".66" stop-color="#6E6272"/><stop offset="1" stop-color="#6E6272"/></linearGradient><linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3F6577"/><stop offset="1" stop-color="#25577F"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#FFE3A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE3A0" stop-opacity="0"/></radialGradient>`;
const moon=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r*3.4}" fill="url(#glow)" opacity=".5"/><circle cx="${x}" cy="${y}" r="${r}" fill="#FFF3DA"/>`+pen(cat(Array.from({length:12},(_,i)=>[x+Math.cos(i/12*6.283)*(r+2.5),y+Math.sin(i/12*6.283)*(r+2)]),true),{w:1.8});
module.exports={...{setSeed,rr,pen,ln,cv,P,poly,blob,lerp,quad,win,scr,bush,cyp,tree,mount,person,dog,tx,arrow,num,grass,stars,wrap,sky,moon,cat},C:{W,OR,NV,WALL,WALL2,ROOF,LIT,TEAL,DTEAL,CREAM}};
