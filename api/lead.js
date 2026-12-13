import { randomUUID } from 'node:crypto'
// /api/lead.js — Vercel Function (Node, sin dependencias)
// El registro de clientes de la web v17: el formulario del cierre (cuatro respuestas) llega aquí antes de abrir la
// agenda. Valida, filtra robots (campo trampa), limita por IP y por tamaño, y reenvía en JSON al webhook de n8n
// (→ CRM) que vive en la variable de entorno LEAD_WEBHOOK_URL. La URL nunca se escribe en el repo.
// Sin la variable responde 202 y deja el registro en el log: la experiencia del cliente no se rompe nunca.
// El núcleo (handleLead) es puro: lo usan esta función, la respuesta simulada de `vite preview` y las pruebas.

const MAX_BYTES = 4096
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 10 // oficinas y operadores móviles (CGNAT) comparten IP: holgado a propósito
const hits = new Map() // ip → [marcas de tiempo]; vive por instancia (límite de buena fe, no de seguridad dura)

const LIMITS = {
  empresa: [2, 120],
  cargo: [2, 120],
  problema: [10, 1000],
  horizonte: [2, 60],
}
const LANGS = new Set(['es', 'en', 'zh'])
const INTENTS = new Set(['demo','quote'])
const SERVICES = new Set(['explore','ai','software','automation','web','growth'])

// la confirmación en el idioma del cliente, con los canales oficiales (Juan, 10-dic-2026)
const MENSAJE = {
  es: 'Recibimos tus respuestas. Elige tu cita o escríbenos por WhatsApp (+57 312 276 6853), llama o envía un SMS en EE. UU. (+1 202 828 5095) o escribe a oceanagencycol@gmail.com.',
  en: 'We got your answers. Book your call, or call or text us in the US (+1 202 828 5095), WhatsApp +57 312 276 6853 or email oceanagencycol@gmail.com.',
  zh: '已收到你的回答。我们会在一个工作日内通过你留下的邮箱或微信回复；也可以直接发邮件至 oceanagencycol@gmail.com。',
}

const clean = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim() : '')

function limited(ip, now) {
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  list.push(now)
  hits.set(ip, list)
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > WINDOW_MS) hits.delete(k)
  return list.length > MAX_PER_WINDOW
}

/**
 * @param {{ method: string, headers: Record<string, string|undefined>, body: unknown, ip: string, size: number }} req
 * @param {{ LEAD_WEBHOOK_URL?: string }} env
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ status: number, json: Record<string, unknown> }>}
 */
export async function handleLead(req, env, fetchImpl = globalThis.fetch, now = Date.now()) {
  if (req.method === 'OPTIONS') return { status: 204, json: {} }
  if (req.method !== 'POST') return { status: 405, json: { ok: false, error: 'method' } }

  // solo desde la propia web (el navegador manda Origin en los POST)
  const origin = req.headers.origin
  if (origin) {
    let host = ''
    try {
      host = new URL(origin).host
    } catch {}
    if (host !== req.headers.host) return { status: 403, json: { ok: false, error: 'origin' } }
  }
  if (!/^application\/json/i.test(req.headers['content-type'] || '')) return { status: 415, json: { ok: false, error: 'type' } }
  if (req.size > MAX_BYTES) return { status: 413, json: { ok: false, error: 'size' } }
  if (limited(req.ip || 'desconocida', now)) return { status: 429, json: { ok: false, error: 'rate' } }

  let b = req.body
  if (typeof b === 'string') {
    try {
      b = JSON.parse(b)
    } catch {
      return { status: 400, json: { ok: false, error: 'json' } }
    }
  }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return { status: 400, json: { ok: false, error: 'json' } }

  // el campo trampa: una persona no lo ve; un robot lo llena. Se le responde igual que a todos y no se reenvía.
  if (clean(b.sitio)) return { status: 202, json: { ok: true } }

  const lead = {}
  const bad = []
  for (const [k, [min, max]] of Object.entries(LIMITS)) {
    const v = clean(b[k])
    if (v.length < min || v.length > max) bad.push(k)
    lead[k] = v
  }
  const lang = LANGS.has(b.lang) ? b.lang : 'es'
  // el contacto (correo o WeChat) es opcional, salvo en chino: ahí la agenda y WhatsApp pueden no abrir
  const intencion = b.intencion === undefined ? 'demo' : clean(b.intencion)
  const servicio = b.servicio === undefined ? 'explore' : clean(b.servicio)
  if(!INTENTS.has(intencion))bad.push('intencion')
  if(!SERVICES.has(servicio))bad.push('servicio')
  const contacto = clean(b.contacto)
  const contactoOk = contacto.includes('@') ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contacto) : contacto.length >= 5
  if (contacto.length > 160 || (contacto && !contactoOk) || ((lang === 'zh' || intencion === 'quote') && !contacto) || (lang !== 'zh' && contacto && !contacto.includes('@'))) bad.push('contacto')
  if (bad.length) return { status: 422, json: { ok: false, error: 'fields', fields: bad } }

  const referencia = randomUUID()
  const payload = {
    ...lead,
    referencia,
    contacto: contacto || null,
    intencion,
    servicio,
    lang,
    pagina: clean(b.pagina).slice(0, 200),
    pais: clean(req.headers['x-vercel-ip-country']).slice(0, 2) || null,
    origen: 'web-v17',
    recibido: new Date(now).toISOString(),
  }

  const hook = env.LEAD_WEBHOOK_URL
  if (!hook) {
    console.log('[lead] sin LEAD_WEBHOOK_URL: registro solo en el log', JSON.stringify(payload))
    return { status: 202, json: { ok: true, queued: false, mensaje: MENSAJE[lang] } }
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 8000)
  try {
    const r = await fetchImpl(hook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    })
    if (!r.ok) throw new Error(`webhook ${r.status}`)
    console.info('[lead] handoff accepted', JSON.stringify({ referencia, intencion, servicio }))
    return { status: 202, json: { ok: true, queued: true, referencia, mensaje: MENSAJE[lang] } }
  } catch (e) {
    // el cliente sigue a la agenda de todos modos: el lead queda en el log para recuperarlo
    console.error('[lead] el webhook falló; registro en el log', String(e && e.message), JSON.stringify(payload))
    return { status: 202, json: { ok: true, queued: false, mensaje: MENSAJE[lang] } }
  } finally {
    clearTimeout(timer)
  }
}

export default async function handler(req, res) {
  const size = Number(req.headers['content-length'] || 0) || Buffer.byteLength(typeof req.body === 'string' ? req.body : JSON.stringify(req.body || ''))
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || ''
  let body = null
  if (size <= MAX_BYTES) {
    try {
      body = req.body
    } catch {
      body = '{' // JSON inválido: lo resuelve handleLead
    }
  }
  const out = await handleLead({ method: req.method, headers: req.headers, body, ip, size }, process.env)
  res.setHeader('Cache-Control', 'no-store')
  res.status(out.status).json(out.json)
}
