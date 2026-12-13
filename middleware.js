/**
 * v17 fase 2 · idioma automático en la primera visita (Vercel Routing Middleware, sin framework).
 *
 * Solo actúa en la raíz de cada árbol de idiomas y solo si no hay cookie `ocean-lang` (el selector manual la pone y
 * se respeta para siempre). Nunca redirige a bots: los buscadores ven cada URL tal cual (hreflang hace el resto).
 * Orden: Accept-Language → país (`x-vercel-ip-country`) → español. Redirección 307.
 *
 * Árbol (v17 fase 3, lanzamiento): / (es), /en y /zh. /piloto-c redirige a / (vercel.json).
 */
export const config = { matcher: ['/'] }

const ROOTS = {
  '/': { es: null, en: '/en', zh: '/zh' },
}
const ZH = new Set(['CN', 'TW', 'HK', 'SG', 'MO'])
const ES = new Set(['CO', 'MX', 'ES', 'AR', 'CL', 'PE', 'VE', 'EC', 'GT', 'CU', 'BO', 'DO', 'HN', 'PY', 'SV', 'NI', 'CR', 'PA', 'UY', 'PR', 'GQ'])
const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|quora|pinterest|whatsapp|telegram|slack|discord|linkedin|preview|lighthouse|headless|ia_archiver|gptbot|chatgpt-user|claude-user|claudebot|perplexity|bytespider/i

/** el idioma preferido según Accept-Language (con su peso q) */
export function fromAcceptLanguage(h) {
  if (!h) return null
  const list = h
    .split(',')
    .map((p) => {
      const [tag, ...rest] = p.trim().toLowerCase().split(';')
      const q = rest.map((r) => r.trim()).find((r) => r.startsWith('q='))
      return { tag, q: q ? Number(q.slice(2)) : 1 }
    })
    .filter(({q})=>Number.isFinite(q)&&q>0&&q<=1)
    .sort((a, b) => b.q - a.q)
  for (const { tag } of list) {
    if (/^(zh)(-|$)/.test(tag)) return 'zh'
    if (/^(es)(-|$)/.test(tag)) return 'es'
    if (/^(en)(-|$)/.test(tag)) return 'en'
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
  // Explicit Spanish selection also works without JavaScript or cookies.
  if (url.searchParams.get('lang') === 'es') return
  const h = request.headers
  if (BOT.test(h.get('user-agent') || '')) return
  if (/(?:^|;\s*)ocean-lang=/.test(h.get('cookie') || '')) return
  const lang = pickLang(h)
  const to = root[lang]
  if (!to) return
  url.pathname = to
  return new Response(null, { status: 307, headers: { Location: url.toString(), 'Cache-Control': 'private, no-store', Vary: 'Accept-Language, Cookie' } })
}
