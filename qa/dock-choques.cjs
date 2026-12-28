// Recorre la home cada media pantalla y cuenta las veces que el dock flotante («+» y el canal principal) queda encima
// de un texto visible o de un control que recibe el clic (lo comprueba elementsFromPoint: lo que hay debajo del dock).
// Uso: node qa/dock-choques.cjs http://localhost:4175/ [es|en|zh|agentes-ia|soluciones ...] — termina en «el dock no tapa nada».
const { chromium } = require('playwright')
const base = (process.argv[2] || 'http://localhost:4175/').replace(/\/?$/, '/')
const langs = process.argv.slice(3).length ? process.argv.slice(3) : ['es', 'en', 'zh']
const sizes = [[1440, 900], [1280, 720], [1024, 768], [390, 844], [360, 640]]
const path = { es: '', en: 'en', zh: 'zh' }
const AIR = 4 // margen de la prueba: el dock cede con 16 px; aquí se cuenta todo lo que se toca de verdad

;(async () => {
  const b = await chromium.launch()
  let total = 0
  for (const lang of langs) {
    for (const [w, h] of sizes) {
      const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'no-preference' })
      const errs = []
      p.on('pageerror', (e) => errs.push(String(e)))
      let res = await p.goto(base + (path[lang] ?? lang) + '?nointro=1', { waitUntil: 'load' })
      if (res && res.status() === 404) await p.goto(base + (path[lang] ?? lang) + '.html?nointro=1', { waitUntil: 'load' })
      await p.waitForTimeout(1200)
      const H = await p.evaluate(() => document.documentElement.scrollHeight)
      const hits = []
      for (let y = 0; y < H - h * 0.25; y += Math.round(h / 2)) {
        await p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y)
        await p.waitForTimeout(1200) // lo que entra con su animación y el medio segundo que tarda el dock en ceder
        const medir = () => p.evaluate((AIR) => {
          const dock = document.querySelector('.dock')
          if (!dock) return []
          const parts = [...dock.querySelectorAll('.dock__more, .dock__cal, .dock__wa')].filter((el) =>
            el.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
          )
          const ds = getComputedStyle(dock)
          if (ds.visibility === 'hidden' || +ds.opacity < 0.05 || !parts.length) return []
          const boxes = parts.map((el) => el.getBoundingClientRect()).filter((b) => b.width > 0)
          const out = new Set()
          const under = (x, y) => document.elementsFromPoint(x, y).find((e) => !dock.contains(e))
          const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
          // 1) controles que reciben el clic
          const ctl = 'a[href], button, input, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])'
          for (const el of document.querySelectorAll(ctl)) {
            if (dock.contains(el) || !shown(el)) continue
            if (el.getBoundingClientRect().width < 2) continue
            for (const o of el.getClientRects()) for (const d of boxes) {
              const l = Math.max(o.left, d.left - AIR), rr = Math.min(o.right, d.right + AIR)
              const t = Math.max(o.top, d.top - AIR), bb = Math.min(o.bottom, d.bottom + AIR)
              if (rr - l < 2 || bb - t < 2) continue
              const f = under((l + rr) / 2, (t + bb) / 2)
              if (f && (el === f || el.contains(f))) // recibe el clic justo ahí
                out.add('control ' + (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 30))
            }
          }
          // 2) texto visible (cada línea de cada nodo de texto)
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
          const range = document.createRange()
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            if (!n.data.trim()) continue
            const pe = n.parentElement
            // `.sr` es solo para lectores de pantalla: mide un píxel y no se ve
            if (!pe || dock.contains(pe) || pe.closest('script,style,noscript,svg,.sr,[aria-hidden="true"]')) continue
            range.selectNodeContents(n)
            const rb = range.getBoundingClientRect()
            if (rb.bottom < 0 || rb.top > innerHeight) continue
            if (!shown(pe)) continue
            let op = 1
            for (let e = pe; e && e !== document.body; e = e.parentElement) op *= +getComputedStyle(e).opacity
            if (op < 0.15) continue
            for (const lr of range.getClientRects()) {
              for (const d of boxes) {
                const l = Math.max(lr.left, d.left - AIR), rr = Math.min(lr.right, d.right + AIR)
                const t = Math.max(lr.top, d.top - AIR), bb = Math.min(lr.bottom, d.bottom + AIR)
                if (rr - l < 2 || bb - t < 2) continue
                const f = under((l + rr) / 2, (t + bb) / 2)
                if (f && (f === pe || pe.contains(f) || f.contains(pe)))
                  out.add('texto «' + n.data.trim().replace(/\s+/g, ' ').slice(0, 28) + '» (' + (pe.closest('section')?.id || pe.closest('[id]')?.id || pe.tagName) + ')')
              }
            }
          }
          return [...out]
        }, AIR)
        let r = await medir()
        // lo que se monta al llegar (el Gadget en 3D) puede aparecer a mitad de la medida: cuenta si el choque se queda
        if (r.length) {
          await p.waitForTimeout(1100)
          r = await medir()
        }
        if (r.length) hits.push(`y=${y} ` + r.slice(0, 3).join(' | '))
      }
      console.log(`${lang} ${w}×${h}: ${hits.length ? hits.length + ' choques' : 'sin choques'}${errs.length ? ' · errores: ' + errs.length : ''}`)
      hits.forEach((x) => console.log('  ' + x))
      total += hits.length
      await p.close()
    }
  }
  await b.close()
  console.log(total ? `${total} paradas con choque` : 'el dock no tapa nada')
  process.exit(total ? 1 : 0)
})()
