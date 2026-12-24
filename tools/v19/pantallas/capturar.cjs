/**
 * Las interfaces que van dentro del teléfono y del portátil en 3D, en español y en inglés (datos de ejemplo):
 *   NODE_PATH=$(npm root -g) node tools/v19/pantallas/capturar.cjs     → tools/v19/pantallas/*.png (no se suben)
 * Avisa si algún texto no cabe en su sitio.
 */
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch()
  for (const [f, width, height] of [['telefono', 1180, 2556], ['portatil', 2080, 1300]])
    for (const l of ['es', 'en']) {
      const p = await b.newPage({ viewport: { width, height } })
      await p.goto(`file://${__dirname}/${f}-${l}.html`, { waitUntil: 'networkidle' })
      await p.evaluate(() => document.fonts.ready)
      const largos = await p.evaluate(() => [...document.querySelectorAll('nav a,.k *,.c *,.iv li,.ag li,h1,h2,h3,header *,.est')].filter((e) => getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 40)))
      if (largos.length) console.error(`${f}-${l}: no cabe`, largos)
      await p.screenshot({ path: `${__dirname}/${f}-${l}.png` })
      await p.close()
    }
  await b.close()
})()
