import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { makePdf, capabilities, normalizeDestination, handleAction } from '../lib/gadget-public.js'
const env={GADGET_DEMO_ENABLED:'1',GADGET_DEMO_SECRET:'x'.repeat(64),GADGET_DEMO_NAMESPACE:'qa-test',GADGET_REDIS_URL:'https://redis.invalid',GADGET_REDIS_TOKEN:'test',GADGET_DEMO_EMAIL:'1',GADGET_RESEND_KEY:'test',GADGET_EMAIL_FROM:'demo@example.com',GADGET_DEMO_CALL:'1',GADGET_TELNYX_KEY:'test',GADGET_VERIFY_PROFILE:'test',ELEVENLABS_API_KEY:'test',GADGET_PHONE_NUMBER_ID:'phnum_test'}
const base={kind:'email',destination:'visitor@example.com',doc:'quote',lang:'es',phase:'start',consent:true}
const req=(body,headers={})=>({method:'POST',headers:{origin:'https://preview.example.com',host:'preview.example.com','content-type':'application/json',...headers},body,ip:'192.0.2.1',size:Buffer.byteLength(JSON.stringify(body))})
function mock(){
 const store=new Map(),sends=[],calls=[],verifications=[],counts=new Map()
 const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json'}})
 const fetcher=async(url,opts)=>{
  const body=JSON.parse(opts.body)
  if(url==='https://redis.invalid'){
   const [cmd,key,...args]=body;let result=null
   if(cmd==='SET'){if(args.includes('NX')&&store.has(key))result=null;else{store.set(key,args[0]);result='OK'}}
   if(cmd==='GET')result=store.get(key)??null
   if(cmd==='GETDEL'){result=store.get(key)??null;store.delete(key)}
   if(cmd==='DEL')result=store.delete(key)?1:0
   if(cmd==='EVAL'){const count=args[0],keys=args.slice(1,count+1),limits=args.slice(count+1);result=keys.some((k,i)=>(counts.get(k)||0)>=limits[i*2])?0:1;if(result)keys.forEach(k=>counts.set(k,(counts.get(k)||0)+1))}
   return json({result})
  }
  if(url==='https://api.resend.com/emails'){sends.push(body);return json({id:'email-test'})}
  if(url.endsWith('/verifications/sms')){verifications.push(body);return json({data:{id:'11111111-1111-4111-8111-111111111111'}})}
  if(url.endsWith('/actions/verify'))return json({data:{response_code:body.code==='123456'?'accepted':'rejected',phone_number:'+573001234567'}})
  if(url.includes('elevenlabs.io')){calls.push(body);return json({success:true,conversation_id:'conv-test'})}
  throw Error('unexpected network')
 }
 return {fetcher,store,sends,calls,verifications}
}
test('six sample PDFs have valid xref offsets and header; no commercial promise',()=>{
 for(const doc of ['quote','meeting'])for(const lang of ['es','en','zh']){
  const pdf=makePdf(doc,lang).toString('latin1');assert.ok(pdf.startsWith('%PDF-1.4'));assert.ok(pdf.endsWith('%%EOF\n'));const start=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(start,start+4),'xref');for(const [i,m] of [...pdf.matchAll(/(\d{10}) 00000 n/g)].entries())assert.equal(pdf.slice(Number(m[1]),Number(m[1])+7),(i+1)+' 0 obj');assert.match(pdf,/DEMO/);if(doc==='quote')assert.match(pdf,/1,250\.00/)
 }
})
test('disabled by default, provider credentials alone do not enable real actions',async()=>{assert.deepEqual(capabilities({ELEVENLABS_API_KEY:'x'}),{email:false,call:false});const r=await handleAction(req(base),{},()=>{throw Error('must not call')});assert.equal(r.status,503)})
test('origin, consent, kind, size and unsupported phone rejected before network',async()=>{
 const m=mock();for(const [b,h,status] of [[base,{origin:'https://evil.invalid'},403],[{...base,consent:false},{},422],[{...base,kind:'arbitrary'},{},422],[{...base,kind:'call',destination:'+442012345678'},{},422]])assert.equal((await handleAction(req(b,h),env,m.fetcher)).status,status);assert.equal((await handleAction({...req(base),size:2049},env,m.fetcher)).status,413);assert.equal(m.sends.length,0)
})
test('email OTP binds destination and document, wrong OTP cannot send, valid OTP sends one actual PDF and replay fails',async()=>{
 const m=mock(),start=await handleAction(req(base),env,m.fetcher);assert.equal(start.status,200);assert.equal(m.sends.length,1);const code=m.sends[0].text.match(/\d{6}/)[0];const execute={...base,phase:'execute',challenge:start.json.challenge,code};assert.equal((await handleAction(req({...execute,destination:'other@example.com'}),env,m.fetcher)).status,403);assert.equal((await handleAction(req({...execute,doc:'meeting'}),env,m.fetcher)).status,403);assert.equal((await handleAction(req({...execute,code:code==='000000'?'111111':'000000'}),env,m.fetcher)).status,403);assert.equal(m.sends.length,1);assert.equal((await handleAction(req(execute),env,m.fetcher)).json.status,'accepted');assert.equal(m.sends.length,2);assert.equal(Buffer.from(m.sends[1].attachments[0].content,'base64').subarray(0,8).toString(),'%PDF-1.4');assert.equal((await handleAction(req(execute),env,m.fetcher)).status,403);assert.equal(m.sends.length,2)
})
test('callback requires provider-confirmed code and fixed demo agent; repeat is rejected',async()=>{
 const m=mock(),b={...base,kind:'call',destination:'+573001234567'},start=await handleAction(req(b),env,m.fetcher);assert.equal(start.status,200);assert.equal(m.verifications.length,1);assert.equal(m.calls.length,0);const execute={...b,phase:'execute',challenge:start.json.challenge,code:'123456'};assert.equal((await handleAction(req({...execute,code:'111111'}),env,m.fetcher)).status,403);assert.equal(m.calls.length,0);assert.equal((await handleAction(req(execute),env,m.fetcher)).json.status,'accepted');assert.equal(m.calls.length,1);assert.equal(m.calls[0].to_number,b.destination);assert.equal(m.calls[0].agent_id,'agent_4001m9henk5pet58xsf0f0mtkrg9');assert.equal((await handleAction(req(execute),env,m.fetcher)).status,403)
})
test('OTP cooldown prevents repeated requests and provider failure is never success',async()=>{
 const m=mock();assert.equal((await handleAction(req(base),env,m.fetcher)).status,200);assert.equal((await handleAction(req(base),env,m.fetcher)).status,429);assert.equal(m.sends.length,1);const x=mock(),f=async(url,opts)=>url.includes('resend.com')?new Response('{}',{status:503}):x.fetcher(url,opts);assert.equal((await handleAction(req(base),env,f)).status,503)
})
test('normalize does not permit arbitrary destinations',()=>{assert.equal(normalizeDestination('call','+57 300 123 4567'),'+573001234567');assert.equal(normalizeDestination('call','+571234567890'),null);assert.equal(normalizeDestination('email','a@example.com,b@example.com'),null)})


/* Browser-independent OceanOS state and screen touch contract. */
import ts from 'typescript'
import { readFileSync } from 'node:fs'
const compile=(path)=>ts.transpileModule(readFileSync(new URL('../'+path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const dataURL=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const demoURL=dataURL(compile('src/pilotos/c/gadget-demo.ts'))
const sim=await import(demoURL)
const pantalla=await import(dataURL(compile('src/v19/gadget/pantalla.ts')))
const proy=await import(dataURL(compile('src/v19/gadget/proyectar.ts')))
const datos=await import(dataURL(compile('src/v19/gadget/datos.ts')))
const BOTONES={ready:[{id:'sigue',texto:'Iniciar'}],running:[{id:'sigue',texto:'Continuar'}],pending:[{id:'sigue',texto:'Aprobar'},{id:'no',texto:'Cancelar',flojo:true}],done:[{id:'otra',texto:'Repetir'}],cancelled:[{id:'otra',texto:'Repetir'}]}
test('every localized mission can finish; quote cannot skip approval; cancelled state stays cancelled',()=>{
 for(const lang of ['es','en','zh'])for(const mission of sim.missions){
  let s=sim.initial(mission),guard=0,approved=false
  while(s.status!=='done'&&guard++<10){
   if(s.status==='pending'){assert.equal(mission,'quote');assert.deepEqual(sim.advance(s,lang),s);approved=true;s=sim.advance(s,lang,true)}
   else s=sim.advance(s,lang)
  }
  assert.equal(s.status,'done');assert.equal(s.step,sim.steps(lang,mission).length-1);assert.equal(approved,mission==='quote')
  const cancelled={...s,status:'cancelled'};assert.deepEqual(sim.advance(cancelled,lang,true),cancelled)
 }
})
test('lo que se ve en la pantalla redonda es lo que responde: iconos, botones y orbe, sin pisarse',()=>{
 for(const [estado,botones] of Object.entries(BOTONES)){
  for(const {m,x,y} of pantalla.ICONOS)assert.deepEqual(pantalla.toque(x,y,botones),{tipo:'mision',m},estado+': '+m)
  const cajas=pantalla.cajaBotones(botones.length)
  cajas.forEach((b,i)=>assert.deepEqual(pantalla.toque(b.x+b.w/2,b.y+b.h/2,botones),{tipo:'boton',id:botones[i].id},estado))
  // cada botón cabe entero dentro del círculo y no toca al de al lado
  for(const b of cajas)for(const x of [b.x,b.x+b.w])for(const y of [b.y,b.y+b.h])assert.ok(Math.hypot(x-466,y-466)<466,estado)
  for(let i=1;i<cajas.length;i++)assert.ok(cajas[i-1].x+cajas[i-1].w<cajas[i].x)
  assert.deepEqual(pantalla.toque(466,356,botones),{tipo:'orbe'})
  assert.equal(pantalla.toque(4,4,botones),null);assert.equal(pantalla.toque(930,930,botones),null)
 }
 assert.deepEqual(pantalla.MISIONES,sim.missions)
})
test('la pantalla se dibuja en los tres idiomas, las cinco tareas y los cinco estados',()=>{
 const grad={addColorStop(){}};globalThis.Path2D=class Path2D{}
 const textos=[]
 const ctx=new Proxy({canvas:{width:932,height:932},measureText:s=>({width:s.length*20}),createLinearGradient:()=>grad,createRadialGradient:()=>grad,fillText:t=>textos.push(t)},{get:(o,k)=>k in o?o[k]:()=>{},set:()=>true})
 for(const lang of ['es','en','zh'])sim.missions.forEach((mision,i)=>{for(const estado of Object.keys(BOTONES)){
  const w=sim.words[lang],q={mision,tinta:pantalla.TINTA[mision],foco:i,titulo:w.names[i],lineas:[sim.steps(lang,mision)[0]],estado:w[estado],botones:BOTONES[estado],avance:.5,pasos:3,pulso:1,texto:1,boton:1}
  assert.doesNotThrow(()=>pantalla.dibujar(ctx,q,1.5,'Lexend',lang==='zh'));assert.ok(textos.includes(w.names[i]),lang+': '+mision)
 }})
 delete globalThis.Path2D
})
test('un toque en la foto vuelve al mismo punto de la pantalla, de frente y girada',()=>{
 for(const n of [96,103,104,113,114,123]){
  const m=datos.PANTALLA[n],q=[0,2,4,6].map(j=>[m[j]*1280,m[j+1]*800]),H=proy.proyeccion(q,932)
  for(const [u,v] of [[0,0],[932,0],[932,932],[0,932],[466,356],[300,746]]){
   const w=H[6]*u+H[7]*v+H[8],x=(H[0]*u+H[1]*v+H[2])/w,y=(H[3]*u+H[4]*v+H[5])/w,[a,b]=proy.deVuelta(H,x,y)
   assert.ok(Math.abs(a-u)<.01&&Math.abs(b-v)<.01,n+': '+[u,v,a,b])
  }
  assert.match(proy.css3d(H),/^matrix3d\(/)
 }
 // las esquinas van en orden: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda
 const [x0,y0,x1,y1,x2,y2,x3,y3]=datos.PANTALLA[103];assert.ok(x0<x1&&x3<x2&&y0<y3&&y1<y2)
 for(let n=60;n<=90;n++)assert.equal(datos.CAPAS[n].length,6)
})

test('los cuadros de la película están completos y en orden de urgencia; cada medio de la sección existe y pesa lo justo',()=>{
 const raiz=new URL('../public/v17/gadget/',import.meta.url),bytes=f=>readFileSync(new URL(f,raiz))
 for(const [f,n,w,h,tope] of [['cine.bin',124,1280,800,2.7e6],['giro.bin',21,720,800,3.2e5]]){
  const b=bytes(f),largo=b.readUInt32LE(0),cab=JSON.parse(b.subarray(4,4+largo))
  assert.deepEqual([cab.w,cab.h,cab.i.length,cab.t.length,new Set(cab.i).size],[w,h,n,n,n],f)
  assert.equal(b.length,4+largo+cab.t.reduce((a,x)=>a+x,0),f);assert.ok(b.length<tope,`${f}: ${b.length} bytes`)
  // cada cuadro empieza como un AVIF; con los primeros 16 ya se puede recorrer la película
  let o=4+largo;for(const t of cab.t){assert.equal(b.toString('latin1',o+4,o+12),'ftypavif',f);o+=t}
  if(f==='cine.bin'){const p=cab.i.slice(0,16).sort((x,y)=>x-y);for(let i=1;i<p.length;i++)assert.equal(p[i]-p[i-1],8)}
  // en cada cuadro en que la pantalla se puede ver o girar se sabe dónde está
  for(const i of cab.i)if(i>=96)assert.equal(datos.PANTALLA[i].length,8,f+': '+i)
 }
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../src/v19/gadget/gadget.css',import.meta.url),'utf8'),codigo=readFileSync(new URL('../src/v19/gadget/gadget.ts',import.meta.url),'utf8')
 for(const [,f] of (html+css).matchAll(/\/v17\/gadget\/([\w-]+\.(?:webp|png))/g))assert.ok(bytes(f).length<8e4,f)
 for(const f of ['disco.webm','disco.mp4','frente-1200.webp','frente-2400.webp',...['cocina','obra','mesa'].flatMap(x=>['uso-'+x+'.mp4','uso-'+x+'.webm'])])assert.ok(bytes(f).length<8e5,f)
 // las medidas son de esta película y los archivos se piden con su versión (el navegador los guarda siete días)
 assert.equal(datos.VERSION,createHash('sha1').update(bytes('cine.bin')).digest('hex').slice(0,8));assert.doesNotMatch(codigo,/\/v17\/gadget\/(?!\$\{f\}\?\$\{VERSION\})/)
 // la caja recibe el dedo: si lo recibe la foto, el navegador arrastra la imagen y corta el giro
 assert.match(css,/\.og__caja \* \{\s*pointer-events: none;/);assert.match(codigo,/aro\.dataset\.estado = s/)
})
test('un punto de la pantalla va a la foto y vuelve: el anillo queda por fuera de ella',()=>{
 const m=datos.PANTALLA[103],H=proy.proyeccion([0,2,4,6].map(j=>[m[j]*1280,m[j+1]*800]),932)
 for(const p of [[0,0],[932,932],[466,100]]){const [x,y]=proy.llevar(H,p),[u,v]=proy.deVuelta(H,x,y);assert.ok(Math.abs(u-p[0])<.01&&Math.abs(v-p[1])<.01)}
 assert.ok(proy.llevar(H,[466+466*4.8/3.8,466])[0]>proy.llevar(H,[932,466])[0])
})

test('Chinese quote and meeting PDF contain Chinese text as UCS-2 and a CJK font',()=>{
 for(const [doc,title] of [['quote','示例报价单'],['meeting','示例会议纪要']]){
  const pdf=makePdf(doc,'zh').toString('latin1')
  assert.ok(pdf.includes('/UniGB-UCS2-H'));assert.ok(pdf.includes(Buffer.from(title,'utf16le').swap16().toString('hex')))
 }
})
