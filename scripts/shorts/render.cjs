// Uso: node scripts/shorts/render.cjs scripts/shorts/short-10.html salida.mp4 [audio.wav]   |   ... --hoja hoja.png (cuadros de revisión)
const {chromium}=require('playwright'),{spawn}=require('child_process'),path=require('path');
(async()=>{const [src,out,audio]=process.argv.slice(2),b=await chromium.launch(),FPS=30;
const mk=async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+path.resolve(src));await p.evaluate(()=>document.fonts.ready);return p};
const shot=async(p,t)=>{await p.evaluate(t=>draw(t),t);return p.screenshot({type:'jpeg',quality:94})};
if(out==='--hoja'){const p=await mk(),D=await p.evaluate(()=>DUR),f=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-i','-','-vf','scale=300:-1,tile=6x3','-frames:v','1',audio]);for(let i=0;i<18;i++)f.stdin.write(await shot(p,(i+.75)*D/18));f.stdin.end();await new Promise(r=>f.on('close',r));return b.close()}
const ps=await Promise.all(Array.from({length:4},mk)),n=Math.round(await ps[0].evaluate(()=>DUR)*FPS);
const f=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','-',...(audio?['-i',audio]:[]),'-c:v','libx264','-crf','20','-preset','medium','-pix_fmt','yuv420p','-r',FPS,...(audio?['-c:a','aac','-b:a','160k','-shortest']:[]),'-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
for(let i=0;i<n;i+=4){for(const x of await Promise.all(ps.map((p,j)=>i+j<n?shot(p,(i+j)/FPS):null)))if(x&&!f.stdin.write(x))await new Promise(r=>f.stdin.once('drain',r))}
f.stdin.end();await new Promise(r=>f.on('close',r));await b.close()})()
