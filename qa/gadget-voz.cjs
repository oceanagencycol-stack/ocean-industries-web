// La voz del Ocean Gadget en un computador. Primero con el reconocimiento de Chrome, imitado como lo hace su código
// (content/browser/speech):
//  - sin `continuous`, cierra a la media segunda de silencio y lo que la persona siga diciendo se pierde;
//  - con `continuous`, cierra cada pedazo como «terminado» y sigue abierto; al pararlo entrega lo que falte y avisa que acabó;
//  - otra pestaña o una extensión pueden hacer que termine sin haber abierto; el servicio puede no responder; el idioma puede no estar.
// Aquí se prueba lo que le pasa a una persona de verdad: piensa a mitad de frase, se demora en dar el permiso, tiene el micrófono
// apagado, o algo se lo retiene. Al final, lo mismo con la voz en vivo (`?viva`): el servicio se imita, el sonido es de verdad.
// Uso: node qa/gadget-voz.cjs http://localhost:4175/ [caso] — termina en «la voz en verde».
const { chromium } = require('playwright')
const { mapa, OYE } = require('./voces.cjs')
const base = (process.argv[2] || 'http://localhost:4175/').replace(/\/?$/, '/')
const solo = process.argv[3]
let mal = 0
const ok = (n, si, x) => {
  if (!si) mal++
  console.log(`  ${si ? '✓' : '✗'} ${n}${si ? '' : `  → ${JSON.stringify(x)}`}`)
}

const CHROME = ({ permiso, sonido, idiomas, micro, otros }) => {
  Object.assign(window, { __cola: [], __abre: [], __ultima: 0, __permiso: permiso ?? 'granted', __fallas: [], __cortadas: 0 })
  const oyentes = []
  const estado = { get state() { return window.__permiso }, addEventListener: (_, f) => oyentes.push(f) }
  window.__cambiaPermiso = (p) => ((window.__permiso = p), oyentes.forEach((f) => f()))
  navigator.permissions.query = async () => estado
  if (idiomas) Object.defineProperty(navigator, 'languages', { get: () => idiomas })
  // el micrófono que se mide: en silencio, con ruido de cuarto o con voz
  window.__pide = []
  navigator.mediaDevices.enumerateDevices = async () => ['Micrófono de prueba', ...(otros ?? [])].map((label, i) => ({ kind: 'audioinput', deviceId: `m${i}`, groupId: '', label }))
  const pideMicro = async ({ audio }) => {
    window.__pide.push(audio?.deviceId?.exact ?? '')
    // como Chrome: mientras la persona no contesta, espera
    while (window.__permiso === 'prompt') await new Promise((ok) => setTimeout(ok, 40))
    const falla = { sistema: ['Permission denied by system', 'NotAllowedError'], cerrado: ['Permission dismissed', 'NotAllowedError'], ocupado: ['Could not start audio source', 'NotReadableError'], ninguno: ['Requested device not found', 'NotFoundError'] }[window.__micro ?? micro]
    if (falla) throw new DOMException(...falla)
    if ((window.__micro ?? micro) === 'colgado') return new Promise(() => {})
    if (window.__permiso !== 'granted') throw new DOMException('Permission denied', 'NotAllowedError')
    const cual = Number((audio?.deviceId?.exact ?? 'm0').slice(1))
    if (cual > 0) sonido = 'voz'
    const c = new AudioContext(), d = c.createMediaStreamDestination(), g = c.createGain(), o = c.createOscillator()
    g.gain.value = { apagado: 0, cuarto: 0.0006, voz: 0.2 }[sonido ?? 'cuarto']
    // la voz sube y baja: no es un pito parejo
    if (sonido === 'voz') setInterval(() => (g.gain.value = g.gain.value > 0.1 ? 0.002 : 0.2), 260)
    o.connect(g).connect(d)
    o.start()
    const t = d.stream.getAudioTracks()[0]
    Object.defineProperty(t, 'label', { value: cual ? otros[cual - 1] : 'Default - Micrófono de prueba (046d:0825)' })
    return d.stream
  }
  // una extensión que se mete en el medio deja otra función en su lugar
  navigator.mediaDevices.getUserMedia = micro === 'colgado' ? pideMicro : Object.assign(pideMicro, { toString: () => 'function getUserMedia() { [native code] }' })
  const texto = Function.prototype.toString
  Function.prototype.toString = function () { return this === pideMicro && micro !== 'colgado' ? 'function getUserMedia() { [native code] }' : texto.call(this) }
  class R {
    continuous = false
    start(pista) {
      window.__pista = pista?.label
      if (window.__micro ?? micro) return (window.__abre.push('x'), (this.vivo = true), (window.__micro ?? micro) === 'colgado' ? undefined : setTimeout(() => (this.onerror?.({ error: 'not-allowed' }), this.onend?.()), 60))
      const falla = window.__fallas.shift()
      window.__abre.push(`${this.lang}${this.continuous ? '+' : ''}`)
      this.vivo = true
      const fin = (e, ms) => setTimeout(() => this.vivo && ((this.vivo = false), e && this.onerror?.({ error: e }), this.onend?.()), ms)
      if (falla === 'muerta') return fin('', 900)
      if (falla === 'colgada') return
      if (falla) return fin(falla, 120)
      const abre = () => {
        if (!this.vivo) return
        if (window.__permiso === 'prompt') return setTimeout(abre, 50)
        if (window.__permiso === 'denied') return fin('not-allowed', 10)
        // después de dar el permiso, Chrome todavía se demora un poco
        setTimeout(() => this.vivo && (this.onstart?.(), this.oye()), window.__lento ?? 120)
      }
      abre()
    }
    da() {
      const res = this.tramos.map(([t, isFinal]) => {
        const xs = Array.isArray(t) ? t : [t]
        return { isFinal, length: xs.length, ...xs.map((x) => ({ transcript: x, confidence: 0.9 })) }
      })
      this.onresult?.({ resultIndex: res.length - 1, results: { length: res.length, ...res } })
    }
    /** una frase es una lista de pedazos y pausas: ['cotiza', 1300, 'veinte camisetas'] */
    oye() {
      const f = window.__cola.shift()
      this.tramos = []
      if (!f) return this.continuous ? undefined : setTimeout(() => this.vivo && ((this.vivo = false), this.onerror?.({ error: 'no-speech' }), this.onend?.()), 8000)
      let i = 0
      const cierra = () => {
        const t = this.tramos.at(-1)
        if (t && !t[1]) (t[1] = true), this.da()
      }
      const paso = () => {
        if (!this.vivo) return (window.__perdido = f.slice(i).filter((x) => typeof x !== 'number'))
        const x = f[i++]
        if (x === undefined || typeof x === 'number') {
          const calla = x ?? 1e9
          // a la media segunda de silencio, sin `continuous`, se acabó
          setTimeout(() => {
            if (!this.vivo) return
            if (calla < (this.continuous ? 700 : 500)) return
            cierra()
            if (!this.continuous) (this.vivo = false), this.onend?.()
          }, Math.min(calla, this.continuous ? 700 : 500))
          return x === undefined ? undefined : setTimeout(paso, x)
        }
        const otras = Array.isArray(x) ? x : [x], w = otras[0].split(' ')
        this.tramos = this.tramos.filter((t) => t[1])
        let n = 0
        const palabra = () => {
          if (!this.vivo) return (window.__perdido = [w.slice(n).join(' '), ...f.slice(i).filter((y) => typeof y !== 'number')])
          n++
          const abiertos = this.tramos.filter((t) => t[1])
          this.tramos = [...abiertos, [n === w.length ? otras.map((y) => (abiertos.length ? ' ' : '') + y) : (abiertos.length ? ' ' : '') + w.slice(0, n).join(' '), false]]
          window.__ultima = performance.now()
          this.da()
          if (n < w.length) setTimeout(palabra, 210)
          else paso()
        }
        palabra()
      }
      setTimeout(paso, 250)
    }
    stop() {
      if (!this.vivo) return
      setTimeout(() => {
        if (!this.vivo) return
        const t = this.tramos?.at(-1)
        if (t && !t[1]) (t[1] = true), this.da()
        this.vivo = false
        this.onend?.()
      }, 160)
    }
    abort() {
      if (!this.vivo) return
      this.vivo = false
      setTimeout(() => (this.onerror?.({ error: 'aborted' }), this.onend?.()), 10)
    }
  }
  window.webkitSpeechRecognition = R
  delete window.SpeechRecognition
}

;(async () => {
  const frases = await mapa()
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] })
  const abre = async (o = {}, ruta = '?nointro=1') => {
    const c = await b.newContext({ viewport: { width: 1440, height: 812 }, locale: 'es-CO', timezoneId: 'America/Bogota', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36' })
    const p = await c.newPage()
    await p.addInitScript(OYE, frases)
    await p.addInitScript(CHROME, o)
    p.on('pageerror', (e) => ok('sin errores', false, e.message))
    await p.goto(base + ruta, { waitUntil: 'load' })
    await p.evaluate(() => {
      const r = document.querySelector('[data-og]').getBoundingClientRect()
      scrollTo({ top: r.top + scrollY + 0.98 * (r.height - innerHeight), behavior: 'instant' })
    })
    await p.waitForFunction(() => document.querySelector('.og__pantalla')?.style.opacity?.startsWith('1') && document.querySelector('.og__mic'), null, { timeout: 30_000 })
    await p.waitForTimeout(400)
    return p
  }
  const lee = (p) => p.evaluate(() => ({ tu: document.querySelector('.og__tu').textContent, dice: document.querySelector('.og__dice').textContent, aro: document.querySelector('.og__aro')?.dataset.estado, mic: !document.querySelector('.og__mic').hidden, abre: window.__abre, perdido: window.__perdido, desde: Math.round(performance.now() - window.__ultima) }))
  const di = (p, ...f) => p.evaluate((f) => window.__cola.push(...f), f)
  const mic = (p) => p.locator('.og__mic').click()
  const hasta = async (p, f, ms = 15_000) => {
    const t0 = Date.now()
    while (Date.now() - t0 < ms) {
      const r = await lee(p)
      if (f(r)) return { ...r, tardo: Date.now() - t0 }
      await p.waitForTimeout(40)
    }
    return { ...(await lee(p)), tardo: -1 }
  }
  const caso = async (n, o, f) => {
    if (solo && !n.toLowerCase().includes(solo.toLowerCase())) return
    console.log(n)
    const p = await abre(o)
    await f(p)
    await p.context().close()
  }

  await caso('Piensa a mitad de frase', {}, async (p) => {
    await di(p, ['cotiza', 1300, 'veinte camisetas', 900, 'a dieciocho mil quinientos', 700, 'para Laura'])
    await mic(p)
    let r = await hasta(p, (r) => /\$ 370\.000/.test(r.dice))
    ok('espera y la entiende entera', r.tardo > 0 && /cotiza veinte camisetas a dieciocho mil quinientos para Laura/.test(r.tu), r)
    ok('sin haber perdido nada de lo dicho', !r.perdido, r.perdido)
    await p.waitForTimeout(500)
    // contesta la pregunta que le hizo, sin tocar nada
    await di(p, ['sí', 400, 'apruébala'])
    r = await hasta(p, (r) => /aprobada/i.test(r.dice), 9000)
    ok('y contesta la pregunta sin volver a tocar', r.tardo > 0, r)
  })
  await caso('Una orden completa no hace esperar', {}, async (p) => {
    await di(p, ['cuenta cinco minutos'])
    await mic(p)
    const r = await hasta(p, (r) => r.aro === 'tiempo')
    ok(`contesta poco después de la última palabra (${r.desde} ms)`, r.tardo > 0 && r.desde < 2200, r)
  })
  await caso('Se demora en dar el permiso', { permiso: 'prompt' }, async (p) => {
    await di(p, ['cuenta cinco minutos'])
    await p.evaluate(() => (window.__lento = 900))
    await mic(p)
    await p.waitForTimeout(1200)
    let r = await lee(p)
    ok('mientras tanto le dice qué hacer', /permite el micrófono/i.test(r.dice), r)
    // justo antes de que se cumplan los 3,5 segundos que antes lo daban por perdido
    await p.waitForTimeout(2000)
    await p.evaluate(() => window.__cambiaPermiso('granted'))
    r = await hasta(p, (r) => r.aro === 'tiempo')
    ok('la oye igual', r.tardo > 0 && r.mic, r)
  })
  await caso('Dijo que no, y después lo permite', { permiso: 'denied' }, async (p) => {
    await mic(p)
    let r = await hasta(p, (r) => /sin permiso/i.test(r.dice), 5000)
    ok('le dice dónde se activa', r.tardo > 0 && /ícono/.test(r.dice) && r.mic, r)
    await p.evaluate(() => window.__cambiaPermiso('granted'))
    r = await hasta(p, (r) => /ya te puedo oír/i.test(r.dice), 3000)
    ok('al permitirlo se entera sin recargar', r.tardo >= 0, r)
    await di(p, ['cuenta cinco minutos'])
    await mic(p)
    r = await hasta(p, (r) => r.aro === 'tiempo')
    ok('y oye', r.tardo > 0, r)
  })
  for (const falla of ['muerta', 'aborted', 'network'])
    await caso(`El micrófono falla una vez al abrir (${falla})`, {}, async (p) => {
      await p.evaluate((f) => window.__fallas.push(f), falla)
      await di(p, ['cuenta cinco minutos'])
      await mic(p)
      const r = await hasta(p, (r) => r.aro === 'tiempo')
      ok('lo intenta otra vez solo, y oye', r.tardo > 0 && r.abre.length === 2, r)
    })
  await caso('El micrófono abre sin avisar nunca (colgada)', {}, async (p) => {
    await p.evaluate(() => window.__fallas.push('colgada'))
    await di(p, ['cuenta cinco minutos'])
    await mic(p)
    const r = await hasta(p, (r) => r.aro === 'tiempo')
    ok('lo suelta y lo vuelve a pedir', r.tardo > 0 && r.abre.length === 2, r)
  })
  await caso('El micrófono abre, pero el servicio del navegador no contesta nunca', {}, async (p) => {
    await p.evaluate(() => window.__fallas.push(...Array(12).fill('muerta')))
    await mic(p)
    let r = await hasta(p, (r) => /servicio de voz no respondió/i.test(r.dice), 9000)
    ok('dice que falló el servicio, no el micrófono', r.tardo > 0 && r.mic, r)
    await mic(p)
    await p.waitForTimeout(600)
    r = await hasta(p, (r) => /escríbeme/i.test(r.dice), 9000)
    ok('y ofrece escribir, sin esconder el micrófono', r.tardo >= 0 && r.mic, r)
  })
  await caso('Una extensión o un asistente retiene el micrófono', { micro: 'colgado' }, async (p) => {
    await mic(p)
    const r = await hasta(p, (r) => /otra ventana/i.test(r.dice), 12_000)
    ok(`lo descubre y dice cómo salir (${r.tardo} ms)`, r.tardo > 0 && r.tardo < 6000 && /extensión o un asistente/.test(r.dice) && r.mic, r)
    await p.locator('.og__campo').fill('cuenta 5 minutos')
    await p.keyboard.press('Enter')
    ok('y escribirle sigue funcionando', (await hasta(p, (r) => r.aro === 'tiempo', 3000)).tardo >= 0)
  })
  for (const [micro, que, n] of [
    ['sistema', /tu Mac no le deja usar el micrófono.*Privacidad y seguridad/i, 'El navegador tiene permiso y el Mac se lo niega'],
    ['ocupado', /otra aplicación está usando el micrófono/i, 'Otra aplicación tiene el micrófono'],
    ['cerrado', /elige «Permitir»/i, 'Cerró el aviso sin contestar'],
    ['ninguno', /no encontré un micrófono/i, 'No hay micrófono conectado'],
  ])
    await caso(n, { micro }, async (p) => {
      await mic(p)
      const r = await hasta(p, (r) => que.test(r.dice), 6000)
      ok('lo dice con sus palabras y enseguida', r.tardo > 0 && r.tardo < 3500 && r.mic, r)
    })
  await caso('El micrófono de siempre está mudo y hay otro conectado', { sonido: 'apagado', otros: ['AirPods de Ana', 'Cámara Logitech'] }, async (p) => {
    await mic(p)
    let r = await hasta(p, (r) => /no me llega sonido/i.test(r.dice), 12_000)
    await p.waitForTimeout(200)
    const bs = p.locator('.og__micros button')
    ok('ofrece los otros por su nombre', (await bs.allTextContents()).join('|') === 'AirPods de Ana|Cámara Logitech', await bs.allTextContents())
    await di(p, ['cuenta cinco minutos'])
    await bs.first().click()
    r = await hasta(p, (r) => r.aro === 'tiempo')
    const s = await p.evaluate(() => ({ pide: window.__pide, pista: window.__pista }))
    ok('y con un toque oye por ese', r.tardo > 0 && s.pide.at(-1) === 'm1' && s.pista === 'AirPods de Ana', { r, s })
    ok('ya no los ofrece', !(await p.locator('.og__micros').isVisible()))
    await di(p, ['cuánto falta'])
    await p.waitForTimeout(3500)
    await mic(p)
    await hasta(p, (r) => /faltan/i.test(r.dice), 9000)
    ok('la próxima vez usa el mismo', (await p.evaluate(() => window.__pide.at(-1))) === 'm1')
  })
  await caso('El idioma del equipo no está en la lista', { idiomas: ['es-419', 'es'] }, async (p) => {
    await p.evaluate(() => window.__fallas.push('language-not-supported'))
    await di(p, ['cuenta cinco minutos'])
    await mic(p)
    const r = await hasta(p, (r) => r.aro === 'tiempo')
    ok('pide español de Colombia, y si no está, otro', r.tardo > 0 && r.abre.join() === 'es-CO+,es-US+', r)
  })
  await caso('El micrófono está apagado', { sonido: 'apagado' }, async (p) => {
    await mic(p)
    const r = await hasta(p, (r) => /no me llega sonido/i.test(r.dice), 12_000)
    ok('dice cuál es el que no suena', r.tardo > 0 && /«Micrófono de prueba»/.test(r.dice) && r.mic, r)
  })
  await caso('Llega voz y no se entiende', { sonido: 'voz' }, async (p) => {
    await mic(p)
    const r = await hasta(p, (r) => /no entendí las palabras/i.test(r.dice), 12_000)
    ok('no le dice que no la oyó', r.tardo > 0, r)
  })
  await caso('Nadie habla', {}, async (p) => {
    await mic(p)
    const r = await hasta(p, (r) => /no te oí/i.test(r.dice) && r.aro !== 'escucha', 12_000)
    ok('se cierra solo y lo dice', r.tardo > 0 && r.mic, r)
  })
  await caso('Varias maneras de oír lo mismo', {}, async (p) => {
    await di(p, ['agéndame', 900, ['con laura del martes han las tres', 'con Laura el martes a las tres']])
    await mic(p)
    const r = await hasta(p, (r) => /3:00/.test(r.dice))
    ok('se queda con la que tiene sentido', r.tardo > 0 && /Laura/.test(r.dice), r)
  })
  await caso('Dictar una reunión con pausas', {}, async (p) => {
    await di(p, ['hay que enviar la propuesta el viernes', 2600, 'Laura llama al proveedor', 3000, 'y nos vemos el lunes a las tres'])
    await p.locator('.og__modes button').nth(4).click()
    await p.waitForTimeout(400)
    await p.locator('.og__acc [data-id="dictar"]').click()
    await p.waitForTimeout(11_500)
    await mic(p)
    const r = await hasta(p, (r) => /guardé/i.test(r.dice), 6000)
    ok('las pausas no la cortan', r.tardo >= 0 && /propuesta/.test(r.tu) && /lunes/.test(r.tu), r)
  })
  await b.close()
  console.log(mal ? `\n${mal} por revisar` : '\nla voz en verde')
  process.exit(mal ? 1 : 0)
})()
