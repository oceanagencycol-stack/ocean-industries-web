import { missions, type Mission, type Language } from './gadget-demo'
export type ScreenState={title:string;rows:readonly string[];step:number;status:'ready'|'running'|'pending'|'done'|'cancelled';statusLabel:string;demo:string;mission:Mission;primary:string;reject:string;delivery:string}
type Hit={kind:'mission';mission:Mission}|{kind:'advance'|'reject'|'delivery'}
type Region={x:number;y:number;w:number;h:number;action:Hit}
const accent={home:'#73ddec',quote:'#be9cff',voice:'#a7b4ff',nfc:'#75e6b6',memory:'#e0bb9c'}
const railY=[246,356,466,576,686]
export function screenRegions(s:ScreenState):Region[]{
 const r:Region[]=missions.map((mission,i)=>({x:91,y:railY[i]-49,w:112,h:98,action:{kind:'mission',mission}}))
 if(s.status==='pending')r.push({x:280,y:677,w:235,h:82,action:{kind:'advance'}},{x:529,y:677,w:200,h:82,action:{kind:'reject'}})
 else if(s.status==='done'&&['quote','memory','voice'].includes(s.mission))r.push({x:305,y:677,w:410,h:82,action:{kind:'delivery'}})
 else if(s.status!=='done'&&s.status!=='cancelled')r.push({x:305,y:677,w:410,h:82,action:{kind:'advance'}})
 return r
}
export function screenHit(x:number,y:number,s:ScreenState):Hit|undefined{if(Math.hypot(x-466,y-466)>466)return;return screenRegions(s).find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)?.action}
function text(c:CanvasRenderingContext2D,s:string,x:number,y:number,size:number,max:number,color='#f4f7fa',weight=550){c.fillStyle=color;c.font=weight+' '+size+'px system-ui, sans-serif';const measure=c.measureText(s).width;if(measure>max)c.font=weight+' '+Math.max(17,Math.floor(size*max/measure))+'px system-ui, sans-serif';c.fillText(s,x,y,max)}
function rounded(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient,stroke?:string){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}}
function icon(c:CanvasRenderingContext2D,m:Mission,x:number,y:number,col:string){c.save();c.translate(x,y);c.strokeStyle=col;c.fillStyle=col;c.lineWidth=5;c.lineCap='round';c.lineJoin='round';c.beginPath()
 if(m==='home'){for(const a of [-15,4])for(const b of [-15,4]){c.roundRect(a,b,11,11,2)}c.stroke()}
 if(m==='quote'){c.roundRect(-14,-18,28,36,4);c.moveTo(-7,-6);c.lineTo(7,-6);c.moveTo(-7,3);c.lineTo(7,3);c.stroke()}
 if(m==='voice'){c.roundRect(-9,-19,18,27,9);c.stroke();c.beginPath();c.arc(0,0,17,0,Math.PI);c.moveTo(0,17);c.lineTo(0,23);c.stroke()}
 if(m==='nfc'){for(const r of [10,19,28]){c.beginPath();c.arc(-13,0,r,-.72,.72);c.stroke()}}
 if(m==='memory'){c.roundRect(-17,-15,34,30,4);c.moveTo(-17,-5);c.lineTo(17,-5);c.moveTo(-8,-19);c.lineTo(-8,-10);c.moveTo(8,-19);c.lineTo(8,-10);c.stroke()}c.restore()
}
const labels={es:{ready:['Tu operación, en un toque','Prepara una cotización','Habla con Ocean','Registra tu presencia','Recuerda tus reuniones'],done:'COMPLETADO',cancelled:'CANCELADO',demo:'DEMO'},en:{ready:['Your operation, one touch away','Prepare a quote','Talk to Ocean','Check in with NFC','Remember your meetings'],done:'COMPLETE',cancelled:'CANCELLED',demo:'DEMO'},zh:{ready:['轻触即可管理业务','准备报价','与 Ocean 对话','NFC 到岗登记','回顾会议'],done:'已完成',cancelled:'已取消',demo:'演示'}} as const
export function drawOceanScreen(c:CanvasRenderingContext2D,s:ScreenState,lang:Language,brand:string[]){
 const color=s.status==='done'?'#8fe6c7':s.status==='cancelled'?'#ff948a':accent[s.mission]
 c.clearRect(0,0,932,932);c.save();c.beginPath();c.arc(466,466,466,0,Math.PI*2);c.clip()
 const g=c.createLinearGradient(110,0,890,932);g.addColorStop(0,'#9aa3aa');g.addColorStop(.27,'#525e68');g.addColorStop(.53,'#202b35');g.addColorStop(.83,'#414b53');g.addColorStop(1,'#18232d');c.fillStyle=g;c.fillRect(0,0,932,932)
 // One continuous satin fold, like light bending over machined metal.
 const silk=c.createLinearGradient(0,330,730,900);silk.addColorStop(0,'rgba(237,245,250,0)');silk.addColorStop(.35,'rgba(237,245,250,.045)');silk.addColorStop(.53,'rgba(232,243,250,.35)');silk.addColorStop(.59,'rgba(20,29,38,.45)');silk.addColorStop(.80,'rgba(18,27,37,0)');silk.addColorStop(1,'rgba(220,235,245,.07)');c.fillStyle=silk;c.beginPath();c.moveTo(0,932);c.bezierCurveTo(70,410,430,870,932,285);c.lineTo(932,932);c.closePath();c.fill()
 const vignette=c.createRadialGradient(520,420,80,520,420,575);vignette.addColorStop(0,'rgba(8,13,20,0)');vignette.addColorStop(.7,'rgba(8,13,20,.15)');vignette.addColorStop(1,'rgba(4,9,14,.65)');c.fillStyle=vignette;c.fillRect(0,0,932,932)
 // Sculpted black edge: narrow at the top and bottom, expanding only around the touch icons.
 c.fillStyle='#080a0e';c.beginPath();c.moveTo(0,0);c.lineTo(75,0);c.lineTo(75,165);c.bezierCurveTo(75,210,205,188,205,265);c.lineTo(205,667);c.bezierCurveTo(205,744,75,722,75,767);c.lineTo(75,932);c.lineTo(0,932);c.closePath();c.fill()
 missions.forEach((m,i)=>{const y=railY[i],active=s.mission===m;if(active){const glow=c.createRadialGradient(150,y,0,150,y,47);glow.addColorStop(0,'rgba(255,255,255,.14)');glow.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=glow;c.fillRect(100,y-49,100,98);c.fillStyle=accent[m];c.beginPath();c.roundRect(190,y-16,4,32,2);c.fill()}c.save();c.translate(149,y);c.scale(1.18,1.18);icon(c,m,0,0,active?accent[m]:'#a8b2bc');c.restore()})
 c.save();c.translate(421,110);c.scale(.28,.28);c.fillStyle='#f4f7fa';brand.forEach(d=>c.fill(new Path2D(d),'evenodd'));c.restore()
 c.textAlign='center';text(c,'OCEANOS  /  OG-001',503,171,18,300,'#d1dbe2',550)
 text(c,s.title,503,232,48,450,'#ffffff',650)
 const centerX=503,centerY=367,r=100
 const halo=c.createRadialGradient(centerX,centerY,70,centerX,centerY,144);halo.addColorStop(0,'rgba(255,255,255,0)');halo.addColorStop(.63,color+'20');halo.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=halo;c.fillRect(350,213,306,308)
 const orb=c.createRadialGradient(469,324,5,centerX,centerY,r);orb.addColorStop(0,'#b7c4cd');orb.addColorStop(.29,'#627986');orb.addColorStop(.68,'#2a3b49');orb.addColorStop(1,'#101a23');c.fillStyle=orb;c.beginPath();c.arc(centerX,centerY,r,0,Math.PI*2);c.fill();c.strokeStyle=color;c.lineWidth=2.5;c.stroke()
 c.strokeStyle='#e9f2f4';c.globalAlpha=.25;c.lineWidth=2;c.beginPath();c.arc(centerX,centerY,r-8,-2.7,-1.4);c.stroke();c.globalAlpha=1
 if(s.mission==='voice'){c.strokeStyle=color;c.lineWidth=4;c.lineCap='round';c.beginPath();for(let i=0;i<100;i++){const x=425+i*1.56,y=centerY+Math.sin(i*.37)*Math.sin(i*Math.PI/100)*(s.status==='running'?43:20);i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}else{c.save();c.translate(centerX,centerY);c.scale(2.1,2.1);icon(c,s.mission,0,0,color);c.restore()}
 text(c,s.status==='ready'?labels[lang].demo:s.statusLabel,503,507,25,400,color,650)
 const row=s.status==='ready'?labels[lang].ready[missions.indexOf(s.mission)]:(s.rows[Math.max(0,s.step)]||'')
 const max=lang==='zh'?15:26;let lines:string[]=[]
 if(lang==='zh'){const a=Array.from(row);for(let i=0;i<a.length;i+=max)lines.push(a.slice(i,i+max).join(''))}
 else{let line='';for(const w of row.split(' ')){if((line+' '+w).trim().length>max&&line){lines.push(line);line=w}else line=(line+' '+w).trim()}if(line)lines.push(line)}
 lines.slice(0,3).forEach((l,i)=>text(c,l,503,548+i*35,30,450,'#f4f7fa',520))
 if(s.status!=='ready')s.rows.forEach((_,i)=>{const active=i<=s.step;c.fillStyle=active?color:'#8c9aa3';c.beginPath();c.roundRect(503+(i-(s.rows.length-1)/2)*26-6,644,12,4,2);c.fill()})
 screenRegions(s).filter(r=>r.action.kind!=='mission').forEach(r=>{const reject=r.action.kind==='reject';const fill=c.createLinearGradient(r.x,r.y,r.x,r.y+r.h);fill.addColorStop(0,reject?'#38424a':'#53616d');fill.addColorStop(1,reject?'#202830':'#1e2b36');rounded(c,r.x,r.y,r.w,r.h,41,fill,reject?'#8b969e':color);text(c,reject?s.reject:r.action.kind==='delivery'?s.delivery:s.primary,r.x+r.w/2,r.y+52,30,r.w-26,'#f6fafb',650)})
 c.fillStyle='rgba(233,241,247,.65)';c.beginPath();c.roundRect(465,809,76,5,2.5);c.fill();c.restore()
}
