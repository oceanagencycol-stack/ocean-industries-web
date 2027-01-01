// El saludo de año nuevo (src/v21/ano.ts), con «npx vite preview --port 4175»:
//   node qa/ano.cjs http://localhost:4175/ [carpeta de capturas]   → termina en «el saludo, en verde»
// Revisa las fechas (1 al 17 de enero, hora de Colombia), que salga una sola vez, que nunca retenga la página, y los casos
// sin WebGL, con movimiento reducido y sin almacenamiento.
const { chromium } = require('playwright')
const base = (process.argv[2] || 'http://localhost:4175/').replace(/\/?$/, '/')
const fotos = process.argv[3]
let mal = 0
const ok = (que, si) => (console.log(`  ${si ? 'ok  ' : 'MAL '} ${que}`), si || mal++)
;(async () => {
  const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  const b = await chromium.launch({ args: GL })
  const abrir = async (nav, { ruta = '', fecha, antes, ...o } = {}) => {
    const c = await nav.newContext({ viewport: { width: 1440, height: 900 }, locale: 'es-CO', ...o })
    await c.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }))
    if (antes) await c.addInitScript(antes)
    if (fecha) await c.addInitScript((d) => { const a = Date.now(), R = Date.now.bind(Date); Date.now = () => d + R() - a }, Date.parse(fecha))
    const p = await c.newPage()
    p.fallas = []
    p.on('pageerror', (e) => p.fallas.push(e.message))
    p.on('console', (m) => m.type() === 'error' && p.fallas.push(m.text()))
    await p.route(/googletagmanager|google-analytics/, (r) => r.abort())
    await p.goto(base + ruta)
    return p
  }
  const est = (p) => p.evaluate(() => {
    const r = document.documentElement, e = document.querySelector('[data-ano]')
    return { on: r.classList.contains('ano-on'), temporada: getComputedStyle(document.querySelector('.hero__ano')).display !== 'none', viva: e.classList.contains('is-viva'), dicho: e.classList.contains('is-dicho'), quieto: e.classList.contains('is-quieto'),
      libre: getComputedStyle(r).overflowY !== 'hidden' && !document.querySelector('main').inert && !r.classList.contains('lenis-stopped'), peli: !!document.querySelector('[data-intro]') && !r.classList.contains('no-intro') }
  })
  const ENERO = '2027-01-05T15:00:00Z'

  console.log('Fechas (hora de Colombia)')
  for (const [f, sale] of [['2027-01-01T04:59:00Z', 0], ['2027-01-01T05:00:30Z', 1], ['2027-01-18T04:58:00Z', 1], ['2027-01-18T05:00:30Z', 0]]) {
    const p = await abrir(b, { fecha: f })
    const e = await est(p)
    ok(`${f}: ${sale ? 'sale' : 'no sale'}`, e.on === !!sale && e.temporada === !!sale && e.peli === !sale)
    await p.context().close()
  }

  console.log('De principio a fin')
  for (const [n, o] of [['computador', {}], ['portatil', { viewport: { width: 1210, height: 653 } }], ['telefono', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['chico', { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }], ['acostado', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }], ['tableta', { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }], ['ancho', { viewport: { width: 2200, height: 1000 } }]]) {
    const p = await abrir(b, { fecha: ENERO, ...o })
    await p.waitForSelector('.ano.is-dicho', { timeout: 9000 }).catch(() => 0)
    await p.waitForTimeout(1300)
    const cabe = await p.evaluate(() => [...document.querySelectorAll('.ano__feliz,.ano__gracias,.ano__salta,.ano__logo')].map((x) => { const g = document.createRange(); g.selectNodeContents(x); return g.getBoundingClientRect() }).every((r) => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight))
    const choca = await p.evaluate(() => { const c = (s) => document.querySelector(s).getBoundingClientRect(), t = (a, z) => a.left < z.right && z.left < a.right && a.top < z.bottom && z.top < a.bottom; return t(c('.ano__logo'), c('.ano__feliz')) || (() => { const g = document.createRange(); g.selectNodeContents(document.querySelector('.ano__gracias')); return t(c('.ano__salta'), g.getBoundingClientRect()) })() })
    if (fotos) await p.screenshot({ path: `${fotos}/saludo-${n}.jpg`, type: 'jpeg', quality: 80 })
    const e = await est(p)
    ok(`${n}: se lee, cabe y nada se pisa`, e.viva && e.dicho && cabe && !choca)
    await p.waitForFunction(() => !document.documentElement.classList.contains('ano-on'), null, { timeout: 9000 }).catch(() => 0)
    await p.waitForTimeout(1600)
    if (fotos) await p.screenshot({ path: `${fotos}/portada-${n}.jpg`, type: 'jpeg', quality: 80 })
    const f = await est(p)
    ok(`${n}: termina solo y suelta la página`, !f.on && f.libre && f.temporada && !p.fallas.length)
    if (p.fallas.length) console.log(p.fallas)
    if (n === 'computador') {
      await p.reload()
      const g = await est(p)
      ok('al volver ya no sale, ni la película encima', !g.on && !g.peli && g.temporada)
      await p.click('[data-ano-otra]')
      await p.waitForSelector('.ano.is-viva', { timeout: 4000 }).catch(() => 0)
      ok('la línea de la portada lo repite', (await est(p)).on)
      await p.keyboard.press('Escape')
      await p.waitForTimeout(250)
      ok('Escape suelta la página de una vez', (await est(p)).libre)
      await p.waitForTimeout(1700)
      ok('  y el foco vuelve a la línea', await p.evaluate(() => document.activeElement?.hasAttribute('data-ano-otra') && !document.documentElement.classList.contains('ano-on')))
    }
    await p.context().close()
  }

  console.log('Sin estorbar')
  for (const [n, hacer] of [['la rueda', (p) => p.mouse.wheel(0, 300)], ['un clic en cualquier parte', (p) => p.mouse.click(300, 700)], ['«Saltar»', (p) => p.click('[data-ano-salta]')]]) {
    const p = await abrir(b, { fecha: ENERO })
    await p.waitForSelector('.ano.is-viva')
    await hacer(p)
    await p.waitForTimeout(300)
    ok(`${n} lo termina`, (await est(p)).libre)
    await p.context().close()
  }
  for (const [n, ruta] of [['un enlace a una sección', '#contacto'], ['?nointro', '?nointro']]) {
    const p = await abrir(b, { fecha: ENERO, ruta })
    ok(`${n} va directo`, !(await est(p)).on)
    await p.context().close()
  }
  {
    const p = await abrir(b, { fecha: ENERO, reducedMotion: 'reduce' })
    let e = await est(p)
    ok('con movimiento reducido no sale; queda la línea', !e.on && e.temporada)
    await p.click('[data-ano-otra]')
    await p.waitForTimeout(700)
    e = await est(p)
    ok('  y al tocarla se ve quieto', e.on && e.quieto && !e.viva)
    if (fotos) await p.screenshot({ path: `${fotos}/saludo-quieto.jpg`, type: 'jpeg', quality: 80 })
    await p.waitForTimeout(4300)
    ok('  y se va solo', !(await est(p)).on && (await est(p)).libre)
    await p.context().close()
  }
  {
    const p = await abrir(b, { fecha: ENERO, antes: () => { HTMLCanvasElement.prototype.getContext = () => null } })
    await p.waitForTimeout(900)
    const e = await est(p)
    ok('sin WebGL: el 2027 quieto', e.on && e.quieto)
    await p.waitForTimeout(4200)
    ok('  y se va solo', !(await est(p)).on && (await est(p)).libre)
    await p.context().close()
  }
  {
    const p = await abrir(b, { fecha: ENERO, antes: () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('no') } }) } })
    ok('sin almacenamiento también sale', (await est(p)).on)
    await p.waitForTimeout(9500)
    ok('  y suelta la página', (await est(p)).libre)
    await p.context().close()
  }
  {
    const c = await b.newContext()
    const p = await c.newPage()
    await p.addInitScript((d) => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); const a = Date.now(), R = Date.now.bind(Date); Date.now = () => d + R() - a }, Date.parse(ENERO))
    await p.route(/assets\/ano-.*\.js/, (r) => r.abort())
    await p.goto(base)
    await p.waitForTimeout(1200)
    const e = await est(p)
    ok('si su archivo no llega, la portada abre igual', !e.on && e.libre)
    await c.close()
  }
  for (const [l, ruta] of [['en', 'en'], ['zh', 'zh']]) {
    const p = await abrir(b, { fecha: ENERO, ruta, locale: l })
    await p.waitForSelector('.ano.is-dicho', { timeout: 9000 }).catch(() => 0)
    await p.waitForTimeout(1300)
    if (fotos) await p.screenshot({ path: `${fotos}/saludo-${l}.jpg`, type: 'jpeg', quality: 80 })
    ok(`/${ruta}: ${await p.evaluate(() => [...document.querySelectorAll('.ano__feliz,.ano__gracias')].map((x) => x.textContent).join(' · '))}`, (await est(p)).dicho)
    await p.context().close()
  }
  await b.close()
  console.log(mal ? `${mal} por revisar` : 'el saludo, en verde')
  process.exit(mal ? 1 : 0)
})()
