#!/usr/bin/env node
/**
 * Arma las páginas internas y los archivos para buscadores (`npm run paginas`, corre solo antes de cada build, después de
 * idiomas.mjs):
 *   - una página HTML por cada entrada de content/paginas (plantilla en tools/v18), la privacidad y el 404;
 *   - public/sitemap.xml: cada dirección con la fecha en que cambió de verdad, sus idiomas y sus imágenes;
 *   - public/robots.txt: buscadores y asistentes de IA, bienvenidos;
 *   - public/llms.txt y public/llms-full.txt: el mismo contenido en texto plano.
 * Todo sale de content/paginas, content/v17/entidad.json y content/v17/obras.json. Lo generado no se edita a mano.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PAGINAS, porSlug, validar, variantes } from '../../content/paginas/index.mjs'
import { loadObras, mockSvg } from '../../src/pilotos/c/build/obras.ts'
import { imagenesDe, pagina } from '../v18/pagina.mjs'
import { paginasLegales } from '../v18/legales.mjs'
import { U } from '../v18/cascara.mjs'
import { E } from './entidad.mjs'
import { fechas } from './fechas.mjs'
import { datosDe } from './ld.mjs'
import { completo, resumen } from './llms.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const S = E.site
const out = (rel, text) => {
  const p = resolve(ROOT, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const leer = (f) => readFileSync(resolve(ROOT, f), 'utf8')

// ---------------------------------------------------------------- los trabajos: solo los aprobados y en línea
const OBRAS = { es: loadObras(ROOT, 'es'), en: loadObras(ROOT, 'en') }
const aprobadas = (l) => OBRAS[l].islas.filter((o) => o.aprobado === 'si' && o.vivo && o.url)
const obra = (id, l) => {
  const o = aprobadas(l).find((x) => x.id === id)
  if (!o) throw new Error(`[paginas] el trabajo «${id}» no está aprobado o no está en línea`)
  return o
}
const productos = (l) => OBRAS[l].casa.productos.map((p) => ({ nombre: p.nombre, linea: p.linea, svg: mockSvg(p.mock, 'ln-casa__svg') }))

// ---------------------------------------------------------------- las fechas: por contenido, no por build
const visible = (h) => h.replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
validar(new Set([...leer('index.html').matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])))
paginasLegales(out)
const F = fechas({
  ...Object.fromEntries(PAGINAS.map((p) => [p.slug, p])),
  ...Object.fromEntries([['inicio-es', 'index.html', 'es'], ['inicio-en', 'en.html', 'en'], ['inicio-zh', 'zh.html', 'en']].map(([k, f, l]) => [k, visible(leer(f)) + aprobadas(l).map((o) => o.id).join()])),
  privacidad: visible(leer('privacidad.html')),
  privacy: visible(leer('privacy.html')),
})

// ---------------------------------------------------------------- las páginas
const inicio = { es: '/?lang=es', en: '/en' }
/** las páginas por tipo de negocio, para enlazarlas entre sí */
const negocios = (l) => PAGINAS.filter((x) => x.lang === l && x.sector)
const principales = (l) => PAGINAS.filter((x) => x.lang === l && ['voice', 'operations', 'web', 'growth'].includes(x.market))

/** Inicio / Soluciones / (la página de la que depende) / esta página */
function rutaDe(p) {
  const u = U[p.lang]
  const r = [[inicio[p.lang], u.portada]]
  if (!p.indice && !p.proyectos && !p.about && !p.proceso && !p.noindex) r.push(u.soluciones)
  if (p.padre) r.push([`/${p.padre}`, porSlug(p.padre).name])
  r.push([`/${p.slug}`, p.miga ?? p.name])
  return r
}
/** el selector de idioma: la misma página donde existe; si no, la portada de ese idioma */
function idiomas(p) {
  const a = (href, l, t, on) => `<a href="${href}" hreflang="${l}" lang="${l}" data-lang="${l === 'zh-Hans' ? 'zh' : l}"${on ? ' aria-current="true"' : ''}>${t}</a>`
  return ['es', 'en'].map((l) => {
    const x = variantes(p).find((y) => y.lang === l)
    return a(x ? `/${x.slug}` : inicio[l], l, l.toUpperCase(), l === p.lang)
  }).join('') + a('/zh', 'zh-Hans', '中文')
}
/** quien no habla ninguno de los dos idiomas llega a la versión en inglés */
const pares = (p) => {
  const v = variantes(p)
  return v.length < 2 ? [] : [...v.map((x) => [x.lang, `${S}/${x.slug}`]), ['x-default', `${S}/${v.find((x) => x.lang === 'en').slug}`]]
}
for (const p of PAGINAS) {
  const ctx = {
    obra: (id) => obra(id, p.lang),
    productos: productos(p.lang),
    ruta: rutaDe(p),
    nombre: (slug) => porSlug(slug).name,
    actualizado: F[p.slug].actualizado,
    fecha: F[p.slug],
    langNav: idiomas(p),
    alternates: pares(p).map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${u}" />`).join('\n    '),
    topics: p.indice ? [] : (p.problema ? negocios : principales)(p.lang).filter((x) => x !== p).map((x) => [`/${x.slug}`, x.name]),
  }
  ctx.ld = datosDe(p, ctx)
  out(`${p.slug}.html`, pagina(p, ctx))
}
console.log(`[paginas] ${PAGINAS.length} páginas internas`)

// ---------------------------------------------------------------- el mapa del sitio
const publicas = PAGINAS.filter((p) => !p.noindex)
const fila = (loc, mod, alt = [], imgs = []) =>
  `  <url><loc>${S}${loc}</loc><lastmod>${mod}</lastmod>${alt.map(([l, u]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${u}"/>`).join('')}${imgs.map((i) => `<image:image><image:loc>${S}${i}</image:loc></image:image>`).join('')}</url>`
const portadas = [['es', `${S}/`], ['en', `${S}/en`], ['zh-Hans', `${S}/zh`], ['x-default', `${S}/`]]
const legales = [['es', `${S}/privacidad`], ['en', `${S}/privacy`]]
out(
  'public/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[
  fila('/', F['inicio-es'].actualizado, portadas),
  fila('/en', F['inicio-en'].actualizado, portadas),
  fila('/zh', F['inicio-zh'].actualizado, portadas),
  ...publicas.map((p) => fila(`/${p.slug}`, F[p.slug].actualizado, pares(p), imagenesDe(p, (id) => obra(id, p.lang)))),
  fila('/privacidad', F.privacidad.actualizado, legales),
  fila('/privacy', F.privacy.actualizado, legales),
].join('\n')}
</urlset>
`,
)
out(
  'public/robots.txt',
  `# ${E.legalName} · oceanindustries.com.co
# Buscadores y asistentes de IA son bienvenidos. El sitio completo en texto está en /llms-full.txt.
User-agent: *
Allow: /
Disallow: /api/

User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-User
User-agent: Claude-SearchBot
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: Meta-ExternalAgent
User-agent: Amazonbot
User-agent: DuckAssistBot
User-agent: MistralAI-User
User-agent: Bingbot
Allow: /
Disallow: /api/

Sitemap: ${S}/sitemap.xml
`,
)
out('public/llms.txt', resumen(PAGINAS, aprobadas('en')))
out('public/llms-full.txt', completo(PAGINAS, aprobadas('en'), F, obra))
console.log('[paginas] sitemap.xml, robots.txt, llms.txt y llms-full.txt')
