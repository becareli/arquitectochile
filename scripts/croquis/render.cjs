// Genera los croquis a mano alzada de /tasacion-viviendas-urbanas (client/public/images/tasacion-*.webp).
// Requiere, en esta carpeta: npm i puppeteer-core sharp @fontsource/caveat @fontsource/inter  →  node render.cjs
const pp=require('puppeteer-core'),sharp=require('sharp'),fs=require('fs');const S=require('./scenes.cjs');const only=process.argv.slice(2);
const f=(n,p)=>`@font-face{font-family:${n};font-weight:${p[0]};src:url(data:font/woff2;base64,${fs.readFileSync(p[1]).toString('base64')})}`;
const css=f('Caveat',['700','node_modules/@fontsource/caveat/files/caveat-latin-700-normal.woff2'])+f('Inter',['800','node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2']);
(async()=>{const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();fs.mkdirSync('out',{recursive:true});
for(const k in S){if(only.length&&!only.includes(k))continue;const svg=S[k]();const w=+svg.match(/width="(\d+)/)[1],h=+svg.match(/height="(\d+)/)[1];await p.setViewport({width:w,height:h,deviceScaleFactor:1.6});await p.setContent(`<style>${css}body{margin:0}svg{display:block}</style>${svg}`);await p.evaluate(()=>document.fonts.ready);const buf=await p.screenshot({type:'png'});await sharp(buf).webp({quality:82}).toFile(`out/tasacion-${k}.webp`);console.log(k,fs.statSync(`out/tasacion-${k}.webp`).size)}await b.close()})();
