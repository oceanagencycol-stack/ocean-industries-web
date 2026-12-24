// Los trabajos en movimiento (src/v19/clips.ts) y el agua del pie (src/v19/mar.ts), con «npx vite preview --port 4175»:
//   node qa/clips.cjs http://localhost:4175/     → termina en «clips y mar en verde»
// Revisa que cada clip corra una sola vez y de a uno, que el puntero lo repita, que dure menos de cinco segundos y que
// nadie lo reciba si pidió quietud; y que el pie se mueva al llegar, se calme solo y se vea completo sin JS.
const { chromium } = require('playwright')
const base = (process.argv[2] || 'http://localhost:4175/').replace(/\/?$/, '/')
let mal = 0
const ok = (que, si) => (console.log(`  ${si ? 'ok  ' : 'MAL '} ${que}`), si || mal++)
;(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const abrir = async (ruta, o = {}) => {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o })
    const p = await c.newPage()
    p.pedidos = []
    p.fallas = []
    p.on('request', (r) => /\.(webm|mp4)$|mar-agua/.test(r.url()) && p.pedidos.push(r.url().split('/').pop()))
    p.on('pageerror', (e) => p.fallas.push(e.message))
    await p.goto(base + ruta, { waitUntil: 'load' })
    await p.waitForTimeout(700)
    return p
  }
  const ir = (p, s) => p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), s)
  const estado = (p) => p.evaluate(() => [...document.querySelectorAll('video[data-clip]')].map((v) => ({ id: v.dataset.clip.split('/').pop(), viva: v.classList.contains('is-viva'), corre: !v.paused, dura: v.duration })))
  const clipsDe = (p) => p.pedidos.filter((x) => /webm|mp4/.test(x))

  for (const [ruta, tarjeta] of [['?nointro', '[data-isle="sasha"]'], ['proyectos', '#sasha']]) {
    console.log(`/${ruta}`)
    const p = await abrir(ruta)
    ok('nada se pide antes de llegar', ruta === 'proyectos' || !clipsDe(p).length)
    await ir(p, tarjeta + ' video')
    await p.waitForTimeout(1800)
    let e = await estado(p)
    ok('el primero corre solo', e[0].corre && e[0].viva && !e[1].corre)
    ok('dura menos de cinco segundos', e[0].dura > 3 && e[0].dura < 5)
    await p.waitForTimeout(4200)
    e = await estado(p)
    ok('termina y vuelve a la foto', !e[0].corre && !e[0].viva)
    if (ruta === '?nointro') ok('después corre el segundo', e[1].corre)
    else await ir(p, '#arango video')
    await p.waitForTimeout(6500)
    ok('ninguno se repite solo', (await estado(p)).every((x) => !x.corre && !x.viva))
    await ir(p, tarjeta + ' video')
    await p.mouse.move(5, 5)
    await p.hover(tarjeta + ' img')
    await p.waitForTimeout(900)
    ok('el puntero lo repite', (await estado(p))[0].corre)
    await p.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await p.waitForTimeout(1500)
    ok('fuera de la pantalla se detiene', (await estado(p)).every((x) => !x.corre))
    const vivo = await p.evaluate(() => document.documentElement.classList.contains('mar-viva'))
    ok('el agua del pie llega con la persona', vivo && p.pedidos.some((x) => x.startsWith('mar-agua')))
    // se calma: dos fotos seguidas del agua son iguales
    await p.mouse.move(5, 5)
    await p.waitForTimeout(6500)
    const foto = () => p.screenshot({ clip: { x: 0, y: 500, width: 1440, height: 260 } }).then((x) => x.toString('base64'))
    const [f1, f2] = [await foto(), (await p.waitForTimeout(500), await foto())]
    ok('y se queda quieta sola', f1 === f2)
    ok('sin errores ' + p.fallas.join(' | '), !p.fallas.length)
    await p.context().close()
  }
  console.log('Movimiento reducido')
  const q = await abrir('?nointro', { reducedMotion: 'reduce' })
  for (const s of ['[data-isle="sasha"] video', '.mar']) {
    await ir(q, s)
    await q.waitForTimeout(900)
  }
  ok('no pide videos ni agua', !q.pedidos.length)
  ok('el logotipo a media agua se ve', await q.evaluate(() => document.querySelector('.mar').getBoundingClientRect().height > 80 && getComputedStyle(document.querySelector('.mar__agua')).visibility === 'visible'))
  console.log('Sin JavaScript')
  const s = await abrir('proyectos', { javaScriptEnabled: false })
  ok('no pide videos ni agua', !s.pedidos.length)
  await b.close()
  console.log(mal ? `${mal} por arreglar` : 'clips y mar en verde')
  process.exit(mal ? 1 : 0)
})()
