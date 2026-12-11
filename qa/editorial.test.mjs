import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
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
test('gallery balances incomplete rows without exposing unapproved items',()=>{
 assert.match(read('src/pilotos/c/arch.ts'),/projects\.slice\(-4\)/)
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
