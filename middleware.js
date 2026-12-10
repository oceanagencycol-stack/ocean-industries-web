/**
 * v17 fase 2 · idioma automático en la primera visita (Vercel Routing Middleware, sin framework).
 *
 * Solo actúa en la raíz de cada árbol de idiomas y solo si no hay cookie `ocean-lang` (el selector manual la pone y
 * se respeta para siempre). Nunca redirige a bots: los buscadores ven cada URL tal cual (hreflang hace el resto).
 * Orden: Accept-Language → país (`x-vercel-ip-country`) → español. Redirección 307.
 *
 * Árboles: la vista previa de la v17 vive en /piloto-c (es), /piloto-c/en y /piloto-c/zh. Cuando la v17 sea la
 * portada, se agrega la raíz '/' → '/en' y '/zh' (ver ROOTS) — PENDIENTE: decisión de lanzamiento, no activar antes.
 */
export const config = { matcher: ['/piloto-c'] }

const ROOTS = {
  '/piloto-c': { es: null, en: '/piloto-c/en', zh: '/piloto-c/zh' },
  // '/': { es: null, en: '/en', zh: '/zh' },
}
const ZH = new Set(['CN', 'TW', 'HK', 'SG', 'MO'])
const ES = new Set(['CO', 'MX', 'ES', 'AR', 'CL', 'PE', 'VE', 'EC', 'GT', 'CU', 'BO', 'DO', 'HN', 'PY', 'SV', 'NI', 'CR', 'PA', 'UY', 'PR', 'GQ'])
const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|quora|pinterest|whatsapp|telegram|slack|discord|linkedin|preview|lighthouse|headless|ia_archiver|gptbot|claudebot|perplexity|bytespider/i

/** el idioma preferido según Accept-Language (con su peso q) */
export function fromAcceptLanguage(h) {
  if (!h) return null
  const list = h
    .split(',')
    .map((p) => {
      const [tag, ...rest] = p.trim().toLowerCase().split(';')
      const q = rest.map((r) => r.trim()).find((r) => r.startsWith('q='))
      return { tag, q: q ? parseFloat(q.slice(2)) || 0 : 1 }
    })
    .sort((a, b) => b.q - a.q)
  for (const { tag } of list) {
    if (tag.startsWith('zh')) return 'zh'
    if (tag.startsWith('es')) return 'es'
    if (tag.startsWith('en')) return 'en'
  }
  return null
}

export function pickLang(headers) {
  const al = fromAcceptLanguage(headers.get('accept-language'))
  if (al) return al
  const c = (headers.get('x-vercel-ip-country') || '').toUpperCase()
  if (ZH.has(c)) return 'zh'
  if (ES.has(c)) return 'es'
  return c ? 'en' : 'es'
}

export default function middleware(request) {
  const url = new URL(request.url)
  const root = ROOTS[url.pathname]
  if (!root) return
  const h = request.headers
  if (BOT.test(h.get('user-agent') || '')) return
  if (/(?:^|;\s*)ocean-lang=/.test(h.get('cookie') || '')) return
  const lang = pickLang(h)
  const to = root[lang]
  if (!to) return
  url.pathname = to
  return new Response(null, { status: 307, headers: { Location: url.toString(), 'Cache-Control': 'private, no-store', Vary: 'Accept-Language, Cookie' } })
}
