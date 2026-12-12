/** Compact LAB: preserve mounted demos and their state; no-JS retains the full list. */
export function mountEditorialLab():void {
 const root=document.getElementById('lab')
 const nav=root?.querySelector<HTMLElement>('[data-lab-switch]')
 if(!root||!nav)return
 const links=[...nav.querySelectorAll<HTMLAnchorElement>('a[href^="#demo-"]')]
 const panels=[...root.querySelectorAll<HTMLElement>('[data-bench][id]')]
 if(links.length!==panels.length||panels.length!==5)return
 const valid=(hash:string)=>panels.some(p=>'#'+p.id===hash)
 const fromHistory=()=>valid(location.hash)?location.hash:links[0].hash
 function select(hash:string){
  if(!valid(hash))return false
  for(const p of panels){const active='#'+p.id===hash;p.hidden=!active;if(active)p.classList.add('is-placed')}
  for(const a of links){if(a.hash===hash)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}
  return true
 }
 root.classList.add('lab--compact')
 select(fromHistory())
 // Hidden panels alter document height; restore direct anchors after the compact layout exists.
 if(valid(location.hash))requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'start',behavior:'instant'}))
 nav.addEventListener('click',e=>{
  const a=(e.target as Element).closest<HTMLAnchorElement>('a[href^="#demo-"]')
  if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  if(select(a.hash)&&location.hash!==a.hash)history.pushState(history.state,'',a.hash)
  a.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 })
 // Direct links from the portfolio, language switching and browser history.
 document.addEventListener('click',e=>{
  const a=(e.target as Element).closest<HTMLAnchorElement>('a[href^="#demo-"]')
  if(a&&!nav.contains(a)&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)select(a.hash)
 },true)
 addEventListener('hashchange',()=>{if(select(location.hash)){document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'start',behavior:'instant'})}})
 addEventListener('popstate',()=>{if(valid(location.hash)||!location.hash||location.hash==='#lab')select(fromHistory())})
}
