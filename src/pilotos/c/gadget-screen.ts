import { missions, type Mission, type Language } from './gadget-demo'
export type ScreenState={title:string;rows:readonly string[];step:number;status:'ready'|'running'|'pending'|'done'|'cancelled';statusLabel:string;demo:string;mission:Mission;primary:string;reject:string;delivery:string}
type Hit={kind:'mission';mission:Mission}|{kind:'advance'|'reject'|'delivery'}
type Region={x:number;y:number;w:number;h:number;action:Hit}
const accent={home:'#73ddec',quote:'#be9cff',voice:'#a7b4ff',nfc:'#75e6b6',memory:'#e0bb9c'}
const railY=[237,345,453,561,669]
export function screenRegions(s:ScreenState):Region[]{
 const r:Region[]=missions.map((mission,i)=>({x:112,y:railY[i]-43,w:96,h:86,action:{kind:'mission',mission}}))
 if(s.status==='pending')r.push({x:315,y:676,w:210,h:79,action:{kind:'advance'}},{x:540,y:676,w:170,h:79,action:{kind:'reject'}})
 else if(s.status==='done'&&['quote','memory','voice'].includes(s.mission))r.push({x:325,y:676,w:385,h:79,action:{kind:'delivery'}})
 else if(s.status!=='done'&&s.status!=='cancelled')r.push({x:325,y:676,w:385,h:79,action:{kind:'advance'}})
 return r
}
export function screenHit(x:number,y:number,s:ScreenState):Hit|undefined{if(Math.hypot(x-466,y-466)>466)return;return screenRegions(s).find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)?.action}
function text(c:CanvasRenderingContext2D,s:string,x:number,y:number,size:number,max:number,color='#f4f7fa',weight=550){c.fillStyle=color;c.font=weight+' '+size+'px system-ui, sans-serif';const measure=c.measureText(s).width;if(measure>max)c.font=weight+' '+Math.max(17,Math.floor(size*max/measure))+'px system-ui, sans-serif';c.fillText(s,x,y,max)}
function rounded(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}}
function icon(c:CanvasRenderingContext2D,m:Mission,x:number,y:number,col:string){c.save();c.translate(x,y);c.strokeStyle=col;c.fillStyle=col;c.lineWidth=5;c.lineCap='round';c.lineJoin='round';c.beginPath()
 if(m==='home'){for(const a of [-15,4])for(const b of [-15,4]){c.roundRect(a,b,11,11,2)}c.stroke()}
 if(m==='quote'){c.roundRect(-14,-18,28,36,4);c.moveTo(-7,-6);c.lineTo(7,-6);c.moveTo(-7,3);c.lineTo(7,3);c.stroke()}
 if(m==='voice'){c.roundRect(-9,-19,18,27,9);c.stroke();c.beginPath();c.arc(0,0,17,0,Math.PI);c.moveTo(0,17);c.lineTo(0,23);c.stroke()}
 if(m==='nfc'){for(const r of [10,19,28]){c.beginPath();c.arc(-13,0,r,-.72,.72);c.stroke()}}
 if(m==='memory'){c.roundRect(-17,-15,34,30,4);c.moveTo(-17,-5);c.lineTo(17,-5);c.moveTo(-8,-19);c.lineTo(-8,-10);c.moveTo(8,-19);c.lineTo(8,-10);c.stroke()}c.restore()
}
const shortNames={es:['Mando','Cotización','Voz','NFC','Memoria'],en:['Control','Quote','Voice','NFC','Memory'],zh:['指挥','报价','语音','NFC','记忆']}
export function drawOceanScreen(c:CanvasRenderingContext2D,s:ScreenState,lang:Language,brand:string[]){
 const color=s.status==='done'?'#75e6b6':s.status==='cancelled'?'#ff8e85':accent[s.mission]
 c.clearRect(0,0,932,932);c.save();c.beginPath();c.arc(466,466,466,0,Math.PI*2);c.clip()
 const g=c.createLinearGradient(0,0,850,850);g.addColorStop(0,'#89949f');g.addColorStop(.22,'#535f6b');g.addColorStop(.48,'#303c49');g.addColorStop(.72,'#68737b');g.addColorStop(1,'#18242f');c.fillStyle=g;c.fillRect(0,0,932,932)
 // Satin metallic fabric: layered curved highlights, not a grid of brightly colored apps.
 for(let i=0;i<4;i++){const y=455+i*100;const wave=c.createLinearGradient(0,y-180,0,y+270);wave.addColorStop(0,'rgba(228,237,244,0)');wave.addColorStop(.48,'rgba(228,237,244,.20)');wave.addColorStop(.61,'rgba(9,15,22,.31)');wave.addColorStop(1,'rgba(9,15,22,0)');c.fillStyle=wave;c.beginPath();c.moveTo(0,y-140);c.bezierCurveTo(320,y+75,590,y-210,932,y+60);c.lineTo(932,y+230);c.bezierCurveTo(650,y-10,320,y+230,0,y+40);c.closePath();c.fill()}
 const veil=c.createLinearGradient(210,0,900,0);veil.addColorStop(0,'rgba(5,10,17,.36)');veil.addColorStop(1,'rgba(5,10,17,.10)');c.fillStyle=veil;c.fillRect(210,0,722,932)
 // Organic black rail, fitted to the circular AMOLED.
 c.fillStyle='#080b10';c.beginPath();c.moveTo(0,0);c.lineTo(115,0);c.lineTo(115,155);c.bezierCurveTo(115,185,225,184,225,247);c.lineTo(225,680);c.bezierCurveTo(225,744,115,747,115,787);c.lineTo(115,932);c.lineTo(0,932);c.closePath();c.fill()
 missions.forEach((m,i)=>{const y=railY[i],active=s.mission===m;if(active)rounded(c,118,y-40,84,80,23,'#25333d',accent[m]);icon(c,m,160,y-7,active?accent[m]:'#a9b4bd');c.textAlign='center';text(c,shortNames[lang][i],160,y+29,18,77,active?'#f4f7fa':'#b8c2cc',600)})
 c.save();c.translate(413,108);c.scale(.34,.34);c.fillStyle='#f4f7fa';brand.forEach(d=>c.fill(new Path2D(d),'evenodd'));c.restore()
 c.textAlign='center';text(c,'OS  /  OG-001',514,164,20,310,'#e0e6eb',600);text(c,s.title,514,219,36,410,'#fff',650);text(c,s.demo,514,255,18,360,color,650)
 const orb=c.createRadialGradient(480,337,5,514,355,69);orb.addColorStop(0,'#aebcc6');orb.addColorStop(.38,'#536776');orb.addColorStop(1,'#17232f');c.fillStyle=orb;c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.arc(514,355,67,0,Math.PI*2);c.fill();c.stroke()
 c.strokeStyle=color;c.lineWidth=3;c.beginPath();for(let i=0;i<90;i++){const x=461+i*1.2,y=355+Math.sin(i*.37)*Math.sin(i*Math.PI/90)*(s.status==='running'?26:10);i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()
 text(c,s.statusLabel,514,449,29,420,color,700)
 const active=s.step<0?0:s.step;const row=s.rows[active]||''
 rounded(c,280,477,468,132,25,'rgba(12,20,29,.58)','rgba(235,244,252,.33)')
 // A single legible task at a time, with progress indicators below.
 const chars=Array.from(row);const max=lang==='zh'?16:32;let lines:string[]=[]
 if(lang==='zh'){for(let i=0;i<chars.length;i+=max)lines.push(chars.slice(i,i+max).join(''))}
 else{let line='';for(const w of row.split(' ')){if((line+' '+w).trim().length>max&&line){lines.push(line);line=w}else line=(line+' '+w).trim()}if(line)lines.push(line)}
 lines.slice(0,3).forEach((l,i)=>text(c,l,514,512+i*31,26,414,'#f4f7fa',550))
 s.rows.forEach((_,i)=>{c.fillStyle=i<=s.step?color:'#81909b';c.beginPath();c.arc(514+(i-(s.rows.length-1)/2)*23,638,6,0,Math.PI*2);c.fill()})
 screenRegions(s).filter(r=>r.action.kind!=='mission').forEach(r=>{const reject=r.action.kind==='reject';rounded(c,r.x,r.y,r.w,r.h,26,reject?'rgba(20,25,32,.65)':'#e6edf1',reject?'#9ca8b3':undefined);text(c,reject?s.reject:r.action.kind==='delivery'?s.delivery:s.primary,r.x+r.w/2,r.y+49,25,r.w-24,reject?'#fff':'#14212c',700)})
 text(c,'DEMO  ·  OCEAN',514,800,19,270,'#d7e2e9',600);c.restore()
}
