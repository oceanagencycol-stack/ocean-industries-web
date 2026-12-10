/**
 * Segmentos de una experiencia canvas-first y la línea de tiempo que los recorre.
 *
 * Un segmento ocupa `scrollVh` altos de ventana de scroll virtual. La línea de tiempo traduce el scroll global a
 * progreso local (0..1) y llama:
 *   enter(dir)     al entrar (dir 1 = bajando, -1 = subiendo)
 *   scrub(p)       en cada cuadro con el progreso local
 *   update(dt, t)  en cada cuadro mientras está activo
 *   teardown(dir)  al salir
 *   preload()      una vez, cuando faltan ≤ 1,5 vh para llegar (o antes de entrar por un salto)
 *
 * Si el scroll cruza varios segmentos en un cuadro (Fin, un salto), se recorren todos en orden: cada uno entra, llega a
 * su borde y sale. Así el estado siempre es el de un scroll natural.
 *
 * Saltos de depuración `?seg=id`: `jumpTo` reproduce el ciclo de vida de los anteriores en orden
 * (enter → scrub(1) → teardown) y entra al pedido en su progreso 0.
 */
export type Dir = 1 | -1

export interface Segment {
  readonly id: string
  /** Largo en altos de ventana. */
  readonly scrollVh: number
  /** Nombre visible (HUD). */
  readonly label?: string
  preload?(): Promise<unknown> | void
  enter(dir: Dir): void
  scrub(p: number): void
  update?(dt: number, time: number): void
  teardown(dir: Dir): void
}

export interface TimelineEvents {
  /** Cambió el segmento activo. */
  onChange?(seg: Segment, index: number, prev: number): void
}

/** Distancia (vh) a la que se precarga el siguiente segmento. */
export const PRELOAD_VH = 1.5

export class Timeline {
  readonly segments: readonly Segment[]
  /** Índice del activo (-1 antes de empezar). */
  index = -1
  /** Progreso local del activo. */
  progress = 0
  /** Progreso global 0..1. */
  global = 0
  readonly totalVh: number

  private starts: number[] = []
  private preloads = new Map<string, Promise<unknown>>()
  private events: TimelineEvents

  constructor(segments: readonly Segment[], events: TimelineEvents = {}) {
    if (!segments.length) throw new Error('Timeline: sin segmentos')
    const ids = new Set<string>()
    for (const s of segments) {
      // Un id duplicado no da error en ninguna parte y hace hablar al segmento equivocado (lección 3).
      if (ids.has(s.id)) throw new Error(`Timeline: id duplicado "${s.id}"`)
      ids.add(s.id)
    }
    this.segments = segments
    this.events = events
    let acc = 0
    for (const s of segments) {
      this.starts.push(acc)
      acc += s.scrollVh
    }
    this.totalVh = acc
  }

  get active(): Segment | null {
    return this.segments[this.index] ?? null
  }

  indexOf(id: string): number {
    return this.segments.findIndex((s) => s.id === id)
  }

  /** Inicio del segmento en vh. */
  startVh(id: string): number {
    const i = this.indexOf(id)
    return i < 0 ? 0 : this.starts[i]
  }

  /** Largo total en px para un alto de ventana. */
  lengthPx(vhPx: number): number {
    return this.totalVh * vhPx
  }

  /** Precarga (memorizada) de un segmento. */
  preload(seg: Segment): Promise<unknown> {
    let p = this.preloads.get(seg.id)
    if (!p) {
      p = Promise.resolve(seg.preload?.()).catch((err) => {
        console.warn(`[segments] preload de "${seg.id}" falló`, err)
      })
      this.preloads.set(seg.id, p)
    }
    return p
  }

  /** Aplica una posición de scroll (px) con el alto de ventana actual. */
  set(scrollPx: number, vhPx: number): void {
    const v = Math.max(0, scrollPx / Math.max(1, vhPx))
    let i = this.segments.length - 1
    for (let k = 0; k < this.segments.length; k++) {
      if (v < this.starts[k] + this.segments[k].scrollVh) {
        i = k
        break
      }
    }
    if (i !== this.index) this.walkTo(i)
    const seg = this.segments[i]
    this.progress = Math.min(1, Math.max(0, (v - this.starts[i]) / seg.scrollVh))
    this.global = Math.min(1, v / this.totalVh)
    seg.scrub(this.progress)
    // Precarga del siguiente cuando faltan ≤ 1,5 vh.
    const next = this.segments[i + 1]
    if (next && this.starts[i + 1] - v <= PRELOAD_VH) void this.preload(next)
  }

  update(dt: number, time: number): void {
    this.active?.update?.(dt, time)
  }

  /**
   * Salto de depuración: reproduce en orden el ciclo de vida de los anteriores y entra a `id`.
   * Devuelve el scroll (en vh) donde empieza el segmento, para fijar el scroll virtual sin animación.
   */
  async jumpTo(id: string): Promise<number> {
    const target = this.indexOf(id)
    if (target < 0) return 0
    if (this.index >= 0) this.active?.teardown(1)
    for (let k = 0; k < target; k++) {
      const s = this.segments[k]
      await this.preload(s)
      s.enter(1)
      s.scrub(1)
      s.teardown(1)
    }
    const seg = this.segments[target]
    await this.preload(seg)
    const prev = this.index
    this.index = target
    this.progress = 0
    seg.enter(1)
    seg.scrub(0)
    this.events.onChange?.(seg, target, prev)
    return this.starts[target]
  }

  /** Recorre los segmentos intermedios en orden hasta `i`. */
  private walkTo(i: number): void {
    const prev = this.index
    if (this.index < 0) {
      // Primer cuadro: entra al primero y, si el scroll arranca más adelante, recorre desde ahí.
      this.index = 0
      this.segments[0].enter(1)
    }
    const dir: Dir = i > this.index ? 1 : -1
    while (this.index !== i) {
      const cur = this.segments[this.index]
      cur.scrub(dir > 0 ? 1 : 0)
      cur.teardown(dir)
      this.index += dir
      const next = this.segments[this.index]
      if (dir > 0) void this.preload(next)
      next.enter(dir)
      if (this.index !== i) next.scrub(dir > 0 ? 1 : 0)
    }
    this.events.onChange?.(this.segments[i], i, prev)
  }
}
