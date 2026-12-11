import type { Language, Mission } from './gadget-demo'
const STR={
 es:{title:'Prueba con resultado real',pdf:'Descargar cotización PDF de ejemplo',meeting:'Descargar acta PDF de ejemplo',note:'Los documentos son ficticios y no constituyen una oferta comercial.',email:'Correo propio',phone:'Tu número con código de país (+57…)',consent:'Confirmo que este destino me pertenece y solicito esta única acción de demostración.',request:'Enviar código de verificación',verify:'Verificar y ejecutar',code:'Código de verificación',emailAction:'Recibir PDF por correo',callAction:'Recibir llamada real',unavailable:'Correo y llamadas aún no habilitados en esta versión. Puedes descargar el PDF.',loading:'Comprobando disponibilidad…',sent:'Código solicitado. Revisa tu correo o SMS.',accepted:'El proveedor aceptó la solicitud. Esto no confirma entrega ni respuesta.',wrong:'Código incorrecto o vencido. Solicita otro si es necesario.',limit:'Límite de prueba alcanzado. Intenta más tarde.',error:'No se pudo completar la acción. No se reintentará automáticamente.',busy:'Procesando…',langNote:'PDF en español.',privacy:'Solo usamos el destino para verificar y ejecutar la prueba. Consulta la política de privacidad.',restart:'Cambiar destino'},
 en:{title:'Try a real result',pdf:'Download sample quote PDF',meeting:'Download sample meeting PDF',note:'Documents are fictional and are not commercial offers.',email:'Your own email',phone:'Your phone with country code (+1…)',consent:'I confirm this destination is mine and request this one demo action.',request:'Send verification code',verify:'Verify and execute',code:'Verification code',emailAction:'Receive PDF by email',callAction:'Receive a real call',unavailable:'Email and calls are not enabled in this version. You can download the PDF.',loading:'Checking availability…',sent:'Code requested. Check your email or SMS.',accepted:'The provider accepted the request. This does not confirm delivery or answer.',wrong:'Incorrect or expired code. Request another if necessary.',limit:'Demo limit reached. Try later.',error:'Action could not be completed. No automatic retry.',busy:'Processing…',langNote:'PDF in English.',privacy:'We use the destination only to verify and execute this test. See our privacy policy.',restart:'Change destination'},
 zh:{title:'体验真实结果',pdf:'下载示例报价 PDF',meeting:'下载示例会议纪要 PDF',note:'文档为虚构示例，不构成商业报价。',email:'本人电子邮件',phone:'本人电话（含国家代码）',consent:'我确认此联系方式属于本人，并请求本次演示操作。',request:'发送验证码',verify:'验证并执行',code:'验证码',emailAction:'通过邮件接收 PDF',callAction:'接收真实电话',unavailable:'此版本尚未启用邮件和电话。仍可下载 PDF。',loading:'正在检查可用性…',sent:'已请求验证码，请查看邮件或短信。',accepted:'服务商已接受请求，不代表已送达或接通。',wrong:'验证码错误或过期，必要时重新申请。',limit:'已达到演示限额，请稍后重试。',error:'无法完成操作，不会自动重试。',busy:'处理中…',langNote:'PDF 为简体中文。',privacy:'联系方式仅用于验证及执行本次演示。请参阅隐私政策。',restart:'更改联系方式'}
} as const
export function mountGadgetDelivery(lang:Language){
 const s=STR[lang], el=document.createElement('section');el.className='ogx__real';el.hidden=true;el.dataset.ogReal=''
 const h=document.createElement('h4');h.textContent=s.title
 const note=document.createElement('p');note.className='ogx__foot';note.textContent=s.note+' '+s.langNote
 const link=document.createElement('a');link.download='OCEAN-DEMO.pdf';link.dataset.ogPdf=''
 const status=document.createElement('p');status.setAttribute('role','status')
 const form=document.createElement('form');form.hidden=true;form.className='ogx__real'
 const select=document.createElement('select');select.setAttribute('aria-label',s.title)
 const label=document.createElement('label');const labelText=document.createElement('span');const dest=document.createElement('input');dest.required=true;dest.maxLength=160;label.append(labelText,dest)
 const cl=document.createElement('label');const consent=document.createElement('input');consent.type='checkbox';consent.required=true;cl.append(consent,document.createTextNode(s.consent))
 const codeLabel=document.createElement('label');codeLabel.hidden=true;const code=document.createElement('input');code.inputMode='numeric';code.autocomplete='one-time-code';code.maxLength=6;code.pattern='[0-9]{4,6}';codeLabel.append(document.createTextNode(s.code),code)
 const action=document.createElement('button');action.type='submit';action.dataset.primary='';action.textContent=s.request
 const restart=document.createElement('button');restart.type='button';restart.textContent=s.restart;restart.hidden=true
 const privacy=document.createElement('a');privacy.href='/privacidad';privacy.textContent=s.privacy;privacy.className='ogx__foot'
 form.append(select,label,cl,codeLabel,action,restart,privacy)
 el.append(h,note,link,form,status)
 let mission:Mission='home',doc='quote',challenge='',dead=false,loaded=false,busy=false,cap={email:false,call:false},epoch=0,abort:AbortController|undefined
 function clear(){
  epoch++;abort?.abort();abort=undefined;busy=false;challenge='';code.value='';code.required=false;codeLabel.hidden=true;restart.hidden=true;dest.disabled=false;select.disabled=false;action.disabled=false;action.textContent=s.request
  const phone=select.value==='call';dest.type=phone?'tel':'email';dest.autocomplete=phone?'tel':'email';labelText.textContent=phone?s.phone:s.email;dest.placeholder=labelText.textContent
 }
 function configure(){const choices=Object.entries(cap).filter(([k,v])=>v&&(mission!=='voice'||k==='call'));select.replaceChildren(...choices.map(([key])=>{const o=document.createElement('option');o.value=key;o.textContent=key==='call'?s.callAction:s.emailAction;return o}));form.hidden=!choices.length;status.textContent=choices.length?'':mission==='voice'?({es:'Las llamadas reales no están habilitadas en esta versión.',en:'Real calls are not enabled in this version.',zh:'此版本尚未启用真实电话。'})[lang]:s.unavailable;clear()}
 async function availability(){if(loaded||dead)return;loaded=true;status.textContent=s.loading;try{const r=await fetch('/api/gadget-demo',{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();const j=await r.json();if(dead)return;cap={email:j.email===true,call:j.call===true};configure()}catch{if(!dead)status.textContent=s.unavailable}}
 select.addEventListener('change',()=>{dest.value='';consent.checked=false;clear();status.textContent=''})
 restart.addEventListener('click',()=>{dest.value='';consent.checked=false;clear();status.textContent=''})
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(dead||busy||!consent.checked)return
  busy=true;action.disabled=true;status.textContent=s.busy
  const token=epoch, phase=challenge?'execute':'start';abort=new AbortController();const signal=abort.signal
  try{
   const r=await fetch('/api/gadget-demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phase,kind:select.value,destination:dest.value.trim(),consent:true,lang,doc,challenge,code:code.value.trim()}),signal})
   const j=await r.json();if(dead||token!==epoch)return
   if(r.ok&&phase==='start'&&typeof j.challenge==='string'){challenge=j.challenge;dest.disabled=true;select.disabled=true;codeLabel.hidden=false;code.required=true;restart.hidden=false;action.textContent=s.verify;status.textContent=s.sent;code.focus()}
   else if(r.ok&&phase==='execute'&&j.status==='accepted'){clear();dest.value='';consent.checked=false;status.textContent=s.accepted}
   else if(r.status===429){status.textContent=s.limit}
   else if(r.status===403&&phase==='execute'){status.textContent=s.wrong}
   else {status.textContent=s.error;if(phase==='execute'){clear();status.textContent=s.error}}
  }catch{if(!dead&&token===epoch){if(phase==='execute')clear();status.textContent=s.error}}
  finally{if(!dead&&token===epoch){busy=false;action.disabled=false}}
 })
 return {el,setMission(m:Mission,done:boolean){const nextDoc=m==='memory'?'meeting':'quote';const show=done&&(m==='quote'||m==='memory'||m==='voice');if(m!==mission||doc!==nextDoc||!show){clear();dest.value='';consent.checked=false;status.textContent=loaded?(cap.email||cap.call?'':s.unavailable):''}const changed=m!==mission;mission=m;doc=nextDoc;if(changed&&loaded)configure();el.hidden=!show;link.hidden=m==='voice';link.href='/api/gadget-demo?document='+doc+'&lang='+lang;link.download='OCEAN-DEMO-'+doc+'-'+lang+'.pdf';link.textContent=doc==='meeting'?s.meeting:s.pdf;if(show)void availability()},dispose(){dead=true;abort?.abort();dest.value='';code.value=''}}
}
