/**
 * Las imágenes de las demostraciones para las páginas internas: capturas de verdad del LAB y de la llamada de Faro, no
 * dibujos. Cuando cambie una demostración se vuelven a sacar:
 *   npm run build && npx vite preview --port 4175        (en otra terminal)
 *   NODE_PATH=$(npm root -g) node tools/v18/capturas-lab.cjs http://localhost:4175
 * Escribe public/v17/lab/<demo>-<es|en>.webp (1200×750) y -640.webp.
 */
const { chromium } = require('playwright')
const sharp = require('sharp')
const { mkdirSync } = require('node:fs')
const base = (process.argv[2] || 'http://localhost:4175').replace(/\/$/, '')
const solo = process.argv[3]
const OUT = 'public/v17/lab'
const clic = async (p, sel, ms) => { await p.locator(sel).first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(ms) }
const DEMOS = {
  // una conversación en curso: la primera respuesta sugerida, dos veces
  wa: { ancla: '#demo-wa', pieza: '[data-bench="wa"] .bench__piece', antes: async (p) => { for (let i = 0; i < 2; i++) { const q = p.locator('[data-bench="wa"] .chat button:not([type="submit"])', { hasText: /reserv|book|enero|january|jan/i }).first(); await q.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(4200) } } },
  // una tarjeta que acaba de pasar a «Ganado» (con el teclado, como cualquiera)
  crm: { ancla: '#demo-crm', pieza: '[data-bench="crm"] .bench__piece', antes: async (p) => { const t = p.locator('[data-bench="crm"] [tabindex="0"]').last(); await t.focus().catch(() => {}); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1800); await p.evaluate(() => document.activeElement?.blur?.()) } },
  quote: { ancla: '#demo-quote', pieza: '[data-bench="quote"] .bench__piece' },
  doc: { ancla: '#demo-doc', pieza: '[data-bench="doc"] .bench__piece', antes: (p) => clic(p, '[data-bench="doc"] .bench__piece button', 7000) },
  flow: { ancla: '#demo-flow', pieza: '[data-bench="flow"] .bench__piece', antes: async (p) => { await p.locator('[data-bench="flow"] button', { hasText: /ejecutar|run/i }).first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(9000) } },
  llamada: { ancla: '#llamada', pieza: '.call__gate-phone', aire: 64 },
}
;(async () => {
  mkdirSync(OUT, { recursive: true })
  const b = await chromium.launch()
  for (const lang of ['es', 'en']) {
    for (const [id, d] of Object.entries(DEMOS)) {
      if (solo && solo !== id) continue
      const c = await b.newContext({ viewport: { width: 1320, height: 960 }, deviceScaleFactor: 2, locale: lang === 'es' ? 'es-CO' : 'en-US' })
      const p = await c.newPage()
      await p.goto(`${base}${lang === 'es' ? '/?lang=es&nointro=1' : '/en.html?nointro=1'}${d.ancla}`, { waitUntil: 'load' })
      await p.waitForTimeout(1500)
      await p.locator(d.pieza).first().scrollIntoViewIfNeeded()
      await p.waitForTimeout(1600)
      if (d.antes) await d.antes(p)
      const aire = d.aire ?? 28
      const r = await p.evaluate(
        ([sel]) => {
          document.querySelectorAll('.nav, .dock, .draw').forEach((e) => (e.style.display = 'none'))
          const el = document.querySelector(sel)
          // solo la pieza: lo que la rodea se vuelve papel
          for (let n = el; n && n !== document.body; n = n.parentElement) for (const s of n.parentElement.children) if (s !== n) s.style.visibility = 'hidden'
          document.body.style.background = document.documentElement.style.background = '#efece5'
          for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) { n.style.background = 'none'; n.style.overflow = 'visible' }
          const q = el.getBoundingClientRect()
          return { x: q.x, y: q.y + scrollY, w: q.width, h: q.height }
        },
        [d.pieza],
      )
      // un marco 16:10 con aire alrededor de la pieza
      let h = r.h + aire * 2, w = h * 1.6
      if (w < r.w + aire * 2) { w = r.w + aire * 2; h = w / 1.6 }
      const png = await p.screenshot({ fullPage: true, clip: { x: Math.max(0, r.x + r.w / 2 - w / 2), y: Math.max(0, r.y + r.h / 2 - h / 2), width: w, height: h } })
      for (const [ancho, suf] of [[1200, ''], [640, '-640']]) {
        const f = `${OUT}/${id}-${lang}${suf}.webp`
        const o = await sharp(png).resize(ancho, Math.round(ancho / 1.6), { fit: 'cover' }).webp({ quality: ancho === 1200 ? 80 : 76 }).toFile(f)
        console.log(f, o.width + '×' + o.height, Math.round(o.size / 1024) + ' KB')
      }
      await c.close()
    }
  }
  await b.close()
})()
