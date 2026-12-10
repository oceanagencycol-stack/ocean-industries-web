// Prueba del middleware de idiomas (sin red): node qa/idiomas-middleware.mjs
// Árbol de lanzamiento (v17 fase 3): / (es), /en, /zh. Solo actúa en '/', sin cookie y nunca con bots.
import mw, { pickLang } from '../middleware.js'
const req = (path, h = {}) => new Request('https://www.oceanindustries.com.co' + path, { headers: h })
const loc = (r) => (r ? `${r.status} ${new URL(r.headers.get('location')).pathname}${new URL(r.headers.get('location')).search}` : 'sigue')
const cases = [
  ['/', { 'accept-language': 'en-US,en;q=0.9' }, '307 /en'],
  ['/', { 'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8' }, '307 /zh'],
  ['/', { 'accept-language': 'zh-TW' }, '307 /zh'],
  ['/', { 'accept-language': 'es-CO,es;q=0.9' }, 'sigue'],
  ['/', { 'accept-language': 'en;q=0.4,es;q=0.9' }, 'sigue'],
  ['/', { 'accept-language': 'es;q=0.3,en-GB;q=0.8' }, '307 /en'],
  ['/', { 'accept-language': 'fr-FR', 'x-vercel-ip-country': 'TW' }, '307 /zh'],
  ['/', { 'accept-language': 'fr-FR', 'x-vercel-ip-country': 'CN' }, '307 /zh'],
  ['/', { 'accept-language': 'fr-FR', 'x-vercel-ip-country': 'MX' }, 'sigue'],
  ['/', { 'accept-language': 'de-DE', 'x-vercel-ip-country': 'DE' }, '307 /en'],
  ['/', { 'x-vercel-ip-country': 'US' }, '307 /en'],
  ['/', {}, 'sigue'],
  ['/?utm_source=ig', { 'accept-language': 'en-US' }, '307 /en?utm_source=ig'],
  ['/', { 'accept-language': 'en-US', cookie: 'a=1; ocean-lang=es' }, 'sigue'],
  ['/', { 'accept-language': 'es-CO', cookie: 'ocean-lang=zh' }, 'sigue'],
  ['/', { 'accept-language': 'en-US', 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' }, 'sigue'],
  ['/', { 'accept-language': 'en-US', 'user-agent': 'Mozilla/5.0 (compatible; ClaudeBot/1.0)' }, 'sigue'],
  ['/', { 'accept-language': 'zh-CN', 'user-agent': 'Mozilla/5.0 (compatible; GPTBot/1.2)' }, 'sigue'],
  ['/en', { 'accept-language': 'zh-CN' }, 'sigue'],
  ['/zh', { 'accept-language': 'es-CO' }, 'sigue'],
  ['/miami', { 'accept-language': 'zh-CN' }, 'sigue'],
  ['/piloto-c', { 'accept-language': 'en-US' }, 'sigue'],
]
let bad = 0
for (const [p, h, want] of cases) {
  const got = loc(mw(req(p, h)))
  if (got !== want) (bad++, console.log('FALLA', p, JSON.stringify(h), got, '≠', want))
}
const r = mw(req('/', { 'accept-language': 'en-US' }))
if (r.headers.get('cache-control') !== 'private, no-store' || !/Accept-Language/.test(r.headers.get('vary') || '')) (bad++, console.log('FALLA cabeceras de caché/vary'))
if (pickLang(new Headers({})) !== 'es') (bad++, console.log('FALLA sin cabeceras'))
console.log(bad ? `${bad} fallas` : `middleware de idiomas en verde (${cases.length + 2} casos)`)
process.exit(bad ? 1 : 0)
