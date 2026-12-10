/**
 * Motor de sonido (Web Audio).
 *
 *   fuentes → bus (música · sfx · voz) → master → compresor (techo) → salida
 *
 * - Desbloqueo con el primer gesto (pointerup, click, keydown, touchend): antes de eso el contexto no existe o está
 *   suspendido y nada suena. Nunca se intenta sonar sin gesto.
 * - Buses con su ganancia y fundidos (`fade`) sin clics (rampas exponenciales sobre setTargetAtTime).
 * - `playOnFrame(name)`: suena al terminar el próximo cuadro dibujado (loop.afterNextRender), en sincronía con lo que
 *   se ve, no con un temporizador.
 * - Silencio recordado en localStorage (con try/catch: modo privado, cuotas o cookies bloqueadas no rompen nada).
 * - Pestaña oculta → `suspend()`; visible → `resume()` (si estaba desbloqueado y no está en silencio).
 * - Los sonidos son archivos (`url`, decodeAudioData) o síntesis (`synth`: un AudioBuffer generado en código).
 */
import { loop } from './loop'

export type Bus = 'music' | 'sfx' | 'voice'

export interface SoundDef {
  bus: Bus
  url?: string
  /** Genera el buffer en código (sin archivos). */
  synth?: (ctx: BaseAudioContext) => AudioBuffer
  gain?: number
  loop?: boolean
}

export interface PlayOptions {
  gain?: number
  rate?: number
  /** Fundido de entrada (s). */
  fadeIn?: number
}

export interface Voice {
  stop(fade?: number): void
}

type AnyWindow = Window & { webkitAudioContext?: typeof AudioContext }

const SILENT: Voice = { stop() {} }

export class AudioEngine {
  ctx: AudioContext | null = null
  private defs: Record<string, SoundDef>
  private buffers = new Map<string, AudioBuffer>()
  private loading = new Map<string, Promise<AudioBuffer | null>>()
  private master!: GainNode
  private buses = {} as Record<Bus, GainNode>
  private busLevel: Record<Bus, number> = { music: 0.5, sfx: 0.8, voice: 1 }
  private key: string
  private muted: boolean
  private unlocked = false
  private listeners = new Set<(muted: boolean) => void>()
  private offGesture: (() => void) | null = null

  constructor(defs: Record<string, SoundDef>, opts: { storageKey?: string; levels?: Partial<Record<Bus, number>> } = {}) {
    this.defs = defs
    this.key = opts.storageKey ?? 'ocean-web-lab-sound'
    Object.assign(this.busLevel, opts.levels)
    this.muted = this.readPref()
    document.addEventListener('visibilitychange', this.onVisibility)
  }

  get isMuted(): boolean {
    return this.muted
  }

  get isUnlocked(): boolean {
    return this.unlocked
  }

  onMute(fn: (muted: boolean) => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  /** Arma el desbloqueo con el primer gesto del visitante (una sola vez). */
  armFirstGesture(onUnlock?: () => void): void {
    if (this.unlocked || this.offGesture) return
    const events = ['pointerup', 'click', 'keydown', 'touchend'] as const
    const h = () => {
      void this.unlock().then((ok) => {
        if (!ok) return
        this.offGesture?.()
        this.offGesture = null
        onUnlock?.()
      })
    }
    for (const e of events) window.addEventListener(e, h, { capture: true, passive: true })
    this.offGesture = () => {
      for (const e of events) window.removeEventListener(e, h, { capture: true })
    }
  }

  /** Crea o reanuda el contexto (debe llamarse dentro de un gesto). */
  async unlock(): Promise<boolean> {
    try {
      if (!this.ctx) this.build()
      const ctx = this.ctx!
      if (ctx.state !== 'running' && !this.muted) await ctx.resume()
      this.unlocked = ctx.state === 'running' || this.muted
      return this.unlocked
    } catch {
      return false
    }
  }

  private build(): void {
    const Ctor = window.AudioContext || (window as AnyWindow).webkitAudioContext
    if (!Ctor) throw new Error('sin Web Audio')
    const ctx = new Ctor({ latencyHint: 'interactive' })
    this.ctx = ctx
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -10
    comp.knee.value = 8
    comp.ratio.value = 4
    comp.attack.value = 0.004
    comp.release.value = 0.2
    comp.connect(ctx.destination)
    this.master = ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 1
    this.master.connect(comp)
    for (const bus of ['music', 'sfx', 'voice'] as Bus[]) {
      const g = ctx.createGain()
      g.gain.value = this.busLevel[bus]
      g.connect(this.master)
      this.buses[bus] = g
    }
  }

  /** Carga (o sintetiza) un sonido; memorizado. Sin contexto aún, devuelve null. */
  load(name: string): Promise<AudioBuffer | null> {
    const ready = this.buffers.get(name)
    if (ready) return Promise.resolve(ready)
    const running = this.loading.get(name)
    if (running) return running
    const def = this.defs[name]
    const ctx = this.ctx
    if (!def || !ctx) return Promise.resolve(null)
    const p = (async () => {
      try {
        let buf: AudioBuffer
        if (def.synth) buf = def.synth(ctx)
        else if (def.url) buf = await ctx.decodeAudioData(await (await fetch(def.url)).arrayBuffer())
        else return null
        this.buffers.set(name, buf)
        return buf
      } catch {
        return null
      } finally {
        this.loading.delete(name)
      }
    })()
    this.loading.set(name, p)
    return p
  }

  /** Suena ya (si hay contexto y el buffer está listo; si no, lo carga y suena al llegar). */
  play(name: string, o: PlayOptions = {}): Voice {
    const ctx = this.ctx
    const def = this.defs[name]
    if (!ctx || !def || !this.unlocked) return SILENT
    let stopped = false
    let src: AudioBufferSourceNode | null = null
    let gain: GainNode | null = null
    const start = (buf: AudioBuffer) => {
      if (stopped) return
      src = ctx.createBufferSource()
      src.buffer = buf
      src.loop = !!def.loop
      src.playbackRate.value = o.rate ?? 1
      gain = ctx.createGain()
      const level = (def.gain ?? 1) * (o.gain ?? 1)
      const t = ctx.currentTime
      if (o.fadeIn) {
        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.exponentialRampToValueAtTime(Math.max(level, 0.0001), t + o.fadeIn)
      } else gain.gain.value = level
      src.connect(gain).connect(this.buses[def.bus])
      src.start()
      src.onended = () => {
        src?.disconnect()
        gain?.disconnect()
      }
    }
    const buf = this.buffers.get(name)
    if (buf) start(buf)
    else void this.load(name).then((b) => b && start(b))
    return {
      stop: (fade = 0.15) => {
        stopped = true
        if (!src || !gain) return
        const t = ctx.currentTime
        gain.gain.cancelScheduledValues(t)
        gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), t)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.01, fade))
        src.stop(t + Math.max(0.01, fade) + 0.02)
      },
    }
  }

  /** Suena al terminar el próximo cuadro dibujado. */
  playOnFrame(name: string, o: PlayOptions = {}): Promise<Voice> {
    return new Promise((res) => loop.afterNextRender(() => res(this.play(name, o))))
  }

  /** Fundido de un bus a un nivel (0..1) en `seconds`. */
  fade(bus: Bus, to: number, seconds = 0.6): void {
    this.busLevel[bus] = to
    const ctx = this.ctx
    const g = this.buses[bus]
    if (!ctx || !g) return
    g.gain.cancelScheduledValues(ctx.currentTime)
    g.gain.setTargetAtTime(to, ctx.currentTime, Math.max(0.01, seconds / 4))
  }

  setMuted(muted: boolean): void {
    if (muted === this.muted) return
    this.muted = muted
    try {
      localStorage.setItem(this.key, muted ? '0' : '1')
    } catch {
      /* sin almacenamiento: la preferencia dura la visita */
    }
    const ctx = this.ctx
    if (ctx) {
      this.master.gain.cancelScheduledValues(ctx.currentTime)
      this.master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.08)
      if (!muted && ctx.state !== 'running') void ctx.resume().then(() => (this.unlocked = true))
    }
    for (const fn of this.listeners) fn(muted)
  }

  private readPref(): boolean {
    try {
      return localStorage.getItem(this.key) === '0'
    } catch {
      return false
    }
  }

  private onVisibility = (): void => {
    const ctx = this.ctx
    if (!ctx) return
    if (document.hidden) void ctx.suspend().catch(() => {})
    else if (this.unlocked && !this.muted) void ctx.resume().catch(() => {})
  }

  destroy(): void {
    this.offGesture?.()
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.listeners.clear()
    void this.ctx?.close().catch(() => {})
    this.ctx = null
  }
}

/* ------------------------------------------------------------------ */
/*  Síntesis: sonidos generados en código (cero archivos)              */
/* ------------------------------------------------------------------ */

/** Ruido determinista (los sonidos son iguales en cada visita). */
function noise(seed: number): () => number {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) / 4294967295) * 2 - 1
  }
}

function buffer(ctx: BaseAudioContext, seconds: number, channels = 2): AudioBuffer {
  return ctx.createBuffer(channels, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate)
}

/** Escarcha: parciales agudos que se apagan a distinto ritmo + un soplo de ruido brillante. */
export function synthFrost(ctx: BaseAudioContext): AudioBuffer {
  const sr = ctx.sampleRate
  const b = buffer(ctx, 2.6)
  const parts = [1760, 2349, 2637, 3136, 3520, 4699].map((f, i) => ({ f: f * (1 + (i % 2 ? 0.003 : -0.002)), d: 0.6 + i * 0.28, a: 0.11 - i * 0.012, p: i * 0.7 }))
  for (let c = 0; c < 2; c++) {
    const out = b.getChannelData(c)
    const rnd = noise(77 + c)
    let hp = 0
    let prev = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / sr
      let v = 0
      for (const p of parts) v += Math.sin(2 * Math.PI * p.f * t + p.p + c * 0.4) * p.a * Math.exp(-t / p.d) * Math.min(1, t * 60)
      // Ruido con paso alto simple (soplo cristalino) que se apaga rápido.
      const n = rnd()
      hp = 0.92 * (hp + n - prev)
      prev = n
      v += hp * 0.05 * Math.exp(-t / 0.35)
      out[i] = v
    }
  }
  return b
}

/** Brasa: ruido grave que sube y se abre (filtro de un polo cuyo corte crece), con cola larga. */
export function synthEmber(ctx: BaseAudioContext): AudioBuffer {
  const sr = ctx.sampleRate
  const b = buffer(ctx, 3.4)
  for (let c = 0; c < 2; c++) {
    const out = b.getChannelData(c)
    const rnd = noise(311 + c * 13)
    let lp = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / sr
      const cutoff = 120 + 1400 * Math.min(1, t / 1.6)
      const k = 1 - Math.exp((-2 * Math.PI * cutoff) / sr)
      lp += (rnd() - lp) * k
      const env = Math.min(1, t / 0.9) * Math.exp(-Math.max(0, t - 1.2) / 0.9)
      out[i] = lp * env * 0.55 + Math.sin(2 * Math.PI * 55 * t) * 0.08 * env
    }
  }
  return b
}

/** Clic de interfaz: un golpe breve y seco. */
export function synthTick(ctx: BaseAudioContext): AudioBuffer {
  const sr = ctx.sampleRate
  const b = buffer(ctx, 0.08, 1)
  const out = b.getChannelData(0)
  for (let i = 0; i < out.length; i++) {
    const t = i / sr
    out[i] = Math.sin(2 * Math.PI * 1900 * t) * Math.exp(-t / 0.012) * 0.25
  }
  return b
}

/**
 * Fondo: 8 s que encadenan sin costura (cada frecuencia completa ciclos enteros en el largo del bucle): dos senos
 * graves desafinados, un quinto suave y una respiración lenta.
 */
export function synthDrone(ctx: BaseAudioContext): AudioBuffer {
  const sr = ctx.sampleRate
  const len = 8
  const b = buffer(ctx, len)
  const tones = [
    { f: 55, a: 0.16 },
    { f: 55.125, a: 0.12 },
    { f: 82.5, a: 0.07 },
    { f: 110.25, a: 0.035 },
  ]
  for (let c = 0; c < 2; c++) {
    const out = b.getChannelData(c)
    for (let i = 0; i < out.length; i++) {
      const t = i / sr
      const breath = 0.75 + 0.25 * Math.sin((2 * Math.PI * t) / len + c * 0.5)
      let v = 0
      for (const tone of tones) v += Math.sin(2 * Math.PI * tone.f * t + c * 0.3) * tone.a
      out[i] = v * breath
    }
  }
  return b
}
