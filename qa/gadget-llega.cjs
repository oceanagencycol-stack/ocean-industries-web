/**
 * La pantalla del gadget llega siempre: en cualquier tamaño (también con el celular acostado) y aunque la red se cuelgue.
 *
 *     npm run build && NODE_PATH=$(npm root -g) node qa/gadget-llega.cjs [dist]
 *
 * Sirve `dist` por su cuenta para poder portarse mal: la película que se queda a la mitad, la que nunca contesta y la foto que
 * no baja. Nació el 28-dic-2026: en un celular acostado de 360 o 375 px de alto la pantalla no aparecía nunca, y con la descarga
 * colgada tampoco.
 */
const { chromium } = require('playwright')
const { createServer } = require('node:http')
const { existsSync, readFileSync, statSync } = require('node:fs')
const { extname, join, resolve } = require('node:path')
const D = resolve(process.argv[2] || 'dist')
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.png': 'image/png', '.json': 'application/json' }
let modo = '', veces = {}
const sirve = createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  if (p.endsWith('/')) p += 'index.html'
  let f = join(D, p)
  if (!existsSync(f) && existsSync(`${f}.html`)) f += '.html'
  if (!existsSync(f) || statSync(f).isDirectory()) return void r.writeHead(404).end()
  const b = readFileSync(f), n = (veces[p] = (veces[p] || 0) + 1)
  r.setHeader('content-type', TIPOS[extname(f)] || 'application/octet-stream')
  if (/cine\.bin$/.test(p) && modo === 'nada') return
  if (/cine\.bin$/.test(p) && modo === 'cuelga') return void (r.setHeader('content-length', b.length), r.write(b.subarray(0, 420_000)))
  if (/frente-/.test(p) && (modo === 'foto' || (modo === 'foto1' && n === 1))) return void r.writeHead(503).end()
  r.end(b)
})
let mal = 0
const ok = (n, si, mas) => {
  console.log(`  ${si ? '✓' : '✗'} ${n}`)
  if (!si) mal++, mas && console.log('     ', JSON.stringify(mas))
}
;(async () => {
  await new Promise((s) => sirve.listen(0, s))
  const base = `http://localhost:${sirve.address().port}/?lang=es&nointro=1`
  const b = await chromium.launch({ args: ['--mute-audio'] })
  /** baja hasta el gadget como quien va leyendo y espera la pantalla */
  const llega = async (w, h, dedo, tope = 12_000) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: dedo, hasTouch: dedo, locale: 'es-CO' }), p = await c.newPage()
    p.on('pageerror', (e) => ok('sin errores', false, e.message))
    await p.goto(base, { waitUntil: 'load' })
    const r = await p.evaluate(async (tope) => {
      const q = (s) => document.querySelector(s), og = q('[data-og]'), espera = (ms) => new Promise((s) => setTimeout(s, ms))
      const cine = og.classList.contains('og--cine') || matchMedia('(min-width: 1000px) and (min-height: 540px) and (hover: hover)').matches
      const caja = q('[data-og-caja]').getBoundingClientRect()
      scrollTo({ top: cine ? og.getBoundingClientRect().top + scrollY + 0.98 * (og.offsetHeight - innerHeight) : caja.top + scrollY - (innerHeight - caja.height) / 2, behavior: 'instant' })
      const t0 = performance.now()
      while (performance.now() - t0 < tope && !(Number(q('.og__pantalla')?.style.opacity || 0) > 0.95)) await espera(80)
      const s = q('.og__pantalla').getBoundingClientRect(), k = q('[data-og-caja]').getBoundingClientRect()
      return { seg: Math.round(performance.now() - t0) / 1000, op: Number(q('.og__pantalla')?.style.opacity || 0), entera: s.top >= -2 && s.bottom <= innerHeight + 2, alto: Math.round(k.height), ancho: document.documentElement.scrollWidth <= innerWidth }
    }, tope)
    await c.close()
    return r
  }
  console.log('En cada tamaño')
  for (const [w, h, dedo] of [[390, 844, 1], [844, 390, 1], [740, 360, 1], [667, 375, 1], [568, 320, 1], [932, 430, 1], [820, 1180, 1], [1024, 600, 1], [1180, 820, 1], [320, 568, 1], [280, 653, 1], [717, 512, 1], [1366, 530, 0], [700, 500, 0], [1000, 540, 0], [1440, 900, 0], [2560, 1440, 0]]) {
    const r = await llega(w, h, Boolean(dedo))
    ok(`${w} × ${h}: la pantalla llega y se ve entera`, r.op > 0.95 && r.entera && r.ancho, r)
  }
  console.log('Con la red como a veces es')
  for (const [m, n, w, h, dedo, seg] of [
    ['cuelga', 'la película se queda a la mitad', 1440, 900, 0, 5], ['nada', 'la película nunca contesta', 1440, 900, 0, 20], ['foto1', 'la foto falla la primera vez', 390, 844, 1, 10], ['foto', 'la foto no baja nunca', 390, 844, 1, 14],
  ]) {
    modo = m
    veces = {}
    const r = await llega(w, h, Boolean(dedo), seg * 1000)
    ok(`${n}: igual se puede usar (${r.seg} s)`, r.op > 0.95, r)
  }
  await b.close()
  sirve.closeAllConnections()
  sirve.close()
  console.log(mal ? `\n${mal} por revisar` : '\nla pantalla llega siempre')
  process.exit(mal ? 1 : 0)
})()
