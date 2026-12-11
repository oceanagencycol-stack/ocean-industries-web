import { drawOceanScreen, screenHit, type ScreenState } from './gadget-screen'
import { BRAND_PATHS } from './gadget-brand'
import type { DeviceView } from './gadget-model'
import type { Language, Mission } from './gadget-demo'
type Options={lang:Language;onSelect:(m:Mission)=>void;onAction:()=>void;onReject:()=>void;onDelivery:()=>void}
export function mountFlatDevice(host:HTMLElement,opts:Options):DeviceView{
 const shell=document.createElement('div');shell.className='ogx__flat'
 const canvas=document.createElement('canvas');canvas.width=canvas.height=932;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','OceanOS');shell.append(canvas);host.append(shell)
 const ctx=canvas.getContext('2d');if(!ctx){shell.remove();throw Error('canvas unavailable')}
 let state:ScreenState|undefined
 canvas.addEventListener('click',e=>{if(!state)return;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const a=screenHit((e.clientX-r.left)/r.width*932,(e.clientY-r.top)/r.height*932,state);if(a?.kind==='mission')opts.onSelect(a.mission);else if(a?.kind==='advance')opts.onAction();else if(a?.kind==='reject')opts.onReject();else if(a?.kind==='delivery')opts.onDelivery()})
 return {update(s){state=s;drawOceanScreen(ctx,s,opts.lang,BRAND_PATHS)},view(){},zoom(){},dispose(){shell.remove()}}
}
