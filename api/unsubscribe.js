import { alDia } from './_n8n.js'
// /api/unsubscribe.js — Vercel Function (Node, sin dependencias)
// La baja de los correos de prospección de OCEAN, en el dominio de OCEAN (20-dic-2026, pedido de Juan: «que el correo
// no se vea poco profesional»). Antes, el pie de cada correo y la cabecera List-Unsubscribe enlazaban directo al webhook
// de n8n en …easypanel.host: se veía sospechoso y bajaba la entrega. Ahora enlazan aquí y esta función reenvía al
// webhook, cuya URL vive solo en la variable de entorno BAJA_WEBHOOK_URL (nunca en el repo ni en la respuesta).
//
// GET  ?token=<uuid>  → página con el botón «Unsubscribe». GET nunca da de baja: los antivirus de correo abren los
//                       enlaces solos y darían de baja a quien no lo pidió.
// POST ?token=<uuid>  → reenvía la baja (botón de la página o «un clic» de Gmail/Outlook, RFC 8058) y confirma.
// El núcleo (handleUnsubscribe) es puro: lo usan esta función y las pruebas (qa/unsubscribe.test.mjs).

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 30
const hits = new Map()

function limited(ip, now) {
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  list.push(now)
  hits.set(ip, list)
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > WINDOW_MS) hits.delete(k)
  return list.length > MAX_PER_WINDOW
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function page({ title, lead, sub = '', form = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)} · OCEAN</title>
<style>
  :root{color-scheme:dark}
  *{box-sizing:border-box;margin:0}
  body{min-height:100vh;display:grid;place-items:center;padding:32px 20px;background:#05080B;color:#E0E7ED;
    font:400 17px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}
  main{width:100%;max-width:440px}
  .brand{display:block;margin:0 0 40px;font:800 15px/1 Arial,Helvetica,sans-serif;letter-spacing:.32em;color:#FFFFFF}
  h1{font-size:26px;line-height:1.25;font-weight:600;letter-spacing:-.01em;color:#FFFFFF;margin:0 0 14px}
  p{color:#B2C0CC}
  p+p{margin-top:10px}
  .es{margin-top:18px;font-size:15px;color:#8A96A1}
  form{margin-top:28px}
  button{appearance:none;border:0;border-radius:999px;padding:14px 26px;background:#FFFFFF;color:#05080B;
    font:600 16px/1 inherit;font-family:inherit;cursor:pointer}
  button:focus-visible{outline:2px solid #00B4F0;outline-offset:3px}
  footer{margin-top:44px;padding-top:18px;border-top:1px solid #1B2A36;font-size:13px;color:#6E8193}
  a{color:#CBE9FD}
</style>
</head>
<body>
<main>
  <a class="brand" href="https://www.oceanindustries.com.co/">OCEAN</a>
  <h1>${esc(title)}</h1>
  <p>${lead}</p>
  ${sub}
  ${form}
  <footer>Ocean Industries · 6320 NW 200 Terrace, Hialeah, FL 33015</footer>
</main>
</body>
</html>`
}

const PAGES = {
  ask: (token) =>
    page({
      title: 'Unsubscribe',
      lead: 'Click the button and you will stop receiving emails from Juan Cuero at OCEAN.',
      sub: '<p class="es">Si prefieres no recibir más correos de Juan Cuero de OCEAN, usa el botón.</p>',
      form: `<form method="post" action="/api/unsubscribe?token=${encodeURIComponent(token)}"><button type="submit">Unsubscribe</button></form>`,
    }),
  done: () =>
    page({
      title: 'You are unsubscribed',
      lead: 'You will not get more emails from Juan Cuero at OCEAN. Sorry for the interruption.',
      sub: '<p class="es">Listo: no te escribiremos más. Disculpa la interrupción.</p>',
    }),
  received: () =>
    page({
      title: 'Request received',
      lead: 'We got your request. If another email reaches you, just reply with the word “unsubscribe”.',
      sub: '<p class="es">Recibimos tu solicitud. Si te llega otro correo, responde con la palabra «unsubscribe».</p>',
    }),
  invalid: () =>
    page({
      title: 'This link is not valid',
      lead: 'To stop our emails, reply to the email you received with the word “unsubscribe”.',
      sub: '<p class="es">Para no recibir más correos, responde al correo con la palabra «unsubscribe».</p>',
    }),
}

/**
 * @param {{ method: string, query: Record<string, unknown>, accept: string, ip: string }} req
 * @param {{ BAJA_WEBHOOK_URL?: string }} env
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ status: number, type: 'html'|'text', body: string }>}
 */
export async function handleUnsubscribe(req, env, fetchImpl = globalThis.fetch, now = Date.now()) {
  const raw = Array.isArray(req.query?.token) ? req.query.token[0] : req.query?.token
  const token = typeof raw === 'string' && UUID.test(raw) ? raw.toLowerCase() : null
  const wantsHtml = /text\/html/i.test(req.accept || '')

  if (req.method === 'GET' || req.method === 'HEAD') {
    if (!token) return { status: 400, type: 'html', body: PAGES.invalid() }
    return { status: 200, type: 'html', body: PAGES.ask(token) }
  }
  if (req.method !== 'POST') return { status: 405, type: 'text', body: 'Method not allowed' }
  if (!token) return wantsHtml ? { status: 400, type: 'html', body: PAGES.invalid() } : { status: 400, type: 'text', body: 'Invalid link' }
  if (limited(req.ip || 'sin-ip', now)) return { status: 429, type: 'text', body: 'Too many requests' }

  const hook = alDia(env.BAJA_WEBHOOK_URL).trim()
  if (!/^https:\/\/[^\s?#]+$/.test(hook)) {
    console.error('[unsubscribe] falta BAJA_WEBHOOK_URL; token para procesar a mano:', token)
    return wantsHtml ? { status: 200, type: 'html', body: PAGES.received() } : { status: 200, type: 'text', body: 'Request received' }
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 8000)
  try {
    const r = await fetchImpl(`${hook}?token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'List-Unsubscribe=One-Click',
      signal: ctrl.signal,
    })
    if (!r.ok) throw new Error(`webhook ${r.status}`)
    return wantsHtml ? { status: 200, type: 'html', body: PAGES.done() } : { status: 200, type: 'text', body: 'Unsubscribed' }
  } catch (e) {
    // La baja es obligatoria (CAN-SPAM): queda en el log con el token para aplicarla a mano si el webhook falló.
    console.error('[unsubscribe] el webhook falló; token para procesar a mano:', token, String(e && e.message))
    return wantsHtml ? { status: 200, type: 'html', body: PAGES.received() } : { status: 200, type: 'text', body: 'Request received' }
  } finally {
    clearTimeout(timer)
  }
}

export default async function handler(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || ''
  const out = await handleUnsubscribe(
    { method: req.method, query: req.query || {}, accept: String(req.headers.accept || ''), ip },
    process.env,
  )
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Content-Type', out.type === 'html' ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8')
  res.status(out.status).send(req.method === 'HEAD' ? '' : out.body)
}
