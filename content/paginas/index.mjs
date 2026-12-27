/**
 * Las páginas internas, en orden de aparición en el mapa del sitio. Cada archivo de esta carpeta tiene el contenido de un
 * tema en español e inglés; la plantilla vive en tools/v18/ y el generador en tools/v17/seo.mjs (`npm run paginas`).
 *
 * Reglas del contenido (las revisa `validar`, que corre en cada build):
 *  - Cada página responde de entrada: la primera frase de `lede` dice qué hace OCEAN en ese tema.
 *  - Sin precios, plazos ni resultados prometidos. Los ejemplos por sector son usos, no clientes.
 *  - Una cifra o una norma de afuera lleva su fuente ([nombre, enlace]) y fecha de revisión (comun.mjs).
 *  - Solo trabajos aprobados en content/v17/obras.json. Sin oficinas que no existen: la base es Cali.
 *  - Los títulos caben en 60 caracteres y las descripciones en 165.
 */
import { AGENTES } from './agentes.mjs'
import { SOFTWARE } from './software.mjs'
import { WEB } from './web.mjs'
import { MARKETING } from './marketing.mjs'
import { CIUDADES } from './ciudades.mjs'
import { EMPRESA } from './empresa.mjs'
import { SOLUCIONES } from './soluciones.mjs'
import { PROYECTOS } from './proyectos.mjs'
import { GUIA } from './guia.mjs'
import { SECTORES as POR_NEGOCIO } from './sectores.mjs'
import { COMO, GRANDES } from './empresas.mjs'

const SECTORES = [...POR_NEGOCIO, ...GRANDES]

export const PAGINAS = [...SOLUCIONES, ...AGENTES, ...SOFTWARE, ...WEB, ...MARKETING, ...SECTORES, ...CIUDADES, ...PROYECTOS, ...GUIA, ...EMPRESA, ...COMO]
export { AGENTES, SOFTWARE, WEB, MARKETING, CIUDADES, EMPRESA, SOLUCIONES, PROYECTOS, GUIA, SECTORES, COMO }

export const porSlug = (slug) => {
  const p = PAGINAS.find((x) => x.slug === slug)
  if (!p) throw new Error(`[paginas] no existe ${slug}`)
  return p
}
/** la misma página en los otros idiomas (incluye la propia) */
export const variantes = (p) => PAGINAS.filter((x) => x.market === p.market)

/** todo el texto de una página, para revisarlo y para los archivos de texto */
export const textoDe = (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(textoDe) : v && typeof v === 'object' ? Object.values(v).flatMap(textoDe) : [])

export function validar(anclasPortada) {
  const mal = []
  const slugs = new Set(PAGINAS.map((p) => p.slug))
  if (slugs.size !== PAGINAS.length) mal.push('hay direcciones repetidas')
  for (const p of PAGINAS) {
    const di = (m) => mal.push(`${p.slug}: ${m}`)
    if (p.title.length > 60) di(`título de ${p.title.length}`)
    if (p.description.length > 165 || p.description.length < 110) di(`descripción de ${p.description.length}`)
    if (!/<em>.+<\/em>/.test(p.h1)) di('el h1 no tiene la segunda voz')
    if (p.lede.length < 140 || p.lede.length > 430) di(`entrada de ${p.lede.length}`)
    const preguntas = p.faq.map(([q]) => q)
    if (new Set(preguntas).size !== preguntas.length) di('preguntas repetidas')
    const frases = textoDe(p).filter(Boolean)
    const todo = frases.join(' ')
    if (/\b48 (horas|hours)\b|USD|COP\b|\$\s?\d|US\$/.test(todo)) di('un precio o un plazo prometido')
    for (const f of frases) if (/undefined|\s{2,}|\s[,.;]|^\s|\s$/.test(f)) di(`espacios o puntuación en «${f.slice(0, 60)}»`)
    for (const s of p.saber || []) if (!/^https:\/\//.test(s[2]?.[1] || '')) di(`«${s[0]}» sin fuente`)
    if (p.saber && !p.nota) di('las fuentes no dicen cuándo se revisaron')
    for (const h of textoDe(p).filter((x) => /^\/[a-z?#]/.test(x) && !/\s/.test(x))) {
      const [ruta, ancla] = h.replace('?lang=es', '').split('#')
      if (ruta !== '/' && !slugs.has(ruta.slice(1)) && !['/en', '/zh'].includes(ruta)) di(`enlace a ${h}, que no existe`)
      if (ancla && anclasPortada && !anclasPortada.has(ancla)) di(`enlace a ${h}: no hay ese ancla`)
    }
  }
  if (mal.length) throw new Error('[paginas] ' + mal.join('\n[paginas] '))
}
