/**
 * OceanOS en la web: la memoria del gadget y lo que hace con cada orden. No dibuja, no suena y no toca la red: recibe una
 * frase o un toque y devuelve qué contestar, qué mostrar (`cara`) y, si hace falta, qué archivo armar.
 *
 * Lo que hace es de verdad, con los datos de la persona: suma, calcula fechas, avisa a la hora, no repite una llegada ni
 * pisa una cita. Lo que saldría de la web (llamar, escribir) no se finge: se dice y se ofrece dejarlo como tarea.
 */
import { enPlural, entender, type Contexto, type Idioma, type Moneda, type Orden, type Renglon } from './entiende.ts'
import type { Cuando } from './fechas.ts'
import { cuando } from './fechas.ts'
import { llano } from './numeros.ts'
import { conCentavos, horaEsPrecio, pideCotizar, precioIngles } from './precio.ts'
import { TEXTOS, type Textos, type Voz } from './textos.ts'
import { nombrado } from './trato.ts'

export type Mision = 'home' | 'quote' | 'voice' | 'nfc' | 'memory'
export const MISIONES: Mision[] = ['home', 'quote', 'voice', 'nfc', 'memory']

export interface Cotizacion {
  id: number
  renglones: Renglon[]
  cliente?: string
  moneda: Moneda
  desc: number
  iva: number
  estado: 'borrador' | 'aprobada' | 'cancelada'
  fecha: number
  ejemplo?: boolean
}
export interface Cita {
  id: number
  tipo: string
  con?: string
  motivo?: string
  fecha: number
  /** dijo la hora, o se supuso */
  hora: boolean
  /** dijo el día */
  dia?: boolean
  min: number
  lugar?: string
  estado: 'propuesta' | 'agendada'
}
export interface Tarea {
  id: number
  que: string
  fecha?: number
  /** solo dijo el día: no se inventa la hora */
  todoElDia?: boolean
  aviso?: boolean
  hecha: boolean
}
export interface Nota {
  id: number
  texto: string
  fecha: number
  tareas: string[]
  fechas: string[]
  pasada?: boolean
}
export interface Reloj {
  total: number
  /** cuándo termina; si está en pausa, cuánto queda */
  fin: number
  resta: number | null
  nombre?: string
  sono: boolean
}
export interface Memoria {
  v: 1
  n: number
  cotizaciones: Cotizacion[]
  citas: Cita[]
  tareas: Tarea[]
  notas: Nota[]
  reloj: Reloj | null
  llegada: number | null
  salida: number | null
  /** cómo dijo que se llama */
  nombre?: string
}
export const enBlanco = (): Memoria => ({ v: 1, n: 0, cotizaciones: [], citas: [], tareas: [], notas: [], reloj: null, llegada: null, salida: null })

export type Aro = 'reposo' | 'escucha' | 'piensa' | 'pregunta' | 'listo' | 'tiempo' | 'error'
export interface Boton {
  id: string
  texto: string
  flojo?: boolean
  icono?: 'mic'
  /** solo en la consola: en la pantalla redonda van dos botones y no más */
  lado?: boolean
}
export interface Fila {
  id: string
  izq: string
  der?: string
  /** con casilla: hecha o por hacer */
  hecha?: boolean
  /** la que se está cambiando */
  activa?: boolean
}
/** lo que se ve: la pantalla redonda y la consola de al lado salen de aquí, y por eso siempre dicen lo mismo */
export interface Cara {
  /** cambia cuando cambia la vista: ahí la pantalla hace la transición */
  clave: string
  modo: 'inicio' | 'tarjeta' | 'voz'
  mision: Mision
  aro: Aro
  estado: string
  rotulo?: string
  grande?: string
  /** el número detrás de `grande`, para que ruede al cambiar */
  valor?: number
  formato?: (n: number) => string
  texto?: string
  filas?: Fila[]
  /** cambiar con el dedo: cantidad, hora o minutos. Con `cifra`, el valor es lo principal de la pantalla */
  paso?: { valor: string; menos: string; mas: string; cifra?: boolean }
  botones: Boton[]
  dibujo?: 'ondas' | 'visto'
}
/** algo listo para mandar, con lo que es */
export type Listo = { cosa: 'cotizacion'; de: Cotizacion } | { cosa: 'cita'; de: Cita } | { cosa: 'nota'; de: Nota }
export type Efecto = { t: 'pdf'; de: Cotizacion } | { t: 'ics'; de: Cita } | { t: 'google'; de: Cita } | { t: 'acta'; de: Nota } | { t: 'enviar'; que: Listo; por: 'whatsapp' | 'correo' | '' } | { t: 'whatsapp'; /** lo que dijo que necesita */ pide?: string } | { t: 'agenda' } | { t: 'idioma'; a: Idioma } | { t: 'escuchar' } | { t: 'dictar' } | { t: 'sonido'; si: boolean }
export interface Respuesta {
  texto: string
  voz: Voz
  /** se escribe pero no se dice: con los botones de más y menos la cifra ya se está viendo cambiar */
  calla?: boolean
  /** quedó una pregunta en el aire: si la persona habla, el micrófono se vuelve a abrir */
  espera?: boolean
  tono?: 'listo' | 'pregunta' | 'aviso' | 'no'
  efecto?: Efecto
  /** qué pasó, para medir el uso sin guardar lo que se dijo */
  hizo: string
}

type Vista =
  | { v: 'inicio' }
  | { v: 'lista'; de: 'todo' | 'tareas' | 'citas' | 'cotizaciones' }
  | { v: 'cotizacion'; id: number }
  | { v: 'cita'; id: number }
  | { v: 'tiempo' }
  | { v: 'llegada' }
  | { v: 'reuniones' }
  | { v: 'nota'; id: number }
  | { v: 'dicho'; voz: Voz; texto: string; grande?: string; valor?: number; botones: Boton[]; aro: Aro; n: number; /** el resultado sin redondear */ exacto?: number }

const DIA = 86_400_000
const INFINITIVO: [RegExp, string][] = [
  [/^llama(le)?\b/i, 'Llamar$1'],
  [/^marca(le)?\b/i, 'Marcar$1'],
  [/^env[ií]a(le|me|les)?\b/i, 'Enviar$1'],
  [/^m[aá]nda(le|me|les)?\b/i, 'Mandar$1'],
  [/^escr[ií]be(le|me|les)?\b/i, 'Escribir$1'],
  [/^prende\b/i, 'Prender'],
  [/^enciende\b/i, 'Encender'],
  [/^apaga\b/i, 'Apagar'],
]
const redondo = (n: number) => Math.round(n * 100) / 100
/** el resultado de una cuenta: dos decimales bastan, salvo que sea menor que uno */
const cifra = (n: number) => (Math.abs(n) >= 1 ? redondo(n) : n)
/** subtotal, descuento, impuesto y total */
export function cuentas(c: Pick<Cotizacion, 'renglones' | 'desc' | 'iva'>) {
  const subtotal = redondo(c.renglones.reduce((s, r) => s + r.cantidad * r.precio, 0))
  const descuento = redondo((subtotal * c.desc) / 100)
  const impuesto = redondo(((subtotal - descuento) * c.iva) / 100)
  return { subtotal, descuento, impuesto, total: redondo(subtotal - descuento + impuesto) }
}
export function dinero(n: number, moneda: Moneda, lang: Idioma): string {
  const dec = moneda === 'COP' || Number.isInteger(redondo(n)) ? 0 : 2
  return new Intl.NumberFormat(TEXTOS[lang].locale, { style: 'currency', currency: moneda, minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n).replace(/[\u00a0\u202f]/g, ' ')
}
export const formatos = (lang: Idioma) => {
  const loc = TEXTOS[lang].locale
  const f = (o: Intl.DateTimeFormatOptions) => {
    const d = new Intl.DateTimeFormat(loc, o)
    return (x: number | Date) => d.format(x).replace(/[\u00a0\u202f]/g, ' ')
  }
  const dia = f({ weekday: 'long', day: 'numeric', month: 'long' })
  return {
    hora: f({ hour: 'numeric', minute: '2-digit', hour12: lang !== 'zh' }),
    dia: (x: number | Date) => dia(x).replace(/^\p{Ll}/u, (c) => c.toUpperCase()),
    /** en medio de una frase */
    diaBajo: dia,
    semana: f({ weekday: 'short' }),
    fechaCorta: f({ day: 'numeric', month: 'short' }),
    fecha: f({ day: 'numeric', month: 'long', year: 'numeric' }),
    numero: (n: number) => new Intl.NumberFormat(loc, { maximumFractionDigits: 4 }).format(n),
  }
}
/** 5:00, 1:02:09 */
export const cronometro = (s: number) => {
  const x = Math.max(0, Math.ceil(s)), h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60)
  return `${h ? `${h}:` : ''}${h ? String(m).padStart(2, '0') : m}:${String(x % 60).padStart(2, '0')}`
}

/** «comprar café, llamar al contador y enviar la factura»: cada verbo es una tarea */
const ACCION: Record<Idioma, RegExp> = {
  es: /(?:compr|llam|envi|mand|pag|cobr|revis|prepar|reserv|confirm|busc|entreg|cotiz|factur|firm|contest|actualiz|public|organiz|termin|contrat|habl|visit|program|agend|cancel|renov|arregl|averigu|cambi|llev|dej|cre|diseñ|coordin|solicit|consign|deposit|cuadr|pas|verific|inform|avis)ar|(?:hac|recog|respond|tra|resolv|v)er|(?:escrib|ped|imprim|sub|defin|reun|consegu|transfer|ir a)(?:ir)?/,
  en: /buy|call|send|pay|review|check|email|text|prepare|order|book|schedule|confirm|finish|write|ask|pick up|print|sign|update|follow up|invoice|quote|post|hire|renew|fix|clean|cancel|bring|get|talk to|meet|visit|deliver|collect|make/,
  zh: /买|打电话|给[^，。]{1,10}(?:打电话|发)|发|付|交|寄|订|预约|确认|检查|修改|更新|安排/,
}
/** qué tareas y qué fechas hay en lo que se dictó */
export function leerNota(texto: string, lang: Idioma, ahora: Date): Pick<Nota, 'tareas' | 'fechas'> {
  const T = TEXTOS[lang], F = formatos(lang)
  const verbo = lang === 'es' ? `(?:${ACCION.es.source})(?:l[aeo]s?|me|nos|se)?(?!\\p{L})` : lang === 'en' ? `(?:${ACCION.en.source})\\b(?! (?:of|was|is|went|has|had)\\b)` : ACCION.zh.source
  const empieza = new RegExp(`^(?:${verbo})`, 'iu'), otra = new RegExp(`\\s*,\\s*(?:(?:y|e|and)\\s+)?(?=${verbo})|\\s+(?:y|e|and)\\s+(?=${verbo})`, 'iu')
  const frases = texto
    .split(lang === 'zh' ? /[。！？；;，,\n]+\s*/ : /(?<=[.!?。！？;；])\s*|\n+|,\s+(?=(?:y|e|and)\s)|\s+(?:y (?:luego|después|también)|and then|and also)\s+|(?:,?\s+(?:y|and)|,)\s+(?=(?:hay que|tenemos que|tengo que|falta|debemos|we (?:have|need)|I (?:have|need)|\p{L}\p{Ll}+ (?:va a|will|is going to|needs to|has to|must|tiene que|debe|queda de))\b)/iu)
    .map((s) => s.trim().replace(/[.;,。；]+$/, '').replace(/^(?:y|e|and)\s+/i, ''))
    .filter((s) => s.length > (lang === 'zh' ? 2 : 5))
    .flatMap((s) => (lang !== 'zh' && (empieza.test(s) || T.tareaEn.test(s)) ? s.split(otra) : [s]))
  const tareas = frases.filter((s) => empieza.test(s) || T.tareaEn.test(s)).map((s) => s[0].toLocaleUpperCase() + s.slice(1)).slice(0, 6)
  const fechas = [...new Set(frases.map((s) => cuando(llano(s), lang, ahora)).filter((c): c is Cuando => Boolean(c?.dia)).map((c) => F.dia(c.fecha) + (c.hora ? `, ${F.hora(c.fecha)}` : '')))].slice(0, 4)
  return { tareas, fechas }
}

export interface Opciones {
  lang: Idioma
  ahora: () => number
  memoria?: Memoria | null
  /** ¿este navegador puede escuchar? cambia los botones que se ofrecen */
  oye?: () => boolean
  /** cómo sale un archivo de este equipo, y con qué se manda */
  entrega?: Entrega
  /** la persona está en Colombia: un precio sin moneda va en pesos, y «a 18» son 18.000 */
  enCasa?: boolean
}
export interface Entrega {
  /** se descarga, se pasa por el menú de compartir (iPhone) o no hay manera (dentro de otra aplicación, en Android) */
  archivo: 'baja' | 'comparte' | 'no'
  /** el menú de compartir del teléfono, con el archivo puesto, o WhatsApp con el texto */
  enviar: 'menu' | 'whatsapp'
  /** la cita: un archivo para el calendario del equipo o, donde abrirlo es un enredo, el de Google ya escrito */
  cita: 'archivo' | 'google'
}

/** con qué palabras nadie termina una frase: falta algo */
const COLGADA: Record<Idioma, RegExp> = {
  es: /(?:^|\s)(?:a|de|del|para|por|con|sin|y|o|e|en|entre|el|la|los|las|lo|al|un|una|unos|unas|que|mi|mis|su|cada|mas|menos|son|es|sea|sean|cuanto|cuantos|como|cuando|quiero|necesito|dime|ponle|agregale|cotiza\w*|agenda\w*|agendame|recuerdame|anotame|avisame|cambia\w*|pon|ponme|hazme)$/,
  en: /(?:^|\s)(?:a|an|the|to|of|for|by|with|without|and|or|in|on|at|from|my|your|each|per|plus|minus|is|are|that|how|when|i|i want|i need|make|quote|schedule|book|remind|remind me|note|set|add|change|put|tell me)$/,
  zh: /(?:给|为|每|的|和|在|跟|与|到|请|把|从|报价|提醒我?|安排|预约|多少)$/,
}

/** «IVA 19 %» y «30 min» no se parten en dos renglones */
const junto = (x: string): string => x.replace(/ /g, '\u00a0')

export function crearSistema({ lang, ahora, memoria, oye = () => true, entrega = { archivo: 'baja', enviar: 'whatsapp', cita: 'archivo' }, enCasa = false }: Opciones) {
  const T: Textos = TEXTOS[lang], F = formatos(lang)
  let M: Memoria = memoria ?? enBlanco()
  let vista: Vista = { v: 'inicio' }
  let falta: Contexto['falta']
  /** qué hacer si contesta que sí a una pregunta suelta */
  let alSi: (() => Respuesta) | null = null
  let ultima: Respuesta = { texto: T.voz.saludo, voz: 'saludo', hizo: 'saludo' }
  let dichos = 0
  /** el renglón que se está cambiando */
  let activo = 0
  /** la cotización o la cita de la que se venía hablando: una pregunta suelta no la borra de la conversación */
  let enCurso: Extract<Vista, { v: 'cotizacion' | 'cita' }> | null = null
  /** cómo estaba todo antes de cada cambio, para «deshaz» */
  let antes: string[] = []
  /** lo último que se dijo, con sus palabras; y lo que pidió de OCEAN, para que el mensaje llegue con eso */
  let dijo = ''
  let pide = ''
  let ultimoToque = false

  const $ = (n: number, m: Moneda) => dinero(n, m, lang)
  /** «mar 3:30 p. m.» esta semana; más adelante, «5 ene 3:30 p. m.» */
  const pronta = (f: number) => (f - ahora() < 6 * DIA ? F.semana(f) : F.fechaCorta(f)) + ' ' + F.hora(f)
  /** «el 29 de diciembre» dicho un 30 es el del otro año: se dice cuál, para que nadie agende sin querer con un año de más */
  const elDe = (f: number, bajo = true) => (f - ahora() > 250 * DIA ? T.deAnio((bajo ? F.diaBajo : F.dia)(f), new Date(f).getFullYear()) : (bajo ? F.diaBajo : F.dia)(f))
  const nuevo = () => ++M.n
  const mayus = (s: string) => (s ? s[0].toLocaleUpperCase() + s.slice(1) : s)
  const minus = (s: string) => (/^\p{Lu}[\p{Ll}\s]/u.test(s) && !/^I\s/.test(s) ? s[0].toLocaleLowerCase() + s.slice(1) : s)
  const cot = () => (vista.v === 'cotizacion' ? M.cotizaciones.find((c) => c.id === (vista as { id: number }).id) : undefined)
  const cit = () => (vista.v === 'cita' ? M.citas.find((c) => c.id === (vista as { id: number }).id) : undefined)
  // «3:00 p. m.» ya trae su punto
  const r = (hizo: string, voz: Voz, texto = T.voz[voz], mas: Partial<Respuesta> = {}): Respuesta => ({ hizo, voz, texto: texto.replace(/\.\.(?=\s|$)/g, '.'), ...mas })
  const quien = (c: Cita) => lang === 'zh' && c.con ? `与${c.con}的${c.tipo}` : [c.tipo, c.con ? T.con(c.con) : '', c.motivo && !c.con ? c.motivo : ''].filter(Boolean).join(' ')

  const porHacer = () => M.tareas.filter((t) => !t.hecha)
  const porAprobar = () => M.cotizaciones.filter((c) => c.estado === 'borrador' && !c.ejemplo)
  /** las que la persona pidió y todavía no ha confirmado */
  const sinConfirmar = () => M.citas.filter((c) => c.estado === 'propuesta' && c.hora && c.fecha > ahora()).sort((a, b) => a.fecha - b.fecha)
  const porVenir = () => M.citas.filter((c) => c.estado === 'agendada' && c.fecha + c.min * 60_000 > ahora()).sort((a, b) => a.fecha - b.fecha)
  function resumen(): string {
    const nc = porVenir().length + sinConfirmar().length
    const p = [porAprobar().length && T.nCot(porAprobar().length), porHacer().length && T.nTar(porHacer().length), nc && T.nCit(nc)].filter(Boolean) as string[]
    return p.length > 1 ? p.slice(0, -1).join(', ') + T.y + p.at(-1) : (p[0] ?? '')
  }
  const cuantos = () => {
    const n = porAprobar().length + porHacer().length + porVenir().length + sinConfirmar().length
    return n ? T.nPend(n) : ''
  }
  function dicho(voz: Voz, hizo: string, o: { texto?: string; muestra?: string; grande?: string; valor?: number; botones?: Boton[]; aro?: Aro; espera?: boolean; tono?: Respuesta['tono']; efecto?: Efecto } = {}): Respuesta {
    const texto = o.texto ?? T.voz[voz]
    vista = { v: 'dicho', voz, texto: o.muestra ?? texto, grande: o.grande, valor: o.valor, botones: o.botones ?? [{ id: oye() ? 'hablar' : 'inicio', texto: oye() ? T.hablar : T.inicio, icono: oye() ? 'mic' : undefined }], aro: o.aro ?? 'reposo', n: ++dichos }
    return r(hizo, voz, texto, { espera: o.espera, tono: o.tono, efecto: o.efecto })
  }

  // ---- cotizar ----
  function contesta(c: Cotizacion, cambio = false): Respuesta {
    c.ejemplo = false
    if (!c.renglones.length) {
      falta = 'renglones'
      return r('cotiza_pregunta', 'cotizaQue', undefined, { espera: true, tono: 'pregunta' })
    }
    // «camisetas a 18.500»: ¿cuántas?
    const cuantas = c.renglones.findIndex((x) => x.supuesta)
    if (cuantas >= 0) {
      activo = cuantas
      falta = 'cantidad'
      return r('cotiza_pregunta', 'cotizaCuantos', T.cuantosDe(c.renglones[cuantas].que), { espera: true, tono: 'pregunta' })
    }
    const sin = c.renglones.findIndex((x) => !x.precio)
    if (sin >= 0) {
      activo = sin
      falta = 'precio'
      return r('cotiza_pregunta', 'cotizaPrecio', c.renglones.length > 1 ? T.falta1(c.renglones[sin].que) : c.renglones[sin].cantidad === 1 && !enPlural(c.renglones[sin].que, lang) ? T.precioUno : undefined, { espera: true, tono: 'pregunta' })
    }
    falta = undefined
    c.estado = 'borrador'
    const total = $(cuentas(c).total, c.moneda)
    return r(cambio ? 'cotiza_cambio' : 'cotiza', cambio ? 'cotizaCambio' : 'cotizaLista', cambio ? T.totalCambio(total) : T.total(total, nombrado(c.cliente ?? '', lang)), { espera: true, tono: 'pregunta' })
  }
  /** en pesos si el precio es de miles; si no, en dólares */
  const monedaDe = (o: Moneda | undefined, rs: Renglon[]): Moneda => o ?? (enCasa && lang === 'es' ? 'COP' : lang === 'es' && rs.some((x) => x.precio >= 1000) ? 'COP' : lang === 'es' && !rs.some((x) => x.precio) ? 'COP' : 'USD')
  /** en Colombia, «camisetas a 18» y «sillas a 120» van en miles. «500 volantes a 300» no: de a muchos y baratos, son pesos */
  const enMiles = (p: number, m: Moneda | undefined, cuantos = 1, rs: Renglon[] = []) =>
    enCasa && lang === 'es' && !m && p > 0 && (p < 100 || (p < 1000 && cuantos < 50 && !rs.some((x) => x.precio > 0 && x.precio < 1000))) ? p * 1000 : p
  /** «10 sillas por 500 mil en total»: cada una vale la décima parte. Varias cosas por un solo precio van juntas en un renglón */
  function reparte(rs: Renglon[], total: number): Renglon[] {
    if (rs.length === 1) return [rs[0].supuesta ? { ...rs[0], precio: total, juntos: true } : { ...rs[0], precio: total / rs[0].cantidad }]
    return [{ que: mayus(new Intl.ListFormat(TEXTOS[lang].locale).format(rs.map((x) => (lang === 'zh' ? `${x.que} ×${x.cantidad}` : `${x.cantidad} ${minus(x.que)}`)))), cantidad: 1, precio: total }]
  }
  function cotizar(o: Extract<Orden, { t: 'cotizar' }>): Respuesta {
    const rs = o.total ? reparte(o.renglones, enMiles(o.total, o.moneda)) : o.renglones.slice(0, 12).map((x) => ({ ...x, precio: enMiles(x.precio, o.moneda, x.cantidad) }))
    const c: Cotizacion = { id: nuevo(), renglones: rs, cliente: o.cliente, moneda: monedaDe(o.moneda, o.total ? [{ que: '', cantidad: 1, precio: o.total }] : o.renglones), desc: Math.min(100, o.desc ?? 0), iva: Math.min(100, o.iva ?? 0), estado: 'borrador', fecha: ahora() }
    M.cotizaciones = M.cotizaciones.filter((x) => !x.ejemplo && x.renglones.length)
    M.cotizaciones.push(c)
    activo = 0
    vista = { v: 'cotizacion', id: c.id }
    return contesta(c)
  }
  function ajustar(o: Extract<Orden, { t: 'ajustar' }>): Respuesta {
    const c = cot()!
    const era = cuentas(c).total
    const yaEn = o.moneda ?? (c.moneda === 'USD' && c.renglones.some((y) => y.precio) ? 'USD' : undefined)
    const total = o.total && enMiles(o.total, yaEn)
    if (o.agrega) o.agrega = total ? reparte(o.agrega, total) : o.agrega.map((k) => ({ ...k, precio: enMiles(k.precio, o.moneda, k.cantidad, c.renglones) }))
    if (o.precio !== undefined) o.precio = enMiles(o.precio, yaEn, o.cantidad ?? c.renglones[o.cual ?? activo]?.cantidad, c.renglones)
    // lo que se dicta después de aprobar es otra cotización; un cambio con todas sus letras va en una copia
    if (c.estado === 'aprobada' && o.agrega && o.quita === undefined && !o.suma) return cotizar({ t: 'cotizar', renglones: o.agrega, cliente: o.cliente, moneda: o.moneda, desc: o.desc, iva: o.iva })
    // una cotización aprobada no se toca: el cambio va en una copia nueva
    const x = c.estado === 'aprobada' ? { ...structuredClone(c), id: nuevo(), estado: 'borrador' as const, fecha: ahora() } : c
    if (x !== c) {
      M.cotizaciones.push(x)
      vista = { v: 'cotizacion', id: x.id }
    }
    if (o.cual !== undefined && x.renglones[o.cual]) activo = o.cual
    if (o.quita !== undefined) {
      const i = typeof o.quita === 'number' ? (o.quita < 0 ? x.renglones.length - 1 : o.quita - 1) : x.renglones.findIndex((k) => parecido(k.que, o.quita as string))
      if (!x.renglones[i]) return r('no_encontro', 'noEncontre', undefined, { tono: 'no' })
      x.renglones.splice(i, 1)
      activo = 0
    }
    if (o.agrega) {
      if (x.ejemplo) x.renglones = []
      const igual = o.agrega.length === 1 && x.renglones.find((k) => llano(k.que) === llano(o.agrega![0].que))
      if (igual) Object.assign(igual, { cantidad: o.agrega[0].cantidad, precio: o.agrega[0].precio || igual.precio })
      else x.renglones.push(...o.agrega.map((k) => ({ ...k })))
      x.renglones = x.renglones.slice(0, 12)
      if (x.renglones.length === o.agrega.length) x.moneda = monedaDe(o.moneda, x.renglones)
      activo = igual ? x.renglones.indexOf(igual) : x.renglones.length - 1
    }
    const k = x.renglones[activo]
    if (k && o.cantidad !== undefined) {
      k.cantidad = Math.min(999_999, Math.max(1, o.cantidad))
      if (k.juntos) k.precio /= k.cantidad
      delete k.supuesta
      delete k.juntos
    }
    if (o.sube) for (const y of o.cual !== undefined ? [x.renglones[activo]] : x.renglones) y.precio = redondo(y.precio * (1 + o.sube / 100))
    if (k && o.precio !== undefined) {
      const primera = !x.renglones.some((y) => y.precio)
      k.precio = o.precio
      if (primera) x.moneda = monedaDe(o.moneda, x.renglones)
    }
    if (o.moneda) x.moneda = o.moneda
    if (o.cliente) x.cliente = o.cliente
    if (o.desc !== undefined) x.desc = Math.min(100, o.desc)
    if (o.iva !== undefined) x.iva = Math.min(100, o.iva)
    if (total && k && !o.agrega) {
      const va = cuentas(x).total
      const faltan = x.renglones.filter((y) => !y.precio)
      if (!faltan.length && va) for (const y of x.renglones) y.precio = (y.precio * total) / va
      // de varias cosas sin precio no se sabe cuánto vale cada una: van juntas
      else if (faltan.length === x.renglones.length && faltan.length > 1) {
        x.moneda = monedaDe(o.moneda, [{ ...k, precio: total }])
        x.renglones = reparte(x.renglones, total)
        activo = 0
      } else if (faltan.length === 1 && total > va && x.renglones.length > 1) faltan[0].precio = (total - va) / faltan[0].cantidad
      else {
        if (!x.renglones.some((y) => y.precio)) x.moneda = monedaDe(o.moneda, [{ ...k, precio: total }])
        k.precio = total / k.cantidad
      }
    }
    x.fecha = ahora()
    // «es para Carlos» no cambia la cuenta: se dice de quién es, no «ahora son»
    return contesta(x, falta !== 'renglones' && falta !== 'precio' && falta !== 'cantidad' && cuentas(x).total !== era)
  }
  function aprobar(c: Cotizacion): Respuesta {
    if (c.estado === 'aprobada') return r('pdf', 'aqui', undefined, { efecto: { t: 'pdf', de: c } })
    if (!c.renglones.length || c.renglones.some((x) => !x.precio || x.supuesta)) return contesta(c)
    c.estado = 'aprobada'
    c.ejemplo = false
    c.fecha = ahora()
    falta = undefined
    return r('cotiza_aprobada', entrega.archivo === 'no' ? 'cotizaAprobadaSin' : 'cotizaAprobada', (entrega.archivo === 'no' ? T.aprobadaSin : T.aprobadaP)($(cuentas(c).total, c.moneda)), { tono: 'listo' })
  }

  // ---- agendar ----
  const cruce = (c: Cita) => M.citas.find((x) => x.id !== c.id && x.estado === 'agendada' && x.fecha < c.fecha + c.min * 60_000 && c.fecha < x.fecha + x.min * 60_000)
  function propone(c: Cita): Respuesta {
    if (!c.hora && falta !== 'cuando') {
      falta = 'cuando'
      return r('cita_pregunta', 'citaCuando', c.dia ? T.aQueHora : undefined, { espera: true, tono: 'pregunta' })
    }
    falta = undefined
    c.hora = true
    const x = cruce(c)
    if (x) return r('cita_cruce', 'citaCruce', T.cruce(quien(x)), { espera: true, tono: 'pregunta' })
    const con = c.con || c.motivo || c.tipo !== T.cita ? [quien(c)] : []
    return r('cita', 'citaLista', T.propone([...con, elDe(c.fecha, con.length > 0), F.hora(c.fecha), ...(c.min !== 30 ? [T.dura(c.min)] : []), ...(c.lugar ? [minus(c.lugar)] : [])]), { espera: true, tono: 'pregunta' })
  }
  function agendar(c: Cita): Respuesta {
    if (c.estado === 'agendada') return r('ics', 'aqui', undefined, { efecto: { t: 'ics', de: c } })
    c.estado = 'agendada'
    c.hora = true
    falta = undefined
    return r('cita_agendada', 'citaAgendada', T.agendadaP(elDe(c.fecha), F.hora(c.fecha)), { tono: 'listo' })
  }
  function mueve(k: Cita, o: Extract<Orden, { t: 'mover' }>): Respuesta {
    if (o.cuando) {
      const f = new Date(o.cuando.fecha), a = new Date(k.fecha)
      // «muévela para el miércoles» es el miércoles más cercano a la cita, no el de esta semana
      if (o.cuando.semana !== undefined && k.dia) {
        const d = (o.cuando.semana - a.getDay() + 7) % 7
        const g = new Date(a.getFullYear(), a.getMonth(), a.getDate() + (d > 3 ? d - 7 : d), f.getHours(), f.getMinutes())
        if (g.getTime() < ahora()) g.setDate(g.getDate() + 7)
        f.setTime(g.getTime())
      }
      // «a las 4» no cambia el día, y «el miércoles» no cambia la hora
      if (!o.cuando.dia) f.setFullYear(a.getFullYear(), a.getMonth(), a.getDate())
      else if (!o.cuando.hora && k.hora) f.setHours(a.getHours(), a.getMinutes())
      k.hora = o.cuando.hora || k.hora
      k.fecha = f.getTime() > ahora() ? f.getTime() : f.getTime() + DIA
    }
    if (o.corre) {
      const f = new Date(k.fecha)
      // un día más conserva la hora aunque cambie el horario de verano
      if (o.corre % 1440 === 0) f.setDate(f.getDate() + o.corre / 1440)
      else f.setMinutes(f.getMinutes() + o.corre)
      if (f.getTime() > ahora()) k.fecha = f.getTime()
      k.hora = true
    }
    if (o.cuando?.dia) k.dia = true
    if (o.con) k.con = o.con
    if (o.ademas) k.con = k.con ? `${k.con}${T.y}${o.ademas}` : o.ademas
    if (o.lugar) k.lugar = o.lugar
    if (o.motivo) k.motivo = o.motivo
    if (o.min) k.min = Math.min(720, Math.max(5, o.min))
    k.estado = 'propuesta'
    return propone(k)
  }
  /** la media hora en punto que sigue, dentro de una hora */
  const pronto = () => Math.ceil((ahora() + 3_600_000) / 1_800_000) * 1_800_000

  // ---- tareas ----
  function parecido(a: string, b: string): boolean {
    const raiz = (s: string) => llano(s).split(/[^\p{L}\d]+/u).filter((w) => w.length > 2 && !/^(?:los|las|una|mis|del|con|para|the|and|with|for)$/.test(w)).map((w) => w.slice(0, Math.max(3, Math.min(5, w.length - 1))))
    if (/\p{Script=Han}/u.test(b)) return a.includes(b)
    const A = raiz(a), B = raiz(b)
    return B.length > 0 && B.filter((w) => A.some((x) => x.startsWith(w) || w.startsWith(x))).length >= Math.ceil(B.length / 2)
  }
  /** «hay que mandarla» con una cotización a la vista: en la lista queda «Mandar la cotización para Ana» */
  function nombra(que: string): string {
    const v = enCurso && sigue(enCurso) ? enCurso : null
    if (!v || lang === 'zh') return que
    const c = v.v === 'cotizacion' ? M.cotizaciones.find((x) => x.id === v.id) : undefined, k = v.v === 'cita' ? M.citas.find((x) => x.id === v.id) : undefined
    const cosa = lang === 'es' ? (c ? `la cotización${c.cliente ? ` para ${nombrado(c.cliente, lang)}` : ''}` : `la cita${k?.con ? ` con ${k.con}` : ''}`) : c ? `the quote${c.cliente ? ` for ${c.cliente}` : ''}` : `the appointment${k?.con ? ` with ${k.con}` : ''}`
    return lang === 'es' ? que.replace(/^(\p{L}{3,}[aei]r)(?:se)?l[ao]s?(?=\s|$)/iu, `$1 ${cosa}`) : que.replace(/^(send|share|review|check|print|confirm|sign) (?:it|this|that)(?=\s|$)/i, `$1 ${cosa}`)
  }
  function tarea(que: string, c?: Cuando): Respuesta {
    falta = undefined
    que = nombra(que)
    const f = c?.fecha.getTime()
    const avisa = f !== undefined && Boolean(c?.hora) && f - ahora() < DIA && f > ahora()
    M.tareas.push({ id: nuevo(), que, ...(f ? { fecha: f, ...(c?.hora ? {} : { todoElDia: true }) } : {}), ...(avisa ? { aviso: true } : {}), hecha: false })
    M.tareas = M.tareas.slice(-30)
    vista = { v: 'lista', de: 'tareas' }
    // que se oiga para cuándo quedó: así se nota si entendió otro día
    const dia = f === undefined ? '' : mismoDia(f, new Date(ahora())) ? T.hoy : mismoDia(f, new Date(ahora() + DIA)) ? T.manana : T.elDia(elDe(f))
    return avisa ? r('tarea_aviso', 'tareaAviso', T.aviso(minus(que), `${dia === T.hoy ? '' : `${minus(dia)} `}${T.alas(F.hora(f))}`), { tono: 'listo' }) : r('tarea', 'tareaLista', dia ? T.anotadoPara(minus(que), minus(dia), c?.hora ? T.alas(F.hora(f!)) : undefined) : T.anotado(minus(que)), { tono: 'listo' })
  }
  function completa(t: Tarea): Respuesta {
    t.hecha = !t.hecha
    vista = { v: 'lista', de: vista.v === 'lista' ? vista.de : 'tareas' }
    return t.hecha ? r('tarea_hecha', 'tareaHecha', T.hechaP(minus(t.que), porHacer().length), { tono: 'listo' }) : r('tarea', 'tareaLista', T.anotado(minus(t.que)))
  }

  // ---- tiempo ----
  const queda = () => (M.reloj ? (M.reloj.resta ?? Math.max(0, (M.reloj.fin - ahora()) / 1000)) : 0)
  function contar(seg: number, nombre?: string): Respuesta {
    vista = { v: 'tiempo' }
    if (!seg) {
      falta = 'tiempo'
      M.reloj = { total: 300, fin: 0, resta: 300, sono: false }
      return r('tiempo_pregunta', 'tiempoCuanto', undefined, { espera: true, tono: 'pregunta' })
    }
    falta = undefined
    M.reloj = { total: seg, fin: ahora() + seg * 1000, resta: null, nombre, sono: false }
    return r('tiempo', 'tiempoVa', T.va(T.lapso(seg)), { tono: 'listo' })
  }

  // ---- notas ----
  function nota(texto: string): Respuesta {
    falta = undefined
    const n: Nota = { id: nuevo(), texto: texto.slice(0, 6000), fecha: ahora(), ...leerNota(texto, lang, new Date(ahora())) }
    M.notas.push(n)
    M.notas = M.notas.slice(-10)
    vista = { v: 'nota', id: n.id }
    return r('nota', 'notaLista', T.notaP(T.hallado(n.tareas.length, n.fechas.length)), { tono: 'listo' })
  }

  // ---- mandar lo que está listo ----
  const not = () => (vista.v === 'nota' ? M.notas.find((x) => x.id === (vista as { id: number }).id) : undefined)
  /** lo que está en pantalla, lo que se venía hablando o lo último que quedó listo. No sale nada: la persona escoge a quién */
  function enviar(por: Extract<Efecto, { t: 'enviar' }>['por'], que: string): Respuesta {
    const n = not()
    const v = vista.v === 'cotizacion' || vista.v === 'cita' ? vista : enCurso && sigue(enCurso) ? enCurso : null
    const c = !n && v?.v === 'cotizacion' ? M.cotizaciones.find((x) => x.id === v.id && !x.ejemplo) : !n && !v ? M.cotizaciones.filter((x) => x.estado === 'aprobada').at(-1) : undefined
    const k = !n && v?.v === 'cita' ? M.citas.find((x) => x.id === v.id) : undefined
    if (c) {
      vista = { v: 'cotizacion', id: c.id }
      if (c.estado === 'borrador') {
        const x = contesta(c)
        return falta ? x : { ...x, hizo: 'enviar_antes', voz: 'enviarAntes', texto: T.voz.enviarAntes }
      }
    }
    if (k) {
      vista = { v: 'cita', id: k.id }
      if (k.estado === 'propuesta') {
        const x = propone(k)
        return falta || x.voz === 'citaCruce' ? x : { ...x, hizo: 'enviar_antes', voz: 'enviarCita', texto: T.voz.enviarCita }
      }
    }
    const listo: Listo | null = n ? { cosa: 'nota', de: n } : c ? { cosa: 'cotizacion', de: c } : k ? { cosa: 'cita', de: k } : null
    if (!listo) return que ? hacer({ t: 'afuera', que }) : nose()
    return r('enviar', 'enviar', undefined, { efecto: { t: 'enviar', que: listo, por } })
  }

  function hacer(o: Orden): Respuesta {
    const c = cot(), k = cit()
    const si = alSi
    alSi = null
    switch (o.t) {
      case 'cotizar':
        return cotizar(o)
      case 'ajustar':
        return c ? ajustar(o) : nose()
      case 'cita': {
        const f = o.cuando
        if (o.copia && k && f) {
          const d = new Date(f.fecha), h = new Date(k.fecha)
          if (!f.hora) d.setHours(h.getHours(), h.getMinutes(), 0, 0)
          const x: Cita = { ...k, id: nuevo(), fecha: d.getTime(), hora: true, dia: true, estado: 'propuesta' }
          M.citas.push(x)
          vista = { v: 'cita', id: x.id }
          falta = undefined
          return propone(x)
        }
        const x: Cita = { id: nuevo(), tipo: mayus(o.tipo ?? (o.motivo && !o.con ? '' : T.cita)) || mayus(o.motivo ?? T.cita), con: o.con, motivo: o.tipo || o.con ? o.motivo : undefined, fecha: f ? f.fecha.getTime() : pronto(), hora: Boolean(f?.hora), dia: Boolean(f?.dia), min: o.min ?? 30, ...(o.lugar ? { lugar: o.lugar } : {}), estado: 'propuesta' }
        // la que quedó sin confirmar no se pierde: sigue en la lista hasta que la agende o la quite
        M.citas = M.citas.filter((y) => y.estado === 'agendada' || y.hora).slice(-20)
        M.citas.push(x)
        vista = { v: 'cita', id: x.id }
        falta = undefined
        return propone(x)
      }
      case 'mover': {
        // la que está en pantalla, la que nombró o la más próxima
        const es = (x: Cita) => (!o.cual || parecido(quien(x), o.cual)) && (!o.del || mismoDia(x.fecha, o.del.fecha))
        const z = k && es(k) ? k : [...porVenir(), ...sinConfirmar()].find(es)
        if (!z) return r('no_encontro', 'noEncontre', undefined, { tono: 'no' })
        vista = { v: 'cita', id: z.id }
        if (!o.cuando && !o.con && !o.min && !o.corre && !o.ademas && !o.lugar && !o.motivo) {
          falta = 'cuando'
          return r('cita_pregunta', 'citaCuando', undefined, { espera: true, tono: 'pregunta' })
        }
        return mueve(z, o)
      }
      case 'ver': {
        const de = <X,>(xs: X[], nombre: (x: X) => string) => (o.de ? xs.filter((x) => parecido(nombre(x), o.de!)) : xs)
        const q = o.cosa === 'cotizacion' ? de(M.cotizaciones.filter((x) => !x.ejemplo && x.renglones.length), (x) => [x.cliente ?? '', ...x.renglones.map((y) => y.que)].join(' ')).at(-1) : undefined
        const z = o.cosa === 'cita' ? (de([...porVenir(), ...M.citas.filter((x) => x.estado === 'propuesta')], quien)[0] ?? k) : undefined
        const n = o.cosa === 'nota' ? M.notas.at(-1) : undefined
        if (q) {
          activo = 0
          vista = { v: 'cotizacion', id: q.id }
          return q.estado === 'borrador' ? contesta(q) : r('abre', 'aqui')
        }
        if (z) {
          vista = { v: 'cita', id: z.id }
          if (z.estado === 'propuesta') return propone(z)
        }
        if (z) return r('abre', 'aqui')
        if (n) {
          vista = { v: 'nota', id: n.id }
          return r('abre', 'aqui', T.lee(n.texto.length > 220 ? `${n.texto.slice(0, 217)}…` : n.texto))
        }
        else if (o.cosa === 'tiempo' && M.reloj) vista = { v: 'tiempo' }
        else return r('no_encontro', 'noEncontre', undefined, { tono: 'no' })
        return r('abre', 'aqui')
      }
      case 'total':
        if (!c) return nose()
        return c.estado === 'borrador' ? contesta(c) : r('total', 'aqui', T.esTotal($(cuentas(c).total, c.moneda)))
      case 'archivo': {
        if (c) return c.estado === 'aprobada' ? r('pdf', 'aqui', undefined, { efecto: { t: 'pdf', de: c } }) : contesta(c)
        if (k) return k.estado === 'agendada' ? r('ics', 'aqui', undefined, { efecto: { t: 'ics', de: k } }) : propone(k)
        if (vista.v === 'nota') return tocar('acta') ?? nose()
        const b = M.cotizaciones.filter((x) => x.estado === 'aprobada').at(-1)
        return b ? r('pdf', 'aqui', undefined, { efecto: { t: 'pdf', de: b } }) : r('no_encontro', 'noEncontre', undefined, { tono: 'no' })
      }
      case 'atareas':
        return tocar('atareas') ?? nose()
      case 'pregunta':
        if (!c || c.estado !== 'borrador') return nose()
        falta = o.de
        return r('cotiza_pregunta', o.de === 'precio' ? 'cotizaPrecio' : o.de === 'descuento' ? 'cotizaDescuento' : 'cotizaCuantos', undefined, { espera: true, tono: 'pregunta' })
      case 'luego':
        falta = undefined
        vista = { v: 'inicio' }
        return r('luego', 'luego')
      case 'reinicia':
        return M.reloj ? contar(M.reloj.total, M.reloj.nombre) : nose()
      case 'jornada':
        vista = { v: 'llegada' }
        return M.llegada ? r('llegada_ver', 'aqui', M.salida ? T.salidaA(F.hora(M.salida), M.salida - M.llegada < 60_000 ? T.unMinuto : T.lapso((M.salida - M.llegada) / 1000)) : T.llegadaA(F.hora(M.llegada))) : r('salida_sin', 'salidaSin', undefined, { tono: 'no' })
      case 'datos':
        return dicho('datos', 'datos')
      case 'tarea':
        if (o.varias) {
          for (const x of o.varias) M.tareas.push({ id: nuevo(), que: x, hecha: false })
          M.tareas = M.tareas.slice(-30)
          falta = undefined
          vista = { v: 'lista', de: 'tareas' }
          return r('tarea', 'tareaLista', T.anotado(minus(o.que)), { tono: 'listo' })
        }
        if (!o.que) {
          falta = 'tarea'
          return dicho('tareaQue', 'tarea_pregunta', { espera: true, aro: 'pregunta', tono: 'pregunta' })
        }
        return tarea(o.que, o.cuando)
      case 'lista': {
        const s = resumen()
        vista = { v: 'lista', de: o.de }
        falta = undefined
        const nada = o.de === 'todo' ? !s : o.de === 'tareas' ? !porHacer().length : o.de === 'citas' ? !porVenir().length && !sinConfirmar().length : !M.cotizaciones.length
        if (nada) return dicho('nadaPendiente', 'lista')
        return r('lista', 'pendiente', o.de === 'todo' ? T.tienes(s) : undefined)
      }
      case 'hecha': {
        const p = porHacer()
        const t = o.n ? (o.n < 0 ? p.at(-1) : p[o.n - 1]) : o.que ? p.find((x) => parecido(x.que, o.que!)) : p.length === 1 ? p[0] : undefined
        return t ? completa(t) : r('no_encontro', 'noEncontre', undefined, { tono: 'no' })
      }
      case 'quitar': {
        if (o.cosa === 'tiempo' || (vista.v === 'tiempo' && !o.n && !o.que)) return cancelaTiempo()
        if (o.cosa === 'nota') {
          const x = not() ?? M.notas.at(-1)
          if (!x) return r('no_encontro', 'noEncontre', undefined, { tono: 'no' })
          M.notas = M.notas.filter((y) => y !== x)
          return dicho('borrada', 'nota_borrada', { texto: T.borradaP(minus(T.tuNota)) })
        }
        if (o.cosa === 'cita') {
          const es = (x: Cita) => (!o.que || parecido(quien(x), o.que)) && (!o.del || mismoDia(x.fecha, o.del.fecha))
          const x = k && es(k) ? k : [...porVenir(), ...sinConfirmar()].find(es)
          if (!x) return r('no_encontro', 'noEncontre', undefined, { tono: 'no' })
          M.citas = M.citas.filter((y) => y !== x)
          return dicho('borrada', 'cita_borrada', { texto: T.borradaP(quien(x)) })
        }
        if (o.cosa === 'cotizacion' || (c && !o.n && !o.que)) {
          // «quítala», con un renglón a medias: se va ese renglón, no toda la cotización
          if (c && !o.cosa && (falta === 'precio' || falta === 'cantidad') && c.renglones.length > 1) {
            c.renglones.splice(activo, 1)
            activo = 0
            falta = undefined
            return contesta(c)
          }
          const x = c ?? M.cotizaciones.filter((y) => y.renglones.length).at(-1)
          if (!x) return r('no_encontro', 'noEncontre', undefined, { tono: 'no' })
          M.cotizaciones = M.cotizaciones.filter((y) => y !== x)
          falta = undefined
          return dicho('borrada', 'cotiza_borrada', { texto: T.borradaP(minus(T.cotizacion) + (x.cliente ? ` ${minus(T.para(nombrado(x.cliente, lang)))}` : '')) })
        }
        if (vista.v === 'nota' && !o.n && !o.que) {
          const x = (vista as { id: number }).id
          M.notas = M.notas.filter((y) => y.id !== x)
          return dicho('borrada', 'nota_borrada', { texto: T.borradaP(minus(T.tuNota)) })
        }
        if (k && !o.n && !o.que) return hacer({ t: 'quitar', cosa: 'cita' })
        const t = o.n ? (o.n < 0 ? M.tareas.at(-1) : M.tareas[o.n - 1]) : o.que ? M.tareas.find((x) => parecido(x.que, o.que!)) : undefined
        if (!t) return r('no_encontro', 'noEncontre', undefined, { tono: 'no' })
        M.tareas = M.tareas.filter((x) => x !== t)
        vista = { v: 'lista', de: 'tareas' }
        return M.tareas.length ? r('tarea_borrada', 'borrada', T.borradaP(minus(t.que))) : dicho('borrada', 'tarea_borrada', { texto: T.borradaP(minus(t.que)) })
      }
      case 'tiempo':
        return contar(o.seg, o.nombre)
      case 'alargar':
        if (!M.reloj) return contar(o.seg)
        if (M.reloj.resta !== null) M.reloj.resta += o.seg
        else M.reloj.fin = Math.max(ahora(), M.reloj.fin) + o.seg * 1000
        M.reloj.total = Math.max(M.reloj.total + o.seg, queda())
        M.reloj.sono = false
        vista = { v: 'tiempo' }
        return r('tiempo_mas', 'tiempoMas', T.sume(T.lapso(o.seg)))
      case 'pausa':
        if (M.reloj?.sono || (!M.reloj && M.tareas.some(alarma))) return cancelaTiempo()
        if (!M.reloj) return r('no_encontro', 'sinReloj', undefined, { tono: 'no' })
        if (vista.v !== 'cotizacion' && vista.v !== 'cita') vista = { v: 'tiempo' }
        M.reloj.resta ??= queda()
        return r('tiempo_pausa', 'tiempoPausa')
      case 'sigue':
        if (!M.reloj || M.reloj.sono) return nose()
        if (M.reloj.resta === null) return r('tiempo_resta', 'aqui', T.resta(T.lapso(queda())))
        M.reloj.fin = ahora() + M.reloj.resta * 1000
        M.reloj.total = Math.max(M.reloj.total, M.reloj.resta)
        M.reloj.resta = null
        falta = undefined
        return r('tiempo_sigue', 'tiempoSigue')
      case 'resta':
        if (M.reloj && vista.v !== 'cotizacion' && vista.v !== 'cita') vista = { v: 'tiempo' }
        return M.reloj ? r('tiempo_resta', 'aqui', T.resta(T.lapso(queda()))) : r('no_encontro', 'sinReloj', undefined, { tono: 'no' })
      case 'llegada':
        vista = { v: 'llegada' }
        if (M.llegada && !M.salida && ahora() - M.llegada < DIA) return r('llegada_ya', 'llegadaYa', T.yaLlego(T.alas(F.hora(M.llegada))))
        M.llegada = ahora()
        M.salida = null
        return r('llegada', 'llegada', T.llegadaA(F.hora(M.llegada)), { tono: 'listo' })
      case 'salida':
        vista = { v: 'llegada' }
        if (!M.llegada) return r('salida_sin', 'salidaSin', undefined, { tono: 'no' })
        M.salida ??= ahora()
        return r('salida', 'salida', T.salidaA(F.hora(M.salida), M.salida - M.llegada < 60_000 ? T.unMinuto : T.lapso((M.salida - M.llegada) / 1000)), { tono: 'listo' })
      case 'nota':
        if (o.texto) return nota(o.texto)
        vista = { v: 'reuniones' }
        return oye() ? r('dicta', 'notaDicta', undefined, { efecto: { t: 'dictar' } }) : ((falta = undefined), r('dicta', 'tareaQue', T.dictaP, { espera: true }))
      case 'calculo': {
        const x = dicho('cuenta', 'calculo', { texto: T.da(F.numero(cifra(o.valor))), muestra: o.expresion.replace(/\d+(?:\.\d+)?/g, (n) => F.numero(cifra(Number(n)))), grande: F.numero(cifra(o.valor)), aro: 'listo', tono: 'listo' })
        if (vista.v === 'dicho') vista.exacto = o.valor
        return x
      }
      case 'hora':
        return dicho('aqui', 'hora', { texto: T.son(F.hora(ahora())), muestra: F.dia(ahora()), grande: F.hora(ahora()) })
      case 'fecha':
        return dicho('aqui', 'fecha', { texto: T.hoyEs(F.diaBajo(ahora())) })
      case 'ayuda':
        return dicho('ayuda', 'ayuda')
      case 'quien':
        return dicho('quien', 'quien')
      case 'ocean':
        return dicho('ocean', 'ocean', { botones: [{ id: 'agenda', texto: T.reunion }, { id: 'whatsapp', texto: T.whatsapp, flojo: true }] })
      case 'precio':
        return dicho('precio', 'precio', { botones: [{ id: 'agenda', texto: T.reunion }, { id: 'whatsapp', texto: T.whatsapp, flojo: true }] })
      case 'persona':
        return dicho('persona', 'persona', { botones: [{ id: 'whatsapp', texto: T.whatsapp }, { id: 'agenda', texto: T.reunion, flojo: true }] })
      case 'clima':
        return dicho('red', 'red')
      case 'oigo':
        return c?.estado === 'borrador' || k?.estado === 'propuesta' ? r('oigo', 'oigo', undefined, { espera: true }) : dicho('oigo', 'oigo', { espera: true })
      case 'animo':
        return c?.estado === 'borrador' || k?.estado === 'propuesta' ? r('animo', 'animo', undefined, { espera: true }) : dicho('animo', 'animo', { espera: true })
      case 'chiste':
        return dicho('chiste', 'chiste')
      case 'nombre':
        if (o.nombre) M.nombre = o.nombre.replace(/(?:^|\s)\p{Ll}/gu, (x) => x.toLocaleUpperCase()).slice(0, 40)
        return o.nombre ? dicho('mucho', 'nombre', { texto: T.muchoGusto(M.nombre!), espera: true }) : M.nombre ? dicho('aqui', 'nombre', { texto: T.teLlamas(M.nombre) }) : dicho('sinNombre', 'nombre', { espera: true })
      case 'define':
        return dicho(({ agente: 'defAgente', ia: 'defIa', automatiza: 'defAutomatiza', presencia: 'defPresencia', mando: 'defMando' } as const)[o.de], 'define', o.de === 'agente' || o.de === 'automatiza' ? { botones: [{ id: 'agenda', texto: T.reunion }, { id: 'whatsapp', texto: T.whatsapp, flojo: true }] } : {})
      case 'demo':
        return ir('quote')
      case 'volumen':
        return dicho('volumen', 'volumen')
      case 'cuenta':
        return dicho('queCuenta', 'cuenta', { espera: true })
      case 'conocean':
        return dicho('conOcean', 'persona', { botones: [{ id: 'agenda', texto: T.reunion }, { id: 'whatsapp', texto: T.whatsapp, flojo: true }], aro: 'listo' })
      case 'perdon':
        return dicho('perdon', 'perdon', { espera: true, botones: [...(antes.length ? [{ id: 'deshacer', texto: T.deshacer }] : []), { id: oye() ? 'hablar' : 'inicio', texto: oye() ? T.hablar : T.inicio, icono: oye() ? ('mic' as const) : undefined, flojo: Boolean(antes.length) }] })
      case 'idioma': {
        const otros = (['es', 'en', 'zh'] as const).filter((x) => x !== lang && (!o.a || o.a === x || o.a === lang))
        return dicho('idiomas', 'idioma', { texto: o.a === lang ? T.yaEn : T.voz.idiomas, botones: otros.map((x, i) => ({ id: `idioma:${x}`, texto: T.lenguas[x], flojo: i > 0 })) })
      }
      case 'interes':
        pide = dijo
        return dicho(o.pregunta ? 'cuesta' : o.negocio ? 'negocio' : 'interes', 'interes', { botones: [{ id: 'agenda', texto: T.reunion }, { id: 'whatsapp', texto: T.whatsapp, flojo: true }], aro: 'listo' })
      case 'zona': {
        const f = (op: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(T.locale, { ...op, timeZone: o.tz }).format(ahora()).replace(/[\u00a0\u202f]/g, ' ')
        const h = f({ hour: 'numeric', minute: '2-digit', hour12: lang !== 'zh' })
        return dicho('aqui', 'zona', { texto: T.alla(o.lugar, h), muestra: `${o.lugar} · ${f({ weekday: 'long', day: 'numeric', month: 'long' })}`, grande: h })
      }
      case 'faltan': {
        const h = new Date(ahora()), n = Math.round((o.fecha.getTime() - new Date(h.getFullYear(), h.getMonth(), h.getDate()).getTime()) / DIA)
        return dicho('aqui', 'faltan', { texto: T.faltanDias(n, F.diaBajo(o.fecha)), muestra: F.dia(o.fecha), grande: n > 0 ? T.dias(n) : T.hoy, aro: 'listo' })
      }
      case 'cae':
        return dicho('aqui', 'cae', { texto: T.cae(F.dia(o.fecha)), muestra: T.cae(F.dia(o.fecha)) })
      case 'parte': {
        if (!c) return nose()
        const t = cuentas(c).total
        if (falta) return contesta(c)
        if (o.iva) {
          const x = c.iva || (lang === 'es' ? 19 : 7), u = cuentas({ ...c, iva: x })
          return r('parte', 'aqui', T.ivaSon(x, $(u.impuesto, c.moneda)), { espera: c.estado === 'borrador' })
        }
        return r('parte', 'aqui', o.cuotas ? T.enCuotas(o.cuotas, $(redondeaPago(t / o.cuotas, c.moneda), c.moneda)) : T.parteDe(o.pct!, $(redondeaPago((t * o.pct!) / 100, c.moneda), c.moneda)), { espera: c.estado === 'borrador' })
      }
      case 'nocampo':
        return r('no_campo', 'noCampo', undefined, { espera: true, tono: 'no' })
      case 'busca':
        return busca(o)
      case 'borratodas': {
        const de = o.de !== 'esto' ? o.de : vista.v === 'lista' && vista.de !== 'todo' ? vista.de : vista.v === 'lista' && !porAprobar().length && !M.citas.length ? 'tareas' : 'todo'
        if (de === 'todo') return hacer({ t: 'borrar' })
        const xs = de === 'tareas' ? M.tareas : de === 'citas' ? M.citas : de === 'notas' ? M.notas : M.cotizaciones.filter((x) => !x.ejemplo)
        if (!xs.length) return dicho('nadaPendiente', 'lista')
        const x = dicho('borrarTodo', 'borrar_pregunta', { texto: T.borroTodas(T.clases[de]), botones: [{ id: 'si', texto: T.si }, { id: 'no', texto: T.no, flojo: true }], aro: 'pregunta', espera: true, tono: 'pregunta' })
        alSi = () => {
          if (de === 'tareas') M.tareas = []
          else if (de === 'citas') M.citas = []
          else if (de === 'notas') M.notas = []
          else M.cotizaciones = []
          falta = undefined
          return dicho('borrado', 'borrado', { texto: T.borreTodas(T.clases[de]), aro: 'listo', tono: 'listo' })
        }
        return x
      }
      case 'deshace': {
        const s = antes.pop()
        if (!s) return (c && c.estado === 'borrador' && !c.ejemplo) || (k && k.estado === 'propuesta') ? hacer({ t: 'no' }) : hacer({ t: 'perdon' })
        ;[M, vista, falta, activo, enCurso] = JSON.parse(s) as [Memoria, Vista, Contexto['falta'] | undefined, number, typeof enCurso]
        falta ??= undefined
        const q = cot(), z = cit()
        const sigueY = q?.estado === 'borrador' && !q.ejemplo ? contesta(q) : z?.estado === 'propuesta' ? propone(z) : null
        return r('deshace', 'deshecho', sigueY ? T.voz.deshecho + (lang === 'zh' ? '' : ' ') + sigueY.texto : undefined, { espera: Boolean(sigueY) })
      }
      case 'enviar':
        return enviar(o.por, o.que)
      case 'afuera': {
        let que = o.que.replace(/^(?:por favor|please)\s+/i, '')
        // «llama a Mónica» queda en la lista como «Llamar a Mónica»
        if (lang === 'es') for (const [a, b] of INFINITIVO) que = que.replace(a, b)
        que = mayus(que)
        const x = dicho(o.casa ? 'casa' : 'afuera', 'afuera', { botones: [{ id: 'si', texto: T.si }, { id: 'no', texto: T.no, flojo: true }], aro: 'pregunta', espera: true, tono: 'pregunta' })
        alSi = () => tarea(que)
        return x
      }
      case 'borrar': {
        const x = dicho('borrarTodo', 'borrar_pregunta', { botones: [{ id: 'si', texto: T.si }, { id: 'no', texto: T.no, flojo: true }], aro: 'pregunta', espera: true, tono: 'pregunta' })
        alSi = () => {
          M = enBlanco()
          falta = undefined
          return dicho('borrado', 'borrado', { aro: 'listo', tono: 'listo' })
        }
        return x
      }
      case 'si':
        if (si) return si()
        if (c) return aprobar(c)
        if (k) return agendar(k)
        if (vista.v === 'tiempo' && M.reloj?.resta != null) return hacer({ t: 'sigue' })
        if (vista.v === 'nota') return tocar('atareas') ?? nose()
        // un «sí» suelto con algo por aprobar: se vuelve a mostrar y se vuelve a preguntar
        if (enCurso && sigue(enCurso)) {
          const v = enCurso, x = M.cotizaciones.find((y) => y.id === v.id), z = M.citas.find((y) => y.id === v.id)
          if (v.v === 'cotizacion' && x?.estado === 'borrador' && !x.ejemplo) return (vista = v), contesta(x)
          if (v.v === 'cita' && z?.estado === 'propuesta') return (vista = v), propone(z)
        }
        return dicho('saludo', 'saludo', { espera: true })
      case 'no':
        falta = undefined
        if (si) return inicio()
        if (c && c.estado === 'borrador') {
          M.cotizaciones = M.cotizaciones.filter((x) => x !== c)
          return dicho('cotizaCancelada', 'cotiza_cancelada')
        }
        if (k && k.estado === 'propuesta') {
          M.citas = M.citas.filter((x) => x !== k)
          return dicho('citaCancelada', 'cita_cancelada')
        }
        if (vista.v === 'tiempo') return cancelaTiempo()
        // «cancélala», con la cita ya agendada: se quita de verdad
        if (/cancel|取消/.test(llano(dijo)) && (k || c)) return hacer({ t: 'quitar', cosa: k ? 'cita' : 'cotizacion' })
        return inicio()
      case 'inicio':
        return inicio()
      case 'repite':
        return { ...ultima, efecto: undefined, calla: undefined, hizo: 'repite' }
      case 'sonido':
        return r('sonido', o.si ? 'conSonido' : 'aqui', o.si ? undefined : T.mudo, { efecto: { t: 'sonido', si: o.si } })
      // una cortesía no quita de la pantalla lo que está esperando aprobación
      case 'saludo':
        if (M.nombre && c?.estado !== 'borrador' && k?.estado !== 'propuesta') return dicho('saludo', 'saludo', { texto: T.hola(M.nombre), espera: true })
        return (c?.estado === 'borrador' && !c.ejemplo) || k?.estado === 'propuesta' ? r(o.t, o.t, undefined, { espera: true }) : dicho(o.t, o.t, { espera: true })
      case 'gracias':
        return (c?.estado === 'borrador' && !c.ejemplo) || k?.estado === 'propuesta' ? r(o.t, o.t, undefined, { espera: true }) : dicho(o.t, o.t)
      case 'adios':
        return dicho('adios', 'adios')
      default:
        return nose()
    }
  }
  /** no entendió: con algo en pantalla dice cómo cambiarlo; si no, ofrece dejarlo anotado, para que nunca sea un callejón sin salida */
  function nose(): Respuesta {
    if (vista.v === 'cotizacion' && !falta) return r('nose', 'noseCotiza', undefined, { tono: 'no', espera: true })
    if (vista.v === 'cotizacion' || vista.v === 'cita') return r('nose', falta ? 'nose' : 'noseCita', falta === 'precio' ? `${T.voz.nose} ${T.voz.cotizaPrecio}` : undefined, { tono: 'no', espera: true })
    const que = dijo.trim().replace(/[.,;]+$/, '')
    // una orden clara que aquí no se hace no es algo que no se entendió
    if (/^(?:abr|cierr|tom[ae]|pon|reprod|enciend|prend|apag|bloque|activ|desactiv|instal|grab|cambi|open|close|take|put|play|turn|lock|install|record)\p{L}*\s+\S/iu.test(llano(que)) && que.split(/\s+/).length < 6) return dicho('noPuedo', 'nose', { tono: 'no', espera: true })
    if (lang === 'zh' ? que.length < 6 : que.split(/\s+/).length < 3) return dicho('nose', 'nose', { aro: 'error', tono: 'no', espera: true })
    const x = dicho('noseAnota', 'nose', { muestra: `${T.voz.noseAnota}\n«${que.length > 60 ? `${que.slice(0, 57)}…` : que}»`, botones: [{ id: 'si', texto: T.si }, { id: 'no', texto: T.no, flojo: true }], aro: 'pregunta', tono: 'no', espera: true })
    alSi = () => tarea(mayus(que))
    return x
  }
  const mismoDia = (a: number, b: Date) => new Date(a).toDateString() === b.toDateString()
  const alarma = (t: Tarea) => Boolean(t.aviso) && !t.hecha && /^(?:alarma|alarm|闹钟)$/i.test(t.que)
  /** los pagos en pesos van sin centavos */
  const redondeaPago = (v: number, m: Moneda) => (m === 'COP' ? Math.round(v) : redondo(v))
  /** lo que hay en la agenda: contesta y muestra, sin crear nada */
  function busca(o: Extract<Orden, { t: 'busca' }>): Respuesta {
    const una = (x: Cita, hizo = 'busca'): Respuesta => {
      vista = { v: 'cita', id: x.id }
      const t = [quien(x), F.diaBajo(x.fecha), F.hora(x.fecha), ...(x.lugar ? [minus(x.lugar)] : [])]
      return x.estado === 'propuesta' ? { ...propone(x), texto: T.sinConfirmar(t) } : r(hizo, 'aqui', T.esLaCita(t))
    }
    const todas = [...porVenir(), ...sinConfirmar()]
    if (o.prox || o.que) {
      if (o.falta) {
        const z = o.que ? todas.find((y) => parecido(`${quien(y)} ${y.motivo ?? ''}`, o.que!)) : todas[0]
        if (!z) return o.que && todas.length ? r('no_encontro', 'noEncontre', undefined, { tono: 'no' }) : dicho('sinCitas', 'busca')
        vista = { v: 'cita', id: z.id }
        return r('busca', 'aqui', T.faltaPara(T.largo((z.fecha - ahora()) / 1000), quien(z)))
      }
      const x = o.que ? todas.find((y) => parecido(`${quien(y)} ${y.motivo ?? ''} ${y.lugar ?? ''}`, o.que!)) ?? (o.cuando ? todas.find((y) => mismoDia(y.fecha, o.cuando!.fecha)) : undefined) : todas[0]
      return x ? una(x) : dicho('sinCitas', 'busca')
    }
    if (o.cuando || o.semana) {
      const de = o.cuando?.fecha ?? new Date(ahora()), fin = new Date(de.getFullYear(), de.getMonth(), de.getDate() + (o.semana ? (7 - de.getDay()) % 7 || 7 : 0), 23, 59, 59).getTime()
      const ini = new Date(de.getFullYear(), de.getMonth(), de.getDate()).getTime()
      const xs = [...porVenir(), ...sinConfirmar()].filter((x) => x.fecha >= ini && x.fecha <= fin).sort((a, b) => a.fecha - b.fecha)
      // «¿estoy libre el jueves a las 3?»
      if (o.libre && o.cuando?.hora) {
        const f = o.cuando.fecha.getTime(), x = xs.find((y) => y.fecha <= f && f < y.fecha + y.min * 60_000)
        return x ? una(x) : dicho('aqui', 'busca', { texto: T.libreA(F.diaBajo(f), F.hora(f)), aro: 'listo' })
      }
      const ts = porHacer().filter((x) => x.fecha !== undefined && x.fecha >= ini && x.fecha <= fin)
      const nombra1 = (f: number) => (mismoDia(f, new Date(ahora())) ? T.hoy : mismoDia(f, new Date(ahora() + DIA)) ? T.manana : T.elDia(F.diaBajo(f)))
      const nombre = o.semana ? T.estaSemana : nombra1(ini)
      // «¿qué tengo el miércoles?», y la cita es el miércoles de la otra semana
      if (!xs.length && !ts.length && o.cuando?.semana !== undefined) {
        const x = todas.find((y) => y.fecha > fin && y.fecha < fin + 13 * DIA && new Date(y.fecha).getDay() === o.cuando!.semana)
        if (x) {
          vista = { v: 'cita', id: x.id }
          return x.estado === 'propuesta' ? una(x) : r('busca', 'aqui', `${T.diaLibre(nombre)} ${T.eseDia(nombra1(x.fecha), [`${quien(x)}, ${F.hora(x.fecha)}`])}`)
        }
      }
      if (!xs.length && !ts.length) return dicho('aqui', 'busca', { texto: T.diaLibre(nombre), aro: 'listo' })
      const dicta = [...xs.map((x) => `${quien(x)}, ${o.semana ? `${F.semana(x.fecha)} ` : ''}${F.hora(x.fecha)}`), ...ts.map((x) => minus(x.que))]
      vista = { v: 'lista', de: xs.length ? 'citas' : 'tareas' }
      return r('busca', 'aqui', T.eseDia(nombre, dicta.slice(0, 4)))
    }
    return todas.length ? una(todas[0]) : dicho('sinCitas', 'busca')
  }
  function inicio(): Respuesta {
    vista = { v: 'inicio' }
    falta = undefined
    alSi = null
    return r('inicio', 'saludo')
  }
  function cancelaTiempo(): Respuesta {
    const a = M.tareas.filter(alarma)
    if (!M.reloj && !a.length) return r('no_encontro', 'sinReloj', undefined, { tono: 'no' })
    if (!M.reloj) {
      M.tareas = M.tareas.filter((x) => !alarma(x))
      return dicho('borrada', 'tarea_borrada', { texto: T.borradaP(minus(a[0].que)) })
    }
    M.reloj = null
    falta = undefined
    vista = { v: 'inicio' }
    return r('tiempo_cancelado', 'borrada', T.sinReloj)
  }

  const responde = (x: Respuesta) => {
    if (x.hizo !== 'repite') ultima = x
    return x
  }

  /** una frase, dicha o escrita */
  function contexto(): Contexto {
    const c = cot()
    return {
      vista: vista.v === 'cotizacion' ? 'cotizacion' : vista.v === 'cita' ? 'cita' : vista.v === 'tiempo' ? 'tiempo' : vista.v === 'lista' ? 'tareas' : 'inicio',
      falta,
      ...(c?.renglones[activo] ? { renglon: c.renglones[activo], renglones: c.renglones, moneda: c.moneda } : {}),
      ...(M.reloj ? { reloj: true } : {}),
      ...(vista.v === 'dicho' && vista.voz === 'cuenta' && vista.exacto !== undefined ? { valor: vista.exacto } : {}),
      ...(c?.estado === 'aprobada' || cit()?.estado === 'agendada' ? { cerrada: true } : {}),
    }
  }
  /** corre algo y, si cambió lo que la persona tiene, deja apuntado cómo estaba */
  function conMemoria<X>(f: () => X): X {
    const foto = JSON.stringify([M, vista, falta ?? null, activo, enCurso]), era = JSON.stringify([M.cotizaciones, M.citas, M.tareas, M.notas])
    const cuantosHabia = antes.length
    const x = f()
    if (antes.length >= cuantosHabia && era !== JSON.stringify([M.cotizaciones, M.citas, M.tareas, M.notas])) antes = [...antes, foto].slice(-12)
    return x
  }
  function decir(frase: string): Respuesta {
    dijo = frase
    return conMemoria(() => decirlo(frase))
  }
  function decirlo(frase: string): Respuesta {
    const cuandoEs = new Date(ahora())
    frase = conPrecio(frase, false)
    let o = entender(frase, lang, cuandoEs, contexto())
    // «¿qué hora es?» y después «mejor 30»: se sigue hablando de la cotización
    if ((o.t === 'nose' || o.t === 'clima') && enCurso && vista.v !== enCurso.v && sigue(enCurso)) {
      const donde = vista
      vista = enCurso
      const p = entender(frase, lang, cuandoEs, contexto())
      if (/^(?:ajustar|mover|total|pregunta|archivo|parte)$/.test(p.t)) o = p
      else vista = donde
    }
    return anota(responde(hacer(o)))
  }
  const sigue = (v: NonNullable<typeof enCurso>) => (v.v === 'cotizacion' ? M.cotizaciones : M.citas).some((x) => x.id === v.id)
  const anota = <X,>(x: X): X => {
    if (vista.v === 'cotizacion' || vista.v === 'cita') enCurso = vista
    return x
  }
  /** lo que se dictó en una reunión entra entero, sin buscarle órdenes */
  const dictado = (texto: string): Respuesta => responde(texto.trim().length > 2 ? nota(texto.trim()) : r('dicta_nada', 'nose', T.dictaP, { tono: 'no' }))

  /** un botón, una fila o un icono de la pantalla */
  function tocar(id: string): Respuesta | null {
    // el «+» repetido es un solo cambio: «deshaz» vuelve a la cantidad de antes de empezar
    if ((id === 'mas' || id === 'menos') && ultimoToque) return tocarlo(id)
    ultimoToque = id === 'mas' || id === 'menos'
    return conMemoria(() => tocarlo(id))
  }
  function tocarlo(id: string): Respuesta | null {
    const c = cot(), k = cit()
    const [que, arg] = id.split(':')
    const salida = ((): Respuesta | null => {
      switch (que) {
        case 'hablar':
          return r('hablar', 'aqui', '', { efecto: { t: 'escuchar' } })
        case 'dictar':
          return hacer({ t: 'nota' })
        case 'si':
        case 'no':
        case 'inicio':
          return hacer({ t: que })
        case 'pdf':
          return c?.estado === 'aprobada' ? r('pdf', 'aqui', undefined, { efecto: { t: 'pdf', de: c } }) : null
        case 'ics':
        case 'google':
          return k?.estado === 'agendada' ? r(que, 'aqui', undefined, { efecto: { t: que, de: k } }) : null
        case 'enviar':
          return enviar('', '')
        case 'whatsapp':
          return r(que, 'persona', undefined, { efecto: { t: que, ...(pide ? { pide } : {}) } })
        case 'agenda':
          return r(que, 'persona', undefined, { efecto: { t: que } })
        case 'deshacer':
          return hacer({ t: 'deshace' })
        case 'idioma':
          return r('idioma', 'idiomas', '', { efecto: { t: 'idioma', a: arg as Idioma } })
        case 'acta': {
          const n = vista.v === 'nota' ? M.notas.find((x) => x.id === (vista as { id: number }).id) : undefined
          return n ? r('acta', 'aqui', undefined, { efecto: { t: 'acta', de: n } }) : null
        }
        case 'atareas': {
          const n = vista.v === 'nota' ? M.notas.find((x) => x.id === (vista as { id: number }).id) : undefined
          if (!n?.tareas.length || n.pasada) return null
          for (const t of n.tareas) M.tareas.push({ id: nuevo(), que: t, hecha: false })
          n.pasada = true
          vista = { v: 'lista', de: 'tareas' }
          return r('nota_tareas', 'tareaLista', T.pasadas(n.tareas.length), { tono: 'listo' })
        }
        case 'pausa':
        case 'sigue':
          return hacer({ t: que })
        case 'llegada':
        case 'salida':
          return hacer({ t: que })
        case 'nuevacita':
          return hacer({ t: 'cita' })
        case 'otra':
          return vista.v === 'cotizacion' ? hacer({ t: 'cotizar', renglones: [] }) : hacer({ t: 'cita' })
        case 'agregar':
          return hacer({ t: 'tarea', que: '' })
        case 'fila': {
          const t = M.tareas.find((x) => x.id === Number(arg))
          if (t) return completa(t)
          const q = M.cotizaciones.find((x) => x.id === Number(arg))
          if (q) {
            vista = { v: 'cotizacion', id: q.id }
            activo = 0
            return r('abre', 'aqui')
          }
          const z = M.citas.find((x) => x.id === Number(arg))
          if (z) {
            vista = { v: 'cita', id: z.id }
            return r('abre', 'aqui')
          }
          return null
        }
        case 'renglon':
          activo = Number(arg)
          return r('renglon', 'aqui', '')
        case 'mas':
        case 'menos': {
          const s = que === 'mas' ? 1 : -1
          if (c && c.renglones[activo] && c.estado === 'borrador') {
            const n = c.renglones[activo]
            const p = n.cantidad >= 1000 ? 100 : n.cantidad >= 100 ? 10 : n.cantidad >= 20 && s > 0 ? 5 : n.cantidad > 20 ? 5 : 1
            n.cantidad = Math.max(1, Math.min(999_999, Math.round((n.cantidad + s * p) / p) * p || 1))
            return r('cotiza_toque', 'cotizaCambio', falta || c.ejemplo ? '' : T.total($(cuentas(c).total, c.moneda), nombrado(c.cliente ?? '', lang)), { calla: true })
          }
          if (k && k.estado === 'propuesta') {
            const f = k.fecha + s * 1_800_000
            if (f > ahora()) k.fecha = Math.round(f / 1_800_000) * 1_800_000
            k.hora = true
            falta = undefined
            return r('cita_toque', 'citaLista', T.propone([elDe(k.fecha, false), F.hora(k.fecha)]), { calla: true })
          }
          if (vista.v === 'tiempo' && M.reloj?.resta != null) {
            M.reloj.resta = Math.max(60, Math.min(10_800, Math.round(M.reloj.resta / 60) * 60 + s * 60))
            M.reloj.total = M.reloj.resta
            return r('tiempo_toque', 'aqui', '')
          }
          return null
        }
        default:
          return null
      }
    })()
    anota(0)
    return salida && salida.texto ? responde(salida) : salida
  }

  /** los cinco iconos de arriba (y las pestañas de la consola) */
  function ir(m: Mision): Respuesta {
    alSi = null
    falta = undefined
    if (m === 'home') {
      if (!resumen()) return responde(inicio())
      vista = { v: 'lista', de: 'todo' }
      return responde(r('lista', 'pendiente', T.tienes(resumen())))
    }
    if (m === 'quote') {
      const b = M.cotizaciones.filter((c) => c.renglones.length).at(-1)
      activo = 0
      if (b) {
        vista = { v: 'cotizacion', id: b.id }
        return responde(b.estado === 'borrador' && !b.ejemplo ? contesta(b) : r('abre', b.ejemplo ? 'cotizaEjemplo' : 'aqui'))
      }
      const cop = lang === 'es'
      const c: Cotizacion = { id: nuevo(), renglones: [{ que: T.vacia, cantidad: 20, precio: cop ? 18500 : 18 }], moneda: cop ? 'COP' : 'USD', desc: 0, iva: 0, estado: 'borrador', fecha: ahora(), ejemplo: true }
      M.cotizaciones = [...M.cotizaciones.filter((x) => x.renglones.length), c]
      vista = { v: 'cotizacion', id: c.id }
      return responde(r('cotiza_ejemplo', 'cotizaEjemplo'))
    }
    if (m === 'nfc') {
      vista = { v: 'llegada' }
      return responde(r('llegada_ver', 'aqui', M.llegada ? T.llegadaA(F.hora(M.llegada)) : `${T.acercate}. ${T.acercateP}`))
    }
    if (m === 'memory') {
      vista = { v: 'reuniones' }
      return responde(r('reuniones', 'aqui', T.dictaP))
    }
    return responde(dicho('ayuda', 'ayuda'))
  }

  /** con el paso del tiempo: se acaba la cuenta o llega la hora de un aviso */
  function tic(): Respuesta | null {
    const w = M.reloj
    if (w && w.resta === null && !w.sono && ahora() >= w.fin) {
      w.sono = true
      vista = { v: 'tiempo' }
      return responde(r('tiempo_fin', 'tiempoFin', w.nombre ? `${T.voz.tiempoFin} ${w.nombre}.` : undefined, { tono: 'aviso' }))
    }
    const t = M.tareas.find((x) => x.aviso && !x.hecha && x.fecha! <= ahora())
    if (t) {
      t.aviso = false
      return responde(dicho('recuerdo', 'recuerdo', { texto: mayus(t.que), botones: [{ id: `fila:${t.id}`, texto: T.listo }, { id: 'inicio', texto: T.inicio, flojo: true }], aro: 'pregunta', tono: 'aviso' }))
    }
    return null
  }

  // ------------------------------------------------------------------------------------------------ lo que se ve
  function cara(): Cara {
    const mic: Boton = oye() ? { id: 'hablar', texto: T.hablar, icono: 'mic' } : { id: 'inicio', texto: T.inicio }
    const envia: Boton = { id: 'enviar', texto: entrega.archivo === 'no' ? T.enviaWhatsapp : entrega.enviar === 'menu' ? T.compartir : T.porWhatsapp }
    switch (vista.v) {
      case 'cotizacion': {
        const c = cot()
        if (!c) break
        const t = cuentas(c), borrador = c.estado === 'borrador', uno = c.renglones.length === 1, k = c.renglones[Math.min(activo, c.renglones.length - 1)]
        const sinP = c.renglones.some((x) => !x.precio)
        const extra = [c.desc ? junto(T.desc(c.desc)) : '', c.iva ? junto(T.iva(c.iva)) : ''].filter(Boolean).join(' · ')
        if (!c.renglones.length) return { clave: `cot${c.id}?`, modo: 'tarjeta', mision: 'quote', aro: 'pregunta', estado: T.cotizacion, rotulo: c.cliente ? T.para(nombrado(c.cliente, lang)) : T.cotizacion, texto: T.voz.cotizaQue, botones: oye() ? [mic, { id: 'no', texto: T.cancelar, flojo: true }] : [{ id: 'no', texto: T.cancelar, flojo: true }] }
        return {
          clave: `cot${c.id}${c.estado}`,
          modo: 'tarjeta',
          mision: 'quote',
          aro: borrador ? (c.ejemplo ? 'reposo' : 'pregunta') : 'listo',
          estado: c.ejemplo ? T.ejemplo : !borrador ? T.aprobada : sinP ? T.esperaPrecio : T.esperaSi,
          rotulo: c.cliente ? T.para(nombrado(c.cliente, lang)) : T.cotizacion,
          grande: $(t.total, c.moneda),
          valor: t.total,
          formato: (n) => $(c.moneda === 'COP' ? Math.round(n) : redondo(n), c.moneda),
          texto: [uno ? (k.precio ? (borrador ? T.porUnidad(k.que, $(k.precio, c.moneda)) : `${k.cantidad} × ${k.que}`) : T.falta1(k.que)) : '', extra].filter(Boolean).join(' · ') || undefined,
          filas: uno ? undefined : c.renglones.map((x, i) => ({ id: `renglon:${i}`, izq: x.cantidad === 1 ? x.que : `${F.numero(x.cantidad)} × ${x.que}`, der: x.precio ? $(redondo(x.cantidad * x.precio), c.moneda) : '?', activa: borrador && i === activo })),
          paso: borrador && k ? { valor: F.numero(k.cantidad), menos: 'menos', mas: 'mas' } : undefined,
          botones: borrador ? (sinP ? [mic, { id: 'no', texto: T.cancelar, flojo: true }] : [{ id: 'si', texto: T.aprobar }, { id: 'no', texto: T.cancelar, flojo: true }]) : [entrega.archivo === 'no' ? envia : { id: 'pdf', texto: entrega.archivo === 'comparte' ? T.pdfComparte : T.pdf }, { id: 'inicio', texto: T.listo, flojo: true }, ...(entrega.archivo === 'baja' ? [{ ...envia, flojo: true, lado: true }] : [])],
          dibujo: borrador ? undefined : 'visto',
        }
      }
      case 'cita': {
        const c = cit()
        if (!c) break
        const lista = c.estado === 'agendada'
        return {
          clave: `cita${c.id}${c.estado}`,
          modo: 'tarjeta',
          mision: 'memory',
          aro: lista ? 'listo' : 'pregunta',
          estado: lista ? T.agendada : c.hora ? T.esperaSi : T.sinFecha,
          rotulo: elDe(c.fecha, false),
          grande: lista ? F.hora(c.fecha) : undefined,
          texto: c.lugar || (c.con && c.motivo) ? `${quien(c)}\n${[c.con ? c.motivo : '', c.lugar ? minus(c.lugar) : '', junto(T.dura(c.min))].filter(Boolean).join(' · ')}` : `${quien(c)}${quien(c).length > 17 ? '\n' : ' · '}${junto(T.dura(c.min))}`,
          paso: lista ? undefined : { valor: F.hora(c.fecha), menos: 'menos', mas: 'mas', cifra: true },
          botones: lista ? [{ id: 'ics', texto: T.ics }, { id: 'inicio', texto: T.listo, flojo: true }, ...(entrega.cita === 'archivo' ? [{ id: 'google', texto: T.google, flojo: true, lado: true }] : []), { id: 'enviar', texto: T.porWhatsapp, flojo: true, lado: true }] : [{ id: 'si', texto: T.agendar }, { id: 'no', texto: T.cancelar, flojo: true }],
          dibujo: lista ? 'visto' : undefined,
        }
      }
      case 'lista': {
        const de = vista.de
        const filas: Fila[] = []
        if (de === 'todo' || de === 'cotizaciones') for (const c of (de === 'todo' ? porAprobar() : M.cotizaciones.filter((x) => !x.ejemplo && x.renglones.length)).slice().reverse()) filas.push({ id: `fila:${c.id}`, izq: c.cliente ?? T.cotizacion, der: $(cuentas(c).total, c.moneda) })
        if (de === 'todo' || de === 'citas') for (const c of [...sinConfirmar(), ...porVenir()]) filas.push({ id: `fila:${c.id}`, izq: quien(c), der: c.estado === 'propuesta' ? T.sinConfirma : pronta(c.fecha) })
        if (de === 'todo' || de === 'tareas') for (const t of [...porHacer(), ...M.tareas.filter((x) => x.hecha).slice(-3)]) filas.push({ id: `fila:${t.id}`, izq: t.que, der: t.fecha ? (t.todoElDia ? (t.fecha - ahora() < 6 * DIA ? mayus(F.semana(t.fecha)) : F.fechaCorta(t.fecha)) : t.fecha - ahora() < DIA && new Date(t.fecha).getDate() === new Date(ahora()).getDate() ? F.hora(t.fecha) : pronta(t.fecha)) : undefined, hecha: t.hecha })
        if (!filas.length) break
        return { clave: `lista${de}`, modo: 'tarjeta', mision: 'home', aro: 'reposo', estado: cuantos() || T.nada, rotulo: de === 'citas' ? T.cita : de === 'cotizaciones' ? T.cotizacion : T.pendientes, filas, botones: [oye() ? mic : { id: 'agregar', texto: T.agregar }, { id: 'inicio', texto: T.inicio, flojo: true }] }
      }
      case 'tiempo': {
        const w = M.reloj
        if (!w) break
        const s = queda(), fin = w.sono, quieto = w.resta !== null, nuevo_ = quieto && !w.fin
        return {
          clave: `tiempo${fin}${nuevo_}`,
          modo: 'tarjeta',
          mision: 'home',
          aro: fin ? 'pregunta' : 'tiempo',
          estado: fin ? T.seAcabo : quieto && !nuevo_ ? T.enPausa : nuevo_ ? T.reloj : T.contando,
          rotulo: w.nombre ?? T.reloj,
          grande: nuevo_ ? undefined : cronometro(s),
          paso: nuevo_ ? { valor: cronometro(s), menos: 'menos', mas: 'mas', cifra: true } : undefined,
          botones: fin ? [{ id: 'inicio', texto: T.listo }] : [quieto ? { id: 'sigue', texto: nuevo_ ? T.empezar : T.seguir } : { id: 'pausa', texto: T.pausar }, { id: 'no', texto: T.cancelar, flojo: true }],
        }
      }
      case 'llegada': {
        const { llegada: a, salida: b } = M
        return {
          clave: `llegada${a ?? 0}${b ?? 0}`,
          modo: 'tarjeta',
          mision: 'nfc',
          aro: a ? 'listo' : 'reposo',
          estado: a ? F.dia(b ?? a) : T.misiones[3],
          rotulo: b ? T.salida : a ? T.llegada : undefined,
          grande: b ? F.hora(b) : a ? F.hora(a) : undefined,
          texto: b ? T.lapso((b - a!) / 1000) : a ? undefined : `${T.acercate}.\n${T.acercateP}`,
          botones: a && !b ? [{ id: 'salida', texto: T.registrarSalida }, { id: 'inicio', texto: T.listo, flojo: true }] : b ? [{ id: 'inicio', texto: T.listo }] : [{ id: 'llegada', texto: T.registrar }],
          dibujo: a ? 'visto' : 'ondas',
        }
      }
      case 'reuniones':
        return { clave: 'reuniones', modo: 'tarjeta', mision: 'memory', aro: 'reposo', estado: cuantos() || T.misiones[4], rotulo: T.misiones[4], texto: T.dictaP, botones: [...(oye() ? [{ id: 'dictar', texto: T.dictar, icono: 'mic' as const }] : []), { id: 'nuevacita', texto: T.agendar, flojo: oye() }] }
      case 'nota': {
        const n = M.notas.find((x) => x.id === (vista as { id: number }).id)
        if (!n) break
        const h = [...n.tareas.map((t, i) => ({ id: `h${i}`, izq: t })), ...n.fechas.map((t, i) => ({ id: `f${i}`, izq: t }))]
        return { clave: `nota${n.id}`, modo: 'tarjeta', mision: 'memory', aro: 'listo', estado: T.hallado(n.tareas.length, n.fechas.length) || T.listo, rotulo: T.tuNota, texto: h.length ? undefined : n.texto, filas: h.length ? h : undefined, botones: [entrega.archivo === 'no' ? envia : { id: 'acta', texto: entrega.archivo === 'comparte' ? T.actaComparte : T.acta }, n.tareas.length && !n.pasada ? { id: 'atareas', texto: T.aTareas, flojo: true } : { id: 'inicio', texto: T.listo, flojo: true }, ...(entrega.archivo === 'baja' ? [{ ...envia, flojo: true, lado: true }] : [])] }
      }
      case 'dicho':
        return { clave: `dicho${vista.n}`, modo: 'tarjeta', mision: 'voice', aro: vista.aro, estado: vista.voz === 'recuerdo' ? T.recordatorio : vista.voz === 'cuenta' ? T.resultado : '', grande: vista.grande, texto: vista.texto, botones: vista.botones }
    }
    return { clave: 'inicio', modo: 'inicio', mision: 'home', aro: 'reposo', estado: cuantos() || T.nada, grande: F.hora(ahora()), texto: F.dia(ahora()), botones: [oye() ? mic : { id: 'ejemplos', texto: T.verEjemplos }] }
  }

  /** algo que decir que no viene de una orden: «no te oí», «sin permiso» */
  function avisa(texto: string): Respuesta {
    // lo que se estaba haciendo no se pierde: el aviso solo ocupa la pantalla si no había nada
    if (vista.v !== 'inicio' && vista.v !== 'dicho' && vista.v !== 'reuniones') return r('aviso', 'nose', texto, { tono: 'no' })
    return dicho('nose', 'aviso', { texto, aro: 'error', tono: 'no' })
  }
  /** de lo que se está hablando, para sugerir la frase que sigue */
  function tema(): keyof Textos['sugiere'] {
    const c = cot()
    if (c?.estado === 'borrador') return falta === 'precio' ? 'precio' : falta === 'cantidad' ? 'cantidad' : falta === 'renglones' ? 'renglones' : 'cotizacion'
    if (cit()?.estado === 'propuesta') return 'cita'
    if (vista.v === 'tiempo' && M.reloj && !M.reloj.sono) return falta === 'tiempo' ? 'cuanto' : 'tiempo'
    if (vista.v === 'reuniones') return 'reuniones'
    return vista.v === 'lista' ? 'lista' : 'inicio'
  }

  /**
   * En inglés «eighteen fifty» son 18.50. Dicho al micrófono (`oido`) llega escrito «1850»: si son varias unidades se lee igual, y en
   * «3 laptops at 1250» no se toca. Y «five caps at twelve» llega como «at 12:00», que aquí no es una hora.
   */
  function conPrecio(x: string, oido: boolean): string {
    if (lang !== 'en') return x
    let y = precioIngles(oido ? horaEsPrecio(x) : x)
    const p = entender(y, lang, new Date(ahora()), contexto())
    if (p.t !== 'ajustar' && !(p.t === 'cotizar' && (pideCotizar(x) || p.renglones.some((r) => r.cantidad > 1)))) return x
    if (!oido) return y
    const va = p.t === 'cotizar' ? p.renglones : p.t === 'ajustar' ? [...(p.agrega ?? []), { cantidad: cot()?.renglones[p.cual ?? activo]?.cantidad ?? 1, precio: p.precio ?? 0 }] : []
    const deCentavos = (n: number) => n > 1000 && n < 10_000 && n % 100 > 0
    for (const r of va) if (r.cantidad >= 5 && deCentavos(r.precio)) y = conCentavos(y, r.precio)
    // «make it 1999» sobre 20 camisetas a 18.50: son 19.99, no 1.999 camisetas
    const ahi = cot()?.renglones[(p.t === 'ajustar' ? p.cual : undefined) ?? activo]
    if (p.t === 'ajustar' && p.cantidad && deCentavos(p.cantidad) && ahi && ahi.cantidad >= 5 && ahi.precio > 0 && ahi.precio < 100 && p.cantidad > ahi.cantidad * 10) y = conCentavos(y, p.cantidad)
    return y
  }

  /** una sugerencia que no cambiaría nada («con IVA», si ya lo tiene) no se ofrece */
  function sobra(frase: string): boolean {
    const c = cot()
    if (!c) return false
    const o = entender(frase, lang, new Date(ahora()), contexto())
    if (o.t !== 'ajustar') return false
    return o.agrega ? o.agrega.every((a) => c.renglones.some((x) => llano(x.que) === llano(a.que))) : o.iva !== undefined ? o.iva === c.iva : o.desc !== undefined ? o.desc === c.desc : o.cantidad !== undefined && o.cantidad === c.renglones[activo]?.cantidad
  }

  return {
    decir,
    dictado,
    sobra,
    avisa,
    tema,
    /** de las maneras en que el micrófono oyó la frase: la primera que se entienda, y si está a medias, otra igual que esté completa */
    mejor: (versiones: string[]) => {
      const xs = versiones.map((x) => ({ x, o: entender(x, lang, new Date(ahora()), contexto()) }))
      const a = xs.find(({ o }) => o.t !== 'nose' && !(o.t === 'clima' && o.vaga)) ?? xs[0]
      const entera = (o: Orden) => (o.t === 'cotizar' ? o.renglones.length > 0 && o.renglones.every((y) => (y.precio || o.total) && !y.supuesta) : o.t === 'cita' ? Boolean(o.cuando?.hora) : true)
      return conPrecio((entera(a.o) ? a : (xs.find(({ o }) => o.t === a.o.t && entera(o)) ?? a)).x, true)
    },
    /** cuánto silencio esperar después de lo que va diciendo, en milisegundos: poco si ya está completo, más si le falta algo */
    pausa: (frase: string) => {
      const p = llano(frase).replace(/[^\p{L}\p{N}%]+/gu, ' ').trim()
      if (!p || COLGADA[lang].test(p)) return 2400
      const o = entender(frase, lang, new Date(ahora()), contexto())
      switch (o.t) {
        case 'nose':
        case 'clima':
          return 2000
        case 'si':
        case 'no':
        case 'inicio':
        case 'repite':
        case 'pausa':
        case 'sigue':
        case 'total':
        case 'deshace':
        case 'gracias':
        case 'adios':
          return 750
        case 'cotizar':
          // «…a 18» puede seguir en «quinientos»
          return !o.renglones.length || (!o.total && o.renglones.some((x) => !x.precio)) ? 2400 : /(?:\d|[零一二三四五六七八九十百千万])$/.test(p) ? 1400 : 1100
        case 'cita':
          return o.cuando?.hora || (falta === 'cuando' && o.cuando) ? 1100 : 2200
        case 'tarea':
          return !o.que ? 2400 : o.cuando ? 1200 : 1700
        case 'nota':
          return o.texto ? 2200 : 1200
        default:
          return 1100
      }
    },
    tocar,
    ir,
    tic,
    cara,
    /** de 1 a 0, para el anillo */
    avance: () => (M.reloj && vista.v === 'tiempo' ? Math.max(0, Math.min(1, queda() / M.reloj.total)) : -1),
    /** hay algo que avisar más adelante */
    espera: () => Boolean(M.reloj && M.reloj.resta === null && !M.reloj.sono) || M.tareas.some((t) => t.aviso && !t.hecha),
    memoria: () => M,
    ultima: () => ultima,
    get vista() {
      return vista.v
    },
  }
}
export type Sistema = ReturnType<typeof crearSistema>

/** lo que se guardó en esta visita, solo si se entiende */
export function recuerda(s: string | null): Memoria | null {
  try {
    const m = JSON.parse(s ?? 'null') as Memoria | null
    if (!m || m.v !== 1 || ![m.cotizaciones, m.citas, m.tareas, m.notas].every(Array.isArray)) return null
    return { ...enBlanco(), ...m, cotizaciones: m.cotizaciones.filter((c) => !c.ejemplo) }
  } catch {
    return null
  }
}
