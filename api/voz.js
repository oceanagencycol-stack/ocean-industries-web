// /api/voz.js — la voz y el oído del Ocean Gadget (Vercel Function, Node, sin dependencias)
//
// Hace dos cosas, las dos con ElevenLabs. La clave vive en la variable de entorno ELEVENLABS_API_KEY y nunca sale de aquí:
//   { que: 'di', lang, texto, formato? } → el audio de esa frase, y se entrega mientras se va generando
//   { que: 'oye', lang, largo? }         → una ficha de un solo uso: con ella el navegador manda la voz de la persona directo a
//                                          ElevenLabs y recibe el texto. Por OCEAN no pasa ese audio
//
// Cuesta dinero cada vez, así que va con topes: frases cortas, solo desde la propia web, un máximo por persona y otro por día.
// VOZ_APAGADA=1 la apaga sin tocar el código: el gadget sigue funcionando por escrito y con el oído del navegador.
// En el registro no queda nunca lo que se dijo: solo cuántas letras y qué respondió el servicio.
//
// El núcleo (`atiende`) es puro: lo usan esta función, la respuesta simulada de `vite preview` y las pruebas.

const API = 'https://api.elevenlabs.io/v1'
/** la voz de cada idioma. En español es la misma del aparato de verdad */
export const VOCES = { es: 'EYBbN7OENxAX5QX56IiW', en: 'ERYLdjEaddaiN9sDjaMX', zh: 'EYBbN7OENxAX5QX56IiW' }
const MODELO = 'eleven_v4_turbo'
const OIDO = 'scribe_v3_live'
const FORMATOS = { pcm: ['pcm_24000', 'application/octet-stream'], mp3: ['mp3_44100_64', 'audio/mpeg'] }
/** lo más largo que se dice de una vez: la frase más larga del gadget no llega a esto */
export const LARGO = 420
const MAX_BYTES = 4096
const VENTANA = 10 * 60_000
/** por persona, cada diez minutos */
const TOPE = { frases: 70, letras: 7000, fichas: 50 }
/** por día, sumando a todo el mundo (cada copia de la función lleva su cuenta) */
const DIA = { letras: 120_000, fichas: 1500 }

const cuentas = new Map() // ip → [{ t, letras, ficha }]
let hoy = { dia: '', letras: 0, fichas: 0 }

/** ¿cabe este pedido? y, si cabe, se apunta */
function cabe(ip, letras, ahora) {
  const dia = new Date(ahora).toISOString().slice(0, 10)
  if (hoy.dia !== dia) hoy = { dia, letras: 0, fichas: 0 }
  const suyas = (cuentas.get(ip) || []).filter((x) => ahora - x.t < VENTANA)
  const suma = suyas.reduce((s, x) => ({ letras: s.letras + x.letras, frases: s.frases + (x.letras ? 1 : 0), fichas: s.fichas + (x.letras ? 0 : 1) }), { letras: 0, frases: 0, fichas: 0 })
  if (letras ? suma.frases >= TOPE.frases || suma.letras + letras > TOPE.letras : suma.fichas >= TOPE.fichas) return 'persona'
  if (letras ? hoy.letras + letras > DIA.letras : hoy.fichas >= DIA.fichas) return 'dia'
  suyas.push({ t: ahora, letras })
  cuentas.set(ip, suyas)
  if (letras) hoy.letras += letras
  else hoy.fichas++
  if (cuentas.size > 5000) for (const [k, v] of cuentas) if (ahora - v[v.length - 1].t > VENTANA) cuentas.delete(k)
  return ''
}
/** para las pruebas */
export const olvida = () => (cuentas.clear(), (hoy = { dia: '', letras: 0, fichas: 0 }))

const no = (status, error, mas = {}) => ({ status, json: { ok: false, error, ...mas } })

/**
 * @param {{ method: string, headers: Record<string, string|undefined>, body: unknown, ip: string, size: number }} req
 * @param {{ ELEVENLABS_API_KEY?: string, VOZ_APAGADA?: string, VERCEL_ENV?: string }} env
 * @returns {Promise<{ status: number, json?: Record<string, unknown>, audio?: Response, tipo?: string }>}
 */
export async function atiende(req, env, pide = globalThis.fetch, ahora = Date.now()) {
  if (req.method !== 'POST') return no(405, 'method')
  let origen = ''
  try {
    origen = new URL(req.headers.origin).host
  } catch {}
  if (!origen || origen !== req.headers.host) return no(403, 'origin')
  if (!/^application\/json/i.test(req.headers['content-type'] || '')) return no(415, 'type')
  if (req.size > MAX_BYTES) return no(413, 'size')
  let b = req.body
  if (typeof b === 'string') {
    try {
      b = JSON.parse(b)
    } catch {
      return no(400, 'json')
    }
  }
  if (!b || typeof b !== 'object' || Array.isArray(b) || !Object.hasOwn(VOCES, b.lang)) return no(422, 'fields')
  if (env.VOZ_APAGADA === '1' || !env.ELEVENLABS_API_KEY) {
    // PRUEBA (esta rama nada más): ¿la variable existe y viene vacía, o ni siquiera llega? Solo sí o no, nunca el valor
    const hay = (k) => (env[k] === undefined ? 'no llega' : env[k] === '' ? 'vacía' : /^\s|\s$/.test(env[k]) ? 'con espacios' : 'con valor')
    return no(503, 'apagada', env.VERCEL_ENV === 'preview' ? { hay: Object.fromEntries(['ELEVENLABS_API_KEY', 'LEAD_WEBHOOK_URL', 'BAJA_WEBHOOK_URL', 'N8N_WEBHOOK_URL', 'VOZ_APAGADA'].map((k) => [k, hay(k)])) } : {})
  }
  const clave = { 'xi-api-key': env.ELEVENLABS_API_KEY }
  const ensayo = env.VERCEL_ENV !== 'production'

  if (b.que === 'oye') {
    const tope = cabe(req.ip, 0, ahora)
    if (tope) return no(429, tope)
    const r = await pide(`${API}/single-use-token/realtime_scribe?max_session_duration_seconds=${b.largo ? 600 : 90}`, { method: 'POST', headers: clave, signal: AbortSignal.timeout(6000) }).catch(() => null)
    const d = r?.ok ? await r.json().catch(() => null) : null
    if (typeof d?.token !== 'string') return no(502, 'servicio', await porque(r, ensayo))
    return { status: 200, json: { ok: true, ficha: d.token, modelo: OIDO } }
  }

  if (b.que !== 'di' || typeof b.texto !== 'string') return no(422, 'fields')
  const texto = b.texto.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!texto || texto.length > LARGO) return no(422, 'texto')
  const tope = cabe(req.ip, texto.length, ahora)
  if (tope) return no(429, tope)
  const [formato, tipo] = FORMATOS[b.formato] ?? FORMATOS.pcm
  // fuera de producción se puede probar otra voz u otro modelo
  const voz = (ensayo && /^[A-Za-z0-9]{20}$/.test(b.voz || '') && b.voz) || VOCES[b.lang]
  const modelo = (ensayo && /^eleven_[a-z0-9_]{2,30}$/.test(b.modelo || '') && b.modelo) || MODELO
  const r = await pide(`${API}/text-to-speech/${voz}/stream?output_format=${formato}`, {
    method: 'POST',
    headers: { ...clave, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: texto, model_id: modelo, language_code: b.lang, ...(ensayo && b.ajustes && typeof b.ajustes === 'object' ? { voice_settings: b.ajustes } : {}) }),
    signal: AbortSignal.timeout(20_000),
  }).catch(() => null)
  if (!r?.ok || !r.body) return no(502, 'servicio', await porque(r, ensayo))
  return { status: 200, audio: r, tipo }
}

/** por qué no quiso el servicio, sin nada de lo que se dijo. Fuera de producción se le cuenta también a quien prueba */
async function porque(r, ensayo) {
  const d = await r?.json().catch(() => null)
  const que = { estado: r?.status ?? 0, codigo: String(d?.detail?.status || d?.detail?.code || d?.detail?.type || '').slice(0, 60) }
  console.error('[voz] el servicio no respondió', JSON.stringify(que))
  return ensayo ? { ...que, detalle: String(d?.detail?.message || (typeof d?.detail === 'string' ? d.detail : JSON.stringify(d?.detail ?? '')).slice(0, 300)) } : {}
}

export default async function handler(req, res) {
  const cuerpo = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? '')
  const ip = String(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'desconocida'
  const t0 = Date.now()
  const out = await atiende({ method: req.method, headers: req.headers, body: req.body, ip, size: Buffer.byteLength(cuerpo) }, process.env)
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (!out.audio) return res.status(out.status).json(out.json)
  res.setHeader('Content-Type', out.tipo)
  if (process.env.VERCEL_ENV !== 'production') {
    // para medir en la vista previa: qué tanto se demoró el servicio y qué contó
    const c = out.audio.headers
    res.setHeader('Server-Timing', `servicio;dur=${Date.now() - t0}`)
    res.setHeader('X-Voz', JSON.stringify({ costo: c.get('character-cost') ?? c.get('x-character-count'), historia: Boolean(c.get('history-item-id')), nombres: [...c.keys()].filter((k) => /id|cost|count|latency|ttfb/i.test(k)).join(',') }))
  }
  res.status(200)
  res.flushHeaders?.()
  try {
    for await (const trozo of out.audio.body) if (!res.write(trozo)) await new Promise((ok) => res.once('drain', ok))
  } catch {
    // se cortó a la mitad: suena lo que alcanzó a llegar
  }
  res.end()
}
