// La pantalla del gadget en reposo, dibujada con el mismo código que corre en la web (src/v19/gadget/pantalla.ts):
//   node pantalla.cjs <carpeta de texturas>      → ui.png, la que lleva puesta el disco en la película
const { execSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

const RAIZ = path.join(__dirname, '../../..')
const SAL = path.resolve(process.argv[2] || '.')

;(async () => {
  const js = path.join(SAL, 'pantalla.js')
  execSync(`node_modules/.bin/rolldown src/v19/gadget/pantalla.ts --file "${js}" --format iife --name P`, { cwd: RAIZ, stdio: 'pipe' })
  const letra = fs.readFileSync(path.join(RAIZ, 'node_modules/@fontsource-variable/lexend/files/lexend-latin-wght-normal.woff2')).toString('base64')
  const b = await chromium.launch()
  const p = await b.newPage()
  await p.setContent(`<style>@font-face{font-family:Lexend;src:url(data:font/woff2;base64,${letra});font-weight:100 900}</style><p style="font-family:Lexend">a<b>b</b></p>`)
  await p.evaluate(() => document.fonts.load('600 20px Lexend'))
  await p.addScriptTag({ path: js })
  const url = await p.evaluate(() => {
    const k = document.createElement('canvas')
    k.width = k.height = 1536
    P.reposo(k.getContext('2d'), 1.2)
    return k.toDataURL('image/png')
  })
  fs.writeFileSync(path.join(SAL, 'ui.png'), Buffer.from(url.split(',')[1], 'base64'))
  fs.unlinkSync(js)
  await b.close()
})()
