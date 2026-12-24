/** Lo que comparten las piezas de la portada (v20). */
import { quieto } from './quieto'

export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)]
export const raiz = document.documentElement
export const lim = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t
export const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
export const LANG = raiz.lang.toLowerCase().startsWith('zh') ? 'zh' : raiz.lang.toLowerCase().startsWith('en') ? 'en' : 'es'

/** Desplaza la página con duración propia; si la persona toma el control, la suelta. */
let tramo = 0
export function irA(y: number, ms = 1400, y0 = scrollY, fin = y): void {
  if (quieto || ms <= 0) return scrollTo({ top: fin, behavior: 'instant' })
  const yo = ++tramo
  const t0 = performance.now()
  const suelta = () => void tramo++
  const evs = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
  evs.forEach((n) => addEventListener(n, suelta, { passive: true, once: true }))
  const paso = (t: number) => {
    if (yo !== tramo) return
    const k = lim((t - t0) / ms)
    const s = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
    scrollTo({ top: k < 1 ? mezcla(y0, y, s) : fin, behavior: 'instant' })
    if (k < 1) requestAnimationFrame(paso)
    else evs.forEach((n) => removeEventListener(n, suelta))
  }
  requestAnimationFrame(paso)
}
