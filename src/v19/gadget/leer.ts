/**
 * Cómo se dice en voz alta lo que el gadget escribe. «Son $ 370.000 para Laura» se escribe así y se dice «Son trescientos setenta
 * mil pesos para Laura».
 *
 * En español va todo en palabras: una voz que no sepa de qué país es el texto lee «$ 370.000» como «trescientos setenta dólares»,
 * y «3:00 p. m.» letra por letra. En inglés y en chino las voces leen bien las cifras; solo se aclaran los pesos y los plazos.
 */
import type { Idioma } from './numeros.ts'

const HASTA_30 = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve treinta'.split(' ')
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa']
const CIENTOS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos']

/** `antes`: qué va después del número. 'un' → «un peso», «veintiún mil» · 'una' → «una camiseta», «doscientas sillas» · '' → «uno» */
type Final = '' | 'un' | 'una'
function hastaMil(n: number, f: Final): string {
  if (n === 100) return 'cien'
  const c = Math.floor(n / 100), r = n % 100
  let s = ''
  if (r || !c) {
    if (r <= 30) s = HASTA_30[r]
    else s = DECENAS[Math.floor(r / 10)] + (r % 10 ? ` y ${HASTA_30[r % 10]}` : '')
    if (f === 'un') s = s.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un')
    else if (f === 'una') s = s.replace(/uno$/, 'una')
  }
  const cs = f === 'una' ? CIENTOS[c].replace(/os$/, 'as') : CIENTOS[c]
  return [cs, s].filter(Boolean).join(' ')
}
/** un número entero en palabras: 18500 → «dieciocho mil quinientos» */
export function enPalabras(n: number, f: Final = ''): string {
  if (!Number.isSafeInteger(n) || Math.abs(n) >= 1e15) return String(n)
  if (n < 0) return `menos ${enPalabras(-n, f)}`
  if (n < 1000) return hastaMil(n, f)
  if (n < 1e6) {
    const m = Math.floor(n / 1000), r = n % 1000
    return [m === 1 ? 'mil' : `${hastaMil(m, f === 'una' ? 'una' : 'un')} mil`, r ? hastaMil(r, f) : ''].filter(Boolean).join(' ')
  }
  const [k, uno, varios] = n < 1e12 ? [1e6, 'un millón', 'millones'] : [1e12, 'un billón', 'billones']
  const m = Math.floor(n / k), r = n % k
  return [m === 1 ? uno : `${enPalabras(m, 'un')} ${varios}`, r ? enPalabras(r, f) : ''].filter(Boolean).join(' ')
}
/** «1.250,50» o «0,19», como los escribe el gadget en español */
const valor = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'))
function cifraEs(s: string, f: Final = ''): string {
  const [ent, dec] = s.replace(/\./g, '').split(',')
  if (!dec) return enPalabras(Number(ent), f)
  // «dos coma cinco», «uno coma cero cinco»
  const ceros = dec.match(/^0*/)![0].length
  return `${enPalabras(Number(ent))} coma ${'cero '.repeat(ceros)}${Number(dec) ? enPalabras(Number(dec)) : ''}`.trim()
}
/** «370.000 pesos», «un millón de pesos», «mil doscientos cincuenta dólares con cincuenta» */
function plata(s: string, uno: string, varios: string): string {
  const v = valor(s), ent = Math.floor(v), cts = Math.round((v - ent) * 100)
  const de = ent >= 1e6 && ent % 1e6 === 0 ? 'de ' : ''
  return `${enPalabras(ent, 'un')} ${de}${ent === 1 ? uno : varios}${cts ? ` con ${enPalabras(cts, 'un')} ${cts === 1 ? 'centavo' : 'centavos'}` : ''}`
}
function hora(h: number, m: number, tarde: boolean): string {
  const min = m === 0 ? '' : m === 15 ? ' y cuarto' : m === 30 ? ' y media' : ` y ${enPalabras(m)}`
  const parte = tarde ? (h === 12 ? (m ? 'de la tarde' : 'del mediodía') : h > 6 ? 'de la noche' : 'de la tarde') : h === 12 ? 'de la noche' : h < 5 ? 'de la madrugada' : 'de la mañana'
  return `${h === 1 ? 'una' : enPalabras(h)}${min} ${parte}`
}
const MESES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre'
const DIAS = 'lunes|martes|miércoles|jueves|viernes|sábado|domingo'
/** palabras en «a» que no son femeninas, y las que sí lo son sin terminar en «a» */
const EL = /^(?:d[ií]as?|(?:proble|progra|siste|te|idio|cli|diplo)mas?|mapas?|sof[aá]s?|sof[aá]es)$/i
const LA = /^(?:horas?|veces|unidad(?:es)?|flor(?:es)?|llaves?|noches?|tardes?|sesi[oó]n(?:es)?|reuni[oó]n(?:es)?|cotizaci[oó]n(?:es)?|imagen(?:es)?|clases?|mujer(?:es)?|torres?|carnes?)$/i
/** palabritas que siguen a un número sin ser lo que se cuenta: «a las 8 para salir» */
const SUELTA = /^(?:a|para|hasta|cada|la|las|ya|era|sea|va|esta|contra|desde|y|o|de|del|en|con|por|que|si|al|e|u|pero|entre|sin)$/i
const genero = (que: string | undefined): Final => (!que || SUELTA.test(que) ? '' : LA.test(que) || (/as?$/i.test(que) && !EL.test(que)) ? 'una' : 'un')

/** «+57 312 276 6853», «3001234567» */
function telefono(t: string): string {
  const m = t.match(/^\+(?:(\d{1,3}) |(1|5[1-8]|34|50[1-9]|59\d))/)
  const pais = m?.[1] ?? m?.[2]
  const n = t.slice(m?.[0].length ?? 0).replace(/\D/g, '')
  // de a tres, y lo último de a dos: así se dictan los números por aquí
  const grupos = n.length === 10 ? [n.slice(0, 3), n.slice(3, 6), n.slice(6, 8), n.slice(8)] : n.length === 7 ? [n.slice(0, 3), n.slice(3, 5), n.slice(5)] : n.match(/.{1,3}/g)!
  return (pais ? `más ${enPalabras(Number(pais))}, ` : '') + grupos.map((g) => [...g].map((d) => HASTA_30[+d]).join(' ')).join(', ')
}

function espanol(s: string): string {
  return (
    s
      .replace(/[«»“”"*_]/g, '')
      .replace(/\u00a0|\u202f/g, ' ')
      // un teléfono se dice de a poquitos: «tres cero cero, cinco cinco cinco, cero uno, nueve nueve»
      .replace(/(?<![\p{L}\d.,$/-])(?:\+\d{1,3} ?)?(?:\d{3} \d{3} \d{2} ?\d{2}|\d{3} \d{4}|\d{7,12})(?![\d/%]|[.,]\d)/gu, telefono)
      .replace(/US\$\s?([\d.]*\d(?:,\d+)?)/g, (_, n) => plata(n, 'dólar', 'dólares'))
      .replace(/\$\s?([\d.]*\d(?:,\d+)?)/g, (_, n) => plata(n, 'peso', 'pesos'))
      .replace(/([\d.]*\d(?:,\d+)?)\s?%/g, (_, n) => `${cifraEs(n)} por ciento`)
      // «jueves, 7 de enero, 10:00 a. m.» → «jueves siete de enero, a las diez de la mañana»
      .replace(new RegExp(`\\b(${DIAS}), (?=\\d{1,2} de (?:${MESES})\\b)`, 'gi'), '$1 ')
      .replace(new RegExp(`\\b(\\d{1,2}) de (?=(?:${MESES})\\b)`, 'gi'), (_, d) => `${Number(d) === 1 ? 'primero' : enPalabras(Number(d))} de `)
      // «3:00 p. m.» también puede cerrar la frase: ese punto se conserva
      .replace(/([ap]\. m\.)(?=\s+[¿¡\p{Lu}]|$)/gu, '$1.')
      .replace(/([,:]\s*)?\b(\d{1,2}):(\d{2}) ([ap])\. m\./g, (_, pre: string | undefined, h: string, m: string, x: string) => `${pre ?? ''}${pre ? (h === '1' ? 'a la ' : 'a las ') : ''}${hora(Number(h), Number(m), x === 'p')}`)
      .replace(/\b(\d+) h\b(?: (\d+) min\b)?/g, (_, h, m) => `${enPalabras(Number(h), 'una')} ${h === '1' ? 'hora' : 'horas'}${m ? ` y ${enPalabras(Number(m), 'un')} ${m === '1' ? 'minuto' : 'minutos'}` : ''}`)
      .replace(/\b(\d+) min\b(?: (\d+) s\b)?/g, (_, m, x) => `${enPalabras(Number(m), 'un')} ${m === '1' ? 'minuto' : 'minutos'}${x ? ` y ${enPalabras(Number(x), 'un')} ${x === '1' ? 'segundo' : 'segundos'}` : ''}`)
      .replace(/\b(\d+) s\b/g, (_, x) => `${enPalabras(Number(x), 'un')} ${x === '1' ? 'segundo' : 'segundos'}`)
      .replace(/\bc\/u\b/g, 'cada una')
      .replace(/(\d)\s?×\s?/g, '$1 ')
      .replace(/(\d) ?m(?:2|²)(?![\p{L}\d])/gu, '$1 metros cuadrados')
      .replace(/(^|[\s(])[-−](?=\d)/g, '$1menos ')
      .replace(/#\s?(\d{1,3})-(\d{1,3})\b/g, (_, a, b) => `número ${enPalabras(Number(a))}, ${enPalabras(Number(b))}`)
      .replace(/#\s?(?=\d)/g, 'número ')
      .replace(/(?<![\p{L}\d.,/:-])(\d{1,3}(?:\.\d{3})+|\d{1,6})(,\d{1,4})?(?![\d/]|[.,:]\d|-\d|\p{L})(?=( +\p{L}+)?)/gu, (_, e: string, d: string | undefined, sigue: string | undefined) => cifraEs(e + (d ?? ''), d ? '' : genero(sigue?.trim())))
      // las siglas que se dicen como palabra, y las que se dicen completas
      .replace(/\bIVA\b/g, 'iva')
      .replace(/\bIA\b/g, 'inteligencia artificial')
      .replace(/\bOCEAN\b/g, 'Ocean')
      .replace(/\s?·\s?/g, ', ')
      .replace(/ &+ /g, ' y ')
      .replace(/([.?!])\1+/g, '$1')
      .replace(/ {2,}/g, ' ')
      .trim()
  )
}
const ingles = (s: string) =>
  s
    .replace(/[“”"*_]/g, '')
    .replace(/COP\s?([\d.,]*\d)/g, '$1 pesos')
    .replace(/\b1 min\b/g, '1 minute')
    .replace(/(\d) min\b/g, '$1 minutes')
    .replace(/\b1 h\b/g, '1 hour')
    .replace(/(\d) h\b/g, '$1 hours')
    .replace(/(\d) s\b/g, '$1 seconds')
    .replace(/(\d)\s?×\s?/g, '$1 ')
    .replace(/\bOCEAN\b/g, 'Ocean')
    .replace(/\s?·\s?/g, ', ')
    .trim()
const mandarin = (s: string) => s.replace(/[“”"*_]/g, '').replace(/US\$\s?([\d.,]*\d)/g, '$1美元').replace(/COP\s?([\d.,]*\d)/g, '$1比索').replace(/\s?·\s?/g, '，').trim()

export const paraLeer = (s: string, lang: Idioma): string => (lang === 'es' ? espanol(s) : lang === 'en' ? ingles(s) : mandarin(s))

/** lo que cabe decir de una vez: una nota larga se empieza a leer y el resto se deja en la pantalla */
export function recorta(s: string, tope: number): string {
  if (s.length <= tope) return s
  const t = s.slice(0, tope - 1)
  const fin = Math.max(...['. ', '? ', '! ', '; ', '。', '？', '！'].map((x) => t.lastIndexOf(x)))
  if (fin > tope * 0.5) return t.slice(0, fin + 1)
  const coma = Math.max(t.lastIndexOf(', '), t.lastIndexOf('，'), t.lastIndexOf(' '))
  return `${t.slice(0, coma > tope * 0.5 ? coma : tope - 1).replace(/[,\s]+$/, '')}.`
}

/** el nombre de la grabación de una frase, sacado de la frase misma: si la frase cambia, su grabación vieja deja de servir */
export function huella(dicho: string): string {
  let h = 0x811c9dc5
  for (const c of new TextEncoder().encode(dicho)) h = Math.imul(h ^ c, 0x01000193) >>> 0
  return h.toString(36).padStart(7, '0')
}
