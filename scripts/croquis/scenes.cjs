const L=require('./lib.cjs');const {setSeed,rr,pen,ln,cv,P,poly,blob,lerp,quad,win,scr,bush,cyp,tree,mount,person,dog,tx,arrow,num,grass,stars,wrap,sky,moon,cat,C}=L;const {W,OR,NV,WALL,WALL2,ROOF,LIT,TEAL,DTEAL,CREAM}=C;
function house(lit){const F=lit?LIT:'#234B85';let r='';
 const f=[[352,330],[585,318],[585,592],[352,574]],s=[[585,318],[812,334],[812,548],[585,592]],pk=[466,186],rb=[700,214];
 r+=P([f[0],pk,f[1],f[2],f[3]],WALL)+P(s,WALL2);
 // tinglado lateral
 for(let i=1;i<9;i++){const a=quad(s,0,i/9),b=quad(s,1,i/9);r+=ln(...a,...b,{w:1,o:.28,ov:0})}
 for(let i=0;i<6;i++)r+=ln(420+i*9,268-i*9,428+i*9,284-i*5,{w:1.1,o:.4});
 r+=ln(...f[0],...f[3],{w:3})+ln(...f[3],...f[2],{w:3.2})+ln(...f[2],...f[1],{w:3.4})+ln(...s[2],...s[1],{w:3})+ln(...f[2],...s[2],{w:3});
 // techo
 const e1=[608,338],e2=[838,352];r+=P([pk,rb,e2,e1],ROOF);for(let i=1;i<13;i++)r+=ln(...lerp(pk,rb,i/13),...lerp(e1,e2,i/13),{w:1.5,o:.65,ov:0});
 r+=ln(...pk,...rb,{w:4})+ln(...rb,...e2,{w:3.4})+ln(...e1,...e2,{w:3.6})+ln(466,184,612,341,{w:5})+ln(466,184,326,352,{w:5})+ln(466,202,592,336,{w:2.4})+ln(466,202,346,346,{w:2.4});
 // chimenea
 r+=poly([[640,178],[668,181],[668,226],[640,222]],WALL,{w:2.6})+ln(642,192,667,194,{w:1.3})+ln(642,205,667,208,{w:1.3});
 r+=cv([[654,170],[646,148],[660,130],[650,104],[662,84]],{w:1.8,o:.55})+cv([[660,172],[668,150],[660,136],[674,112]],{w:1.5,o:.45});
 // ventanas
 r+=win(f,.32,.03,.68,.26,{fill:F,mu:[.5],mv:[.5]});
 r+=win(f,.08,.52,.5,.86,{fill:F,mu:[.33,.66]});
 r+=win(f,.64,.5,.88,.985,{fill:lit?'#C9763A':'#2B5490',mu:[]});r+=`<circle cx="${quad(f,.84,.76)[0]}" cy="${quad(f,.84,.76)[1]}" r="3" fill="#fff"/>`;
 r+=win(s,.12,.13,.38,.36,{fill:F})+win(s,.6,.12,.85,.36,{fill:F})+win(s,.12,.55,.42,.82,{fill:F,mu:[.33,.66]})+win(s,.6,.55,.86,.82,{fill:F});
 if(lit){ // lámpara y mesa tras el ventanal
  const g=(u,v)=>quad(f,.08+.42*u,.52+.34*v);r+=ln(...g(.52,0),...g(.52,.28),{c:'#8A4B22',w:2,ov:0})+P([g(.44,.42),g(.6,.42),g(.55,.26),g(.49,.26)],OR)+P([g(.12,.78),g(.9,.78),g(.9,.84),g(.12,.84)],'#8A4B22')}
 return r}
function hero(lit){setSeed(41);let b=`<rect width="930" height="690" fill="url(#sky)"/>`+stars([[70,60,2.4],[300,42,3],[560,58,2.6],[410,96,2],[690,40,2.2],[905,170,2.4]]);
 b+=moon(806,86,32);
 b+=mount([[-10,300],[60,214],[128,282],[214,176],[300,262],[392,206],[470,280],[560,220],[668,286],[770,196],[850,268],[940,218]],470);
 b+=`<rect y="458" width="930" height="232" fill="url(#gd)"/>`+ln(-5,459,935,456,{w:1.6,o:.45});
 b+=cyp(884,520,58,250)+cyp(842,512,46,180)+bush(300,520,54,42)+bush(28,492,58,48,{fill:DTEAL});
 if(lit)b+=`<ellipse cx="560" cy="470" rx="330" ry="200" fill="url(#glow)" opacity=".45"/>`;
 b+=house(lit);
 if(lit)b+=`<path d="M392 578L500 588L470 690L250 690Z" fill="#FFE3A0" opacity=".16"/><ellipse cx="450" cy="510" rx="120" ry="70" fill="url(#glow)" opacity=".55"/>`;
 // sendero y arbustos
 b+=cv([[505,588],[486,622],[520,652],[500,692]],{w:2,o:.7})+cv([[562,594],[560,624],[602,652],[590,692]],{w:2,o:.7});
 b+=bush(660,590,46,28)+bush(778,566,50,32,{fill:DTEAL})+bush(376,596,34,22)+grass(20,920,600,680,26);
 [[610,612],[700,628],[330,640],[735,612]].forEach(([x,y],i)=>{b+=`<circle cx="${x}" cy="${y}" r="5" fill="${i%2?'#FFC15A':OR}"/>`});
 // letrero
 b+=ln(92,430,90,628,{w:7})+ln(222,424,224,624,{w:7});
 b+=poly([[62,410],[252,400],[254,506],[64,514]],'#F97316',{w:4})+tx(159,452,43,'SE VENDE',{c:'#fff',a:'middle',r:-3})+tx(160,493,34,'precio: $ ?',{c:'#FFF1DC',a:'middle',r:-3});
 b+=tx(40,132,57,'¿vale lo que',{r:-6})+tx(92,186,57,'piden?',{r:-6});
 b+=arrow([[182,210],[212,262],[196,322],[172,386]],{w:3.6,h:20});
 // familia
 b+=`<ellipse cx="410" cy="672" rx="130" ry="9" fill="#0d2a4e" opacity=".35"/>`;
 b+=person(356,672,192,{top:'#C9E0FF',aL:.1,aR:.35})+person(470,670,180,{dress:'#FBE3BE',hair:'#6A3A22',longHair:true,aL:.4,aR:.15})+person(413,672,112,{top:'#FF9A3D',aL:.45,aR:.45});
 // hoja con el aviso
 b+=poly([[318,560],[346,556],[350,592],[322,596]],'#fff',{w:1.4,c:'#cfdcf0'})+ln(325,569,342,567,{c:NV,w:1.4})+ln(326,577,343,575,{c:NV,w:1.4});
 b+=dog(585,668,1);
 return wrap(930,690,b,sky,.8)}

function radiografia(){setSeed(77);let b=`<rect width="1000" height="733" fill="url(#sky)"/><rect width="1000" height="733" fill="#1F528F" opacity=".35"/>`;
 b+=mount([[-10,340],[90,236],[170,318],[270,226],[380,330],[470,262],[560,340],[690,250],[800,330],[900,240],[1010,320]],592);
 // sol y recorrido
 b+=pen(cat([[60,330],[150,170],[330,92],[520,88]],false),{c:'#FFC15A',w:2.4,o:.8});
 b+=`<circle cx="170" cy="150" r="110" fill="url(#glow)" opacity=".8"/><circle cx="170" cy="150" r="38" fill="#FFC658"/>`+pen(cat(Array.from({length:12},(_,i)=>[170+Math.cos(i/12*6.283)*40,150+Math.sin(i/12*6.283)*39]),true),{w:2});
 for(let i=0;i<10;i++){const a=i/10*6.283;b+=ln(170+Math.cos(a)*52,150+Math.sin(a)*52,170+Math.cos(a)*70,150+Math.sin(a)*70,{c:'#FFC658',w:3,ov:0})}
 // edificio que podría levantarse al lado (trazo tenue)
 const ed=[[800,92],[972,92],[972,590],[800,590]];b+=P(ed,'#6F93C4',.22);
 const dash=(x1,y1,x2,y2,c,w)=>{let r='';const l=Math.hypot(x2-x1,y2-y1),n=Math.round(l/20);for(let i=0;i<n;i++){const a=lerp([x1,y1],[x2,y2],i/n),z=lerp([x1,y1],[x2,y2],(i+.62)/n);r+=ln(...a,...z,{c,w,ov:0})}return r};
 b+=dash(800,590,800,92,W,3)+dash(800,92,972,92,W,3)+dash(972,92,972,590,W,3);
 for(let y=0;y<7;y++)for(let x=0;x<3;x++)b+=poly([[822+x*50,120+y*62],[852+x*50,120+y*62],[852+x*50,152+y*62],[822+x*50,152+y*62]],'#8FB0DA',{w:1.3,o:.6},.25);
 // suelo
 b+=`<rect y="588" width="1000" height="145" fill="url(#gd)"/>`+ln(-5,589,1005,588,{w:3.4});
 b+=tree(92,590,150,.95);
 // casa principal, elevación
 b+=poly([[330,330],[640,330],[640,588],[330,588]],WALL,{w:3.4});
 b+=P([[300,344],[485,186],[670,344]],WALL)+ln(292,350,485,184,{w:5})+ln(485,184,678,350,{w:5})+ln(318,346,485,204,{w:2.4})+ln(485,204,652,346,{w:2.4});
 for(let i=0;i<9;i++)b+=ln(340+i*10,320-i*8.4,352+i*10,326-i*4,{w:1.1,o:.4});
 const Q=[[330,330],[640,330],[640,588],[330,588]];
 b+=win(Q,.37,-.22,.63,.08,{mv:[.5]});b+=win(Q,.1,.38,.42,.76,{mu:[.33,.66]})+win(Q,.5,.38,.64,.995,{fill:'#C9763A',mu:[]});b+=win(Q,.74,.38,.93,.7,{});
 b+=person(405,588,150,{dress:'#9ED5BF',hair:'#5A3322',longHair:true,aL:.2,aR:.2}).replace('<g','<g clip-path="url(#cw)"');
 // grieta y humedad
 b+=blob([[566,356],[600,346],[634,352],[636,390],[606,384],[574,392]],'#1B3F74',null,.55);
 b+=cv([[632,340],[618,358],[624,370],[606,388],[612,402],[598,420]],{w:2.6,c:'#FFC59A'});
 // ampliación sin permiso
 b+=P([[640,440],[782,462],[782,588],[640,588]],'#F97316',.3)+dash(640,430,790,456,OR,5)+dash(782,460,782,588,OR,5)+dash(640,448,782,470,OR,2.4);
 b+=win([[640,440],[782,462],[782,588],[640,588]],.3,.3,.74,.72,{c:'#FFB067'});
 // comprador con lupa
 b+=person(258,640,176,{top:'#C9E0FF',aL:.1,upR:true});b+=`<circle cx="322" cy="456" r="27" fill="#DCEBFF" opacity=".35"/>`+pen(cat(Array.from({length:12},(_,i)=>[322+Math.cos(i/12*6.283)*27,456+Math.sin(i/12*6.283)*27]),true),{c:OR,w:5})+ln(305,478,298,494,{c:OR,w:7});
 b+=bush(700,612,42,24)+bush(860,616,54,28,{fill:DTEAL})+dog(196,642,.95,-1)+grass(20,980,630,650,14);
 // cota del terreno
 b+=ln(40,676,960,676,{w:2.2})+[40,960].map(x=>ln(x-9,687,x+9,665,{c:OR,w:4})+ln(x,650,x,700,{w:1.4,o:.6})).join('')+`<rect x="395" y="655" width="0" height="0"/>`;
 b+=tx(500,714,36,'los metros que dicen los papeles',{c:'#fff',a:'middle'});
 b+=tx(566,62,37,'lo que podrían construir',{r:-3})+tx(700,92,37,'al lado',{r:-3});
 b+=tx(652,412,27,'¿tiene permiso?',{r:4});
 b+=num(712,522,1)+num(530,388,2)+num(884,300,3)+num(250,86,4)+num(812,676,5);
 return wrap(1000,733,b,sky+`<clipPath id="cw"><rect x="362" y="429" width="97" height="96"/></clipPath>`,.8)}

function barrio(){setSeed(19);let b=`<rect width="1000" height="733" fill="#23588F"/><radialGradient id="g2"><stop offset="0" stop-color="#4E86B8"/><stop offset="1" stop-color="#23588F" stop-opacity="0"/></radialGradient><ellipse cx="480" cy="360" rx="560" ry="420" fill="url(#g2)" opacity=".5"/>`;
 // manzanas (verde) y calles en curva
 const road=(p,w)=>`<path d="M${cat(p,false).map(q=>n(q)).join('L')}" fill="none" stroke="#fff" stroke-width="${w+7}" opacity=".85"/><path d="M${cat(p,false).map(q=>n(q)).join('L')}" fill="none" stroke="#5D7FA8" stroke-width="${w}"/>`;const n=q=>q[0].toFixed(1)+' '+q[1].toFixed(1);
 const A=[[-20,470],[200,440],[430,452],[680,420],[1020,350]],B=[[610,-20],[600,160],[560,300],[555,440],[520,600],[530,760]];
 b+=`<path d="M0 0H1000V733H0Z" fill="#3F7A82" opacity=".55"/>`+road(B,50)+road(A,56)+`<path d="M${cat(B,false).map(n).join('L')}" fill="none" stroke="#5D7FA8" stroke-width="50"/><path d="M${cat(A,false).map(n).join('L')}" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="20 16" opacity=".8"/>`;
 // casita isométrica
 const casa=(x,y,k,{hot=false,o=1}={})=>{const T=(a,c)=>[x+a*k,y+c*k],s={c:hot?OR:W,w:hot?4.6:2.8};const lit=LIT;let r='';
  r+=`<ellipse cx="${x+14*k}" cy="${y+8*k}" rx="${92*k}" ry="${18*k}" fill="#0f3157" opacity=".3"/>`;
  r+=P([T(-62,-52),T(-30,-96),T(2,-46),T(2,8),T(-62,-6)],WALL)+P([T(2,-46),T(76,-62),T(76,-12),T(2,8)],WALL2);
  r+=ln(...T(-62,-52),...T(-62,-6),s)+ln(...T(-62,-6),...T(2,8),s)+ln(...T(2,8),...T(2,-46),s)+ln(...T(2,8),...T(76,-12),s)+ln(...T(76,-12),...T(76,-62),s);
  r+=poly([T(-30,-100),T(46,-116),T(84,-62),T(9,-44)],hot?'#F97316':ROOF,s)+ln(...T(-30,-100),...T(-70,-46),s);for(let i=1;i<6;i++)r+=ln(...lerp(T(-30,-100),T(46,-116),i/6),...lerp(T(9,-44),T(84,-62),i/6),{w:1.2,o:.6,ov:0});
  r+=win([T(-62,-52),T(2,-46),T(2,8),T(-62,-6)],.16,.3,.5,.72,{fill:lit,w:2})+win([T(-62,-52),T(2,-46),T(2,8),T(-62,-6)],.64,.3,.9,.97,{fill:'#C9763A',mu:[],w:2})+win([T(2,-46),T(76,-62),T(76,-12),T(2,8)],.2,.25,.8,.68,{fill:lit,mu:[.33,.66],w:2});return r};
 const tag=(x,y,t,r)=>`<g transform="rotate(${r} ${x} ${y})">`+P([[x-70,y-23],[x+70,y-23],[x+70,y+21],[x-70,y+21]],CREAM)+poly([[x-70,y-23],[x+70,y-23],[x+70,y+21],[x-70,y+21]],null,{w:2,c:NV})+tx(x,y+10,33,t,{c:NV,a:'middle'})+`</g>`;
 b+=tree(64,250,44,.62)+tree(470,170,40,.55)+tree(930,640,44,.62)+tree(700,220,38,.5);
 b+=casa(190,220,1.02)+casa(385,330,1.02)+casa(800,190,1.08)+casa(180,620,1.1)+casa(880,500,.95);
 b+=`<ellipse cx="700" cy="580" rx="210" ry="130" fill="url(#glow)" opacity=".8"/>`+casa(690,640,1.5,{hot:true});
 b+=bush(560,676,30,20)+bush(828,660,34,22,{fill:DTEAL})+bush(60,410,36,24)+bush(300,560,30,20)+bush(930,280,36,24);
 // autito y peatones
 b+=blob([[250,452],[256,434],[276,430],[290,416],[322,415],[338,430],[356,435],[358,452]],'#C9E0FF',{w:2.2})+`<circle cx="276" cy="453" r="9" fill="${NV}" stroke="#fff" stroke-width="2.4"/><circle cx="334" cy="453" r="9" fill="${NV}" stroke="#fff" stroke-width="2.4"/>`+P([[294,419],[318,419],[326,430],[288,431]],'#2B5490');
 b+=person(460,436,74,{top:'#FF9A3D'})+person(494,434,68,{dress:'#FBE3BE',longHair:true,hair:'#6A3A22'});
 b+=tag(188,82,'parecida',-4)+tag(400,196,'más chica',3)+tag(806,48,'más nueva',-3)+tag(160,482,'más patio',-3)+tag(880,366,'otra calle',3);
 b+=tx(372,706,46,'la que le gusta',{r:-4,a:'middle',c:'#FFC083'})+arrow([[494,676],[530,640],[584,616]],{c:'#FFC083',w:3.6});
 return wrap(1000,733,b,sky,.8)}

function informe(){setSeed(53);let b=`<linearGradient id="tb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B5B96"/><stop offset="1" stop-color="#184A87"/></linearGradient><rect width="1000" height="733" fill="url(#tb)"/>`;
 [118,330,540].forEach(y=>b+=ln(-5,y,1005,y+rr(-6,6),{w:1.4,o:.35}));
 const N={c:NV,w:2.4};
 const hoja=(rot,x,y,w,h,c,inner)=>`<g transform="rotate(${rot} ${x+w/2} ${y+h/2})"><rect x="${x+9}" y="${y+14}" width="${w}" height="${h}" fill="#071d3d" opacity=".45" filter="url(#sh)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>${inner}</g>`;
 b+=hoja(7,470,60,390,560,'#EFE3CD','');
 let h='';const X=210,Y=46;
 h+=tx(X+36,Y+66,50,'Informe de tasación',{c:NV})+cv([[X+36,Y+80],[X+170,Y+76],[X+340,Y+82]],{c:OR,w:4});
 // casita
 const c=[[X+50,Y+196],[X+178,Y+196],[X+178,Y+290],[X+50,Y+290]];
 h+=P([[X+36,Y+200],[X+114,Y+122],[X+192,Y+200]],'#9FC1EA')+P(c,'#D5E4F6')+poly(c,null,N)+ln(X+28,Y+206,X+114,Y+120,{c:NV,w:3.6})+ln(X+114,Y+120,X+200,Y+206,{c:NV,w:3.6});
 h+=win(c,.12,.25,.46,.62,{c:NV,w:2})+win(c,.62,.25,.86,.99,{c:NV,w:2,fill:'#F0A062',mu:[]})+bush(X+212,Y+276,22,18,{fill:'#A8CFA6',c:NV,w:1.8})+ln(X+20,Y+291,X+244,Y+291,{c:NV,w:2.6});
 // lista marcada
 [['permisos al día',0],['estado de la casa',1],['norma del sector',2],['casas parecidas',3]].forEach(([t,i])=>{const y=Y+150+i*43;h+=cv([[X+262,y-10],[X+270,y],[X+288,y-22]],{c:OR,w:4.4})+tx(X+300,y,31,t,{c:NV})});
 // barra de valor
 const y=Y+420;h+=tx(X+36,y-52,36,'¿cuánto vale, y por qué?',{c:NV});
 h+=P([[X+40,y+4],[X+480,y+4],[X+480,y+30],[X+40,y+30]],'#E4D8C2')+P([[X+130,y+4],[X+318,y+4],[X+318,y+30],[X+130,y+30]],'#7FB58A')+poly([[X+40,y+4],[X+480,y+4],[X+480,y+30],[X+40,y+30]],null,{c:NV,w:2});
 h+=tx(X+224,y+66,33,'rango razonable',{c:'#2F6B46',a:'middle'})+ln(X+412,y-12,X+412,y+44,{c:OR,w:6})+tx(X+412,y+76,33,'lo que piden',{c:'#D2570A',a:'middle'});
 for(let i=0;i<3;i++)h+=ln(X+40,Y+530+i*22,X+(i==2?270:470),Y+530+i*22,{c:'#8FA3C2',w:2.2,o:.8});
 b+=hoja(-4,X,Y,520,630,CREAM,h);
 // taza
 const t=(x,y)=>`<ellipse cx="${x+10}" cy="${y+14}" rx="78" ry="76" fill="#071d3d" opacity=".45" filter="url(#sh)"/><circle cx="${x}" cy="${y}" r="74" fill="#DCE8F8"/>`+pen(cat(Array.from({length:14},(_,i)=>[x+Math.cos(i/14*6.283)*74,y+Math.sin(i/14*6.283)*74]),true),{w:2.6})+`<path d="M${x-44} ${y+22}q-34 24 -14 38q22 8 34 -20" fill="none" stroke="#fff" stroke-width="10"/><circle cx="${x}" cy="${y}" r="52" fill="#fff"/><circle cx="${x}" cy="${y}" r="42" fill="#7A4A2C"/><circle cx="${x-8}" cy="${y-8}" r="26" fill="#90603C" opacity=".6"/>`+cv([[x-12,y-10],[x-20,y-40],[x-4,y-62],[x-12,y-92]],{w:3,o:.7})+cv([[x+12,y-8],[x+4,y-36],[x+20,y-60],[x+12,y-86]],{w:3,o:.6});
 b+=t(96,520);
 // llaves
 b+=`<g transform="translate(872 170) rotate(24)">`+pen(cat(Array.from({length:12},(_,i)=>[Math.cos(i/12*6.283)*34,Math.sin(i/12*6.283)*34]),true),{c:'#FFD27A',w:9})+P([[-7,32],[9,32],[9,128],[-7,128]],'#FFD27A')+P([[9,92],[28,92],[28,104],[9,104]],'#FFD27A')+P([[9,114],[24,114],[24,126],[9,126]],'#FFD27A')+ln(1,40,1,122,{c:'#B9812B',w:2})+`</g>`+tx(872,410,42,'antes de',{r:-5,c:'#FFC083'})+tx(872,452,42,'firmar',{r:-5,c:'#FFC083'});
 // lápiz
 b+=`<g transform="translate(860 620) rotate(-52)"><rect x="-120" y="4" width="230" height="22" fill="#071d3d" opacity=".4" filter="url(#sh)"/>`+P([[-110,-11],[90,-11],[90,11],[-110,11]],'#F97316')+P([[-150,0],[-110,-11],[-110,11]],'#F6D7AE')+P([[-150,0],[-138,-3.4],[-138,3.4]],NV)+P([[90,-11],[104,-11],[104,11],[90,11]],'#E6EDF8')+ln(-108,-3,90,-3,{w:2.2,o:.8})+`</g>`;
 return wrap(1000,733,b,sky,.6)}
module.exports={'portada-croquis':()=>hero(false),'portada-luz':()=>hero(true),'que-mirar':radiografia,'comparables':barrio,'informe':informe};
