const { chromium } = require('playwright')
const [,, url, out, w, h] = process.argv
;(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w,height:+h}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));await p.goto(url,{waitUntil:'load'});await p.waitForTimeout(1500)
const H=await p.evaluate(()=>document.documentElement.scrollHeight);let i=0
for(let y=0;y<H;y+=Math.round(+h*0.95)){await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await p.waitForTimeout(900);await p.screenshot({path:`${out}-${String(i++).padStart(2,'0')}.png`})}
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
console.log(out,'frames',i,'overflow',ov,'errores',errs.length,errs.slice(0,2).join(' | '));await b.close()})()
