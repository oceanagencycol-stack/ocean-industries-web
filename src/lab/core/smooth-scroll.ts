/**
 * Scroll suave para experiencias content-first: Lenis 1.3.26 sobre el scroll nativo del documento.
 *
 * - `autoRaf: false`: Lenis no pide cuadros; lo mueve loop.ts (un solo rAF). Con `autoRaf: true` Lenis corre para
 *   siempre aunque la página esté quieta (lección 15).
 * - Cada `scroll` de Lenis llama `ScrollTrigger.update()`: las escenas y los capítulos leen la misma posición en el
 *   mismo cuadro.
 * - Con `prefers-reduced-motion` no hay suavizado (scroll nativo, Lenis no se crea) y ScrollTrigger sigue
 *   funcionando sobre el scroll del navegador.
 */
import Lenis from 'lenis'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { bindGsap, gsap } from './gsap'
import { loop, ORDER } from './loop'
import { reducedMotion } from './a11y'

export interface SmoothScroll {
  /** null con reduced motion (scroll nativo). */
  readonly lenis: Lenis | null
  scrollTo(target: number | string | HTMLElement, opts?: { offset?: number; immediate?: boolean; onComplete?: () => void }): void
  /** Posición actual (px). */
  readonly y: number
  destroy(): void
}

export function createSmoothScroll(opts: { lerp?: number } = {}): SmoothScroll {
  bindGsap()
  gsap.registerPlugin(ScrollTrigger)

  const smooth = !reducedMotion.matches
  const lenis = smooth
    ? new Lenis({
        autoRaf: false,
        lerp: opts.lerp ?? 0.1,
        smoothWheel: true,
        // En táctil el scroll nativo del teléfono es mejor que cualquier imitación.
        syncTouch: false,
        anchors: true,
        stopInertiaOnNavigate: true,
      })
    : null

  let offTick: (() => void) | null = null
  let offScroll: (() => void) | null = null
  if (lenis) {
    offScroll = lenis.on('scroll', () => ScrollTrigger.update())
    // Lenis espera milisegundos de un reloj monótono.
    const tick = () => lenis.raf(performance.now())
    offTick = loop.add(tick, ORDER.scroll)
  }

  return {
    lenis,
    get y() {
      return lenis ? lenis.scroll : window.scrollY
    },
    scrollTo(target, o = {}) {
      if (lenis) {
        lenis.scrollTo(target, { offset: o.offset ?? 0, immediate: o.immediate, onComplete: o.onComplete ? () => o.onComplete?.() : undefined })
        return
      }
      // Sin Lenis: scroll nativo sin animación (reduced motion).
      const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
      const y = typeof el === 'number' ? el : el ? el.getBoundingClientRect().top + window.scrollY : 0
      window.scrollTo({ top: y + (o.offset ?? 0), behavior: 'instant' as ScrollBehavior })
      o.onComplete?.()
    },
    destroy() {
      offTick?.()
      offScroll?.()
      lenis?.destroy()
    },
  }
}
