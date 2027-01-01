import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {anchas,obrasHtml} from '../src/pilotos/c/build/obras.ts'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const html=read('index.html')
test('editorial order is semantic and has one instance of every section',()=>{
 const sections=[...html.matchAll(/<section class="([^"]+)"[^>]*>/g)].map(x=>x[1])
 assert.deepEqual(sections,['hero','prods','call','canales','lab','arch','inno','team','close'])
})
test('local links point to unique IDs and every demo is directly accessible',()=>{
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1])
 assert.equal(ids.length,new Set(ids).size)
 for(const id of ['faro','business-os','demo-wa','demo-crm','demo-quote','demo-doc','demo-flow','canales','innovacion'])assert.ok(ids.includes(id),id)
 for(const m of html.matchAll(/class="editorial-link" href="#([^"]+)"|class="editorial-index"[^>]*>[\s\S]*?<\/nav>/g)){if(m[1])assert.ok(ids.includes(m[1]));else for(const a of m[0].matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(a[1]))}
})
test('history remains available after interactive gadget and demo claims stay explicit',()=>{
 assert.ok(html.indexOf('data-og')<html.indexOf('class="editorial-history"'))
 assert.match(html,/Demo ficticia · voces OCEAN \+ IA/)
 assert.match(html,/Demo con datos de ejemplo/)
 assert.doesNotMatch(html,/Imagen ilustrativa creada con IA|Película creada con IA/)
})
test('editorial translation keys exist in both additional languages',()=>{
 const d=JSON.parse(read('content/v17/i18n/pagina.json'))
 for(const k of ['Explorar soluciones','Dos sistemas.','Una operación conectada.','Proyectos seleccionados','OCEAN · IA','Demo ficticia · voces OCEAN + IA','Nueve versiones en cuatro días','Controles de la llamada'])for(const lang of ['en','zh'])assert.ok(d[lang][k],lang+': '+k)
})

test('portfolio gallery is default and immersive map remains optional',()=>{assert.match(html,/data-arch-mode="grid" aria-pressed="true"/);assert.match(html,/data-arch-mode="map" aria-pressed="false"/);assert.match(read('src/pilotos/c/arch.ts'),/let mapMode = !switcher/);assert.match(html,/class="editorial-mobile-nav"/)})

test('compact lab preserves all five working panels and direct links',()=>{
 assert.equal([...html.matchAll(/data-bench="(?:wa|crm|quote|doc|flow)" id="demo-/g)].length,5)
 assert.match(html,/data-lab-switch/)
 assert.match(read('src/pilotos/c/editorial-lab.ts'),/p\.hidden=!active/)
 assert.match(read('src/pilotos/c/main.ts'),/mountEditorialLab\(\)/)
})
test('innovation has one primary product heading and no repeated workshop block',()=>{
 assert.match(html,/id="inno-h" class="og__h">Ocean Gadget/)
 assert.doesNotMatch(html,/<div class="shop">/)
 assert.equal([...html.matchAll(/id="inno-h"/g)].length,1)
})
test('gallery fills every row whatever the number of works, and only approved ones reach the page',()=>{
 for(let total=2;total<=13;total++){
  const ancha=anchas(total);let fila=0
  for(let n=1;n<=total;n++){fila+=ancha(n)?3:2;assert.ok(fila<=6,`${total} obras: la fila se pasa en la ${n}`);if(fila===6)fila=0}
  assert.equal(fila,0,`${total} obras: queda una fila coja`)
 }
 const si=JSON.parse(read('content/v17/obras.json')).islas.filter(o=>o.aprobado==='si').map(o=>o.id)
 assert.deepEqual([...obrasHtml(fileURLToPath(new URL('..',import.meta.url))).matchAll(/data-isle="([^"]+)"/g)].map(x=>x[1]),[...si,'casa'])
 assert.match(read('src/pilotos/c/editorial.css'),/\.isle\[hidden\]\{display:none!important\}/)
})

test('document print remains isolated and selected channel remains under visitor control',()=>{const css=read('src/pilotos/c/editorial.css');assert.match(css,/bench:not\(\[data-bench='doc'\]\)\{display:none!important\}/);assert.doesNotMatch(read('src/pilotos/c/canales.ts'),/sel = \(sel \+ 1\)/);assert.doesNotMatch(read('src/pilotos/c/flow.ts'),/if \(reduced\) ok.click\(\)/)})

test('LAB history and language changes preserve access to selected demo; approval restarts cleanly',()=>{
 const lab=read('src/pilotos/c/editorial-lab.ts'),main=read('src/pilotos/c/main.ts'),flow=read('src/pilotos/c/flow.ts')
 assert.match(lab,/select\(fromHistory\(\)\)/)
 assert.match(main,/here === 'lab' && activeLab/)
 assert.match(flow,/releaseApproval\?\.\(\)/)
 assert.match(flow,/human\.addEventListener\('change', draw\)/)
 assert.doesNotMatch(flow,/if \(reduced\) ok.click\(\)/)
})

test('team adds two approved members and all new roles are localized',()=>{
 const crew=html.match(/<ul class="crew__list">[\s\S]*?<\/ul>/)[0]
 assert.equal([...crew.matchAll(/data-aprobado="si"/g)].length,8)
 assert.match(crew,/Mary Meza/);assert.match(crew,/Adriana/)
 const d=JSON.parse(read('content/v17/i18n/pagina.json'))
 for(const k of ['Jefa comercial y abogada · futura CEO','Editora · diseño y producción'])for(const l of ['en','zh'])assert.ok(d[l][k])
})
test('el gadget se entiende sin JS: foto, textos, seis capas y las cinco tareas están en la página',()=>{
 const g=html.slice(html.indexOf('data-og>'),html.indexOf('class="editorial-history"'))
 assert.match(g,/class="og__foto"[^>]*loading="lazy"[^>]*alt="[^"]{40,}"/)
 assert.equal([...g.matchAll(/data-capa/g)].length,6);assert.equal([...g.matchAll(/data-mode="\d"/g)].length,5)
 // se dice qué es prototipo, qué es diseño y qué se hizo con IA
 assert.match(g,/Prototipo en desarrollo · carcasa conceptual/);assert.match(g,/Escenas conceptuales creadas con IA/)
 const d=JSON.parse(read('content/v17/i18n/pagina.json'))
 for(const k of ['Prototipo en desarrollo · carcasa conceptual','Escenas conceptuales creadas con IA.','Pídele algo.','Por dentro.'])for(const l of ['en','zh'])assert.ok(d[l][k],l+': '+k)
})
test('la película del gadget no pesa en la entrada ni retiene el scroll en el teléfono',()=>{
 const inno=read('src/pilotos/c/inno.ts'),g=read('src/v19/gadget/gadget.ts'),css=read('src/v19/gadget/gadget.css')
 assert.match(inno,/import\('\.\.\/\.\.\/v19\/gadget\/gadget'\)/);assert.doesNotMatch(inno,/from '\.\.\/\.\.\/v19\/gadget\/gadget'/)
 // el recorrido fijo es solo para puntero fino, ventana ancha y sin pedido de quietud
 for(const f of [inno,g])assert.match(f,/hover: hover\) and \(pointer: fine\)/)
 assert.match(inno,/!calm && matchMedia/);assert.match(g,/let sinCine = calm/);assert.match(g,/if \(calm\) return acaba\(\)/)
 assert.match(css,/\.og--cine \.og__escena \{[^}]*position: sticky/);{
  // con el celular acostado el aparato acompaña a la prueba, sin alargar la sección: es lo único fijo fuera del recorrido
  const antes=css.slice(0,css.indexOf('/* ---- el recorrido con el scroll')),acostado=antes.indexOf('@media (orientation: landscape) and (max-height: 540px) and (max-width: 999px)')
  assert.ok(acostado>0);assert.doesNotMatch(antes.slice(0,acostado),/position: sticky/);assert.equal(antes.slice(acostado).match(/position: sticky/g).length,1)
 }
 // fuera de la vista no se piden cuadros ni queda memoria tomada; si el formato no se entiende, queda la versión quieta
 assert.match(g,/loop\.hold\('gadget', false\)/);assert.match(g,/cuadros\?\.soltar\(\)/);assert.match(g,/sinCine = true/)
 // quieto no gasta: la escena no retiene el bucle, y los adornos que no se ven se detienen
 assert.match(g,/loop\.hold\('gadget', !document\.hidden && \(mueve \|\| !falta\)\)/);assert.match(read('src/pilotos/c/main.ts'),/porTurnos\(\[[^\]]*iniciarLejos\]\)/);assert.match(read('src/v18/pulido.css'),/\.is-lejos::after \{\s*animation-play-state: paused !important/)
 // lo que hace la pantalla también se hace escribiendo y con botones de verdad, y la respuesta se anuncia
 const v=read('src/v19/gadget/vivo.ts')
 assert.match(v,/dice\.setAttribute\('role', 'status'\)/);assert.match(v,/forma\.addEventListener\('submit'/);assert.match(v,/b\.addEventListener\('click', \(\) => toca\(id, 'texto'\)\)/)
 // el micrófono solo se abre con un toque, y se apaga si la persona se va; lo que dice no va a la medición
 assert.match(read('vercel.json'),/microphone=\(self\)/);assert.match(v,/visibilitychange', \(\) => \{\s*if \(document\.hidden\) \(abriendo\(\) \|\| habla\.hablando\) && \(corta\(\)/);assert.match(v,/if \(!si && \(abriendo\(\) \|\| habla\.hablando\)\)/)
 for(const [,datos] of v.matchAll(/track\('[a-z_]+', (\{[^\n]*\})\)/g))assert.doesNotMatch(datos,/frase|texto\b|cliente|\bque\b|parcial/,datos)
})
test('Faro CTA opens the voice demonstration, not Business OS',()=>{
 const faro=html.slice(html.indexOf('id="faro"'),html.indexOf('id="business-os"'))
 assert.match(faro,/class="editorial-link" href="#llamada" data-play/)
})

test('la portada ofrece su versión en español y el salto al contenido',()=>{
 assert.match(html,/href="\?lang=es"|href="\/\?lang=es"/)
 assert.match(html,/href="#contenido"/)
})
test('locale preferences honor explicit Spanish and exclude rejected languages',async()=>{
 const {fromAcceptLanguage,default:middleware}=await import('../middleware.js')
 assert.equal(fromAcceptLanguage('en;q=0,es;q=0.5'),'es')
 assert.equal(fromAcceptLanguage('zh;q=0,en;q=0'),null)
 assert.equal(fromAcceptLanguage('esoteric,en;q=0.5'),'en')
 const req=new Request('https://example.com/?lang=es',{headers:{'accept-language':'en-US'}})
 assert.equal(middleware(req),undefined)
 const auto=middleware(new Request('https://example.com/',{headers:{'accept-language':'en-US'}}))
 assert.equal(auto.status,307);assert.equal(new URL(auto.headers.get('location')).pathname,'/en')
})


test('Faro offers visible localized play controls and one gesture-driven audio state',()=>{
 const call=read('src/pilotos/comun/call.ts'),css=read('src/pilotos/c/editorial.css')
 assert.match(html,/class="call__primary" data-call-toggle data-call-start/)
 assert.match(html,/class="call__phonehit" data-call-toggle/)
 assert.match(html,/class="call__feedback" data-call-feedback role="status"/)
 assert.match(call,/await audio.play\(\)/)
 assert.doesNotMatch(call,/audio.muted = true/)
 assert.match(call,/loop.hold\('faro-audio', playing && !compactMode\)/)
 assert.match(call,/request !== playRequest/)
 assert.match(css,/prefers-reduced-motion:reduce/)
 const d=JSON.parse(read('content/v17/i18n/pagina.json'))
 for(const l of ['en','zh'])for(const k of ['Escuchar demo','Toca para iniciar','Activa el sonido y sigue la conversación automáticamente.'])assert.ok(d[l][k])
})

test('mobile experience uses native audio time updates, with fail-open introduction',()=>{const call=read('src/pilotos/comun/call.ts'),intro=read('src/pilotos/c/intro.ts');assert.match(html,/Saltar esta sección/);assert.match(call,/if\(compactMode\)audio.addEventListener\('timeupdate'/);assert.match(call,/10000/);assert.match(intro,/watchdog=window.setTimeout/);assert.match(intro,/video.addEventListener\('waiting'/);assert.match(read('src/pilotos/c/editorial.css'),/html.lite .draw\{display:none!important\}/)})
test('intro never waits on cosmetic animation to unlock scroll',()=>{const intro=read('src/pilotos/c/intro.ts'),open=intro.slice(intro.indexOf('function open(skipped'),intro.indexOf("el.querySelector('[data-intro-skip]')"));assert.ok(open.indexOf('lockScroll(false)')<open.indexOf('sheet?.animate'));assert.match(open,/if\(skipped\)\{finish\(\);return\}/);assert.match(open,/cleanupTimer=window.setTimeout\(finish,1900\)/)})

test('Faro entry requires a choice without trapping page scroll',()=>{const call=read('src/pilotos/comun/call.ts'),css=read('src/pilotos/c/editorial.css');assert.match(html,/data-call-gate/);assert.match(html,/Elige cómo continuar/);assert.match(html,/Saltar esta sección/);assert.match(call,/gate && !entered/);assert.match(call,/if\(!gate\)audio.src=audioSource/);assert.match(call,/if\(gate&&!entered\)setEntered\(true\)/);assert.match(call,/setEntered\(false\)/);assert.match(css,/data-call-choice='entered'/);assert.doesNotMatch(call,/lockScroll\(/);const d=JSON.parse(read('content/v17/i18n/pagina.json'));for(const l of ['en','zh'])for(const k of ['Iniciar demo','Saltar esta sección','Elige cómo continuar','Toca aquí para iniciar'])assert.ok(d[l][k])})

test('Faro centered overlay has localized start and skip, inert scene and no extra blur',()=>{
 const call=read('src/pilotos/comun/call.ts'),css=read('src/pilotos/c/editorial.css'),d=JSON.parse(read('content/v17/i18n/pagina.json'))
 assert.match(html,/data-faro-overlay role="group" aria-labelledby="faro-entry-title" hidden/)
 assert.match(html,/data-gate-play/)
 assert.match(html,/class="call__gate-skip" href="#canales" data-call-skip/)
 assert.match(call,/overlay.hidden=value/)
 assert.match(call,/el.inert=!value/)
 assert.match(call,/gatePlay.disabled=pending/)
 assert.match(call,/e.key==='Escape'/)
 assert.match(css,/place-items:center/)
 assert.match(css,/call__gate-overlay\[hidden\]/)
 for(const l of ['en','zh'])for(const k of ['Pulsa aquí para iniciar','Saltar','Inicia la experiencia.'])assert.ok(d[l][k])
})

test('media lifecycle stops playback on page navigation and releases intro gesture listeners',()=>{const call=read('src/pilotos/comun/call.ts'),intro=read('src/pilotos/c/intro.ts');assert.match(call,/addEventListener\('pagehide',stopPlayback\)/);assert.match(call,/viewport.observe\(section\)/);assert.match(call,/!section.contains\(link\)/);assert.match(intro,/gestures.abort\(\)/);assert.match(intro,/cancelAnimationFrame\(fadeFrame\)/)})

test('polish: CRM confirmation requires actual handoff and anchor clearance follows header',()=>{const contact=read('src/pilotos/c/contacto.ts'),main=read('src/pilotos/c/main.ts'),css=read('src/pilotos/c/editorial.css'),call=read('src/pilotos/comun/call.ts');assert.match(read('src/v18/enviar.ts'),/result\.ok === true && result\.queued === true/);assert.match(contact,/result\.ok/);assert.match(contact,/err.append\(fallback\)/);assert.match(main,/ResizeObserver\(updateNavHeight\)/);assert.match(css,/scroll-margin-top:calc\(var\(--ocean-nav-height/);assert.match(call,/played&&!finished\?audio.currentTime:0/);assert.match(contact,/dock.inert=away/)})


test('Intro first paint has no unprepared caption or unpositioned SVG',()=>{
 const css=read('src/pilotos/c/intro.css'),stage=read('src/pilotos/c/c.css'),intro=read('src/pilotos/c/intro.ts'),main=read('src/pilotos/c/main.ts');
 const cap=css.match(/\.intro__cap\s*\{([^}]+)\}/)[1];assert.match(cap,/opacity:\s*0/);assert.match(cap,/visibility:\s*hidden/);
 assert.match(css,/\.intro\.is-playing \.intro__cap\.is-on/);assert.doesNotMatch(intro,/caps\.forEach\(letters\)|function letters\(/);assert.doesNotMatch(css,/\.intro__cap \.ch|\.intro__cap \.w/);assert.doesNotMatch(css,/\.intro__logo\s*\{[^}]*animation:/);
 assert.match(stage,/\.draw__svg:not\(\[data-draw-ready\]\)\s*\{ visibility: hidden/);assert.match(main,/if \(sheetReady\) svg\.setAttribute\('data-draw-ready'/);assert.match(main,/const abrirHoja = \(\) => \{ sheetReady = true; loop\.wake\(3500\)/);assert.match(main,/runIntro\(abrirHoja\)/);
});

test('Hero art and copy occupy disjoint layout cells; Faro entry hides covered copy',()=>{
 const css=read('src/pilotos/c/editorial.css'),main=read('src/pilotos/c/main.ts');
 for(const file of ['index.html','en.html','zh.html']){const h=read(file);assert.equal((h.match(/data-hero-art/g)||[]).length,1);assert.match(h,/<div class="hero__copy">/);assert.match(h,/data-hero-art aria-hidden="true"/)}
 assert.match(css,/grid-template-columns:minmax\(0,1.8fr\) minmax\(0,1fr\)/);assert.match(css,/\.hero__art\{grid-row:1/);assert.match(main,/heroArt\.getBoundingClientRect\(\)/);assert.match(main,/observer\.observe\(heroArt\)/);assert.doesNotMatch(main,/el\.closest\('\.hero'\) && scrollY\(\) < innerHeight/);assert.match(main,/fade = hit \? 0 :/);
 assert.match(css,/data-call-choice='choose'\] \.call__intro\{visibility:hidden!important;opacity:0!important/);assert.match(css,/\.call__gate-skip\{position:relative;inset:auto/);
});


test('Product photography participates in normal grid flow and cannot cover the navigation bands',()=>{const t=read('src/pilotos/c/type.css'),c=read('src/pilotos/c/editorial.css');for(const file of ['index.html','en.html','zh.html']){const h=read(file);const products=[...h.matchAll(/<article class="prod"[^>]*>[\s\S]*?<\/article>/g)];assert.equal(products.length,2);for(const [p] of products){assert.match(p,/<div class="prod__copy">[\s\S]*?<\/div>\s*<figure class="prod__photo"/);assert.match(p,/width="1600" height="1200"/)}assert.ok(h.indexOf('class="solution-links"')>h.indexOf('id="business-os"'))}assert.match(t,/grid-template-columns: minmax\(0, .95fr\) minmax\(0, 1.05fr\)/);const photo=t.match(/\.pc \.prod__photo \{([^}]+)\}/)[1];assert.doesNotMatch(photo,/position:\s*absolute|translateY/);assert.match(c,/\.pc \.prods>\.solution-links\{margin-top:/)});

test('the 3D phone and laptop show their screen in the language of the page',()=>{
 for(const [file,l] of [['index.html','es'],['en.html','en'],['zh.html','en']]){
  const fotos=[...read(file).matchAll(/\/v17\/fotos\/(telefono|portatil)-3d-(es|en)-\d+\.webp/g)]
  assert.equal(new Set(fotos.map(x=>x[1])).size,2,file)
  assert.ok(fotos.every(x=>x[2]===l),file)
 }
})

test('Consultation form is visible without reveal animation, localized, and retains its lead contract',()=>{const c=read('src/pilotos/c/contacto.ts'),css=read('src/pilotos/c/editorial.css');for(const file of ['index.html','en.html','zh.html']){const h=read(file);assert.match(h,/class="hero__contact" href="#contacto"/);assert.match(h,/aria-labelledby="lead-title" aria-describedby="lead-privacy"/);assert.match(h,/<textarea name="problema" required minlength="10" maxlength="1000"/);assert.match(h,/data-lead-contact hidden/);assert.match(h,/name="contacto" type="text" inputmode="email" autocomplete="email" maxlength="160" disabled/);assert.match(h,/id="lead-privacy"/)}assert.match(c,/form.noValidate = true/);assert.match(c,/contactInput.required = true/);assert.match(c,/avisar\(m, t\(falta as Falta\)\)/);assert.match(read('src/v18/aviso-campo.ts'),/setAttribute\('aria-invalid', 'true'\)/);assert.match(c,/window.open\(url.toString\(\), '_blank', 'noopener,noreferrer'\)/);assert.match(css,/\.lead__f textarea\{resize:vertical/);assert.match(css,/\.lead__when label:has\(input:checked\)/);assert.match(css,/\.lead__contact\[hidden\]/);assert.match(read('src/pilotos/c/main.ts'),/r.width === 0 \|\| r.height === 0/)});


test('Commercial intake supports a quote without opening a calendar and validates optional metadata server-side',async()=>{const c=read('src/pilotos/c/contacto.ts');assert.match(c,/if \(ZH \|\| quote\(\)\)/);assert.match(c,/if\(submitting \|\| form.dataset.leadState==='done'\)return/);assert.match(c,/receipt.textContent=t\(ok\?'receiptOk':'receiptFail'\)/);for(const f of ['index.html','en.html','zh.html']){const h=read(f);assert.match(h,/name="intencion" value="quote"/);assert.match(h,/name="servicio" value="explore" checked disabled/);assert.match(h,/value="demo" data-contact/);assert.doesNotMatch(h,/name="cargo"[^>]*required|name="horizonte"[^>]*required/)}const {handleLead}=await import('../api/lead.js');const body={empresa:'QA Company',cargo:'Manager',problema:'Testing business scope',horizonte:'This month',lang:'en',intencion:'quote',servicio:'software',contacto:'test@example.invalid'};const req=b=>({method:'POST',headers:{'content-type':'application/json'},ip:'qa-quote',size:600,body:b});let payload;const hook=async(_u,o)=>{payload=JSON.parse(o.body);return {ok:true}};const env={LEAD_WEBHOOK_URL:'https://example.invalid/mock'};assert.equal((await handleLead(req(body),env,hook)).json.queued,true);assert.equal(payload.intencion,'quote');assert.equal(payload.servicio,'software');assert.equal((await handleLead(req({...body,contacto:''}),env,hook)).status,422);assert.equal((await handleLead(req({...body,servicio:'invalid'}),env,hook)).status,422);const legacy={...body};delete legacy.intencion;delete legacy.servicio;assert.equal((await handleLead(req(legacy),env,hook)).json.queued,true);assert.equal(payload.intencion,'demo')});
test('Font preload matches current typography and hover rendering settles',()=>{const v=read('vite.config.ts'),d=read('src/pilotos/c/depth.ts');assert.match(v,/unbounded-latin-wght-normal/);assert.match(v,/lexend-latin-wght-normal/);assert.doesNotMatch(d,/if \(on \|\| Math.abs/);assert.match(d,/Math.abs\(tx - x\) \+ Math.abs\(ty - y\)/)});


test('Intro has bounded focus and local performance marks; lead handoff carries a correlation reference',async()=>{const i=read('src/pilotos/c/intro.ts'),c=read('src/pilotos/c/contacto.ts');assert.match(i,/blocked.forEach\(n=>n.inert=true\)/);assert.match(i,/blocked.forEach\(n=>n.inert=false\)/);assert.match(i,/ocean:intro-playing/);assert.match(i,/ocean:intro-released/);assert.match(c,/receiptReference/);const {handleLead}=await import('../api/lead.js');let payload;const req={method:'POST',headers:{'content-type':'application/json'},ip:'qa-reference',size:600,body:{empresa:'QA Company',cargo:'Manager',problema:'Testing reference propagation',horizonte:'This month',lang:'en',intencion:'quote',servicio:'software',contacto:'qa@example.invalid'}};const env={LEAD_WEBHOOK_URL:'https://example.invalid/mock'};const result=await handleLead(req,env,async(_u,o)=>{payload=JSON.parse(o.body);return {ok:true}});assert.equal(result.json.queued,true);assert.match(result.json.referencia,/^[a-f0-9-]{36}$/i);assert.equal(payload.referencia,result.json.referencia);const failed=await handleLead(req,env,async()=>({ok:false,status:500}));assert.equal(failed.json.queued,false);assert.equal(failed.json.referencia,undefined)});

test('Project evidence index is generated only from approved public work',()=>{const source=read('src/pilotos/c/build/obras.ts');assert.match(source,/export function evidenceHtml/);assert.match(source,/o.aprobado==='si'&&o.vivo/);assert.match(source,/project-evidence/);for(const f of ['index.html','en.html','zh.html'])assert.match(read(f),/<!--EVIDENCE-->/);assert.match(read('vite.config.ts'),/evidenceHtml\(ROOT, lang\)/)});
test('dec14: dock yields to any visible text or control; team is a typographic roster; Faro gate shows a ringing phone',()=>{
 const contact=read('src/v18/dock-cede.ts'),css=read('src/pilotos/c/c.css')
 assert.match(read('src/pilotos/c/contacto.ts'),/dockYield\(dock\)/);assert.match(contact,/elementsFromPoint/);assert.match(contact,/is-yield/);assert.match(contact,/is-mini/);assert.match(contact,/const AIR = 16/)
 assert.match(css,/\.dock\.is-yield/)
 const crew=html.match(/<ul class="crew__list">[\s\S]*?<\/ul>/)[0]
 assert.doesNotMatch(crew,/mate__pic/)
 const gate=html.slice(html.indexOf('data-faro-overlay'),html.indexOf('data-call-skip',html.indexOf('data-faro-overlay')))
 assert.match(gate,/class="call__gate-phone" aria-hidden="true"/)
})

test('v18: a lead always leaves a way to reply, validated by the same rule in browser and server',async()=>{
 const contact=read('src/pilotos/c/contacto.ts'),api=read('api/lead.js')
 assert.match(contact,/leerContacto\(v, LANG\)\.ok/);assert.match(api,/from '\.\.\/src\/v18\/contacto-valida\.js'/)
 const {leerContacto}=await import('../src/v18/contacto-valida.js')
 assert.equal(leerContacto('300 123 4567','es').telefono,'+573001234567');assert.equal(leerContacto('ana@empresa.com','es').tipo,'correo');assert.equal(leerContacto('hola','es').ok,false)
 // el contacto nunca va en la dirección de la agenda
 assert.match(contact,/searchParams\.set\('notes', summary\(false\)\)/)
})
test('v18: the first screen is decided before painting and never waits for a script that does not arrive',()=>{
 const boot=html.match(/<script data-ocean-boot>([\s\S]*?)<\/script>/)[1]
 assert.match(boot,/no-intro/);assert.match(boot,/oceanReady/);assert.ok(html.indexOf('data-ocean-boot')<html.indexOf('<body'))
 assert.match(read('src/pilotos/c/main.ts'),/oceanReady = true/);assert.match(read('src/v18/pulido.css'),/html\.no-intro \.intro \{/)
})
test('v18: phones keep light motion, and people who ask for stillness get none',()=>{
 const e=read('src/v18/entradas.ts'),css=read('src/v18/pulido.css')
 assert.match(e,/!lite \|\| calm/);assert.match(css,/html\.lite:not\(\.calm\)/)
 // el estado escondido solo existe cuando el código ya corre
 assert.doesNotMatch(css,/html\.lite[^{]*\{[^}]*opacity: 0;/)
})
test('v18: accent lines in headings use the light display face, never the text face',()=>{
 assert.match(read('src/v18/pulido.css'),/\.ln > span > em \{\n  font-family: var\(--display\);\n  font-weight: 300;/)
})
test('v18: measuring needs the real domain, no privacy signal, and never carries personal data',()=>{
 const m=read('src/v18/medir.ts')
 assert.match(m,/oceanindustries\\\.com\\\.co/);assert.match(m,/globalPrivacyControl !== true/);assert.match(m,/doNotTrack !== '1'/);assert.match(m,/has\('qa'\)/)
 assert.match(m,/ad_storage: 'denied'/);assert.match(m,/region: EEE/)
 const sends=[...(m+read('src/v18/enviar.ts')+read('src/pilotos/c/contacto.ts')).matchAll(/track\('[a-z_]+', (\{[^}]*\})/g)].map(x=>x[1]).join(' ')
 assert.doesNotMatch(sends,/empresa|contacto:|problema|correo|telefono/)
})

// ---------------------------------------------------------------- 26-dic: el detalle
test('26-dic: lo que se dice de dónde está OCEAN es cierto y el teléfono de la llamada está completo',()=>{
 for(const f of ['index.html','en.html','zh.html']){
  const h=read(f)
  assert.doesNotMatch(h,/Base en Colombia|Based in Colombia|总部位于哥伦比亚/,f+': Miami no queda en Colombia')
  // las dos teclas del teléfono llevan su dibujo (la de colgar salía vacía) y la pantalla de la llamada existe
  assert.doesNotMatch(h,/<b class="gp__(?:no|yes)"><\/b>/,f)
  assert.match(h,/data-tel data-fase="ring"/,f)
  // el menú del teléfono termina en la acción principal del idioma
  assert.match(h,f==='zh.html'?/class="mn__cta" href="mailto:/:/class="mn__cta" href="https:\/\/cal\.com/,f)
 }
})
test('26-dic: al abrir no se mide lo que no se ve',()=>{
 const m=read('src/pilotos/c/main.ts'),a=read('src/pilotos/c/arch.ts')
 // el alto de la barra solo se escribe si cambió; la versión liviana no mide el dibujo; la carta se arma al pedirla
 assert.match(m,/getPropertyValue\('--ocean-nav-height'\)\.trim\(\)!==h/);assert.match(m,/let ST = lite \?/);assert.match(a,/C \?\?= armar\(\)/)
 for(const f of ['mountDock','mountCanales','mountLab','mountFlow','mountDepth'])assert.match(m,new RegExp('porTurnos\\(\\[[^\\]]*'+f),f)
 // lo que cambia el largo de la página no espera turno
 for(const f of ['mountEditorialLab','mountArch','mountCall','mountInno','mountContact'])assert.doesNotMatch(m,new RegExp('porTurnos\\(\\[[^\\]]*'+f),f)
})
test('26-dic: cada campo del formulario dice qué le falta, en los tres idiomas y en las páginas internas',()=>{
 const t=read('src/pilotos/c/i18n.ts'),i=read('src/v18/interna.ts')
 for(const k of ['errProblem','errCompany','errShort','errContact'])assert.match(t,new RegExp(k+": \\{ es: '[^']+', en: '[^']+', zh: '[^']+' \\}"),k)
 assert.match(i,/avisar\(q<HTMLInputElement>/);assert.equal([...i.matchAll(/problema: '[^']+', nombre: '[^']+'/g)].length,2)
 // lo que queda guardado con cada canal existe para los ocho, en los tres idiomas
 const c=read('src/pilotos/c/canales.ts'),q=c.slice(c.indexOf('const QUEDA'),c.indexOf('/** dónde se ve'))
 for(const k of ['wa','call','sms','mail','meta','li','g','ads'])assert.equal([...q.matchAll(new RegExp('^    '+k+': \\[','gm'))].length,3,k)
})
