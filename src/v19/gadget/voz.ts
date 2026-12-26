/**
 * Oír y hablar.
 *
 * Para oír se usa el reconocimiento de voz del propio navegador: no hay servidor de OCEAN de por medio ni costo por uso. El
 * micrófono solo se abre con un toque, se cierra solo al terminar la frase y se apaga si la persona se va de la sección.
 * Cada navegador lo hace a su manera; aquí se emparejan (lo que hace cada uno se imita en qa/gadget-telefono.cjs):
 *   - Chrome y Edge avisan cuándo terminó la frase. Safari a veces no: si lleva un rato sin palabras nuevas, se cierra.
 *   - En Android los resultados seguidos llegan repetidos, y lo que va a medias puede venir marcado como terminado: se escucha
 *     de a una frase, y al dictar se vuelve a abrir.
 *   - En iPhone, con iOS 27, solo la primera escucha de la pestaña recibe sonido: las demás abren, no oyen y no avisan (WebKit
 *     321436 y 326069; arreglado en su código el 14-dic-2026, sin salir todavía). Lo que mejor funciona es no cortar ninguna
 *     escucha y que el gadget hable justo antes de abrir la siguiente. Si aun así no oye, queda el micrófono del teclado.
 *   - Firefox de computador oye en el propio equipo, con un paquete que él mismo ofrece bajar la primera vez.
 *   - El navegador que abren Instagram, Facebook y otras aplicaciones no deja oír: ahí también, el micrófono del teclado.
 *   - El nivel real del micrófono solo se mide en computador con Chromium; en un teléfono, abrirlo dos veces corta el
 *     reconocimiento, así que ahí la orbe se mueve con las palabras que van llegando.
 *
 * Para hablar se usan las frases grabadas y, si no hay, la mejor voz que tenga el equipo.
 */
import type { Idioma } from './numeros.ts'
import type { Sonido } from './sonido.ts'
import type { Voz } from './textos.ts'
import { android, cromo, enApp, iphone, iphoneDelicado, iphoneSordo, movil, zorro } from './equipo.ts'

interface Alternativa {
  transcript: string
  confidence: number
}
interface Resultado {
  isFinal: boolean
  length: number
  [i: number]: Alternativa
}
interface Evento extends Event {
  resultIndex: number
  results: { length: number; [i: number]: Resultado }
}
interface Reconoce extends EventTarget {
  lang: string
  processLocally?: boolean
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onstart: (() => void) | null
  onspeechstart: (() => void) | null
  onresult: ((e: Evento) => void) | null
  onerror: ((e: Event & { error: string }) => void) | null
  onend: (() => void) | null
}
interface Fabrica {
  new (): Reconoce
  available?(o: { langs: string[]; processLocally: boolean }): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>
}
const deVentana = () => {
  const w = window as unknown as { SpeechRecognition?: Fabrica; webkitSpeechRecognition?: Fabrica }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
export function puedeOir(): boolean {
  const d = document as Document & { featurePolicy?: { allowsFeature(f: string): boolean }; permissionsPolicy?: { allowsFeature(f: string): boolean } }
  const p = d.permissionsPolicy ?? d.featurePolicy
  return Boolean(deVentana()) && !enApp && isSecureContext && (!p || p.allowsFeature('microphone'))
}
/** qué dijo la persona sobre el micrófono: ya lo permitió, lo negó, o el navegador le está preguntando */
export const permisoMicro = async (): Promise<PermissionState | ''> => {
  try {
    return (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state
  } catch {
    return ''
  }
}
/** al dictar, cuánto silencio se espera antes de cerrar */
const CALLADA = 18_000
const REGION: Record<Idioma, string> = { es: 'es-CO', en: 'en-US', zh: 'zh-CN' }

/** sin: no se puede en este navegador · permiso: la persona dijo que no · nada: no se oyó nada · red · microfono: no hay ·
 *  baja: Firefox está bajando su paquete de voz · paquete: la persona no quiso bajarlo */
export type Fallo = 'sin' | 'permiso' | 'nada' | 'red' | 'microfono' | 'baja' | 'paquete'
export interface Escucha {
  abierto(): void
  parcial(texto: string): void
  /** lo que se entendió: la mejor versión primero */
  final(versiones: string[]): void
  fallo(f: Fallo): void
  /** Firefox está ofreciendo o bajando su paquete de voz */
  baja?(): void
  /** y ya lo tiene */
  lista?(): void
}

const igual = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
/** une lo que va llegando. Donde cada avance repite lo anterior, el nuevo lo reemplaza */
export function junta(partes: string[]): string {
  let s = ''
  for (const p of partes) {
    const t = p.trim()
    if (!t) continue
    if (s && igual(t).startsWith(igual(s))) s = t
    else s += (s && !(/\p{Script=Han}$/u.test(s) && /^\p{Script=Han}/u.test(t)) ? ' ' : '') + t
  }
  return s
}
/** hay iPhones que entregan la frase dos veces seguidas */
export const unaVez = (s: string) => s.replace(/^(.{8,}?)[\s,.]+\1$/iu, '$1')

export class Oido {
  activo = false
  private lang: Idioma
  private r: Reconoce | null = null
  private relojes: number[] = []
  private golpe = 0
  private ultimoGolpe = 0
  private medidor: { ctx: AudioContext; oido: AnalyserNode; datos: Uint8Array<ArrayBuffer>; flujo: MediaStream } | null = null
  /** cada vez que se abre, un número: lo que llegue de una vez anterior se ignora */
  private turno = 0
  private cierra: (() => void) | null = null
  /** en iPhone, la escucha que ya dio su frase y se está cerrando sola */
  private cerrando: { fin: Promise<void>; corta: () => void } | null = null
  /** cuántas veces se le ha oído algo a la persona, y cuántas seguidas abrió el micrófono sin que llegara nada */
  private oyo = 0
  private callo = 0
  private paquete = 0

  constructor(lang: Idioma) {
    this.lang = lang
  }

  /** conviene hablar justo antes de abrir: es lo que le devuelve el sonido al micrófono del iPhone */
  get pideAviso(): boolean {
    return iphone && (this.callo > 0 || (this.oyo > 0 && iphoneSordo) || 'sono' in document.documentElement.dataset)
  }
  /** a esta persona ya se le había oído y esta vez no llegó nada: vale la pena preguntarle y volver a abrir */
  get reintenta(): boolean {
    return iphone && this.oyo > 0 && this.callo === 1
  }
  /** abrió varias veces y nunca llegó nada: con este micrófono no se puede contar */
  get sordo(): boolean {
    return iphone && this.callo > 1
  }
  /** en iPhone, hablar con el micrófono todavía abierto lo deja sin sonido para la próxima */
  async cerrado(): Promise<void> {
    await this.cerrando?.fin
  }

  /** `seguido`: se abrió sola después de una pregunta, y quedarse callado también es una respuesta */
  escuchar(o: Escucha, { dictado = false, seguido = false } = {}): void {
    this.abortar()
    const F = deVentana()
    if (!F) return o.fallo('sin')
    const turno = ++this.turno
    const vive = () => turno === this.turno
    let hecho = false
    let antes = '' // al dictar, lo que ya quedó de las tandas anteriores
    let texto = ''
    let versiones: string[] = []
    let error: Fallo | '' = ''
    let parando = false
    let abrio = false
    let bajando = false
    /** cuándo llegaron las últimas palabras: al dictar, el silencio se cuenta aunque el micrófono se haya vuelto a abrir */
    let palabras = 0
    this.activo = true
    const suelta = () => {
      for (const t of this.relojes) clearTimeout(t)
      this.relojes = []
    }
    const espera = (ms: number, f: () => void) => {
      suelta()
      this.relojes.push(window.setTimeout(() => vive() && f(), ms))
    }
    const termina = () => {
      if (hecho || !vive()) return
      hecho = true
      suelta()
      this.activo = false
      this.r = null
      this.cierra = null
      this.apagaMedidor()
      const todo = (antes + ' ' + texto).trim()
      if (todo) {
        this.oyo++
        this.callo = 0
        o.final(dictado ? [todo] : versiones.length ? versiones : [todo])
      } else {
        // al dictar, el gadget acaba de hablar: si ni así llegó nada, no va a llegar
        if (!error && abrio && !seguido) this.callo += dictado ? 2 : 1
        o.fallo(error || 'nada')
      }
    }
    const abre = (idioma: string) => {
      let r: Reconoce
      try {
        r = new F()
      } catch {
        error = 'sin'
        return termina()
      }
      this.r = r
      r.lang = idioma
      r.interimResults = true
      r.maxAlternatives = dictado ? 1 : 4
      // en Android no existe escuchar de corrido; en iPhone, abrir varias veces es justo lo que lo deja sordo
      r.continuous = dictado && !android
      if (zorro) r.processLocally = true
      let otroIdioma = false
      let acabo = false
      const acaba = () => {
        if (acabo || !vive()) return
        acabo = true
        if (otroIdioma) return abre(idioma.split('-')[0])
        // al dictar en un teléfono cada frase cierra el micrófono: se vuelve a abrir hasta que la persona termine
        if (dictado && !parando && !error && (antes + texto).length < 5000) {
          if (texto) antes = `${antes} ${/[.!?。]$/.test(texto) ? texto : texto + (this.lang === 'zh' ? '。' : '.')}`.trim()
          texto = ''
          return abre(idioma)
        }
        termina()
      }
      r.onstart = () => {
        if (!vive()) return
        // al dictar en un teléfono se abre varias veces: para la persona es una sola
        if (!abrio) {
          abrio = true
          palabras = performance.now()
          o.abierto()
          if (!movil && cromo) void this.enciendeMedidor(turno)
        }
        espera(!dictado ? (iphone ? 5500 : 7500) : iphone && !texto && !antes ? 9000 : Math.max(600, CALLADA - (performance.now() - palabras)), para)
      }
      r.onspeechstart = () => (this.golpea(0.4), undefined)
      r.onresult = (e) => {
        if (!vive() || acabo) return
        const limpia = (t: string) => (iphone ? unaVez(t.trim()) : t.trim())
        const s = limpia(junta(Array.from({ length: e.results.length }, (_, i) => e.results[i][0].transcript)))
        if (s && s !== texto) {
          this.golpea(0.85)
          palabras = performance.now()
        }
        texto = s
        const ult = e.results[e.results.length - 1]
        // en Android lo que va a medias puede llegar como «terminado», pero con confianza cero
        const cerro = ult.isFinal && (!android || ult[0].confidence > 0)
        versiones = e.results.length === 1 ? Array.from({ length: ult.length }, (_, i) => limpia(ult[i].transcript)).filter(Boolean) : [s]
        o.parcial((antes + ' ' + s).trim())
        // callada: se cierra sola. Si el navegador ya dio la frase por terminada, casi de inmediato
        if (!dictado) espera(cerro ? 220 : movil ? 1500 : 1800, para)
        else espera(CALLADA, para)
      }
      r.onerror = (e) => {
        if (!vive() || acabo) return
        if (e.error === 'language-not-supported') {
          if (idioma.includes('-')) otroIdioma = true
          else error = 'sin'
        } else if (e.error === 'not-allowed') error = bajando ? 'paquete' : 'permiso'
        else if (e.error === 'service-not-allowed') error = 'sin'
        else if (e.error === 'audio-capture') error = 'microfono'
        else if (e.error === 'network') error = 'red'
        // hay fallos después de los que el navegador no avisa que terminó
        if (error || otroIdioma) espera(700, acaba)
      }
      r.onend = acaba
      try {
        r.start()
      } catch {
        error = 'sin'
        termina()
      }
    }
    const para = () => {
      parando = true
      // cortar la escucha del iPhone puede dejar sordas a las que siguen: se usa lo que ya oyó y se le deja cerrar sola
      if (iphoneDelicado && !dictado && texto && this.r) {
        this.aparta(this.r)
        return termina()
      }
      try {
        this.r?.stop()
      } catch {
        // ya estaba cerrado
      }
      // hay navegadores que no avisan que terminaron
      espera(900, termina)
    }
    this.cierra = para
    // si el aviso del permiso queda sin contestar, no se queda abierto para siempre
    espera(45_000, () => ((error = 'permiso'), this.r?.abort(), termina()))
    const propio = navigator.languages?.find((l) => l.toLowerCase().startsWith(this.lang))
    const idioma = this.lang === 'zh' ? REGION.zh : propio && propio.includes('-') ? propio : REGION[this.lang]
    abre(idioma)
    if (zorro && F.available) {
      const estado = () => F.available!({ langs: [idioma], processLocally: true }).catch(() => 'unavailable' as const)
      void estado().then((e) => {
        if (!vive() || abrio || hecho || e === 'available') return
        if (e === 'unavailable') return (error = 'sin'), this.r?.abort(), termina()
        bajando = true
        o.baja?.()
        // puede tardar minutos: no se deja un micrófono pendiente de abrirse solo. Se mira cada tanto y se avisa
        espera(12_000, () => ((error = 'baja'), this.r?.abort(), termina()))
        clearInterval(this.paquete)
        let veces = 0
        this.paquete = window.setInterval(async () => {
          const ya = (await estado()) === 'available'
          if (!ya && ++veces < 200) return
          clearInterval(this.paquete)
          if (ya && !this.activo) o.lista?.()
        }, 3000)
      })
      return
    }
    // hay navegadores que tienen la función pero no el servicio, y ni arrancan ni avisan: con el permiso dado, no se espera más.
    // Safari pide dos permisos, y el del micrófono puede estar dado mientras la persona lee el otro: ahí no se adivina
    window.setTimeout(async () => {
      const p = vive() && !abrio && !hecho ? await permisoMicro() : ''
      if (!vive() || abrio || hecho || (p !== 'denied' && !(p === 'granted' && cromo))) return
      error = p === 'denied' ? 'permiso' : 'sin'
      termina()
    }, 3500)
  }
  /** deja que una escucha cierre por su cuenta; si se demora, se cierra */
  private aparta(r: Reconoce) {
    let ya = () => {}
    const fin = new Promise<void>((ok) => (ya = ok))
    const acaba = () => {
      clearTimeout(reloj)
      r.onend = null
      if (this.cerrando?.fin === fin) this.cerrando = null
      ya()
    }
    const cierra = (como: 'stop' | 'abort') => {
      try {
        r[como]()
      } catch {
        // ya estaba cerrado
      }
      acaba()
    }
    const reloj = setTimeout(() => cierra('stop'), 3000)
    r.onresult = r.onerror = r.onspeechstart = null
    r.onend = acaba
    this.cerrando = { fin, corta: () => cierra('abort') }
  }

  /** la persona tocó para terminar: se usa lo que haya */
  parar(): void {
    this.cierra?.()
  }
  /** se cierra sin usar nada */
  abortar(): void {
    this.turno++
    this.cerrando?.corta()
    for (const t of this.relojes) clearTimeout(t)
    this.relojes = []
    this.activo = false
    this.cierra = null
    try {
      this.r?.abort()
    } catch {
      // ya estaba cerrado
    }
    this.r = null
    this.apagaMedidor()
  }

  // ---- qué tan fuerte se habla ----
  private golpea(v: number) {
    this.golpe = v
    this.ultimoGolpe = performance.now()
  }
  private async enciendeMedidor(turno: number) {
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      if (turno !== this.turno || !this.activo) return flujo.getTracks().forEach((t) => t.stop())
      const ctx = new AudioContext(), oido = ctx.createAnalyser()
      oido.fftSize = 512
      oido.smoothingTimeConstant = 0.5
      ctx.createMediaStreamSource(flujo).connect(oido)
      this.medidor = { ctx, oido, datos: new Uint8Array(oido.fftSize), flujo }
    } catch {
      // sin medidor la orbe se mueve con las palabras
    }
  }
  private apagaMedidor() {
    const m = this.medidor
    this.medidor = null
    if (!m) return
    m.flujo.getTracks().forEach((t) => t.stop())
    void m.ctx.close().catch(() => {})
  }
  nivel(): number {
    if (!this.activo) return 0
    if (this.medidor) {
      this.medidor.oido.getByteTimeDomainData(this.medidor.datos)
      let s = 0
      for (const v of this.medidor.datos) s += ((v - 128) / 128) ** 2
      return Math.min(1, Math.sqrt(s / this.medidor.datos.length) * 7)
    }
    const t = performance.now()
    const cae = Math.exp(-(t - this.ultimoGolpe) / 420)
    return this.golpe * cae * (0.78 + 0.22 * Math.sin(t / 70))
  }
}

// ------------------------------------------------------------------------------------------------------------- hablar
/** «$ 370.000» se lee «370.000 pesos» */
export function paraLeer(s: string, lang: Idioma): string {
  if (lang === 'es')
    return (
      s
        // sin los puntos de los miles: una voz mexicana leería 370.000 como «trescientos setenta»
        .replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1')
        .replace(/US\$\s?([\d.,]*\d)/g, '$1 dólares')
        .replace(/\$\s?([\d.,]*\d)/g, '$1 pesos')
        .replace(/(\d)\s?%/g, '$1 por ciento')
        // «3:00 p. m.» también cierra la frase: ese punto se conserva
        .replace(/([ap]\. m\.)(?=\s+[¿¡\p{Lu}]|$)/gu, '$1.')
        .replace(/(\d{1,2})(:\d{2}) p\. m\./g, (_, h, m) => `${h}${m === ':00' ? '' : m} ${h === '12' ? 'del mediodía' : Number(h) > 6 ? 'de la noche' : 'de la tarde'}`)
        .replace(/(\d{1,2})(:\d{2}) a\. m\./g, (_, h, m) => `${h}${m === ':00' ? '' : m} de la ${h === '12' ? 'noche' : Number(h) < 5 ? 'madrugada' : 'mañana'}`)
        .replace(/\b1 min\b/g, '1 minuto')
        .replace(/(\d) min\b/g, '$1 minutos')
        .replace(/\b1 h\b/g, '1 hora')
        .replace(/(\d) h\b/g, '$1 horas')
        .replace(/(\d) s\b/g, '$1 segundos')
    )
  if (lang === 'en') return s.replace(/COP\s?([\d.,]*\d)/g, '$1 pesos').replace(/\b1 min\b/g, '1 minute').replace(/(\d) min\b/g, '$1 minutes').replace(/\b1 h\b/g, '1 hour').replace(/(\d) h\b/g, '$1 hours').replace(/(\d) s\b/g, '$1 seconds')
  return s.replace(/US\$\s?([\d.,]*\d)/g, '$1美元').replace(/COP\s?([\d.,]*\d)/g, '$1比索')
}
const JUGUETES = /\b(?:albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|fred|good news|grandma|grandpa|abuel[ao]|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox|espeak)\b/i
function mejorVoz(lang: Idioma): SpeechSynthesisVoice | null {
  const gusta = lang === 'es' ? ['es-co', 'es-us', 'es-mx', 'es-419'] : lang === 'en' ? ['en-us'] : ['zh-cn', 'cmn-hans-cn']
  const nota = (v: SpeechSynthesisVoice) => {
    const l = v.lang.toLowerCase().replace('_', '-')
    const i = gusta.indexOf(l)
    return (i < 0 ? 0 : 3 - i * 0.4) + (/natural|neural|premium|enhanced|mejorada|online/i.test(v.name) ? 6 : 0) + (/google/i.test(v.name) ? 3 : 0) + (/paulina|m[oó]nica|samantha|tingting|marisol|soledad/i.test(v.name) ? 1.5 : 0) - (JUGUETES.test(v.name) ? 20 : 0)
  }
  const cs = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang) || (lang === 'zh' && /^cmn/i.test(v.lang)))
  return cs.sort((a, b) => nota(b) - nota(a))[0] ?? null
}

export class Habla {
  hablando = false
  private lang: Idioma
  private sonido: Sonido
  private grabada: (v: Voz) => string | null
  private turno = 0
  private ultimaPalabra = 0
  private lista = false
  constructor(lang: Idioma, sonido: Sonido, grabada: (v: Voz) => string | null) {
    this.lang = lang
    this.sonido = sonido
    this.grabada = grabada
  }
  /** dentro del toque de la persona: en iPhone la voz solo queda permitida si algo se dijo en ese momento, y basta una vez */
  despierta(vaASonar = true) {
    this.sonido.despierta()
    if (!('speechSynthesis' in window)) return
    speechSynthesis.getVoices()
    if (!movil || !vaASonar || this.lista) return
    this.lista = true
    speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(' '), { volume: 0 }))
  }
  /** dice la frase y termina cuando acaba (o cuando la callan) */
  async decir(voz: Voz, texto: string): Promise<void> {
    this.callar()
    const turno = this.turno
    const vive = () => turno === this.turno
    this.hablando = true
    const url = this.grabada(voz)
    if (url && (await this.sonido.clip(url, vive))) {
      if (vive()) this.hablando = false
      return
    }
    if (vive() && 'speechSynthesis' in window && texto.trim()) {
      await new Promise<void>((ok) => {
        const u = new SpeechSynthesisUtterance(paraLeer(texto, this.lang))
        const v = mejorVoz(this.lang)
        try {
          if (v) u.voice = v
        } catch {
          // sin esa voz, el navegador usa la suya
        }
        u.lang = v?.lang ?? REGION[this.lang]
        u.rate = 1.04
        u.onboundary = () => (this.ultimaPalabra = performance.now())
        u.onstart = u.onboundary
        u.onend = u.onerror = () => ok()
        // hay equipos sin voces en ese idioma que nunca avisan que terminaron
        setTimeout(ok, 1800 + texto.length * 95)
        speechSynthesis.speak(u)
      })
    }
    if (vive()) this.hablando = false
  }
  callar() {
    this.turno++
    this.hablando = false
    this.sonido.calla()
    if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel()
  }
  nivel(): number {
    if (!this.hablando) return 0
    const v = this.sonido.nivel()
    if (v) return v
    const t = performance.now()
    return t - this.ultimaPalabra < 900 ? 0.34 + 0.3 * Math.abs(Math.sin(t / 95)) * Math.abs(Math.sin(t / 233)) : 0.08
  }
}
