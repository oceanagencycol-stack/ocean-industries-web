// El Ocean Gadget en un navegador de verdad: se le escribe, se le habla (con un reconocimiento de voz de mentira, con los
// tiempos de Chrome y de Android), se toca su pantalla con el dedo, y se mira que haga lo que dice: archivos, alarma, memoria.
// Uso: node qa/gadget-vivo.cjs http://localhost:4175/ — termina en «el gadget en verde». Lo que entiende se prueba aparte
// (gadget-entiende.test.mjs y gadget-sistema.test.mjs, que corren en cada build).
const { chromium } = require('playwright')
const base = (process.argv[2] || 'http://localhost:4175/').replace(/\/?$/, '/')
let mal = 0
const ok = (n, si, x) => {
  if (!si) mal++
  console.log(`  ${si ? '✓' : '✗'} ${n}${si ? '' : `  → ${JSON.stringify(x)}`}`)
}

/** una cola de frases: cada vez que se abre el micrófono, «oye» la siguiente. `{ error }` falla; sin nada, silencio */
const VOZ = () => {
  window.__cola = []
  window.__voces = []
  window.__abre = 0
  class R {
    continuous = false
    start() {
      window.__abre++
      window.__seguido = this.continuous
      this.vivo = true
      setTimeout(() => {
        if (!this.vivo) return
        this.onstart?.()
        const f = window.__cola.shift()
        if (f === undefined) return
        if (f.error) return (this.vivo = false), this.onerror?.({ error: f.error }), this.onend?.()
        const w = f.split(' ')
        let i = 0
        const paso = () => {
          if (!this.vivo) return
          const isFinal = ++i >= w.length
          this.onresult?.({ resultIndex: 0, results: { length: 1, 0: { isFinal, length: 1, 0: { transcript: w.slice(0, i).join(' '), confidence: 0.9 } } } })
          if (!isFinal) setTimeout(paso, 50)
          else if (!this.continuous) setTimeout(() => this.vivo && ((this.vivo = false), this.onend?.()), 90)
        }
        setTimeout(paso, 100)
      }, 100)
    }
    stop() {
      if (this.vivo) (this.vivo = false), setTimeout(() => this.onend?.(), 60)
    }
    abort() {
      if (this.vivo) (this.vivo = false), setTimeout(() => (this.onerror?.({ error: 'aborted' }), this.onend?.()), 10)
    }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = R
  const s = { speaking: false, pending: false, getVoices: () => [], addEventListener() {}, cancel() {}, speak(u) { if (u.text.trim()) window.__voces.push(u.text), setTimeout(() => u.onend?.(), 350) } }
  Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true })
}

;(async () => {
  const { crearSistema } = await import('../src/v19/gadget/sistema.ts')
  const { componer } = await import('../src/v19/gadget/pantalla.ts')
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })
  const abre = async (tel, voz = true) => {
    const c = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: tel, hasTouch: tel, acceptDownloads: true, locale: 'es-CO', ...(tel ? { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Mobile Safari/537.36' } : {}) })
    const p = await c.newPage()
    if (voz) await p.addInitScript(VOZ)
    else await p.addInitScript(() => (delete window.SpeechRecognition, delete window.webkitSpeechRecognition))
    p.on('pageerror', (e) => ok('sin errores', false, e.message))
    p.on('console', (m) => m.type() === 'error' && ok('consola limpia', false, m.text()))
    p.on('download', (d) => (p.bajo = d.suggestedFilename()))
    await p.goto(`${base}?lang=es&nointro=1`, { waitUntil: 'load' })
    await llega(p, tel)
    return p
  }
  const llega = async (p, tel) => {
    await p.evaluate((tel) => {
      const o = document.querySelector(tel ? '[data-og-caja]' : '[data-og]'), r = o.getBoundingClientRect()
      scrollTo({ top: r.top + scrollY + (tel ? -60 : 0.98 * (r.height - innerHeight)), behavior: 'instant' })
    }, tel)
    await p.waitForFunction(() => document.querySelector('.og__pantalla')?.style.opacity?.startsWith('1'), null, { timeout: 30_000 })
    await p.waitForTimeout(400)
  }
  const lee = (p) => p.evaluate(() => ({ tu: document.querySelector('.og__tu').textContent, dice: document.querySelector('.og__dice').textContent, acc: [...document.querySelectorAll('.og__acc button')].map((x) => x.textContent).join('/'), aro: document.querySelector('.og__aro').dataset.estado, mic: document.querySelector('.og__mic').getAttribute('aria-pressed'), veces: window.__abre, voces: window.__voces }))
  const pide = async (p, f) => (await p.locator('.og__campo').fill(f), await p.keyboard.press('Enter'), await p.waitForTimeout(700), lee(p))
  const cola = (p, ...f) => p.evaluate((f) => window.__cola.push(...f), f)
  const mic = (p) => p.locator('.og__mic').click()

  console.log('Escribiéndole, en computador')
  let p = await abre(false), r = await pide(p, 'cotiza 20 camisetas a 18.500 para Ana')
  ok('cotiza y espera la aprobación', /370\.000 para Ana/.test(r.dice) && r.aro === 'pregunta', r)
  r = await pide(p, 'sí')
  ok('aprueba', r.aro === 'listo' && /PDF/.test(r.acc), r)
  await p.locator('.og__acc [data-id="pdf"]').click()
  await p.waitForTimeout(1500)
  ok('entrega el PDF', /\.pdf$/.test(p.bajo || ''), p.bajo)
  await pide(p, 'cita con Laura el martes a las 3')
  await pide(p, 'sí')
  await p.locator('.og__acc [data-id="ics"]').click()
  await p.waitForTimeout(1200)
  ok('entrega la cita para el calendario', /\.ics$/.test(p.bajo || ''), p.bajo)
  await p.reload({ waitUntil: 'load' })
  await llega(p, false)
  ok('al recargar recuerda lo pendiente', /1 cita/.test((await pide(p, '¿qué tengo pendiente?')).dice), await lee(p))
  await pide(p, 'cuenta 4 segundos')
  await p.evaluate(() => document.querySelector('#contacto').scrollIntoView({ behavior: 'instant' }))
  await p.waitForTimeout(4800)
  ok('la alarma avisa aunque la persona ya vaya en otra parte', await p.locator('.og-aviso').isVisible())
  await p.locator('.og-aviso button').first().click()
  await p.waitForTimeout(3000)
  ok('y «Ver» la trae de vuelta', await p.evaluate(() => { const r = document.querySelector('.og__campo').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight }))
  await p.context().close()

  console.log('Hablándole, en computador')
  p = await abre(false)
  await cola(p, 'cotiza veinte camisetas a dieciocho mil quinientos', 'sí apruébala')
  await mic(p)
  await p.waitForTimeout(350)
  ok('el anillo escucha', (await lee(p)).aro === 'escucha')
  await p.waitForTimeout(4000)
  r = await lee(p)
  ok('pregunta, vuelve a escuchar y aprueba sin tocar nada', r.veces === 2 && /PDF/.test(r.acc), r)
  ok('contesta en voz alta, con la cifra como se dice', /370000 pesos/.test(r.voces[0] || ''), r.voces)
  await mic(p)
  await p.waitForTimeout(400)
  await p.keyboard.press('Escape')
  await p.waitForTimeout(200)
  ok('Escape cierra el micrófono', (await lee(p)).mic === 'false')
  await mic(p)
  await p.waitForTimeout(9000)
  r = await lee(p)
  // el micrófono de prueba de Chromium hace un pito: suena, pero no dice nada
  ok('si no oye nada, lo dice y se cierra', /no te o|no entendí las palabras/i.test(r.dice) && r.mic === 'false', r)
  await mic(p)
  await p.waitForTimeout(400)
  await p.evaluate(() => document.querySelector('#contacto').scrollIntoView({ behavior: 'instant' }))
  await p.waitForTimeout(600)
  ok('al irse de la sección el micrófono se apaga', (await lee(p)).mic === 'false')
  await llega(p, false)
  for (const [e, que] of [['not-allowed', /permiso/i], ['network', /no respondió/i], ['audio-capture', /micrófono/i]]) {
    // si el servicio no responde, lo intenta otra vez solo antes de decirlo
    await cola(p, { error: e }, ...(e === 'network' ? [{ error: e }] : []))
    await mic(p)
    await p.waitForTimeout(e === 'network' ? 1500 : 700)
    ok(`sin tropiezo con «${e}»`, que.test((await lee(p)).dice), await lee(p))
  }
  ok('y escribirle sigue funcionando', (await pide(p, 'cuenta 5 minutos')).aro === 'tiempo')
  await p.context().close()

  console.log('En el teléfono')
  p = await abre(true)
  await cola(p, 'hay que llamar al proveedor', 'la entrega es el viernes')
  await pide(p, 'toma nota de la reunión')
  await p.waitForTimeout(2600)
  r = await lee(p)
  ok('dicta por tandas sin perder lo anterior', /proveedor.*viernes/.test(r.tu) && !(await p.evaluate(() => window.__seguido)), r)
  await p.locator('.og__mic').tap()
  await p.waitForTimeout(1200)
  ok('saca las tareas y las fechas', /1 tarea.*1 fecha/.test((await lee(p)).dice), await lee(p))
  // dónde queda un botón de la pantalla redonda: la misma composición que dibuja la página, llevada a sus cuatro esquinas
  const donde = async (frase, id) => {
    const S = crearSistema({ lang: 'es', ahora: Date.now })
    S.decir(frase)
    const z = componer(S.cara(), true, (t, px) => t.length * px * 0.55, false).zonas.find((x) => x.id === id)
    return p.evaluate(([x, y]) => {
      const k = document.querySelector('.og__pantalla'), c = document.querySelector('[data-og-caja]').getBoundingClientRect()
      const q = new DOMMatrix(getComputedStyle(k).transform).transformPoint(new DOMPoint((x / 1000) * k.offsetWidth, (y / 1000) * k.offsetHeight))
      return [c.left + q.x / q.w, c.top + q.y / q.w]
    }, z.redonda ? [z.x, z.y] : [z.x + z.w / 2, z.y + z.h / 2])
  }
  const F = 'cotiza 20 camisetas a 18.500'
  await pide(p, F)
  await p.waitForTimeout(1500)
  const T = await p.context().newCDPSession(p)
  const dedo = (type, x, y) => T.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  let [x, y] = await donde(F, 'si')
  const y0 = await p.evaluate(() => scrollY)
  await dedo('touchStart', x, y)
  for (let i = 1; i < 12; i++) await dedo('touchMove', x, y - i * 14), await p.waitForTimeout(16)
  await dedo('touchEnd')
  await p.waitForTimeout(700)
  ok('deslizar sobre la pantalla baja la página y no toca nada', (await p.evaluate(() => scrollY)) - y0 > 80 && (await lee(p)).aro === 'pregunta')
  await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y0)
  await p.waitForTimeout(500)
  ;[x, y] = await donde(F, 'mas')
  await dedo('touchStart', x, y)
  await p.waitForTimeout(1500)
  await dedo('touchEnd')
  await p.waitForTimeout(300)
  r = await lee(p)
  ok('dejar hundido el «+» suma varias, y el texto lo dice', Number(r.dice.replace(/\D/g, '')) > 23 * 18_500, r)
  ;[x, y] = await donde(F, 'si')
  await p.touchscreen.tap(x, y)
  await p.waitForTimeout(900)
  ok('tocar «Aprobar» en la pantalla aprueba', (await lee(p)).aro === 'listo', await lee(p))
  await p.context().close()

  console.log('Sin reconocimiento de voz (Firefox)')
  p = await abre(false, false)
  ok('no ofrece el micrófono', !(await p.locator('.og__mic').isVisible()))
  ok('y lo demás funciona', /90\.000/.test((await pide(p, 'cotiza 3 vasos a 30 mil')).dice))
  await p.context().close()

  console.log('Tocando antes de tiempo')
  p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  await p.route(/gadget-[^/]*\.js/, async (r) => (await new Promise((ok) => setTimeout(ok, 1800)), r.continue()))
  await p.goto(`${base}?lang=es&nointro=1`, { waitUntil: 'load' })
  await p.evaluate(() => scrollTo({ top: document.querySelector('[data-og]').getBoundingClientRect().top + scrollY, behavior: 'instant' }))
  await p.waitForTimeout(400)
  await p.locator('.og__actos button').nth(2).click()
  await p.waitForTimeout(6500)
  ok('«Pruébalo» se cumple apenas llega el código', (await p.locator('.og__actos [aria-current]').textContent()) === 'Pruébalo')
  await p.context().close()

  await b.close()
  console.log(mal ? `${mal} por revisar` : 'el gadget en verde')
  process.exitCode = mal ? 1 : 0
})()
