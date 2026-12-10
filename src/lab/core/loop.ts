/**
 * Un solo requestAnimationFrame para todo el sitio.
 *
 * - Cada módulo se suscribe con `add(fn, orden)`; corren de menor a mayor orden (ver `ORDER`). Entrada y scroll
 *   primero, luego GSAP, la escena, el render y al final los paneles de depuración.
 * - `dt` en segundos con tope de 1/20 s: una pausa larga (pestaña en segundo plano, un GC) no hace saltar la física.
 * - Con la pestaña oculta el bucle se detiene (`visibilitychange`) y el reloj no corre; al volver arranca con dt de
 *   un cuadro.
 * - `afterNextRender(cb)` corre `cb` al final del próximo cuadro, después del render: sirve para arrancar audio o
 *   efectos sincronizados con lo que de verdad se dibujó (nunca con un setTimeout que adivina).
 * - Sin suscriptores el bucle duerme: una página quieta no pinta (lección 15 de craft-web-awwwards).
 * - Con `idleSleep` (OCEAN v17) también duerme con suscriptores: corre mientras alguien lo despierta (`wake(ms)`: la
 *   rueda, el toque, el teclado, el scroll) o lo retiene (`hold(clave, true)`: un audio que suena, el mar del cierre, un
 *   amortiguado que no ha llegado). Sin nada de eso, la página quieta no pide cuadros.
 */
export type TickFn = (dt: number, time: number, frame: number) => void

/** Orden recomendado de los suscriptores (menor corre antes). */
export const ORDER = {
  input: -100,
  scroll: -90,
  gsap: -50,
  update: 0,
  render: 100,
  hud: 200,
} as const

interface Sub {
  fn: TickFn
  order: number
  seq: number
}

/** Tope de delta: 1/20 s. */
export const MAX_DT = 1 / 20

class Loop {
  /** Cuadros dibujados desde el arranque. */
  frame = 0
  /** Segundos de reloj visible acumulados (no avanza con la pestaña oculta). */
  time = 0
  /** Delta del último cuadro (s). */
  dt = 1 / 60

  private subs: readonly Sub[] = []
  private seq = 0
  private raf = 0
  private last = -1
  private hidden = typeof document !== 'undefined' && document.hidden
  private due: Array<() => void> = []
  private awakeUntil = 0
  private holds = new Set<string>()
  /** Duerme aunque haya suscriptores cuando nadie lo despierta ni lo retiene. */
  idleSleep = false
  private paused = false

  /** Suspende el bucle entero (la intro a pantalla completa tapa la página: nada que medir ni pintar detrás). */
  pause(on: boolean): void {
    this.paused = on
    if (on && this.raf) {
      cancelAnimationFrame(this.raf)
      this.raf = 0
    }
    if (!on) {
      this.last = -1
      this.request()
    }
  }

  constructor() {
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility)
  }

  /** Suscribe `fn` con un orden; devuelve la función para desuscribir. */
  add(fn: TickFn, order = 0): () => void {
    // Copia al escribir: el cuadro en curso itera su propia lista sin sorpresas.
    const next = [...this.subs, { fn, order, seq: this.seq++ }]
    next.sort((a, b) => a.order - b.order || a.seq - b.seq)
    this.subs = next
    this.request()
    return () => this.remove(fn)
  }

  remove(fn: TickFn): void {
    this.subs = this.subs.filter((s) => s.fn !== fn)
  }

  /** Mantiene el bucle despierto `ms` milisegundos más. */
  wake(ms = 1200): void {
    const until = performance.now() + ms
    if (until > this.awakeUntil) this.awakeUntil = until
    this.request()
  }

  /** Retiene (o suelta) el bucle por una razón con nombre. */
  hold(key: string, on: boolean): void {
    if (on === this.holds.has(key)) return
    if (on) {
      this.holds.add(key)
      this.request()
    } else this.holds.delete(key)
  }

  /** Corre `cb` al final del próximo cuadro, ya dibujado. */
  afterNextRender(cb: () => void): void {
    this.due.push(cb)
    this.request()
  }

  /** ¿Hay cuadro pedido? (para pruebas y el HUD). */
  get running(): boolean {
    return this.raf !== 0
  }

  private request(): void {
    if (this.raf || this.hidden || this.paused) return
    this.raf = requestAnimationFrame(this.tick)
  }

  private tick = (now: number): void => {
    this.raf = 0
    if (this.hidden) return
    const dt = this.last < 0 ? 1 / 60 : Math.min(Math.max((now - this.last) / 1000, 0), MAX_DT)
    this.last = now
    this.dt = dt
    this.time += dt
    this.frame++
    // Lo que se pidió antes de este cuadro corre al final de este cuadro; lo que se pida durante, en el siguiente.
    const due = this.due
    this.due = []
    const subs = this.subs
    for (let i = 0; i < subs.length; i++) subs[i].fn(dt, this.time, this.frame)
    for (const cb of due) cb()
    const awake = !this.idleSleep || now < this.awakeUntil || this.holds.size > 0
    if (this.due.length || (this.subs.length && awake)) this.request()
    else this.last = -1
  }

  private onVisibility = (): void => {
    this.hidden = document.hidden
    if (this.hidden) {
      if (this.raf) cancelAnimationFrame(this.raf)
      this.raf = 0
      this.last = -1
    } else if (this.subs.length || this.due.length) {
      this.last = -1
      this.request()
    }
  }
}

/** El bucle del sitio (único). */
export const loop = new Loop()
