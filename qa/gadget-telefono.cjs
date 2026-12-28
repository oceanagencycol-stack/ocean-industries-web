// El Ocean Gadget en teléfonos difíciles, imitados con lo que está documentado de cada uno (no reemplaza probar en uno real):
//  - iPhone con iOS 27: solo la primera escucha de la pestaña recibe sonido; las demás abren y no oyen ni avisan
//    (WebKit 321436 y 326069). `receta`: vuelve a oír si el gadget acaba de hablar y ninguna escucha se cortó. `nunca`: ni así.
//  - El navegador que abren Instagram y otras aplicaciones: no hay reconocimiento de voz, y en Android tampoco descargas.
//  - Chrome de Android: lo que va a medias llega marcado como terminado, con confianza cero y repitiendo lo anterior.
//  - Firefox de computador: oye con un paquete que baja la primera vez y mientras tanto no avisa nada.
// Uso: node qa/gadget-telefono.cjs http://localhost:4175/ — termina en «los teléfonos en verde».
const { chromium } = require('playwright')
const base = (process.argv[2] || 'http://localhost:4175/').replace(/\/?$/, '/')
const solo = process.argv[3]
let mal = 0
const ok = (n, si, x) => {
  if (!si) mal++
  console.log(`  ${si ? '✓' : '✗'} ${n}${si ? '' : `  → ${JSON.stringify(x)}`}`)
}
const UA = {
  iphone27: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1',
  iphone26: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.4 Mobile/15E148 Safari/604.1',
  instaIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/23A341 Instagram 402.0.0.30.80 (iPhone17,1; iOS 27_2; es_CO; es; scale=3.00; 1206x2622; 800000000) Safari/604.1',
  instaAndroid: 'Mozilla/5.0 (Linux; Android 15; Pixel 9 Build/AP4A.250205.002; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/149.0.0.0 Mobile Safari/537.36 Instagram 402.0.0.30.80 Android (35/15; 420dpi; 1080x2424; Google; Pixel 9)',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Mobile Safari/537.36',
  firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:162.0) Gecko/20100101 Firefox/162.0',
}

/** la voz del equipo y su reconocimiento, con las mañas de cada uno */
const EQUIPO = ({ cual, modo }) => {
  Object.assign(window, { __cola: [], __voces: [], __abre: 0, __sordas: 0, __encima: 0, __cortes: 0, __compartido: [], __bajadas: [], __abiertos: [] })
  let sesiones = 0, cortada = false, finHabla = -1e9, vivas = 0
  const res = (xs) => ({ length: xs.length, ...xs.map(([t, isFinal, confidence = 0.9]) => ({ isFinal, length: 1, 0: { transcript: t, confidence } })) })
  class R {
    continuous = false
    start() {
      window.__abre++
      window.__seguido = this.continuous
      const n = ++sesiones, recien = performance.now() - finHabla < 700
      this.vivo = true
      vivas++
      if (cual === 'firefox') {
        const abre = () => this.vivo && (window.__paquete === 'available' ? this.oye(false) : setTimeout(abre, 100))
        return abre()
      }
      const sorda = cual === 'iphone' && modo !== 'sano' && n > 1 && (modo === 'nunca' || cortada || !recien)
      if (sorda) window.__sordas++
      setTimeout(() => this.oye(sorda), n === 1 ? 500 : 60)
    }
    oye(sorda) {
      if (!this.vivo) return
      this.onstart?.()
      const f = window.__cola.shift()
      // si está sorda, la persona habló igual: esa frase se perdió
      if (f === undefined || sorda) return
      const w = f.split(' ')
      let i = 0
      const paso = () => {
        if (!this.vivo) return
        // «|»: la persona hace una pausa larga y sigue
        if (w[i] === '|') return i++, setTimeout(paso, 1600)
        i++
        const dicho = w.slice(0, i).filter((x) => x !== '|')
        const fin = i >= w.length
        if (cual === 'android') {
          // cada avance llega como un resultado nuevo, «terminado» y con confianza cero, que repite todo lo anterior
          this.lista = [...(this.lista ?? []), [dicho.join(' '), true, fin ? 0.92 : 0]]
          this.onresult?.({ resultIndex: this.lista.length - 1, results: res(this.lista) })
        } else this.onresult?.({ resultIndex: 0, results: res([[dicho.join(' '), false]]) })
        if (!fin) return setTimeout(paso, cual === 'android' ? 330 : 70)
        if (this.continuous) return
        setTimeout(() => {
          if (!this.vivo) return
          if (cual !== 'android') this.onresult?.({ resultIndex: 0, results: res([[dicho.join(' '), true]]) })
          this.acaba()
        }, cual === 'iphone' ? 2300 : 90)
      }
      setTimeout(paso, 120)
    }
    acaba() {
      if (!this.vivo) return
      this.vivo = false
      vivas--
      setTimeout(() => this.onend?.(), 40)
    }
    stop() {
      if (!this.vivo) return
      cortada = true
      window.__cortes++
      this.acaba()
    }
    abort() {
      if (!this.vivo) return
      cortada = true
      window.__cortes++
      this.vivo = false
      vivas--
      setTimeout(() => (this.onerror?.({ error: 'aborted' }), this.onend?.()), 10)
    }
    static available() {
      return Promise.resolve(window.__paquete ?? 'available')
    }
  }
  if (cual === 'firefox') window.__paquete = 'downloadable'
  if (cual === 'app') delete window.SpeechRecognition
  window.webkitSpeechRecognition = R
  if (cual !== 'app' && cual !== 'iphone') window.SpeechRecognition = R
  else delete window.SpeechRecognition
  const s = {
    speaking: false, pending: false, getVoices: () => [], addEventListener() {}, cancel() {},
    speak(u) {
      if (!u.text.trim() || u.volume === 0) return
      window.__voces.push(u.text)
      if (vivas > 0) window.__encima++
      setTimeout(() => ((finHabla = performance.now()), u.onend?.()), 350)
    },
  }
  Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true })
  // el menú de compartir
  const comparte = cual === 'iphone' || cual === 'android' || modo === 'comparte'
  Object.defineProperty(navigator, 'canShare', { value: comparte ? (d) => Boolean(d?.files?.length) : undefined, configurable: true })
  Object.defineProperty(navigator, 'share', { value: comparte ? async (d) => { if (window.__cancela) throw new DOMException('no', 'AbortError'); window.__compartido.push(d.files.map((f) => `${f.name}|${f.type}|${f.size}`).join()) } : undefined, configurable: true })
  // lo que se abre afuera y lo que se baja
  const crea = URL.createObjectURL.bind(URL)
  URL.createObjectURL = (b) => ((window.__blob = b), crea(b))
  const clic = HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click = function () {
    if (this.download) return void window.__bajadas.push(this.download)
    // el iPhone bloquea los enlaces data: sin avisar: aquí no cuentan como abiertos
    if (/^data:/.test(this.href)) return
    if (/^blob:/.test(this.href)) return void window.__blob.text().then((t) => window.__abiertos.push(`${window.__blob.type}|${this.target}|${t}`))
    if (this.target === '_blank' || /^(?:intent|mailto):/.test(this.href)) return void window.__abiertos.push(this.href)
    clic.call(this)
  }
}

;(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })
  const abre = async (ua, cual, modo = '', tel = true) => {
    const c = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: tel, hasTouch: tel, locale: 'es-CO', userAgent: UA[ua] })
    const p = await c.newPage()
    await p.addInitScript(EQUIPO, { cual, modo })
    p.on('pageerror', (e) => ok('sin errores', false, e.message))
    p.on('console', (m) => m.type() === 'error' && ok('consola limpia', false, m.text()))
    await p.goto(`${base}?lang=es&nointro=1`, { waitUntil: 'load' })
    await p.evaluate((tel) => {
      const o = document.querySelector(tel ? '[data-og-caja]' : '[data-og]'), r = o.getBoundingClientRect()
      scrollTo({ top: r.top + scrollY + (tel ? -60 : 0.98 * (r.height - innerHeight)), behavior: 'instant' })
    }, tel)
    await p.waitForFunction(() => document.querySelector('.og__pantalla')?.style.opacity?.startsWith('1'), null, { timeout: 30_000 }).catch(async (e) => {
      const en = await p.evaluate(() => {
        const o = document.querySelector('[data-og]'), r = o.getBoundingClientRect()
        return { y: scrollY, seccion: [r.top, r.bottom].map(Math.round), clase: o.className, pantalla: document.querySelector('.og__pantalla')?.style.opacity, visible: document.visibilityState, html: document.documentElement.className }
      })
      throw new Error(`la pantalla no llegó: ${JSON.stringify(en)} ${e.message}`)
    })
    await p.waitForTimeout(400)
    return p
  }
  const lee = (p) => p.evaluate(() => ({ tu: document.querySelector('.og__tu').textContent, dice: document.querySelector('.og__dice').textContent, acc: [...document.querySelectorAll('.og__acc button')].map((x) => x.textContent).join('/'), aro: document.querySelector('.og__aro').dataset.estado, mic: document.querySelector('.og__mic').getAttribute('aria-pressed'), foco: document.activeElement?.className, marca: document.querySelector('.og__campo').placeholder, abre: window.__abre, sordas: window.__sordas, encima: window.__encima, cortes: window.__cortes, voces: window.__voces }))
  const cola = (p, ...f) => p.evaluate((f) => window.__cola.push(...f), f)
  const mic = (p) => p.locator('.og__mic').tap()
  /** espera a que se cumpla algo y dice cuánto tardó */
  const hasta = async (p, f, ms = 20_000) => {
    const t0 = Date.now()
    while (Date.now() - t0 < ms) {
      const r = await lee(p)
      if (f(r)) return { ...r, tardo: Date.now() - t0 }
      await p.waitForTimeout(60)
    }
    return { ...(await lee(p)), tardo: -1 }
  }
  const caso = async (n, f) => {
    if (solo && !n.toLowerCase().includes(solo.toLowerCase())) return
    console.log(n)
    await f()
  }

  /** una conversación de tres órdenes, cada una con su toque, y una respuesta sin tocar nada */
  const conversa = async (p) => {
    await cola(p, 'cotiza veinte camisetas a dieciocho mil', 'sí apruébala')
    await mic(p)
    let r = await hasta(p, (r) => /PDF/.test(r.acc))
    ok('cotiza y aprueba por voz, sin tocar en medio', r.tardo > 0, r)
    await p.waitForTimeout(2600)
    await cola(p, 'cuenta cinco minutos')
    await mic(p)
    r = await hasta(p, (r) => r.aro === 'tiempo', 12_000)
    ok('la siguiente orden, con otro toque, también la oye', r.tardo > 0, r)
    await p.waitForTimeout(2600)
    await cola(p, 'qué hora es')
    await mic(p)
    r = await hasta(p, (r) => /son las|es la/i.test(r.dice), 12_000)
    ok('y la que sigue', r.tardo > 0, r)
    return r
  }

  await caso('iPhone con el micrófono sano (iOS 26)', async () => {
    const p = await abre('iphone26', 'iphone', 'sano')
    const r = await conversa(p)
    ok('nunca habla con el micrófono todavía abierto', r.encima === 0, r)
    ok('y no agrega frases que nadie pidió', !r.voces.some((x) => /te escucho|repites/i.test(x)), r.voces)
    await p.context().close()
  })
  await caso('iPhone con iOS 27, donde hablar antes de abrir lo despierta', async () => {
    const p = await abre('iphone27', 'iphone', 'receta')
    const r = await conversa(p)
    ok('ninguna escucha quedó sorda ni cortada', r.sordas === 0 && r.cortes === 0, r)
    ok('nunca habla con el micrófono todavía abierto', r.encima === 0, r)
    await p.context().close()
  })
  await caso('iPhone con iOS 27, donde nada lo despierta', async () => {
    const p = await abre('iphone27', 'iphone', 'nunca')
    await cola(p, 'cuenta cinco minutos')
    await mic(p)
    let r = await hasta(p, (r) => r.aro === 'tiempo')
    ok('la primera orden la oye', r.tardo > 0, r)
    await p.waitForTimeout(2600)
    await cola(p, 'cotiza veinte camisetas a dieciocho mil', 'cotiza veinte camisetas a dieciocho mil')
    await mic(p)
    r = await hasta(p, (r) => /teclado/i.test(r.dice), 24_000)
    ok('cuando no oye, ofrece el micrófono del teclado', r.tardo > 0, r)
    ok('y no hace esperar más de 16 segundos', r.tardo > 0 && r.tardo < 16_000, r.tardo)
    const abiertas = r.abre
    await mic(p)
    await p.waitForTimeout(400)
    r = await lee(p)
    ok('el siguiente toque abre el teclado, no otra escucha sorda', r.abre === abiertas && /og__campo/.test(r.foco), r)
    await p.locator('.og__campo').fill('cotiza 20 camisetas a 18 mil')
    await p.keyboard.press('Enter')
    r = await hasta(p, (r) => /360\.000/.test(r.dice))
    ok('lo dictado con el teclado lo entiende', r.tardo >= 0, r)
    r = await hasta(p, (r) => r.voces.some((x) => /360000 pesos/.test(x)), 4000)
    ok('y contesta en voz alta', r.tardo >= 0, r.voces)
    await p.context().close()
  })
  await caso('iPhone: dictar una reunión', async () => {
    const p = await abre('iphone27', 'iphone', 'receta')
    await cola(p, 'hay que enviar la propuesta el viernes | Laura llama al proveedor | y nos vemos el lunes a las tres')
    await p.locator('.og__modes button').nth(4).tap()
    await p.waitForTimeout(500)
    await p.locator('.og__acc [data-id="dictar"]').tap()
    await p.waitForTimeout(8500)
    await mic(p)
    const r = await hasta(p, (r) => /guardé/i.test(r.dice), 6000)
    ok('las pausas no la cortan: queda la reunión entera en una sola escucha', r.abre === 1 && /enviar la propuesta/.test(r.tu) && /lunes/.test(r.tu), r)
    await p.context().close()
  })
  await caso('Android: resultados repetidos y a medias', async () => {
    const p = await abre('android', 'android')
    await cola(p, 'cotiza veinte camisetas a dieciocho mil para Ana')
    await mic(p)
    const r = await hasta(p, (r) => /360\.000 para Ana/.test(r.dice), 9000)
    ok('oye la frase entera y una sola vez', r.tardo > 0 && /^«cotiza veinte camisetas a dieciocho mil para Ana»$/.test(r.tu), r)
    await p.context().close()
  })
  for (const ua of ['instaIphone', 'instaAndroid'])
    await caso(`Dentro de Instagram (${ua === 'instaIphone' ? 'iPhone' : 'Android'})`, async () => {
      const p = await abre(ua, 'app', ua === 'instaIphone' ? 'comparte' : '')
      await mic(p)
      await p.waitForTimeout(500)
      let r = await lee(p)
      ok('el micrófono abre el teclado y explica qué hacer', r.abre === 0 && /og__campo/.test(r.foco) && /teclado/i.test(r.dice), r)
      await p.locator('.og__campo').fill('cotiza 20 camisetas a 18 mil')
      await p.keyboard.press('Enter')
      await hasta(p, (r) => /360\.000/.test(r.dice))
      await p.locator('.og__acc [data-id="si"]').tap()
      r = await hasta(p, (r) => /aprobada/i.test(r.dice))
      ok('aprueba', r.tardo >= 0, r)
      await p.locator('.og__acc button').first().tap()
      await p.waitForTimeout(900)
      const s = await p.evaluate(() => ({ compartido: window.__compartido, bajadas: window.__bajadas, abiertos: window.__abiertos }))
      if (ua === 'instaIphone') ok('entrega el PDF por el menú de compartir', /\.pdf\|application\/pdf\|\d{4}/.test(s.compartido[0] || '') && !s.bajadas.length, s)
      else ok('como ahí no hay descargas, ofrece mandarla por WhatsApp con el texto completo', /^https:\/\/wa\.me\/\?text=/.test(s.abiertos[0] || '') && /360\.000/.test(decodeURIComponent(s.abiertos[0])) && !s.bajadas.length, s)
      await p.context().close()
    })
  await caso('iPhone: los archivos', async () => {
    const p = await abre('iphone26', 'iphone', 'sano')
    const pide = async (f) => (await p.locator('.og__campo').fill(f), await p.keyboard.press('Enter'), await p.waitForTimeout(800))
    await pide('cotiza 20 camisetas a 18 mil para Ana')
    await pide('sí')
    await p.evaluate(() => (window.__cancela = true))
    await p.locator('.og__acc [data-id="pdf"]').tap()
    await p.waitForTimeout(700)
    let s = await p.evaluate(() => ({ c: window.__compartido, b: window.__bajadas }))
    ok('si cierra el menú de compartir, no insiste ni descarga', !s.c.length && !s.b.length, s)
    await p.evaluate(() => (window.__cancela = false))
    await p.locator('.og__acc [data-id="pdf"]').tap()
    await p.waitForTimeout(700)
    s = await p.evaluate(() => ({ c: window.__compartido, b: window.__bajadas }))
    ok('el PDF sale por el menú de compartir', /Ana\.pdf\|application\/pdf/.test(s.c[0] || ''), s)
    await pide('cita con Laura el martes a las 3')
    await pide('sí')
    await p.locator('.og__acc [data-id="ics"]').tap()
    await p.waitForTimeout(700)
    s = await p.evaluate(() => window.__abiertos)
    ok('la cita se abre como evento de calendario, no como texto', /^text\/calendar;charset=utf-8\|_self\|BEGIN:VCALENDAR/.test(s[0] || '') && /SUMMARY:Cita con Laura/.test(s[0]), s)
    await p.context().close()
  })
  await caso('Android: los archivos', async () => {
    const p = await abre('android', 'android')
    const pide = async (f) => (await p.locator('.og__campo').fill(f), await p.keyboard.press('Enter'), await p.waitForTimeout(800))
    await pide('cotiza 20 camisetas a 18 mil para Ana')
    await pide('sí')
    await p.locator('.og__acc [data-id="pdf"]').tap()
    await p.waitForTimeout(700)
    let s = await p.evaluate(() => ({ c: window.__compartido, b: window.__bajadas }))
    ok('el PDF se descarga', /Ana\.pdf$/.test(s.b[0] || ''), s)
    await p.locator('.og__acc [data-id="enviar"]').tap()
    await p.waitForTimeout(700)
    s = await p.evaluate(() => ({ c: window.__compartido, b: window.__bajadas }))
    ok('y se puede compartir con el PDF puesto', /Ana\.pdf\|application\/pdf/.test(s.c[0] || ''), s)
    await pide('cita con Laura el martes a las 3')
    await pide('sí')
    await p.locator('.og__acc [data-id="ics"]').tap()
    await p.waitForTimeout(700)
    s = await p.evaluate(() => window.__abiertos)
    ok('la cita se abre en la aplicación del calendario, ya escrita', /^intent:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE/.test(s[0] || '') && /Laura/.test(decodeURIComponent(s[0])) && /browser_fallback_url=https/.test(s[0]), s)
    await p.context().close()
  })
  await caso('Firefox de computador, la primera vez', async () => {
    const p = await abre('firefox', 'firefox', '', false)
    await cola(p, 'cuenta cinco minutos')
    await p.locator('.og__mic').click()
    let r = await hasta(p, (r) => /firefox/i.test(r.dice), 4000)
    ok('explica que Firefox está bajando la voz', r.tardo >= 0, r)
    await p.waitForTimeout(13_000)
    r = await lee(p)
    ok('no deja un micrófono pendiente de abrirse solo', r.mic === 'false' && r.aro !== 'escucha', r)
    ok('y mientras tanto se le puede escribir', (await p.locator('.og__campo').fill('cuánto es 12 por 8'), await p.keyboard.press('Enter'), await hasta(p, (r) => /96/.test(r.dice), 3000)).tardo >= 0)
    await p.evaluate(() => (window.__paquete = 'available'))
    r = await hasta(p, (r) => /ya te (?:puedo )?o/i.test(r.dice), 8000)
    ok('cuando ya puede oír, lo dice', r.tardo >= 0, r)
    await p.locator('.og__mic').click()
    r = await hasta(p, (r) => r.aro === 'tiempo', 6000)
    ok('y oye', r.tardo > 0, r)
    await p.context().close()
  })
  await b.close()
  console.log(mal ? `\n${mal} por revisar` : '\nlos teléfonos en verde')
  process.exit(mal ? 1 : 0)
})()
