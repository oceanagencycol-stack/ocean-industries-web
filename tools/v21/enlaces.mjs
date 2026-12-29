/**
 * Los enlaces de las páginas de producto (clínicas, hoteles e inmobiliarias): la demo, «Hablar con OCEAN», la agenda y el correo. Todos
 * dicen de qué sector viene la persona, con la palabra de origen adelante, para que quien conteste no tenga que preguntarlo otra vez.
 */
import { DEMOS, HABLAR, IDENTIDAD, PEDIR, TEXTOS } from '../../content/paginas/demos.mjs'
import { E } from '../v17/entidad.mjs'
import { wa } from '../v18/cascara.mjs'

/**
 * @param {string} market a qué mercado pertenece la página (`market` en content/paginas)
 * @param {'es'|'en'} lang
 * @param {Record<string, string|null>} [demos] las direcciones de las demos; las pruebas mandan las suyas
 * @returns `null` si la página no es de producto
 */
export function enlacesDe(market, lang, demos = DEMOS) {
  const yo = IDENTIDAD[market]
  if (!yo) return null
  const [ver, pedir, hablar, asunto] = TEXTOS[market][lang]
  const mensaje = `${yo.origen}. ${hablar}`
  const reserva = `${E.booking}?${new URLSearchParams({ notes: mensaje })}`
  return {
    ...yo,
    mensaje,
    reserva,
    correo: `mailto:${E.email}?subject=${encodeURIComponent(`${yo.origen}: ${asunto}`)}`,
    // el canal de cada idioma, como en el resto del sitio: WhatsApp en español, la agenda en inglés
    hablar: { texto: HABLAR[lang], href: lang === 'es' ? wa(mensaje) : reserva },
    demo: demos[market] ? { publicada: true, texto: ver, href: conOrigen(demos[market], yo.origen, lang) } : { publicada: false, texto: PEDIR[lang], href: wa(`${yo.origen}. ${pedir}`) },
  }
}

function conOrigen(url, origen, idioma) {
  const u = new URL(url)
  if (u.protocol !== 'https:') throw new Error(`[demos] la demo va por https: ${url}`)
  u.searchParams.set('origen', origen)
  u.searchParams.set('idioma', idioma)
  return u.href
}
