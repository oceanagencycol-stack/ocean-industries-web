/**
 * La última puerta antes de publicar: revisa lo que de verdad se va a servir (`dist/`), no el código. Corre sola después de
 * cada build (package.json → postbuild), también en Vercel: si algo falla, no se publica.
 *   npm run build   ·   o suelta: node --test qa/dist.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const D = 'dist'
const leer = (p) => readFileSync(p, 'utf8')
const paginas = readdirSync(D).filter((f) => f.endsWith('.html'))
const H = Object.fromEntries(paginas.map((f) => [f, leer(`${D}/${f}`)]))
const vercel = JSON.parse(leer('vercel.json'))
const SITIO = 'https://www.oceanindustries.com.co'
const sinScripts = (h) => h.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '')
const ids = (h) => new Set([...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]))
const patron = (s) => new RegExp('^' + s.replace(/:[a-z]+\*?(\([^)]*\))?/gi, '.+').replace(/\(\.\*\)/g, '.*') + '$')
const redirige = (ruta) => vercel.redirects.find((r) => !r.has && patron(r.source).test(ruta))
/** /ruta → el archivo que la sirve */
const archivo = (ruta) => {
  if (ruta === '/' || ruta === '') return 'index.html'
  const f = `${ruta.slice(1)}.html`
  return H[f] ? f : null
}

test('están todas las páginas y ninguna de desarrollo', () => {
  for (const p of ['index', 'en', 'zh', 'privacidad', 'privacy', '404', 'agentes-ia', 'ai-agents', 'sobre-ocean', 'about-ocean', 'miami', 'cartagena', 'cali', 'soluciones', 'solutions', 'proyectos', 'projects', 'guia-probar-agente-ia', 'ai-agent-checklist', 'empresas', 'mid-size-companies', 'como-trabajamos', 'how-we-work']) assert.ok(H[`${p}.html`], p)
  for (const f of paginas) assert.doesNotMatch(f, /^(dev-|piloto)/, f)
})

test('cada página: un solo h1, título y descripción que caben, y nada a medio reemplazar', () => {
  for (const [f, h] of Object.entries(H)) {
    const cuerpo = sinScripts(h)
    assert.equal((cuerpo.match(/<h1\b/g) || []).length, 1, `${f}: h1`)
    const t = h.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, '&')
    assert.ok(t.length > 5 && t.length <= 60, `${f}: título de ${t.length}`)
    const d = h.match(/<meta name="description" content="([^"]*)"/)?.[1]
    if (f !== '404.html') assert.ok(d && d.length <= 165, `${f}: descripción de ${d?.length}`)
    assert.doesNotMatch(h, /__SITE_URL__|<!--[A-Z][A-Z_]+(:[^>]*)?-->|undefined<|\[object Object\]/, f)
    assert.match(h, /<html lang="(es|en|zh-Hans)"/, f)
  }
})

test('todo archivo que se pide existe', () => {
  for (const [f, h] of Object.entries(H)) {
    const pide = new Set()
    for (const [, v] of h.matchAll(/\b(?:src|href|poster|data-src|data-hd|data-sd)="(\/[^"#?]+\.[a-z0-9]{2,11})(?:[?#][^"]*)?"/gi)) pide.add(v)
    for (const [, set] of h.matchAll(/\bsrcset="([^"]+)"/g)) if (!set.startsWith('data:')) for (const x of set.split(',')) pide.add(x.trim().split(/\s+/)[0])
    for (const [, u] of h.matchAll(/url\((?:'|")?(\/[^'")]+)/g)) pide.add(u)
    for (const v of pide) assert.ok(existsSync(D + decodeURIComponent(v.split('?')[0])), `${f}: falta ${v}`)
    const og = h.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
    if (f !== '404.html') assert.ok(og?.startsWith(SITIO) && existsSync(D + og.slice(SITIO.length)), `${f}: imagen para compartir ${og}`)
  }
})

test('lo que lleva sello (?v=…) lleva el de su contenido: quien ya vino no ve la captura vieja', () => {
  const ya = new Map()
  let n = 0
  for (const [f, h] of Object.entries(H))
    for (const [, ruta, v] of h.matchAll(/["\s,](\/v17\/[^"\s,?]+)\?v=([0-9a-f]+)/g)) {
      if (!ya.has(ruta)) ya.set(ruta, createHash('sha256').update(readFileSync(D + ruta)).digest('hex').slice(0, 8))
      assert.equal(v, ya.get(ruta), `${f}: ${ruta}`)
      n++
    }
  assert.ok(n > 100, `solo ${n} imágenes con sello`)
})

test('cada enlace interno llega: la página existe y el ancla también', () => {
  for (const [f, h] of Object.entries(H)) {
    const propias = ids(sinScripts(h))
    for (const [, href] of sinScripts(h).matchAll(/<a\b[^>]*\shref="([^"]+)"/g)) {
      if (/^(https?:|mailto:|tel:|sms:)/.test(href)) continue
      const [antes, ancla] = href.split('#')
      const ruta = antes.split('?')[0]
      if (/\.[a-z0-9]{2,5}$/i.test(ruta) || ruta.startsWith('/api/')) continue
      let destino = !antes ? f : archivo(ruta)
      if (!destino && redirige(ruta)) assert.fail(`${f}: ${href} pasa por una redirección; enlaza directo a ${redirige(ruta).destination}`)
      assert.ok(destino, `${f}: ${href} no existe`)
      if (ancla) assert.ok((destino === f ? propias : ids(sinScripts(H[destino]))).has(ancla), `${f}: ${href} no tiene ese ancla`)
    }
  }
})

test('los idiomas se señalan entre sí y el mapa del sitio dice lo mismo', () => {
  const mapa = leer(`${D}/sitemap.xml`)
  for (const [f, h] of Object.entries(H)) {
    const canon = h.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
    if (f === '404.html') continue
    assert.ok(canon?.startsWith(SITIO), `${f}: canónica`)
    const yo = canon.slice(SITIO.length) || '/'
    assert.equal(archivo(yo), f, `${f}: la canónica apunta a ${yo}`)
    const indexa = !/<meta name="robots" content="noindex/.test(h)
    assert.equal(mapa.includes(`<loc>${canon}</loc>`), indexa, `${f}: mapa del sitio`)
    for (const [, l, u] of h.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)) {
      const g = archivo(u.slice(SITIO.length) || '/')
      assert.ok(g, `${f}: hreflang ${l} → ${u}`)
      assert.ok(H[g].includes(`href="${canon}"`), `${f} ↔ ${g}`)
    }
  }
})

test('los datos estructurados se leen y ningún trabajo sin aprobar se sirve', () => {
  for (const [f, h] of Object.entries(H)) for (const [, j] of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(j), f)
  const si = new Set(JSON.parse(leer('content/v17/obras.json')).islas.filter((o) => o.aprobado === 'si').flatMap((o) => [`${o.img}.webp`, `${o.img}-640.webp`, `${o.img}-900.webp`, ...(o.clip ? [`${o.clip}.webm`, `${o.clip}.mp4`] : [])]))
  const servidos = readdirSync(`${D}/v17/trabajo`)
  for (const f of servidos) assert.ok(si.has(f), `sin aprobar: ${f}`)
  for (const f of si) assert.ok(servidos.includes(f), `falta: ${f}`)
  for (const [f, h] of Object.entries(H)) assert.doesNotMatch(h, /ethnos/i, f)
})

test('la política de seguridad permite justo los scripts en línea que hay', () => {
  const csp = vercel.headers.flatMap((x) => x.headers).find((x) => x.key === 'Content-Security-Policy').value
  const permitidos = new Set(csp.match(/'sha256-[^']+'/g) || [])
  const usados = new Set()
  for (const [f, h] of Object.entries(H))
    for (const [, attrs, code] of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (/\bsrc=|ld\+json/.test(attrs)) continue
      if (/speculationrules/.test(attrs)) assert.doesNotThrow(() => JSON.parse(code), f)
      const hash = `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`
      assert.ok(permitidos.has(hash), `${f}: script en línea sin permiso ${hash}`)
      usados.add(hash)
    }
  assert.deepEqual([...permitidos].filter((x) => !usados.has(x)), [], 'huellas que ya no se usan')
})

test('la letra y el estilo llegan con la página: sin hojas tardías ni fuentes de otras versiones', () => {
  const js = readdirSync(`${D}/assets`).filter((f) => f.endsWith('.js'))
  for (const f of js) assert.doesNotMatch(leer(`${D}/assets/${f}`).match(/__vite__mapDeps=[\s\S]{0,4000}?\]\)/)?.[0] || '', /\.css/, `${f} pide una hoja de estilo después de pintar`)
  for (const [f, h] of Object.entries(H)) {
    assert.doesNotMatch(h, /<link rel="stylesheet"/, f)
    assert.match(h, /<link rel="preload" href="\/assets\/unbounded-latin-wght[^"]+" as="font"/, f)
    assert.match(h, /<link rel="preload" href="\/assets\/lexend-latin-wght[^"]+" as="font"/, f)
  }
  for (const f of readdirSync(`${D}/assets`)) assert.doesNotMatch(f, /^(syne|fraunces|geist|archivo)/i, f)
})

test('el peso no se va: lo que baja antes de leer la primera frase', () => {
  const gz = (x) => gzipSync(x).length / 1024
  const tope = { 'index.html': 72, 'en.html': 72, 'zh.html': 74 }
  for (const [f, h] of Object.entries(H)) assert.ok(gz(h) < (tope[f] || 22), `${f}: ${gz(h).toFixed(1)} KB`)
  for (const f of readdirSync(`${D}/assets`)) if (/^main-.*\.js$/.test(f)) assert.ok(gz(readFileSync(`${D}/assets/${f}`)) < 56, `${f}: ${gz(readFileSync(`${D}/assets/${f}`)).toFixed(1)} KB`)
})

test('quien busca los archivos de siempre los encuentra', () => {
  for (const f of ['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'site.webmanifest', 'og.jpg', '.well-known/security.txt']) assert.ok(existsSync(`${D}/${f}`), f)
  const m = JSON.parse(leer(`${D}/site.webmanifest`))
  for (const i of m.icons) assert.ok(existsSync(D + i.src), i.src)
  for (const r of vercel.redirects) if (r.destination.startsWith('/')) assert.ok(archivo(r.destination.split(/[?#]/)[0]) || /:/.test(r.destination), `${r.source} → ${r.destination}`)
})
