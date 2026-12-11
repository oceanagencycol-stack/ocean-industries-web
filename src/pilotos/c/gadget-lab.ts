import { LANG } from './i18n'
import { advance, initial, intent, missions, steps, words, type Mission, type DemoState } from './gadget-demo'
import type { DeviceView } from './gadget-model'
import { mountGadgetDelivery } from './gadget-delivery'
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
 const audioLabel=document.createElement('p');audioLabel.textContent=w.voiceSample
 const audio=document.createElement('audio');audio.className='ogx__audio';audio.controls=true;audio.preload='none';audio.setAttribute('aria-label',w.audio);audio.src=LANG==='en'?'/v17/demo/miami-hvac-en.m4a':'/v17/demo/cartagena-hotel.m4a';audioBox.append(audioLabel,audio)
 let model:DeviceView|undefined
 let state:DemoState=initial()
 let disposed=false
 const delivery=mountGadgetDelivery(LANG)
 const caption=figure.querySelector('figcaption')
 const oldCaption=caption?.textContent || ''
 const oldLabel=figure.getAttribute('aria-label') || ''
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
 function choose(m:Mission){state=initial(m);audio.pause();render()}
 function render(){
  const i=missions.indexOf(state.mission)
  sbtn.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  status.textContent=w[state.status]
  main.textContent=state.status==='ready'?w.start:state.status==='pending'?w.approve:w.next
  main.disabled=state.status==='done'||state.status==='cancelled'
  cancel.disabled=state.status==='ready'||state.status==='done'||state.status==='cancelled'
  roadmap.hidden=state.mission!=='memory'
  audioBox.hidden=state.mission!=='voice'
  const rows=steps(LANG,state.mission)
  log.replaceChildren(...rows.map((line,j)=>{const li=document.createElement('li');li.textContent=line;if(state.status!=='cancelled'&&(j<state.step||(state.status==='done'&&j===state.step)))li.dataset.done='';else if(j===state.step)li.dataset.current='';return li}))
  external.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  model?.update({title:w.names[i],rows,step:state.step,status:state.status,statusLabel:w[state.status],demo:w.demo,mission:state.mission,primary:main.textContent||w.next,reject:w.cancel,delivery:({es:'Ver resultado',en:'View result',zh:'查看结果'})[LANG]})
  delivery.setMission(state.mission,state.status==='done')
  if(state.status==='done'&&['quote','voice','memory'].includes(state.mission)) controls.open=true
 }
 const close=btn(w.close,()=>{disposed=true;audio.pause();delivery.dispose();model?.dispose();controls.remove();memory.remove();og.classList.remove('og--live');external.forEach((b,i)=>b.removeEventListener('click',externalListeners[i]));if(caption)caption.textContent=oldCaption;figure.setAttribute('aria-label',oldLabel);root.remove();fallback.hidden=false;launch.hidden=false;launch.disabled=false;launch.focus()},views)
 close.textContent=({es:'Dibujo',en:'Drawing',zh:'示意图'})[LANG];close.title=w.close;close.setAttribute('aria-label',w.close)
 const front=btn(w.front,()=>model?.view('front'),views)
 const back=btn(w.back,()=>model?.view('back'),views)
 const rv=btn('↻',()=>model?.view('reset'),views);rv.title=w.resetView;rv.setAttribute('aria-label',w.resetView)
 const zi=btn('+',()=>model?.zoom(1),views),zo=btn('−',()=>model?.zoom(-1),views);zi.title=w.zoomIn;zi.setAttribute('aria-label',w.zoomIn);zo.title=w.zoomOut;zo.setAttribute('aria-label',w.zoomOut)
 ;[rv,zi,zo].forEach(b=>b.classList.add('ogx__icon'))
 views.append(close)
 const reveal=btn(({es:'Controles',en:'Controls',zh:'控制'})[LANG],()=>{controls.open=!controls.open;if(controls.open){summary.scrollIntoView({block:'nearest'});summary.focus({preventScroll:true})}},views)
 reveal.setAttribute('aria-label',summary.textContent||'')
 // Closing must remain possible without WebGL.
 views.hidden=false;[front,back,rv,zi,zo].forEach(b=>b.hidden=true)
 panel.append(tag,title,scenario,form,hint,status,log,actions,roadmap,audioBox,safety,delivery.el)
 root.append(stage,help,views,local);figure.insertBefore(root,caption);og.append(controls);og.classList.add('og--live');launch.hidden=true;if(manual)close.focus();render()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const save=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData
 const failed=()=>{if(disposed)return;model?.dispose();model=undefined;stage.hidden=true;stage.querySelectorAll('canvas').forEach(c=>c.remove());fallback.hidden=false;[front,back,rv,zi,zo].forEach(b=>b.hidden=true);local.textContent=w.fallback+' '+w.local;help.hidden=true;controls.open=true}
 if(save){failed();return}
 import('./gadget-model').then(({createDeviceView})=>{
  if(disposed)return
  stage.hidden=false
  try{model=createDeviceView(stage,{reduced,lang:LANG,help:w.drag,onSelect:m=>choose(m),onAction:()=>{if(!main.disabled)main.click()},onReject:()=>{if(!cancel.disabled)cancel.click()},onDelivery:()=>{if(!delivery.el.hidden){controls.open=true;delivery.el.scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'});delivery.el.querySelector<HTMLElement>('a:not([hidden]),button:not([disabled])')?.focus({preventScroll:true})}},onFailure:failed});fallback.hidden=true;[front,back,rv,zi,zo].forEach(b=>b.hidden=false);render()}catch{failed()}
 }).catch(failed)
}
