// Las películas livianas: qué formato recibe cada equipo, que corran, y que al fallar una entre el H.264 sin que la persona lo note.
// Uso: node qa/peliculas.cjs http://localhost:4175/ — termina en «las películas, en verde».
const { chromium } = require('playwright')
const base = (process.argv[2] || 'http://localhost:4175/').replace(/\/?$/, '/')
let mal = 0
const ok = (n, si, x) => { if (!si) mal++; console.log(`  ${si ? '✓' : '✗'} ${n}${si ? '' : `  → ${JSON.stringify(x)}`}`) }
;(async () => {
  const b = await chromium.launch()
  // `sabe`: lo que el navegador dice que entiende; `nucleos`: los del equipo; `rota`: el archivo liviano llega dañado
  const prueba = async (n, { sabe, nucleos = 8, rota, ancho = 1440, espera, primero = espera }) => {
    const c = await b.newContext({ viewport: { width: ancho, height: 900 }, locale: 'es-CO' }), p = await c.newPage(), pedidos = [], err = []
    p.on('request', (r) => /intro\/.*\.mp4/.test(r.url()) && pedidos.push(r.url().split('/').pop())); p.on('pageerror', (e) => err.push(e.message))
    await p.addInitScript(({ sabe, nucleos }) => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => nucleos })
      HTMLMediaElement.prototype.canPlayType = (t) => (new RegExp(sabe).test(t) ? 'probably' : '')
    }, { sabe, nucleos })
    if (rota) await p.route(/\.(av1|hevc)\.mp4/, (r) => r.fulfill({ status: 200, contentType: 'video/mp4', body: 'nada' }))
    await p.goto(base + '?lang=es', { waitUntil: 'load' }); await p.waitForTimeout(1800)
    const s = await p.evaluate(() => { const v = document.querySelector('[data-intro-video]'); return v && { t: v.currentTime, src: v.currentSrc.split('/').pop() } })
    ok(`${n}: ${espera}`, pedidos[0] === primero && pedidos.at(-1) === espera && !err.length && s?.t > 0.2 && s.src === espera, { pedidos: [...new Set(pedidos)], s, err })
    await p.locator('[data-intro-skip]').click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(500)
    ok('  al saltarla, la página queda libre', await p.evaluate(() => !document.querySelector('[data-intro]') && !document.documentElement.classList.contains('intro-on')))
    if (ancho === 1440) {
      await p.evaluate(() => document.querySelector('[data-ventana]').scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(1800)
      const f = await p.evaluate(() => { const v = document.querySelector('[data-ventana] video'); return { t: v.currentTime, src: v.currentSrc.split('/').pop() } })
      ok(`  y al fondo del mar: ${espera.replace(/blanco-\d+/, 'ventana-fondo')}`, f.src === espera.replace(/blanco-\d+/, 'ventana-fondo') && f.t > 0.1, f)
    }
    await c.close()
  }
  await prueba('Chrome, Edge o Firefox', { sabe: 'av01|avc1', espera: 'blanco-1280.av1.mp4' })
  await prueba('pantalla grande', { sabe: 'av01', ancho: 1920, espera: 'blanco-1920.av1.mp4' })
  // este Chromium no abre HEVC: se mira que Safari lo pida primero, y de paso que al no poder leerlo entre el H.264
  await prueba('Safari pide HEVC; si no lo pudiera leer', { sabe: 'hvc1', primero: 'blanco-1280.hevc.mp4', espera: 'blanco-1280.mp4' })
  await prueba('navegador viejo', { sabe: 'nada', espera: 'blanco-1280.mp4' })
  await prueba('equipo de dos núcleos', { sabe: 'av01', nucleos: 2, espera: 'blanco-1280.mp4' })
  await prueba('archivo liviano dañado', { sabe: 'av01', rota: true, primero: 'blanco-1280.av1.mp4', espera: 'blanco-1280.mp4' })
  await b.close(); console.log(mal ? `${mal} fallas` : 'las películas, en verde'); process.exit(mal ? 1 : 0)
})()
