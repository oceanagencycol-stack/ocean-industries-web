/**
 * Cuándo se publicó y cuándo cambió de verdad cada página: content/paginas/fechas.json.
 *
 * La fecha solo se mueve si cambia el contenido (cada página guarda la huella de su texto), nunca porque se vuelva a armar
 * el sitio: es la que se ve en el pie, la de los datos estructurados y la del mapa del sitio. En el computador el archivo
 * se actualiza solo al correr `npm run paginas`, y se sube con el cambio. En Vercel no se puede escribir en el repo: si
 * alguien cambió un texto sin subir la fecha, la página sale con la del día y queda un aviso en el registro.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ARCHIVO = resolve(dirname(fileURLToPath(import.meta.url)), '../../content/paginas/fechas.json')
export const huella = (x) => createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 12)
const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', dateStyle: 'short' }).format(new Date())

/** @param {Record<string, unknown>} contenidos slug → lo que dice la página */
export function fechas(contenidos) {
  const antes = existsSync(ARCHIVO) ? JSON.parse(readFileSync(ARCHIVO, 'utf8')) : {}
  const nube = Boolean(process.env.VERCEL || process.env.CI)
  const ahora = {}
  const cambios = []
  for (const [slug, x] of Object.entries(contenidos)) {
    const h = huella(x), a = antes[slug]
    if (a?.huella === h) {
      ahora[slug] = a
      continue
    }
    cambios.push(slug)
    ahora[slug] = { publicado: a?.publicado || hoy(), actualizado: hoy(), huella: h }
  }
  const sobran = Object.keys(antes).filter((s) => !(s in contenidos))
  if (cambios.length || sobran.length) {
    if (nube) console.warn(`[fechas] cambió el texto de ${cambios.join(', ') || '—'} y fechas.json no: corre «npm run paginas» y sube el archivo`)
    else {
      writeFileSync(ARCHIVO, JSON.stringify(ahora, null, 1) + '\n')
      console.log(`[fechas] ${cambios.join(', ') || 'sin cambios'}${sobran.length ? ` · se retiró ${sobran.join(', ')}` : ''}`)
    }
  }
  return ahora
}
