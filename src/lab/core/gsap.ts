/**
 * GSAP movido por el bucle del sitio (loop.ts), sin un requestAnimationFrame propio.
 *
 * El ticker de GSAP pide su propio rAF y se despierta solo cada vez que nace un tween. Aquí se duerme una vez
 * inicializado y su `wake` queda desactivado: el bucle llama `ticker.tick()` en cada cuadro (orden `gsap`). Así hay un
 * solo rAF para la escena, el scroll y las animaciones, y todo comparte el mismo cuadro.
 *
 * Ease de la casa: `expo.out` (equivale a cubic-bezier(.19,1,.22,1), el canon medido en Awwwards).
 */
import { gsap } from 'gsap'
import { loop, ORDER } from './loop'

/** La curva de la casa para revelados y cambios de estado. */
export const EASE = 'expo.out'
/** La misma curva en CSS (para transiciones en DOM). */
export const EASE_CSS = 'cubic-bezier(.19,1,.22,1)'

let bound = false

/** Ata GSAP al bucle (idempotente). */
export function bindGsap(): typeof gsap {
  if (bound) return gsap
  bound = true
  const ticker = gsap.ticker
  ticker.wake() // inicializa el núcleo (globales, plugins en cola) si aún no corrió
  ticker.sleep()
  // GSAP intenta despertarse al crear tweens: desde aquí lo mueve el bucle del sitio.
  ticker.wake = () => {}
  loop.add(() => ticker.tick(), ORDER.gsap)
  gsap.defaults({ ease: EASE, duration: 1 })
  return gsap
}

export { gsap }
