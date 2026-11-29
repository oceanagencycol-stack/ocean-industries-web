// Recorre la home como un cliente y mide lo que cuesta contactarnos: en cada parada del scroll, qué llamadas a
// la acción (WhatsApp, agenda, chat) se ven de verdad. Lista los tramos sin ninguna a mano y cuánto scroll hay
// hasta la primera invitación del epílogo.
// Uso: node qa/cliente.cjs http://localhost:4175/ [--lang=en]
const { chromium } = require('playwright')
const url = process.argv[2] || 'http://localhost:4175/'
const lang = (process.argv.find((a) => a.startsWith('--lang=')) || '').slice(7)

const SIZES = [
  { name: 'escritorio', width: 1440, height: 900, mobile: false },
  { name: 'portátil', width: 1210, height: 653, mobile: false },
  { name: 'teléfono', width: 390, height: 844, mobile: true },
]

;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  let fallos = 0
  for (const s of SIZES) {
    const ctx = await browser.newContext({
      viewport: { width: s.width, height: s.height },
      deviceScaleFactor: 1,
      isMobile: s.mobile,
      hasTouch: s.mobile,
    })
    const page = await ctx.newPage()
    await page.addInitScript(() => localStorage.setItem('ocean-v3-intro-at', String(Date.now())))
    await page.goto(url + (lang ? `?lang=${lang}` : ''), { waitUntil: 'load' })
    await page.waitForFunction(() => !document.querySelector('.pre'), null, { timeout: 20000 }).catch(() => {})
    await page.waitForTimeout(800)
    const H = await page.evaluate(() => document.documentElement.scrollHeight)
    const step = Math.round(s.height * 0.5)
    const rows = []
    for (let y = 0; y <= H - s.height; y += step) {
      await page.evaluate((y) => window.scrollTo(0, y), y)
      await page.waitForTimeout(520) // el dock entra en 450 ms
      rows.push(
        await page.evaluate(() => {
          const sel = '#calFrame, #pay form, a[data-wa], a[data-dock], a[data-book], [data-cal-book], [data-chat-open], .fab, .chat-fab, [href^="tel:"], [href^="mailto:"]'
          const vis = []
          for (const el of document.querySelectorAll(sel)) {
            if (el.closest('[inert]')) continue
            const r = el.getBoundingClientRect()
            if (r.width < 8 || r.height < 8) continue
            if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue
            if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
            let o = 1
            for (let n = el; n && n !== document.documentElement; n = n.parentElement) o *= +getComputedStyle(n).opacity
            if (o < 0.6) continue
            const x = r.left + r.width / 2
            const yy = r.top + r.height / 2
            const top = document.elementFromPoint(x, yy)
            if (top && !el.contains(top) && !top.contains(el)) continue
            vis.push((el.className && String(el.className).split(' ')[0]) || el.tagName.toLowerCase())
          }
          const beat = document.querySelector('.beat__in.is-on')?.parentElement?.id || ''
          const sec = [...document.querySelectorAll('section[id], div[id]')]
            .filter((e) => {
              const r = e.getBoundingClientRect()
              return r.top < innerHeight / 2 && r.bottom > innerHeight / 2 && r.height > 200
            })
            .map((e) => e.id)
            .pop()
          return { y: scrollY, u: (window.__oceanU ?? 0).toFixed(2), where: beat || sec || '?', vis }
        }),
      )
    }
    const firstEpi = await page.evaluate(() => {
      const el = document.querySelector('#hablemos')
      return el ? Math.round(el.getBoundingClientRect().top + scrollY) : -1
    })
    const sinCTA = rows.filter((r) => r.vis.length === 0)
    console.log(`\n== ${s.name} ${s.width}×${s.height} · alto ${H}px · ${Math.round(H / s.height)} pantallas · #hablemos a ${firstEpi}px (${(firstEpi / s.height).toFixed(1)} pantallas)`)
    for (const r of rows) console.log(`  y=${String(r.y).padStart(6)} u=${r.u} ${r.where.padEnd(14)} ${r.vis.length ? r.vis.join(', ') : '— NINGUNA —'}`)
    console.log(`  paradas sin llamada a la acción: ${sinCTA.length}/${rows.length}`)
    fallos += sinCTA.length
    await ctx.close()
  }
  await browser.close()
  console.log(fallos ? `\n${fallos} paradas sin forma de contactarnos a la vista` : '\nsiempre hay una forma de contactarnos a la vista')
})()
