/**
 * Las imágenes que se ven al compartir la web (WhatsApp, LinkedIn, X…): una por página y por idioma, con el titular de
 * esa página, la letra y el papel de la marca y su misma imagen. Salen de los HTML ya generados, así nunca dicen otra cosa.
 *   NODE_PATH=$(npm root -g) npm run og
 * Escribe public/og/<página>.jpg (1200×630). `qa/dist.test.mjs` avisa si una página se queda sin la suya.
 */
const { chromium } = require('playwright')
const sharp = require('sharp')
const { readFileSync, readdirSync, mkdirSync } = require('node:fs')
const { resolve } = require('node:path')
const ROOT = resolve(__dirname, '../..')
// las imágenes de los HTML llevan su sello (?v=…): el archivo es lo de antes
const b64 = (f, mime) => `data:${mime};base64,${readFileSync(resolve(ROOT, f.split('?')[0])).toString('base64')}`
const letra = (fam, dir) =>
  readdirSync(resolve(ROOT, `node_modules/@fontsource-variable/${dir}/files`))
    .filter((f) => /-(latin|latin-ext)-wght-normal\.woff2$/.test(f))
    .map((f) => `@font-face{font-family:'${fam}';font-weight:200 900;src:url(${b64(`node_modules/@fontsource-variable/${dir}/files/${f}`, 'font/woff2')}) format('woff2');${/latin-ext/.test(f) ? 'unicode-range:U+0100-02AF,U+1E00-1EFF;' : 'unicode-range:U+0000-00FF,U+2000-206F,U+2190-21FF;'}}`)
    .join('')
const FUENTES = letra('Unbounded', 'unbounded') + letra('Lexend', 'lexend')
const marca = (f) => readFileSync(resolve(ROOT, 'marca/v3', f), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<svg /, '<svg class="m" ')
const SIMBOLO = marca('simbolo-simetrico.svg'), LOGO = marca('logo-sin-r.svg')
// dónde está lo importante de cada foto (si no se dice, arriba a la izquierda: así se lee una web)
const FOCO = { 'lab/doc-': '86% 50%', 'fotos/telefono': '65% 50%', 'fotos/portatil': '15% 50%', 'lab/llamada': '61% 50%' }
const limpio = (h) => h.replace(/<(?!\/?em\b)[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

const paginas = [
  ['inicio-es', 'index.html'], ['inicio-en', 'en.html'], ['inicio-zh', 'zh.html'],
  ...readdirSync(ROOT)
    .filter((f) => f.endsWith('.html'))
    .filter((f) => /class="ln-hero[ "]/.test(readFileSync(resolve(ROOT, f), 'utf8')) && !/content="noindex/.test(readFileSync(resolve(ROOT, f), 'utf8')))
    .map((f) => [f.slice(0, -5), f]),
]
;(async () => {
  mkdirSync(resolve(ROOT, 'public/og'), { recursive: true })
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })
  for (const [id, f] of paginas) {
    const h = readFileSync(resolve(ROOT, f), 'utf8')
    const inicio = id.startsWith('inicio')
    const h1 = h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]
    // en chino no hay espacios donde partir: se respetan las líneas de la portada
    const titulo = id === 'inicio-zh' ? [...h1.matchAll(/<span class="ln"><span>([\s\S]*?)<\/span><\/span>/g)].map((m) => limpio(m[1])).join('<br>') : limpio(h1)
    // arriba va de qué trata: en la portada, su frase; en las demás, el último nivel de la ruta (Agentes de IA, Cartagena…)
    const ruta = [...((h.match(/<nav class="ln-migas"[\s\S]*?<\/nav>/) || [''])[0].matchAll(/<li>([\s\S]*?)<\/li>/g))].map((m) => limpio(m[1]))
    const kick = inicio ? limpio((h.match(/<p class="hero__kick"[^>]*>([\s\S]*?)<\/p>/) || [, ''])[1]) : `Ocean Industries · ${ruta.at(-1)}`
    const src = !inicio && (h.match(/<figure class="ln-vis[^>]*>[\s\S]*?<img src="([^"]+)"/) || h.match(/<article class="ln-caso"[\s\S]*?<img src="([^"]+)"/) || [])[1]
    const retrato = /ln-vis--retrato/.test(h)
    // sin imagen propia en la portada (los proyectos): la primera captura de la página
    // los sitios de los clientes se ven completos, uno sobre otro: recortados, una cara quedaba a la mitad
    const webs = /trabajo/.test(src || '') ? [...new Set([...h.matchAll(/<img src="(\/v17\/trabajo\/[\w-]+\.webp)(?:\?v=\w+)?"/g)].map((m) => m[1]))].slice(0, 2) : []
    const vista = inicio ? `<div class="sim">${SIMBOLO}</div>` : webs.length > 1 ? `<div class="pila">${webs.map((x) => `<img src="${b64('public' + x, 'image/webp')}">`).join('')}</div>` : retrato ? `<div class="ret"><img src="${b64('public' + src, 'image/webp')}"></div>` : `<div class="vis ${/trabajo/.test(src) ? 'web' : ''}"><img src="${b64('public' + src, 'image/webp')}" style="object-position:${FOCO[Object.keys(FOCO).find((k) => src.includes(k))] || 'left top'}"></div>`
    await p.setContent(`<!doctype html><html lang="${h.match(/<html lang="([^"]+)"/)[1]}"><style>${FUENTES}
      *{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;position:relative;color:#111316;font-family:Lexend,'Noto Sans CJK SC',sans-serif;background:radial-gradient(90% 90% at 78% 8%,#fbfaf6 0%,transparent 60%),radial-gradient(70% 70% at 6% 104%,#e4e0d6 0%,transparent 70%),#f4f2ec}
      .txt{position:absolute;left:64px;top:60px;bottom:56px;width:${inicio ? 690 : 620}px;display:flex;flex-direction:column}
      .k{font-size:21px;font-weight:500;color:rgba(17,19,22,.68);line-height:1.35}
      h1{margin-top:22px;font:500 72px/1.06 Unbounded,'Noto Sans CJK SC',sans-serif;letter-spacing:-.05em;text-wrap:balance}h1 em{font-style:normal;font-weight:300}
      .pie{margin-top:auto;display:flex;align-items:center;gap:22px;font-size:20px;font-weight:450;color:rgba(17,19,22,.68)}.pie .m{width:150px;height:auto;color:#111316}
      .sim{position:absolute;right:70px;top:50%;translate:0 -50%;width:350px;color:#111316}.sim .m{width:100%;height:auto}
      .vis{position:absolute;left:730px;top:60px;bottom:60px;width:410px}.vis.web{width:560px}.vis img{width:100%;height:100%;object-fit:cover;object-position:left top;border-radius:28px;box-shadow:0 40px 80px -40px rgba(42,36,24,.55)}
      .pila{position:absolute;right:44px;top:50%;width:452px;height:430px;translate:0 -50%}.pila img{position:absolute;aspect-ratio:16/10;object-fit:cover;object-position:top;border-radius:20px;box-shadow:0 0 0 1px rgba(17,19,22,.08),0 40px 70px -36px rgba(42,36,24,.6)}.pila img:first-child{top:0;right:0;width:100%}.pila img:last-child{bottom:0;left:-34px;width:68%;border-radius:16px}
      .ret{position:absolute;right:70px;bottom:0;width:430px;height:560px}.ret::before{content:'';position:absolute;inset:auto 0 24px;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 34% 26%,#7fd3d8,#1f8f99 62%,#14626c)}.ret img{position:relative;width:100%;height:100%;object-fit:contain;object-position:bottom;clip-path:inset(0 0 24px 0 round 0 0 50% 50%/0 0 40% 40%)}
      </style><body><div class="txt"><p class="k">${kick}</p><h1>${titulo}</h1><div class="pie">${LOGO}<span>oceanindustries.com.co</span></div></div>${vista}</body></html>`)
    await p.evaluate(async () => {
      await document.fonts.ready
      const t = document.querySelector('h1'), pie = document.querySelector('.pie')
      for (let s = 76; s > 34; s -= 2) {
        t.style.fontSize = s + 'px'
        if (t.getBoundingClientRect().bottom < 630 - 56 - pie.offsetHeight - 26 && t.scrollWidth <= t.clientWidth) break
      }
    })
    await p.waitForTimeout(150)
    const png = await p.screenshot()
    const o = await sharp(png).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(resolve(ROOT, `public/og/${id}.jpg`))
    console.log(`public/og/${id}.jpg`, Math.round(o.size / 1024) + ' KB')
  }
  await b.close()
})()
