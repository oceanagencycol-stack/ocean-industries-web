/**
 * Fechas, horas y duraciones dichas como habla la gente: «el martes a las 3», «mañana por la tarde», «en media hora»,
 * «January 5th at noon», «明天下午三点». Devuelve también qué parte del texto usó, para que lo demás quede como asunto.
 */
import { chino, numeros, type Idioma } from './numeros.ts'

export interface Cuando {
  fecha: Date
  /** la persona dijo la hora, y no solo el día */
  hora: boolean
  /** la persona dijo el día, y no solo la hora */
  dia: boolean
  /** dijo si es de la mañana o de la noche */
  fija?: boolean
  /** lo dijo por su nombre («el miércoles»), sin decir de qué semana: 0 es domingo */
  semana?: number
  /** pedazos del texto que hablan de la fecha */
  usa: [number, number][]
}

const MIN = 60_000
const DIAS: Record<Idioma, string[]> = {
  es: ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'],
  en: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
  zh: ['日天', '一', '二', '三', '四', '五', '六'],
}
const MESES: Record<'es' | 'en', string[]> = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre|setiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['january|jan', 'february|feb', 'march|mar', 'april|apr', 'may', 'june|jun', 'july|jul', 'august|aug', 'september|sept|sep', 'october|oct', 'november|nov', 'december|dec'],
}
const mes = (s: string, l: 'es' | 'en') => MESES[l].findIndex((m) => m.split('|').includes(s))
const H_ES = 'una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce'
const H_EN = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve'
const MIN_ES = 'cinco|diez|quince|veinte|veinticinco|treinta|cuarenta|cuarenta y cinco|cincuenta'

/** el número que hay en un pedazo corto («tres», «15», «cuarenta y cinco») */
const n1 = (s: string, l: Idioma) => (l === 'zh' ? chino(s) : (numeros(s, l)[0]?.v ?? NaN))

type Franja = 'am' | 'pm' | 'noche' | ''
/** 1 a 6 sin más señas es de la tarde; 7 a 11, de la mañana */
function reloj(h: number, franja: Franja): number {
  if (h > 12) return h
  if (franja === 'am') return h === 12 ? 0 : h
  if (franja === 'pm') return h === 12 ? 12 : h + 12
  if (franja === 'noche') return h === 12 ? 24 : h < 6 ? h : h + 12
  return h === 12 ? 12 : h < 7 ? h + 12 : h
}

interface Hallado {
  hora?: [number, number]
  /** la hora sale de una franja («por la tarde»), no de un reloj */
  suave?: boolean
  /** dijo si es de la mañana o de la tarde */
  fija?: boolean
  dia?: Date
  semana?: number
  exacta?: Date
  usa: [number, number][]
}

export function cuando(t: string, lang: Idioma, ahora: Date): Cuando | null {
  const h: Hallado = { usa: [] }
  let r = t
  /** busca, apunta el pedazo y lo borra para que nadie más lo lea */
  const toma = (rx: RegExp): RegExpMatchArray | null => {
    const m = r.match(rx)
    if (!m || m.index === undefined) return null
    h.usa.push([m.index, m.index + m[0].length])
    r = r.slice(0, m.index) + ' '.repeat(m[0].length) + r.slice(m.index + m[0].length)
    return m
  }
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
  const mas = (d: number) => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + d)
  const semana = (i: number, otra = false) => mas(((i - hoy.getDay() + 7) % 7 || 7) + (otra && (i - hoy.getDay() + 7) % 7 && i > hoy.getDay() ? 7 : 0))
  const delMes = (d: number, m = -1, a = 0): Date | undefined => {
    if (!(d >= 1 && d <= 31)) return
    let f = new Date(a || hoy.getFullYear(), m < 0 ? hoy.getMonth() : m, d)
    if (!a && f < hoy) f = m < 0 ? new Date(hoy.getFullYear(), hoy.getMonth() + 1, d) : new Date(hoy.getFullYear() + 1, m, d)
    return f.getDate() === d ? f : undefined
  }
  let m: RegExpMatchArray | null
  let x: Date | undefined
  /** un día de la semana con su número, si de verdad coinciden en este mes o en el que viene */
  const cae = (rx: RegExp): Date | undefined => {
    const p = r.match(rx)
    const f = p ? delMes(Number(p[2])) : undefined
    if (!p || !f || f.getDay() !== DIAS[lang].indexOf(p[1])) return
    toma(rx)
    return f
  }

  if (lang === 'zh') {
    const N = '[\\d零〇一二两兩三四五六七八九十]+'
    if ((m = toma(new RegExp(`(${N}|半)个?(分钟|小时|钟头)(?:以?后|之后)`)))) h.exacta = new Date(ahora.getTime() + (m[1] === '半' ? 0.5 : chino(m[1])) * (m[2] === '分钟' ? 1 : 60) * MIN)
    else if (toma(/大后天/)) h.dia = mas(3)
    else if (toma(/后天/)) h.dia = mas(2)
    else if (toma(/明[天早晚日]?/)) h.dia = mas(1)
    else if (toma(/今[天早晚日]/)) h.dia = mas(0)
    else if ((m = toma(new RegExp(`(${N})[天日](?:以?后|之后)`)))) h.dia = mas(chino(m[1]))
    else if ((m = toma(new RegExp(`(?:周|星期|礼拜)?[一二三四五六日天]?[，, ]?(?:(${N})月)(${N})[日号]?[（(，, ]?(?:(?:周|星期|礼拜)[一二三四五六日天])?[）)]?`)))) h.dia = delMes(chino(m[2]), chino(m[1]) - 1)
    else if ((m = toma(/(下个?|这个?|本)?(?:周|星期|礼拜)([一二三四五六日天])/))) {
      const i = DIAS.zh.findIndex((x) => x.includes(m![2]))
      h.dia = semana(i, m[1]?.startsWith('下'))
      if (!m[1]) h.semana = i
    }
    else if ((m = toma(new RegExp(`(${N})[日号]`)))) h.dia = delMes(chino(m[1]))
    const fr = (s = ''): Franja => (/早|上|凌/.test(s) ? 'am' : /下午|中/.test(s) ? 'pm' : /晚/.test(s) ? 'noche' : '')
    if ((m = toma(new RegExp(`(凌晨|早上|上午|中午|下午|晚上|早|晚)?(?:的)?(${N})(?:点钟?|時|时|:)(半|一刻|三刻|${N})?分?`)))) {
      const mi = m[3] === '半' ? 30 : m[3] === '一刻' ? 15 : m[3] === '三刻' ? 45 : m[3] ? chino(m[3]) : 0
      h.hora = [reloj(chino(m[2]), fr(m[1] || t.match(/凌晨|早上|上午|中午|下午|晚上|今晚|明晚/)?.[0])), mi]
    } else if ((m = toma(/早上|上午|中午|下午|晚上/))) {
      h.hora = [{ 早上: 9, 上午: 10, 中午: 12, 下午: 15, 晚上: 19 }[m[0]]!, 0]
      h.suave = true
    }
  } else {
    const es = lang === 'es'
    const N = es ? '(\\d+(?:[.,]\\d+)?|[a-z]+(?: y [a-z]+)?)' : '(\\d+(?:[.,]\\d+)?|[a-z]+(?:[ -][a-z]+)?)'
    // ---- dentro de un rato ----
    if ((m = toma(es ? /\b(?:en|dentro de) media hora\b/ : /\bin (?:a )?half an? hour\b/))) h.exacta = new Date(ahora.getTime() + 30 * MIN)
    else if ((m = toma(es ? /\b(?:en|dentro de) (?:una )?hora y media\b/ : /\bin an hour and a half\b/))) h.exacta = new Date(ahora.getTime() + 90 * MIN)
    else {
      const rx = new RegExp(es ? `\\b(?:en|dentro de) ${N} (minutos?|horas?|dias?|semanas?|mes(?:es)?)\\b` : `\\bin ${N} (minutes?|mins?|hours?|days?|weeks?|months?)\\b`)
      const p = r.match(rx)
      const v = p ? n1(p[1], lang) : NaN
      if (p && Number.isFinite(v)) {
        toma(rx)
        if (/^min/.test(p[2])) h.exacta = new Date(ahora.getTime() + v * MIN)
        else if (/^h/.test(p[2])) h.exacta = new Date(ahora.getTime() + v * 60 * MIN)
        else if (/^mes|^month/.test(p[2])) h.dia = new Date(hoy.getFullYear(), hoy.getMonth() + v, hoy.getDate())
        else h.dia = mas(v * (/^s|^w/.test(p[2]) ? 7 : 1))
      }
    }
    // ---- la hora: antes que el día, porque «de la mañana» no es «mañana» ----
    const franja = (s = ''): Franja => (/^a|manana|madrugada|morning/.test(s) ? 'am' : /^p|tarde|afternoon/.test(s) ? 'pm' : /noche|night|evening/.test(s) ? 'noche' : '')
    const FR = es ? '(?:\\s*(a\\.? ?m\\b\\.?|p\\.? ?m\\b\\.?|(?:de|en|por) la (?:manana|tarde|noche|madrugada)))?' : '(?:\\s*(a\\.? ?m\\b\\.?|p\\.? ?m\\b\\.?|in the (?:morning|afternoon|evening)|at night))?'
    if (toma(es ? /\b(?:al? )?(?:el )?medio ?dia\b/ : /\b(?:at )?(?:noon|midday)\b/)) h.hora = [12, 0]
    else if (toma(es ? /\b(?:a )?(?:la )?media ?noche\b/ : /\b(?:at )?midnight\b/)) h.hora = [24, 0]
    else if (
      (m = es
        ? toma(new RegExp(`\\b(?:a|para|tipo|como a|sobre) las? (\\d{1,2}|${H_ES})\\b(?:(?::|\\.| y | )(\\d{2}|media|cuarto|${MIN_ES})\\b| menos (cuarto|\\d{1,2}|${MIN_ES}))?(?: en punto)?${FR}`)) ||
          toma(new RegExp(`\\b(\\d{1,2}):(\\d{2})()${FR}`)) ||
          toma(new RegExp(`\\b(\\d{1,2})()()\\s*(a\\.? ?m\\b\\.?|p\\.? ?m\\b\\.?|de la (?:manana|tarde|noche))`)) ||
          toma(new RegExp(`\\b(${H_ES})(?: y (media|cuarto))?()\\s+(de la (?:manana|tarde|noche))`))
        : toma(new RegExp(`\\b(?:at |by |around )?(half past|quarter past|quarter to) (\\d{1,2}|${H_EN})\\b()${FR}`)) ||
          toma(new RegExp(`\\b(?:at |by |around )(1[0-2]|0?[1-9]|${H_EN})\\b(?::(\\d{2})| (thirty|fifteen|forty-?five|forty five))?(?: o'?clock)?${FR}`)) ||
          toma(new RegExp(`\\b(\\d{1,2}):(\\d{2})()${FR}`)) ||
          toma(new RegExp(`\\b(\\d{1,2}|${H_EN})()()(?:\\s*o'?clock)?\\s*(a\\.? ?m\\b\\.?|p\\.? ?m\\b\\.?|in the (?:morning|afternoon|evening)|at night)`)))
    ) {
      let hh: number, mi = 0
      if (!es && /past|to$/.test(m[1])) {
        hh = n1(m[2], lang)
        mi = m[1] === 'half past' ? 30 : m[1] === 'quarter past' ? 15 : -15
      } else {
        hh = n1(m[1], lang)
        const q = m[2] || (es ? '' : m[3]) || ''
        mi = q === 'media' ? 30 : q === 'cuarto' ? 15 : q ? n1(q.replace('-', ' '), lang) : 0
        if (es && m[3]) mi = -(m[3] === 'cuarto' ? 15 : n1(m[3], lang))
      }
      if (hh <= 24 && mi < 60) {
        const resto = m[4] || r.match(es ? /\b(?:en|por|de) la (?:manana|tarde|noche)\b/ : /\b(?:in the (?:morning|afternoon|evening)|tonight|at night)\b/)?.[0] || ''
        if (!m[4] && resto && resto !== 'tonight') toma(new RegExp(resto))
        h.hora = [reloj(hh, franja(resto.replace(/^(?:de|en|por) la |^in the |^at |^to/, ''))), mi]
        h.fija = Boolean(resto) || hh > 12
      }
    } else if ((m = toma(es ? /\b(?:en|por|a) la (manana|tarde|noche)\b/ : /\b(?:in the|this) (morning|afternoon|evening)\b|\b(tonight)\b/))) {
      const s = m[1] || m[2]
      h.hora = [/manana|morning/.test(s) ? 9 : /tarde|afternoon/.test(s) ? 15 : 19, 0]
      h.suave = true
      if (s === 'tonight') h.dia = mas(0)
    } else if ((m = toma(es ? /\b(?:al )?final del dia\b/ : /\b(?:by |at )?(?:the )?end of (?:the )?day\b/))) h.hora = [17, 0]
    // ---- el día ----
    if (!h.dia && !h.exacta) {
      const D = DIAS[lang].join('|'), M = MESES[lang].join('|')
      if (es) {
        if (toma(/\bpasado manana\b/)) h.dia = mas(2)
        else if (toma(/\b(?:para )?manana\b/)) h.dia = mas(1)
        else if (toma(/\b(?:para )?hoy(?: mismo)?\b/)) h.dia = mas(0)
        else if ((m = toma(new RegExp(`\\b(?:(?:para|desde) )?(?:(?:el |este )?(?:${D}),? )?(?:el )?(?:dia )?(\\d{1,2}|primero|[a-z]+(?: y [a-z]+)?) de (${M})(?: del? (\\d{4}))?\\b`)))) h.dia = delMes(m[1] === 'primero' ? 1 : n1(m[1], lang), mes(m[2], 'es'), Number(m[3] || 0))
        // «el martes 5»: cuenta como fecha si ese 5 de verdad cae martes («para el martes 20 camisetas» no es el día 20)
        else if ((x = cae(new RegExp(`\\b(?:para )?(?:(?:el|este|proximo) )*(${D}),? (?:el )?(?:dia )?(\\d{1,2})\\b`)))) h.dia = x
        else if ((m = toma(new RegExp(`\\b(?:para )?(?:(?:el|este|proximo) )*(${D})( que viene| proximo| de la (?:otra|proxima) semana)?\\b`)))) {
          const i = DIAS.es.indexOf(m[1])
          h.dia = semana(i, Boolean(m[2] && /semana/.test(m[2])))
          if (!m[2] && !/proximo/.test(m[0])) h.semana = i
        }
        else if (toma(/\b(?:para )?la (?:otra|proxima) semana\b|\b(?:para )?la semana que viene\b/)) h.dia = semana(1)
        else if (toma(/\b(?:a )?fin(?:al)?(?:es)? de(?:l)? mes\b/)) h.dia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)
        else if ((m = toma(/\b(?:para )?el (?:dia )?(\d{1,2})\b(?! ?(?:%|por ciento|pesos|dolares))/))) h.dia = delMes(Number(m[1]))
      } else {
        if (toma(/\b(?:the )?day after tomorrow\b/)) h.dia = mas(2)
        else if (toma(/\b(?:for )?tomorrow\b/)) h.dia = mas(1)
        else if (toma(/\b(?:for )?today\b/)) h.dia = mas(0)
        else if ((m = toma(new RegExp(`\\b(?:on |for )?(?:(?:${D}),? )?(?:the )?(${M})\\.? (?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?\\b`)))) h.dia = delMes(Number(m[2]), mes(m[1], 'en'), Number(m[3] || 0))
        else if ((m = toma(new RegExp(`\\b(?:on |for )?(?:(?:${D}),? )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${M})\\b`)))) h.dia = delMes(Number(m[1]), mes(m[2], 'en'))
        else if ((x = cae(new RegExp(`\\b(?:(?:on|for|this|next) )*(${D}),? (?:the )?(\\d{1,2})(?:st|nd|rd|th)?\\b`)))) h.dia = x
        else if ((m = toma(new RegExp(`\\b(?:(?:on|for|this|coming) )*(next )?(${D})(?: next week)?\\b`)))) {
          const i = DIAS.en.indexOf(m[2])
          h.dia = semana(i, /next week/.test(m[0]))
          if (!/next/.test(m[0])) h.semana = i
        }
        else if (toma(/\b(?:for )?next week\b/)) h.dia = semana(1)
        else if (toma(/\b(?:at |by )?(?:the )?end of (?:the )?month\b/)) h.dia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)
        else if ((m = toma(/\b(?:on |for )?the (\d{1,2})(?:st|nd|rd|th)\b/))) h.dia = delMes(Number(m[1]))
      }
    }
  }

  if (h.exacta) return { fecha: h.exacta, hora: true, dia: true, usa: h.usa }
  if (!h.dia && !h.hora) return null
  const [hh, mm] = h.hora ?? [9, 0]
  let f = h.dia ? new Date(h.dia) : mas(0)
  f.setHours(hh, mm, 0, 0)
  // «a las 3» cuando ya pasaron las 3 es mañana; «hoy» sin hora es dentro de una hora en punto
  if (!h.dia && f.getTime() < ahora.getTime() + MIN) f = new Date(f.getTime() + 86_400_000)
  if (h.dia && h.hora && !h.suave && f.getTime() < ahora.getTime() + MIN && f.getTime() > ahora.getTime() - 86_400_000) {
    // «hoy a las 10», dicho por la tarde, es a las 10 de la noche; si ni así alcanza, falta la hora
    if (!h.fija && h.hora[0] < 12 && f.getTime() + 43_200_000 > ahora.getTime()) f = new Date(f.getTime() + 43_200_000)
    else h.hora = undefined
  }
  if (h.dia && !h.hora && f.getTime() < ahora.getTime() + MIN) f = new Date(Math.ceil((ahora.getTime() + 30 * MIN) / (30 * MIN)) * 30 * MIN)
  return { fecha: f, hora: Boolean(h.hora && !h.suave), dia: Boolean(h.dia), ...(h.fija || h.suave ? { fija: true } : {}), ...(h.semana !== undefined ? { semana: h.semana } : {}), usa: h.usa }
}

/** «5 minutos», «media hora», «hora y cuarto», «1:30», «an hour and a half», «五分钟»: en segundos */
export function duracion(t: string, lang: Idioma): { seg: number; usa: [number, number][] } | null {
  const usa: [number, number][] = []
  let seg = 0
  const suma = (m: RegExpMatchArray | RegExpExecArray, s: number) => {
    seg += s
    usa.push([m.index!, m.index! + m[0].length])
  }
  if (lang === 'zh') {
    for (const m of t.matchAll(/(半|[\d.零〇一二两兩三四五六七八九十百]+)个?(半)?(小时|钟头|分钟|分|秒钟?)/g))
      suma(m, ((m[1] === '半' ? 0.5 : chino(m[1])) + (m[2] ? 0.5 : 0)) * (/小时|钟头/.test(m[3]) ? 3600 : m[3].startsWith('分') ? 60 : 1))
    return seg ? { seg, usa } : null
  }
  const es = lang === 'es'
  const fijo = t.match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\b/)
  if (fijo) {
    suma(fijo, fijo[3] ? +fijo[1] * 3600 + +fijo[2] * 60 + +fijo[3] : +fijo[1] * 60 + +fijo[2])
    return { seg, usa }
  }
  let r = t
  const come = (rx: RegExp, s: number) => {
    const m = r.match(rx)
    if (!m) return
    suma(m, s)
    r = r.slice(0, m.index!) + ' '.repeat(m[0].length) + r.slice(m.index! + m[0].length)
  }
  come(es ? /\b(?:una )?hora y media\b/ : /\b(?:an|one) hour and a half\b/, 5400)
  come(es ? /\b(?:una )?hora y cuarto\b/ : /\b(?:an|one) hour and a quarter\b/, 4500)
  come(es ? /\b(?:tres cuartos de hora)\b/ : /\bthree quarters of an hour\b/, 2700)
  come(es ? /\bun cuarto de hora\b/ : /\b(?:a )?quarter of an hour\b/, 900)
  come(es ? /\bmedia hora\b/ : /\b(?:a )?half (?:an? )?hour\b/, 1800)
  come(es ? /\b(?:un )?minuto y medio\b/ : /\b(?:a|one) minute and a half\b/, 90)
  come(es ? /\bmedio minuto\b/ : /\bhalf a minute\b/, 30)
  for (const n of numeros(r, lang)) {
    const m = r.slice(n.j).match(es ? /^\s*(horas?|h|minutos?|min|segundos?|seg|s)\b(\s+y media\b)?/ : /^[\s-]*(hours?|hrs?|h|minutes?|mins?|min|seconds?|secs?|s)\b(\s+and a half\b)?/)
    if (!m) continue
    const u = /^h/.test(m[1]) ? 3600 : /^m/.test(m[1]) ? 60 : 1
    seg += (n.v + (m[2] ? 0.5 : 0)) * u
    usa.push([n.i, n.j + m[0].length])
  }
  return seg > 0 ? { seg: Math.round(seg), usa } : null
}
