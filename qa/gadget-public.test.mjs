import { test } from 'node:test'
import assert from 'node:assert/strict'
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
const screen=await import(dataURL(compile('src/pilotos/c/gadget-screen.ts').replace(/from ['"]\.\/gadget-demo['"]/g,'from '+JSON.stringify(demoURL))))
const asScreen=(lang,state)=>{const w=sim.words[lang];return {title:w.names[sim.missions.indexOf(state.mission)],rows:sim.steps(lang,state.mission),step:state.step,status:state.status,statusLabel:w[state.status],demo:w.demo,mission:state.mission,primary:w.next,reject:w.cancel,delivery:'Result'}}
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
test('all visible touch regions select the intended action; none overlap or fall outside the active circle at the center',()=>{
 for(const lang of ['es','en','zh'])for(const mission of sim.missions)for(const status of ['ready','running','pending','done','cancelled']){
  const s=asScreen(lang,{mission,status,step:1}),regions=screen.screenRegions(s)
  for(const r of regions){assert.deepEqual(screen.screenHit(r.x+r.w/2,r.y+r.h/2,s),r.action)}
  for(let i=0;i<regions.length;i++)for(let k=i+1;k<regions.length;k++){const a=regions[i],b=regions[k];assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y)}
  assert.equal(screen.screenHit(0,0,s),undefined);assert.equal(screen.screenHit(932,932,s),undefined)
  if(status==='pending')assert.deepEqual(regions.slice(-2).map(r=>r.action.kind),['advance','reject'])
  if(status==='cancelled')assert.equal(regions.length,5)
  if(status==='done'&&['quote','voice','memory'].includes(mission))assert.equal(regions.at(-1).action.kind,'delivery')
 }
})
test('localized text commands recognize all five missions',()=>{
 for(const [lang,commands] of Object.entries({es:['tareas','cotización','voz','tarjeta NFC','reunión'],en:['tasks','quote','voice','NFC','meeting'],zh:['任务','报价','语音','到岗','会议']})){assert.deepEqual(commands.map(sim.intent),sim.missions,lang)}
 assert.equal(sim.intent('unrecognized'),null)
})
test('canvas screen renderer handles all 75 locale, mission and state combinations',()=>{
 const grad={addColorStop(){}}
 globalThis.Path2D=class Path2D{}
 const ctx=new Proxy({measureText:s=>({width:s.length*20}),createLinearGradient:()=>grad,createRadialGradient:()=>grad},{get:(target,key)=>key in target?target[key]:()=>{}})
 for(const lang of ['es','en','zh'])for(const mission of sim.missions)for(const status of ['ready','running','pending','done','cancelled']){
  const s=asScreen(lang,{mission,status,step:1});assert.doesNotThrow(()=>screen.drawOceanScreen(ctx,s,lang,['M0 0 L1 1']))
 }
 delete globalThis.Path2D
})

test('Chinese quote and meeting PDF contain Chinese text as UCS-2 and a CJK font',()=>{
 for(const [doc,title] of [['quote','示例报价单'],['meeting','示例会议纪要']]){
  const pdf=makePdf(doc,'zh').toString('latin1')
  assert.ok(pdf.includes('/UniGB-UCS2-H'));assert.ok(pdf.includes(Buffer.from(title,'utf16le').swap16().toString('hex')))
 }
})
