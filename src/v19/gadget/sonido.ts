/**
 * Los sonidos del gadget. Los avisos cortos se sintetizan aquí (no se descarga nada), las frases grabadas se piden una por una, la
 * primera vez que hacen falta, y la voz en vivo suena mientras va llegando. Nada suena sin que la persona haya tocado algo: el
 * contexto de audio nace en su toque.
 */
import { de16, Remuestra } from './remuestra.ts'

/** en iPhone y iPad se le dice al equipo para qué se usa el audio: sin eso, después de oír queda bajito o mudo */
export function usoDelAudio(que: 'hablar' | 'oir' | 'nada') {
  const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (!s) return
  try {
    s.type = que === 'oir' ? 'play-and-record' : que === 'hablar' ? 'playback' : 'auto'
  } catch {
    // no lo deja cambiar: queda como estaba
  }
}

export type Tono = 'abre' | 'cierra' | 'toque' | 'listo' | 'pregunta' | 'aviso' | 'no'
/** cada nota: cuándo empieza, frecuencia, cuánto dura y volumen */
const NOTAS: Record<Tono, [number, number, number, number][]> = {
  abre: [[0, 659, 0.09, 0.16], [0.075, 988, 0.16, 0.15]],
  cierra: [[0, 880, 0.08, 0.13], [0.07, 587, 0.16, 0.12]],
  toque: [[0, 1760, 0.025, 0.05]],
  listo: [[0, 784, 0.12, 0.13], [0.09, 1175, 0.14, 0.13], [0.18, 1568, 0.34, 0.11]],
  pregunta: [[0, 698, 0.11, 0.12], [0.11, 880, 0.22, 0.12]],
  aviso: [[0, 988, 0.13, 0.18], [0.13, 1319, 0.26, 0.17], [0.52, 988, 0.13, 0.18], [0.65, 1319, 0.26, 0.17], [1.04, 988, 0.13, 0.18], [1.17, 1319, 0.42, 0.17]],
  no: [[0, 392, 0.11, 0.13], [0.1, 311, 0.22, 0.12]],
}

export class Sonido {
  activo = false
  private ctx: AudioContext | null = null
  private sale: GainNode | null = null
  private oido: AnalyserNode | null = null
  private datos = new Uint8Array(0)
  private clips = new Map<string, Promise<AudioBuffer | null>>()
  private sonando: { para(): void } | null = null

  /** se llama dentro de un toque de la persona: sin eso el navegador no deja sonar */
  despierta() {
    if (!this.ctx) {
      const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!A) return
      try {
        this.ctx = new A({ latencyHint: 'interactive' })
      } catch {
        return
      }
      this.sale = this.ctx.createGain()
      this.oido = this.ctx.createAnalyser()
      this.oido.fftSize = 256
      this.oido.smoothingTimeConstant = 0.6
      this.datos = new Uint8Array(this.oido.fftSize)
      this.sale.connect(this.oido)
      this.oido.connect(this.ctx.destination)
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {})
  }

  /** `fuerza`: la alarma que la persona puso suena aunque no haya pedido sonido */
  tono(t: Tono, fuerza = false) {
    const c = this.ctx
    if (!(this.activo || fuerza) || !c || !this.sale || c.state === 'closed') return
    const t0 = c.currentTime + 0.012
    for (const [en, f, dura, v] of NOTAS[t]) {
      const o = c.createOscillator(), g = c.createGain()
      o.type = 'sine'
      o.frequency.value = f
      const a = t0 + en
      g.gain.setValueAtTime(0.0001, a)
      g.gain.exponentialRampToValueAtTime(v, a + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, a + dura + 0.08)
      o.connect(g).connect(this.sale)
      o.start(a)
      o.stop(a + dura + 0.1)
    }
  }

  /** baja y abre una grabación (una sola vez) */
  pide(url: string): Promise<AudioBuffer | null> {
    const ya = this.clips.get(url)
    if (ya) return ya
    const p = (async () => {
      if (!this.ctx) return null
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) })
      return r.ok ? await this.ctx.decodeAudioData(await r.arrayBuffer()) : null
    })().catch(() => null)
    this.clips.set(url, p)
    void p.then((b) => b ?? this.clips.delete(url))
    return p
  }
  /** la hace sonar; termina cuando acaba, y dice si pudo. `paciencia`: si no llega en ese tiempo, no suena */
  async clip(url: string, sigue: () => boolean, paciencia = 8000): Promise<boolean> {
    const b = await Promise.race([this.pide(url), new Promise<null>((ok) => setTimeout(() => ok(null), paciencia))])
    if (!b || !sigue()) return Boolean(b)
    const s = this.pone(b, 0)
    if (!s) return false
    this.calla()
    this.sonando = { para: () => this.apaga(s.sale, [s.fuente]) }
    const mio = this.sonando
    return new Promise((ok) => {
      const fin = () => {
        if (this.sonando === mio) this.sonando = null
        ok(true)
      }
      s.fuente.onended = fin
      // si la pestaña se durmió, `onended` puede no llegar
      setTimeout(fin, b.duration * 1000 + 1200)
    })
  }
  /** pone a sonar un pedazo por su propia salida, para poder bajarla sin que truene */
  private pone(b: AudioBuffer, cuando: number, por?: GainNode): { fuente: AudioBufferSourceNode; sale: GainNode } | null {
    const c = this.ctx
    if (!c || !this.sale || c.state === 'closed') return null
    // el teléfono pausa el audio con una llamada o al soltar el micrófono
    if (c.state !== 'running') void c.resume().catch(() => {})
    const sale = por ?? c.createGain()
    if (!por) sale.connect(this.sale)
    const fuente = c.createBufferSource()
    fuente.buffer = b
    fuente.connect(sale)
    fuente.start(cuando)
    return { fuente, sale }
  }
  private apaga(sale: GainNode, fuentes: Iterable<AudioBufferSourceNode>) {
    const c = this.ctx!
    // cortar en seco suena a chasquido: se baja en 40 milésimas
    sale.gain.setValueAtTime(sale.gain.value, c.currentTime)
    sale.gain.linearRampToValueAtTime(0, c.currentTime + 0.04)
    for (const f of fuentes)
      try {
        f.stop(c.currentTime + 0.05)
      } catch {
        // ya había terminado
      }
  }
  /**
   * Un audio que va llegando (enteros de 16 bits, un canal, a `hz`): suena desde el primer pedazo. Dice si sonó algo. Si la red se
   * queda atrás hace un respiro y sigue, en vez de sonar a tirones.
   */
  async chorro(cuerpo: ReadableStream<Uint8Array>, hz: number, sigue: () => boolean, alSonar?: () => void): Promise<boolean> {
    const c = this.ctx
    const lector = cuerpo.getReader()
    if (!c || !this.sale) return void lector.cancel().catch(() => {}), false
    this.calla()
    const sale = c.createGain()
    sale.connect(this.sale)
    const fuentes = new Set<AudioBufferSourceNode>()
    this.sonando = { para: () => this.apaga(sale, fuentes) }
    const mio = this.sonando
    const remuestra = new Remuestra(hz, c.sampleRate)
    /** en qué muestra del reloj del equipo empieza el pedazo que sigue: contando muestras no queda rendija entre dos */
    let cuando = 0
    let sono = false
    let suelto = new Uint8Array(0)
    let junta: Float32Array[] = [], van = 0
    const pon = () => {
      if (!van) return
      const x = new Float32Array(van)
      let i = 0
      for (const p of junta) x.set(p, i), (i += p.length)
      junta = []
      van = 0
      const b = c.createBuffer(1, x.length, c.sampleRate)
      b.copyToChannel(x, 0)
      const ya = Math.ceil((c.currentTime + (sono ? 0.12 : 0.05)) * c.sampleRate)
      if (cuando < Math.ceil((c.currentTime + 0.01) * c.sampleRate)) cuando = ya
      const s = this.pone(b, cuando / c.sampleRate, sale)
      if (!s) return
      cuando += x.length
      fuentes.add(s.fuente)
      s.fuente.onended = () => fuentes.delete(s.fuente)
      if (!sono) alSonar?.()
      sono = true
    }
    try {
      for (;;) {
        const { done, value } = await lector.read()
        if (!sigue() || this.sonando !== mio) return void lector.cancel().catch(() => {}), true
        if (done) break
        // un número puede venir partido entre dos pedazos
        const todo = new Uint8Array(suelto.length + value.length)
        todo.set(suelto)
        todo.set(value, suelto.length)
        const n = todo.length & ~1
        suelto = todo.slice(n)
        const y = remuestra.pasa(de16(new Int16Array(todo.buffer.slice(0, n))))
        junta.push(y)
        van += y.length
        // el primero, apenas alcance a sostenerse; los demás, un poco más largos
        if (van >= c.sampleRate * (sono ? 0.2 : 0.12)) pon()
      }
    } catch {
      // se cortó: suena lo que alcanzó a llegar
    }
    junta.push(remuestra.pasa(new Float32Array(Math.round(hz * 0.02))))
    van += junta.at(-1)!.length
    pon()
    while (sigue() && this.sonando === mio && c.state !== 'closed') {
      const falta = cuando / c.sampleRate - c.currentTime
      if (falta <= 0) break
      await new Promise((ok) => setTimeout(ok, Math.min(200, falta * 1000 + 10)))
    }
    if (this.sonando === mio) this.sonando = null
    return sono
  }
  calla() {
    this.sonando?.para()
    this.sonando = null
  }
  /** qué tan fuerte suena ahora, de 0 a 1: la orbe se mueve con esto */
  nivel(): number {
    if (!this.oido || !this.sonando) return 0
    this.oido.getByteTimeDomainData(this.datos)
    let s = 0
    for (const v of this.datos) s += ((v - 128) / 128) ** 2
    return Math.min(1, Math.sqrt(s / this.datos.length) * 4.2)
  }
}
