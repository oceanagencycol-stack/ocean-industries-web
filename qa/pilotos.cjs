/**
 * QA de los pilotos v17 (A · Cine, B · Cristal, C · Blanco).
 *   npm run build && npx vite preview --port 4175
 *   node qa/pilotos.cjs http://localhost:4175 [carpeta-capturas] [--only=a,c]
 * Por piloto y por tamaño (1440×900, 1210×653, 390×844): errores de consola y de página, pedidos fallidos, LCP y CLS,
 * JS inicial (gzip, medido sobre dist/), peso de la primera etapa (lo pedido hasta 4 s después de `load`, con el tamaño
 * real de cada archivo en dist/), desborde horizontal de 320 a 1440 px, noindex, un solo h1, y una captura por sección.
 * Además: movimiento reducido (el h1 y la llamada se leen) y sin JS (la transcripción está en el HTML).
 * Termina en «pilotos en verde» o lista los problemas (código 1).
 */
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright')
const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')

const base = (process.argv[2] || 'http://localhost:4175').replace(/\/$/, '')
const out = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : '/tmp/qa-pilotos'
const onlyArg = process.argv.find((a) => a.startsWith('--only='))
const ONLY = onlyArg ? onlyArg.split('=')[1].split(',') : ['a', 'b', 'c']
const DIST = path.resolve(__dirname, '..', 'dist')
const SIZES = [
  [1440, 900],
  [1210, 653],
  [390, 844],
]
const BUDGET = { jsGzip: 300 * 1024, stage: 4 * 1024 * 1024, lcp: 2500, cls: 0.05 }
const problems = []
const report = []
const bad = (m) => problems.push(m)

const distFile = (url) => {
  const p = path.join(DIST, decodeURIComponent(new URL(url).pathname))
  try {
    const st = fs.statSync(p)
    return st.isFile() ? p : null
  } catch {
    return null
  }
}

;(async () => {
  fs.mkdirSync(out, { recursive: true })
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  for (const id of ONLY) {
    const url = id === 'c' ? `${base}/` : `${base}/piloto-${id}`
    for (const [W, H] of SIZES) {
      const phone = W < 700
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: phone, hasTouch: phone })
      const page = await ctx.newPage()
      const errs = []
      const failed = []
      const reqs = new Set()
      page.on('console', (m) => (m.type() === 'error' || (m.type() === 'warning' && /GL_|WebGL|preload/i.test(m.text()))) && errs.push(m.text()))
      page.on('pageerror', (e) => errs.push(String(e)))
      page.on('requestfailed', (r) => !/net::ERR_ABORTED/.test(r.failure()?.errorText || '') && failed.push(`${r.url()} ${r.failure()?.errorText}`))
      page.on('response', (r) => r.status() >= 400 && failed.push(`${r.status()} ${r.url()}`))
      page.on('request', (r) => reqs.add(r.url()))
      await page.addInitScript(() => {
        window.__lcp = 0
        window.__cls = 0
        new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lcp = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true })
        new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__cls += e.value))).observe({ type: 'layout-shift', buffered: true })
      })
      await page.goto(url, { waitUntil: 'load' })
      await page.waitForTimeout(4000)
      const firstStage = [...reqs]
      const m = await page.evaluate(() => ({
        lcp: window.__lcp,
        cls: window.__cls,
        h1: document.querySelectorAll('h1').length,
        robots: document.querySelector('meta[name=robots]')?.getAttribute('content') || '',
        scripts: performance.getEntriesByType('resource').filter((e) => e.initiatorType === 'script' || /\.js$/.test(new URL(e.name).pathname)).map((e) => e.name),
      }))
      // JS inicial: los módulos pedidos antes de interactuar (gzip sobre dist)
      let js = 0
      for (const s of new Set(m.scripts)) {
        const f = distFile(s)
        if (f) js += zlib.gzipSync(fs.readFileSync(f)).length
      }
      let stage = 0
      for (const r of firstStage) {
        const f = distFile(r)
        if (f) stage += /\.(html|js|css|svg|json)$/.test(f) ? zlib.gzipSync(fs.readFileSync(f)).length : fs.statSync(f).size
      }
      const tag = `${id} ${W}×${H}`
      const fid = id.replace('/', '-')
      report.push(`${tag}: LCP ${Math.round(m.lcp)} ms · CLS ${m.cls.toFixed(3)} · JS ${(js / 1024).toFixed(1)} KB gzip · primera etapa ${(stage / 1024 / 1024).toFixed(2)} MB · ${errs.length} errores`)
      if (m.h1 !== 1) bad(`${tag}: ${m.h1} h1`)
      if (id === 'c' ? /noindex/.test(m.robots) : !/noindex/.test(m.robots)) bad(`${tag}: robots ${m.robots || '(ninguno)'} (la home se indexa; los pilotos no)`)
      if (js > BUDGET.jsGzip) bad(`${tag}: JS ${(js / 1024).toFixed(0)} KB > 300`)
      if (stage > BUDGET.stage) bad(`${tag}: primera etapa ${(stage / 1048576).toFixed(2)} MB > 4`)
      if (m.lcp > BUDGET.lcp) bad(`${tag}: LCP ${Math.round(m.lcp)} ms`)
      if (m.cls > BUDGET.cls) bad(`${tag}: CLS ${m.cls.toFixed(3)}`)

      // la intro de C: «Saltar» abre la hoja y no atrapa a nadie; al volver (misma sesión) ya no aparece
      if (await page.$('[data-intro]')) {
        await page.screenshot({ path: path.join(out, `${fid}-${W}-intro.jpg`), type: 'jpeg', quality: 70 })
        await page.click('[data-intro-skip]')
        await page.waitForTimeout(2500)
        if (await page.$('[data-intro]')) bad(`${tag}: «Saltar» no cerró la intro`)
        const locked = await page.evaluate(() => document.documentElement.style.overflow === 'hidden')
        if (locked) bad(`${tag}: el scroll sigue retenido después de la intro`)
        await page.reload({ waitUntil: 'load' })
        await page.waitForTimeout(1200)
        if (await page.$('[data-intro]')) bad(`${tag}: la intro vuelve a salir en la misma sesión`)
      } else if (id.startsWith('c')) bad(`${tag}: la intro no apareció en la primera visita`)

      // una captura por sección (bajando de verdad, para que el scroll suave y las piezas lleguen)
      const secs = await page.evaluate(() =>
        [...document.querySelectorAll('main > section, main > div > section, .prod')].map((s) => {
          const r = s.getBoundingClientRect()
          return { name: s.id || s.className.split(' ')[0], y: Math.round(r.top + scrollY), h: s.offsetHeight }
        }),
      )
      let i = 0
      for (const s of secs) {
        const targets = s.name === 'llamada' ? [0.03, 0.3, 0.6, 0.97].map((f) => s.y + f * (s.h - H)) : [s.y + Math.max(0, (s.h - H) / 2)]
        for (const y of targets) {
          await page.evaluate((yy) => {
            window.scrollTo(0, yy)
            window.dispatchEvent(new Event('scroll'))
          }, Math.round(y))
          await page.waitForTimeout(phone ? 900 : 1600)
          await page.screenshot({ path: path.join(out, `${fid}-${W}-${String(i++).padStart(2, '0')}-${s.name}.jpg`), type: 'jpeg', quality: 70 })
        }
      }
      // desborde horizontal
      for (const w of [320, 375, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width: w, height: H })
        await page.waitForTimeout(150)
        const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        if (o > 0) bad(`${tag}: desborde de ${o} px a ${w} px`)
      }
      errs.forEach((e) => bad(`${tag}: consola: ${e.slice(0, 200)}`))
      failed.forEach((f) => bad(`${tag}: red: ${f.slice(0, 200)}`))
      await ctx.close()
    }
    // el cliente: en cada parada del scroll (cada media pantalla) hay una forma de contacto que recibe el clic
    if (id.startsWith('c')) {
      for (const [W, H] of SIZES) {
        const phone = W < 700
        const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: phone, hasTouch: phone })
        const page = await ctx.newPage()
        await page.goto(url, { waitUntil: 'load' })
        await page.waitForTimeout(1500)
        const reach = () =>
          page.evaluate(() => {
            const vis = []
            for (const el of document.querySelectorAll('[data-contact]')) {
              const r = el.getBoundingClientRect()
              if (r.width < 8 || r.height < 8 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue
              if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
              let o = 1
              for (let n = el; n && n !== document.documentElement; n = n.parentElement) o *= +getComputedStyle(n).opacity
              if (o < 0.6) continue
              const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
              if (top && !el.contains(top) && !top.contains(el)) continue
              vis.push(el.className.split(' ')[0] || el.tagName.toLowerCase())
            }
            return vis
          })
        const stops = []
        stops.push({ y: 'intro', vis: await reach() })
        if (await page.$('[data-intro-skip]')) {
          await page.click('[data-intro-skip]')
          await page.waitForTimeout(2400)
        }
        const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
        for (let y = 0; y <= total; y += Math.round(H * 0.5)) {
          await page.evaluate((yy) => {
            window.scrollTo(0, yy)
            window.dispatchEvent(new Event('scroll'))
          }, y)
          await page.waitForTimeout(700)
          stops.push({ y, vis: await reach() })
        }
        const none = stops.filter((s) => !s.vis.length)
        report.push(`${id} ${W}×${H}: cliente: ${none.length}/${stops.length} paradas sin contacto a un toque`)
        none.forEach((s) => bad(`${id} ${W}×${H}: sin contacto a la vista en y=${s.y}`))
        await ctx.close()
      }
    }
    // movimiento reducido
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
      const page = await ctx.newPage()
      const errs = []
      page.on('pageerror', (e) => errs.push(String(e)))
      await page.goto(url, { waitUntil: 'load' })
      await page.waitForTimeout(800)
      const ok = await page.evaluate(() => {
        const h1 = document.querySelector('h1').getBoundingClientRect()
        const lines = [...document.querySelectorAll('.line')].filter((l) => l.getBoundingClientRect().height > 0 && getComputedStyle(l).opacity !== '0')
        return h1.height > 0 && lines.length === 9
      })
      if (!ok) bad(`${id}: con movimiento reducido no se lee la portada o la llamada completa`)
      errs.forEach((e) => bad(`${id} reducido: ${e}`))
      await page.screenshot({ path: path.join(out, `${id.replace('/', '-')}-reducido.jpg`), type: 'jpeg', quality: 60, fullPage: false })
      await ctx.close()
    }
    // sin JS
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false })
      const page = await ctx.newPage()
      await page.goto(url, { waitUntil: 'load' })
      const n = await page.evaluate(() => document.querySelectorAll('.line').length)
      if (n !== 9) bad(`${id}: sin JS la transcripción tiene ${n} líneas`)
      await ctx.close()
    }
  }
  await browser.close()
  report.forEach((r) => console.log(r))
  if (problems.length) {
    console.log(`\n${problems.length} problemas:`)
    problems.forEach((p) => console.log(' -', p))
    process.exit(1)
  }
  console.log('\npilotos en verde')
})()
