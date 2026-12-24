#!/usr/bin/env node
/**
 * Avisa a los buscadores que usan IndexNow (Bing, que también alimenta a Copilot, y otros) qué páginas son nuevas, cambiaron
 * o salieron. En producción corre solo al final de cada build (package.json → postbuild) y nunca lo detiene: si el aviso
 * falla, queda en el registro y la web se publica igual. A mano:
 *
 *   node tools/indexnow.mjs            # lo que cambió frente a lo publicado
 *   node tools/indexnow.mjs --todas    # todas las direcciones del mapa del sitio
 *   node tools/indexnow.mjs --moved    # además, las viejas que ahora redirigen (vercel.json), para que se recorran
 *   node tools/indexnow.mjs --dry      # solo muestra qué mandaría
 *
 * La llave es pública por diseño: vive en public/<llave>.txt y el buscador la lee para comprobar que el aviso viene del
 * dueño del dominio. No es un secreto.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const HOST = 'www.oceanindustries.com.co'
const DIA = 864e5

/** del mapa del sitio: dirección → fecha */
export const leerMapa = (xml) => new Map([...xml.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]))

/**
 * Lo que hay que avisar: lo nuevo, lo que cambió de fecha, lo que salió del mapa y lo que se tocó en el último día (dos
 * cambios el mismo día llevan la misma fecha).
 */
export function cambios(nuevo, publicado, ahora = Date.now()) {
  const reciente = (f) => ahora - Date.parse(f) < 2 * DIA
  const van = [...nuevo].filter(([u, f]) => publicado.get(u) !== f || reciente(f)).map(([u]) => u)
  return [...van, ...[...publicado.keys()].filter((u) => !nuevo.has(u))]
}

async function principal(args) {
  const build = args.includes('--build')
  if (build && process.env.VERCEL_ENV !== 'production') return
  const espera = () => ({ signal: AbortSignal.timeout(8000) })
  const llaveArchivo = readdirSync(resolve(ROOT, 'public')).find((f) => /^[0-9a-f]{32}\.txt$/.test(f))
  if (!llaveArchivo) throw new Error('no hay llave en public/ (<32 hex>.txt)')
  const key = readFileSync(resolve(ROOT, 'public', llaveArchivo), 'utf8').trim()
  if (key !== llaveArchivo.slice(0, -4)) throw new Error('el contenido de la llave no coincide con el nombre del archivo')

  const local = ['dist/sitemap.xml', 'public/sitemap.xml'].map((f) => resolve(ROOT, f)).find(existsSync)
  const nuevo = leerMapa(readFileSync(local, 'utf8'))
  let urlList = [...nuevo.keys()]
  if (!args.includes('--todas')) {
    const r = await fetch(`https://${HOST}/sitemap.xml`, espera()).catch(() => null)
    urlList = cambios(nuevo, r?.ok ? leerMapa(await r.text()) : new Map(nuevo))
  }
  if (args.includes('--moved'))
    urlList.push(
      ...JSON.parse(readFileSync(resolve(ROOT, 'vercel.json'), 'utf8'))
        .redirects.filter((r) => !r.has && !r.source.includes(':') && !/piloto|index\.html/.test(r.source))
        .map((r) => `https://${HOST}${r.source}`),
    )
  urlList = [...new Set(urlList)]
  if (!urlList.length) return console.log('[indexnow] nada cambió')
  console.log(`[indexnow] ${urlList.length} direcciones:\n  ${urlList.join('\n  ')}`)
  if (args.includes('--dry')) return

  const keyLocation = `https://${HOST}/${llaveArchivo}`
  const res = await fetch('https://api.indexnow.org/indexnow', {
    ...espera(),
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key, keyLocation, urlList }),
  })
  // 200 = recibido; 202 = recibido, la llave se valida después; 403 llave inválida; 422 dirección ajena; 429 demasiados
  console.log(`[indexnow] respondió ${res.status} ${res.statusText}`)
  if (res.status >= 300) throw new Error(`IndexNow respondió ${res.status}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  await principal(args).catch((e) => {
    console.warn(`[indexnow] no se pudo avisar: ${e.message}`)
    if (!args.includes('--build')) process.exitCode = 1
  })
}
