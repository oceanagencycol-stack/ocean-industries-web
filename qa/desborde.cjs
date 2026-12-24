/**
 * Nada se sale de la pantalla ni se corta: las 21 páginas a trece anchos (320 a 2560 px).
 *   NODE_PATH=$(npm root -g) node qa/desborde.cjs http://localhost:4175  → «nada se sale»
 */
const { chromium } = require('playwright')
const base = (process.argv[2] || 'http://localhost:4175').replace(/\/$/, '')
const PAGINAS = ['/?lang=es&nointro=1', '/en?nointro=1', '/zh?nointro=1', '/agentes-ia', '/ai-agents', '/software-empresarial', '/business-software', '/desarrollo-web', '/web-development', '/marketing-crecimiento', '/growth-marketing', '/miami', '/miami-es', '/cartagena', '/cartagena-en', '/washington-dc', '/sobre-ocean', '/about-ocean', '/privacidad', '/privacy', '/404.html']
const ANCHOS = [320, 360, 390, 430, 600, 768, 820, 1024, 1080, 1210, 1440, 1920, 2560]
// lo que se recorta a propósito (dibujos, tableros, carruseles, lo escondido para lectores de pantalla)
const APARTE = '[aria-hidden="true"],.sr,.lead__hp,.ln-trampa,.editorial-index,.intro,[hidden],.arch__stage,.dev,.og-preview,.crm,.ventana,.dock,.skip,.ln-vis'
;(async () => {
  const b = await chromium.launch()
  const p = await (await b.newContext({ locale: 'es-CO', reducedMotion: 'reduce' })).newPage()
  const errores = new Set()
  let mal = 0
  p.on('pageerror', (e) => errores.add(p.url() + ' ' + e.message))
  p.on('response', (r) => r.status() >= 400 && errores.add(r.status() + ' ' + r.url()))
  for (const u of PAGINAS)
    for (const w of ANCHOS) {
      await p.setViewportSize({ width: w, height: w < 700 ? 760 : 900 })
      if (w === ANCHOS[0]) await p.goto(base + u, { waitUntil: 'load' })
      await p.waitForTimeout(w === ANCHOS[0] ? 700 : 160)
      const r = await p.evaluate((APARTE) => {
        const W = innerWidth, out = new Set()
        if (document.documentElement.scrollWidth > W + 1) out.add('la página mide ' + document.documentElement.scrollWidth)
        for (const e of document.querySelectorAll('h1,h2,h3,p,a,button,input,textarea,label,li,summary,dt,dd,figure')) {
          const q = e.getBoundingClientRect(), s = getComputedStyle(e)
          if (!q.width || !q.height || s.visibility === 'hidden' || s.opacity === '0' || s.position === 'fixed' || e.closest(APARTE)) continue
          const quien = (e.className || e.tagName).toString().slice(0, 40)
          if (q.right > W + 2 || q.left < -2) out.add(`${quien} ${Math.round(q.left)}→${Math.round(q.right)}`)
          if (e.scrollWidth > e.clientWidth + 2 && /hidden|clip/.test(s.overflowX) && e.innerText?.trim() && s.textOverflow !== 'ellipsis') out.add(`corta ${quien}`)
        }
        return [...out].slice(0, 5)
      }, APARTE)
      if (r.length) { mal++; console.log(u, w, r.join(' | ')) }
    }
  if (errores.size) console.log([...errores].join('\n'))
  console.log(mal || errores.size ? `${mal} casos` : `nada se sale (${PAGINAS.length} páginas × ${ANCHOS.length} anchos)`)
  await b.close()
  process.exit(mal || errores.size ? 1 : 0)
})()
