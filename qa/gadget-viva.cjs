// El Ocean Gadget con la voz en vivo encendida (`?viva`, solo en esta máquina): el micrófono, el sonido y la página son de verdad; el
// servicio se imita aquí con su protocolo (elevenlabs.io/docs, revisado el 28-dic-2026). Se mira lo que le pasa a la persona y también
// lo que sale de su navegador: que el sonido vaya bien, que no se pierda el comienzo, y que si algo falla la conversación siga.
// Uso: node qa/gadget-viva.cjs http://localhost:4175/ [caso] — termina en «la voz en vivo, en verde».
const { execFileSync } = require('child_process')
const http = require('http')
const { chromium } = require('playwright')
const { mapa, OYE } = require('./voces.cjs')
const base = (process.argv[2] || 'http://localhost:4175/').replace(/\/?$/, '/')
const solo = process.argv[3]
let mal = 0
const ok = (n, si, x) => {
  if (!si) mal++
  console.log(`  ${si ? '✓' : '✗'} ${n}${si ? '' : `  → ${JSON.stringify(x)}`}`)
}
const duerme = (ms) => new Promise((ok) => setTimeout(ok, ms))

// lo que «dice» la persona: una voz de verdad (una de las grabaciones), un silencio, y otra vez
const VOZ = '/tmp/og-voz-prueba.wav', NADA = '/tmp/og-silencio.wav'
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', 'public/v19/voz/es/0c8y71y.mp3', '-af', 'atrim=0:3.2,adelay=350,apad=pad_dur=60', '-ar', '48000', '-ac', '1', VOZ])
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', '60', NADA])

// la voz en vivo llega de a pedazos, como la manda el servicio: aquí la sirve un servidor aparte, con pedazos impares y pausas
const tono = Buffer.alloc(24_000 * 2 * 1.4)
for (let i = 0; i < tono.length / 2; i++) tono.writeInt16LE(Math.round(9000 * Math.sin((2 * Math.PI * 220 * i) / 24_000)), i * 2)
let lento = 0
const sirve = http.createServer(async (req, res) => {
  let b = ''
  for await (const x of req) b += x
  await duerme(120 + lento)
  res.writeHead(200, { 'Content-Type': 'application/octet-stream' })
  for (let i = 0; i < tono.length && !res.destroyed; i += 4801) res.write(tono.subarray(i, i + 4801)), await duerme(25)
  res.end()
}).listen(4197)

/** cómo suena lo que llega en vivo: cada pedazo tiene que empezar justo donde termina el anterior */
const COSTURAS = () => {
  window.__trozos = []
  const { start } = AudioBufferSourceNode.prototype
  AudioBufferSourceNode.prototype.start = function (t = 0, ...a) {
    if (this.buffer && this.buffer.sampleRate === this.context.sampleRate && this.buffer.duration < 1.2 && t > 0) window.__trozos.push([Math.round(t * this.context.sampleRate), this.buffer.length])
    return start.call(this, t, ...a)
  }
  window.__pistas = []
  const g = MediaDevices.prototype.getUserMedia
  MediaDevices.prototype.getUserMedia = async function getUserMedia(o) {
    const f = await g.call(this, o)
    window.__pistas.push(...f.getAudioTracks())
    return f
  }
}
/** el reconocimiento del navegador, de respaldo: oye lo que haya en la cola */
const RESPALDO = (hay) => {
  delete window.SpeechRecognition
  delete window.webkitSpeechRecognition
  window.__respaldo = 0
  window.__cola = []
  if (!hay) return
  window.webkitSpeechRecognition = class {
    start() {
      window.__respaldo++
      this.vivo = true
      setTimeout(() => {
        if (!this.vivo) return
        this.onstart?.()
        const f = window.__cola.shift()
        if (f) setTimeout(() => this.vivo && this.onresult?.({ resultIndex: 0, results: { length: 1, 0: { isFinal: true, length: 1, 0: { transcript: f, confidence: 0.9 } } } }), 300)
      }, 80)
    }
    stop() { if (this.vivo) (this.vivo = false), setTimeout(() => this.onend?.(), 40) }
    abort() { this.vivo = false }
  }
}

;(async () => {
  const frases = await mapa()
  const lanza = (wav) => chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`] })
  const con = { voz: await lanza(VOZ), nada: await lanza(NADA) }

  const abre = async ({ sonido = 'voz', navegador = true, ua, tel = false, api, lang = 'es' } = {}) => {
    const c = await con[sonido].newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1440, height: 812 }, isMobile: tel, hasTouch: tel, locale: 'es-CO', timezoneId: 'America/Bogota', permissions: ['microphone'], ...(ua ? { userAgent: ua } : {}) })
    const p = await c.newPage()
    /** lo que pasó afuera del navegador */
    p.fue = { fichas: 0, dichas: [], abiertos: [], pcm: [], commits: 0, cerro: 0 }
    /** lo que la persona va a decir, una frase por cada vez que se abre */
    p.dira = []
    await p.addInitScript(OYE, frases)
    await p.addInitScript(COSTURAS)
    await p.addInitScript(RESPALDO, navegador)
    p.on('pageerror', (e) => ok('sin errores', false, e.message))
    await p.route('**/api/voz', async (r) => {
      const b = r.request().postDataJSON()
      if (b.que === 'oye') p.fue.fichas++
      else p.fue.dichas.push(b.texto)
      const x = await api?.(b, p)
      if (x) return x.status ? r.fulfill({ status: x.status, json: { ok: false } }) : r.abort()
      if (b.que === 'oye') return await duerme(180), r.fulfill({ json: { ok: true, ficha: `ficha-${p.fue.fichas}`, modelo: 'scribe_v3_live' } })
      return r.continue({ url: 'http://localhost:4197/' })
    })
    await p.routeWebSocket(/^wss:\/\/api\.elevenlabs\.io\//, (ws) => {
      const q = Object.fromEntries(new URL(ws.url()).searchParams)
      p.fue.abiertos.push(q)
      const plan = p.dira.shift() ?? { texto: '' }
      if (plan.cierra === 'ya') return void setTimeout(() => ws.close({ code: 1008, reason: 'no' }), 60)
      if (plan.error) return void setTimeout(() => ws.send(JSON.stringify({ message_type: plan.error, error: plan.error })), 80)
      const manda = (m) => { try { ws.send(JSON.stringify(m)) } catch {} }
      setTimeout(() => manda({ message_type: 'session_started', session_id: 's', config: {} }), 60)
      const w = plan.texto.split(' ')
      let n = 0, empezo = 0, pcm = [], partes = plan.pausas ? plan.texto.split(' | ') : null
      p.fue.pcm.push(pcm)
      const reloj = setInterval(() => {
        if (!empezo) return
        const van = Math.floor((Date.now() - empezo - 500) / 230)
        if (partes) return
        if (van > n && n < w.length && w[0]) {
          n = Math.min(van, w.length)
          manda({ message_type: 'partial_transcript', text: w.slice(0, n).join(' '), turn_probability: n === w.length ? 0.95 : 0.1 })
          if (plan.cierra === 'a medias' && n >= w.length) clearInterval(reloj), setTimeout(() => ws.close({ code: 1011, reason: 'se cayó' }), 50)
        }
      }, 40)
      if (partes) {
        // al dictar, el servicio va cerrando cada pedazo
        let t = 700
        for (const x of partes) setTimeout(() => manda({ message_type: 'partial_transcript', text: x }), t), setTimeout(() => manda({ message_type: 'committed_transcript', text: x }), t + 900), (t += 2200)
      }
      ws.onMessage((m) => {
        const d = JSON.parse(m)
        if (d.audio_base_64) (empezo ||= Date.now()), pcm.push(Buffer.from(d.audio_base_64, 'base64'))
        if (d.commit) p.fue.commits++, clearInterval(reloj), plan.mudo || setTimeout(() => manda({ message_type: 'committed_transcript', text: partes ? '' : (plan.final ?? w.slice(0, Math.max(n, 0)).join(' ')) }), 140)
      })
      ws.onClose(() => (p.fue.cerro++, clearInterval(reloj)))
    })
    await p.goto(`${base}?lang=${lang}&nointro=1&viva=1`, { waitUntil: 'load' })
    await p.evaluate((tel) => {
      const o = document.querySelector(tel ? '[data-og-caja]' : '[data-og]'), r = o.getBoundingClientRect()
      scrollTo({ top: r.top + scrollY + (tel ? -60 : 0.98 * (r.height - innerHeight)), behavior: 'instant' })
    }, tel)
    await p.waitForFunction(() => document.querySelector('.og__pantalla')?.style.opacity?.startsWith('1') && document.querySelector('.og__mic'), null, { timeout: 30_000 })
    await p.waitForTimeout(400)
    return p
  }
  const lee = (p) => p.evaluate(() => ({ tu: document.querySelector('.og__tu').textContent, dice: document.querySelector('.og__dice').textContent, acc: [...document.querySelectorAll('.og__acc button')].map((x) => x.textContent).join('/'), aro: document.querySelector('.og__aro')?.dataset.estado, mic: !document.querySelector('.og__mic').hidden, oye: document.querySelector('.og__mic').getAttribute('aria-pressed'), voces: window.__voces, respaldo: window.__respaldo, vivas: window.__pistas.filter((t) => t.readyState === 'live').length, foco: document.activeElement?.className }))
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

  await caso('Una conversación entera, sin volver a tocar', {}, async (p) => {
    p.dira.push({ texto: 'Cotiza 20 camisetas a $18.500 para Laura', final: 'Cotiza 20 camisetas a $18.500 para Laura.' }, { texto: 'Sí, apruébala', final: 'Sí, apruébala.' })
    await mic(p)
    let r = await hasta(p, (r) => /^Cotiza 20/.test(r.tu), 6000)
    ok('las palabras aparecen mientras habla', r.tardo > 0 && r.aro === 'escucha', r)
    r = await hasta(p, (r) => /\$ 370\.000 para Laura/.test(r.dice))
    ok('entiende la frase con su puntuación', r.tardo > 0, r)
    r = await hasta(p, () => p.fue.dichas.length > 0, 3000)
    ok('la dice completa, con el nombre y la cifra en palabras', p.fue.dichas[0] === 'Son trescientos setenta mil pesos para Laura. ¿La apruebo?', p.fue.dichas)
    ok('y con el micrófono apagado', r.vivas === 0, r)
    r = await hasta(p, (r) => /aprobada/i.test(r.dice), 12_000)
    ok('oye la respuesta sin que la persona toque nada', r.tardo > 0 && p.fue.abiertos.length === 2, { r, f: p.fue.abiertos.length })
    r = await hasta(p, (r) => r.voces.length > 0, 3000)
    ok('lo que está grabado sale de la grabación, no del servicio', r.voces[0] === 'Aprobada por trescientos setenta mil pesos. Tu PDF está listo.' && p.fue.dichas.length === 1, { v: r.voces, d: p.fue.dichas })
    const q = p.fue.abiertos[0]
    ok('se conecta con la ficha de un solo uso y nada más', q.token === 'ficha-1' && p.fue.abiertos[1].token === 'ficha-2' && q.model_id === 'scribe_v3_live' && q.audio_format === 'pcm_16000' && q.language_code === 'es' && q.commit_strategy === 'manual', q)
    const pcm = Buffer.concat(p.fue.pcm[0]), xs = new Int16Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.length))
    let pico = 0, cruces = 0
    for (let i = 1; i < xs.length; i++) (pico = Math.max(pico, Math.abs(xs[i]))), xs[i] >= 0 !== xs[i - 1] >= 0 && cruces++
    ok(`le llega la voz, a 16.000 muestras (${(xs.length / 16000).toFixed(1)} s, pico ${pico})`, pico > 2000 && xs.length > 16000 * 2, { pico, n: xs.length })
    const t = await p.evaluate(() => window.__trozos)
    const rotas = t.slice(1).filter(([a], i) => Math.abs(a - (t[i][0] + t[i][1])) > 1)
    ok(`la voz que va llegando suena sin rendijas (${t.length} pedazos)`, t.length > 3 && !rotas.length, { t, rotas })
    ok('no se usa el oído del navegador', r.respaldo === 0)
  })
  await caso('El comienzo de la frase no se pierde aunque el servicio se demore', { api: async (b) => void (b.que === 'oye' && (await duerme(900))) }, async (p) => {
    p.dira.push({ texto: 'Cuenta cinco minutos' })
    await mic(p)
    const r = await hasta(p, (r) => r.aro === 'tiempo')
    const s = Buffer.concat(p.fue.pcm[0] ?? [Buffer.alloc(0)]).length / 32_000
    ok(`mandó también lo que se dijo mientras abría (${s.toFixed(1)} s de sonido)`, r.tardo > 0 && s > 1.9, { r, s })
  })
  for (const [n, o, plan] of [
    ['La clave no está puesta (503)', { api: async (b) => (b.que === 'oye' ? { status: 503 } : null) }, null],
    ['Se acabó el cupo (429)', { api: async (b) => (b.que === 'oye' ? { status: 429 } : null) }, null],
    ['El servicio cierra apenas abre', {}, { cierra: 'ya', texto: '' }],
    ['El servicio dice que no hay saldo', {}, { error: 'quota_exceeded', texto: '' }],
  ])
    await caso(n, o, async (p) => {
      if (plan) p.dira.push(plan)
      await p.evaluate(() => window.__cola.push('cuenta cinco minutos', 'cuánto falta'))
      await mic(p)
      let r = await hasta(p, (r) => r.aro === 'tiempo', 9000)
      ok('sigue con el oído del navegador, en el mismo toque', r.tardo > 0 && r.respaldo === 1, r)
      if (plan?.cierra) return
      await p.waitForTimeout(3200)
      const antes = p.fue.fichas
      await mic(p)
      r = await hasta(p, (r) => /faltan/i.test(r.dice), 9000)
      ok('y en esta visita no vuelve a insistir', r.tardo > 0 && p.fue.fichas === antes && r.respaldo === 2, { r, f: p.fue.fichas })
    })
  await caso('El servicio se cae a mitad de frase', {}, async (p) => {
    p.dira.push({ texto: 'Cuenta cinco minutos', cierra: 'a medias' })
    await mic(p)
    const r = await hasta(p, (r) => r.aro === 'tiempo', 9000)
    ok('usa lo que alcanzó a oír', r.tardo > 0 && r.respaldo === 0, r)
  })
  await caso('No llega la versión final', {}, async (p) => {
    p.dira.push({ texto: 'Cuenta cinco minutos', mudo: true })
    await mic(p)
    const r = await hasta(p, (r) => r.aro === 'tiempo', 9000)
    ok('no se queda esperándola', r.tardo > 0, r)
  })
  await caso('La voz no llega a tiempo', { api: async (b) => void (b.que === 'di' && (await duerme(4000))) }, async (p) => {
    p.dira.push({ texto: 'Cotiza 20 camisetas a 18.500 para Laura' })
    await mic(p)
    await hasta(p, (r) => /para Laura/.test(r.dice))
    const r = await hasta(p, (r) => r.voces.length > 0, 6000)
    ok(`dice la frase general grabada (${r.tardo} ms)`, r.tardo > 0 && r.tardo < 4000 && /¿la apruebo\?/i.test(r.voces[0] ?? '') && !/ROBOT/.test(r.voces.join()), r)
  })
  await caso('Interrumpirlo mientras habla', {}, async (p) => {
    await p.locator('.og__son').click()
    await p.locator('.og__son').click()
    if ((await p.locator('.og__son').getAttribute('aria-pressed')) !== 'true') await p.locator('.og__son').click()
    await p.locator('.og__campo').fill('cotiza 20 camisetas a 18.500 para Laura')
    await p.keyboard.press('Enter')
    await hasta(p, () => p.fue.dichas.length > 0, 4000)
    await p.waitForTimeout(500)
    p.dira.push({ texto: 'Mejor 30' })
    await mic(p)
    const r = await hasta(p, (r) => /\$ 555\.000/.test(r.dice), 9000)
    ok('se calla y escucha', r.tardo > 0, r)
  })
  await caso('El micrófono está mudo', { sonido: 'nada' }, async (p) => {
    await mic(p)
    const r = await hasta(p, (r) => /no me llega sonido/i.test(r.dice), 6000)
    ok(`lo descubre enseguida (${r.tardo} ms) y lo suelta`, r.tardo > 0 && r.tardo < 4500 && r.vivas === 0, r)
  })
  await caso('Habla y no se entiende nada', {}, async (p) => {
    p.dira.push({ texto: '' })
    await mic(p)
    const r = await hasta(p, (r) => /no entendí las palabras/i.test(r.dice), 13_000)
    ok('lo dice así, y no que «no te oí»', r.tardo > 0 && r.oye === 'false', r)
  })
  await caso('Toca para terminar', {}, async (p) => {
    p.dira.push({ texto: 'Cuenta cinco minutos', final: 'Cuenta cinco minutos.' })
    await mic(p)
    await hasta(p, (r) => /cinco/.test(r.tu), 6000)
    await mic(p)
    const r = await hasta(p, (r) => r.aro === 'tiempo', 3000)
    ok('usa lo que va', r.tardo >= 0 && p.fue.commits === 1, r)
  })
  await caso('Se va de la sección mientras escucha', {}, async (p) => {
    p.dira.push({ texto: 'Cuenta cinco minutos' })
    await mic(p)
    await hasta(p, (r) => r.vivas === 1, 4000)
    await p.evaluate(() => document.querySelector('#contacto').scrollIntoView({ behavior: 'instant' }))
    await p.waitForTimeout(700)
    const r = await lee(p)
    ok('el micrófono se apaga y la conexión se cierra', r.vivas === 0 && r.oye === 'false', r)
  })
  await caso('Dictar una reunión', {}, async (p) => {
    p.dira.push({ texto: 'Hay que enviar la propuesta el viernes. | Laura llama al proveedor. | Y nos vemos el lunes a las tres.', pausas: true })
    await p.locator('.og__modes button').nth(4).click()
    await p.waitForTimeout(400)
    await p.locator('.og__acc [data-id="dictar"]').click()
    await hasta(p, (r) => /lunes/.test(r.tu), 16_000)
    await p.waitForTimeout(1200)
    await mic(p)
    const r = await hasta(p, (r) => /guardé/i.test(r.dice), 6000)
    ok('junta todos los pedazos', r.tardo >= 0 && /propuesta.*proveedor.*lunes/.test(r.tu) && p.fue.abiertos[0].commit_strategy === 'vad', { r, q: p.fue.abiertos })
  })
  const INSTA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/23A341 Instagram 402.0.0.30.80 (iPhone17,1; iOS 27_2; es_CO; es; scale=3.00; 1206x2622; 800000000) Safari/604.1'
  await caso('Dentro de Instagram, donde el navegador no sabe oír', { navegador: false, tel: true, ua: INSTA }, async (p) => {
    p.dira.push({ texto: 'Cuenta cinco minutos' })
    await mic(p)
    const r = await hasta(p, (r) => r.aro === 'tiempo', 9000)
    ok('ahora sí se le puede hablar', r.tardo > 0, r)
  })
  await caso('Dentro de Instagram y sin servicio', { navegador: false, tel: true, ua: INSTA, api: async () => ({ status: 503 }) }, async (p) => {
    await mic(p)
    let r = await hasta(p, (r) => /servicio de voz no respondió/i.test(r.dice), 6000)
    ok('lo dice', r.tardo > 0, r)
    await mic(p)
    await p.waitForTimeout(300)
    r = await lee(p)
    ok('y el siguiente toque abre el teclado', /og__campo/.test(r.foco), r)
  })
  await caso('La nota de privacidad dice con quién se procesa la voz', {}, async (p) => {
    ok('nombra el servicio', /ElevenLabs/.test(await p.locator('.og__nota').textContent()), await p.locator('.og__nota').textContent())
  })
  await caso('En inglés', { lang: 'en' }, async (p) => {
    if (!/^\/en/.test(new URL(p.url()).pathname)) await p.goto(`${base}en?nointro=1&viva=1`, { waitUntil: 'load' }), await p.evaluate(() => { const r = document.querySelector('[data-og]').getBoundingClientRect(); scrollTo({ top: r.top + scrollY + 0.98 * (r.height - innerHeight), behavior: 'instant' }) }), await p.waitForFunction(() => document.querySelector('.og__pantalla')?.style.opacity?.startsWith('1'), null, { timeout: 30_000 }), await p.waitForTimeout(400)
    p.dira.push({ texto: 'Quote 20 shirts at $18.50 for Mike', final: 'Quote 20 shirts at $18.50 for Mike.' })
    await mic(p)
    const r = await hasta(p, (r) => /\$370\.00 for Mike|\$370 for Mike/.test(r.dice), 9000)
    await p.waitForTimeout(900)
    ok('oye y contesta en inglés', r.tardo > 0 && p.fue.abiertos[0].language_code === 'en' && /for Mike/.test(p.fue.dichas[0] ?? ''), { r, f: p.fue.dichas })
  })
  await con.voz.close()
  await con.nada.close()
  sirve.close()
  console.log(mal ? `\n${mal} por revisar` : '\nla voz en vivo, en verde')
  process.exit(mal ? 1 : 0)
})()
