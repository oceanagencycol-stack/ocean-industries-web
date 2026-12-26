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
  /** todos los de la cotización que está en pantalla: «las gorras a 10 mil» habla de uno */
  renglones?: Renglon[]
  moneda?: Moneda
}
export type Orden =
  | { t: 'cotizar'; renglones: Renglon[]; cliente?: string; moneda?: Moneda; desc?: number; iva?: number }
  | { t: 'ajustar'; cual?: number; cantidad?: number; precio?: number; agrega?: Renglon[]; quita?: number | string; cliente?: string; desc?: number; iva?: number; moneda?: Moneda }
  | { t: 'cita'; tipo?: string; con?: string; motivo?: string; cuando?: Cuando; min?: number }
  /** `cual`: la cita con quién, cuando no es la que está en pantalla */
  | { t: 'mover'; cuando?: Cuando; con?: string; min?: number; cual?: string; /** minutos más tarde (o más temprano) */ corre?: number }
  | { t: 'ver'; cosa: 'cotizacion' | 'cita' | 'nota' | 'tiempo'; de?: string }
  /** el total de lo que se está cotizando, y el archivo de lo que esté en pantalla */
  | { t: 'total' | 'archivo' | 'atareas' | 'reinicia' | 'jornada' | 'luego' }
  /** quiere cambiar algo y no dijo a cuánto */
  | { t: 'pregunta'; de: 'precio' | 'cantidad' }
  /** algo de afuera (el clima, una noticia, la capital de Francia). `vaga`: se supuso por la forma de la pregunta */
  | { t: 'clima'; vaga?: boolean }
  | { t: 'tarea'; que: string; cuando?: Cuando }
  | { t: 'lista'; de: 'todo' | 'tareas' | 'citas' | 'cotizaciones' }
  | { t: 'hecha' | 'quitar'; n?: number; que?: string; cosa?: 'cita' | 'cotizacion' | 'tiempo' }
  /** «mándala por WhatsApp»: lo que está listo se deja escrito y lo envía la persona. `que`, por si no hay nada que mandar */
  | { t: 'enviar'; por: 'whatsapp' | 'correo' | ''; que: string }
  /** algo que saldría de la web (llamar, escribir): aquí no se hace, se ofrece guardarlo como tarea */
  | { t: 'afuera'; que: string }
  | { t: 'tiempo'; seg: number; nombre?: string }
  | { t: 'alargar'; seg: number }
  | { t: 'nota'; texto?: string }
  | { t: 'calculo'; valor: number; expresion: string }
  | { t: 'sonido'; si: boolean }
  | { t: 'pausa' | 'sigue' | 'resta' | 'llegada' | 'salida' | 'hora' | 'fecha' | 'ayuda' | 'quien' | 'datos' | 'ocean' | 'precio' | 'persona' | 'si' | 'no' | 'inicio' | 'borrar' | 'repite' | 'saludo' | 'gracias' | 'adios' | 'nose' }

/** las palabras de cada idioma; la forma de leerlas es una sola */
const R = {
  es: {
    cotiza: /(?:\b(?:haz|hag|hac|prepar|arm|cre[ae]|gener|mand|envi|sac|dame|quiero|necesito|quisiera|ponme)\w*\s+)?(?:(?:me|una?|la|el|otr[ao]|est[ae]|nuev[ao]|que)\s+)*\b(?:[ck]oti[zsc]|presupuest|proforma|factura)\w*/,
    relleno: /^(?:(?:hola|oye|hey|ok|buen[ao]s?(?: dias?| tardes?| noches?)?|listo|entonces|por favor|porfa|quiero|quisiera|necesito|me|puedes|podrias|dame|ponme|hazme|ayudame a?|que|vend\w*|compr\w*|cobr\w*|cuanto|sale[n]?|cuestan?|valen?|son|serian|seria|para|de|por|con|a|en|y|tambien|ademas)\b[\s,]*)+/,
    aPrecio: /(?:^|\s)(?:a|por|x|valen?|cuestan?|precio(?: de)?|a razon de|cada un[oa] a|sale[n]? a)\s*$/,
    dePrecio: /(?:^|\s)(?:de|en)\s*$/,
    trasPrecio: /^\s*(?:pesos|dolar(?:es)?|usd|cop|lucas)?(?:\s*(?:colombianos|americanos))?\s*(?:,?\s*(?:cada un[oa]|c\/u|por unidad|la unidad|por persona|unidad))?/,
    esPrecio: /^\s*(?:pesos|dolar|usd|cop|cada un[oa]|c\/u|la unidad|por unidad)\b/,
    porHora: /^\s*(?:pesos|dolar(?:es)?|usd|cop)?\s*(?:la|por|cada|el|al)\s+(hora|dia|mes|metro|noche|semana)\b/,
    unidades: /\b(\d+|[a-z]+)\s+(horas|dias|meses|metros|noches|semanas)\b/,
    sigue: /^\s*(?:,|;|\+|y|e|mas|tambien|ademas|junto con|con)\s+/,
    cliente: /(?:\bpara|\ba nombre de|\bcliente:?(?:\s+(?:es|sea|se llama|a|por))?)\s+(?:(?:el|la|mi) cliente\s+|la empresa\s+|la compania\s+)?([^,;.\u0001]+)/,
    cola: /\s*\b(?:por favor|porfa|gracias|de una|ya|del?|con|una?|y|a|al|por|el|la|para)\s*$/,
    articulo: /^(?:el|la|los|las|un|una|unos|unas)\s+/,
    dolar: /\bdolar|\busd\b|us ?\$|u\$s/,
    peso: /\bpesos?\b|\bcop\b|\blucas\b/,
    descuento: /(?:\b(?:con|menos|aplica\w*|ponle|dale|hazle|y)\s+)*(?:un\s+|el\s+)?(@)\s*(?:%|por ciento)?\s*(?:de\s+)?(?:descuento|dcto|rebaja)|\b(?:descuento|rebaja)\s+(?:del?\s+)?(@)(?:\s*(?:%|por ciento))?(?!\s*(?:mil|pesos|dolar))|\b(?:rebaj|baj|descuent|quit|rest)\w*\s+(?:(?:el|un)\s+)?(@)\s*(?:%|por ciento)/,
    sinDescuento: /\b(?:sin|quita\w*\s+el)\s+descuento/,
    iva: /(?:(?:\b(?:mas|con|inclu\w*|agreg\w*|anad\w*|sum\w*|pon\w*|cobr\w*|aplic\w*|y)\s+|\+\s*)+|^\s*)(?:el\s+)?(?:iva|impuestos?)\b(?:\s*(?:del?|al)\s*(@)(?:\s*(?:%|por ciento))?|\s*(@)\s*(?:%|por ciento))?|(@)\s*(?:%|por ciento)\s*(?:de\s+)?(?:iva|impuestos?)\b/,
    sinIva: /\b(?:sin|quita\w*\s+el)\s+(?:iva|impuestos?)\b/,
    ivaBase: 19,
    gente: /\b(?:para|de)\s+(\d+|[a-z]+(?: y [a-z]+)?)\s+(?:personas?|invitados?|pax|asistentes?|ninos|ninas|estudiantes|alumnos|empleados|comensales|adultos|huespedes)\b/,
    porCabeza: /^\s*(?:mil\b)?\s*(?:pesos|dolar(?:es)?|usd|cop)?\s*(?:cada un[oa]|c\/u|por (?:persona|cabeza|invitado|pax|nino|estudiante|adulto)|la entrada|el cupo)\b/,
    aviso: /^(?:recuerd|recordar|no se me|no (?:me )?dejes|no olvid)/,
    nombre: /\b(?:cambi\w*|pon\w*|corrig\w*)\s+(?:el nombre|la persona)\s+(?:a|por|de)\s+(.+)$/,
    luego: /\b(?:mas tarde|despues|al otro dia|al dia siguiente|el dia siguiente)\b/,
    antes_: /\b(?:mas temprano|antes)\b/,
    otroDia: /\b(?:al otro dia|(?:al|el) dia siguiente|un dia (?:mas tarde|despues|antes|mas temprano))\b/,
    rango: /\b(?:de|entre)\s+(?:las?\s+)?(@)\s+(?:a|y|hasta)\s+(?:las?\s+)?(@)(?!\s*(?:%|mil|pesos|dolar|personas))/,
    agrega: /^(?:y\s+|si\s*,?\s*)?(?:agreg|anad|sum|inclu|pon|met|tambien|ademas|mas|y\b)\w*\s+/,
    quita: /\b(?:quit|sac|borr|elimin)\w*\s+(?:(?:el|la|los|las)\s+)?(.+)$/,
    cantidad: /\b(?:cantidad|unidades|que sean|sean|son|mejor|cambia\w*|ponle|pon|dejal[oa]\w*|sub[ei]\w*|baj[ae]\w*|solo|eran|digo|perdon|me equivoque|queda\w*|quede)\b/,
    precio: /\bprecio\b|\bcada un[oa]\b|\bc\/u\b|\bpesos\b|\bdolar/,
    menos: /\b(?:rest|quit|baj|rebaj|sac)\w*l[ae]s?\s+(?:otr[ao]s\s+)?(@)(?!\s*(?:%|por ciento))|(@)\s+(?:\w+\s+)?menos\b/,
    mas: /\b(?:sum|sub|agreg|anad|aument)\w*l[ae]s?\s+(?:otr[ao]s\s+)?(@)(?!\s*(?:%|por ciento))\s*(?:mas\b|$)|(@)\s+(?:\w+\s+)?mas\b|\botr[ao]s\s+(@)/,
    veces: [[/\b(?:el )?doble\b|\bduplic\w*/, 2], [/\bla mitad\b/, 0.5], [/\b(?:el )?triple\b/, 3]] as [RegExp, number][],
    cambia: /\b(?:cambi|reemplaz|sustitu)\w*\s+(.+?)\s+por\s+(.+)$/,
    extra: /^\s*(?:(?:y|pero)\s+)?(?:con|mas|agreg\w*|anad\w*|sum\w*|inclu\w*|pon\w*|cobr\w*)\s+(?:(?:el|la|un|una|los|las)\s+)?([a-z][a-z ]{3,30}?)\s+(?:de|a|por|en)\s+\$?\s*(@)/,
    noExtra: /\b(?:descuento|rebaja|iva|impuestos?|precio|cantidad|unidad(?:es)?|cliente|total|minutos?|horas?|hora|cita)\b/,
    sinEso: /\b(?:sin|no (?:quiero|incluy\w*|pong\w*|van?|lleva)|ya no)\s+/,
    otroPrecio: /\b(?:cambi|baj|sub|rebaj|aument|ajust|corrig)\w*\s+(?:el|ese|los)\s+precios?\b|\bmas barat[oa]s?\b|\botro precio\b|\b(?:muy|que|esta|tan) car[oa]s?\b|^es (?:mucho|muy caro)$/,
    otraCantidad: /\b(?:cambi|baj|sub|aument|ajust|corrig)\w*\s+(?:la|esa|las)\s+cantidad(?:es)?\b/,
    total: /^(?:(?:y|entonces|ok|a ver)\s+)*(?:(?:cual (?:es|seria)\s+)?el total|total|(?:en )?cuanto (?:es|son|da|seria|serian|queda|quedo|quedaria|va|suma|vale|cuesta|sale|cobr\w*)(?:\s+(?:en|el|por|la|eso|esto|todo|total|asi|cotizacion|ya|entonces|cobro))*)$/,
    archivo: /\b(?:descarg|export|imprim)\w*|\b(?:baj|dame|pasa|manda|envia|quiero|muestra|abre|ver|genera|saca)\w*\s+(?:(?:el|la|un|en|ese|mi)\s+)*(?:pdf|archivo|documento)\b|^(?:el\s+|en\s+)?(?:pdf|archivo|documento)$|\b(?:envia|manda|pasa|comparte)mel[ao]s?\b|\b(?:al|a mi|en mi|a el) calendario\b/,
    manda: /\b(?:envi|mand|compart|reenvi|pas)\w*l[ao]s?\b|\b(?:envi|mand|compart)\w*\s+(?:la|el|esta|este|esa|mi)\s+(?:cotizacion|presupuesto|cita|reunion|nota|acta)\b/,
    mueve: /\b(?:muev\w*|mover\w*|cambi\w*|pas(?:a|ar|al[ao]|emos|arla)|reprogram\w*|aplaz\w*|corr(?:e|er|el[ao]|amos)|adelant\w*|atras(?:a|ar|al[ao])|pospon\w*)\b/,
    laCita: /\b(?:la|mi|esa|el|ese)\s+(?:cita|reunion|encuentro|visita|videollamada|junta|llamada)\b/,
    ver: /\b(?:muestra\w*|muestrame|abr(?:e|ir|eme)|ver|vuelv\w* a|volver a|regres\w* a|ensena\w*|busca\w*)\s+(?:(?:la|mi|esa|ultima|el|ultimo|de|nuevo)\s+)*(cotizacion|cita|reunion|nota|acta|temporizador)\b(?:\s+(?:de|para|con)\s+(.+))?$/,

    cita: /\b(a[gj]end\w*|citas?|reuni\w*|reunir\w*|program[ae]\w*|apart[ae]\w*|reserv\w*|cuadr[ae]\w*|encuentro|visita\w*|videollamada|junta|llamada)\b/,
    citaTipo: /\b(cita|reunion|encuentro|visita|videollamada|junta|llamada|reserva)\b/,
    con: /\bcon\s+((?:(?:el|la|los|las|mi)\s+)?[^,;.]+?)(?=$|[,;.]|\s{2,}|\s+(?:para|por|sobre|a las?|en|el|y que)\b)/,
    motivo: /\b(?:para|sobre|por|acerca de)\s+(?!\s)([^,;.]+?)(?=$|[,;.]|\s{2,})/,
    citaVerbos: /\b(?:a[gj]end\w*|program\w*|apart\w*|cuadr\w*|reserv\w*|reunir\w*|tengo|hay|tenemos|anot\w*|apunt\w*|agreg\w*|pon\w*|crea\w*|haz\w*|quiero|necesito|me|una?|la|el|mi|nueva|favor|por)\b/g,
    dura: /\b(?:de|por|durante)\s+(?=(?:una?|media|\d|dos|tres|quince|veinte|treinta|cuarenta|noventa)\b[^,;]*?(?:hora|minuto))/,

    tarea: /\b(?:recuerda ?me|recordar\w*|recuerdame|recuerdeme|que no se me olvide|no (?:me )?dejes olvidar|no olvidar|(?:agreg|anad|cre|pon|anot|apunt|nuev|guard)\w*\s+(?:(?:una|otra|la|nueva|esta|como|a la lista|a mis tareas|en la lista)\s+)*(?:tareas?|pendientes?)|(?:agreg|anad|pon|anot|apunt)\w*\s+(?:a la lista|a mis tareas|en la lista)|nueva tarea|tarea|anota|anotame|apunta|apuntame|tengo que|hay que|debo)\b\s*[:,]?\s*(?:que\s+(?=(?:tengo|debo|hay)))?/,
    alarma: /\b(?:alarma|despiert\w*|avisa\w*|alertame)\b/,
    nota: /\b(?:tom[ae]\w*\s+(?:una\s+)?nota|toma apuntes|nueva nota|(?:escrib|guard|grab|cre|hac|haz)\w*\s+(?:una\s+|la\s+)?(?:nota|acta|minuta|reunion)|(?:empez|empiez|inici|comenz|comienz)\w*\s+(?:la\s+|una\s+)?reunion|dict\w+|acta|minuta|(?:anota|apunta)\s+que)\b\s*(?:(?:de|para|en)\s+(?:la|una|esta|mi)\s+reunion)?\s*[:,]?\s*(?:que\s+)?/,
    lista: /\bque (?:mas )?(?:tengo|hay|queda|falta|sigue|me falta|me queda)\b|\bque (?:tareas|citas|cotizaciones|reuniones|recordatorios)\b|\bpendientes?\b|\bmis (?:tareas|citas|cotizaciones)\b|\blista de\b|\bresumen\b|\bcomo va\b|\bmi (?:agenda|dia|lista)\b|\bmuestra\w*\s+(?:las|mis|la|los)\b|\b(?:que|cuant[ao]s) (?:tareas|citas|cotizaciones|pendientes)\b|\bcuanto (?:llevo|he|hemos|va)\b/,
    deTareas: /\btareas?\b|\blista\b/,
    deCitas: /\bcitas?\b|\bagenda\b|\breuniones\b/,
    deCotizaciones: /\bcotiza(?:ciones|do|da)\b/,
    hecha: /\b(?:marc[ao]\w*|tach[ae]\w*|complet\w*|termin\w*|ya (?:(?:la|lo|le|les|los|las|me|se|se l[ao])\s+)?(?:hice|esta|estan|quedo|fui|puse|dije|traje|(?!que\b|casi\b|tiene|viene|puede|quiere|sigue|debe|hace|sale|vale|vende|existe)\w{3,}[ei]))\b|^hech[ao]\b|\bcomo hech[ao]s?\b/,
    quitar: /\b(?:borr|elimin|quit|cancel)\w*\b/,
    todo: /\b(?:todo|todas?|todos)\b/,
    ordinal: ['primer[ao]?', 'segund[ao]', 'tercer[ao]?', 'cuart[ao]', 'quint[ao]', 'sext[ao]'],
    ultima: /\bultim[ao]\b/,
    tareaRuido: /\b(?:marc\w*|tach\w*|complet\w*|termin\w*|borr\w*|elimin\w*|quit\w*|cancel\w*|como|hech[ao]|list[ao]|la|el|las|los|de|tarea|pendiente|numero|cita|ya|lo|le|hice|esta|quedo)\b/g,

    tiempo: /\b(?:temporizador|cronometr\w*|cuent\w*(?: regresiva| atras)?|avisa\w*|despiert\w*|alarma|enfoque|concentr\w*|pomodoro|timer|conteo|pon\w*)\b/,
    pomodoro: /\b(?:pomodoro|enfoque|modo concentra\w*)\b/,
    nombreTiempo: /\b(?:para|de)\s+([a-z].+)$/,
    alargar: /\b(?:agreg|anad|sum|dame|pon|mas|otros?|extiend)\w*\b/,
    pausa: /\b(?:paus\w*|deten\w*|para|paral[ao]|pare|frena\w*|espera)\b/,
    reinicia: /\b(?:reinici\w*|(?:de|desde el) (?:nuevo|cero|principio)|otra vez|vuelve a empezar)\b/,
    jornada: /\ba que hora (?:llegue|entre|sali)\b|\bcuanto (?:tiempo )?llevo\b/,
    sigue_: /\b(?:sigue|continua\w*|reanud\w*|dale|segui\w*)\b/,

    llegada: /\b(?:ya )?llegue\b|\bacabo de llegar\b|\b(?:registr|marc|anot)\w*\s+(?:mi\s+|la\s+|una\s+)?(?:llegada|entrada)\b|^(?:mi\s+)?(?:llegada|entrada)$|\bcheck ?in\b|\bya estoy en\b/,
    salida: /\b(?:registr|marc|anot)\w*\s+(?:mi\s+|la\s+|una\s+)?salida\b|^(?:mi\s+)?salida$|\bcheck ?out\b|^(?:ya )?me voy\b/,

    calcula: /\b(?:cuanto (?:es|son|da|seria|suma)|calcula\w*|suma\w*|resta\w*|multiplica\w*|divide\w*)\b/,
    opera: [[/\bmultiplicado por\b|\bpor\b|\bveces\b|×|\bx\b/g, '*'], [/\bdividid[oa]\s+(?:por|entre|en)\b|\bentre\b|\bsobre\b|÷/g, '/'], [/\bmas\b/g, '+'], [/\bmenos\b/g, '-']] as [RegExp, string][],
    porciento: /(@)\s*(?:%|por ciento)\s*(?:de|del)\s*(?:\$\s*)?(@)/,
    fraccion: [[/\bla mitad de\s*(?:\$\s*)?(@)/, 0.5], [/\bel doble de\s*(?:\$\s*)?(@)/, 2], [/\bel triple de\s*(?:\$\s*)?(@)/, 3], [/\bla (?:tercera parte|tercio) de\s*(?:\$\s*)?(@)/, 1 / 3], [/\bun tercio de\s*(?:\$\s*)?(@)/, 1 / 3], [/\bun cuarto de\s*(?:\$\s*)?(@)/, 0.25]] as [RegExp, number][],

    esto: /^(?:es[aeo]|est[aeo]|l[ao])$/,
    aLista: /\b(?:pas|agreg|anad|pon|guard)\w*(?:l[ao]s?)?\s+(?:(?:las|esas|estas)\s+tareas\s+)?(?:a|en)\s+(?:mis?|las?)\s+(?:tareas|lista|pendientes)\b/,

    hora: /\bque horas? (?:es|son|tienes)\b|\bdime la hora\b|^la hora$/,
    fecha: /\bque (?:dia|fecha) (?:es|estamos|tenemos)\b|\ba (?:como|cuanto) estamos\b|\bla fecha\b/,
    ayuda: /\bque (?:mas )?(?:puedes|sabes|haces|se puede|puedo)\b|\bayuda\b|\bcomo (?:funcionas?|te uso|se usa)\b|\bpara que sirves?\b|\bopciones\b|\bejemplos?\b|\bque te (?:digo|pido|puedo)\b/,
    quien: /\bquien eres\b|\bcomo te llamas\b|\bque eres\b|\bpresentate\b|\beres (?:una |un )?(?:ia|robot|inteligencia|persona|real)\b|\btu nombre\b|^(?:tu )?eres\b|\bque es (?:esto|este|el gadget|el ocean gadget)\b|\bsin (?:internet|conexion)\b|\bque (?:modelo|ia|inteligencia|tecnologia)\b.*\b(?:usas?|eres|tienes?)\b/,
    datos: /\b(?:mis datos|privacidad|me (?:grabas?|estas grabando|escuchas siempre|espias)|donde (?:queda|guardas|va) (?:lo que|mi|todo)|guardas (?:lo que|mi)|es seguro)\b/,
    ocean: /\b(?:hacen|desarrollan|venden|trabajan con)\s+(?:(?:paginas|sitios|tiendas|agentes)\b|webs?\b|software\b|apps?\b|aplicaciones\b|automatiza\w*|bots?\b|chatbots?\b|marketing\b|publicidad\b|ia\b)|\bdonde (?:estan|quedan|se ubican|es la oficina)\b|\bque (?:hacen|ofrecen)\b|\b(?:que (?:es|hace|hacen|ofrece)|quien(?:es)? (?:es|son)|habla\w* de|sobre)\b.*\bocean\b|\bque hacen ustedes\b|\bque servicios\b|\bquien te (?:hizo|creo|invento|construyo)\b/,
    precioDe: /\b(?:cuanto (?:cuesta|cuestas|vale|vales|sale|cobran|cuestan)|cuando (?:sale|sales|estara|estaras|lo venden|se vende|lo puedo|puedo comprar\w*)|(?:lo|te) (?:puedo comprar|venden)|disponible|que precio|precios?|comprar\w*|donde (?:lo |te )?(?:compro|venden|consigo)|esta a la venta|ya se vende|tarifas?)\b/,
    persona: /\b(?:una (?:demo|asesoria)|numero de telefono|(?:su|el|tu) (?:telefono|correo|numero)|como (?:los|las|te) contacto|cuanto me (?:cobra\w*|sale|saldria|cuesta|costaria)|hablar con|comunica\w* con|pasa\w* con|contactar\w*|contacto|llamame|me llam(?:as|an|en)|me puede[sn]? llamar|un asesor|una persona|un humano|whatsapp|soporte|servicio al cliente|hablar con alguien)\b/,
    afuera: /^(?:(?:por favor|porfa|puedes|podrias|me|le|ok|oye)\s+)*(?:llam(?:a|ar|ale|arle|emos)\s+(?:a|al)\s+(?!un asesor|una persona|alguien)|marca(?:le|r)?\s+(?:a|al)\s+(?!la|como)|(?:envi|mand|escrib|contest|respond)\w*\s+(?:(?:un|una|el|la|este|ese)\s+)?(?:correo|mail|email|mensaje|whatsapp|sms|audio|nota de voz)\b|(?:escrib|respond|contest)\w*\s+(?:a|al)\s+)/,
    casa: /\b(?:prend|apag|enciend|sub|baj|abr|cierr)\w*\s+(?:la|las|el|los)\s+(?:luz|luces|aire|puerta|tv|televisor|persianas?)\b/,
    clima: /\b(?:clima|llover|lluvia|temperatura|pronostico|noticias|musica|cancion|chiste)\b|\b(?:busca\w*|investig\w*|googl\w*|traduc\w*|recomiend\w*|recomiendame)\b|\bcuanto esta el (?:dolar|euro)\b/,
    pregunta: /^(?:y\s+)?(?:cual|cuales|quien|quienes|donde|cuando|por que|porque|como|cuanto|cuantos|cuantas|que)\b/,

    si: /^(?:(?:pues|ah|y)\s+)?(?:si+|sip|claro|dale|listo|ok|okay|okey|oki|hagale|de una|de acuerdo|perfecto|perfecta|correcto|exacto|confirm\w*|aprueb\w*|aprobad[ao]|apruebo|acept\w*|adelante|eso es|esta bien|me sirve|guarda\w*|agenda\w*|vale|bueno|hazlo|asi esta bien|me gusta|excelente|genial|por supuesto)\b/,
    todavia: /^(?:no\b.*\b(?:todavia|aun|ahora)|todavia no|aun no|ahora no|por ahora no|dejal[ao] (?:asi|pendiente|para despues))\b/,
    noVacio: /\b(?:no|gracias|quiero|por|ahora|todavia|aun|la|lo|las|los|me|se|te|es|asi|apruebes|aprueba|guardes|agendes|hagas|gusta|sirve|convence|es[aeo]|est[aeo]|nada|mejor|senor|importa|necesito|hace|falta|mas|ya|pues|porfa|favor|de|para|dejal[ao]|dejemosl[ao]|cancel\w*|olvidal[ao])\b/g,
    no: /^(?:no\b|nop\b|cancel\w*|olvida\w*|dejal[ao]\w*|mejor no|negativ\w*|rechaz\w*|descart\w*|detente|alto|stop|para ya|ya no|nada)/,
    inicio: /^(?:(?:ve|vuelve|volver|ir|regresa\w*|llevame)\s+(?:a|al)?\s*(?:la\s+)?)?(?:inicio|atras|centro de mando|menu|pantalla principal|volver|salir|vuelve|regresa)$/,
    borrar: /\b(?:borr|elimin|limpi|reinici)\w*\s+(?:absolutamente\s+)?(?:todo|la memoria|los datos|mis datos)\b|\bempez\w+ de (?:nuevo|cero)\b/,
    repite: /\b(?:repite\w*|repetir|otra vez|no (?:te )?(?:oi|escuche|entendi)|que dijiste|como dijiste)\b/,
    callar: /\b(?:silencio|callate|sin (?:sonido|voz)|no hables|apaga (?:el sonido|la voz)|quita (?:el sonido|la voz)|mudo)\b/,
    hablar: /\b(?:activa|prende|enciende|pon) (?:el sonido|la voz)\b|\bmas (?:duro|alto|fuerte)\b|\bno te (?:oigo|escucho)\b|\bsub\w* el volumen\b|\bhabla\s*(?:en voz alta|me)?$|\bcon (?:sonido|voz)\b/,
    saludo: /^(?:hola|buen[ao]s?(?:\s+(?:dias?|tardes?|noches?))?|que mas|que hubo|quiubo|hey|hello|hi|saludos|como estas|que tal)\b/,
    gracias: /\b(?:gracias|muy amable|te agradezco|te (?:amo|quiero|adoro)|eres (?:genial|increible|lo maximo|un[ao]? (?:crack|dur[ao]|genio))|que (?:chevere|bien|bacano|genial|bueno)|me encant\w*|(?:muy|tan) bien|buen trabajo|wow|increible)\b/,
    adios: /^(?:chao|adios|hasta (?:luego|manana|pronto)|nos vemos|bye)\b/,
  },
  en: {
    cotiza: /(?:\b(?:make|prepare|create|build|draft|send|get|give|write|do|need|want|generate|put together)\s+(?:me\s+|up\s+)?)?(?:(?:a|an|the|new|another|me)\s+)*\b(?:quot(?:e|ation|es|ing)|estimate|price out|invoice)\b/,
    relleno: /^(?:(?:hi|hey|hello|ok|okay|please|so|i|i'd|id|like|want|need|to|can|could|you|give|get|me|sell|buy|charge|for|of|with|at|and|also|plus|add|it's|its|a price on)\b[\s,]*)+/,
    aPrecio: /(?:^|\s)(?:at|for|@|x|costs?|costing|priced at|price(?: of)?|worth|each at)\s*$/,
    dePrecio: /(?:^|\s)(?:of|in)\s*$/,
    trasPrecio: /^\s*(?:dollars?|bucks|usd|pesos|cop)?\s*(?:,?\s*(?:each|apiece|a piece|per (?:unit|piece|item|person)|a unit))?/,
    esPrecio: /^\s*(?:dollars?|bucks|usd|pesos|cop|each|apiece|per (?:unit|piece))\b/,
    porHora: /^\s*(?:dollars?|bucks|usd|pesos|cop)?\s*(?:an|a|per|each)\s+(hour|day|month|night|week|foot|meter)\b/,
    unidades: /\b(\d+|[a-z]+)\s+(hours|days|months|nights|weeks|feet|meters)\b/,
    sigue: /^\s*(?:,|;|\+|&|and|plus|also|with|along with)\s+/,
    cliente: /(?:\bfor|\bto|\bclient:?(?:\s+(?:is|to|named))?|\bcustomer:?(?:\s+(?:is|to|named))?)\s+(?:the client\s+|my client\s+|our client\s+)?([^,;.\u0001]+)/,
    cola: /\s*\b(?:please|thanks|thank you|now|of|with|an?|and|for|at|the|to)\s*$/,
    articulo: /^(?:the|a|an|some)\s+/,
    dolar: /\bdollars?|\bbucks\b|\busd\b|\$/,
    peso: /\bpesos?\b|\bcop\b/,
    descuento: /(?:\b(?:with|minus|less|apply|give(?: them| it)?|take|and|add)\s+)*(?:a\s+|an\s+)?(@)\s*(?:%|percent)\s*(?:off|discount)|\bdiscount\s+(?:of\s+|by\s+)?(@)(?:\s*(?:%|percent))?(?!\s*(?:dollars|bucks))|(@)\s+discount\b|\b(?:take|knock)\s+(@)\s*(?:%|percent)/,
    sinDescuento: /\b(?:no|without(?: the| a)?|remove the)\s+discount/,
    iva: /(?:(?:\b(?:plus|with|add|include|charge|apply|and)\s+|\+\s*)+|^\s*)(?:the\s+)?(?:(@)\s*(?:%|percent)\s*(?:of\s+)?)?(?:sales\s+)?tax\b(?:\s*(?:of|at)\s*(@)(?:\s*(?:%|percent))?|\s*(@)\s*(?:%|percent))?|(@)\s*(?:%|percent)\s*(?:sales\s+)?tax\b/,
    sinIva: /\b(?:no|without(?: the)?|remove the)\s+(?:sales\s+)?tax\b/,
    ivaBase: 7,
    gente: /\b(?:for|of)\s+(\d+|[a-z]+(?:[ -][a-z]+)?)\s+(?:people|persons|guests|pax|attendees|kids|children|students|employees|adults)\b/,
    porCabeza: /^\s*(?:dollars?|bucks|usd|pesos|cop)?\s*(?:each|apiece|(?:per|a) (?:person|head|guest|kid|child|student|adult|plate))\b/,
    aviso: /^(?:remind|don'?t)/,
    nombre: /\b(?:change|fix|set)\s+the\s+(?:name|person)\s+to\s+(.+)$/,
    luego: /\b(?:later|after|the next day|the following day)\b/,
    antes_: /\b(?:earlier|before)\b/,
    otroDia: /\b(?:the (?:next|following) day|(?:a|one) day (?:later|earlier|after|before))\b/,
    rango: /\b(?:from|between)\s+(@)\s+(?:to|and|until|till)\s+(@)(?!\s*(?:%|percent|dollars|people))/,
    agrega: /^(?:and\s+|yes\s*,?\s*)?(?:add|include|put|also|plus|and)\s+/,
    quita: /\b(?:remove|delete|drop|take off|take out)\s+(?:the\s+)?(.+)$/,
    cantidad: /\b(?:quantity|units|make it|make that|instead|change(?: it)?(?: to)?|only|just|set it|i mean|i meant|meant|actually|sorry|were)\b/,
    precio: /\bprice\b|\beach\b|\bapiece\b|\bper unit\b|\bdollars?\b|\$/,
    menos: /\b(?:take (?:off|out|away)|remove|subtract|drop|reduce(?: it)? by|lower(?: it)? by)\s+(@)(?!\s*(?:%|percent))\s*(?:units?)?$|(@)\s+(?:less|fewer)\b/,
    mas: /\b(?:add|increase(?: it)? by|raise(?: it)? by)\s+(?:another\s+)?(@)(?!\s*(?:%|percent))\s*(?:more\b|units?\b|$)|(@)\s+more\b|\banother\s+(@)/,
    veces: [[/\bdouble\b|\btwice\b/, 2], [/\bhalf\b/, 0.5], [/\btriple\b/, 3]] as [RegExp, number][],
    cambia: /\b(?:change|replace|swap|switch)\s+(.+?)\s+(?:for|with)\s+(.+)$/,
    extra: /^\s*(?:(?:and|but)\s+)?(?:with|plus|add|include|charge)\s+(?:(?:the|a|an|some)\s+)?([a-z][a-z ]{3,30}?)\s+(?:for|at|of)\s+\$?\s*(@)/,
    noExtra: /\b(?:discount|tax|price|quantity|units?|client|customer|total|minutes?|hours?|appointment)\b/,
    sinEso: /\b(?:without|no|don'?t (?:want|include|add)|not)\s+/,
    otroPrecio: /\b(?:change|lower|raise|adjust|reduce|fix)\s+the\s+price\b|\bcheaper\b|\b(?:another|different) price\b|\btoo (?:much|expensive)\b/,
    otraCantidad: /\b(?:change|lower|raise|adjust|reduce|fix)\s+the\s+(?:quantity|amount)\b/,
    total: /^(?:(?:and|so|ok)\s+)*(?:(?:what(?:'?s| is| would be)\s+)?the total|total|how much (?:is|would|does)\s+(?:it|that|this|everything|the quote)(?:\s+(?:in total|altogether|now|be|come to|total))*)$/,
    archivo: /\b(?:download|export|print)\w*\b|\b(?:send me|give me|get me|get|open|show me|i want|generate|save)\s+(?:(?:the|a|it|as|my)\s+)*(?:pdf|file|document)\b|^(?:the\s+|as\s+)?(?:pdf|file|document)$|\b(?:send|email|text) (?:it|that|this) to me\b|\b(?:to|in|on) my calendar\b/,
    manda: /\b(?:send|email|text|forward|share|whatsapp)\s+(?:it|this|that|them|him|her|(?:the|this|my) (?:quote|estimate|appointment|meeting|note|minutes))\b/,
    mueve: /\b(?:move|reschedule|push(?: back)?|change|postpone|delay|bring forward|switch)\b/,
    laCita: /\b(?:the|my|that)\s+(?:appointment|meeting|visit|video call|call|demo|lunch|dinner)\b/,
    ver: /\b(?:show(?: me)?|open|see|view|back to|find|bring up)\s+(?:(?:the|my|that|last|latest)\s+)*(quote|appointment|meeting|note|minutes|timer)\b(?:\s+(?:for|with|from)\s+(.+))?$/,

    cita: /\b(schedule\w*|appointment|meet(?:ing)?|book\w*|calendar|call with|visit|set up|arrange|video call|demo with|lunch|dinner|reserve\w*)\b/,
    citaTipo: /\b(appointment|meeting|visit|video call|call|demo|lunch|dinner)\b/,
    con: /\bwith\s+((?:(?:the|my)\s+)?[^,;.]+?)(?=$|[,;.]|\s{2,}|\s+(?:to|about|for|on|at|in|regarding)\b)/,
    motivo: /\b(?:about|to|for|regarding)\s+(?!\s)([^,;.]+?)(?=$|[,;.]|\s{2,})/,
    citaVerbos: /\b(?:schedule\w*|book\w*|set|up|arrange|create|make|put|add|reserve\w*|please|can|you|i|i've|got|have|need|want|meet|me|a|an|the|my|new|on|calendar|to)\b/g,
    dura: /\b(?:for|lasting)\s+(?=(?:an?|half|\d|one|two|three|fifteen|twenty|thirty|forty|ninety)\b[^,;]*?(?:hour|minute|min))/,

    tarea: /\b(?:remind me(?: to)?|don'?t (?:let me )?forget(?: to)?|(?:add|create|make|new|save)\s+(?:(?:a|another|the|this|new|to my list|to the list|as a)\s+)*(?:task|to-?do|reminder)|add to (?:my|the) list|task|to-?do|i (?:have|need) to|i must|write down|jot down)\b\s*[:,]?\s*(?:to\s+)?/,
    alarma: /\b(?:alarm|wake me|alert me|let me know|notify me|ping me)\b/,
    nota: /\b(?:(?:(?:take|make|write|start|do)\s+(?:some\s+|the\s+)?)?meeting notes|take (?:a |some )?notes?|new note|(?:write|save|record|start|make)\s+(?:a\s+|the\s+)?(?:note|minutes|meeting)|dictat\w+|meeting minutes|(?:take|write|start|keep)\s+(?:the\s+)?minutes|note that|note:)\b\s*(?:(?:of|for|in)\s+(?:the|a|this|my)\s+meeting)?\s*[:,]?\s*(?:that\s+)?/,
    lista: /\bhow many (?:tasks|quotes|appointments|meetings)\b|\bwhat (?:tasks|meetings|appointments|quotes|reminders)\b|\bwhat(?:'s| is| do i have| have i got| else)?\b.*\b(?:pending|left|to do|on my|next|today|due)\b|\bmy (?:tasks|appointments|quotes|day|agenda|list|schedule)\b|\bto-?do list\b|\bsummary\b|\bshow (?:me )?(?:my|the)\b|\bwhat do i have\b/,
    deTareas: /\btasks?\b|\blist\b|\bto-?do\b/,
    deCitas: /\bappointments?\b|\bagenda\b|\bmeetings\b|\bschedule\b|\bcalendar\b/,
    deCotizaciones: /\bquotes\b/,
    hecha: /\b(?:mark|check(?: off)?|complete\w*|finish\w*|done|did)\b|^i(?:'ve)?\s+(?:(?:already|just)\s+)?(?!need|arrived)(?:\w{3,}ed|paid|bought|sent|made|went|got|wrote|took|did|spoke|met)\b/,
    quitar: /\b(?:delete|remove|cancel|erase|drop)\b/,
    todo: /\b(?:all|everything)\b/,
    ordinal: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'],
    ultima: /\blast\b/,
    tareaRuido: /\b(?:mark|check|off|complete\w*|finish\w*|done|did|i|i've|already|just|as|the|delete|remove|cancel|erase|drop|task|one|number|appointment|is)\b/g,

    tiempo: /\b(?:timer|countdown|count(?: down)?|stopwatch|alarm|focus|pomodoro|set|start|wake me|alert me|let me know|notify me)\b/,
    pomodoro: /\b(?:pomodoro|focus)\b/,
    nombreTiempo: /\b(?:for|to)\s+(?!an?\b|\d)([a-z].+)$/,
    alargar: /\b(?:add|plus|more|another|extend)\b/,
    pausa: /\b(?:pause|hold|stop|wait)\b/,
    reinicia: /\b(?:restart|reset|start over|from the (?:top|start)|again)\b/,
    jornada: /\bwhat time did i (?:arrive|get here|leave|check in)\b|\bhow long have i been\b/,
    sigue_: /\b(?:resume|continue|go on|keep going|unpause)\b/,

    llegada: /\bi(?:'m| am| just)? (?:here|arrived|in)\b|\b(?:log|register|record|mark)\s+(?:my\s+|an?\s+)?arrival\b|^(?:my\s+)?arrival$|\bcheck(?:ing)? ?(?:me )?in\b|\bclock(?:ing)? (?:me )?in\b/,
    salida: /\b(?:log|register|record|mark)\s+(?:my\s+|an?\s+)?(?:departure|exit)\b|\bcheck(?:ing)? ?(?:me )?out\b|\bclock(?:ing)? (?:me )?out\b|\bi'?m leaving\b/,

    calcula: /\b(?:how much is|what(?:'s| is)|calculate|add up|multiply|divide|subtract|compute)\b/,
    opera: [[/\bmultiplied by\b|\btimes\b|×|\bx\b/g, '*'], [/\bdivided by\b|\bover\b|÷/g, '/'], [/\bplus\b/g, '+'], [/\bminus\b/g, '-']] as [RegExp, string][],
    porciento: /(@)\s*(?:%|percent)\s*of\s*(?:\$\s*)?(@)/,
    fraccion: [[/\bhalf of\s*(?:\$\s*)?(@)/, 0.5], [/\b(?:double|twice)\s*(?:\$\s*)?(@)/, 2], [/\btriple\s*(?:\$\s*)?(@)/, 3], [/\ba third of\s*(?:\$\s*)?(@)/, 1 / 3], [/\ba quarter of\s*(?:\$\s*)?(@)/, 0.25]] as [RegExp, number][],

    esto: /^(?:it|that|this|them)$/,
    aLista: /\b(?:add|move|put|save)\s+(?:them|it|those|these|that)\s+(?:to|on|in)\s+(?:my|the)\s+(?:tasks?|list|to-?dos?)\b/,

    hora: /\bwhat time (?:is it|do you have)\b|\btell me the time\b|^the time$|\bwhat'?s the time\b/,
    fecha: /\bwhat(?:'s| is)? (?:day|date|the date|today'?s date)\b|\btoday'?s date\b/,
    ayuda: /\bwhat (?:can|do) you do\b|\bwhat can i\b|\bhelp\b|\bhow (?:do you|does (?:this|it)|do i use)\b|\boptions\b|\bexamples?\b|\bwhat should i\b/,
    quien: /\bwho are you\b|\bwhat(?:'s| is) your name\b|\bwhat are you\b|\bintroduce yourself\b|\bare you (?:an? )?(?:ai|robot|real|human|person)\b|^are you\b|\bwhat(?:'s| is) (?:this|the gadget)\b|\b(?:offline|without (?:the )?internet)\b|\b(?:what|which) (?:ai|model|llm|technology)\b/,
    datos: /\b(?:my data|privacy|are you recording|do you record|(?:where|do) (?:does|you) (?:my|store|save|keep|share)|is (?:it|this) (?:safe|secure|private))\b/,
    ocean: /\bdo you (?:guys )?(?:build|make|develop|design|do)\s+(?:websites?|web|software|apps?|ai|chatbots?|bots?|agents?|automations?|marketing)\b|\bwhere are you(?: guys)? (?:located|based|from)\b|\b(?:what (?:is|does)|who (?:is|are)|tell me about|about)\b.*\bocean\b|\bwhat do you (?:guys )?(?:offer|sell)\b|\b(?:your|what) services\b|\bwho (?:made|built|created) you\b/,
    precioDe: /\b(?:how much (?:does|do|is it|are you)|when (?:can i|will (?:it|you)|do you (?:launch|ship))|available|release date|pre-?order|what(?:'s| is) the price|pricing|prices?|buy (?:it|one|this|you)|where can i (?:buy|get)|for sale|cost)\b/,
    persona: /\b(?:a demo|your (?:phone|email|number)|phone number|how (?:do|can) i (?:contact|reach)|how much (?:do|would) you (?:guys )?charge|(?:talk|speak) (?:to|with)|contact(?: you| ocean)?|call me|a human|a person|an agent|whatsapp|support|customer service|someone real)\b/,
    afuera: /^(?:(?:please|can you|could you|ok|hey)\s+)*(?:(?:call|phone|ring|text|email|message|whatsapp)\s+(?!me\b|you\b|with\b|a person|someone|an agent)\S+|(?:send|write)\s+(?:an?\s+|the\s+|this\s+)?(?:email|message|text|whatsapp|sms)\b)/,
    casa: /\bturn (?:on|off) the (?:lights?|ac|tv|heating)\b/,
    clima: /\b(?:weather|rain|temperature|forecast|news|music|song|joke|search|google|look up|translate|recommend)\b/,
    pregunta: /^(?:and\s+)?(?:what|which|who|whose|where|when|why|how)\b/,

    si: /^(?:(?:oh|well|and)\s+)?(?:yes|yeah|yep|yup|sure|ok|okay|go ahead|do it|perfect|correct|exactly|confirm\w*|approve\w*|accept\w*|sounds good|looks good|that works|right|great|save it|book it|of course|please do|absolutely)\b/,
    todavia: /^(?:(?:don'?t|do not|no|not)\b.*\b(?:yet|now)|not yet|leave it (?:pending|for later)|hold on)\b/,
    noVacio: /\b(?:no|not|thanks|thank|you|don'?t|do|want|it|that|this|now|yet|approve|save|book|like|need|please|it's|its|okay|fine|never|mind|leave|for|the|time|being|i|cancel)\b/g,
    no: /^(?:no\b|nope\b|cancel\w*|never ?mind|forget it|leave it|reject\w*|discard\w*|stop\b|don'?t\b|nothing)/,
    inicio: /^(?:(?:go|take me|back)\s+(?:to\s+)?(?:the\s+)?)?(?:home|back|main screen|command center|menu|start screen|go back|exit)$/,
    borrar: /\b(?:erase|delete|clear|wipe|reset)\s+(?:everything|all(?: of it| my data)?|my data|memory)\b|\bstart over\b/,
    repite: /\b(?:repeat|say (?:that|it) again|again please|what did you say|come again|pardon|didn'?t (?:hear|catch|get) (?:you|that))\b/,
    callar: /\b(?:mute|be quiet|silence|no sound|stop talking|turn off (?:the )?(?:sound|voice))\b/,
    hablar: /\b(?:unmute|turn on (?:the )?(?:sound|voice)|speak (?:up|louder)|louder|talk to me|with (?:sound|voice))\b/,
    saludo: /^(?:hi|hello|hey|good (?:morning|afternoon|evening)|what'?s up|how are you|howdy|hola)\b/,
    gracias: /\b(?:thanks|thank you|appreciate it|(?:i )?love (?:you|it|this)|you(?:'re| are) (?:awesome|amazing|great|the best)|good job|well done|nice work|amazing|awesome|wow)\b/,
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
function venta({ o, t, lang }: Texto, g: Reglas, ahora: Date, pidio = false): Venta {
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
    // «cambio de aceite 120 mil y balanceo 60 mil»: sin «a», pero con cara de precio y nada detrás
    const solo = /^\s*(?:(?:mil|pesos|dollars)\b\s*)?(?:$|[,;+]|(?:y|e|mas|and|plus|para|for|con|with)\s)/.test(tras)
    const pegado = pidio && solo && ((n.v >= 1000 && /[a-z]{3,}\s*$/.test(cabeza) && !/\b(?:talla|ref|referencia|modelo|numero|size|model|de|del|of)\s*$/.test(cabeza)) || (v.renglones.length > 0 && /^\s*(?:(?:el|la|un|una|the|a)\s+)?[a-z]{4,}(?:\s+[a-z]+){0,3}\s+(?:de|of)\s*$/.test(cabeza)))
    const fuerte = Boolean(signo) || pegado || g.aPrecio.test(cabeza) || g.esPrecio.test(tras)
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
    // «una boda para 80 personas a 120 mil por persona» son 80 a 120 mil
    const gente = base.match(g.gente), cadaUno = tras.match(g.porCabeza)
    if (gente && cadaUno && cant === 1) cant = numeros(gente[1], lang)[0]?.v || 1
    const cola = Math.max((u ?? tras.match(g.trasPrecio))?.[0].length ?? 0, cadaUno?.[0].length ?? 0)
    v.renglones.push({ que: mayus(que), cantidad: Math.max(1, Math.round(cant * 100) / 100), precio: n.v })
    if ((q && !q.art) || (gente && cadaUno)) v.dichos++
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
  // «de 2 a 3»: empieza a las 2 y dura una hora
  const ra = conArroba(t, lang).caza(g.rango)
  if (ra && ra.v.length === 2 && ra.v.every((x) => x >= 1 && x <= 24)) {
    min = ((ra.v[1] - ra.v[0] + 12) % 12 || 12) * 60
    r = t.slice(0, ra.i) + `${lang === 'es' ? 'a las' : 'at'} ${ra.v[0]}`.padEnd(ra.j - ra.i).slice(0, ra.j - ra.i) + t.slice(ra.j)
  }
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
  else if (/^\s*(?:sum|add)\w*\b/.test(t)) s = s.replace(/(\d)\s*(?:,|\by\b|\band\b|\bcon\b)\s*(?=\d)/g, '$1 + ')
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

/** de qué renglón habla: «las gorras», «los vasos». Devuelve dónde lo nombra, para saber si el número es suyo */
function nombrado(t: string, rs: Renglon[] | undefined): { i: number; fin: number; de: number } | null {
  let mejor: { i: number; fin: number; de: number; n: number } | null = null
  const raices = (s: string) => llano(s).split(/[^a-z]+/).filter((w) => w.length > 3).map((w) => w.replace(/(?:es|s)$/, '').slice(0, 7))
  for (const [i, x] of (rs ?? []).entries()) {
    const hits = raices(x.que).map((w) => t.match(new RegExp(`\\b${w}[a-z]*`))).filter((m): m is RegExpMatchArray => Boolean(m))
    if (!hits.length || (mejor && mejor.n >= hits.length)) continue
    mejor = { i, n: hits.length, de: Math.min(...hits.map((m) => m.index!)), fin: Math.max(...hits.map((m) => m.index! + m[0].length)) }
  }
  return mejor
}

/** lo que se puede corregir de la cotización que está en pantalla */
function ajuste(x: Texto, crudo: string, g: Reglas, ahora: Date, ctx: Contexto): Orden | null {
  const { t, lang } = x
  // el verbo sale antes: «agrégale el envío a 15.000» es un envío, no un «agrégale el envío»
  const v = venta({ o: x.o, t: t.replace(g.agrega, (s) => ' '.repeat(s.length)), lang }, g, ahora, ctx.falta === 'renglones')
  const a: Extract<Orden, { t: 'ajustar' }> = { t: 'ajustar', desc: v.desc, iva: v.iva, cliente: v.cliente }
  const cambio = t.match(g.cambia)
  const de = cambio && nombrado(cambio[1], ctx.renglones)
  // «cambia las gorras por 12 vasos a 8 mil»: sale uno y entra otro
  if (cambio && de) {
    const i = t.lastIndexOf(cambio[2]), nuevo = { o: x.o.slice(i), t: t.slice(i), lang }, w = venta(nuevo, g, ahora)
    const agrega = w.renglones.length ? w.renglones : sinPrecio(nuevo, w.resto, g)
    if (agrega.length) return { t: 'ajustar', quita: de.i + 1, agrega, moneda: w.moneda }
  }
  const nom = nombrado(t, ctx.renglones)
  if (nom && ctx.renglones!.length > 1 && g.sinEso.test(crudo.slice(0, nom.de))) return { t: 'ajustar', quita: nom.i + 1 }
  // «con envío de 15 mil»: un renglón más, no el precio de lo que ya hay
  const k0 = conArroba(t, lang), ex = k0.r.match(g.extra)
  if (ex && !nom && !g.noExtra.test(ex[1]) && !/@/.test(ex[1])) {
    const n = k0.caza(g.extra)!, i = t.indexOf(ex[1].trim())
    if (n.v.length === 1 && i >= 0) return { ...a, agrega: [{ que: mayus(pule(x.o.slice(i, i + ex[1].trim().length))), cantidad: 1, precio: n.v[0] }], moneda: v.moneda }
  }
  const act = nom ? ctx.renglones![nom.i] : ctx.renglon
  if (nom && ctx.renglones!.length > 1) a.cual = nom.i
  // «súmale 10», «quítale 5», «el doble»: sobre lo que hay. Un número con cara de precio cambia el precio
  if (act && !v.dichos && a.desc === undefined && a.iva === undefined) {
    const k = conArroba(t, lang)
    for (const [rx, signo] of [[g.menos, -1], [g.mas, 1]] as const) {
      const m = k.caza(rx)
      if (m?.v.length !== 1) continue
      const n = m.v[0], deLinea = nom || !/^\s*(?:de\s+)?[a-z]{4}/.test(t.slice(m.j))
      if (!deLinea) break
      const enPrecio = g.precio.test(t) || /\$/.test(t) || (act.precio >= 1000 && n >= 100 && n > act.cantidad)
      return enPrecio ? { ...a, precio: Math.max(0, act.precio + signo * n) || act.precio } : { ...a, cantidad: Math.max(1, act.cantidad + signo * n) }
    }
    if (!numeros(t, lang).some((n) => !n.art) && t.split(/\s+/).filter(Boolean).length < 6)
      for (const [rx, k] of g.veces) if (rx.test(t)) return { ...a, cantidad: Math.max(1, Math.round(act.cantidad * k)) }
  }
  // «las gorras a 10 mil» es el precio de las que ya están, no otras gorras
  if (v.renglones.length && (v.dichos || (g.agrega.test(t) && !nom) || ctx.falta === 'renglones')) {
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
    if (c.n || (c.que && !g.esto.test(c.que))) return { ...a, quita: c.n ?? c.que }
  }
  // «cámbialo a 15.000» no es un producto llamado «cámbialo»
  let r = v.renglones.length ? t : v.resto
  const ns = numeros(r, lang).filter((n) => !n.art)
  if (ns.length === 1 && (nom || !cuando(r, lang, ahora))) {
    const n = ns[0].v, antes = r.slice(0, ns[0].i), tras = r.slice(ns[0].j)
    // «agrega 5 gorras»: un producto nuevo, sin precio todavía
    if (!nom && g.agrega.test(t) && /^\s*[a-z]{3}/.test(tras) && !/^\s*(?:mas|more|unidades|units|pesos|dolar|dollar)/.test(tras) && !/\$\s*$/.test(antes)) return { ...a, agrega: sinPrecio(x, r.replace(g.agrega, (s) => ' '.repeat(s.length)), g) }
    const cerca = (p: number) => (p > 0 ? Math.abs(Math.log(n / p)) : 99)
    // «cámbialo a 25» es la cantidad y «cámbialo a 15.000» es el precio: decide lo que diga y, si no dice, a cuál se parece
    // «8 gorras»: el número pegado al nombre es la cantidad
    const suyo = nom && nom.de >= ns[0].j && !r.slice(ns[0].j, nom.de).trim()
    const precio = !suyo && (g.precio.test(r) || /\$\s*$/.test(antes) || g.esPrecio.test(tras) || (act ? ctx.falta === 'precio' || (!/\b(?:unidades|units|cantidad|quantity)\b/.test(r) && cerca(act.precio) < cerca(act.cantidad)) : false))
    const sueltas = r.replace(/[^a-z]/g, ' ').split(/\s+/).filter((w) => w.length > 3).length
    if (precio && (ctx.falta === 'precio' || g.precio.test(r) || g.cantidad.test(r) || nom || sueltas < 3)) a.precio = n
    else if (n > 0 && (g.cantidad.test(r) || nom || sueltas < 2)) {
      a.cantidad = /^\s*(?:mas|more)\b/.test(tras) && act ? act.cantidad + n : n
    }
  } else if (!ns.length && g.agrega.test(t) && !hay({ d: a.desc, i: a.iva, c: a.cliente })) {
    const ren = sinPrecio(x, r.replace(g.agrega, (s) => ' '.repeat(s.length)), g)
    if (ren.length && !g.si.test(t)) return { ...a, agrega: ren }
  }
  if (v.moneda && a.precio === undefined && !ns.length && /\b(?:en|in|a|to)\b/.test(t)) a.moneda = v.moneda
  else if (a.precio !== undefined) a.moneda = v.moneda
  return hay({ ...a, t: undefined, cual: undefined }) ? a : null
}

const CUENTA = /\b(?:cuent\w*|temporizador|cronometr\w*|avisa\w*|pomodoro|timer|countdown|count|remind)\b/
const POR_HORAS = /^(?:horas?|hours?)\b|小时/i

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
    if (g.reinicia.test(plano) && palabras < 6 && !d) return { t: 'reinicia' }
    if (g.sigue_.test(plano) && palabras < 4) return { t: 'sigue' }
  }
  if (ctx.falta === 'tiempo') {
    const d = duracion(t, lang) ?? (numeros(t, lang).length === 1 && palabras < 3 ? { seg: numeros(t, lang)[0].v * 60 } : null)
    if (d) return { t: 'tiempo', seg: d.seg }
  }
  // «cuenta 5 minutos» arranca un temporizador aunque haya una cita o una cotización en pantalla
  const pideCuenta = CUENTA.test(t)
  // y «que sean 15 horas» es la cantidad, si lo que se cotiza va por horas
  const enHoras = !pideCuenta && (POR_HORAS.test(ctx.renglon?.que ?? '') || /\b(?:horas?|hours?)\s+(?:de|of)\s+[a-z]/.test(t))
  if (ctx.vista === 'cotizacion' && !g.nota.test(t) && !g.tarea.test(t) && !(g.cita.test(t) && cuando(t, lang, ahora)) && (enHoras || !duracion(t, lang))) {
    const nueva = g.cotiza.test(t) && venta({ o, t: t.replace(g.cotiza, (s) => ' '.repeat(s.length)), lang }, g, ahora).renglones.length > 0
    if (!nueva && !g.lista.test(t) && !g.manda.test(t) && !g.archivo.test(t) && !(g.calcula.test(t) && calculo(x, g))) {
      if (g.total.test(plano)) return { t: 'total' }
      if (!numeros(t, lang).some((n) => !n.art)) {
        if (g.otroPrecio.test(plano)) return { t: 'pregunta', de: 'precio' }
        if (g.otraCantidad.test(plano)) return { t: 'pregunta', de: 'cantidad' }
      }
      const a = ajuste({ o, t: t.replace(sinNo, (s) => ' '.repeat(s.length)), lang }, t, g, ahora, ctx)
      if (a) return a
    }
  }
  if (ctx.vista === 'cita' && !pideCuenta && !g.cotiza.test(t) && !g.tarea.test(t) && !g.nota.test(t) && !g.lista.test(t)) {
    const otra = g.citaTipo.test(t) && /\b(?:otra|nueva|another|new)\b/.test(t)
    if (!otra && !g.manda.test(t) && !g.archivo.test(t) && !g.quitar.test(t) && !g.ver.test(plano)) {
      const n = t.match(g.nombre)
      if (n) return { t: 'mover', con: mayus(pule(o.slice(n.index! + n[0].length - n[1].length)).replace(new RegExp(g.articulo.source, 'i'), '')) }
      // «una hora más tarde», «al otro día», «más temprano»
      const signo = g.luego.test(t) ? 1 : g.antes_.test(t) ? -1 : 0
      if (signo && palabras < 9 && !cuando(t.replace(g.otroDia, ' '), lang, ahora)?.dia) return { t: 'mover', corre: signo * (g.otroDia.test(t) ? 1440 : Math.round((duracion(t, lang)?.seg ?? 1800) / 60)) }
      // «mueve la cita para el jueves» no es una cita nueva
      const mueve = g.mueve.test(t)
      let tt = mueve ? t.replace(g.mueve, (s) => ' '.repeat(s.length)).replace(g.laCita, (s) => ' '.repeat(s.length)) : t
      // «change it to 4»: ese «to» es la hora
      if (mueve && lang === 'en' && !cuando(tt, lang, ahora)) tt = tt.replace(/\bto(?= \d)/, 'at')
      const c = cita({ o, t: tt.replace(sinNo, (s) => ' '.repeat(s.length)), lang }, g, ahora) as Extract<Orden, { t: 'cita' }>
      if (mueve && (c.cuando || c.min || g.laCita.test(t))) return { t: 'mover', cuando: c.cuando, min: c.min, ...(c.con ? { cual: c.con } : {}) }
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
  if (g.aLista.test(plano)) return { t: 'atareas' }
  const ver = plano.match(g.ver)
  if (ver) return { t: 'ver', cosa: /^(?:cotizacion|quote)$/.test(ver[1]) ? 'cotizacion' : /^(?:nota|acta|note|minutes)$/.test(ver[1]) ? 'nota' : /^(?:temporizador|timer)$/.test(ver[1]) ? 'tiempo' : 'cita', ...(ver[2] ? { de: ver[2] } : {}) }
  // «agrega a mi calendario una reunión mañana a las 3» es una cita nueva; «agrégala a mi calendario», el archivo
  const avisa = g.aviso.test(plano)
  if (g.archivo.test(t) && !avisa && !cuando(t, lang, ahora) && palabras < 9) return { t: 'archivo' }
  // «hay que mandarla» es algo por hacer, y «mándala mañana a las 9» también: eso no se deja listo ahora
  const iManda = t.search(g.manda), antesDeber = t.search(g.tarea)
  if (iManda >= 0 && !avisa && !(antesDeber >= 0 && antesDeber < iManda) && !g.cotiza.test(t.slice(0, 14)) && palabras < 12) {
    const cosa = ctx.vista === 'cotizacion' ? (lang === 'es' ? 'la cotización' : 'the quote') : ctx.vista === 'cita' ? (lang === 'es' ? 'la cita' : 'the appointment') : ''
    const m = t.match(g.manda)!
    const resto = pule(o.slice(m.index! + m[0].length))
    return { ...(cuando(t, lang, ahora) ? { t: 'afuera' as const } : { t: 'enviar' as const, por: medio(t) }), que: cosa ? `${lang === 'es' ? 'Enviar' : 'Send'} ${cosa}${resto ? ` ${resto}` : ''}` : mayus(pule(o)) }
  }
  if (g.mueve.test(t) && g.laCita.test(t)) {
    const c = cita({ o, t: t.replace(g.mueve, (s) => ' '.repeat(s.length)).replace(g.laCita, (s) => ' '.repeat(s.length)), lang }, g, ahora) as Extract<Orden, { t: 'cita' }>
    return { t: 'mover', cuando: c.cuando, min: c.min, ...(c.con ? { cual: c.con } : {}) }
  }
  // «agenda una reunión mañana a las 3 para revisar la cotización» es una cita; «recuérdame cotizar el lunes», una tarea
  const iCot = t.search(g.cotiza), iCita = t.search(g.cita), iTar = t.search(g.tarea)
  const antesCita = iCita >= 0 && iCita < iCot && Boolean(cuando(t, lang, ahora))
  const antesTarea = iTar >= 0 && iTar < iCot && (g.aviso.test(t.slice(iTar)) || (/^(?:tengo|hay|debo|i )/.test(t.slice(iTar)) && !/\d/.test(t)))
  const conCotiza = iCot >= 0 && !antesCita && !antesTarea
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
    const v = venta({ o, t: sinDisparo, lang }, g, ahora, conCotiza)
    // sin la palabra «cotiza», solo cuenta si dijo cuántos: «almuerzo a la 1» no es una venta
    if ((v.renglones.length && (conCotiza || (v.dichos === v.renglones.length && !duracion(t, lang) && !antesCita && !(g.cita.test(t) && cuando(t, lang, ahora))))) || (conCotiza && !/\bcotizaciones\b|\bquotes\b/.test(t))) {
      const ren = v.renglones.length ? v.renglones : sinPrecio(x, v.resto, g)
      return { t: 'cotizar', renglones: ren, ...(v.cliente ? { cliente: v.cliente } : {}), ...(v.moneda ? { moneda: v.moneda } : {}), ...(v.desc ? { desc: v.desc } : {}), ...(v.iva ? { iva: v.iva } : {}) }
    }
  }
  if (g.jornada.test(plano)) return { t: 'jornada' }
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
    // «set an alarm for 5»: ese «for» es la hora
    const ta = lang === 'en' && !cuando(t, lang, ahora) ? t.replace(/\bfor(?= \d)/, ' at') : t
    const c = cuando(ta, lang, ahora)
    if (c) {
      const r = asunto({ o, t: ta.replace(g.alarma, (s) => ' '.repeat(s.length)).replace(lang === 'es' ? /^\s*(?:(?:pon\w*|una?|me|quiero|crea\w*|activa\w*)\s+)+/ : /^\s*(?:(?:set|an?|the|me|create|put|please)\s+)+/, (s) => ' '.repeat(s.length)), lang }, g, ahora)
      return { t: 'tarea', que: r.que.length > 3 ? r.que : lang === 'es' ? 'Alarma' : 'Alarm', cuando: c }
    }
  }
  if (!esTarea && /\b(?:temporizador|timer|cronometro|countdown|stopwatch)\b/.test(t)) return { t: 'tiempo', seg: 0 }
  // «anótame una cita con Rosa a las 6» es una cita, aunque diga «anótame»
  if (esTarea && /^\s*(?:anot|apunt|agreg|pon|add|put)/.test(esTarea[0]) && g.citaTipo.test(t) && cuando(t, lang, ahora)) return cita(x, g, ahora)
  if (esTarea && /^\s*(?:anot|apunt|write down|jot down)/.test(esTarea[0]) && palabras > 12) return { t: 'nota', texto: mayus(pule(o.slice(esTarea.index! + esTarea[0].length))) }
  if (esTarea && !(g.lista.test(plano) && /\bque\b|\bwhat\b/.test(plano) && palabras < 8 && esTarea.index! > 0)) {
    const r = asunto({ o, t: borra(t, esTarea.index!, esTarea.index! + esTarea[0].length), lang }, g, ahora)
    if (r.que || !g.lista.test(plano)) return { t: 'tarea', ...r }
  }
  const lista = (): Orden => ({ t: 'lista', de: g.deCotizaciones.test(t) ? 'cotizaciones' : g.deCitas.test(t) ? 'citas' : g.deTareas.test(t) ? 'tareas' : 'todo' })
  if (g.quitar.test(t) && (palabras > 1 || /^(?:borr|elimin|quit|delet|eras|remov)/.test(plano))) {
    const cosa = /\b(?:cita|reunion|appointment|meeting)\b/.test(t) ? 'cita' : /\b(?:cotizacion|quote)\b/.test(t) ? 'cotizacion' : /\b(?:temporizador|cronometro|timer|cuenta)\b/.test(t) ? 'tiempo' : undefined
    const q = cual(plano, g, lang)
    if (!cosa && !q.n && (!q.que || g.esto.test(q.que))) return /\bcancel/.test(plano) ? { t: 'no' } : { t: 'quitar' }
    return { t: 'quitar', ...(cosa ? { cosa } : q) }
  }
  if (g.hecha.test(t) && !g.cita.test(t)) return { t: 'hecha', ...cual(plano, g, lang) }
  if (g.lista.test(plano)) return lista()
  if (g.cita.test(t)) return cita(x, g, ahora)

  // ---- 4. preguntas ----
  for (const q of ['hora', 'fecha', 'datos', 'quien', 'ocean', 'persona', 'ayuda', 'clima'] as const) if (g[q].test(plano)) return { t: q }
  if (g.casa.test(plano)) return { t: 'afuera', que: mayus(pule(o)) }
  if (g.precioDe.test(plano)) return { t: 'precio' }
  if (g.adios.test(plano)) return { t: 'adios' }
  if (g.gracias.test(plano)) return { t: 'gracias' }
  if (palabras < 7 && g.si.test(plano)) return { t: 'si' }
  // «no la apruebes todavía»: ni se aprueba ni se borra
  if ((ctx.vista === 'cotizacion' || ctx.vista === 'cita') && palabras < 8 && g.todavia.test(plano)) return { t: 'luego' }
  // «no, gracias» cancela; «no quiero el envío» habla de otra cosa
  if (palabras < 7 && g.no.test(plano) && (!/^no\b|^don/.test(plano) || plano.replace(g.noVacio, ' ').replace(/[^a-z]/g, '').length < 3)) return { t: 'no' }
  if (g.saludo.test(plano) && palabras < 7) return { t: 'saludo' }

  // «almuerzo con Pedro mañana a la 1»: hay hora y hay asunto, es una cita. «pagar el arriendo el viernes»: solo el día, una tarea
  const c = cuando(t, lang, ahora)
  const asuntoSolo = c ? pule(tapa(t, c.usa)).replace(/[^a-z]/g, '').length : 0
  if (c?.hora && asuntoSolo > 3) return cita(x, g, ahora)
  if (c?.dia && asuntoSolo > 5 && palabras < 14 && !/\b(?:hoy|today)\b|\?/.test(t) && !/[¿?]/.test(o)) return { t: 'tarea', ...asunto(x, g, ahora) }
  // una pregunta cualquiera se contesta con la verdad: aquí no hay internet
  if (g.pregunta.test(plano) && palabras > 2 && !/\b(?:opinas|piensas|crees|think|opinion)\b/.test(plano)) return { t: 'clima', vaga: true }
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
/** con una cita en pantalla, esto ya es otra cosa y no un cambio de hora */
const OTRA_ZH = /报个?价|估价|提醒|任务|待办|计时|定时|专注|番茄|笔记|记录|纪要|听写|打卡|签到|签退|到了|到岗|下班|有什么|哪些|几点了|几号|多少|删除|清除|清空|声音|主页|再约|另约|新的/

/** «20件T恤，每件18美元»: cuántos, qué y a cuánto. Los clasificadores del chino van en una sola lista */
const NUM_ZH = '[\\d.,零一二两三四五六七八九十百千万]+', UNI_ZH = '件个台份套把张箱瓶杯本双条支天次顶只辆部面幅盏包盒碗束位名节'
const RENGLON_ZH = new RegExp(`(${NUM_ZH})(?:小时|[${UNI_ZH}])的?([^\\d,，。、每单各共给为]{1,14}?)[,，]?(?:每(?:小时|[${UNI_ZH}])?|单价|各|一[${UNI_ZH}])?(?:是|为)?\\$?(${NUM_ZH})(?:美元|美金|比索|元|块|usd|cop)?`, 'gi')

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
  const iva = imp ? Number(imp[1] ?? imp[2]) : /不含税|免税|去掉税|不要税/.test(t) ? 0 : /加税|含税/.test(t) ? 7 : undefined
  const renglones: Renglon[] = []
  for (const m of o.matchAll(RENGLON_ZH))
    renglones.push({ que: m[2].replace(/的$/, '') + (/^[^\u4e00-\u9fff]*[\d零一二两三四五六七八九十百千万]小时/.test(m[0]) ? '（小时）' : ''), cantidad: numeros(m[1], 'zh')[0]?.v || 1, precio: numeros(m[3], 'zh')[0]?.v || 0 })
  const cotiza = /报个?价|估价/.test(t)
  // «不对，是25件»: corrige, no cancela
  if (ctx.vista === 'cotizacion' || ctx.vista === 'cita') {
    const m = t.match(/^(?:不对|不是|错了|抱歉|对不起|不好意思)[,，。、]?(?=.*\d|.*[一二两三四五六七八九十])/)
    if (m) return leerZh(o.slice(m[0].length), ahora, ctx)
  }
  if (/再说一遍|重复一遍|没听清|没听懂/.test(t)) return { t: 'repite' }
  if ((ctx.vista === 'cotizacion' || ctx.vista === 'cita') && /^(?:先不|先别|还不|暂时不|等一下|先放着|以后再说)/.test(t)) return { t: 'luego' }
  if (/^(?:删除|删掉|去掉|清除)(?:它|这个|这份)?$/.test(t)) return { t: 'quitar' }
  const quita = t.match(/^(?:取消|删除|删掉)(?:这个|那个|这份|我的)?(会议|预约|日程|会面|报价|计时器?)$/)
  if (quita) return { t: 'quitar', cosa: /报价/.test(quita[1]) ? 'cotizacion' : /计时/.test(quita[1]) ? 'tiempo' : 'cita' }
  if (/(?:把|将)?(?:它们|这些|任务).*(?:加到|放到|添加到|存到).*(?:任务|待办|清单)/.test(t)) return { t: 'atareas' }
  if (/下载|导出|打印|(?:给我|发我|要)(?:pdf|文件)|^(?:pdf|文件)$|(?:加到|添加到|放到)(?:我的)?日历/.test(t) && !c) return { t: 'archivo' }
  const ver = t.match(/^(?:打开|看看?|显示|查看|回到)(?:一下)?(?:我的|那个|那份|最后的?)?(报价|预约|会议|日程|记录|纪要|计时器)$/)
  if (ver) return { t: 'ver', cosa: /报价/.test(ver[1]) ? 'cotizacion' : /记录|纪要/.test(ver[1]) ? 'nota' : /计时/.test(ver[1]) ? 'tiempo' : 'cita' }
  // «发给Carlos»: mandar algo sale de la web
  if (!cotiza && /(?:发给|发送给|寄给|转发给|分享给)|(?:发|寄)(?:邮件|短信|微信|出去)|(?:用|通过)\s*(?:whatsapp|微信|邮件|邮箱).{0,4}(?:发|寄|分享)|^(?:把)?(?:它|这个|这份|报价|报价单|预约|纪要)?(?:分享|转发|发送)(?:出去|一下|报价|报价单|纪要|它)?$/.test(t)) return { t: 'enviar', por: medio(t), que: (ctx.vista === 'cotizacion' ? '把报价' : ctx.vista === 'cita' ? '把预约' : '') + o.replace(/^(?:请|帮我|把)?(?:它|报价|这个)?/, '') }
  if (/改期|改到|推迟|提前|挪到|换到/.test(t) && (ctx.vista === 'cita' || /预约|会议|会面|开会/.test(t))) {
    const con = m1(/(?:和|跟|与)([^\d,，。]{1,10}?)(?=的|改|推|提|挪|换|[\d,，。]|$)/)
    return { t: 'mover', cuando: c ?? undefined, ...(con ? { cual: con } : {}) }
  }
  if (ctx.vista === 'cotizacion') {
    const a = { t: 'ajustar' as const, desc, iva }
    if (/^(?:那|一共|总共|总价|合计|全部)?(?:是|要)?多少(?:钱)?$|^(?:总价|合计|总共|一共)$/.test(t)) return { t: 'total' }
    // «帽子改成10件», «帽子单价10美元»: habla de uno de los renglones
    const i = (ctx.renglones ?? []).findIndex((x) => o.includes(x.que.replace(/（小时）$/, '')))
    const act = i >= 0 ? ctx.renglones![i] : ctx.renglon
    const cual = i >= 0 && ctx.renglones!.length > 1 ? { cual: i } : {}
    if (i >= 0 && /去掉|删除|删掉|不要/.test(t)) return { t: 'ajustar', quita: i + 1 }
    if (act && ns.length === 1 && !renglones.length && desc === undefined && iva === undefined) {
      const mas = /(?:再加|多加|加上?|增加|多来)[\d.,零一二两三四五六七八九十百千万]+/.test(t), menos = /(?:减少?|少)[\d.,零一二两三四五六七八九十百千万]+/.test(t)
      const precio = /单价|价格|每|元|块|\$/.test(t)
      if (mas || menos) return { t: 'ajustar', ...cual, ...(precio ? { precio: Math.max(0, act.precio + (menos ? -1 : 1) * ns[0].v) || act.precio } : { cantidad: Math.max(1, act.cantidad + (menos ? -1 : 1) * ns[0].v) }) }
      if (i >= 0) return { t: 'ajustar', ...cual, ...(precio ? { precio: ns[0].v, moneda } : { cantidad: ns[0].v }) }
    }
    const extra = o.match(new RegExp(`^(?:再|另外|还要)?(?:加上?|外加|含)([^\\d,，。、加]{1,10}?)\\$?(${NUM_ZH})(?:美元|美金|元|块|比索)$`))
    if (extra && i < 0 && !/税|折/.test(extra[1]) && !new RegExp(`^${NUM_ZH}`).test(extra[1])) return { t: 'ajustar', agrega: [{ que: extra[1], cantidad: 1, precio: numeros(extra[2], 'zh')[0]?.v ?? 0 }] }
    if (act && !/\d/.test(t) && /(?:改|换|调|降低|提高)(?:一下)?(?:单价|价格)|便宜|太贵/.test(t)) return { t: 'pregunta', de: 'precio' }
    if (act && !ns.length && /(?:改|换|调|减少|增加)(?:一下)?数量/.test(t)) return { t: 'pregunta', de: 'cantidad' }
    if (act && !ns.length && /翻倍|加倍/.test(t)) return { t: 'ajustar', ...cual, cantidad: act.cantidad * 2 }
    if (act && !ns.length && /减半|一半/.test(t)) return { t: 'ajustar', ...cual, cantidad: Math.max(1, Math.round(act.cantidad / 2)) }
    const cliente = m1(/^(?:客户(?:是|改成|叫)?|(?:这)?是给|给)([^\d,，。]{2,16}?)(?:的)?$/)
    if (cliente && !cotiza) return { t: 'ajustar', cliente }
    if (renglones.length && !/报价|报个价|估价/.test(t)) return { ...a, agrega: renglones, moneda }
    if (desc !== undefined || iva !== undefined) return a
    // solo es la cantidad (o el precio) si la frase no trae nada más: «记笔记：周五…» no son cinco sillas, y «5分钟» es tiempo
    const suelta = !t.replace(/[\d.,零一二两三四五六七八九十百千万半]+/g, '').replace(/(?:改|换|变|调)[成为到]?|数量|单价|价[格钱]|总共|一共|帮我|还是|最好|小时|美[元金]|比索|usd|cop|[共要就来吧了的是为每各请件个台份套把张箱瓶杯本双条支天次顶只辆部面幅盏包盒碗束位名节元块$,，。.!！?？]/g, '')
    if (ns.length === 1 && suelta && (!d || POR_HORAS.test(ctx.renglon?.que ?? ''))) return /单价|价格|每|元|块|\$/.test(t) || ctx.falta === 'precio' ? { ...a, precio: ns[0].v, moneda } : { ...a, cantidad: ns[0].v }
  }
  if (ctx.vista === 'cita' && t.length < 16 && !OTRA_ZH.test(t) && (c || d)) return { t: 'mover', cuando: c ?? undefined, min: c ? undefined : Math.round(d!.seg / 60) }
  if (ctx.vista === 'tiempo') {
    if (d && /加|再/.test(t)) return { t: 'alargar', seg: d.seg }
    if (/暂停|停/.test(t)) return { t: 'pausa' }
    if (/重新|重来|再来一次/.test(t) && !d) return { t: 'reinicia' }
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
  const nota = frase.trim().match(/(?:记笔记|做笔记|做记录|会议纪要|会议记录|开始会议|听写|记录一下)[:：,，\s]*([\s\S]*)$/)
  if (nota) return nota[1].length > 2 ? { t: 'nota', texto: nota[1] } : { t: 'nota' }
  if (/几点(?:到|来|走)|到了多久|待了多久/.test(t)) return { t: 'jornada' }
  if (/下班|签退|登记离开|^我(?:先|要)?走了$|我离开了/.test(t)) return { t: 'salida' }
  if (/我到了|到岗|签到|打卡|登记到达/.test(t)) return { t: 'llegada' }
  if (/提醒我|别忘|待办[:：]|添加任务|新任务|记住要/.test(t)) {
    let r = o
    if (c) r = [...o].map((x, i) => (c.usa.some(([a, b]) => i >= a && i < b) ? '' : x)).join('')
    return { t: 'tarea', que: pule(r.replace(/请|提醒我|别忘了?|待办[:：]|添加任务|新任务|记住要|要记得/g, '')), ...(c ? { cuando: c } : {}) }
  }
  if (/^(?:请|帮我|麻烦)?(?:打电话给|给.{1,16}(?:打电话|发(?:消息|短信|邮件|微信))|呼叫|发(?:消息|短信|邮件|微信)给|联系(?!客服|你们|人工|方式))/.test(t) && !/给我打/.test(t)) return { t: 'afuera', que: o.replace(/^(?:请|帮我|麻烦)/, '') }
  if (d && (/计时|倒计时|定时|专注|番茄/.test(t) || t.length < 7)) return { t: 'tiempo', seg: d.seg }
  if (/番茄钟|专注/.test(t)) return { t: 'tiempo', seg: 1500 }
  if (/计时|倒计时|定时/.test(t)) return { t: 'tiempo', seg: 0 }
  if (/(?:有什么|还有什么|哪些).*(?:待办|任务|安排|没做|会议|预约|日程|报价)|待办|我的(?:任务|日程|报价)|今天.*(?:安排|任务)|总结/.test(t)) return { t: 'lista', de: /报价/.test(t) ? 'cotizaciones' : /日程|预约|会议/.test(t) ? 'citas' : /任务/.test(t) ? 'tareas' : 'todo' }
  if (/^(?:我)?已经?.{2,}了$|^我.{2,}(?:完|好)了$/.test(t) && !/到了/.test(t)) return { t: 'hecha', que: pule(o.replace(/^我?已经?|^我|[完好]?了/g, '')) }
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
  if (/我的数据|隐私|录音|安全吗|存在哪/.test(t)) return { t: 'datos' }
  if (/你是谁|你叫什么|离线|没有网络|什么模型|哪个模型/.test(t)) return { t: 'quien' }
  if ((/ocean/.test(t) && /什么|谁|介绍/.test(t)) || /你们(?:做|提供|在哪|能做|有什么)|做网站|做软件|什么服务|公司在哪/.test(t)) return { t: 'ocean' }
  if (/人工|真人|联系|客服|whatsapp|演示|电话号码|给我打电话/.test(t)) return { t: 'persona' }
  if (/能做什么|会什么|帮助|怎么用/.test(t)) return { t: 'ayuda' }
  if (/多少钱|价格|购买|哪里买|什么时候(?:上市|卖|发售)|能买/.test(t)) return { t: 'precio' }
  if (/天气|新闻|音乐|笑话|搜索|查一下|翻译|推荐/.test(t)) return { t: 'clima' }
  if (/^(?:好|好的|是|是的|对|可以|行|批准|确认|同意|没问题)/.test(t) && t.length < 7) return { t: 'si' }
  if (/^(?:不|取消|算了|别)/.test(t) && t.length < 8) return { t: 'no' }
  if (/谢谢|感谢|太棒|真棒|厉害|我爱你|喜欢你|不错/.test(t)) return { t: 'gracias' }
  if (/再见|拜拜/.test(t)) return { t: 'adios' }
  if (/^(?:你好|您好|嗨|早上好|下午好|晚上好|hello|hi|hola)/.test(t)) return { t: 'saludo' }
  if (c?.hora && t.length > 5) return { t: 'cita', cuando: c, motivo: pule([...o].map((x, i) => (c.usa.some(([a, b]) => i >= a && i < b) ? '' : x)).join('')) }
  if (/(?:什么|谁|哪里|哪儿|为什么|怎么|多少|几个)/.test(t) && t.length > 4) return { t: 'clima', vaga: true }
  return { t: 'nose' }
}

/** por dónde quiere mandarlo */
const medio = (t: string): 'whatsapp' | 'correo' | '' => (/what?s\s?app|\b(?:wsp|wpp?|whats)\b|\b(?:wasap|guasap)/.test(t) ? 'whatsapp' : /\bcorreo|\be-?mail|\bmail\b|@|邮件|邮箱/.test(t) ? 'correo' : '')

/** entiende la frase en el idioma de la página y, si no, prueba con los otros: en Miami se mezclan */
export function entender(frase: string, lang: Idioma, ahora: Date, ctx: Contexto = {}): Orden {
  const con = (l: Idioma) => (l === 'zh' ? leerZh(frase, ahora, ctx) : leer(frase, l, ahora, ctx))
  const chinas = /\p{Script=Han}/u.test(frase)
  if (chinas) return con('zh')
  const orden: ('es' | 'en')[] = lang === 'en' ? ['en', 'es'] : ['es', 'en']
  const a = con(orden[0])
  const floja = (x: Orden) => x.t === 'nose' || (x.t === 'clima' && Boolean(x.vaga))
  if (!floja(a)) return a
  // «count 5 minutes» no se vuelve cinco camisetas por leerlo en el otro idioma
  const b = orden[1] === 'en' || !duracion(llano(frase), orden[0]) ? con(orden[1]) : leer(frase, orden[1], ahora, { falta: ctx.falta })
  return floja(b) ? a : b
}
