/**
 * El trato. En Cali, en Bogotá o en Medellín lo mismo se pide «recuérdame», «recuérdeme», «recordame», «me recuerda» o «hágame
 * acuerdo», y una cita puede ser una «citica» «tipo 5». Aquí esas formas se pasan a una sola antes de leer la frase, y así cada
 * regla de entiende.ts se escribe una vez. A la persona se le muestra lo que dijo, tal cual: esto es solo para entenderla.
 */
import { llano, type Idioma } from './numeros.ts'

/** de usted a tú: «cotice» y «agéndelo» son «cotiza» y «agéndalo». Van las raíces como suenan de usted (saque, pague, cotice) */
const AR = 'cotic|agend|mand|aprueb|confirm|acept|sum|rest|quit|anot|apunt|guard|marqu|tom|envi|agregu|adicion|cambi|cancel|borr|elimin|cuent|pas|baj|rebaj|aument|saqu|avis|despiert|recuerd|acuerd|dej|olvid|llam|program|reprogram|apart|reserv|pagu|busqu|muestr|ensen|compr|cobr|descuent|multipliqu|calcul|adelant|atras|aplac|termin|limpi|complet|tach|cargu|ayud|colabor|expliqu|habl|pregunt|contest|grab|dict|invit|coloqu|ech|cuadr|regal|factur|descargu|apagu|activ|repas|revis|organic|separ|arregl|aplic|apliqu|dupliqu|reanud|paus|fren|par'
/** los que no van con «a»: la forma de tú, y la que lleva un «me» o un «lo» detrás */
const ER: Record<string, string> = {
  corra: 'corre', mueva: 'mueve', ponga: 'pon', haga: 'haz', diga: 'di', siga: 'sigue', repita: 'repite', escriba: 'escribe', abra: 'abre', suba: 'sube', anada: 'añade', divida: 'divide', lea: 'lee', incluya: 'incluye', imprima: 'imprime', pida: 'pide', corrija: 'corrige', posponga: 'pospon', detenga: 'deten', reuna: 'reúne',
  // de vos
  pone: 'pon', hace: 'haz', deci: 'di', recorda: 'recuerda', acorda: 'recuerda', move: 'mueve', conta: 'cuenta', mostra: 'muestra', segui: 'sigue', repeti: 'repite', escribi: 'escribe', abri: 'abre', subi: 'sube', comparti: 'comparte',
}
const PEGADO = '(?:me|te|le|lo|la|se|nos|los|las|les|mel[ao]s?|sel[ao]s?)'
const deUsted = new RegExp(`^(${AR})e(${PEGADO})?$`)
const deOtro = new RegExp(`^(${Object.keys(ER).join('|')})(${PEGADO})?$`)
/** la raíz como se escribe con «a»: saque, saca; pague, paga; cotice, cotiza */
const conA = (r: string) => r.replace(/qu$/, 'c').replace(/gu$/, 'g').replace(/(coti|apla|organi)c$/, '$1z')

function deTu(w: string, i: number, antes: string): string {
  const k = llano(w)
  // «hágale» es que sí; «que pare la obra» no es una orden, y «ya pagué» es algo que ya hizo
  if (k === 'hagale' || antes === 'que' || antes === 'ya' || /é$/iu.test(w)) return w
  let m = k.match(deUsted)
  if (m && (m[2] || i < 3)) {
    // «recuérdeme» y «acuérdeme» piden lo mismo, y «pare», suelto, se confunde con «para»
    if (m[1] === 'par' && !m[2]) return w
    return `${conA(m[1] === 'acuerd' ? 'recuerd' : m[1])}a${m[2] ?? ''}`
  }
  m = k.match(deOtro)
  if (m && (m[2] || i < 2) && !(m[1] === 'hace' && !m[2])) return m[1] === 'siga' || m[1] === 'segui' ? 'sigue' : `${ER[m[1]]}${m[2] ?? ''}`
  if (i < 4 && antes !== 'se') {
    if (k === 'puede') return 'puedes'
    if (k === 'podria') return 'podrias'
  }
  if (i < 2 && k === 'oiga') return 'oye'
  if (i < 2 && k === 'deme') return 'dame'
  return w
}

const rx = (s: string, f = 'iu') => new RegExp(s, f)
const ANTES = String.raw`^((?:(?:y|oye|ocean|hola|buen[ao]s(?:\s+(?:d[ií]as|tardes|noches))?|por\s+favor|porfa|entonces|bueno|usted|vos)[\s,]+)*)`
const NUM = String.raw`(?:\d{1,2}(?::\d\d)?|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)`
const FRASES: [RegExp, string][] = [
  // «mirá ve», «parce,», «vea,» para empezar; «pues», «mi hermano», «parce» para terminar
  [rx(String.raw`^(?:(?:mir[aeá]|ve[ae]?|o[ií]s|oigan?|parce\p{L}*|mijo|mija|mijit\p{L}*|mi\s+(?:amor|hermano|vida|llave|rey|reina))[\s,]+)+(?=\p{L}{2,})`), ''],
  [rx(String.raw`^(?:do[cñ]tora?|se[ñn]or(?:a|ita)?|jefe|jefa|socio|patr[oó]n|vecin[ao]|veci)\s*,\s*(?=\p{L}{2,})`), ''],
  [rx(String.raw`(?<=\S)[\s,]+(?:pues|parce\p{L}*|mijo|mija|mijit\p{L}*|(?:mi\s+)?herman(?:o|a|ito|ita)|mi\s+(?:amor|vida|llave|rey|reina)|veci|ome|se[ñn]or(?:a|ita)?)[\s.!?]*$`), ''],
  // «me hace acuerdo de pagar la luz», «hágame acordar de…», «¿me recuerda…?»
  [rx(ANTES + String.raw`(?:me\s+)?(?:hag\p{L}*|hac\p{L}*|haz\p{L}*)\s+(?:el\s+favor\s+(?:de|y)\s+)?(?:un\s+)?(?:acuerdo|acordar)\s+(?:de\s+)?`), '$1recuérdame '],
  [rx(ANTES + String.raw`me\s+(?:puedes?\s+)?(?:recuerdas?|acuerdas?|recordar|acordar)\s+(?:de\s+)?`), '$1recuérdame '],
  [rx(ANTES + String.raw`(?:que\s+)?no\s+(?:(?:me\s+)?deje?s?\s+(?:que\s+)?)?(?:se\s+)?me\s+(?:olvide|(?:vaya\s+a|puedes?)\s+(?:olvidar|pasar)|pase)\s+(?=\p{L})`), '$1que no se me olvide '],
  [rx(ANTES + String.raw`(?:me\s+regal(?:as?|es?)|reg[aá]l[ae]me)\s+`), '$1dame '],
  // «usted quién es», «qué sabe hacer», «cómo se llama», «con quién hablo»
  [rx(ANTES + String.raw`(?:(?:con\s+)?qui[eé]n\s+(?:es|habla|hablo))(?:\s+usted)?[\s?!.]*$`), '$1quién eres'],
  [rx(ANTES + String.raw`(qu[eé]\s+(?:m[aá]s\s+|cosas\s+)?)(sabe|puede|hace)s?(\s+hacer)?(?:\s+(?:usted|vos|aqu[ií]))?[\s?!.]*$`), '$1$2$3s$4'],
  [rx(ANTES + String.raw`c[oó]mo\s+se\s+llama(?:\s+usted)?[\s?!.]*$`), '$1cómo te llamas'],
  [rx(ANTES + String.raw`(?:usted|vos)?\s*me\s+(?:entiendes?|sigues?|est[aá]s?\s+entendiendo)[\s?!.]*$`), 'me escuchas'],
  [rx(String.raw`^(?:y\s+)?(?:usted|vos|t[uú])\s+(?=(?:qui[eé]n|qu[eé]|c[oó]mo|d[oó]nde|cu[aá]nt\p{L}*|para|de|me|puedes)\s)`), ''],
  // los diminutivos de lo que hace
  [rx(String.raw`(?<!\p{L})cit(?:ic|it)a(s?)(?!\p{L})`, 'giu'), 'cita$1'],
  [rx(String.raw`(?<!\p{L})(minut|segund)(?:ic|it)o(s?)(?!\p{L})`, 'giu'), '$1o$2'],
  [rx(String.raw`(?<!\p{L})hor(?:ic|it)a(s?)(?!\p{L})`, 'giu'), 'hora$1'],
  [rx(String.raw`(?<!\p{L})(not|llamad|tare)(?:ic|it)a(s?)(?!\p{L})`, 'giu'), '$1a$2'],
  [rx(String.raw`(?<!\p{L})reunionci[ct]a(?!\p{L})`, 'giu'), 'reunión'],
  [rx(String.raw`(?<!\p{L})cotizacionci[ct]a(?!\p{L})`, 'giu'), 'cotización'],
  [rx(String.raw`(?<!\p{L})favorci[ct]o(?!\p{L})`, 'giu'), 'favor'],
  // la hora como se dice: «tipo 5», «a eso de las 5», «a primera hora»
  [rx(String.raw`(?<!\p{L})a\s+primera\s+hora(?:\s+de\s+la\s+ma[nñ]ana)?(?!\p{L})`, 'giu'), 'a las 8 de la mañana'],
  [rx(String.raw`(?<!\p{L})a\s+[uú]ltima\s+hora(?:\s+de\s+la\s+tarde)?(?!\p{L})`, 'giu'), 'a las 5 de la tarde'],
  [rx(String.raw`(?<!\p{L})a\s+la\s+hora\s+del?\s+almuerzo(?!\p{L})`, 'giu'), 'a las 12 y media'],
  [rx(String.raw`(?<!\p{L})(?:(?:como|por\s+ah[ií]|m[aá]s\s+o\s+menos|tipo)\s+a|a\s+eso\s+de|por\s+ah[ií]\s+tipo|tipo)\s+(?:las?\s+)?(${NUM})(?=\s*(?:$|[,.?!]|y\s+(?:media|cuarto|pico)|de\s+la|del\s+d[ií]a|a\.?\s?m|p\.?\s?m|en|con|para|pero)(?!\p{L}))`, 'giu'), 'a las $1'],
]
export function trato(o: string): string {
  let i = 0, antes = ''
  let s = o.replace(/\p{L}+/gu, (w) => {
    const y = deTu(w, i++, antes)
    antes = llano(w)
    // después de «y» o de una coma empieza otra orden: «y agende», «listo, apruebe»
    if (antes === 'y' || antes === 'listo' || antes === 'si') i = 0
    return y
  })
  for (const [r, por] of FRASES) s = s.replace(r, por)
  return s.trim() ? s : o
}

/** «con el contador», «con mi mamá», «con don Carlos» van como se dicen; a un nombre solo se le quita el artículo que le sobre */
export function conQuien(s: string, lang: Idioma): string {
  if (lang === 'zh') return s
  const bajo = (x: string, n: number) => x.slice(0, n).toLowerCase() + x.slice(n)
  const m = s.match(lang === 'es' ? /^(?:el|la|los|las|mis?|tus?|sus?|nuestr[oa]s?|un[oa]?s?)\s+(?=\S)/i : /^(?:the|my|our|your|an?)\s+(?=\S)/i)
  if (m) return bajo(s, m[0].length)
  if (lang === 'es' && /^do[nñ]a?\s/i.test(s)) return bajo(s, 1)
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** en el documento va «Señora Gloria»; en la frase, «para la señora Gloria» y «para don Pedro» */
export function nombrado(c: string, lang: Idioma): string {
  if (lang !== 'es') return c
  return c
    .replace(/^(?:Señor|Doctor|Ingeniero|Arquitecto|Profesor|Profe|Licenciado|Maestro|Abogado|Contador)(?=\s)/, (m) => `el ${m.toLowerCase()}`)
    .replace(/^(?:Señora|Señorita|Doctora|Ingeniera|Arquitecta|Profesora|Licenciada|Maestra|Abogada|Contadora)(?=\s)/, (m) => `la ${m.toLowerCase()}`)
    .replace(/^(?:Sr|Dr|Ing|Lic|Arq)\.?(?=\s)/, (m) => `el ${m}`)
    .replace(/^(?:Sra|Srta|Dra)\.?(?=\s)/, (m) => `la ${m}`)
    .replace(/^Do(?:n|ña)(?=\s)/, (m) => m.toLowerCase())
}
