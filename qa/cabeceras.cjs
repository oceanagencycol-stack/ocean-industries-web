/**
 * Las páginas con las cabeceras reales de vercel.json (sobre todo la CSP): recorre cada tipo de página, el mapa de proyectos,
 * el gadget en 3D y una ficha, y falla si el navegador bloquea algo. `vite preview` no manda esas cabeceras: esto sí.
 *   npm run build && NODE_PATH=$(npm root -g) node qa/cabeceras.cjs   → «sin violaciones»
 */
const { chromium } = require('playwright')
const fs = require('node:fs'), path = require('node:path')
const RAIZ = path.resolve(__dirname, '..'), DIST = RAIZ + '/dist', O = 'https://www.oceanindustries.com.co'
const CAB = Object.fromEntries(JSON.parse(fs.readFileSync(RAIZ + '/vercel.json')).headers.find((h) => h.source === '/(.*)').headers.map((h) => [h.key, h.value]))
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json', ico: 'image/x-icon', mp4: 'video/mp4', m4a: 'audio/mp4', json: 'application/json' }
const PAGINAS = ['/?lang=es&nointro=1', '/en?nointro=1', '/zh?nointro=1', '/agentes-ia', '/miami', '/guia-probar-agente-ia', '/proyectos', '/soluciones', '/sobre-ocean', '/privacidad', '/404']
;(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  let mal = 0
  for (const u of PAGINAS) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'es-CO' })
    const p = await c.newPage()
    const avisos = new Set()
    // la medición también entra: así se prueba que la CSP la deja pasar (con un gtag de mentira)
    await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }))
    p.on('console', (m) => m.type() === 'error' && avisos.add(m.text().slice(0, 400)))
    p.on('pageerror', (e) => avisos.add(e.message))
    await c.route('**/*', (r) => {
      const w = new URL(r.request().url())
      if (w.host === 'www.googletagmanager.com') return r.fulfill({ contentType: 'text/javascript', body: '/* gtag */' })
      if (w.origin !== O) return r.abort()
      let f = w.pathname === '/' ? '/index.html' : decodeURIComponent(w.pathname)
      if (!path.extname(f)) f += '.html'
      if (!fs.existsSync(DIST + f)) return r.fulfill({ status: 404, headers: CAB, body: '' })
      return r.fulfill({ headers: { ...CAB, 'content-type': MIME[path.extname(f).slice(1)] || 'application/octet-stream' }, body: fs.readFileSync(DIST + f) })
    })
    await p.goto(O + u, { waitUntil: 'load' })
    await p.waitForTimeout(1200)
    const alto = await p.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y < alto; y += 800) {
      await p.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y)
      await p.waitForTimeout(150)
    }
    if (u.startsWith('/?')) {
      const tocar = async (q, ms) => {
        const ok = await p.evaluate((q) => {
          const e = [...document.querySelectorAll(q)].find((e) => e.offsetParent !== null)
          e?.scrollIntoView({ block: 'center' })
          e?.click()
          return !!e
        }, q)
        if (!ok) avisos.add('no está ' + q)
        await p.waitForTimeout(ms)
      }
      await tocar('[data-arch-mode="map"]', 3000)
      await tocar('[data-arch-mode="grid"]', 500)
      await p.evaluate(() => document.querySelector('#innovacion').scrollIntoView())
      await p.waitForTimeout(5000)
      await tocar('.isle__open', 900)
    }
    console.log(u, avisos.size ? '\n   ' + [...avisos].join('\n   ') : 'limpia')
    mal += avisos.size
    await c.close()
  }
  await b.close()
  console.log(mal ? `${mal} avisos` : 'sin violaciones')
  process.exit(mal ? 1 : 0)
})()
