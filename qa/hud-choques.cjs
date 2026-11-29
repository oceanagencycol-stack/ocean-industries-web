// Recorre la película y mide si la telemetría de la derecha (.alti) o la línea de tiempo (.scrub) tocan un texto visible.
// Uso: node qa/hud-choques.cjs http://localhost:4175/ [ancho alto] ... Termina en «la telemetría no toca texto».
const { chromium } = require('playwright')
const url = process.argv[2] || 'http://localhost:4175/'
const sizes = process.argv.length > 3 ? [[+process.argv[3], +process.argv[4]]] : [[1210, 653], [1440, 900], [1920, 1080], [1024, 768], [390, 844]]
;(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] })
  let bad = 0
  for (const [w, h] of sizes) {
    const p = await b.newPage({ viewport: { width: w, height: h } })
    await p.goto(url + '?qa=1')
    await p.waitForFunction(() => window.__film, null, { timeout: 30000 })
    await p.waitForTimeout(2500)
    const dur = await p.evaluate(() => window.__film.dur || 70)
    const hits = []
    for (let t = 0; t <= dur; t += 0.5) {
      await p.evaluate((t) => { const f = window.__film; scrollTo({ top: f.reelTop + t * f.sps, behavior: 'instant' }) }, t)
      await p.waitForTimeout(650)
      const r = await p.evaluate(() => {
        const vis = (el) => { const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.15 }
        const hud = [...document.querySelectorAll('.alti, .alti *, .scrub')].filter((e) => {
          if (!vis(e)) return false
          // opacidad efectiva de la cadena
          let o = 1; for (let n = e; n && n !== document.body; n = n.parentElement) o *= +getComputedStyle(n).opacity
          return o > 0.15 && e.children.length === 0 && e.textContent.trim()
        }).map((e) => [e, e.getBoundingClientRect()])
        const texts = [...document.querySelectorAll('.beat__in.is-on .ln, .beat__in.is-on p, .beat__in.is-on h3, .beat__in.is-on a, .beat__in.is-on dt, .beat__in.is-on dd, .beat__in.is-on .live__chat, .beat__in.is-on .proof')]
          .filter((e) => { let o = 1; for (let n = e; n && n !== document.body; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o > 0.15 && vis(e) })
          .map((e) => [e, e.getBoundingClientRect()])
        const out = []
        for (const [he, a] of hud) for (const [te, c] of texts) {
          if (a.width === 0 || c.width === 0) continue
          if (a.left < c.right - 2 && a.right > c.left + 2 && a.top < c.bottom - 2 && a.bottom > c.top + 2)
            out.push((he.className || he.tagName) + ' × ' + (te.closest('section')?.id || te.closest('section')?.className) + ':' + (te.className || te.tagName) + ' «' + te.textContent.trim().slice(0, 24) + '»')
        }
        return [...new Set(out)]
      })
      if (r.length) hits.push(`t=${t.toFixed(1)} ` + r.slice(0, 3).join(' | '))
    }
    console.log(`${w}×${h}: ${hits.length ? hits.length + ' choques' : 'sin choques'}`)
    hits.forEach((x) => console.log('  ' + x))
    bad += hits.length
    await p.close()
  }
  await b.close()
  console.log(bad ? `${bad} momentos con choque` : 'la telemetría no toca texto')
  process.exit(bad ? 1 : 0)
})()
