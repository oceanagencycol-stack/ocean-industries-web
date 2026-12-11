import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto'

// This module has no access to the Brain, CRM or production gadget. All documents are fixed examples.
const LANGS=new Set(['es','en','zh'])
const DOCS=new Set(['quote','meeting'])
const AGENT='agent_4001m9henk5pet58xsf0f0mtkrg9'
const DAY=86400
const TTL=600
const esc=s=>String(s).replace(/[\\()]/g,'\\$&').replace(/[^\x20-\x7e]/g,c=>'\\'+c.charCodeAt(0).toString(8).padStart(3,'0'))
const pdfText=(x,y,size,text,font='F1',color='0.09 0.12 0.16')=>color+' rg BT /'+font+' '+size+' Tf 1 0 0 1 '+x+' '+y+' Tm ('+esc(text)+') Tj ET\n'

function makeChinesePdf(doc){
 const q=doc==='quote'
 const hex=s=>Buffer.from(s,'utf16le').swap16().toString('hex')
 const zh=(x,y,size,s,color='0.09 0.12 0.16')=>color+' rg BT /F3 '+size+' Tf 1 0 0 1 '+x+' '+y+' Tm <'+hex(s)+'> Tj ET\n'
 let stream='0.957 0.949 0.925 rg 0 0 595 842 re f\n0.07 0.09 0.13 rg 0 715 595 127 re f\n'
 stream+=pdfText(48,790,26,'O C E A N','F2','1 1 1')+pdfText(48,766,10,'INDUSTRIES / OG-001 / OCEANOS / DEMO','F1','0.75 0.85 0.95')+zh(48,733,14,'演示文件，不具约束力','0.48 0.87 0.89')
 stream+=zh(48,665,24,q?'示例报价单':'示例会议纪要')+zh(48,638,11,'本文件用于体验 Ocean Gadget。')
 stream+='0.12 0.32 0.94 RG 1.6 w 48 617 m 547 617 l S\n'
 if(q){
  stream+=zh(48,592,12,'客户：示例企业（虚构）')+zh(48,558,12,'服务项目')+pdfText(430,558,10,'USD','F2')
  ;[['流程评估','250.00'],['自动化配置','750.00'],['初始培训','250.00']].forEach((r,i)=>{const y=530-i*37;stream+='0.82 0.83 0.84 RG .5 w 48 '+(y-12)+' m 547 '+(y-12)+' l S\n';stream+=zh(48,y,12,r[0])+pdfText(430,y,12,r[1],'F2')})
  stream+='0.07 0.09 0.13 rg 48 338 499 66 re f\n';stream+=zh(66,375,12,'示例总价','1 1 1')+pdfText(365,364,24,'$1,250.00','F2','1 1 1')+zh(48,304,11,'不含真实税费或商业条款。')
 }else{
  stream+=zh(48,585,12,'会议：示例企业自动化项目')
  ;['00:12  决定：周五发送提案。','00:24  任务一：准备自动化范围。','00:41  任务二：与团队审查工作流程。'].forEach((s,i)=>{const y=540-i*56;stream+='1 1 1 rg 48 '+(y-18)+' 499 42 re f\n';stream+=zh(64,y,12,s)})
  stream+=zh(48,320,11,'虚构转录内容，未录制真实会议。')
 }
 stream+=zh(48,116,11,'所有数据均为虚构，不构成报价、发票或合同。')+pdfText(48,92,10,'oceanindustries.com.co | Ocean Gadget Experience')
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 7 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>','<< /Length '+Buffer.byteLength(stream,'latin1')+' >>\nstream\n'+stream+'endstream','<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [8 0 R] >>','<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> /FontDescriptor 9 0 R /DW 1000 >>','<< /Type /FontDescriptor /FontName /STSong-Light /Flags 6 /FontBBox [-25 -254 1000 880] /Ascent 880 /Descent -120 /CapHeight 880 /ItalicAngle 0 /StemV 80 >>']
 let pdf='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const offsets=[0]
 objects.forEach((o,i)=>{offsets.push(Buffer.byteLength(pdf,'latin1'));pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'})
 const xref=Buffer.byteLength(pdf,'latin1');pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return Buffer.from(pdf,'latin1')
}

export function makePdf(doc='quote',lang='es'){
 if(!DOCS.has(doc)||!LANGS.has(lang))throw Error('invalid document')
 if(lang==='zh')return makeChinesePdf(doc)
 const es=lang==='es',q=doc==='quote'
 const title=q?(es?'Cotización de ejemplo':'Sample quotation'):(es?'Acta de reunión de ejemplo':'Sample meeting minutes')
 let stream='0.957 0.949 0.925 rg 0 0 595 842 re f\n0.07 0.09 0.13 rg 0 715 595 127 re f\n'
 stream+=pdfText(48,790,26,'O C E A N','F2','1 1 1')+pdfText(48,766,10,'INDUSTRIES  /  OG-001  /  OCEANOS','F1','0.75 0.85 0.95')
 stream+=pdfText(48,733,14,es?'DEMO - NO VINCULANTE':'DEMO - NON-BINDING','F2','0.48 0.87 0.89')
 stream+=pdfText(48,665,24,title,'F2')+pdfText(48,638,11,es?'Documento generado para probar Ocean Gadget.':'Document generated to test Ocean Gadget.')
 stream+='0.12 0.32 0.94 RG 1.6 w 48 617 m 547 617 l S\n'
 if(q){
  stream+=pdfText(48,592,11,es?'Cliente: Empresa Demo (ficticia)':'Client: Demo Company (fictional)','F2')
  stream+=pdfText(48,558,10,es?'CONCEPTO':'DESCRIPTION','F2')+pdfText(430,558,10,'USD','F2')
  const rows=es?[['Diagnóstico de procesos','250.00'],['Configuración de automatización','750.00'],['Capacitación inicial','250.00']]:[['Process assessment','250.00'],['Automation setup','750.00'],['Initial training','250.00']]
  rows.forEach((r,i)=>{const y=530-i*37;stream+='0.82 0.83 0.84 RG .5 w 48 '+(y-12)+' m 547 '+(y-12)+' l S\n';stream+=pdfText(48,y,12,r[0])+pdfText(430,y,12,r[1],'F2')})
  stream+='0.07 0.09 0.13 rg 48 338 499 66 re f\n'
  stream+=pdfText(66,375,12,es?'TOTAL DE EJEMPLO':'SAMPLE TOTAL','F2','1 1 1')+pdfText(365,364,24,'$1,250.00','F2','1 1 1')
  stream+=pdfText(48,304,11,es?'Sin impuestos ni condiciones comerciales reales.':'No real taxes or commercial terms.')
 }else{
  stream+=pdfText(48,585,12,es?'Reunión: Empresa Demo - proyecto de automatización':'Meeting: Demo Company - automation project','F2')
  const rows=es?['00:12  Decisión: enviar una propuesta el viernes.','00:24  Tarea 1: preparar el alcance de la automatización.','00:41  Tarea 2: revisar el flujo con el equipo.']:['00:12  Decision: send a proposal on Friday.','00:24  Task 1: prepare the automation scope.','00:41  Task 2: review the workflow with the team.']
  rows.forEach((r,i)=>{const y=540-i*56;stream+='1 1 1 rg 48 '+(y-18)+' 499 42 re f\n';stream+=pdfText(64,y,12,r)})
  stream+=pdfText(48,320,11,es?'Transcripción sintética; no se grabó una reunión.':'Synthetic transcript; no meeting was recorded.')
 }
 stream+=pdfText(48,116,11,es?'Los datos son ficticios. No es una oferta, factura ni contrato.':'Fictional data. Not an offer, invoice or contract.','F2')
 stream+=pdfText(48,92,10,'oceanindustries.com.co  |  Ocean Gadget Experience')
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>','<< /Length '+Buffer.byteLength(stream,'latin1')+' >>\nstream\n'+stream+'endstream']
 let pdf='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const offsets=[0]
 objects.forEach((o,i)=>{offsets.push(Buffer.byteLength(pdf,'latin1'));pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'})
 const xref=Buffer.byteLength(pdf,'latin1')
 pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n'
 return Buffer.from(pdf,'latin1')
}

export function capabilities(env){
 const common=env.GADGET_DEMO_ENABLED==='1'&&typeof env.GADGET_DEMO_SECRET==='string'&&env.GADGET_DEMO_SECRET.length>=32&&/^[a-z0-9-]{3,40}$/.test(env.GADGET_DEMO_NAMESPACE||'')&&Boolean(env.GADGET_REDIS_URL&&env.GADGET_REDIS_TOKEN)
 return {
  email:Boolean(common&&env.GADGET_DEMO_EMAIL==='1'&&env.GADGET_RESEND_KEY&&env.GADGET_EMAIL_FROM),
  call:Boolean(common&&env.GADGET_DEMO_CALL==='1'&&env.GADGET_TELNYX_KEY&&env.GADGET_VERIFY_PROFILE&&env.ELEVENLABS_API_KEY&&/^phnum_[a-z0-9]+$/.test(env.GADGET_PHONE_NUMBER_ID||''))
 }
}
export function normalizeDestination(kind,value,env={}){
 if(typeof value!=='string'||value.length>160)return null
 const v=value.trim()
 if(kind==='email')return /^[a-z0-9.!#$%&'*+/=?^_~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i.test(v)&&!v.includes('..')?v.toLowerCase():null
 if(kind==='call'){
  const n=v.replace(/[ ()-]/g,'')
  if(!/^\+[1-9]\d{7,14}$/.test(n))return null
  // Explicit supported numbering plans: Colombia mobile and US/Canada NANP. Other countries need review.
  const prefixes=(env.GADGET_CALL_PREFIXES||'+57,+1').split(',').map(x=>x.trim()).filter(x=>/^\+[1-9]\d{0,2}$/.test(x))
  if(!prefixes.some(p=>n.startsWith(p)))return null
  if(n.startsWith('+57')&&!/^\+573\d{9}$/.test(n))return null
  if(n.startsWith('+1')&&!/^\+1[2-9]\d{2}[2-9]\d{6}$/.test(n))return null
  return n
 }
 return null
}
const fail=(status,error)=>({status,json:{ok:false,error}})
const ok=json=>({status:200,json:{ok:true,...json}})
const LIMIT_LUA="for i=1,#KEYS do local n=tonumber(redis.call('GET',KEYS[i]) or '0'); if n>=tonumber(ARGV[(i-1)*2+1]) then return 0 end end; for i=1,#KEYS do local n=redis.call('INCR',KEYS[i]); if n==1 then redis.call('EXPIRE',KEYS[i],tonumber(ARGV[(i-1)*2+2])) end end; return 1"
const safeEqual=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
const validId=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)
async function postJson(fetcher,url,headers,body){
 const r=await fetcher(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal:AbortSignal.timeout(10000),redirect:'error'})
 let data;try{data=await r.json()}catch{throw Error('provider response')}
 if(!r.ok)throw Error('provider rejected')
 return data
}
export async function handleAction(req,env,fetcher=globalThis.fetch){
 if(req.method!=='POST')return fail(405,'method')
 let origin;try{origin=new URL(req.headers.origin)}catch{return fail(403,'origin')}
 if(origin.protocol!=='https:'||origin.host!==req.headers.host)return fail(403,'origin')
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return fail(415,'type')
 if(req.size>2048)return fail(413,'size')
 let b=req.body
 if(typeof b==='string')try{b=JSON.parse(b)}catch{return fail(400,'json')}
 if(!b||typeof b!=='object'||Array.isArray(b)||b.consent!==true||!['email','call'].includes(b.kind)||!LANGS.has(b.lang)||!DOCS.has(b.doc)||!['start','execute'].includes(b.phase))return fail(422,'fields')
 const cap=capabilities(env);if(!cap[b.kind])return fail(503,'disabled')
 const destination=normalizeDestination(b.kind,b.destination,env)
 if(!destination)return fail(422,'destination')
 if(!req.ip)return fail(403,'origin')
 const digest=v=>createHmac('sha256',env.GADGET_DEMO_SECRET).update(v).digest('hex')
 const scope='og-demo:'+env.GADGET_DEMO_NAMESPACE+':'
 const destHash=digest(b.kind+':'+destination)
 const ipHash=digest('ip:'+req.ip)
 const prefix=k=>scope+k
 async function redis(args){
  const data=await postJson(fetcher,env.GADGET_REDIS_URL.replace(/\/$/,''),{Authorization:'Bearer '+env.GADGET_REDIS_TOKEN},args)
  if(data.error||!Object.hasOwn(data,'result'))throw Error('storage')
  return data.result
 }
 const limited=async rows=>Number(await redis(['EVAL',LIMIT_LUA,rows.length,...rows.map(r=>prefix(r[0])),...rows.flatMap(r=>[r[1],r[2]])]))!==1
 const sendEmail=async(to,subject,text,attachment,idempotency)=>{
  const data=await postJson(fetcher,'https://api.resend.com/emails',{Authorization:'Bearer '+env.GADGET_RESEND_KEY,'Idempotency-Key':idempotency},{from:env.GADGET_EMAIL_FROM,to:[to],subject,text,...(attachment?{attachments:[attachment]}:{})})
  if(typeof data.id!=='string'||!data.id)throw Error('email rejected')
 }
 const telnyx=(path,body)=>postJson(fetcher,'https://api.telnyx.com/v2/'+path,{Authorization:'Bearer '+env.GADGET_TELNYX_KEY},body)
 const es=b.lang==='es',zh=b.lang==='zh'
 try{
  if(b.phase==='start'){
   if(await limited([['start:global',30,DAY],['start:ip:'+ipHash,3,600],['start:dest:'+destHash,1,1800]]))return fail(429,'limit')
   const challenge=randomUUID()
   const record={kind:b.kind,doc:b.doc,lang:b.lang,destHash}
   if(b.kind==='email'){
    const code=String(randomInt(100000,1000000));record.codeHash=digest(challenge+':'+code)
    await sendEmail(destination,zh?'Ocean Gadget - 验证码':es?'Ocean Gadget - verificación':'Ocean Gadget - verification',zh?'你的验证码为 '+code+'。十分钟内有效。如果不是你本人申请，请忽略此邮件。':es?'Tu código de verificación es '+code+'. Vence en 10 minutos. Si no lo pediste, ignora este mensaje.':'Your verification code is '+code+'. Expires in 10 minutes. If you did not request it, ignore this message.',null,'og-verify-'+challenge)
   }else{
    const data=await telnyx('verifications/sms',{phone_number:destination,verify_profile_id:env.GADGET_VERIFY_PROFILE,timeout_secs:TTL})
    if(!validId(data.data?.id))throw Error('verification rejected')
    record.verificationId=data.data.id
   }
   if(await redis(['SET',prefix('challenge:'+challenge),JSON.stringify(record),'EX',TTL,'NX'])!=='OK')throw Error('challenge')
   return ok({challenge})
  }
  if(!validId(b.challenge)||typeof b.code!=='string'||!/^\d{4,6}$/.test(b.code))return fail(403,'code')
  const key=prefix('challenge:'+b.challenge),lock=prefix('lock:'+b.challenge)
  const raw=await redis(['GET',key]);if(typeof raw!=='string')return fail(403,'code')
  let record;try{record=JSON.parse(raw)}catch{return fail(403,'code')}
  if(record.kind!==b.kind||record.doc!==b.doc||record.lang!==b.lang||!safeEqual(record.destHash,destHash))return fail(403,'code')
  if(await redis(['SET',lock,'1','NX','EX',45])!=='OK')return fail(429,'busy')
  try{
   if(await limited([['attempt:'+b.challenge,5,TTL],['attempt:ip:'+ipHash,15,600]]))return fail(429,'limit')
   let verified=false
   if(b.kind==='email')verified=safeEqual(record.codeHash,digest(b.challenge+':'+b.code))
   else {
    if(!validId(record.verificationId))return fail(403,'code')
    // Never send the status field: only the verification provider can decide whether the code was correct.
    try{const data=await telnyx('verifications/'+record.verificationId+'/actions/verify',{code:b.code});verified=data.data?.response_code==='accepted'&&data.data.phone_number===destination}catch{return fail(403,'code')}
   }
   if(!verified)return fail(403,'code')
   // Consume before dispatch. A timeout is ambiguous, so never retry automatically.
   if(await redis(['GETDEL',key])!==raw)return fail(403,'code')
   if(await limited([['execute:'+b.kind,20,DAY],['execute:dest:'+destHash,1,DAY]]))return fail(429,'limit')
   if(b.kind==='email'){
    const file='OCEAN-DEMO-'+b.doc+'.pdf'
    await sendEmail(destination,zh?'Ocean Gadget - 示例文件':es?'Ocean Gadget - documento de ejemplo':'Ocean Gadget - sample document',zh?'附件为你申请的虚构示例 PDF，不构成商业报价。':es?'Adjuntamos el PDF ficticio que solicitaste. No constituye oferta comercial.':'Here is the fictional PDF you requested. This is not a commercial offer.',{filename:file,content:makePdf(b.doc,b.lang).toString('base64')},'og-doc-'+b.challenge)
   }else{
    const data=await postJson(fetcher,'https://api.elevenlabs.io/v1/convai/sip-trunk/outbound-call',{'xi-api-key':env.ELEVENLABS_API_KEY},{agent_id:AGENT,agent_phone_number_id:env.GADGET_PHONE_NUMBER_ID,to_number:destination,async:true,conversation_initiation_client_data:{conversation_config_override:{agent:{language:b.lang}}}})
    if(data.success!==true||!data.conversation_id)throw Error('call rejected')
   }
   return ok({status:'accepted'})
  }finally{try{await redis(['DEL',lock])}catch{/* TTL still applies */}}
 }catch{return fail(503,'unavailable')}
}
