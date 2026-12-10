/**
 * OCEAN v17 · SEO: cabeza, datos estructurados y archivos para buscadores. Dueño: P3.
 * STUB de P0 (mínimo y válido): P3 lo reemplaza conservando las firmas.
 *
 *   cabeza(ctx)       → { titulo, descripcion, og: { titulo?, descripcion?, imagen, ancho, alto, alt } }
 *                       (textos planos, sin escapar: el layout escapa)
 *   ld(ctx)           → objeto JSON-LD (o arreglo, o null); el layout lo pone en <script type="application/ld+json">
 *   archivos(paginas) → { 'sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt' } (texto); `paginas` es la lista de
 *                       generar(): [{ pagina, idioma, ruta, archivo, html }]
 */
import { SITE_URL, ACTUALIZADO, RUTAS } from '../../content/v17/sitio.mjs'
import textos from '../../content/v17/seo.mjs'

const base = () => (process.env.SITE_URL || SITE_URL).replace(/\/$/, '')

/** ctx.plano devuelve texto escapado; aquí se quiere el texto llano (el layout escapa una vez). */
const llano = (s) =>
  String(s).replace(/&(amp|lt|gt|quot|#39);/g, (_m, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[k])

export function cabeza(ctx) {
  const { pagina } = ctx
  let titulo, descripcion, alt
  if (pagina === 'privacidad') {
    titulo = llano(ctx.plano('privacidad', 'titulo'))
    descripcion = llano(ctx.plano('privacidad', 'descripcion'))
  } else if (pagina === '404') {
    titulo = llano(ctx.plano('comun', 'e404.titulo'))
    descripcion = llano(ctx.plano('comun', 'e404.texto'))
  } else {
    titulo = llano(ctx.plano('seo', `paginas.${pagina}.titulo`))
    descripcion = llano(ctx.plano('seo', `paginas.${pagina}.descripcion`))
    alt = llano(ctx.plano('seo', `paginas.${pagina}.ogAlt`))
  }
  return { titulo, descripcion, og: { imagen: '/og.jpg', ancho: 1200, alto: 630, alt: alt ?? titulo } }
}

export function ld(ctx) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${base()}/#organization`,
    name: 'OCEAN',
    legalName: 'Ocean Industries',
    url: `${base()}/`,
    logo: `${base()}/icon-512.png`,
    inLanguage: ctx.idioma,
  }
}

export function archivos(paginas) {
  const rutas = paginas.filter((p) => p.ruta).map((p) => p.ruta)
  const urls = [...new Set(rutas)]
    .map((r) => `  <url><loc>${base()}${r === '/' ? '/' : r}</loc><lastmod>${ACTUALIZADO}</lastmod></url>`)
    .join('\n')
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  const robots = `User-agent: *\nAllow: /\n\nSitemap: ${base()}/sitemap.xml\n`
  const lista = Object.entries(RUTAS)
    .map(([p, r]) => `- ${p}: ${base()}${r.es === '/' ? '/' : r.es}${r.en !== r.es ? ` · ${base()}${r.en}` : ''}`)
    .join('\n')
  const llms = `# OCEAN\n\n> ${textos.es.organizacion}\n\n${lista}\n`
  return { 'sitemap.xml': sitemap, 'robots.txt': robots, 'llms.txt': llms, 'llms-full.txt': llms }
}
