/**
 * Secuencia de cuadros de un piloto v17 (para mirar el movimiento cuadro a cuadro).
 *   node qa/pilotos-frames.cjs <url> <carpeta> <ancho>x<alto> [--intro=3200] [--every=130] [--px=110] [--play]
 * Graba la entrada (cada --every ms durante --intro ms) y luego baja toda la página con la rueda (escritorio) o con
 * scroll nativo (teléfono), un paso de --px por cuadro. Con --play, toca «Escuchar» y graba 12 s de la llamada sonando.
 */
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright')
const fs = require('node:fs')
const path = require('node:path')

const [url, out, size] = process.argv.slice(2)
const arg = (k, d) => {
  const m = process.argv.find((a) => a.startsWith(`--${k}=`))
  return m ? Number(m.split('=')[1]) : d
}
const [W, H] = size.split('x').map(Number)
const phone = W < 700
const INTRO = arg('intro', 3200)
const EVERY = arg('every', 130)
const PX = arg('px', phone ? 70 : 110)
const PLAY = process.argv.includes('--play')

;(async () => {
  fs.mkdirSync(out, { recursive: true })
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  })
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  let n = 0
  const shot = async () => {
    await page.screenshot({ path: path.join(out, `f${String(n++).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 62 })
  }
  const t0 = Date.now()
  while (Date.now() - t0 < INTRO) {
    await shot()
    await page.waitForTimeout(EVERY)
  }
  if (PLAY) {
    await page.click('[data-play]')
    const t1 = Date.now()
    while (Date.now() - t1 < arg('playms', 12000)) {
      await shot()
      await page.waitForTimeout(250)
    }
  } else {
    const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
    if (!phone) await page.mouse.move(W / 2, H / 2)
    for (let y = PX; y < total + PX * 8; y += PX) {
      if (phone) await page.evaluate((yy) => window.scrollTo(0, yy), Math.min(total, y))
      else await page.mouse.wheel(0, PX)
      await page.waitForTimeout(EVERY)
      await shot()
    }
  }
  console.log(`${n} cuadros en ${out}; errores de consola: ${errors.length}`)
  errors.slice(0, 10).forEach((e) => console.log('  ', e))
  await browser.close()
})()
