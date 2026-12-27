/**
 * Números dichos o escritos, en español, inglés y chino: «18.500», «45 mil», «dos millones y medio», «twenty five», «一万八».
 * Todo trabaja sobre el texto «llano» (minúsculas y sin tildes), que conserva el largo letra por letra: así una posición
 * encontrada aquí sirve para recortar el texto original, con sus tildes y mayúsculas.
 */
export type Idioma = 'es' | 'en' | 'zh'
export interface Num {
  v: number
  /** dónde empieza y dónde termina */
  i: number
  j: number
  /** es solo un artículo: «una cita», «a quote» */
  art?: boolean
}

export function llano(s: string): string {
  let o = ''
  for (const c of s) {
    const b = c.normalize('NFKC').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    o += b.length === c.length ? b : c.length === 1 && b ? b[0] : c
  }
  return o
}

const tabla = (s: string): Record<string, number> =>
  Object.fromEntries(s.split(' ').flatMap((p) => {
    const [ks, v] = p.split(':')
    return ks.split('|').map((k) => [k, Number(v)])
  }))
const CHICOS: Record<'es' | 'en', Record<string, number>> = {
  es: tabla(
    'cero:0 un|uno|una:1 dos:2 tres:3 cuatro:4 cinco:5 seis:6 siete:7 ocho:8 nueve:9 diez:10 once:11 doce:12 trece:13 catorce:14 quince:15 dieciseis:16 diecisiete:17 dieciocho:18 diecinueve:19 veinte:20 veintiun|veintiuno|veintiuna:21 veintidos:22 veintitres:23 veinticuatro:24 veinticinco:25 veintiseis:26 veintisiete:27 veintiocho:28 veintinueve:29 treinta:30 cuarenta:40 cincuenta:50 sesenta:60 setenta:70 ochenta:80 noventa:90 cien|ciento:100 doscientos|doscientas:200 trescientos|trescientas:300 cuatrocientos|cuatrocientas:400 quinientos|quinientas:500 seiscientos|seiscientas:600 setecientos|setecientas:700 ochocientos|ochocientas:800 novecientos|novecientas:900',
  ),
  en: tabla(
    'zero:0 a|an|one:1 two:2 three:3 four:4 five:5 six:6 seven:7 eight:8 nine:9 ten:10 eleven:11 twelve:12 thirteen:13 fourteen:14 fifteen:15 sixteen:16 seventeen:17 eighteen:18 nineteen:19 twenty:20 thirty:30 forty:40 fifty:50 sixty:60 seventy:70 eighty:80 ninety:90',
  ),
}
/** lo que multiplica: en Colombia «lucas» son miles de pesos */
const GRANDES: Record<'es' | 'en', Record<string, number>> = {
  es: { mil: 1e3, k: 1e3, lucas: 1e3, barras: 1e3, millon: 1e6, millones: 1e6, palos: 1e6, docena: 12, docenas: 12 },
  en: { hundred: 100, thousand: 1e3, k: 1e3, grand: 1e3, million: 1e6, dozen: 12, dozens: 12 },
}
const ARTICULO = /^(?:un|una|a|an)$/

/** «18.500», «1,250.50», «2,5»: el punto o la coma con tres cifras detrás separa miles; con una o dos, decimales */
export function cifra(s: string): number {
  const limpio = s.replace(/['’\s]/g, '')
  if (/^[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})*$/.test(limpio)) return Number(limpio.replace(/[.,]/g, ''))
  const m = limpio.match(/^([\d.,]*\d)[.,](\d{1,2})$/)
  if (m) return Number(m[1].replace(/[.,]/g, '') + '.' + m[2])
  return Number(limpio.replace(/,/g, '.').replace(/\.(?=.*\.)/g, ''))
}

const ZH = '零〇一二两兩三四五六七八九十百千万萬亿億半'
const ZH_CIFRA: Record<string, number> = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
const ZH_ESCALA: Record<string, number> = { 十: 10, 百: 100, 千: 1e3, 万: 1e4, 萬: 1e4, 亿: 1e8, 億: 1e8 }
export function chino(s: string): number {
  let total = 0, seccion = 0, cifraN = NaN, ultima = 1
  for (const p of s.match(/\d+(?:[.,]\d+)*|./g) ?? []) {
    if (/^\d/.test(p)) cifraN = cifra(p)
    else if (p in ZH_CIFRA) cifraN = ZH_CIFRA[p]
    else if (p === '半') seccion += 0.5
    else {
      const k = ZH_ESCALA[p]
      if (k >= 1e4) {
        total += (seccion + (Number.isNaN(cifraN) ? (seccion ? 0 : 1) : cifraN)) * k
        seccion = 0
      } else seccion += (Number.isNaN(cifraN) ? 1 : cifraN) * k
      cifraN = NaN
      ultima = k
    }
  }
  // «一万八» son 18.000: la cifra suelta vale una décima de la última escala
  if (!Number.isNaN(cifraN)) seccion += ultima >= 100 && cifraN < 10 && !/[零〇]/.test(s) ? (cifraN * ultima) / 10 : cifraN
  return total + seccion
}

const FICHA = /\d+(?:[.,'’]\d+)*|[a-zñ]+/g

/**
 * El micrófono de algunos equipos escribe los miles con un espacio («18 500»). Se unen con un punto, que ocupa lo mismo: así las
 * posiciones siguen sirviendo. Un teléfono («300 555 0199») no es una cantidad y se deja como está.
 */
export const milesJuntos = (s: string): string => s.replace(/(?<![\d.,:]|\d )(\d{1,3})((?: \d{3})+)(?![\d.,:%]*\d| \d)/g, (_, a, b: string) => a + b.replace(/ /g, '.'))

export function numeros(t: string, lang: Idioma): Num[] {
  if (lang === 'zh')
    return [...t.matchAll(new RegExp(`(?:\\d+(?:[.,]\\d+)*|[${ZH}])+`, 'g'))].map((m) => ({ v: chino(m[0]), i: m.index, j: m.index + m[0].length })).filter((n) => Number.isFinite(n.v))
  const chicos = CHICOS[lang], grandes = GRANDES[lang]
  const f = [...t.matchAll(FICHA)].map((m) => ({ s: m[0], i: m.index, j: m.index + m[0].length }))
  const valor = (s: string): number | undefined => (Object.hasOwn(chicos, s) ? chicos[s] : undefined)
  const escala = (s: string): number | undefined => (Object.hasOwn(grandes, s) ? grandes[s] : undefined)
  const medio = (s?: string) => s !== undefined && (lang === 'es' ? /^medi[oa]$/ : /^half$/).test(s)
  const y = lang === 'es' ? 'y' : 'and'
  const out: Num[] = []
  for (let n = 0; n < f.length; ) {
    let total = 0, cur = 0, ultima = 1, antes = '', k = n
    for (; k < f.length; k++) {
      const { s, i } = f[k]
      if (k > n && /[^\s-]/.test(t.slice(f[k - 1].j, i))) break
      const sig = f[k + 1]?.s
      if (/^\d/.test(s)) {
        if (antes && antes !== 'escala') break
        const v = cifra(s)
        // «a 90 mil 4 veces al mes»: ese 4 no es parte del precio
        if (antes === 'escala' && (v >= ultima || (ultima === 1e3 && v < 100 && sig !== undefined))) break
        cur += v
        antes = 'cifra'
      } else if (lang === 'es' && !total && cur > 0 && cur < 1000 && Number.isInteger(cur) && (antes === 'cifra' || antes === 'uno' || antes === 'diez') && (valor(s) ?? 0) >= 200 && !(antes === 'cifra' && cur >= 100)) {
        // «a dieciocho quinientos», «a 18 quinientos»: así se dice 18.500 en la calle
        cur = cur * 1000 + valor(s)!
        antes = 'cien'
      } else if (medio(s) && (antes === 'y' || escala(sig ?? '') !== undefined || (lang === 'en' && /^an?$/.test(sig ?? '') && escala(f[k + 2]?.s ?? '') !== undefined))) {
        // «medio millón», «dos millones y medio», «half a dozen», «two and a half million»
        if (antes === 'y' && !cur && total) total += ultima / 2
        else cur += 0.5
        antes = 'medio'
        if (lang === 'en' && /^an?$/.test(sig ?? '')) k++
      } else if (valor(s) !== undefined) {
        const v = valor(s)!
        // «por ciento» no es el número cien; «noventa mil cuatro veces», tampoco 90.004
        if ((s === 'ciento' && f[k - 1]?.s === 'por') || (antes === 'escala' && /^(?:veces|times)$/.test(sig ?? ''))) break
        const cabe = !antes || antes === 'escala' || (antes === 'cien' && v < 100) || (antes === 'diez' && v > 0 && v < 10) || (antes === 'y' && v < 100)
        if (!cabe) break
        cur += v
        antes = v >= 100 ? 'cien' : v >= 20 && v % 10 === 0 ? 'diez' : 'uno'
      } else if (s === y && antes && sig !== undefined) {
        const v = valor(sig)
        const une = lang === 'es' ? antes === 'diez' && v !== undefined && v > 0 && v < 10 : (antes === 'escala' || antes === 'cien') && v !== undefined && !ARTICULO.test(sig)
        const mitad = medio(sig) || (lang === 'en' && /^an?$/.test(sig) && medio(f[k + 2]?.s))
        // «a las tres y media» es una hora, no 3,5: la mitad solo cuenta si hay algo que multiplicar
        const aplica = mitad && (antes === 'escala' ? ultima >= 1e3 : escala(f[k + (lang === 'en' && /^an?$/.test(sig) ? 3 : 2)]?.s ?? '') !== undefined)
        if (!une && !aplica) break
        antes = 'y'
        if (aplica && lang === 'en' && /^an?$/.test(sig)) k++
      } else if (escala(s) !== undefined) {
        const e = escala(s)!
        // «lucas», «k» y las docenas necesitan un número delante («cita con Lucas» no es dinero)
        if (!antes && /^(?:lucas|barras|palos|k|docenas|dozens)$/.test(s)) break
        // «5 barras de chocolate» son barras, no miles
        if (/^(?:barras|palos)$/.test(s) && (sig === 'de' || total)) break
        if (e === 100) cur = (cur || 1) * 100
        else if (e >= 1e6 && total && !cur) total *= e
        else {
          total += (cur || 1) * e
          cur = 0
        }
        ultima = e
        antes = e === 100 ? 'cien' : 'escala'
      } else break
    }
    // un «y» al final no es parte del número
    while (k > n && f[k - 1].s === y) k--
    if (k > n && antes) {
      // «dos millones trescientos» son 2.300.000: lo que sigue al millón va en miles
      if (lang === 'es' && ultima === 1e6 && cur >= 10 && cur < 1000 && total % 1e6 === 0) cur *= 1000
      const art = k === n + 1 && ARTICULO.test(f[n].s)
      out.push({ v: total + cur, i: f[n].i, j: f[k - 1].j, ...(art ? { art } : {}) })
      n = k
    } else n++
  }
  return out
}
