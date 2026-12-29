import { randomUUID } from 'node:crypto'
import { leerContacto } from '../src/v18/contacto-valida.js'
// /api/lead.js — Vercel Function (Node, sin dependencias)
// El registro de clientes de la web: el formulario de la portada y el corto de las páginas internas llegan aquí.
// Valida, filtra robots (campo trampa), limita por IP y por tamaño, y reenvía en JSON al webhook de n8n
// (→ CRM) que vive en la variable de entorno LEAD_WEBHOOK_URL. La URL nunca se escribe en el repo.
// Si el webhook falla, se intenta una segunda vez con la misma `referencia` (el CRM puede descartar repetidos por ella).
// Sin la variable, o si falla dos veces, responde 202 con `queued: false` y deja el registro en el log: la web le ofrece a
// la persona otra forma de escribir y el cliente no se pierde.
// El núcleo (handleLead) es puro: lo usan esta función, la respuesta simulada de `vite preview` y las pruebas.
//
// Contrato con el CRM (v18, solo se agregan campos; los de la v17 siguen iguales):
//   empresa, cargo*, problema, horizonte*, contacto, intencion, servicio, lang, pagina, pais, origen, referencia, recibido
//   + correo, telefono (E.164 cuando se puede deducir), tipo_contacto, utm_source, utm_medium, utm_campaign, referente
//   + tamano* (cuántas personas trabajan en la empresa) y entrada (la primera página de la visita), desde el 27-dic-2026
//   + sector, producto y palabra, desde el 29-dic-2026, solo en las páginas de clínicas, hoteles e inmobiliarias
//     (estetica|hoteleria|inmobiliario · beauty|hospitality|real-estate · AGENDA|HOTEL|PROYECTO). `palabra` es la de origen: va aparte
//     porque `origen` ya existía y dice de qué versión de la web llegó
//   (*) opcionales desde la v18: si la persona no los llena llegan como «Sin indicar», nunca vacíos.

const MAX_BYTES = 8192
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 10 // oficinas y operadores móviles (CGNAT) comparten IP: holgado a propósito
const hits = new Map() // ip → [marcas de tiempo]; vive por instancia (límite de buena fe, no de seguridad dura)

const LIMITS = {
  empresa: [2, 120],
  problema: [10, 1000],
}
const OPCIONALES = { cargo: 120, tamano: 40, horizonte: 60 }
const SIN_INDICAR = 'Sin indicar'
const CAMPANA = ['utm_source', 'utm_medium', 'utm_campaign', 'referente', 'entrada', 'sector', 'producto', 'palabra']
const INTENTOS = 2
const ESPERA_MS = 5000 // por intento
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
  for (const [k, max] of Object.entries(OPCIONALES)) {
    const v = clean(b[k])
    if (v.length > max) bad.push(k)
    lead[k] = v || SIN_INDICAR
  }
  const lang = LANGS.has(b.lang) ? b.lang : 'es'
  const pais = clean(req.headers['x-vercel-ip-country']).slice(0, 2) || null
  const intencion = b.intencion === undefined ? 'demo' : clean(b.intencion)
  const servicio = b.servicio === undefined ? 'explore' : clean(b.servicio)
  if(!INTENTS.has(intencion))bad.push('intencion')
  if(!SERVICES.has(servicio))bad.push('servicio')
  // El contacto (WhatsApp, teléfono o correo; en chino también WeChat) lo pide siempre el formulario. Aquí solo se tolera
  // vacío en «demo» para no perder a quien tenga abierta la versión anterior de la página, que no lo exigía.
  const contacto = clean(b.contacto)
  const leido = leerContacto(contacto, lang, pais || '')
  if (contacto ? !leido.ok : lang === 'zh' || intencion === 'quote') bad.push('contacto')
  if (bad.length) return { status: 422, json: { ok: false, error: 'fields', fields: bad } }

  const referencia = randomUUID()
  const payload = {
    ...lead,
    referencia,
    contacto: contacto || null,
    tipo_contacto: leido.tipo,
    correo: leido.correo,
    telefono: leido.telefono,
    intencion,
    servicio,
    lang,
    pagina: clean(b.pagina).slice(0, 200),
    pais,
    origen: 'web-v17',
    recibido: new Date(now).toISOString(),
  }
  for (const k of CAMPANA) {
    const v = clean(b[k]).slice(0, 80)
    if (v) payload[k] = v
  }

  const hook = env.LEAD_WEBHOOK_URL
  if (!hook) {
    console.log('[lead] sin LEAD_WEBHOOK_URL: registro solo en el log', JSON.stringify(payload))
    return { status: 202, json: { ok: true, queued: false, mensaje: MENSAJE[lang] } }
  }
  let falla = ''
  for (let i = 1; i <= INTENTOS; i++) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), ESPERA_MS)
    try {
      const r = await fetchImpl(hook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      })
      if (!r.ok) throw new Error(`webhook ${r.status}`)
      console.info('[lead] handoff accepted', JSON.stringify({ referencia, intencion, servicio, intento: i }))
      return { status: 202, json: { ok: true, queued: true, referencia, mensaje: MENSAJE[lang] } }
    } catch (e) {
      falla = String(e && e.message)
      // un 4xx no se arregla repitiendo; una caída o una demora, muchas veces sí
      if (/webhook 4\d\d/.test(falla)) break
      if (i < INTENTOS) await new Promise((r) => setTimeout(r, 300))
    } finally {
      clearTimeout(timer)
    }
  }
  // la persona sigue por la agenda, WhatsApp o el correo: el lead queda en el log para recuperarlo
  console.error('[lead] el webhook falló; registro en el log', falla, JSON.stringify(payload))
  return { status: 202, json: { ok: true, queued: false, mensaje: MENSAJE[lang] } }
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
