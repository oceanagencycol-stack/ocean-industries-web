/**
 * Los precios como se dicen, que no siempre es como se escriben.
 *
 * En inglés «eighteen fifty» son 18.50, y el micrófono lo escribe «1850» o «18 50». En chino «十八块五» son 18.5.
 */
import { chino, llano, milesJuntos, numeros, type Idioma } from './numeros.ts'

const UNOS = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const DIECES = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const CHICO = UNOS.slice(0, 9).join('|'), DIEZ = DIECES.join('|')
/** de 1 a 99, y los centavos: de 10 a 99, o «oh five» */
const DOLARES = `(?:(?:${DIEZ})(?:[ -](?:${CHICO}))?|${[...UNOS].reverse().join('|')})`
const CENTAVOS = `(?:(?:${DIEZ})(?:[ -](?:${CHICO}))?|${UNOS.slice(9).join('|')}|oh[ -](?:${CHICO}))`
const vale = (s: string) => s.split(/[ -]/).reduce((t, p) => t + (UNOS.indexOf(p) + 1 || (DIECES.indexOf(p) + 2) * 10 * Number(DIECES.includes(p))), 0)
const EN_LETRAS = new RegExp(`(?:\\b(at|for|is|costs?|to|it)|^)(\\s*)(${DOLARES})[ -](${CENTAVOS})(?![ -](?:${CHICO}|hundred|thousand|million|percent))\\b`, 'gi')
const PARTIDO = /(\b(?:at|for|is|costs?|to|it)\s+|^\s*)\$?(\d{1,2}) (\d{2})(?![\d.,:%]*\d|\s*(?:%|percent))/gi

/** «eighteen fifty» y «18 50» → «18.50». Solo para una frase que ya se sabe que habla de precios: «at seven thirty» es una hora */
export const precioIngles = (s: string): string =>
  s
    .replace(EN_LETRAS, (_, antes: string | undefined, aire: string, d: string, c: string) => `${antes ?? ''}${aire}${vale(d.toLowerCase())}.${String(vale(c.toLowerCase().replace(/^oh[ -]/, ''))).padStart(2, '0')}`)
    .replace(PARTIDO, '$1$2.$3')

/** «quote…»: ya dijo que habla de precios */
export const pideCotizar = (s: string): boolean => /^\W*(?:please\s+)?(?:quote|price|estimate)\b/i.test(s)
const DE_CITA = /\b(?:meet(?:ing|ings)?|appointments?|calls?|visits?|lunch|dinner|breakfast|sessions?|interviews?|demos?|remind|reminders?|schedule|book)\b/i
const DE_DIA = /\b(?:today|tomorrow|tonight|morning|afternoon|evening|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/i
/** «five caps at twelve» lo escribe como una hora: «at 12:00». «At 12:50» son 12.50 */
export const horaEsPrecio = (s: string): string =>
  DE_DIA.test(s) || (DE_CITA.test(s) && !pideCotizar(s)) ? s : s.replace(/\b(at|it|is|to|for) (\d{1,2}):(\d{2})(?!\d|\s*(?:[ap]\.?\s?m\b|o.?clock))/gi, (_, antes: string, h: string, m: string) => `${antes} ${h}${m === '00' ? '' : `.${m}`}`)

/** «1850» → «18.50» */
export const conCentavos = (s: string, precio: number): string => s.replace(new RegExp(`(?<![\\d.,])${precio}(?![.,]?\\d)`), (precio / 100).toFixed(2))

const ZH_N = '零〇一二两兩三四五六七八九'
/** «18块5», «十八块五», «三块二毛五» → «18.5元», «3.25元». «每件18块5件» son cinco unidades, no centavos */
export const precioChino = (s: string): string =>
  s.replace(new RegExp(`(\\d+|[${ZH_N}十百]+)[块塊元](\\d|[${ZH_N}])(?:[毛角](\\d|[${ZH_N}])?)?(?![\\d.${ZH_N}十百千万萬个個件把人份张張只条條台杯次年月日天号號点點箱盒双雙套本位瓶])`, 'g'), (_, a: string, b: string, c?: string) => `${chino(a)}.${chino(b)}${c ? chino(c) : ''}元`)

/** el precio de todo junto: «10 sillas por 500 mil en total», «déjalo todo en 450 mil» */
export interface Total {
  v: number
  /** la frase sin esa parte */
  sin: string
  /** se sabe que es dinero: «450 mil», «$ 450.000» */
  dinero: boolean
}
const PLATA = '(?:pesos|cop|dolares|dolar|usd|dollars?|bucks)'
const TOTAL = {
  es: {
    tras: new RegExp(`^\\s*(?:de\\s+)?${PLATA}?\\s*,?\\s*(?:en total|por tod[oa]s?|por el lote|total)\\b`),
    antes: /(?:\b(?:en|por) total|\b(?:por |de )?(?:un |el )?(?:valor |precio )?total|\bpor todo|\btodo (?=en|por))\s*,?\s*(?:(?:debe |tiene que |que )?(?:son|es|seria|serian|sea|ser|quede|queda|quedar)\s+)?(?:de|en|por)?\s*:?\s*\$?\s*$/,
  },
  en: {
    tras: new RegExp(`^\\s*${PLATA}?\\s*,?\\s*(?:in total|total|altogether|all together|for (?:all(?: of (?:them|it))?|everything|both|the (?:lot|set|whole (?:lot|thing|order))))\\b(?! \\w+ (?:at|for) )`),
    antes: /(?:\b(?:in |the |a |for a )*total|\ball ?together)\s*,?\s*(?:(?:should |must |to )?(?:is|be|of|at|to|for)\s+)*:?\s*\$?\s*$/,
  },
}
/** después del número no puede seguir otra cosa: «en total 30 camisetas» y «total 10 %» no son dinero */
const CIERRA = new RegExp(`^\\s*${PLATA}?\\s*(?:$|[.,;]|(?:para|con|mas|y|por favor|for|with|plus|and|please)\\b)`)
const TOTAL_ZH = new RegExp(`[,，]?\\s*(?:一共|总共|总价|合计|总计|全部)(?:是|要|为|改成|改为)?\\s*[:：]?\\s*\\$?\\s*([\\d.,]+|[${ZH_N}十百千万]+)\\s*(美元|美金|比索|元|块|usd|cop)?(?![\\d件个個台份套把张張箱瓶杯双盒位%])`, 'i')

export function dijoTotal(frase: string, lang: Idioma): Total | null {
  if (lang === 'zh') {
    const m = frase.match(TOTAL_ZH)
    return m && chino(m[1]) > 0 ? { v: chino(m[1]), sin: frase.replace(m[0], '，').replace(/^，|，$/g, ''), dinero: Boolean(m[2]) } : null
  }
  // el micrófono escribe «300 000»
  frase = milesJuntos(frase)
  const t = llano(frase), g = TOTAL[lang]
  for (const n of numeros(t, lang)) {
    if (n.art || !(n.v > 0)) continue
    const tras = t.slice(n.j).match(g.tras), antes = CIERRA.test(t.slice(n.j)) ? t.slice(0, n.i).match(g.antes) : null
    if (!tras && !antes) continue
    // también sobra lo que une ese número con el resto: «por 500 mil en total»
    const de = antes ? antes.index! : n.i - (t.slice(0, n.i).match(/(?:\b(?:por|a|en|de|for|at)\s+)?\$?\s*$/)?.[0].length ?? 0)
    const a = n.j + (tras ? tras[0].length : (t.slice(n.j).match(new RegExp(`^\\s*${PLATA}\\b`))?.[0].length ?? 0))
    return { v: n.v, sin: `${frase.slice(0, de)} ${frase.slice(a)}`.replace(/\s+/g, ' ').replace(/ (?=[,.;])/g, '').trim(), dinero: new RegExp(`\\$|\\b(?:mil|millon\\w*|lucas|thousand|grand|${PLATA})\\b`).test(t.slice(de, a)) }
  }
  return null
}
