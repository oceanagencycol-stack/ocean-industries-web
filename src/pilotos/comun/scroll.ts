/**
 * Un solo bucle por página (kit: core/loop, T1) y el scroll suave del kit (core/smooth-scroll: Lenis movido por el
 * bucle, T3). En táctil y con movimiento reducido, scroll nativo.
 */
import { loop, ORDER } from '../../lab/core/loop'
import { createSmoothScroll, type SmoothScroll } from '../../lab/core/smooth-scroll'

type Tick = (t: number, dt: number) => void

export function onTick(f: Tick, order: number = ORDER.update): () => void {
  return loop.add((dt, time) => f(time, dt), order)
}
export { loop, ORDER }

const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number })
// Mobile-first static layout: no scroll hijacking, full-screen video or ambient GPU work.
export const lite = document.body?.classList.contains('pc') && (matchMedia('(pointer: coarse)').matches || innerWidth <= 760 || Boolean(connection.connection?.saveData) || /^(slow-2g|2g|3g)$/.test(connection.connection?.effectiveType || '') || (connection.deviceMemory !== undefined && connection.deviceMemory <= 2))
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(lite)
/** quietud pedida por la persona (movimiento reducido o ahorro de datos): ahí no se anima nada, ni en el teléfono */
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(connection.connection?.saveData)
export const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches
export const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)

let ss: SmoothScroll | null = null
const listeners = new Set<() => void>()

export const scrollY = () => (ss ? ss.y : window.scrollY)

export function onScroll(f: () => void): void {
  listeners.add(f)
}

function emit() {
  for (const f of listeners) f()
}

export function initScroll(): void {
  // el bucle duerme con la página quieta: lo despierta cualquier gesto y lo retiene el scroll suave mientras corre
  loop.idleSleep = true
  const wake = () => loop.wake(1500)
  for (const ev of ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'pointermove', 'keydown', 'scroll', 'resize'])
    addEventListener(ev, wake, { passive: true })
  loop.wake(4000)
  addEventListener('resize', emit)
  if (reduced || !finePointer) {
    addEventListener('scroll', emit, { passive: true })
    return
  }
  ss = createSmoothScroll({ lerp: 0.085 })
  ss.lenis!.on('scroll', () => {
    loop.wake(600)
    emit()
  })
}

/** Detiene o suelta el scroll (la intro a pantalla completa lo retiene). */
export function lockScroll(on: boolean): void {
  document.documentElement.style.overflow = on ? 'hidden' : ''
  if (ss?.lenis) on ? ss.lenis.stop() : ss.lenis.start()
}

export function scrollToY(y: number, immediate = false): void {
  loop.wake(immediate ? 300 : 2400)
  if (ss?.lenis) ss.lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: 1.8, force: true })
  else window.scrollTo({ top: y, behavior: immediate || reduced ? 'auto' : 'smooth' })
}

/** Progreso 0..1 de una sección alta con su escenario fijo (sticky): 0 al fijarse, 1 al soltarse. */
export function stickyProgress(el: HTMLElement): number {
  const r = el.getBoundingClientRect()
  const span = r.height - innerHeight
  return span <= 0 ? (r.top <= 0 ? 1 : 0) : Math.min(1, Math.max(0, -r.top / span))
}

/** Progreso 0..1 mientras una sección cruza la pantalla (entra por abajo → sale por arriba). */
export function passProgress(el: HTMLElement): number {
  const r = el.getBoundingClientRect()
  return Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)))
}

/** Revela [data-rise] y [data-fade] una vez, al entrar en vista (con red para lo que quedó arriba). */
export function reveals(root: ParentNode = document): void {
  const els = [...root.querySelectorAll<HTMLElement>('[data-rise],[data-fade]')]
  if (!('IntersectionObserver' in window)) { els.forEach(el=>el.classList.add('is-in')); return }
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
          e.target.classList.add('is-in')
          io.unobserve(e.target)
        }
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  )
  els.filter((el) => !el.hasAttribute('data-manual')).forEach((el) => io.observe(el))
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))
