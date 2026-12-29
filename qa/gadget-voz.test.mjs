/**
 * La voz del gadget por dentro, sin navegador ni red: la función que la pide (topes, permisos, qué deja en el registro), cómo se
 * pasa el sonido de una velocidad a otra, cuándo se da por terminada una frase y qué causa se le cuenta a la persona si el micrófono
 * no abre. Con el navegador se prueba en qa/gadget-voz.cjs.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { atiende, LARGO, olvida, puente, VOCES } from '../api/voz.js'
import { causaDe, Nivel, nombreLimpio } from '../src/v19/gadget/micro.ts'
import { a16, de16, Remuestra } from '../src/v19/gadget/remuestra.ts'
import { turno } from '../src/v19/gadget/turno.ts'

const ENV = { ELEVENLABS_API_KEY: 'clave-de-mentira', VERCEL_ENV: 'production' }
const pedido = (body, mas = {}) => ({ method: 'POST', headers: { origin: 'https://ocean.test', host: 'ocean.test', 'content-type': 'application/json', ...mas.headers }, body, ip: mas.ip ?? '1.1.1.1', size: Buffer.byteLength(JSON.stringify(body ?? '')), ...(mas.method ? { method: mas.method } : {}) })
/** un servicio de mentira que anota lo que le piden */
const servicio = (contesta) => {
  const van = []
  return Object.assign(async (url, o) => (van.push({ url, ...o }), contesta(url, o)), { van })
}
const audio = () => new Response(new Uint8Array([1, 0, 2, 0]), { status: 200 })
const ficha = () => Response.json({ token: 'sutkn_uno' })

test('la voz: solo desde la propia web, en los tres idiomas y con frases cortas', async () => {
  olvida()
  const s = servicio(audio)
  for (const [lang, voz] of Object.entries(VOCES)) {
    const r = await atiende(pedido({ que: 'di', lang, texto: 'Hola' }), ENV, s)
    assert.equal(r.status, 200)
    assert.ok(r.audio)
    assert.match(s.van.at(-1).url, new RegExp(`/text-to-speech/${voz}/stream\\?output_format=pcm_24000$`))
    assert.equal(JSON.parse(s.van.at(-1).body).language_code, lang)
  }
  assert.equal(s.van[0].headers['xi-api-key'], ENV.ELEVENLABS_API_KEY)
  const antes = s.van.length
  for (const [p, estado] of [
    [pedido({ que: 'di', lang: 'es', texto: 'Hola' }, { headers: { origin: 'https://otra.test' } }), 403],
    [pedido({ que: 'di', lang: 'es', texto: 'Hola' }, { headers: { origin: undefined } }), 403],
    [pedido({ que: 'di', lang: 'es', texto: 'Hola' }, { headers: { 'content-type': 'text/plain' } }), 415],
    [pedido(null, { method: 'GET' }), 405],
    [pedido({ que: 'di', lang: 'fr', texto: 'Hola' }), 422],
    [pedido({ que: 'di', lang: 'toString', texto: 'Hola' }), 422],
    [pedido({ que: 'di', lang: 'es', texto: '   ' }), 422],
    [pedido({ que: 'di', lang: 'es', texto: 'a'.repeat(LARGO + 1) }), 422],
    [pedido({ que: 'di', lang: 'es', texto: 'a'.repeat(5000) }), 413],
    [pedido({ que: 'otra', lang: 'es' }), 422],
  ]) assert.equal((await atiende(p, ENV, s)).status, estado)
  assert.equal(s.van.length, antes, 'lo que no se acepta no llega al servicio')
})

test('el oído: una ficha de un solo uso y corta, nunca la clave', async () => {
  olvida()
  const s = servicio(ficha)
  const r = await atiende(pedido({ que: 'oye', lang: 'es' }), ENV, s)
  assert.deepEqual(r.json, { ok: true, ficha: 'sutkn_uno', modelo: 'scribe_v3_live' })
  assert.match(s.van[0].url, /single-use-token\/realtime_scribe\?max_session_duration_seconds=90$/)
  await atiende(pedido({ que: 'oye', lang: 'es', largo: true }), ENV, s)
  assert.match(s.van[1].url, /=600$/)
  assert.doesNotMatch(JSON.stringify(r), /clave-de-mentira/)
})

test('la voz tiene topes por persona y por día, y se puede apagar', async () => {
  olvida()
  const s = servicio(audio), f = 'x'.repeat(400)
  let van = 0
  while ((await atiende(pedido({ que: 'di', lang: 'es', texto: f }), ENV, s, 1000)).status === 200) van++
  assert.ok(van * 400 <= 7000 && van > 10, `${van} frases largas`)
  // otra persona sigue, y a la primera se le pasa en diez minutos
  assert.equal((await atiende(pedido({ que: 'di', lang: 'es', texto: f }, { ip: '2.2.2.2' }), ENV, s, 1000)).status, 200)
  assert.equal((await atiende(pedido({ que: 'di', lang: 'es', texto: f }), ENV, s, 1000 + 11 * 60_000)).status, 200)
  olvida()
  let n = 0
  while ((await atiende(pedido({ que: 'di', lang: 'es', texto: f }, { ip: `9.9.${n >> 8}.${n & 255}` }), ENV, s, 1000)).status === 200) n++
  assert.ok(n * 400 <= 120_000 && n > 250, `al día, ${n} frases largas entre todos`)
  assert.equal((await atiende(pedido({ que: 'di', lang: 'es', texto: f }, { ip: '8.8.8.8' }), ENV, s, 1000 + 86_400_000)).status, 200, 'al otro día vuelve')
  for (const env of [{ ...ENV, VOZ_APAGADA: '1' }, { ...ENV, ELEVENLABS_API_KEY: '' }, {}]) assert.deepEqual(await atiende(pedido({ que: 'oye', lang: 'es' }), env, s), { status: 503, json: { ok: false, error: 'apagada' } })
})

test('si el servicio falla se dice corto, y en el registro nunca queda lo que se dijo', async () => {
  olvida()
  const dicho = 'cotización secreta para Laura', log = []
  const era = console.error
  console.error = (...x) => log.push(x.join(' '))
  try {
    for (const s of [servicio(() => Response.json({ detail: { status: 'quota_exceeded', message: `no alcanza para: ${dicho}` } }, { status: 401 })), servicio(() => Promise.reject(new Error('sin red')))]) {
      const r = await atiende(pedido({ que: 'di', lang: 'es', texto: dicho }), ENV, s)
      assert.deepEqual(r, { status: 502, json: { ok: false, error: 'servicio' } })
      assert.equal((await atiende(pedido({ que: 'oye', lang: 'es' }), ENV, s)).status, 502)
    }
  } finally {
    console.error = era
  }
  assert.match(log.join('\n'), /quota_exceeded/)
  assert.doesNotMatch(log.join('\n'), /Laura|clave-de-mentira/)
  // en producción no se puede cambiar la voz ni el modelo desde afuera
  const s = servicio(audio)
  await atiende(pedido({ que: 'di', lang: 'es', texto: 'Hola', voz: 'a'.repeat(20), modelo: 'eleven_caro', ajustes: { speed: 9 } }), ENV, s)
  assert.ok(s.van[0].url.includes(VOCES.es))
  assert.deepEqual(Object.keys(JSON.parse(s.van[0].body)).sort(), ['language_code', 'model_id', 'text'])
})

test('sin clave propia, la voz pasa por n8n: se presenta con un token y nunca muestra el secreto', async () => {
  olvida()
  const secreto = 'https://n8n.test/webhook/una-ruta-secreta', env = { BAJA_WEBHOOK_URL: secreto, VERCEL_ENV: 'preview' }
  const s = servicio((_, o) => (JSON.parse(o.body).que === 'oye' ? ficha() : audio()))
  const oye = await atiende(pedido({ que: 'oye', lang: 'es' }), env, s), di = await atiende(pedido({ que: 'di', lang: 'es', texto: 'Hola' }), env, s)
  assert.deepEqual(oye.json, { ok: true, ficha: 'sutkn_uno', modelo: 'scribe_v3_live' })
  assert.ok(di.audio)
  const { huella } = (await atiende(pedido({ que: 'huella', lang: 'es' }), env, s)).json
  for (const v of s.van) {
    assert.match(v.url, new RegExp(`^https://n8n\\.test/webhook/voz-${huella.slice(0, 24)}$`))
    // el flujo comprueba el token con su huella; la huella sola no sirve para entrar
    assert.equal(createHash('sha256').update(JSON.parse(v.body).token).digest('hex'), huella)
    assert.doesNotMatch(v.url + v.body, /una-ruta-secreta/)
  }
  assert.doesNotMatch(JSON.stringify([oye, di.status]), new RegExp(`una-ruta-secreta|${puente(env).token}`))
  assert.deepEqual(JSON.parse(s.van[1].body).cuerpo, { text: 'Hola', model_id: 'eleven_v4_turbo', language_code: 'es' })
  // con clave propia no se usa; en producción, solo cuando esté encendido, y la huella no se cuenta
  const directo = servicio(audio)
  await atiende(pedido({ que: 'di', lang: 'es', texto: 'Hola' }), { ...ENV, ...env }, directo)
  assert.match(directo.van[0].url, /^https:\/\/api\.elevenlabs\.io\//)
  assert.notEqual((await atiende(pedido({ que: 'huella', lang: 'es' }), { ...env, VERCEL_ENV: 'production' }, s)).status, 200)
  // se acabó lo del día, el flujo está apagado, o contesta algo que no es audio
  for (const [r, estado] of [[() => Response.json({ error: 'dia' }, { status: 429 }), 429], [() => Response.json({ message: 'not registered' }, { status: 404 }), 502], [() => Response.json({ algo: 1 }), 502]])
    assert.equal((await atiende(pedido({ que: 'di', lang: 'es', texto: 'Hola' }), env, servicio(r))).status, estado)
})

test('el sonido pasa de una velocidad a otra sin cortes entre pedazos y sin dejar entrar ruido', () => {
  const onda = (desde, hasta, f, trozo) => {
    const r = new Remuestra(desde, hasta), sale = []
    const x = Float32Array.from({ length: desde }, (_, i) => 0.5 * Math.sin((2 * Math.PI * f * i) / desde))
    for (let i = 0; i < desde; i += trozo) sale.push(...r.pasa(x.subarray(i, i + trozo)))
    let e = 0, s = 0
    for (let i = 500; i < sale.length - 500; i++) (e += (sale[i] - 0.5 * Math.sin((2 * Math.PI * f * i) / hasta)) ** 2), (s += sale[i] ** 2)
    return { largo: sale.length, error: Math.sqrt(e / s), suena: Math.sqrt((2 * s) / (sale.length - 1000)) }
  }
  for (const [d, h] of [[48000, 16000], [44100, 16000], [24000, 48000], [24000, 44100]])
    for (const trozo of [1024, 333]) {
      for (const f of [220, 1000, 3000]) assert.ok(onda(d, h, f, trozo).error < 0.002, `${d}→${h}, ${f} Hz`)
      assert.ok(Math.abs(onda(d, h, 220, trozo).largo - h) < 60)
    }
  // lo que no cabe a 16.000 se quita en vez de volverse ruido
  assert.ok(onda(48000, 16000, 10_000, 1024).suena < 0.001)
  assert.deepEqual([...a16(new Float32Array([0, 1, -1, 2]))], [0, 32767, -32767, 32767])
  assert.ok(Math.abs(de16(new Int16Array([16384]))[0] - 0.5) < 1e-6)
})

test('una frase termina cuando la persona se calla, no antes ni mucho después', () => {
  const base = { abrio: 0, texto: '', palabras: 0, primera: 0, voz: 0, sono: 0, pausa: 0 }
  const habla = { ...base, texto: 'cotiza 20 camisetas a 18.500', primera: 1200, palabras: 3000, voz: 2900, sono: 1500, pausa: 1100 }
  assert.equal(turno({ ...habla, t: 3700 }), 'sigue')
  assert.equal(turno({ ...habla, t: 3730 }), 'fin')
  // las palabras siguen cambiando, o llegan mucho después de la última voz que se oyó (habla muy bajito): se espera más
  assert.equal(turno({ ...habla, t: 3730, palabras: 3600 }), 'sigue')
  assert.equal(turno({ ...habla, t: 4900, palabras: 4300 }), 'sigue')
  assert.equal(turno({ ...habla, t: 5401, palabras: 4300 }), 'fin')
  // el servicio está casi seguro: no se hace esperar. Si le falta algo, sí
  assert.equal(turno({ ...habla, t: 3500, seguro: 0.93 }), 'fin')
  assert.equal(turno({ ...habla, t: 3500, seguro: 0.93, texto: 'cotiza', pausa: 2400 }), 'sigue')
  // sigue hablando aunque el texto venga atrasado
  assert.equal(turno({ ...habla, t: 4200, voz: 4100 }), 'sigue')
  // con un ventilador prendido parece que siempre hablara: mandan las palabras
  assert.equal(turno({ ...habla, t: 5100, voz: 5090 }), 'fin')
  assert.equal(turno({ ...habla, t: 41_300, voz: 41_290, palabras: 41_280 }), 'fin')
  // nadie dijo nada; o suena algo y todavía no llegan palabras
  assert.equal(turno({ ...base, t: 6900 }), 'sigue')
  assert.equal(turno({ ...base, t: 7100 }), 'nada')
  assert.equal(turno({ ...base, t: 7100, voz: 7000, sono: 900 }), 'sigue')
  assert.equal(turno({ ...base, t: 10_100, voz: 10_000, sono: 900 }), 'nada')
})

test('si el micrófono no abre se sabe por qué', () => {
  const e = (name, message = '') => Object.assign(new Error(message), { name })
  // los textos son los que da cada navegador
  for (const [x, causa] of [
    [e('NotAllowedError', 'Permission denied'), 'permiso'],
    [e('NotAllowedError', 'Permission denied by system'), 'sistema'],
    [e('NotAllowedError', 'Permission dismissed'), 'cerrado'],
    [e('NotAllowedError', 'The request is not allowed by the user agent or the platform in the current context.'), 'permiso'],
    [e('NotFoundError', 'Requested device not found'), 'microfono'],
    [e('NotReadableError', 'Could not start audio source'), 'ocupado'],
    [e('AbortError', 'Starting audioinput failed'), 'ocupado'],
    [e('TypeError'), 'sin'],
    [null, 'sin'],
  ]) assert.equal(causaDe(x), causa)
  assert.equal(nombreLimpio('Default - MacBook Pro Microphone (Built-in)'), 'MacBook Pro Microphone')
  assert.equal(nombreLimpio('Predeterminado - Micrófono (Logitech BRIO) (046d:085e)'), 'Micrófono (Logitech BRIO)')
})

test('el nivel distingue silencio digital, cuarto callado y voz', () => {
  const tramo = (amp) => Float32Array.from({ length: 1024 }, (_, i) => amp * Math.sin(i / 7))
  const mudo = new Nivel(), callado = new Nivel(), voz = new Nivel()
  for (let i = 0; i < 100; i++) {
    const t = 1 + i * 21
    mudo.suma(new Float32Array(1024), t)
    callado.suma(tramo(0.002), t)
    voz.suma(tramo(i < 30 ? 0.002 : 0.2), t)
  }
  assert.ok(mudo.mudo && !callado.mudo && !voz.mudo)
  assert.equal(callado.sono, 0)
  assert.ok(voz.sono > 1200 && voz.ultima > 2000)
})

test('la página puede llegar al servicio de voz, y a ningún otro sitio nuevo', () => {
  const v = readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')
  const csp = JSON.parse(v).headers.flatMap((h) => h.headers).find((h) => h.key === 'Content-Security-Policy').value
  assert.match(csp, /connect-src 'self' wss:\/\/api\.elevenlabs\.io https:\/\/\*\.google-analytics\.com/)
  assert.doesNotMatch(csp, /https:\/\/api\.elevenlabs/)
  assert.match(v, /microphone=\(self\)/)
})
