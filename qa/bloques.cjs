/**
 * Los bloques interactivos de las páginas internas: la llamada (botón, avance, guion que se enciende, respaldo sin JS) y la
 * guía (cuenta, recuerda, copia y reinicia), con ratón, teclado y sin JavaScript.
 *   NODE_PATH=$(npm root -g) node qa/bloques.cjs http://localhost:4175  → «bloques en verde»
 */
const { chromium } = require('playwright')
const base = (process.argv[2] || 'http://localhost:4175').replace(/\/$/, '')
let mal = 0
const ok = (x, que) => {
  if (!x) mal++
  console.log(`${x ? '  ✓' : '  ✗'} ${que}`)
}
;(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
  const c = await b.newContext({ viewport: { width: 1280, height: 860 }, locale: 'es-CO', permissions: ['clipboard-read', 'clipboard-write'] })
  const p = await c.newPage()
  const errores = []
  p.on('pageerror', (e) => errores.push(e.message))

  console.log('La llamada')
  await p.goto(base + '/agentes-ia', { waitUntil: 'load' })
  await p.waitForSelector('[data-oir]:not([hidden])')
  ok(await p.$eval('[data-audio]', (a) => a.hidden && !a.controls && a.preload === 'none'), 'el audio no se descarga antes de tiempo y el botón propio está puesto')
  const boton = p.getByRole('button', { name: 'Escuchar la llamada' })
  await boton.focus()
  await p.keyboard.press('Enter')
  const suena = await p.waitForFunction(() => !document.querySelector('[data-audio]').paused && document.querySelector('[data-audio]').currentTime > 0.2, null, { timeout: 8000 }).then(() => true, () => false)
  if (suena) {
    ok(await p.getByRole('button', { name: 'Pausar la llamada' }).isVisible(), 'suena con el teclado y el botón ahora pausa')
    await p.$eval('[data-avance]', (r) => ((r.value = '15'), r.dispatchEvent(new Event('input', { bubbles: true }))))
    await p.waitForTimeout(400)
    ok((await p.textContent('.ln-guion .is-on p')).includes('¿Me confirma su nombre?'), 'el guion se enciende donde va la voz')
    ok(/0:1[45] \/ 0:45/.test(await p.textContent('[data-tiempo]')), 'el tiempo avanza')
    await p.getByRole('button', { name: 'Pausar la llamada' }).click()
    ok(await p.$eval('[data-audio]', (a) => a.paused), 'se pausa')
  } else {
    // el Chromium de pruebas no trae AAC: ahí deben volver los controles de siempre
    ok(await p.$eval('[data-audio]', (a) => !a.hidden && a.controls), 'sin AAC, vuelven los controles del navegador')
  }

  console.log('La guía')
  await p.goto(base + '/guia-probar-agente-ia', { waitUntil: 'load' })
  await p.waitForSelector('[data-guia-barra]:not([hidden])')
  ok((await p.locator('[data-prueba]').count()) === 24, '24 casillas')
  ok((await p.textContent('[data-guia-n]')) === '0' && !(await p.isVisible('[data-guia-limpiar]')), 'empieza en cero y sin «Reiniciar»')
  await p.click('label[for="p-3"]')
  await p.locator('#p-5').focus()
  await p.keyboard.press('Space')
  ok((await p.textContent('[data-guia-n]')) === '2', 'cuenta con ratón y con teclado')
  await p.click('[data-guia-copiar]')
  const copia = await p.evaluate(() => navigator.clipboard.readText())
  ok(copia.split('\n').filter((l) => /^\d+\. .+ → .+/.test(l)).length === 22 && !/^3\. /m.test(copia) && copia.includes('/guia-probar-agente-ia'), 'copia las 22 que faltan, con lo que debe pasar')
  ok((await p.textContent('[data-guia-copiar]')) === 'Copiado', 'confirma que copió')
  await p.goto(base + '/ai-agent-checklist', { waitUntil: 'load' })
  await p.waitForSelector('[data-guia-barra]:not([hidden])')
  ok((await p.textContent('[data-guia-n]')) === '2' && (await p.isChecked('#p-3')), 'recuerda lo marcado, también en inglés')
  await p.click('[data-guia-limpiar]')
  ok((await p.textContent('[data-guia-n]')) === '0' && !(await p.isChecked('#p-3')), 'reinicia')

  console.log('Sin JavaScript')
  const s = await (await b.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, locale: 'es-CO' })).newPage()
  await s.goto(base + '/agentes-ia')
  ok((await s.isVisible('audio[controls]')) && !(await s.isVisible('[data-oir]')) && (await s.isVisible('.ln-guion li >> nth=0')), 'la llamada trae sus controles y el guion se lee')
  await s.goto(base + '/guia-probar-agente-ia')
  ok((await s.isVisible('#p-1')) && !(await s.isVisible('[data-guia-barra]')), 'las casillas funcionan y la barra no estorba')
  await s.goto(base + '/soluciones')
  ok(await s.isVisible('.ln-elegir li >> nth=0'), 'el índice se lee')

  ok(!errores.length, `sin errores${errores.length ? ': ' + errores.join(' | ') : ''}`)
  console.log(mal ? `${mal} fallas` : 'bloques en verde')
  await b.close()
  process.exit(mal ? 1 : 0)
})()
