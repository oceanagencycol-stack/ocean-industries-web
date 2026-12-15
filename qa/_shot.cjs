const { chromium } = require('playwright')
const [,, url, out, sel, w, h, extra] = process.argv
;(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w,height:+h}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));await p.goto(url,{waitUntil:'load'});await p.waitForTimeout(1500)
for(const s of sel.split(',')){const y=await p.evaluate(s=>{const [q,off]=s.split('@');const e=document.querySelector(q);return e?e.getBoundingClientRect().top+scrollY+(+off||0):null},s);if(y==null){console.log('no',s);continue}await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await p.waitForTimeout(+extra||1500);const f=`${out}-${s.replace(/[^a-z0-9]/gi,'_')}.png`;await p.screenshot({path:f});console.log(f)}
console.log('errores',errs.length,errs.slice(0,3).join(' | '));await b.close()})()
