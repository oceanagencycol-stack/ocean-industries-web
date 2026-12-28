/**
 * Lo que la gente le dice a un aparato que habla antes, después y en medio del trabajo: «¿me escuchas?», «así no», «háblame en
 * inglés», «quiero una página web», «¿qué hora es en Madrid?», «¿cuánto falta para Navidad?». Aquí solo se reconoce; qué se
 * contesta está en sistema.ts y con qué palabras, en textos.ts.
 *
 * Todo entra en llano (sin tildes ni signos). Las reglas van de principio a fin de la frase siempre que se puede: así una
 * palabra suelta no le quita una orden de verdad a entiende.ts. Los casos están en qa/gadget-vida.test.mjs.
 */
import { cuando } from './fechas.ts'
import type { Idioma } from './numeros.ts'

export type Termino = 'agente' | 'ia' | 'automatiza' | 'presencia' | 'mando'
export type Charla =
  /** está probando si lo oyen */
  | { t: 'oigo' }
  | { t: 'animo' }
  /** algo salió mal: se queja */
  | { t: 'perdon' }
  | { t: 'deshace' }
  | { t: 'chiste' }
  /** dijo cómo se llama, o pregunta si se acuerda */
  | { t: 'nombre'; nombre?: string }
  | { t: 'define'; de: Termino }
  | { t: 'demo' }
  | { t: 'volumen' }
  /** quiere hacer una cuenta y todavía no dijo cuál */
  | { t: 'cuenta' }
  /** quiere una cita con OCEAN, no una en su agenda */
  | { t: 'conocean' }
  | { t: 'idioma'; a?: Idioma }
  /** quiere algo que hace OCEAN. `pregunta`: cuánto cuesta · `negocio`: solo contó qué tiene */
  | { t: 'interes'; pregunta?: boolean; negocio?: boolean }
  | { t: 'zona'; lugar: string; tz: string }
  /** cuánto falta para un día, o qué día cae */
  | { t: 'faltan' | 'cae'; fecha: Date }

const COSAS = {
  es: '(?:pagin(?:a|as)(?: web)?|web|sitio|landing|tienda (?:online|virtual|en linea)|ecommerce|apps?|aplicacion(?:es)?|aplicativo|software|sistema|crm|erp|plataforma|chat ?bots?|bots?|agentes?|asistente|ia|inteligencia artificial|automatiza\\w*|integracion(?:es)?|tablero|dashboard|marketing|publicidad|pauta|campanas?|anuncios|redes sociales|contenido|branding)',
  en: '(?:web ?sites?|web ?pages?|landing page|online store|apps?|applications?|software|system|crm|platform|chat ?bots?|bots?|agents?|assistant|ai|automat\\w*|integrations?|dashboard|marketing|ads|campaigns?|branding)',
}
const NEGOCIO = {
  es: '(?:negocio|empresa|restaurante|tienda|clinica|consultorio|hotel|hostal|inmobiliaria|constructora|agencia|barberia|peluqueria|spa|gimnasio|colegio|academia|taller|ferreteria|farmacia|drogueria|cafeteria|cafe|bar|panaderia|almacen|fabrica|marca|emprendimiento|finca|veterinaria|estudio|oficina)',
  en: '(?:business|company|restaurant|store|shop|clinic|hotel|agency|gym|school|studio|office|brand|startup|salon|spa|bar|cafe|firm)',
}

const R = {
  es: {
    oigo: /^(?:(?:hola|alo|oye|hey|ey|a ver|bueno|ocean)\s+)*(?:me (?:escuchas?|oyes?|copias?|estas? (?:escuchando|oyendo))(?:\s+(?:bien|ahora|ya))?|estas ahi|hay alguien(?: ahi)?|alo|(?:probando|(?:una |esta es una |esto es una )?prueba)(?:\s+(?:de|sonido|microfono|voz|audio|uno|dos|tres|si|hola|\d+))*|test(?:eando|ing)?|(?:uno|1) (?:dos|2)(?: (?:tres|3))?)$/,
    animo: /^(?:(?:hola|hey|oye|ey|buen[ao]s(?: dias| tardes| noches)?|muy|pues|ocean)\s+)*(?:como (?:estas?|vas?|te va|andas?|amaneciste|va todo|te sientes|has estado)|que mas(?: pues| de ti| hay| cuentas)?|bien(?:,? gracias)?,? y (?:tu|vos|usted)|que (?:cuentas|hay de nuevo)|(?:y )?tu (?:que tal|como estas))(?:\s+(?:hoy|ocean|gadget|amig[oa]|parce))*$/,
    bien: /^(?:(?:muy |todo |super |pues )*bien|todo (?:bien|perfecto|excelente)|bien (?:gracias|y tu|y usted|y vos))$/,
    deshace: /^(?:(?:no|ay|uy|perdon|espera|mejor|oye|ocean)\s+)*(?:desha(?:z|cer|zlo|zla|cerlo|cela)|devuelve(?:lo|la|te)?(?: a como estaba)?|(?:deja|pon|vuelve|regresa)\w*\s+(?:a\s+)?como (?:estaba|antes)|asi no(?: era| es)?|eso no(?: era| es| fue)?|(?:me|te) equivo(?:que|caste)|(?:eso )?no (?:fue |es |era )?(?:lo que |eso )?(?:dije|pedi|era|queria)(?: eso)?|no era (?:asi|eso)|quita(?:le)? (?:el ultimo cambio|lo ultimo)|lo de antes)(?:\s+(?:por favor|gracias))*$/,
    nombre: /^(?:(?:hola|buenas|oye|ocean|pues|mira)\s+)*(?:me llamo|mi nombre es|puedes llamarme|dime|llamame)\s+((?!como\b|que\b|la\b|el\b|algo\b|mi\b|si\b|cuando\b|un\b|una\b|por\b|a\b|al\b|hora|manana)[a-z]+(?:\s+[a-z]+){0,3})$/,
    minombre: /^(?:(?:oye|ocean|y|sabes|te acuerdas)\s+)*(?:de\s+)?(?:como me llamo|cual es mi nombre|quien soy|mi nombre)$/,
    define: [[/\bque (?:es|son|hace|significa)\s+(?:(?:un|una|los|las|el|la)\s+)?(?:agentes?|chatbots?|bots?)\b/, 'agente'], [/\bque (?:es|significa)\s+(?:(?:un|una|la|el)\s+)?(?:automatiza\w*|software a la medida)\b/, 'automatiza'], [/\bque (?:es|significa|hace)\s+(?:(?:un|una|la|el)\s+)?(?:presencia|nfc)\b/, 'presencia'], [/\bque (?:es|significa|hace)\s+(?:(?:un|una|la|el)\s+)?centro de mando\b/, 'mando'], [/\bque (?:es|significa)\s+(?:la\s+)?(?:ia|inteligencia artificial)$/, 'ia']] as [RegExp, Termino][],
    demo: /^(?:(?:oye|ocean|a ver|por favor)\s+)*(?:(?:haz|hazme|dame|quiero ver|muestra|muestrame)\s+(?:una\s+)?(?:demo\w*|prueba|ejemplo|muestra)|(?:muestra|muestrame|ensena|ensename)\s+(?:como\s+(?:cotizas|se cotiza|funciona\w*|trabajas)|algo|que (?:sabes|puedes) hacer)|sorprendeme|impresioname|dime algo)$/,
    volumen: /\b(?:sub\w*|baj\w*|menos|mas)\b.*\bvolumen\b|\bmas (?:bajito|bajo|pasito|suave)\b|\bhabla mas (?:bajo|despacio|lento|rapido)\b|^mas (?:despacio|lento|rapido)$/,
    conocean: /\b(?:cita|reunion|llamada|videollamada|asesoria|agendar|reunirme|reunirnos|hablar|charlar)\b.*\bcon (?:ustedes|uds|(?:alguien|el equipo|la gente) de ocean|ocean|los de ocean)\b/,
    perdon: /\bno me (?:entiendes?|entendiste|estas entendiendo|escuchas?|oyes?|haces caso)\b|\b(?:esto|eso|tu|usted)?\s*no (?:sirves?|funcionas?|sabes nada|entiendes nada)\b|\bno esta (?:sirviendo|funcionando)\b|\bestas? (?:fallando|mal[oa]?|danad[oa])\b|\beres (?:tont[oa]|brut[oa]|inutil|mal[oa]|pesim[oa]|lent[oa])\b|^(?:esta|estuvo|quedo) mal$/,
    chiste: /\bchistes?\b|\bhazme reir\b|\balgo (?:chistoso|gracioso)\b/,
    idioma: /^(?:(?:puedes|podrias|por favor|oye|ocean|sabes|y)\s+)*(?:(?:habl|respond|contest|cambi|pon|pas|traduc)\w*\s+)(?:(?:te|a|al|en|el|la|web|idioma|pagina)\s+)*(ingles|espanol|castellano|chino|mandarin|otro idioma|otros idiomas|portugues|frances|idiomas?)?(?:\s+por favor)?$/,
    quiere: new RegExp(`(?:\\b(?:quiero|quisiera|queremos|quisieramos|necesito|necesitamos|(?:me|nos) (?:gustaria|interesa\\w*|sirve|serviria)|(?:estoy|estamos) interesad\\w+|busco|buscamos|(?:estoy|estamos|ando) buscando|requiero|requerimos|(?:me |nos )?(?:pueden|podrian|puedes) (?:hacer|crear|desarrollar|disenar|montar|ayudar)\\w*)\\b.*\\b${COSAS.es}\\b)|\\b(?:automatizar|digitalizar|modernizar) (?:mi|nuestr[oa]|la|el|un|una)\\b`),
    lo: /^(?:(?:hola|si|pues|bueno|entonces|ocean|yo)\s+)*(?:(?:lo|la|me lo) (?:quiero|llevo)|quiero (?:uno|una|ese|este|tenerlo|tener uno|uno de (?:esos|estos))|me interesa\w*(?: (?:el|este|ese|su|tu))?(?: (?:ocean )?(?:gadget|aparato|dispositivo|producto|prototipo|equipo))?|(?:me|nos) interesa(?: mucho)?)(?:\s+para mi \w+)?$/,
    tengo: new RegExp(`^(?:(?:hola|pues|mira|oye|es que|yo)\\s+)*(?:tengo|tenemos|manejo|soy (?:duen[oa]|gerente|socio|administrador\\w*) de|trabajo en|(?:estoy|estamos) (?:montando|abriendo|empezando|creando))\\s+(?:un|una|mi|el|la|unos|unas|dos|tres)\\s+(?:\\w+\\s+){0,2}?${NEGOCIO.es}s?\\b(?!.*\\b(?:cita|reunion)\\b)`),
    trabajan: /^(?:(?:hola|buenas|oye|y|ocean)\s+)*(?:(?:ustedes|uds|tu)\s+)?(?:trabajan?s?|atienden|le (?:trabajan|hacen))\s+(?:con|para|a)\s+(?!voz\b|internet\b|audio\b|la voz\b|mi voz\b)[a-z]/,
    conUstedes: /\b(?:trabajar|cotizar|contratar\w*|empezar|arrancar|hacer (?:un |algo |mi )?\w*|proyecto) con (?:ustedes|ocean|la agencia)\b|\bcontratar(?:los|las|te)\b|\bser (?:su )?cliente\b/,
    cuesta: new RegExp(`\\b(?:cuanto|que precio|precio|valor)\\b.*\\b(?:cuesta|vale|cobran?|cobras|cobrarian|sale|saldria|costaria|valdria|tiene|de)\\b.*\\b${COSAS.es}\\b`),
    paraMi: new RegExp(`\\b(?:para|de) (?:mi|mis|nuestr[oa]s?) (?:\\w+ )?${NEGOCIO.es}\\b`),
    cosas: new RegExp(`\\b${COSAS.es}\\b`),
    zona: /\bque horas? (?:es|son|seran?)\s+(?:(?:ahora|ahorita|ya|alla)\s+)*en\s+(.+)$/,
    faltan: /\bcuant[oa]s? (?:dias?|tiempo|semanas?)?\s*(?:es lo que )?(?:falta|faltan|queda|quedan|hay)\s+(?:para|hasta)\s+(.+)$/,
    cae: /^(?:y\s+)?(?:que dia (?:de la semana )?(?:cae|es|sera|fue|va a ser)|en que dia cae|cuando es|cuando cae)\s+(?:el\s+)?(.+)$/,
  },
  en: {
    oigo: /^(?:(?:hi|hello|hey|ok|ocean)\s+)*(?:(?:can|do) you hear me(?:\s+(?:now|ok))?|are you (?:there|listening)|anybody there|testing(?:\s+(?:one|two|three|the mic|\d+))*|(?:this is a )?(?:mic )?test|(?:one|1) (?:two|2)(?: (?:three|3))?)$/,
    animo: /^(?:(?:hi|hello|hey|good (?:morning|afternoon|evening)|ocean)\s+)*(?:how are you(?: doing)?|how'?s it going|how do you do|what'?s up|(?:i'?m )?(?:good|fine),?(?: thanks)?,? and you)(?:\s+(?:today|ocean|buddy))*$/,
    bien: /^(?:(?:i'?m |all |very )*(?:good|fine|great|well)|(?:good|fine),? thanks?)$/,
    deshace: /^(?:(?:no|oops|sorry|wait|ocean)\s+)*(?:undo(?: (?:that|it|this))?|(?:put|change|bring) it back|go back to (?:how|what) it was|not (?:that|like that|what i (?:said|asked|meant|wanted))|that'?s (?:not (?:it|right|what i (?:said|asked|meant|wanted))|wrong)|i didn'?t (?:say|ask for|mean) that|my mistake|i made a mistake|you got it wrong)(?:\s+please)*$/,
    nombre: /^(?:(?:hi|hello|hey|ocean)\s+)*(?:my name is|i'?m called|call me|you can call me)\s+((?!at\b|when\b|back\b|the\b|a\b|if\b|in\b|tomorrow|later|now)[a-z]+(?:\s+[a-z]+){0,3})$/,
    minombre: /^(?:(?:hey|ocean|and|so)\s+)*(?:what'?s my name|what is my name|who am i|do you remember my name)$/,
    define: [[/\bwhat (?:is|are|does)\s+(?:(?:an?|the)\s+)?(?:ai )?(?:agents?|chatbots?|bots?)\b/, 'agente'], [/\bwhat (?:is|does)\s+(?:(?:an?|the)\s+)?(?:automation|custom software)\b/, 'automatiza'], [/\bwhat (?:is|does)\s+(?:(?:an?|the)\s+)?(?:presence|nfc)\b/, 'presencia'], [/\bwhat (?:is|does)\s+(?:(?:an?|the)\s+)?command center\b/, 'mando'], [/\bwhat (?:is|does)\s+(?:ai|artificial intelligence)(?: mean)?$/, 'ia']] as [RegExp, Termino][],
    demo: /^(?:(?:hey|ocean|please)\s+)*(?:(?:give|show)(?: me)?\s+(?:an?\s+)?(?:demo\w*|example|sample)|show me (?:how (?:it works|you quote|you work)|something|what you can do)|surprise me|impress me|say something)$/,
    volumen: /\b(?:turn|volume)\b.*\b(?:up|down|volume)\b|\b(?:quieter|softer|slower|faster)\b/,
    conocean: /\b(?:appointment|meeting|call|video call|consultation|schedule|book|meet|talk|speak)\b.*\bwith (?:you(?: guys)?|(?:someone|the team|somebody) (?:at|from) ocean|ocean|your team)\b/,
    perdon: /\byou (?:don'?t|didn'?t|do not) (?:understand|get it|work|listen)\b|\b(?:it|this|that) (?:doesn'?t|isn'?t|does not|is not) work(?:ing)?\b|\byou'?re (?:broken|dumb|stupid|useless|slow|wrong)\b|\bnot working\b/,
    chiste: /\bjokes?\b|\bmake me laugh\b|\bsomething funny\b/,
    idioma: /^(?:(?:can you|could you|please|do you|hey|ocean)\s+)*(?:speak|talk|answer|switch|change|reply|translate)\s+(?:(?:to|in|the|language|page|it|website|into)\s+)*(english|spanish|chinese|mandarin|another language|other languages|portuguese|french|languages?)?(?:\s+please)?$/,
    quiere: new RegExp(`(?:\\b(?:(?:i|we)(?:'d| would| do|'m|'re| am| are)?\\s*(?:want|need|like|love|looking for|interested in)|looking for|interested in|(?:can|could) you (?:guys )?(?:build|make|create|develop|design|help)\\w*)\\b.*\\b${COSAS.en}\\b)|\\bautomate (?:my|our|the|a)\\b`),
    lo: /^(?:(?:hi|yes|ok|well|so|ocean)\s+)*(?:i(?:'d)? (?:want|like|love|need) (?:one|it|this|that|one of (?:those|these))|i'?m interested(?: in (?:it|this|the (?:ocean )?gadget|the device))?)(?:\s+for my \w+)?$/,
    tengo: new RegExp(`^(?:(?:hi|hello|well|so)\\s+)*(?:i|we)(?:'m|'re| am| are)?\\s*(?:have|own|run|manage|opening|starting|work (?:at|for))\\s+(?:an?|my|the|two|three)\\s+(?:\\w+\\s+){0,2}?${NEGOCIO.en}s?\\b(?!.*\\b(?:appointment|meeting)\\b)`),
    trabajan: /^(?:(?:hi|hey|hello|so|and|ocean)\s+)*do you (?:guys )?(?:also )?(?:work|deal) (?:with|for) (?!me\b|voice|the voice|audio|internet|siri|alexa)[a-z]/,
    conUstedes: /\b(?:work|start|do (?:a|something)\s*\w*|project) with (?:you(?: guys)?|ocean)\b|\bhire (?:you|ocean)\b|\b(?:be|become) (?:a )?(?:client|customer)\b/,
    cuesta: new RegExp(`\\b(?:how much|what|price|cost)\\b.*\\b(?:cost|charge|price|is|would|does|of|for)\\b.*\\b${COSAS.en}\\b`),
    paraMi: new RegExp(`\\bfor (?:my|our) (?:\\w+ )?${NEGOCIO.en}\\b`),
    cosas: new RegExp(`\\b${COSAS.en}\\b`),
    zona: /\bwhat time is it (?:(?:now|right now)\s+)?in\s+(.+)$/,
    faltan: /\bhow (?:many days|long|many weeks) (?:until|till|to|before|are there until|is it until)\s+(.+)$/,
    cae: /^(?:and\s+)?(?:what day (?:of the week )?(?:is|does|will)|when is)\s+(?:the\s+)?(.+?)(?:\s+(?:fall on|be))?$/,
  },
}

/** las ciudades por las que más se pregunta, con los nombres que da el micrófono */
const CIUDADES: [RegExp, string, string][] = [
  [/^(?:cali|bogota|medellin|cartagena|colombia|barranquilla|pereira)\b/, 'America/Bogota', 'Colombia'],
  [/^(?:miami|orlando|florida|nueva york|new york|washington|atlanta|boston|(?:los )?estados unidos|the us)\b/, 'America/New_York', ''],
  [/^(?:houston|dallas|texas|chicago|austin)\b/, 'America/Chicago', ''],
  [/^(?:los angeles|california|san francisco|las vegas|seattle|san diego)\b/, 'America/Los_Angeles', ''],
  [/^(?:denver|colorado)\b/, 'America/Denver', ''],
  [/^(?:mexico|ciudad de mexico|cdmx|monterrey|guadalajara|mexico city)\b/, 'America/Mexico_City', ''],
  [/^(?:madrid|espana|barcelona|valencia|sevilla|spain)\b/, 'Europe/Madrid', ''],
  [/^(?:londres|london|inglaterra|england|reino unido)\b/, 'Europe/London', ''],
  [/^(?:paris|francia|france)\b/, 'Europe/Paris', ''],
  [/^(?:roma|italia|milan|rome|italy)\b/, 'Europe/Rome', ''],
  [/^(?:berlin|alemania|germany)\b/, 'Europe/Berlin', ''],
  [/^(?:buenos aires|argentina)\b/, 'America/Argentina/Buenos_Aires', ''],
  [/^(?:santiago|chile)\b/, 'America/Santiago', ''],
  [/^(?:lima|peru)\b/, 'America/Lima', ''],
  [/^(?:quito|guayaquil|ecuador)\b/, 'America/Guayaquil', ''],
  [/^(?:caracas|venezuela)\b/, 'America/Caracas', ''],
  [/^(?:panama)\b/, 'America/Panama', ''],
  [/^(?:sao paulo|rio de janeiro|brasil|brazil)\b/, 'America/Sao_Paulo', ''],
  [/^(?:dubai|emiratos|abu dabi)\b/, 'Asia/Dubai', ''],
  [/^(?:beijing|pekin|shanghai|shangai|china|hong kong|shenzhen)\b/, 'Asia/Shanghai', ''],
  [/^(?:tokio|tokyo|japon|japan)\b/, 'Asia/Tokyo', ''],
  [/^(?:sidney|sydney|australia)\b/, 'Australia/Sydney', ''],
]

/** el día del que habla: una fecha dicha o una que todos conocen */
function fechaDe(t: string, lang: 'es' | 'en', ahora: Date): Date | null {
  const a = ahora.getFullYear(), hoy = new Date(a, ahora.getMonth(), ahora.getDate())
  const s = t.replace(/^(?:(?:el|la|dia|de|the|que)\s+)+/, '')
  if (/^(?:hoy|today)\b/.test(s)) return null
  const fija = (m: number, d: number) => {
    const f = new Date(a, m, d)
    return f < hoy ? new Date(a + 1, m, d) : f
  }
  if (/^(?:navidad|christmas|xmas)/.test(s)) return fija(11, 25)
  if (/^(?:nochebuena|christmas eve)/.test(s)) return fija(11, 24)
  if (/^(?:fin de ano|new year'?s eve|ultimo dia del ano)/.test(s)) return fija(11, 31)
  if (/^(?:ano nuevo|new year)/.test(s)) return fija(0, 1)
  if (/^(?:halloween|brujas)/.test(s)) return fija(9, 31)
  if (/^(?:san valentin|valentine)/.test(s)) return fija(1, 14)
  const c = cuando(s, lang, ahora) ?? cuando(`el ${s}`, lang, ahora)
  // «cuándo es la reunión del martes» habla de una reunión: solo cuenta si no sobra nada más
  if (!c?.dia || [...s].filter((x, i) => x !== ' ' && !c.usa.some(([p, q]) => i >= p && i < q)).length > 5) return null
  return new Date(c.fecha.getFullYear(), c.fecha.getMonth(), c.fecha.getDate())
}

const LENGUA: Record<string, Idioma> = { ingles: 'en', english: 'en', espanol: 'es', castellano: 'es', spanish: 'es', chino: 'zh', mandarin: 'zh', chinese: 'zh' }

/** lo que se puede reconocer de una vez, porque la frase entera es eso */
export function corta(plano: string, lang: 'es' | 'en', ahora: Date): Charla | null {
  const g = R[lang]
  if (g.oigo.test(plano)) return { t: 'oigo' }
  if (g.deshace.test(plano)) return { t: 'deshace' }
  if (g.animo.test(plano)) return { t: 'animo' }
  if (g.demo.test(plano)) return { t: 'demo' }
  if (g.minombre.test(plano)) return { t: 'nombre' }
  const n = plano.match(g.nombre)
  if (n) return { t: 'nombre', nombre: n[1] }
  if (g.conocean.test(plano)) return { t: 'conocean' }
  if (g.volumen.test(plano)) return { t: 'volumen' }
  for (const [rx, de] of g.define) if (rx.test(plano) && plano.split(' ').length < 9) return { t: 'define', de }
  const i = plano.match(g.idioma)
  if (i && (i[1] || /idioma|language/.test(plano))) return { t: 'idioma', ...(LENGUA[i[1] ?? ''] ? { a: LENGUA[i[1]!] } : {}) }
  const z = plano.match(g.zona)
  if (z) {
    const c = CIUDADES.find(([rx]) => rx.test(z[1]))
    if (c) return { t: 'zona', tz: c[1], lugar: c[2] || z[1].match(c[0])![0].replace(/(?:^|\s)\p{L}/gu, (x) => x.toUpperCase()) }
  }
  for (const t of ['faltan', 'cae'] as const) {
    const m = plano.match(g[t]), f = m && fechaDe(m[1], lang, ahora)
    if (f) return { t, fecha: f }
  }
  return null
}
export const bien = (plano: string, lang: 'es' | 'en') => R[lang].bien.test(plano)

/** quiere algo de OCEAN. `cotiza`: la frase también pide una cotización; ahí solo cuenta si es para su propio negocio */
export function interes(plano: string, lang: 'es' | 'en', cotiza: boolean): Charla | null {
  const g = R[lang]
  if (g.conUstedes.test(plano) || g.trabajan.test(plano)) return { t: 'interes' }
  if (cotiza) return g.cosas.test(plano) && g.paraMi.test(plano) ? { t: 'interes' } : null
  if (/\bgadget\b/.test(plano) && !g.lo.test(plano)) return null
  if (g.cuesta.test(plano)) return { t: 'interes', pregunta: true }
  return g.quiere.test(plano) ? { t: 'interes' } : g.tengo.test(plano) ? { t: 'interes', negocio: true } : null
}
/** «lo quiero», «me interesa»: habla del gadget */
export const loQuiere = (plano: string, lang: 'es' | 'en') => R[lang].lo.test(plano)
export const deOcean = (plano: string, lang: 'es' | 'en') => R[lang].cosas.test(plano)
/** lo último, cuando ya se sabe que no era una orden */
export function queja(plano: string, lang: 'es' | 'en'): Charla | null {
  const g = R[lang]
  return g.perdon.test(plano) ? { t: 'perdon' } : g.chiste.test(plano) ? { t: 'chiste' } : g.bien.test(plano) ? { t: 'animo' } : null
}

/** una palabra suelta, como quien toca a ver qué pasa. `si`: lo que se entiende con ella */
export type Suelta = 'nota' | 'cuenta' | 'oigo' | 'presencia' | 'mando' | 'ocean' | 'quien' | 'repite' | 'ayuda' | 'inicio' | 'cita' | 'tarea'
const SUELTAS: Record<'es' | 'en', [RegExp, Suelta][]> = {
  es: [
    [/^(?:(?:un[ao]s?|l[ao]s?|mis?|toma\w*|quiero|necesito|hacer|haz|anota\w*|apunta\w*|escrib\w*|dictar\w*|agreg\w*|algo)\s+)*(?:notas?|apuntes?|dictado|dictar\w*|anotar|apuntar|anota|apunta|(?:anotar|apuntar|escribir) (?:algo|una cosa))(?:\s+rapid[ao])?$/, 'nota'],
    [/^(?:(?:la|una?|unas|quiero|hacer|haz\w*|necesito|saca\w*|abre)\s+)*(?:calculadora|cuentas?|calcul\w*|sumas?|sumar|restar|multiplicar|dividir|matematicas|operacion(?:es)?)$/, 'cuenta'],
    [/^(?:quiero\s+)?(?:(?:hacer|tener|poner|programar|crear|una?|la|mi)\s+)+(?:citas?|reunion(?:es)?|llamadas?|visitas?|calendario|agenda)$/, 'cita'],
    [/^(?:quiero\s+)?(?:(?:hacer|tener|poner|crear|una?|la|mi)\s+)+(?:tareas?|recordatorios?|lista|pendientes?)$/, 'tarea'],
    [/^(?:(?:la|mi|tu|el|por|con)\s+)*(?:voz|microfono|audio|hablar\w*|habla|hablame|escucha\w*|oye|oiga|m+|aja+|e+h*|a+h*|o+h*|a ver|espera\w*|aguanta|(?:dame |deme )?un (?:momento|segundo|minuto|momentico|segundito|minutico)|ya voy|permiteme|hey|ey|test|si+ si+)$/, 'oigo'],
    [/^(?:(?:la|una|marcar|registrar|quiero)\s+)*(?:presencia|asistencia|nfc|tarjetas?|puerta)$/, 'presencia'],
    [/^(?:el\s+)?(?:mando|centro|tablero|panel)$/, 'mando'],
    [/^(?:la empresa\s+)?ocean(?: industries)?$/, 'ocean'],
    [/^(?:(?:el|ocean|este|un)\s+)*(?:gadget|aparato|prototipo|dispositivo)$/, 'quien'],
    [/^(?:que|como|perdon|disculpa|como asi|que que|que fue|mande|que paso)$/, 'repite'],
    [/^(?:(?:no se|y|ahora|entonces|bueno|ok|pues)\s+)*(?:ayud\w*(?: (?:me|por favor))?|no (?:te )?entiendo(?: nada)?|explic\w*(?: (?:como|que|bien|eso|esto|mas))*|que (?:hago|digo|pido|sigue|mas|se dice|te digo|te pido|hago (?:ahora|aqui|yo))|(?:y )?ahora(?: que)?|(?:alguna )?otra cosa|(?:algo|que) (?:mas|diferente)|siguiente|sigue|continua\w*|empe(?:zar|cemos)|empieza|inicia|iniciar|comen(?:zar|cemos)|comienza|vamos|dale pues|prueba|funciones|comandos|instrucciones|manual|tutorial|no se(?: que (?:decir\w*|hacer|pedir\w*|preguntar\w*))?)$/, 'ayuda'],
    [/^(?:quiero\s+)?(?:salir|cerrar|cierra|cierrate|terminar|termina|fin|principio|portada|casa)$/, 'inicio'],
  ],
  en: [
    [/^(?:(?:an?|the|my|some|i|want|need|to|take|make|write|new|add|quick)\s+)*(?:notes?|dictation|dictate|write (?:something|this) down|jot (?:something|this) down)$/, 'nota'],
    [/^(?:(?:an?|the|my|some|i|want|need|to|do|open)\s+)*(?:calculator|calculate|math|sums?|calculations?)$/, 'cuenta'],
    [/^(?:(?:an?|the|my|i|want|need|to|have|make|set up|create)\s+)+(?:appointments?|meetings?|calls?|visits?|calendar)$/, 'cita'],
    [/^(?:(?:an?|the|my|i|want|need|to|make|create|add)\s+)+(?:tasks?|reminders?|to ?do(?: list)?|list)$/, 'tarea'],
    [/^(?:(?:the|my|your|by)\s+)*(?:voice|microphone|mic|talk|speak|listen|hm+|uh+(?: huh)?|um+|e+h+|a+h+|o+h+|let'?s see|wait|hold on|(?:just )?(?:a|one) (?:second|moment|minute|sec)|hey|test)$/, 'oigo'],
    [/^(?:presence|attendance|check ?in|nfc|cards?|door)$/, 'presencia'],
    [/^(?:the\s+)?(?:control|dashboard|panel)$/, 'mando'],
    [/^ocean(?: industries)?$/, 'ocean'],
    [/^(?:(?:the|ocean|this)\s+)*(?:gadget|device|prototype)$/, 'quien'],
    [/^(?:what|huh|sorry|excuse me|pardon|how|what happened)$/, 'repite'],
    [/^(?:(?:so|and|ok|now|then|well)\s+)*(?:help(?: me)?(?: out)?|i (?:don'?t|do not) (?:understand|get it|know)(?: (?:what to (?:say|do|ask)|it|this))?|explain(?: (?:it|this|that|how|more))*|what (?:now|next|else|do i (?:do|say))(?: now)?|now|(?:something|anything) else|next|continue|go on|start|begin|let'?s (?:go|start)|features|commands|instructions|tutorial)$/, 'ayuda'],
    [/^(?:i want to\s+)?(?:quit|close|end|finish|leave|start page)$/, 'inicio'],
  ],
}
export const suelta = (plano: string, lang: 'es' | 'en'): Suelta | null => SUELTAS[lang].find(([rx]) => rx.test(plano))?.[1] ?? null

export function cortaZh(t: string): Charla | null {
  if (/^(?:喂|你好)?(?:你)?(?:听得到|能听到|听得见|能听见|在听)(?:我)?(?:吗|么)?$|^(?:你)?在吗$|^喂+$|^测试(?:一下|一二三)?$|^一二三$/.test(t)) return { t: 'oigo' }
  if (/^(?:撤销|撤回|恢复(?:原样)?|改回(?:去|来)|不是这样|不对|错了|我(?:没|不是)(?:说|这么说|要)?(?:这个|那个)?|搞错了|弄错了)$/.test(t)) return { t: 'deshace' }
  if (/^(?:你好[,，]?)?(?:你)?(?:好吗|怎么样|最近好吗|还好吗)$/.test(t)) return { t: 'animo' }
  if (/^(?:你)?(?:会|能|可以)?(?:说|讲|用|换成|切换到|改成)(英语|英文|西班牙语|西语|中文|汉语)(?:吗|回答)?$/.test(t)) return { t: 'idioma', a: /英/.test(t) ? 'en' : /西/.test(t) ? 'es' : 'zh' }
  return null
}
export const interesZh = (t: string): Charla | null =>
  /多少钱|价格|费用|收费/.test(t) && /网站|软件|应用|小程序|系统|自动化|智能体|机器人|app/.test(t)
    ? { t: 'interes', pregunta: true }
    : /(?:想要|需要|想做|要做|帮我(?:做|开发)|感兴趣|找人做).*(?:网站|软件|应用|小程序|系统|自动化|智能体|机器人|app|ai)|(?:跟|和|与)你们(?:合作|做)|(?:找|请)你们做/.test(t)
      ? { t: 'interes' }
      : /^(?:我|我们)(?:有|开了?|经营)(?:一)?(?:家|个)?.{0,6}(?:店|公司|餐厅|诊所|酒店|工厂|企业|饭馆)$/.test(t)
        ? { t: 'interes', negocio: true }
        : null
export const quejaZh = (t: string): Charla | null => (/没用|不好用|坏了|听不懂|不明白我|太笨|好笨/.test(t) ? { t: 'perdon' } : /笑话/.test(t) ? { t: 'chiste' } : null)
