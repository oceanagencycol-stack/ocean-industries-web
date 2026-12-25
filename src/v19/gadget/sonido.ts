/**
 * Los sonidos del gadget. Los avisos cortos se sintetizan aquí (no se descarga nada) y las frases grabadas se piden una por
 * una, la primera vez que hacen falta. Nada suena sin que la persona haya tocado algo: el contexto de audio nace en su toque.
 */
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
  private sonando: AudioBufferSourceNode | null = null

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
      const r = await fetch(url)
      return r.ok ? await this.ctx.decodeAudioData(await r.arrayBuffer()) : null
    })().catch(() => null)
    this.clips.set(url, p)
    void p.then((b) => b ?? this.clips.delete(url))
    return p
  }
  /** la hace sonar; termina cuando acaba, y dice si pudo */
  async clip(url: string, sigue: () => boolean): Promise<boolean> {
    const b = await this.pide(url)
    if (!b || !this.ctx || !this.sale || !sigue()) return Boolean(b)
    this.calla()
    const s = this.ctx.createBufferSource()
    s.buffer = b
    s.connect(this.sale)
    this.sonando = s
    return new Promise((ok) => {
      const fin = () => {
        if (this.sonando === s) this.sonando = null
        ok(true)
      }
      s.onended = fin
      // si la pestaña se durmió, `onended` puede no llegar
      setTimeout(fin, b.duration * 1000 + 1200)
      s.start()
    })
  }
  calla() {
    try {
      this.sonando?.stop()
    } catch {
      // ya había terminado
    }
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
