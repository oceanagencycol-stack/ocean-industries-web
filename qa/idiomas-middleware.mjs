// Prueba del middleware de idiomas (sin red): node qa/idiomas-middleware.mjs
import mw, { pickLang } from '../middleware.js'
const req = (path, h = {}) => new Request('https://www.oceanindustries.com.co' + path, { headers: h })
const loc = (r) => (r ? `${r.status} ${new URL(r.headers.get('location')).pathname}` : 'sigue')
const cases = [
  ['/piloto-c', { 'accept-language': 'en-US,en;q=0.9' }, '307 /piloto-c/en'],
  ['/piloto-c', { 'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8' }, '307 /piloto-c/zh'],
  ['/piloto-c', { 'accept-language': 'es-CO,es;q=0.9' }, 'sigue'],
  ['/piloto-c', { 'accept-language': 'fr-FR', 'x-vercel-ip-country': 'TW' }, '307 /piloto-c/zh'],
  ['/piloto-c', { 'accept-language': 'fr-FR', 'x-vercel-ip-country': 'MX' }, 'sigue'],
  ['/piloto-c', { 'accept-language': 'de-DE', 'x-vercel-ip-country': 'DE' }, '307 /piloto-c/en'],
  ['/piloto-c', { 'accept-language': 'en-US', cookie: 'a=1; ocean-lang=es' }, 'sigue'],
  ['/piloto-c', { 'accept-language': 'en-US', 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' }, 'sigue'],
  ['/piloto-c/en', { 'accept-language': 'zh-CN' }, 'sigue'],
  ['/', { 'accept-language': 'en-US' }, 'sigue'],
]
let bad = 0
for (const [p, h, want] of cases) {
  const got = loc(mw(req(p, h)))
  if (got !== want) (bad++, console.log('FALLA', p, JSON.stringify(h), got, '≠', want))
}
console.log(pickLang(new Headers({})) === 'es' ? '' : 'FALLA sin cabeceras')
console.log(bad ? `${bad} fallas` : 'middleware de idiomas en verde')
process.exit(bad ? 1 : 0)
