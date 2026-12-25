/**
 * Lo que entiende el Ocean Gadget de la web: convierte una frase dicha o escrita en una orden. Corre en el navegador, sin red
 * ni servicio de por medio, así que contesta al instante y no cuesta por uso. Trabaja en español, inglés y chino, y usa lo que
 * está en pantalla: después de cotizar, «mejor 30» cambia la cantidad y «ponle 10 % de descuento» cambia el total.
 *
 * No adivina: si no está seguro devuelve `nose`, y el gadget dice qué sí sabe hacer. Los casos están en
 * qa/gadget-entiende.test.mjs; una frase que falle en la vida real se agrega allá primero.
 */
import { cuando, duracion, type Cuando } from './fechas.ts'
import { llano, numeros, type Idioma, type Num } from './numeros.ts'

export type { Idioma } from './numeros.ts'
export type Moneda = 'COP' | 'USD'
export interface Renglon {
  que: string
  cantidad: number
  /** 0 si todavía no lo ha dicho */
  precio: number
}
export type Cosa = 'cotizacion' | 'cita' | 'tareas' | 'tiempo' | 'nota' | 'llegada' | 'inicio'
export interface Contexto {
  vista?: Cosa
  /** lo que el gadget acaba de preguntar */
  falta?: 'renglones' | 'precio' | 'cuando' | 'tarea' | 'tiempo'
  renglon?: Renglon
  moneda?: Moneda
}
export type Orden =
  | { t: 'cotizar'; renglones: Renglon[]; cliente?: string; moneda?: Moneda; desc?: number; iva?: number }
  | { t: 'ajustar'; cantidad?: number; precio?: number; agrega?: Renglon[]; quita?: number | string; cliente?: string; desc?: number; iva?: number; moneda?: Moneda }
  | { t: 'cita'; tipo?: string; con?: string; motivo?: string; cuando?: Cuando; min?: number }
  | { t: 'mover'; cuando?: Cuando; con?: string; min?: number }
  | { t: 'tarea'; que: string; cuando?: Cuando }
  | { t: 'lista'; de: 'todo' | 'tareas' | 'citas' | 'cotizaciones' }
  | { t: 'hecha' | 'quitar'; n?: number; que?: string; cosa?: 'cita' | 'cotizacion' | 'tiempo' }
  /** algo que saldría de la web (llamar, escribir): aquí no se hace, se ofrece guardarlo como tarea */
  | { t: 'afuera'; que: string }
  | { t: 'tiempo'; seg: number; nombre?: string }
  | { t: 'alargar'; seg: number }
  | { t: 'nota'; texto?: string }
  | { t: 'calculo'; valor: number; expresion: string }
  | { t: 'sonido'; si: boolean }
  | { t: 'pausa' | 'sigue' | 'resta' | 'llegada' | 'salida' | 'hora' | 'fecha' | 'ayuda' | 'quien' | 'ocean' | 'precio' | 'persona' | 'clima' | 'si' | 'no' | 'inicio' | 'borrar' | 'repite' | 'saludo' | 'gracias' | 'adios' | 'nose' }

/** las palabras de cada idioma; la forma de leerlas es una sola */
const R = {
  es: {
    cotiza: /(?:\b(?:haz|hag|hac|prepar|arm|cre[ae]|gener|mand|envi|sac|dame|quiero|necesito|quisiera|ponme)\w*\s+)?(?:(?:me|una?|la|el|otr[ao]|est[ae]|nuev[ao]|que)\s+)*\b(?:[ck]oti[zsc]|presupuest|proforma)\w*/,
    relleno: /^(?:(?:hola|oye|hey|ok|buen[ao]s?(?: dias?| tardes?| noches?)?|listo|entonces|por favor|porfa|quiero|quisiera|necesito|me|puedes|podrias|dame|ponme|hazme|ayudame a?|que|vend\w*|compr\w*|cobr\w*|cuanto|sale[n]?|cuestan?|valen?|son|serian|seria|para|de|por|con|a|en|y|tambien|ademas)\b[\s,]*)+/,
    aPrecio: /(?:^|\s)(?:a|por|x|valen?|cuestan?|precio(?: de)?|a razon de|cada un[oa] a|sale[n]? a)\s*$/,
    dePrecio: /(?:^|\s)(?:de|en)\s*$/,
    trasPrecio: /^\s*(?:pesos|dolar(?:es)?|usd|cop|lucas)?(?:\s*(?:colombianos|americanos))?\s*(?:,?\s*(?:cada un[oa]|c\/u|por unidad|la unidad|por persona|unidad))?/,
    esPrecio: /^\s*(?:pesos|dolar|usd|cop|cada un[oa]|c\/u|la unidad|por unidad)\b/,
    porHora: /^\s*(?:pesos|dolar(?:es)?|usd|cop)?\s*(?:la|por|cada|el|al)\s+(hora|dia|mes|metro|noche|semana)\b/,
    unidades: /\b(\d+|[a-z]+)\s+(horas|dias|meses|metros|noches|semanas)\b/,
    sigue: /^\s*(?:,|;|\+|y|e|mas|tambien|ademas|junto con|con)\s+/,
    cliente: /(?:\bpara|\ba nombre de|\bcliente:?)\s+(?:(?:el|la|mi) cliente\s+|la empresa\s+|la compania\s+)?([^,;.\u0001]+)/,
    cola: /\s*\b(?:por favor|porfa|gracias|de una|ya|del?|con|una?|y|a|al|por|el|la|para)\s*$/,
    articulo: /^(?:el|la|los|las|un|una|unos|unas)\s+/,
    dolar: /\bdolar|\busd\b|us ?\$|u\$s/,
    peso: /\bpesos?\b|\bcop\b|\blucas\b/,
    descuento: /(?:\b(?:con|menos|aplica\w*|ponle|dale|hazle|y)\s+)*(?:un\s+|el\s+)?(@)\s*(?:%|por ciento)\s*(?:de\s+)?(?:descuento|dcto|rebaja)|\bdescuento\s+(?:del?\s+)?(@)\s*(?:%|por ciento)/,
    sinDescuento: /\b(?:sin|quita\w*\s+el)\s+descuento/,
    iva: /(?:\b(?:mas|con|incluye|agrega\w*|suma\w*|ponle|y)\s+|\+\s*)+(?:el\s+)?(?:iva|impuestos?)\b(?:\s*(?:del?|al)?\s*(@)\s*(?:%|por ciento))?|(@)\s*(?:%|por ciento)\s*(?:de\s+)?(?:iva|impuestos?)\b/,
    sinIva: /\b(?:sin|quita\w*\s+el)\s+(?:iva|impuestos?)\b/,
    ivaBase: 19,
    agrega: /^(?:y\s+|si\s*,?\s*)?(?:agreg|anad|sum|inclu|pon|met|tambien|ademas|mas|y\b)\w*\s+/,
    quita: /\b(?:quit|sac|borr|elimin)\w*\s+(?:(?:el|la|los|las)\s+)?(.+)$/,
    cantidad: /\b(?:cantidad|unidades|que sean|sean|son|mejor|cambia\w*|ponle|pon|dejal[oa]\w*|sub[ei]\w*|baj[ae]\w*|solo)\b/,
    precio: /\bprecio\b|\bcada un[oa]\b|\bc\/u\b|\bpesos\b|\bdolar/,

    cita: /\b(a[gj]end\w*|citas?|reuni\w*|reunir\w*|program[ae]\w*|apart[ae]\w*|reserv\w*|cuadr[ae]\w*|encuentro|visita\w*|videollamada|junta|llamada)\b/,
    citaTipo: /\b(cita|reunion|encuentro|visita|videollamada|junta|llamada|reserva)\b/,
    con: /\bcon\s+((?:(?:el|la|los|las|mi)\s+)?[^,;.]+?)(?=$|[,;.]|\s{2,}|\s+(?:para|por|sobre|a las?|en|el|y que)\b)/,
    motivo: /\b(?:para|sobre|por|acerca de)\s+(?!\s)([^,;.]+?)(?=$|[,;.]|\s{2,})/,
    citaVerbos: /\b(?:a[gj]end\w*|program\w*|apart\w*|cuadr\w*|reserv\w*|reunir\w*|tengo|hay|tenemos|anot\w*|apunt\w*|agreg\w*|pon\w*|crea\w*|haz\w*|quiero|necesito|me|una?|la|el|mi|nueva|favor|por)\b/g,
    dura: /\b(?:de|por|durante)\s+(?=(?:una?|media|\d|dos|tres|quince|veinte|treinta|cuarenta|noventa)\b[^,;]*?(?:hora|minuto))/,

    tarea: /\b(?:recuerda ?me|recordar\w*|recuerdame|recuerdeme|que no se me olvide|no (?:me )?dejes olvidar|no olvidar|(?:agreg|anad|cre|pon|anot|apunt|nuev|guard)\w*\s+(?:(?:una|otra|la|nueva|esta|como|a la lista|a mis tareas|en la lista)\s+)*(?:tareas?|pendientes?)|(?:agreg|anad|pon|anot|apunt)\w*\s+(?:a la lista|a mis tareas|en la lista)|nueva tarea|tarea|anota|anotame|apunta|apuntame|tengo que|hay que|debo)\b\s*[:,]?\s*(?:que\s+(?=(?:tengo|debo|hay)))?/,
    alarma: /\b(?:alarma|despiert\w*|avisa\w*|alertame)\b/,
    nota: /\b(?:tom[ae]\w*\s+(?:una\s+)?nota|toma apuntes|nueva nota|(?:escrib|guard|grab|cre|hac|haz)\w*\s+(?:una\s+|la\s+)?(?:nota|acta|minuta|reunion)|(?:empez|empiez|inici|comenz|comienz)\w*\s+(?:la\s+|una\s+)?reunion|dict\w+|acta|minuta|(?:anota|apunta)\s+que)\b\s*(?:(?:de|para|en)\s+(?:la|una|esta|mi)\s+reunion)?\s*[:,]?\s*(?:que\s+)?/,
    lista: /\bque (?:mas )?(?:tengo|hay|queda|falta|sigue|me falta|me queda)\b|\bpendientes?\b|\bmis (?:tareas|citas|cotizaciones)\b|\blista de\b|\bresumen\b|\bcomo va\b|\bmi (?:agenda|dia|lista)\b|\bmuestra\w*\s+(?:las|mis|la|los)\b|\b(?:que|cuant[ao]s) (?:tareas|citas|cotizaciones|pendientes)\b|\bcuanto (?:llevo|he|hemos|va)\b/,
    deTareas: /\btareas?\b|\blista\b/,
    deCitas: /\bcitas?\b|\bagenda\b|\breuniones\b/,
    deCotizaciones: /\bcotiza(?:ciones|do|da)\b/,
    hecha: /\b(?:marc[ao]\w*|tach[ae]\w*|complet\w*|termin\w*|ya (?:la |lo |le )?(?:hice|llame|envie|esta|quedo|termine|compre|pague|mande)|hech[ao])\b/,
    quitar: /\b(?:borr|elimin|quit|cancel)\w*\b/,
    todo: /\b(?:todo|todas?|todos)\b/,
    ordinal: ['primer[ao]?', 'segund[ao]', 'tercer[ao]?', 'cuart[ao]', 'quint[ao]', 'sext[ao]'],
    ultima: /\bultim[ao]\b/,
    tareaRuido: /\b(?:marc\w*|tach\w*|complet\w*|termin\w*|borr\w*|elimin\w*|quit\w*|cancel\w*|como|hech[ao]|list[ao]|la|el|las|los|de|tarea|pendiente|numero|cita|ya|lo|le|hice|esta|quedo)\b/g,

    tiempo: /\b(?:temporizador|cronometr\w*|cuent\w*(?: regresiva| atras)?|avisa\w*|despiert\w*|alarma|enfoque|concentr\w*|pomodoro|timer|conteo|pon\w*)\b/,
    pomodoro: /\b(?:pomodoro|enfoque|modo concentra\w*)\b/,
    nombreTiempo: /\b(?:para|de)\s+([a-z].+)$/,
    alargar: /\b(?:agreg|anad|sum|dame|pon|mas|otros?|extiend)\w*\b/,
    pausa: /\b(?:paus\w*|deten\w*|para|espera)\b/,
    sigue_: /\b(?:sigue|continua\w*|reanud\w*|dale|segui\w*)\b/,

    llegada: /\b(?:ya )?llegue\b|\bacabo de llegar\b|\b(?:registr|marc|anot)\w*\s+(?:mi\s+|la\s+|una\s+)?(?:llegada|entrada)\b|^(?:mi\s+)?(?:llegada|entrada)$|\bcheck ?in\b|\bya estoy en\b/,
    salida: /\b(?:registr|marc|anot)\w*\s+(?:mi\s+|la\s+|una\s+)?salida\b|^(?:mi\s+)?salida$|\bcheck ?out\b|^(?:ya )?me voy\b/,

    calcula: /\b(?:cuanto (?:es|son|da|seria|suma)|calcula\w*|suma\w*|resta\w*|multiplica\w*|divide\w*)\b/,
    opera: [[/\bmultiplicado por\b|\bpor\b|\bveces\b|×|\bx\b/g, '*'], [/\bdividid[oa]\s+(?:por|entre|en)\b|\bentre\b|\bsobre\b|÷/g, '/'], [/\bmas\b/g, '+'], [/\bmenos\b/g, '-']] as [RegExp, string][],
    porciento: /(@)\s*(?:%|por ciento)\s*(?:de|del)\s*(?:\$\s*)?(@)/,
    fraccion: [[/\bla mitad de\s*(?:\$\s*)?(@)/, 0.5], [/\bel doble de\s*(?:\$\s*)?(@)/, 2], [/\bel triple de\s*(?:\$\s*)?(@)/, 3], [/\bla (?:tercera parte|tercio) de\s*(?:\$\s*)?(@)/, 1 / 3], [/\bun tercio de\s*(?:\$\s*)?(@)/, 1 / 3], [/\bun cuarto de\s*(?:\$\s*)?(@)/, 0.25]] as [RegExp, number][],

    hora: /\bque horas? (?:es|son|tienes)\b|\bdime la hora\b|^la hora$/,
    fecha: /\bque (?:dia|fecha) (?:es|estamos|tenemos)\b|\ba (?:como|cuanto) estamos\b|\bla fecha\b/,
    ayuda: /\bque (?:mas )?(?:puedes|sabes|haces|se puede|puedo)\b|\bayuda\b|\bcomo (?:funcionas?|te uso|se usa)\b|\bpara que sirves?\b|\bopciones\b|\bejemplos?\b|\bque te (?:digo|pido|puedo)\b/,
    quien: /\bquien eres\b|\bcomo te llamas\b|\bque eres\b|\bpresentate\b|\beres (?:una |un )?(?:ia|robot|inteligencia|persona|real)\b|\btu nombre\b|^(?:tu )?eres\b|\bque es (?:esto|este|el gadget|el ocean gadget)\b/,
    ocean: /\b(?:que (?:es|hace|hacen|ofrece)|quien(?:es)? (?:es|son)|habla\w* de|sobre)\b.*\bocean\b|\bque hacen ustedes\b|\bque servicios\b|\bquien te (?:hizo|creo|invento|construyo)\b/,
    precioDe: /\b(?:cuanto (?:cuesta|vale|sale|cobran|cuestan)|que precio|precios?|comprar\w*|donde (?:lo |te )?(?:compro|venden|consigo)|esta a la venta|ya se vende|tarifas?)\b/,
    persona: /\b(?:hablar con|comunica\w* con|pasa\w* con|contactar\w*|contacto|llamame|me llam(?:as|an|en)|me pueden? llamar|un asesor|una persona|un humano|whatsapp|soporte|servicio al cliente|hablar con alguien)\b/,
    afuera: /^(?:(?:por favor|porfa|puedes|podrias|me|le|ok|oye)\s+)*(?:llam(?:a|ar|ale|arle|emos)\s+(?:a|al)\s+(?!un asesor|una persona|alguien)|marca(?:le|r)?\s+(?:a|al)\s+(?!la|como)|(?:envi|mand|escrib|contest|respond)\w*\s+(?:(?:un|una|el|la|este|ese)\s+)?(?:correo|mail|email|mensaje|whatsapp|sms|audio|nota de voz)\b|(?:escrib|respond|contest)\w*\s+(?:a|al)\s+)/,
    casa: /\b(?:prend|apag|enciend|sub|baj|abr|cierr)\w*\s+(?:la|las|el|los)\s+(?:luz|luces|aire|puerta|tv|televisor|persianas?)\b/,
    clima: /\b(?:clima|llover|lluvia|temperatura|pronostico|noticias|musica|cancion|chiste)\b/,

    si: /^(?:(?:pues|ah|y)\s+)?(?:si+|sip|claro|dale|listo|ok|okay|okey|oki|hagale|de una|de acuerdo|perfecto|perfecta|correcto|exacto|confirm\w*|aprueb\w*|aprobad[ao]|apruebo|acept\w*|adelante|eso es|esta bien|me sirve|guarda\w*|agenda\w*|vale|bueno|hazlo|mandal[ao]|envial[ao]|asi esta bien|me gusta|excelente|genial|por supuesto)\b/,
    no: /^(?:no\b|nop\b|cancel\w*|olvida\w*|dejal[ao]\w*|mejor no|negativ\w*|rechaz\w*|descart\w*|detente|alto|stop|para ya|ya no|nada)/,
    inicio: /^(?:(?:ve|vuelve|volver|ir|regresa\w*|llevame)\s+(?:a|al)?\s*(?:la\s+)?)?(?:inicio|atras|centro de mando|menu|pantalla principal|volver|salir|vuelve|regresa)$/,
    borrar: /\b(?:borr|elimin|limpi|reinici)\w*\s+(?:absolutamente\s+)?(?:todo|la memoria|los datos|mis datos)\b|\bempez\w+ de (?:nuevo|cero)\b/,
    repite: /\b(?:repite\w*|repetir|otra vez|no (?:te )?(?:oi|escuche|entendi)|que dijiste|como dijiste)\b/,
    callar: /\b(?:silencio|callate|sin (?:sonido|voz)|no hables|apaga (?:el sonido|la voz)|quita (?:el sonido|la voz)|mudo)\b/,
    hablar: /\b(?:activa|prende|enciende|pon) (?:el sonido|la voz)\b|\bmas (?:duro|alto|fuerte)\b|\bno te (?:oigo|escucho)\b|\bsub\w* el volumen\b|\bhabla\s*(?:en voz alta|me)?$|\bcon (?:sonido|voz)\b/,
    saludo: /^(?:hola|buen[ao]s?(?:\s+(?:dias?|tardes?|noches?))?|que mas|que hubo|quiubo|hey|hello|hi|saludos|como estas|que tal)\b/,
    gracias: /\b(?:gracias|muy amable|te agradezco)\b/,
    adios: /^(?:chao|adios|hasta (?:luego|manana|pronto)|nos vemos|bye)\b/,
  },
  en: {
    cotiza: /(?:\b(?:make|prepare|create|build|draft|send|get|give|write|do|need|want|generate|put together)\s+(?:me\s+|up\s+)?)?(?:(?:a|an|the|new|another|me)\s+)*\b(?:quot(?:e|ation|es|ing)|estimate|price out)\b/,
    relleno: /^(?:(?:hi|hey|hello|ok|okay|please|so|i|i'd|id|like|want|need|to|can|could|you|give|get|me|sell|buy|charge|for|of|with|at|and|also|plus|add|it's|its|a price on)\b[\s,]*)+/,
    aPrecio: /(?:^|\s)(?:at|for|@|x|costs?|costing|priced at|price(?: of)?|worth|each at)\s*$/,
    dePrecio: /(?:^|\s)(?:of|in)\s*$/,
    trasPrecio: /^\s*(?:dollars?|bucks|usd|pesos|cop)?\s*(?:,?\s*(?:each|apiece|a piece|per (?:unit|piece|item|person)|a unit))?/,
    esPrecio: /^\s*(?:dollars?|bucks|usd|pesos|cop|each|apiece|per (?:unit|piece))\b/,
    porHora: /^\s*(?:dollars?|bucks|usd|pesos|cop)?\s*(?:an|a|per|each)\s+(hour|day|month|night|week|foot|meter)\b/,
    unidades: /\b(\d+|[a-z]+)\s+(hours|days|months|nights|weeks|feet|meters)\b/,
    sigue: /^\s*(?:,|;|\+|&|and|plus|also|with|along with)\s+/,
    cliente: /(?:\bfor|\bto|\bclient:?|\bcustomer:?)\s+(?:the client\s+|my client\s+|our client\s+)?([^,;.\u0001]+)/,
    cola: /\s*\b(?:please|thanks|thank you|now|of|with|an?|and|for|at|the|to)\s*$/,
    articulo: /^(?:the|a|an|some)\s+/,
    dolar: /\bdollars?|\bbucks\b|\busd\b|\$/,
    peso: /\bpesos?\b|\bcop\b/,
    descuento: /(?:\b(?:with|minus|less|apply|give(?: them| it)?|take|and|add)\s+)*(?:a\s+|an\s+)?(@)\s*(?:%|percent)\s*(?:off|discount)|\bdiscount\s+(?:of\s+)?(@)\s*(?:%|percent)/,
    sinDescuento: /\b(?:no|without(?: the| a)?|remove the)\s+discount/,
    iva: /(?:\b(?:plus|with|add|include|and)\s+|\+\s*)+(?:the\s+)?(?:(@)\s*(?:%|percent)\s*(?:of\s+)?)?(?:sales\s+)?tax\b(?:\s*(?:of|at)?\s*(@)\s*(?:%|percent))?|(@)\s*(?:%|percent)\s*(?:sales\s+)?tax\b/,
    sinIva: /\b(?:no|without(?: the)?|remove the)\s+(?:sales\s+)?tax\b/,
    ivaBase: 7,
    agrega: /^(?:and\s+|yes\s*,?\s*)?(?:add|include|put|also|plus|and)\s+/,
    quita: /\b(?:remove|delete|drop|take off|take out)\s+(?:the\s+)?(.+)$/,
    cantidad: /\b(?:quantity|units|make it|make that|instead|change(?: it)?(?: to)?|only|just|set it)\b/,
    precio: /\bprice\b|\beach\b|\bapiece\b|\bper unit\b|\bdollars?\b|\$/,

    cita: /\b(schedule\w*|appointment|meet(?:ing)?|book\w*|calendar|call with|visit|set up|arrange|video call|demo with|lunch|dinner|reserve\w*)\b/,
    citaTipo: /\b(appointment|meeting|visit|video call|call|demo|lunch|dinner)\b/,
    con: /\bwith\s+((?:(?:the|my)\s+)?[^,;.]+?)(?=$|[,;.]|\s{2,}|\s+(?:to|about|for|on|at|in|regarding)\b)/,
    motivo: /\b(?:about|to|for|regarding)\s+(?!\s)([^,;.]+?)(?=$|[,;.]|\s{2,})/,
    citaVerbos: /\b(?:schedule\w*|book\w*|set|up|arrange|create|make|put|add|reserve\w*|please|can|you|i|i've|got|have|need|want|meet|me|a|an|the|my|new|on|calendar|to)\b/g,
    dura: /\b(?:for|lasting)\s+(?=(?:an?|half|\d|one|two|three|fifteen|twenty|thirty|forty|ninety)\b[^,;]*?(?:hour|minute|min))/,

    tarea: /\b(?:remind me(?: to)?|don'?t (?:let me )?forget(?: to)?|(?:add|create|make|new|save)\s+(?:(?:a|another|the|this|new|to my list|to the list|as a)\s+)*(?:task|to-?do|reminder)|add to (?:my|the) list|task|to-?do|i (?:have|need) to|i must|write down|jot down)\b\s*[:,]?\s*(?:to\s+)?/,
    alarma: /\b(?:alarm|wake me|alert me|let me know|notify me|ping me)\b/,
    nota: /\b(?:take (?:a |some )?notes?|new note|(?:write|save|record|start|make)\s+(?:a\s+|the\s+)?(?:note|minutes|meeting)|dictat\w+|meeting minutes|(?:take|write|start|keep)\s+(?:the\s+)?minutes|note that|note:)\b\s*(?:(?:of|for|in)\s+(?:the|a|this|my)\s+meeting)?\s*[:,]?\s*(?:that\s+)?/,
    lista: /\bhow many (?:tasks|quotes|appointments)\b|\bwhat(?:'s| is| do i have| have i got| else)?\b.*\b(?:pending|left|to do|on my|next|today|due)\b|\bmy (?:tasks|appointments|quotes|day|agenda|list|schedule)\b|\bto-?do list\b|\bsummary\b|\bshow (?:me )?(?:my|the)\b|\bwhat do i have\b/,
    deTareas: /\btasks?\b|\blist\b|\bto-?do\b/,
    deCitas: /\bappointments?\b|\bagenda\b|\bmeetings\b|\bschedule\b|\bcalendar\b/,
    deCotizaciones: /\bquotes\b/,
    hecha: /\b(?:mark|check(?: off)?|complete\w*|finish\w*|done|did)\b/,
    quitar: /\b(?:delete|remove|cancel|erase|drop)\b/,
    todo: /\b(?:all|everything)\b/,
    ordinal: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'],
    ultima: /\blast\b/,
    tareaRuido: /\b(?:mark|check|off|complete\w*|finish\w*|done|did|i|as|the|delete|remove|cancel|erase|drop|task|one|number|appointment|is)\b/g,

    tiempo: /\b(?:timer|countdown|count down|stopwatch|alarm|focus|pomodoro|set|start|wake me|alert me|let me know|notify me)\b/,
    pomodoro: /\b(?:pomodoro|focus)\b/,
    nombreTiempo: /\b(?:for|to)\s+(?!an?\b|\d)([a-z].+)$/,
    alargar: /\b(?:add|plus|more|another|extend)\b/,
    pausa: /\b(?:pause|hold|stop|wait)\b/,
    sigue_: /\b(?:resume|continue|go on|keep going|unpause)\b/,

    llegada: /\bi(?:'m| am| just)? (?:here|arrived|in)\b|\b(?:log|register|record|mark)\s+(?:my\s+|an?\s+)?arrival\b|^(?:my\s+)?arrival$|\bcheck(?:ing)? ?(?:me )?in\b|\bclock(?:ing)? (?:me )?in\b/,
    salida: /\b(?:log|register|record|mark)\s+(?:my\s+|an?\s+)?(?:departure|exit)\b|\bcheck(?:ing)? ?(?:me )?out\b|\bclock(?:ing)? (?:me )?out\b|\bi'?m leaving\b/,

    calcula: /\b(?:how much is|what(?:'s| is)|calculate|add up|multiply|divide|subtract|compute)\b/,
    opera: [[/\bmultiplied by\b|\btimes\b|×|\bx\b/g, '*'], [/\bdivided by\b|\bover\b|÷/g, '/'], [/\bplus\b/g, '+'], [/\bminus\b/g, '-']] as [RegExp, string][],
    porciento: /(@)\s*(?:%|percent)\s*of\s*(?:\$\s*)?(@)/,
    fraccion: [[/\bhalf of\s*(?:\$\s*)?(@)/, 0.5], [/\b(?:double|twice)\s*(?:\$\s*)?(@)/, 2], [/\btriple\s*(?:\$\s*)?(@)/, 3], [/\ba third of\s*(?:\$\s*)?(@)/, 1 / 3], [/\ba quarter of\s*(?:\$\s*)?(@)/, 0.25]] as [RegExp, number][],

    hora: /\bwhat time (?:is it|do you have)\b|\btell me the time\b|^the time$|\bwhat'?s the time\b/,
    fecha: /\bwhat(?:'s| is)? (?:day|date|the date|today'?s date)\b|\btoday'?s date\b/,
    ayuda: /\bwhat (?:can|do) you do\b|\bwhat can i\b|\bhelp\b|\bhow (?:do you|does (?:this|it)|do i use)\b|\boptions\b|\bexamples?\b|\bwhat should i\b/,
    quien: /\bwho are you\b|\bwhat(?:'s| is) your name\b|\bwhat are you\b|\bintroduce yourself\b|\bare you (?:an? )?(?:ai|robot|real|human|person)\b|^are you\b|\bwhat(?:'s| is) (?:this|the gadget)\b/,
    ocean: /\b(?:what (?:is|does)|who (?:is|are)|tell me about|about)\b.*\bocean\b|\bwhat do you (?:guys )?(?:offer|sell)\b|\byour services\b|\bwho (?:made|built|created) you\b/,
    precioDe: /\b(?:how much (?:does|do|is it|are you)|what(?:'s| is) the price|pricing|prices?|buy (?:it|one|this|you)|where can i (?:buy|get)|for sale|cost)\b/,
    persona: /\b(?:(?:talk|speak) (?:to|with)|contact(?: you| ocean)?|call me|a human|a person|an agent|whatsapp|support|customer service|someone real)\b/,
    afuera: /^(?:(?:please|can you|could you|ok|hey)\s+)*(?:(?:call|phone|ring|text|email|message|whatsapp)\s+(?!me\b|you\b|with\b|a person|someone|an agent)\S+|(?:send|write)\s+(?:an?\s+|the\s+|this\s+)?(?:email|message|text|whatsapp|sms)\b)/,
    casa: /\bturn (?:on|off) the (?:lights?|ac|tv|heating)\b/,
    clima: /\b(?:weather|rain|temperature|forecast|news|music|song|joke)\b/,

    si: /^(?:(?:oh|well|and)\s+)?(?:yes|yeah|yep|yup|sure|ok|okay|go ahead|do it|perfect|correct|exactly|confirm\w*|approve\w*|accept\w*|sounds good|looks good|that works|right|great|save it|book it|send it|of course|please do|absolutely)\b/,
    no: /^(?:no\b|nope\b|cancel\w*|never ?mind|forget it|leave it|reject\w*|discard\w*|stop\b|don'?t\b|nothing)/,
    inicio: /^(?:(?:go|take me|back)\s+(?:to\s+)?(?:the\s+)?)?(?:home|back|main screen|command center|menu|start screen|go back|exit)$/,
    borrar: /\b(?:erase|delete|clear|wipe|reset)\s+(?:everything|all(?: of it| my data)?|my data|memory)\b|\bstart over\b/,
    repite: /\b(?:repeat|say (?:that|it) again|again please|what did you say|come again|pardon|didn'?t (?:hear|catch|get) (?:you|that))\b/,
    callar: /\b(?:mute|be quiet|silence|no sound|stop talking|turn off (?:the )?(?:sound|voice))\b/,
    hablar: /\b(?:unmute|turn on (?:the )?(?:sound|voice)|speak (?:up|louder)|louder|talk to me|with (?:sound|voice))\b/,
    saludo: /^(?:hi|hello|hey|good (?:morning|afternoon|evening)|what'?s up|how are you|howdy|hola)\b/,
    gracias: /\b(?:thanks|thank you|appreciate it)\b/,
    adios: /^(?:bye|goodbye|see you|good night|later)\b/,
  },
} as const
type Reglas = (typeof R)['es'] | (typeof R)['en']

interface Texto {
  /** como lo dijo la persona */
  o: string
  /** en llano y del mismo largo */
  t: string
  lang: Idioma
}
const borra = (s: string, i: number, j: number, con = ' ') => s.slice(0, i) + con.repeat(j - i) + s.slice(j)
const mayus = (s: string) => (s ? s[0].toLocaleUpperCase() + s.slice(1) : s)
/** el pedazo original, sin espacios de sobra ni signos en las puntas */
/** lo que dijo la persona entre i y j, sin lo que ya se borró de `t` */
const queda = (o: string, t: string, i: number, j: number) => {
  const base = llano(o)
  let r = ''
  for (let k = i; k < j; k++) r += t[k] === ' ' && /[\p{L}\d]/u.test(base[k] ?? '') ? ' ' : o[k]
  return r
}
const pule = (s: string) => s.replace(/\s+/g, ' ').replace(/^[\s,;:.¿¡"«»'-]+|[\s,;:."«»'?!¿¡-]+$/g, '')
/** cambia los números del texto por «@» para poder escribir reglas con números en palabras o en cifras */
function conArroba(t: string, lang: Idioma) {
  const ns = numeros(t, lang).filter((n) => !n.art)
  let r = '', de = 0
  const pos: { r: number; n: Num }[] = []
  for (const n of ns) {
    r += t.slice(de, n.i)
    pos.push({ r: r.length, n })
    r += '@'
    de = n.j
  }
  r += t.slice(de)
  const vuelve = (p: number) => {
    let q = p
    for (const { r: k, n } of pos) if (k < p) q += n.j - n.i - 1
    return q
  }
  /** aplica una regla con «@» y devuelve los números que cazó y el tramo en el texto de verdad */
  const caza = (rx: RegExp): { v: number[]; i: number; j: number } | null => {
    const m = r.match(rx)
    if (!m || m.index === undefined) return null
    const i = m.index, j = i + m[0].length
    return { v: pos.filter((p) => p.r >= i && p.r < j).map((p) => p.n.v), i: vuelve(i), j: vuelve(j) }
  }
  return { r, caza }
}

// ------------------------------------------------------------------------------------------------------------- cotizar
interface Venta {
  renglones: Renglon[]
  cliente?: string
  moneda?: Moneda
  desc?: number
  iva?: number
  /** lo que quedó sin usar */
  resto: string
  /** renglones con la cantidad dicha («20 camisetas a 18.500»), y no supuesta */
  dichos: number
}
/** «para pintar una casa», «for replacing a door»: dice para qué, no para quién */
const paraQue = (s: string, lang: Idioma) => (lang === 'es' ? /^\p{Ll}+(?:ar|er|ir)\b/u : /^\p{Ll}+ing\b/u).test(s)
function venta({ o, t, lang }: Texto, g: Reglas, ahora: Date): Venta {
  const nombra = (i: number, j: number) => {
    const m = t.slice(i, j).match(g.cliente)
    return Boolean(m && !paraQue(o.slice(i + m.index! + m[0].length - m[1].length, j), lang))
  }
  const v: Venta = { renglones: [], resto: '', dichos: 0 }
  if (g.sinDescuento.test(t)) v.desc = 0
  if (g.sinIva.test(t)) v.iva = 0
  // el descuento y el impuesto salen primero: sus números no son cantidades ni precios
  for (const [k, rx, base] of [['desc', g.descuento, 0], ['iva', g.iva, g.ivaBase]] as const) {
    const m = v[k] === undefined ? conArroba(t, lang).caza(rx) : null
    if (!m) continue
    v[k] = m.v[0] ?? base
    t = borra(t, m.i, m.j)
  }
  t = t.replace(g.sinDescuento, (s) => ' '.repeat(s.length)).replace(g.sinIva, (s) => ' '.repeat(s.length))
  if (g.dolar.test(t)) v.moneda = 'USD'
  else if (g.peso.test(t)) v.moneda = 'COP'

  const ns = numeros(t, lang)
  const usados: [number, number][] = []
  let desde = 0
  for (let k = 0; k < ns.length; k++) {
    const n = ns[k]
    if (n.i < desde || n.art) continue
    const antes = t.slice(desde, n.i), tras = t.slice(n.j)
    const signo = antes.match(/(?:us|u)?\s*\$\s*$/)
    const cabeza = signo ? antes.slice(0, signo.index) : antes
    const fuerte = Boolean(signo) || g.aPrecio.test(cabeza) || g.esPrecio.test(tras)
    if (!fuerte && !g.dePrecio.test(cabeza)) continue
    // ¿hay un precio más claro antes del siguiente renglón? («5 cajas de 12 a 30 mil»)
    const sig = ns.slice(k + 1).find((x) => !x.art)
    if (sig && !/[,;]/.test(t.slice(n.j, sig.i)) && !/\b(?:y|and|mas|plus)\b/.test(t.slice(n.j, sig.i)) && g.aPrecio.test(t.slice(desde, sig.i).replace(/\$\s*$/, ''))) continue
    const prep = cabeza.replace(g.aPrecio, '').replace(g.dePrecio, '')
    const fin = desde + prep.length
    // la cantidad es el primer número del tramo que tiene una palabra detrás
    const inicia = (k: number) => {
      k += t.slice(k, fin).match(/^\s*/)![0].length
      return k + (t.slice(k, fin).match(g.relleno)?.[0].length ?? 0)
    }
    const letras = (s: string) => s.replace(/[^\p{L}]/gu, '').length
    let q = ns.find((x) => x.i >= inicia(desde) && x.j <= fin && /^\s*[a-z]{2}/.test(t.slice(x.j, fin)))
    // «ladrillos, 500 a 1.200»: la cantidad va después del nombre
    const tras_ = ns.find((x) => !x.art && x.i >= desde && x.j <= fin && !t.slice(x.j, fin).trim())
    if (!fuerte && !q) continue
    let a = q ? q.j : inicia(desde), b = fin, previo = ''
    if (q) {
      const k = inicia(desde), antes_ = t.slice(k, q.i)
      // «mantenimiento de 4 aires»: lo de antes también es parte del nombre; «pintar una casa» no trae cantidad
      if (q.art && letras(antes_) > 3 && !nombra(desde, q.i)) (a = k), (q = undefined)
      else if (/\b(?:de|of)\s*$/.test(antes_) && letras(antes_) > 5 && !nombra(desde, q.i)) previo = queda(o, t, k, q.i)
    } else if (tras_ && letras(t.slice(a, tras_.i)) > 2) (q = tras_), (b = tras_.i)
    let que = pule(previo + queda(o, t, a, b)), cant = q ? q.v : 1
    que = que.replace(/^(?:de|of)\s+/i, '').replace(new RegExp(g.articulo.source, 'i'), '')
    const base = llano(que)
    if (letras(base) < 2) continue
    // «una consultoría de 3 horas a 80 dólares la hora» son 3 a 80
    const u = tras.match(g.porHora), w = u && base.match(g.unidades)
    if (u && w && cant === 1) {
      const c = numeros(w[1], lang)[0]
      if (c && w[2].startsWith(u[1].slice(0, 3))) {
        cant = c.v
        que = pule(que.slice(0, w.index)).replace(/\s+(?:de|for|of)$/i, '') || que
      }
    }
    const cola = (u ?? tras.match(g.trasPrecio))?.[0].length ?? 0
    v.renglones.push({ que: mayus(que), cantidad: Math.max(1, Math.round(cant * 100) / 100), precio: n.v })
    if (q && !q.art) v.dichos++
    usados.push([q && !previo && b === fin ? q.i : inicia(desde), n.j + cola])
    desde = n.j + cola
    desde += t.slice(desde).match(g.sigue)?.[0].length ?? 0
  }
  let resto = t
  for (const [i, j] of usados) resto = borra(resto, i, j, '\u0001')
  // «cotízale 10 camisas a 60.000 a María Gómez»: un nombre propio después del precio
  const c = resto.match(g.cliente) ?? (v.renglones.length && lang === 'es' ? [...resto.matchAll(/\u0001\s*a\s+([^,;.\u0001]+)/g)].find((m) => /\p{Lu}/u.test(o[m.index + m[0].length - m[1].length])) : null)
  if (c && c[1]) {
    const i = c.index! + c[0].length - c[1].length
    let j = i + c[1].length
    // «para mañana» no es un cliente, ni «para 20 personas»
    const f = lang !== 'zh' ? cuando(resto.slice(i, j), lang, ahora) : null
    if (f) j = i + Math.min(...f.usa.map(([x]) => x))
    for (let m; (m = resto.slice(i, j).match(g.cola)); ) j -= m[0].length
    const s = pule(o.slice(i, j)).replace(new RegExp(g.articulo.source, 'i'), '')
    if (/\p{L}{2}/u.test(s) && !/^\d/.test(s) && !paraQue(s, lang)) {
      v.cliente = mayus(s)
      resto = borra(resto, c.index!, j)
    }
  }
  v.resto = resto
  return v
}

/** «cotiza 20 camisetas» sin precio, o «hazme una cotización» a secas */
function sinPrecio({ o, lang }: Texto, resto: string, g: Reglas): Renglon[] {
  const limpio = resto.replace(/\u0001/g, ' ')
  const a = limpio.match(/^\s*/)![0].length
  const r = limpio.slice(a).match(g.relleno)?.[0].length ?? 0
  const de = a + r, n = numeros(limpio.slice(de), lang).find((x) => /^\s*\p{L}{2}/u.test(limpio.slice(de + x.j)))
  const i = de + (n ? n.j : 0)
  let j = limpio.trimEnd().length
  for (let m; j > i && (m = limpio.slice(i, j).match(g.cola)); ) j -= m[0].length
  const que = pule(queda(o, limpio, i, j)).replace(/^(?:de|of)\s+/i, '')
  return que.replace(/[^\p{L}]/gu, '').length > 2 ? [{ que: mayus(que.replace(new RegExp(g.articulo.source, 'i'), '')), cantidad: n?.v ?? 1, precio: 0 }] : []
}

// ------------------------------------------------------------------------------------------------------------ lo demás
const tapa = (s: string, usa: [number, number][]) => usa.reduce((r, [i, j]) => borra(r, i, j), s)

function cita({ o, t, lang }: Texto, g: Reglas, ahora: Date): Orden {
  let min: number | undefined, r = t
  const d = r.match(g.dura)
  if (d) {
    const x = duracion(r.slice(d.index! + d[0].length), lang)
    if (x && x.usa[0][0] < 2) {
      min = Math.round(x.seg / 60)
      r = borra(r, d.index!, d.index! + d[0].length + x.usa[0][1])
    }
  }
  const c = cuando(r, lang, ahora)
  if (c) r = tapa(r, c.usa)
  const de = (m: RegExpMatchArray | null) => {
    if (!m?.[1]) return
    const i = m.index! + m[0].indexOf(m[1])
    r = borra(r, m.index!, i + m[1].length)
    return pule(o.slice(i, i + m[1].length)) || undefined
  }
  const con = de(r.match(g.con))?.replace(new RegExp(g.articulo.source, 'i'), '')
  const tipo = r.match(g.citaTipo)
  if (tipo) r = borra(r, tipo.index!, tipo.index! + tipo[0].length)
  let motivo = de(r.match(g.motivo))
  if (!motivo) {
    // «visita técnica el jueves»: lo que sobra es el asunto
    const s = r.replace(g.citaVerbos, (x) => ' '.repeat(x.length)).replace(/\b(?:de|del|con|para|en|a|y|of|with|for|at|and)\b/g, (x) => ' '.repeat(x.length))
    const a = s.search(/\S/), b = s.trimEnd().length
    const x = a >= 0 ? pule(o.slice(a, b)) : ''
    if (x.replace(/[^\p{L}]/gu, '').length > 2) motivo = x
  }
  return { t: 'cita', ...(tipo ? { tipo: mayus(pule(o.slice(tipo.index!, tipo.index! + tipo[0].length))) } : {}), ...(con ? { con: mayus(con) } : {}), ...(motivo ? { motivo } : {}), ...(c ? { cuando: c } : {}), ...(min ? { min } : {}) }
}

function cual(t: string, g: Reglas, lang: Idioma): { n?: number; que?: string } {
  if (g.ultima.test(t)) return { n: -1 }
  const i = g.ordinal.findIndex((x) => new RegExp(`\\b${x}\\b`).test(t))
  if (i >= 0) return { n: i + 1 }
  const s = pule(t.replace(g.tareaRuido, ' '))
  const n = numeros(s, lang).find((x) => !x.art)
  if (n && s.replace(/[^a-z]/g, '').length < 3) return { n: n.v }
  return s.length > 1 ? { que: s } : {}
}

function calculo({ t, lang }: Texto, g: Reglas): Orden | null {
  const a = conArroba(t, lang)
  const fin = (valor: number, expresion: string): Orden | null => (Number.isFinite(valor) ? { t: 'calculo', valor: Math.round(valor * 1e6) / 1e6, expresion } : null)
  const p = a.caza(g.porciento)
  if (p?.v.length === 2) return fin((p.v[0] * p.v[1]) / 100, `${p.v[0]}% × ${p.v[1]}`)
  for (const [rx, k] of g.fraccion) {
    const f = a.caza(rx)
    if (f?.v.length) return fin(f.v[0] * k, `${f.v[0]} × ${Math.round(k * 100) / 100}`)
  }
  // «divide 1500 por 3», «multiply 4 by 5»: aquí «por» y «by» dependen del verbo
  const por = /\bdivid\w*/.test(t) ? '/' : /\bmultipl\w*/.test(t) ? '*' : ''
  let s = t
  if (por) s = s.replace(/\b(?:por|by|entre)\b/g, ` ${por} `)
  s = s.replace(new RegExp(g.calcula.source, 'g'), ' ')
  for (const [rx, op] of g.opera) s = s.replace(rx, ` ${op} `)
  const ns = numeros(s, lang).filter((n) => !n.art)
  if (ns.length < 2) return null
  // tiene que quedar solo número, operación, número: si sobra una palabra, no es una cuenta
  const piezas: (number | string)[] = []
  let de = 0
  for (const n of ns) {
    const m = s.slice(de, n.i).replace(/[\s$¿?=,]/g, '')
    if (piezas.length ? !/^[-+*/]$/.test(m) : m) return null
    if (m) piezas.push(m)
    piezas.push(n.v)
    de = n.j
    const pc = s.slice(de).match(/^\s*(?:%|por ciento|percent)/)
    if (pc) {
      de += pc[0].length
      const v = piezas.pop() as number, op = piezas.at(-1), ant = piezas.at(-2) as number
      // «100 más 19 %» son 119
      piezas.push(op === '+' || op === '-' ? (ant * v) / 100 : v / 100)
    }
  }
  if (s.slice(de).replace(/[\s?.=]/g, '')) return null
  const ex = piezas.map((x) => (x === '*' ? '×' : x === '/' ? '÷' : x === '-' ? '−' : x)).join(' ')
  for (let i = 1; i < piezas.length; )
    if (piezas[i] === '*' || piezas[i] === '/') piezas.splice(i - 1, 3, piezas[i] === '*' ? (piezas[i - 1] as number) * (piezas[i + 1] as number) : (piezas[i - 1] as number) / (piezas[i + 1] as number))
    else i += 2
  let x = piezas[0] as number
  for (let i = 1; i < piezas.length; i += 2) x += (piezas[i] === '-' ? -1 : 1) * (piezas[i + 1] as number)
  return fin(x, ex)
}

const hay = (o: Record<string, unknown>) => Object.values(o).some((x) => x !== undefined && (!Array.isArray(x) || x.length))

/** lo que se puede corregir de la cotización que está en pantalla */
function ajuste(x: Texto, g: Reglas, ahora: Date, ctx: Contexto): Orden | null {
  const { t, lang } = x
  const v = venta(x, g, ahora)
  const a: Extract<Orden, { t: 'ajustar' }> = { t: 'ajustar', desc: v.desc, iva: v.iva, cliente: v.cliente }
  if (v.renglones.length && (v.dichos || g.agrega.test(t) || ctx.falta === 'renglones')) {
    if (g.cotiza.test(t)) return null
    return { ...a, agrega: v.renglones, moneda: v.moneda }
  }
  if (ctx.falta === 'renglones' && !g.no.test(t.trim()) && !g.si.test(t.trim()) && a.desc === undefined && a.iva === undefined) {
    const ren = sinPrecio(x, v.resto, g)
    if (ren.length) return { ...a, agrega: ren }
  }
  const quita = t.match(g.quita)
  if (quita && a.desc === undefined && a.iva === undefined && !g.todo.test(quita[1])) {
    const c = cual(t, g, lang)
    if (c.n || c.que) return { ...a, quita: c.n ?? c.que }
  }
  // «cámbialo a 15.000» no es un producto llamado «cámbialo»
  let r = v.renglones.length ? t : v.resto
  const ns = numeros(r, lang).filter((n) => !n.art)
  if (ns.length === 1 && !cuando(r, lang, ahora)) {
    const n = ns[0].v, antes = r.slice(0, ns[0].i), tras = r.slice(ns[0].j)
    // «agrega 5 gorras»: un producto nuevo, sin precio todavía
    if (g.agrega.test(r) && /^\s*[a-z]{3}/.test(tras) && !/^\s*(?:mas|more|unidades|units|pesos|dolar|dollar)/.test(tras) && !/\$\s*$/.test(antes)) return { ...a, agrega: sinPrecio(x, r.replace(g.agrega, (s) => ' '.repeat(s.length)), g) }
    const act = ctx.renglon
    const cerca = (p: number) => (p > 0 ? Math.abs(Math.log(n / p)) : 99)
    // «cámbialo a 25» es la cantidad y «cámbialo a 15.000» es el precio: decide lo que diga y, si no dice, a cuál se parece
    const precio = g.precio.test(r) || /\$\s*$/.test(antes) || g.esPrecio.test(tras) || (act ? ctx.falta === 'precio' || (!/\b(?:unidades|units|cantidad|quantity)\b/.test(r) && cerca(act.precio) < cerca(act.cantidad)) : false)
    const sueltas = r.replace(/[^a-z]/g, ' ').split(/\s+/).filter((w) => w.length > 3).length
    if (precio && (ctx.falta === 'precio' || g.precio.test(r) || g.cantidad.test(r) || sueltas < 3)) a.precio = n
    else if (n > 0 && (g.cantidad.test(r) || sueltas < 2)) {
      a.cantidad = /^\s*(?:mas|more)\b/.test(tras) && act ? act.cantidad + n : n
    }
  } else if (!ns.length && g.agrega.test(r) && !hay({ d: a.desc, i: a.iva, c: a.cliente })) {
    const ren = sinPrecio(x, r.replace(g.agrega, (s) => ' '.repeat(s.length)), g)
    if (ren.length && !g.si.test(t)) return { ...a, agrega: ren }
  }
  if (v.moneda && a.precio === undefined && !ns.length && /\b(?:en|in|a|to)\b/.test(t)) a.moneda = v.moneda
  else if (a.precio !== undefined) a.moneda = v.moneda
  return hay({ ...a, t: undefined }) ? a : null
}

function leer(frase: string, lang: 'es' | 'en', ahora: Date, ctx: Contexto): Orden {
  const g: Reglas = R[lang]
  const o = frase.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 600)
  // «Dr. Pérez»: ese punto no termina la frase
  const t = llano(o).replace(/[¿¡?!]/g, ' ').replace(/\b(dra?|sra?|mrs?|ms|ing|lic|arq)\./g, '$1_')
  const x: Texto = { o, t, lang }
  const plano = t.replace(/[.,;:]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!/[\p{L}\d]/u.test(t)) return { t: 'nose' }
  const palabras = plano.split(' ').length

  // ---- 1. lo que se está mirando manda ----
  const sinNo = /^(?:no|si|yes|ok|listo|dale|mejor)\b[\s,]*/
  if (ctx.vista === 'tiempo') {
    const d = duracion(t, lang)
    if (d && g.alargar.test(t) && !/\b(?:temporizador|timer|cuenta)\b/.test(t)) return { t: 'alargar', seg: d.seg }
    if (/\bcuanto (?:falta|queda|va)\b|\bhow (?:much|long)\b|\btime left\b/.test(plano)) return { t: 'resta' }
    if (g.pausa.test(plano) && palabras < 4 && !d) return { t: 'pausa' }
    if (g.sigue_.test(plano) && palabras < 4) return { t: 'sigue' }
  }
  if (ctx.falta === 'tiempo') {
    const d = duracion(t, lang) ?? (numeros(t, lang).length === 1 && palabras < 3 ? { seg: numeros(t, lang)[0].v * 60 } : null)
    if (d) return { t: 'tiempo', seg: d.seg }
  }
  if (ctx.vista === 'cotizacion' && !g.nota.test(t) && !g.tarea.test(t) && !(g.cita.test(t) && cuando(t, lang, ahora)) && !duracion(t, lang)) {
    const nueva = g.cotiza.test(t) && venta({ o, t: t.replace(g.cotiza, (s) => ' '.repeat(s.length)), lang }, g, ahora).renglones.length > 0
    if (!nueva && !(g.lista.test(t) || g.calcula.test(t))) {
      const a = ajuste({ o, t: t.replace(sinNo, (s) => ' '.repeat(s.length)), lang }, g, ahora, ctx)
      if (a) return a
    }
  }
  // «cuenta 5 minutos» arranca un temporizador aunque haya una cita en pantalla
  const pideCuenta = /\b(?:cuent\w*|temporizador|cronometr\w*|avisa\w*|pomodoro|timer|countdown|count down|remind)\b/.test(t)
  if (ctx.vista === 'cita' && !pideCuenta && !g.cotiza.test(t) && !g.tarea.test(t) && !g.nota.test(t) && !g.lista.test(t)) {
    const otra = g.citaTipo.test(t) && /\b(?:otra|nueva|another|new)\b/.test(t)
    if (!otra) {
      const c = cita({ o, t: t.replace(sinNo, (s) => ' '.repeat(s.length)), lang }, g, ahora) as Extract<Orden, { t: 'cita' }>
      const solo = duracion(t, lang)
      if (!c.tipo && (c.cuando || c.min || (c.con && palabras < 7))) return { t: 'mover', cuando: c.cuando, con: c.con, min: c.min }
      if (!c.tipo && solo && palabras < 6) return { t: 'mover', min: Math.round(solo.seg / 60) }
      // «a las 4» y también un «4» pelado, si se le acaba de preguntar la hora
      if (ctx.falta === 'cuando' && palabras < 3) {
        const h = cuando(lang === 'es' ? `a las ${t}` : `at ${t}`, lang, ahora)
        if (h?.hora) return { t: 'mover', cuando: { ...h, dia: false } }
      }
    }
  }
  if (ctx.falta === 'tarea' && !g.no.test(plano)) return { t: 'tarea', ...asunto(x, g, ahora) }

  // ---- 2. órdenes cortas ----
  if (g.borrar.test(plano)) return { t: 'borrar' }
  if (g.callar.test(plano)) return { t: 'sonido', si: false }
  if (g.hablar.test(plano) && palabras < 6) return { t: 'sonido', si: true }
  if (g.inicio.test(plano)) return { t: 'inicio' }
  if (g.repite.test(plano) && palabras < 6) return { t: 'repite' }
  if (/^no\b/.test(plano) && palabras < 4 && g.gracias.test(plano)) return { t: 'no' }

  // ---- 3. tareas del gadget ----
  const conCotiza = g.cotiza.test(t)
  const nota = !conCotiza && t.match(g.nota)
  if (nota && nota.index! < 30) {
    const texto = pule(o.slice(nota.index! + nota[0].length))
    return texto.length > 3 ? { t: 'nota', texto: mayus(texto) } : { t: 'nota' }
  }
  // «completa la segunda tarea» habla de una que ya existe
  const esTarea = g.hecha.test(plano.slice(0, 12)) || g.quitar.test(plano.slice(0, 12)) ? null : t.match(g.tarea)
  const cuentas = conCotiza ? null : calculo(x, g)
  if (cuentas) return cuentas
  if (g.lista.test(plano) && g.deCotizaciones.test(plano)) return { t: 'lista', de: 'cotizaciones' }
  const alista = lang === 'es' ? t.match(/^\s*(?:agreg|anad|pon|anot|apunt)\w*\s+(.+?)\s+(?:a|en)\s+(?:la lista|mis tareas|mis pendientes|pendientes)\s*$/) : t.match(/^\s*(?:add|put)\s+(.+?)\s+(?:to|on)\s+(?:my|the)\s+(?:list|tasks|to-?dos?)\s*$/)
  if (alista) {
    const i = alista[0].indexOf(alista[1])
    return { t: 'tarea', ...asunto({ o, t: ' '.repeat(i) + alista[1], lang }, g, ahora) }
  }
  if (!conCotiza && g.afuera.test(plano)) return { t: 'afuera', que: mayus(pule(o)) }
  if (!esTarea || conCotiza) {
    const sinDisparo = t.replace(g.cotiza, (s) => ' '.repeat(s.length))
    const v = venta({ o, t: sinDisparo, lang }, g, ahora)
    // sin la palabra «cotiza», solo cuenta si dijo cuántos: «almuerzo a la 1» no es una venta
    if ((v.renglones.length && (conCotiza || (v.dichos === v.renglones.length && !duracion(t, lang)))) || (conCotiza && !/\bcotizaciones\b|\bquotes\b/.test(t))) {
      const ren = v.renglones.length ? v.renglones : sinPrecio(x, v.resto, g)
      return { t: 'cotizar', renglones: ren, ...(v.cliente ? { cliente: v.cliente } : {}), ...(v.moneda ? { moneda: v.moneda } : {}), ...(v.desc ? { desc: v.desc } : {}), ...(v.iva ? { iva: v.iva } : {}) }
    }
  }
  if (g.salida.test(plano)) return { t: 'salida' }
  if (g.llegada.test(plano)) return { t: 'llegada' }
  const d = duracion(t, lang)
  if (!esTarea && d && (g.tiempo.test(t) || pule(tapa(t, d.usa)).length < 3) && !(g.cita.test(t) && cuando(t, lang, ahora))) {
    const resto = tapa(t, d.usa), m = resto.match(g.nombreTiempo)
    const nombre = m ? pule(o.slice(m.index! + m[0].length - m[1].length)) : ''
    return { t: 'tiempo', seg: Math.min(d.seg, 24 * 3600 - 1), ...(nombre.length > 2 ? { nombre: mayus(nombre) } : {}) }
  }
  if (!esTarea && g.pomodoro.test(t) && palabras < 7) return { t: 'tiempo', seg: 1500 }
  if (!esTarea && g.alarma.test(t)) {
    const c = cuando(t, lang, ahora)
    if (c) {
      const r = asunto({ o, t: t.replace(g.alarma, (s) => ' '.repeat(s.length)).replace(lang === 'es' ? /^\s*(?:(?:pon\w*|una?|me|quiero|crea\w*|activa\w*)\s+)+/ : /^\s*(?:(?:set|an?|the|me|create|put|please)\s+)+/, (s) => ' '.repeat(s.length)), lang }, g, ahora)
      return { t: 'tarea', que: r.que.length > 3 ? r.que : lang === 'es' ? 'Alarma' : 'Alarm', cuando: c }
    }
  }
  if (!esTarea && /\b(?:temporizador|timer|cronometro|countdown|stopwatch)\b/.test(t)) return { t: 'tiempo', seg: 0 }
  // «anótame una cita con Rosa a las 6» es una cita, aunque diga «anótame»
  if (esTarea && /^\s*(?:anot|apunt|agreg|pon|add|put)/.test(esTarea[0]) && g.citaTipo.test(t) && cuando(t, lang, ahora)) return cita(x, g, ahora)
  if (esTarea && !(g.lista.test(plano) && /\bque\b|\bwhat\b/.test(plano) && palabras < 8 && esTarea.index! > 0)) {
    const r = asunto({ o, t: borra(t, esTarea.index!, esTarea.index! + esTarea[0].length), lang }, g, ahora)
    if (r.que || !g.lista.test(plano)) return { t: 'tarea', ...r }
  }
  const lista = (): Orden => ({ t: 'lista', de: g.deCotizaciones.test(t) ? 'cotizaciones' : g.deCitas.test(t) ? 'citas' : g.deTareas.test(t) ? 'tareas' : 'todo' })
  if (g.quitar.test(t) && palabras > 1) {
    const cosa = /\b(?:cita|reunion|appointment|meeting)\b/.test(t) ? 'cita' : /\b(?:cotizacion|quote)\b/.test(t) ? 'cotizacion' : /\b(?:temporizador|cronometro|timer|cuenta)\b/.test(t) ? 'tiempo' : undefined
    return { t: 'quitar', ...(cosa ? { cosa } : cual(plano, g, lang)) }
  }
  if (g.hecha.test(t) && !g.cita.test(t)) return { t: 'hecha', ...cual(plano, g, lang) }
  if (g.lista.test(plano)) return lista()
  if (g.cita.test(t)) return cita(x, g, ahora)

  // ---- 4. preguntas ----
  for (const q of ['hora', 'fecha', 'quien', 'ocean', 'persona', 'ayuda', 'clima'] as const) if (g[q].test(plano)) return { t: q }
  if (g.casa.test(plano)) return { t: 'afuera', que: mayus(pule(o)) }
  if (g.precioDe.test(plano)) return { t: 'precio' }
  if (g.adios.test(plano)) return { t: 'adios' }
  if (g.gracias.test(plano)) return { t: 'gracias' }
  if (palabras < 7 && g.si.test(plano)) return { t: 'si' }
  if (palabras < 7 && g.no.test(plano)) return { t: 'no' }
  if (g.saludo.test(plano) && palabras < 7) return { t: 'saludo' }

  // «almuerzo con Pedro mañana a la 1»: hay hora y hay asunto, es una cita
  const c = cuando(t, lang, ahora)
  if (c?.hora && pule(tapa(t, c.usa)).replace(/[^a-z]/g, '').length > 3) return cita(x, g, ahora)
  return { t: 'nose' }
}

/** el asunto de una tarea, sin su fecha ni sus muletillas */
function asunto({ o, t, lang }: Texto, g: Reglas, ahora: Date): { que: string; cuando?: Cuando } {
  const c = cuando(t, lang, ahora)
  const r = c ? tapa(t, c.usa) : t
  const m = r.match(/^\s*(?:(?:que|de|para|a|to|por favor|please)\b\s*)*/)![0].length
  let que = pule(queda(o, r, m, r.length)).replace(lang === 'es' ? /^(?:tengo que|debo|hay que)\s+/i : /^(?:i (?:have|need) to|i must)\s+/i, '')
  que = pule(que).replace(new RegExp(g.cola.source, 'i'), '')
  return { que: mayus(que), ...(c ? { cuando: c } : {}) }
}

// ------------------------------------------------------------------------------------------------------------ en chino
function leerZh(frase: string, ahora: Date, ctx: Contexto): Orden {
  const o = frase.normalize('NFKC').replace(/\s+/g, '').slice(0, 300)
  const t = llano(o)
  const c = cuando(t, 'zh', ahora)
  const d = duracion(t, 'zh')
  const ns = numeros(t, 'zh')
  const m1 = (rx: RegExp) => pule(o.match(rx)?.[1] ?? '')
  const usd = /美元|美金|usd|\$/.test(t), cop = /比索|cop/.test(t)
  const moneda: Moneda | undefined = cop ? 'COP' : usd ? 'USD' : undefined
  const zhe = t.match(/([一二三四五六七八九\d](?:\.\d)?)折/), off = t.match(/(\d+(?:\.\d+)?)%(?:的)?(?:折扣|优惠|off)/)
  const desc = zhe ? Math.round(100 - numeros(zhe[1], 'zh')[0].v * 10) : off ? Number(off[1]) : undefined
  const imp = t.match(/(\d+(?:\.\d+)?)%(?:的)?税|税(?:率)?(\d+(?:\.\d+)?)%/)
  const iva = imp ? Number(imp[1] ?? imp[2]) : undefined
  const renglones: Renglon[] = []
  for (const m of o.matchAll(/([\d.,零一二两三四五六七八九十百千万]+)(?:件|个|台|份|套|把|张|箱|瓶|杯|本|双|条|支|小时|天|次)的?([^\d,，。、每单各共给为]{1,14}?)[,，]?(?:每[件个台份套把张箱瓶杯本双条支]?|单价|各|一[件个台份套把张箱瓶杯本双条支])?(?:是|为)?\$?([\d.,零一二两三四五六七八九十百千万]+)(?:美元|美金|比索|元|块|usd|cop)?/gi))
    renglones.push({ que: m[2].replace(/的$/, ''), cantidad: numeros(m[1], 'zh')[0]?.v || 1, precio: numeros(m[3], 'zh')[0]?.v || 0 })
  if (ctx.vista === 'cotizacion') {
    const a = { t: 'ajustar' as const, desc, iva }
    if (renglones.length && !/报价|报个价|估价/.test(t)) return { ...a, agrega: renglones, moneda }
    if (desc !== undefined || iva !== undefined) return a
    if (ns.length === 1 && t.length < 14) return /单价|价格|每|元|块|\$/.test(t) || ctx.falta === 'precio' ? { ...a, precio: ns[0].v, moneda } : { ...a, cantidad: ns[0].v }
  }
  if (ctx.vista === 'cita' && t.length < 16 && !/报价|提醒|任务/.test(t) && (c || d)) return { t: 'mover', cuando: c ?? undefined, min: c ? undefined : Math.round(d!.seg / 60) }
  if (ctx.vista === 'tiempo') {
    if (d && /加|再/.test(t)) return { t: 'alargar', seg: d.seg }
    if (/暂停|停/.test(t)) return { t: 'pausa' }
    if (/继续/.test(t)) return { t: 'sigue' }
    if (/还有多久|还剩/.test(t)) return { t: 'resta' }
  }
  if (/(?:清除|删除|清空)(?:全部|所有|一切|数据)|重新开始/.test(t)) return { t: 'borrar' }
  if (/静音|别说话|安静|关闭声音/.test(t)) return { t: 'sonido', si: false }
  if (/打开声音|开声音/.test(t)) return { t: 'sonido', si: true }
  if (/^(?:返回|主页|首页|回到主页|回主页)$/.test(t)) return { t: 'inicio' }
  if (/报价|报个价|估价/.test(t) || renglones.length) {
    const cliente = m1(/(?:给|为)([^\d,，。]{2,16}?)(?:的)?(?=报|做|开|估|[\d,，。]|$)/)
    const suelto = o.match(/(?:报价|报个价|估价)[:：]?([\d零一二两三四五六七八九十百千万]*)(?:件|个|台|份|套|把|张)?([^\d,，。给为]{2,14})?/)
    const ren = renglones.length ? renglones : suelto?.[2] ? [{ que: suelto[2], cantidad: numeros(suelto[1], 'zh')[0]?.v || 1, precio: 0 }] : []
    return { t: 'cotizar', renglones: ren, ...(cliente ? { cliente } : {}), ...(moneda ? { moneda } : {}), ...(desc ? { desc } : {}), ...(iva ? { iva } : {}) }
  }
  const nota = o.match(/(?:记笔记|做笔记|做记录|会议纪要|会议记录|开始会议|听写|记录一下)[:：,，]?(.*)$/)
  if (nota) return nota[1].length > 2 ? { t: 'nota', texto: nota[1] } : { t: 'nota' }
  if (/下班|签退|登记离开/.test(t)) return { t: 'salida' }
  if (/我到了|到岗|签到|打卡|登记到达/.test(t)) return { t: 'llegada' }
  if (/提醒我|别忘|待办[:：]|添加任务|新任务|记住要/.test(t)) {
    let r = o
    if (c) r = [...o].map((x, i) => (c.usa.some(([a, b]) => i >= a && i < b) ? '' : x)).join('')
    return { t: 'tarea', que: pule(r.replace(/请|提醒我|别忘了?|待办[:：]|添加任务|新任务|记住要|要记得/g, '')), ...(c ? { cuando: c } : {}) }
  }
  if (d && (/计时|倒计时|定时|专注|番茄/.test(t) || t.length < 7)) return { t: 'tiempo', seg: d.seg }
  if (/番茄钟|专注/.test(t)) return { t: 'tiempo', seg: 1500 }
  if (/计时|倒计时|定时/.test(t)) return { t: 'tiempo', seg: 0 }
  if (/(?:有什么|还有什么|哪些).*(?:待办|任务|安排|没做)|待办|我的(?:任务|日程|报价)|今天.*(?:安排|任务)|总结/.test(t)) return { t: 'lista', de: /报价/.test(t) ? 'cotizaciones' : /日程|预约/.test(t) ? 'citas' : /任务|待办/.test(t) ? 'tareas' : 'todo' }
  if (/完成|做完|搞定/.test(t)) return { t: 'hecha', ...(/最后/.test(t) ? { n: -1 } : { n: ns[0]?.v ?? 1 }) }
  if (/预约|约|会议|开会|见面|拜访|安排/.test(t)) {
    const con = m1(/(?:和|跟|与)([^\d,，。]{1,10}?)(?=在|的|约|见|开|谈|明|后|今|下|周|上午|下午|晚上|[\d,，。]|$)/)
    return { t: 'cita', tipo: /会议|开会/.test(t) ? '会议' : /拜访/.test(t) ? '拜访' : '预约', ...(con ? { con } : {}), ...(c ? { cuando: c } : {}), ...(d && !c?.usa.some(([a, b]) => d.usa[0][0] >= a && d.usa[0][0] < b) ? { min: Math.round(d.seg / 60) } : {}) }
  }
  const cuenta = t.replace(/等于多少|是多少|等于|多少|计算|[?？=]/g, '').replace(/乘以|乘|x|×/g, '*').replace(/除以|÷/g, '/').replace(/加/g, '+').replace(/减/g, '-')
  const pct = t.match(/([\d.,]+)的([\d.]+)%/)
  if (pct) return { t: 'calculo', valor: (numeros(pct[1], 'zh')[0].v * Number(pct[2])) / 100, expresion: `${pct[2]}% × ${pct[1]}` }
  if (ns.length > 1 && /^[\d.,零一二两三四五六七八九十百千万]+(?:[-+*/][\d.,零一二两三四五六七八九十百千万]+)+$/.test(cuenta)) {
    const r = calculo({ o: cuenta, t: cuenta.replace(/[^-+*/]+/g, (s) => String(numeros(s, 'zh')[0]?.v ?? s)), lang: 'en' }, R.en)
    if (r) return r
  }
  if (/几点/.test(t)) return { t: 'hora' }
  if (/几号|星期几|日期/.test(t)) return { t: 'fecha' }
  if (/你是谁|你叫什么/.test(t)) return { t: 'quien' }
  if (/ocean/.test(t) && /什么|谁|介绍/.test(t)) return { t: 'ocean' }
  if (/人工|真人|联系|客服|whatsapp/.test(t)) return { t: 'persona' }
  if (/能做什么|会什么|帮助|怎么用/.test(t)) return { t: 'ayuda' }
  if (/多少钱|价格|购买|哪里买/.test(t)) return { t: 'precio' }
  if (/天气|新闻|音乐|笑话/.test(t)) return { t: 'clima' }
  if (/^(?:好|好的|是|是的|对|可以|行|批准|确认|同意|没问题)/.test(t) && t.length < 7) return { t: 'si' }
  if (/^(?:不|取消|算了|别)/.test(t) && t.length < 8) return { t: 'no' }
  if (/谢谢|感谢/.test(t)) return { t: 'gracias' }
  if (/再见|拜拜/.test(t)) return { t: 'adios' }
  if (/^(?:你好|您好|嗨|早上好|下午好|晚上好|hello|hi|hola)/.test(t)) return { t: 'saludo' }
  if (c?.hora && t.length > 5) return { t: 'cita', cuando: c, motivo: pule([...o].map((x, i) => (c.usa.some(([a, b]) => i >= a && i < b) ? '' : x)).join('')) }
  return { t: 'nose' }
}

/** entiende la frase en el idioma de la página y, si no, prueba con los otros: en Miami se mezclan */
export function entender(frase: string, lang: Idioma, ahora: Date, ctx: Contexto = {}): Orden {
  const con = (l: Idioma) => (l === 'zh' ? leerZh(frase, ahora, ctx) : leer(frase, l, ahora, ctx))
  const chinas = /\p{Script=Han}/u.test(frase)
  if (chinas) return con('zh')
  const orden: ('es' | 'en')[] = lang === 'en' ? ['en', 'es'] : ['es', 'en']
  const a = con(orden[0])
  if (a.t !== 'nose') return a
  const b = con(orden[1])
  return b.t !== 'nose' ? b : a
}
