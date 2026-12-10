/**
 * Scroll virtual para experiencias canvas-first (la página no scrollea: el valor vive aquí).
 *
 * - Rueda: normaliza `deltaMode` (líneas → 40 px, que da ~120 px por muesca como Chrome; páginas → alto de ventana).
 * - Táctil: arrastre 1:1 (× multiplicador) e inercia al soltar con caída exponencial.
 * - Teclado: flechas, AvPág/RePág, Espacio (Mayús+Espacio sube), Inicio/Fin. Respeta campos de texto, botones con
 *   foco y eventos ya atendidos (`defaultPrevented`): una puerta que escucha Espacio gana.
 * - Dos valores: `target` (lo que pidió la entrada) y `current` (suavizado con amortiguación independiente del fps:
 *   `1 - exp(-k·dt)`, el mismo resultado a 30 o a 144 Hz).
 * - Puertas: `lock()` ignora toda entrada; `setBarrier(px)` deja scrollear hacia atrás pero no pasar de `px`.
 */
export interface VirtualScrollOptions {
  /** Elemento que escucha rueda y táctil (por defecto window). */
  el?: HTMLElement | Window
  /** Constante de amortiguación k (1/s). Más alto = más pegado a la entrada. */
  damping?: number
  wheelMultiplier?: number
  touchMultiplier?: number
  keyboard?: boolean
}

const LINE_PX = 40
const SNAP_PX = 0.05

export class VirtualScroll {
  /** Valor pedido por la entrada (px). */
  target = 0
  /** Valor suavizado (px): es el que mueve la escena. */
  current = 0
  /** Velocidad del valor suavizado (px/s). */
  velocity = 0
  /** Largo total (px). */
  max = 0
  locked = false

  private barrier = Infinity
  private k: number
  private wheelMul: number
  private touchMul: number
  private el: HTMLElement | Window
  private touching = false
  private touchY = 0
  private touchT = 0
  private touchV = 0
  private inertia = 0
  private keyboard: boolean
  private listeners = new Set<(v: number) => void>()

  constructor(opts: VirtualScrollOptions = {}) {
    this.el = opts.el ?? window
    this.k = opts.damping ?? 7.5
    this.wheelMul = opts.wheelMultiplier ?? 1
    this.touchMul = opts.touchMultiplier ?? 1.6
    this.keyboard = opts.keyboard ?? true
    this.el.addEventListener('wheel', this.onWheel as EventListener, { passive: true })
    this.el.addEventListener('touchstart', this.onTouchStart as EventListener, { passive: true })
    this.el.addEventListener('touchmove', this.onTouchMove as EventListener, { passive: true })
    this.el.addEventListener('touchend', this.onTouchEnd as EventListener, { passive: true })
    this.el.addEventListener('touchcancel', this.onTouchEnd as EventListener, { passive: true })
    if (this.keyboard) window.addEventListener('keydown', this.onKey)
  }

  /** Avisa cuando cambia el valor suavizado. */
  onChange(fn: (v: number) => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  setMax(px: number): void {
    this.max = Math.max(0, px)
    this.target = this.clamp(this.target)
    this.current = Math.min(this.current, this.max)
  }

  /** Tope temporal hacia adelante (una puerta a mitad de camino). `null` lo quita. */
  setBarrier(px: number | null): void {
    this.barrier = px ?? Infinity
    this.target = this.clamp(this.target)
  }

  lock(): void {
    this.locked = true
    this.inertia = 0
  }

  unlock(): void {
    this.locked = false
  }

  /** Lleva el scroll a `v` (suave, o inmediato para saltos). */
  scrollTo(v: number, opts: { immediate?: boolean } = {}): void {
    this.target = this.clamp(v)
    this.inertia = 0
    if (opts.immediate) {
      this.current = this.target
      this.velocity = 0
      for (const fn of this.listeners) fn(this.current)
    }
  }

  /** Un paso de simulación (lo llama el bucle). */
  update(dt: number): void {
    if (!this.touching && Math.abs(this.inertia) > 1) {
      this.push(this.inertia * dt)
      this.inertia *= Math.exp(-4.5 * dt)
    } else if (!this.touching) {
      this.inertia = 0
    }
    const prev = this.current
    const diff = this.target - this.current
    if (Math.abs(diff) < SNAP_PX) this.current = this.target
    else this.current += diff * (1 - Math.exp(-this.k * dt))
    this.velocity = dt > 0 ? (this.current - prev) / dt : 0
    if (this.current !== prev) for (const fn of this.listeners) fn(this.current)
  }

  private clamp(v: number): number {
    return Math.min(Math.max(v, 0), Math.min(this.max, this.barrier))
  }

  private push(delta: number): void {
    if (this.locked) return
    this.target = this.clamp(this.target + delta)
  }

  private onWheel = (e: WheelEvent): void => {
    if (e.ctrlKey) return // pinza de zoom del trackpad: no es scroll
    const unit = e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? innerHeight : 1
    this.push(e.deltaY * unit * this.wheelMul)
  }

  private onTouchStart = (e: TouchEvent): void => {
    if (e.touches.length !== 1) return
    this.touching = true
    this.inertia = 0
    this.touchV = 0
    this.touchY = e.touches[0].clientY
    this.touchT = performance.now()
  }

  private onTouchMove = (e: TouchEvent): void => {
    if (!this.touching || e.touches.length !== 1) return
    const y = e.touches[0].clientY
    const now = performance.now()
    const dy = (this.touchY - y) * this.touchMul
    const dtMs = Math.max(1, now - this.touchT)
    // Media móvil de la velocidad (px/ms) para que el último evento no decida solo la inercia.
    this.touchV = this.touchV * 0.6 + (dy / dtMs) * 0.4
    this.touchY = y
    this.touchT = now
    this.push(dy)
  }

  private onTouchEnd = (): void => {
    if (!this.touching) return
    this.touching = false
    // Si el dedo se quedó quieto antes de soltar, no hay inercia.
    if (performance.now() - this.touchT > 80) this.touchV = 0
    this.inertia = this.touchV * 1000
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
    const t = e.target as HTMLElement | null
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
    const onControl = !!t && /^(BUTTON|A|SUMMARY)$/.test(t.tagName)
    const vh = innerHeight
    let delta = 0
    switch (e.key) {
      case 'ArrowDown':
        delta = vh * 0.12
        break
      case 'ArrowUp':
        delta = -vh * 0.12
        break
      case 'PageDown':
        delta = vh * 0.85
        break
      case 'PageUp':
        delta = -vh * 0.85
        break
      case ' ':
        if (onControl) return // Espacio activa el botón con foco, no scrollea
        delta = (e.shiftKey ? -1 : 1) * vh * 0.85
        break
      case 'Home':
        if (!this.locked) this.scrollTo(0)
        e.preventDefault()
        return
      case 'End':
        if (!this.locked) this.scrollTo(this.max)
        e.preventDefault()
        return
      default:
        return
    }
    e.preventDefault()
    this.push(delta)
  }

  destroy(): void {
    this.el.removeEventListener('wheel', this.onWheel as EventListener)
    this.el.removeEventListener('touchstart', this.onTouchStart as EventListener)
    this.el.removeEventListener('touchmove', this.onTouchMove as EventListener)
    this.el.removeEventListener('touchend', this.onTouchEnd as EventListener)
    this.el.removeEventListener('touchcancel', this.onTouchEnd as EventListener)
    window.removeEventListener('keydown', this.onKey)
    this.listeners.clear()
  }
}
