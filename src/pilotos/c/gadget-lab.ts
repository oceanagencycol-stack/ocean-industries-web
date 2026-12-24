import { LANG } from './i18n'
import { lite } from '../../v20/quieto'
import { advance, initial, intent, missions, steps, words, type Mission, type DemoState } from './gadget-demo'
import type { DeviceView } from './gadget-model'
import { mountGadgetDelivery } from './gadget-delivery'
import { mountFlatDevice } from './gadget-flat'
const w=words[LANG]
export function mountGadgetLab(figure:HTMLElement, fallback:HTMLElement, launch:HTMLButtonElement,manual=false):void{
 if(figure.querySelector('.ogx'))return
 const root=document.createElement('section');root.className='ogx';root.setAttribute('aria-label',w.title)
 const stage=document.createElement('div');stage.className='ogx__stage';stage.hidden=true
 const mark=document.createElement('span');mark.className='ogx__label';mark.textContent=w.label;stage.append(mark)
 const views=document.createElement('div');views.className='ogx__views';views.hidden=true
 const panel=document.createElement('div');panel.className='ogx__panel'
 const og=figure.closest<HTMLElement>('[data-og]')!
 const controls=document.createElement('details');controls.className='ogx__details';controls.dataset.ogDetails=''
 const summary=document.createElement('summary');summary.textContent=({es:'Controles y resultados de la prueba',en:'Test controls and results',zh:'测试控制与结果'})[LANG];controls.append(summary,panel)
 const help=document.createElement('p');help.className='ogx__hint';help.textContent=w.drag
 const title=document.createElement('h4');title.textContent=w.title
 const tag=document.createElement('p');tag.className='ogx__tag';tag.textContent=w.demo
 const local=document.createElement('p');local.className='ogx__foot';local.textContent=w.local
 const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite')
 const scenario=document.createElement('div');scenario.className='ogx__scenarios'
 const actions=document.createElement('div');actions.className='ogx__actions'
 const log=document.createElement('ol');log.className='ogx__log'
 const form=document.createElement('form');form.className='ogx__cmd'
 const input=document.createElement('input');input.placeholder=w.cmd;input.setAttribute('aria-label',w.cmd);input.maxLength=120;input.autocomplete='off'
 const hint=document.createElement('p');hint.className='ogx__foot';hint.textContent=w.hint
 const safety=document.createElement('p');safety.className='ogx__foot';safety.textContent=w.safe
 const roadmap=document.createElement('p');roadmap.className='ogx__foot';roadmap.hidden=true;roadmap.textContent=w.roadmap
 const audioBox=document.createElement('div');audioBox.hidden=true
 const audioLabel=document.createElement('p');audioLabel.textContent=({es:'Escucha la respuesta de prueba con la voz de tu dispositivo (no es una llamada).',en:'Hear the sample response using your device voice (not a call).',zh:'使用设备语音收听示例回复（非电话通话）。'})[LANG]
 const audioStatus=document.createElement('p');audioStatus.setAttribute('role','status')
 const speak=document.createElement('button');speak.type='button';speak.textContent=({es:'Escuchar respuesta',en:'Hear response',zh:'收听回复'})[LANG]
 let utterance:SpeechSynthesisUtterance|undefined
 const stopVoice=()=>{if(utterance){speechSynthesis.cancel();utterance=undefined}}
 speak.addEventListener('click',()=>{if(!('speechSynthesis' in window)){audioStatus.textContent=({es:'Audio no disponible en este navegador.',en:'Audio is unavailable in this browser.',zh:'此浏览器不支持语音。'})[LANG];return}stopVoice();const u=new SpeechSynthesisUtterance(({es:'Soy Ocean. Tienes dos tareas abiertas. Puedo ayudarte a preparar una cotización y hacer seguimiento.',en:'I am Ocean. You have two open tasks. I can help you prepare a quote and follow up.',zh:'我是 Ocean。你有两项待办任务。我可以帮助你准备报价并跟进。'})[LANG]);u.lang=({es:'es-CO',en:'en-US',zh:'zh-CN'})[LANG];utterance=u;u.onerror=()=>{if(utterance===u)audioStatus.textContent=({es:'No se pudo reproducir la voz.',en:'Voice could not be played.',zh:'无法播放语音。'})[LANG]};speechSynthesis.speak(u)});audioBox.append(audioLabel,speak,audioStatus)
 let model:DeviceView|undefined
 const initialIndex=Number(fallback.dataset.mode||0)
 let state:DemoState=initial(missions[initialIndex]||'home')
 let modelObserver:IntersectionObserver|undefined
 let disposed=false
 const delivery=mountGadgetDelivery(LANG)
 const caption=figure.querySelector('figcaption')
 const oldCaption=caption?.textContent || ''
 const oldLabel=figure.getAttribute('aria-label') || ''
 const intro=document.createElement('div');intro.className='ogx__quick'
 const quickLabel=document.createElement('p');quickLabel.className='ogx__quicklabel';quickLabel.setAttribute('role','status')
 const quick=document.createElement('button');quick.type='button';quick.className='ogx__quickaction';quick.dataset.ogQuick='';intro.append(quickLabel,quick);og.querySelector('.og__modes')?.after(intro)
 const external=[...og.querySelectorAll<HTMLButtonElement>('.og__modes button[data-mode]')]
 const memory=document.createElement('button');memory.type='button';memory.textContent=w.names[4];memory.dataset.ogMemory='';external[0]?.parentElement?.append(memory);external.push(memory)
 const externalListeners=external.map((b,i)=>{const fn=()=>{choose(missions[i]);model?.view('front')};b.addEventListener('click',fn);return fn})
 if(caption)caption.textContent=w.local
 figure.setAttribute('aria-label',w.title)
 const btn=(label:string,fn:()=>void,parent:HTMLElement)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);parent.append(b);return b}
 const sbtn=missions.map((m,i)=>{const b=btn(w.names[i],()=>choose(m),scenario);b.dataset.mission=m;return b})
 const main=btn(w.start,()=>{state=advance(state,LANG,state.status==='pending');render()},actions);main.dataset.primary='';main.dataset.advance=''
 const cancel=btn(w.cancel,()=>{state={...state,status:'cancelled'};render()},actions);cancel.dataset.cancel=''
 const reset=btn(w.reset,()=>{state=initial(state.mission);render()},actions);reset.dataset.reset=''
 const send=document.createElement('button');send.type='submit';send.textContent=w.send;form.append(input,send)
 form.addEventListener('submit',e=>{e.preventDefault();const m=intent(input.value);input.value='';if(m){choose(m);state=advance(state,LANG);render()}else status.textContent=w.invalid})
 function choose(m:Mission){state=initial(m);stopVoice();render()}
 quick.addEventListener('click',()=>{if(state.status==='done'||state.status==='cancelled'){if(!delivery.el.hidden){controls.open=true;delivery.el.scrollIntoView({block:'nearest'});delivery.el.querySelector<HTMLElement>('a:not([hidden]),button:not([disabled])')?.focus({preventScroll:true})}else{state=initial(state.mission);render()}}else main.click()})
 function render(){
  const i=missions.indexOf(state.mission)
  sbtn.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  status.textContent=w[state.status]
  quickLabel.textContent=w.names[i]+' · '+w[state.status]
  quick.textContent=state.status==='done'&&['quote','voice','memory'].includes(state.mission)?({es:'Ver resultado',en:'View result',zh:'查看结果'})[LANG]:state.status==='done'||state.status==='cancelled'?w.reset:state.status==='ready'?w.start:state.status==='pending'?w.approve:w.next
  main.textContent=state.status==='ready'?w.start:state.status==='pending'?w.approve:w.next
  main.disabled=state.status==='done'||state.status==='cancelled'
  cancel.disabled=state.status==='ready'||state.status==='done'||state.status==='cancelled'
  roadmap.hidden=state.mission!=='memory'
  audioBox.hidden=state.mission!=='voice'
  const rows=steps(LANG,state.mission)
  if(!fallback.hidden){fallback.dataset.mode=String(i);const ft=fallback.querySelector('[data-dev-title]');if(ft)ft.textContent=w.names[i];const fr=fallback.querySelector('[data-dev-rows]');if(fr)fr.replaceChildren(...rows.slice(0,3).map(s=>Object.assign(document.createElement('li'),{textContent:s})))}
  log.replaceChildren(...rows.map((line,j)=>{const li=document.createElement('li');li.textContent=line;if(state.status!=='cancelled'&&(j<state.step||(state.status==='done'&&j===state.step)))li.dataset.done='';else if(j===state.step)li.dataset.current='';return li}))
  external.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  model?.update({title:w.names[i],rows,step:state.step,status:state.status,statusLabel:w[state.status],demo:w.demo,mission:state.mission,primary:main.textContent||w.next,reject:w.cancel,delivery:({es:'Ver resultado',en:'View result',zh:'查看结果'})[LANG]})
  delivery.setMission(state.mission,state.status==='done')
  if(state.status==='done'&&['quote','voice','memory'].includes(state.mission)) controls.open=true
 }
 const close=btn(w.close,()=>{disposed=true;modelObserver?.disconnect();stopVoice();delivery.dispose();model?.dispose();controls.remove();memory.remove();intro.remove();og.classList.remove('og--live');external.forEach((b,i)=>b.removeEventListener('click',externalListeners[i]));if(caption)caption.textContent=oldCaption;figure.setAttribute('aria-label',oldLabel);root.remove();fallback.hidden=false;launch.hidden=false;launch.disabled=false;external[0]?.click();launch.focus()},views)
 close.textContent=({es:'Vista básica',en:'Basic view',zh:'基本视图'})[LANG];close.title=close.textContent;close.setAttribute('aria-label',close.textContent)
 const front=btn(w.front,()=>model?.view('front'),views)
 const back=btn(w.back,()=>model?.view('back'),views)
 const rv=btn('↻',()=>model?.view('reset'),views);rv.title=w.resetView;rv.setAttribute('aria-label',w.resetView)
 const zi=btn('+',()=>model?.zoom(1),views),zo=btn('−',()=>model?.zoom(-1),views);zi.title=w.zoomIn;zi.setAttribute('aria-label',w.zoomIn);zo.title=w.zoomOut;zo.setAttribute('aria-label',w.zoomOut)
 const vectorIcon=(button:HTMLButtonElement,pathData:string)=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
  const path=document.createElementNS('http://www.w3.org/2000/svg','path')
  path.setAttribute('d',pathData);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round')
  svg.append(path);button.replaceChildren(svg);button.classList.add('ogx__icon')
 }
 vectorIcon(rv,'M3 11a9 9 0 1 1 2.6 6.4 M3 4v7h7')
 vectorIcon(zi,'M12 5v14M5 12h14')
 vectorIcon(zo,'M5 12h14')
 views.append(close)
 const reveal=btn(({es:'Controles',en:'Controls',zh:'控制'})[LANG],()=>{controls.open=!controls.open;if(controls.open){summary.scrollIntoView({block:'nearest'});summary.focus({preventScroll:true})}},views)
 reveal.setAttribute('aria-label',summary.textContent||'')
 // Closing must remain possible without WebGL.
 views.hidden=false;[front,back,rv,zi,zo].forEach(b=>b.hidden=true)
 panel.append(tag,title,scenario,form,hint,status,log,actions,roadmap,audioBox,safety,delivery.el)
 root.append(stage,help,views,local);figure.insertBefore(root,caption);og.append(controls);og.classList.add('og--live');launch.hidden=true;if(manual)close.focus();render()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const connection=(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection
 const save=connection?.saveData||/^(slow-2g|2g)$/.test(connection?.effectiveType||'')
 const options={lang:LANG,onSelect:(m:Mission)=>choose(m),onAction:()=>{if(!main.disabled)main.click()},onReject:()=>{if(!cancel.disabled)cancel.click()},onDelivery:()=>{if(!delivery.el.hidden){controls.open=true;delivery.el.scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'});delivery.el.querySelector<HTMLElement>('a:not([hidden]),button:not([disabled])')?.focus({preventScroll:true})}}}
 const flat=()=>{
  if(disposed)return
  model?.dispose();model=undefined
  stage.querySelectorAll('canvas,.ogx__flat').forEach(c=>c.remove())
  ;[front,back,rv,zi,zo].forEach(b=>b.hidden=true)
  try{stage.hidden=false;model=mountFlatDevice(stage,options);fallback.hidden=true;help.hidden=false;help.textContent=({es:'Toca la pantalla · vista 2D',en:'Tap the screen · 2D view',zh:'触摸屏幕 · 二维视图'})[LANG];local.textContent=w.local;render()}
  catch{stage.hidden=true;fallback.hidden=false;local.textContent=w.fallback+' '+w.local;help.hidden=true;controls.open=true}
 }
 // A circular, interactive 2D view is available while the 3D chunk loads.
 flat()
 const opt3d=btn(({es:'Activar vista 3D',en:'Enable 3D view',zh:'启用三维视图'})[LANG],()=>{opt3d.disabled=true;upgrade()},views)
 opt3d.hidden=!(lite||save||reduced)
 const upgrade=()=>{if(disposed)return;modelObserver?.disconnect();void import('./gadget-model').then(({createDeviceView})=>{
  if(disposed)return
  const previous=model
  let next:DeviceView|undefined
  try{
   stage.hidden=false
   next=createDeviceView(stage,{...options,reduced,help:w.drag,onFailure:()=>{flat();opt3d.disabled=false;opt3d.hidden=false}})
   model=next;render()
   previous?.dispose()
   opt3d.hidden=true
   fallback.hidden=true;help.hidden=false;help.textContent=w.drag
   ;[front,back,rv,zi,zo].forEach(b=>b.hidden=false)
  }catch{next?.dispose();model=previous;flat();opt3d.disabled=false;opt3d.hidden=false}
 }).catch(()=>{opt3d.disabled=false;opt3d.hidden=false})}
 if(lite||save||reduced)return
 if(manual||!('IntersectionObserver' in window)){upgrade();return}
 modelObserver=new IntersectionObserver(([entry])=>{if(entry.isIntersecting)upgrade()},{rootMargin:'120px 0px'})
 modelObserver.observe(figure)
}
