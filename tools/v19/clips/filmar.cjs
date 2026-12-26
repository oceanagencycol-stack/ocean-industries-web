/**
 * Filma la portada de un trabajo cuadro por cuadro, con el reloj de la página en la mano: sale fluida aunque el equipo sea
 * lento, y siempre igual. Los sitios se abren en local desde su propio repositorio (nada se le pide al sitio publicado).
 *   NODE_PATH=$(npm root -g) node tools/v19/clips/filmar.cjs <sasha|arango|rumbra> <carpeta> [cuadros=148]
 *   bash tools/v19/clips/codificar.sh <carpeta>/<sasha|arango|rumbra>      → public/v17/trabajo/<id>.webm y .mp4
 * El primer cuadro es la foto fija de la tarjeta (en Arango, `<id>.webp` sale de ahí). Menos de cinco segundos: con eso no
 * hace falta un botón de pausa (WCAG 2.2.2). Para otro trabajo: una entrada nueva en GUION y `clip` en obras.json.
 */
const { chromium } = require('playwright'); const sharp = require('sharp'); const fs = require('fs')
const RELOJ = () => {
  const raf0 = window.requestAnimationFrame.bind(window), caf0 = window.cancelAnimationFrame.bind(window), now0 = performance.now.bind(performance), date0 = Date.now.bind(Date), st0 = window.setTimeout.bind(window), ct0 = window.clearTimeout.bind(window)
  let t = 0, dia = 0, quieto = false, id = 1e6; const cola = new Map(), relojes = new Map()
  performance.now = () => (quieto ? t : now0()); Date.now = () => (quieto ? dia + t : date0())
  window.requestAnimationFrame = (f) => { if (!quieto) return raf0((x) => (quieto ? cola.set(++id, f) : f(x))); cola.set(++id, f); return id }
  window.cancelAnimationFrame = (i) => { cola.delete(i); caf0(i) }
  window.setTimeout = (f, ms = 0, ...a) => { if (!quieto) return st0(f, ms, ...a); relojes.set(++id, { en: t + ms, f: () => (typeof f === 'function' ? f(...a) : 0) }); return id }
  window.clearTimeout = (i) => { relojes.delete(i); ct0(i) }
  const jugar0 = HTMLMediaElement.prototype.play, pausa0 = HTMLMediaElement.prototype.pause; const vivos = new Set()
  HTMLMediaElement.prototype.play = function () { if (!quieto) return jugar0.call(this); vivos.add(this); return Promise.resolve() }
  HTMLMediaElement.prototype.pause = function () { vivos.delete(this); return pausa0.call(this) }
  window.__videos = async (ms) => { await Promise.all([...vivos].filter((v) => v.duration && v.readyState > 1).map((v) => new Promise((r) => { const fin = setTimeout0(r, 400); v.addEventListener('seeked', () => { ct0(fin); r() }, { once: true }); v.currentTime = (v.currentTime + ms / 1000) % v.duration }))) }
  const setTimeout0 = st0
  window.__suelta = (v) => vivos.delete(v)
  window.__quieto = () => { for (const v of document.querySelectorAll('video')) if (!v.paused) { pausa0.call(v); vivos.add(v) } t = now0(); dia = date0() - t; quieto = true; for (const a of document.getAnimations()) if (a.playState === 'running') a.pause() }
  window.__paso = (ms) => {
    t += ms
    for (const [i, r] of [...relojes]) if (r.en <= t) { relojes.delete(i); r.f() }
    for (const a of document.getAnimations()) { if (a.playState === 'running') a.pause(); if (a.playState === 'paused' && a.currentTime != null) { const fin = a.effect?.getComputedTiming?.().endTime ?? Infinity; const c = Number(a.currentTime) + ms; if (c >= fin) a.finish(); else a.currentTime = c } }
    const f = [...cola.values()]; cola.clear(); for (const g of f) g(t)
  }
}
const GUION = {
  sasha: { url: 'http://localhost:4300/', espera: 7000, paso: (f) => (f >= 97 ? 46 : 1000 / 30), async en(p, f) {
    const toca = (q) => p.evaluate((q) => { const b = [...document.querySelectorAll('.portada ' + q)].find((x) => x.getClientRects().length && !x.closest('[inert]') && !x.disabled); b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })) }, q)
    if (f === 4 || f === 50) await toca('[data-mover="1"]')
    if (f === 97) await toca('[data-ir="0"]')
  } },
  // abre con su portada (la foto de la tarjeta) y pasa al simulador de muelles, que llena el camión
  rumbra: { antes: { url: 'http://localhost:3088/', cuadros: 24, cruce: 12 }, url: 'http://localhost:3088/muelle.html', espera: 2500, async en(p, f) {
    if ([14, 32, 50, 68, 86].includes(f)) await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Agregar ×2/.test(b.textContent) && b.offsetParent).click())
  } },
  // la portada de la v18: el anillo gira con la mano y, al bajar, el diafragma se abre y la firma se escribe
  arango: { url: 'http://localhost:4181/?tier=2', espera: 14000, async en(p, f) {
    // un arrastre como el de una mano: arranca suave, toma velocidad y se suelta
    const mano = (tipo, x) => p.evaluate(([tipo, x]) => (tipo === 'pointerdown' ? document.getElementById('inicio') : window).dispatchEvent(new PointerEvent(tipo, { bubbles: true, button: 0, clientX: x, clientY: 640 })), [tipo, x])
    if (f === 4) { this.x = 1100; await mano('pointerdown', this.x) }
    if (f > 4 && f <= 62) { this.x += 17 * Math.sin((Math.PI * (f - 4)) / 62); await mano('pointermove', this.x) }
    if (f === 63) await mano('pointerup', this.x)
    if (f >= 66 && f <= 138) { const k = (f - 66) / 72, e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; await p.evaluate((y) => scrollTo(0, y), e * 1780) }
  } },
}
;(async () => {
  const [, , cual, carpeta, n = '148'] = process.argv; const G = GUION[cual], D = require('path').resolve(carpeta, cual); fs.mkdirSync(D, { recursive: true })
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.addInitScript(RELOJ)
  const abrir = async (url, ms) => { await p.goto(url, { waitUntil: 'load' }); await p.addStyleTag({ content: '::-webkit-scrollbar{display:none!important}html{scrollbar-width:none!important}' }); await p.waitForTimeout(ms) }
  const foto = () => p.screenshot({ type: 'jpeg', quality: 93 })
  let portada = null; const A = G.antes || { cuadros: 0, cruce: 0 }
  if (G.antes) { await abrir(A.url, 4000); portada = await foto() }
  await abrir(G.url, G.espera); await p.evaluate(() => __quieto()); await p.waitForTimeout(300)
  const t0 = Date.now()
  for (let k = 0; k < +n; k++) {
    let img = portada; const f = k - A.cuadros
    if (f >= 0) {
      await G.en(p, f); await p.evaluate(async (ms) => { __paso(ms); await __videos(ms) }, G.paso ? G.paso(f) : 1000 / 30); img = await foto()
      if (f < A.cruce) img = await sharp(portada).composite([{ input: await sharp(img).ensureAlpha((f + 1) / (A.cruce + 1)).png().toBuffer() }]).jpeg({ quality: 93 }).toBuffer()
    }
    fs.writeFileSync(`${D}/${String(k).padStart(4, '0')}.jpg`, img)
  }
  console.log(cual, 'listo', ((Date.now() - t0) / 1000).toFixed(0), 's'); await b.close()
})()
