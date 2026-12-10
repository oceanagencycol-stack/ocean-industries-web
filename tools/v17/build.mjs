/**
 * OCEAN v17 · el generador de páginas. Dueño: P0. Corre dentro de Vite (plugin v17Paginas de vite.config.ts) y también
 * solo: `node tools/v17/build.mjs` escribe las páginas en la raíz del repo.
 *
 *   await generar({ vivo, escribir = true }) → { paginas: [{ ruta, archivo, html, pagina, idioma }], archivos: { [nombre]: texto } }
 *
 * - Las páginas (index.html, en.html, recepcionista-ia.html, en/ai-receptionist.html, …, privacidad.html, 404.html)
 *   se escriben en la raíz del repo y están en .gitignore: nunca se commitean.
 * - `vivo` = process.env.OCEAN_DEMO_VIVO === '1' (por defecto). Pasa al contexto (ctx.vivo).
 * - `archivos` (sitemap.xml, robots.txt, llms.txt, llms-full.txt) los arma tools/v17/seo.mjs (P3); el plugin los emite
 *   en el bundle.
 * - Rutas: RUTAS de content/v17/sitio.mjs.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { RUTAS } from '../../content/v17/sitio.mjs'
import { cargarContenido, crearCtx } from './html.mjs'
import { layout } from './layout.mjs'
import * as seo from './seo.mjs'
import * as home from './paginas/home.mjs'
import * as lab from './paginas/lab.mjs'
import * as producto from './paginas/producto.mjs'
import * as pagos from './paginas/pagos.mjs'
import * as legales from './paginas/legales.mjs'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

/** Quién arma el cuerpo de cada página. */
const CUERPOS = {
  home: (ctx) => home.pagina(ctx),
  frontdesk: (ctx) => producto.frontdesk(ctx),
  businessos: (ctx) => producto.businessos(ctx),
  lab: (ctx) => lab.pagina(ctx),
  pagos: (ctx) => pagos.pagos(ctx),
  privacidad: (ctx) => legales.privacidad(ctx),
  404: (ctx) => legales.e404(ctx),
}

/** Ruta → archivo en la raíz del repo ('/' → index.html, '/en/lab' → en/lab.html). */
export function archivoDe(ruta) {
  if (ruta === '/') return 'index.html'
  return ruta.replace(/^\//, '') + '.html'
}

/** Las 12 páginas: cada ruta de RUTAS en cada idioma (privacidad es una sola) y la 404. */
export function listaPaginas() {
  const lista = []
  for (const [pagina, r] of Object.entries(RUTAS)) {
    if (r.es === r.en) lista.push({ pagina, idioma: 'es', ruta: r.es })
    else for (const idioma of ['es', 'en']) lista.push({ pagina, idioma, ruta: r[idioma] })
  }
  lista.push({ pagina: '404', idioma: 'es', ruta: null })
  return lista.map((p) => ({ ...p, archivo: p.ruta ? archivoDe(p.ruta) : '404.html' }))
}

export async function generar({ vivo = process.env.OCEAN_DEMO_VIVO === '1', escribir = true, fresco = false } = {}) {
  const contenido = await cargarContenido({ fresco })
  const paginas = []
  for (const p of listaPaginas()) {
    const ctx = crearCtx({ idioma: p.idioma, pagina: p.pagina, vivo, contenido })
    const cuerpo = CUERPOS[p.pagina](ctx)
    const html = layout(ctx, { cuerpo })
    if (escribir) {
      const destino = join(ROOT, p.archivo)
      mkdirSync(dirname(destino), { recursive: true })
      writeFileSync(destino, html)
    }
    paginas.push({ ...p, html })
  }
  const archivos = seo.archivos(paginas)
  return { paginas, archivos }
}

// `node tools/v17/build.mjs`: escribe las páginas (lo usa el servidor de desarrollo para regenerar sin caché de módulos)
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { paginas } = await generar()
  console.log(`[v17] ${paginas.length} páginas: ${paginas.map((p) => p.archivo).join(', ')}`)
}
