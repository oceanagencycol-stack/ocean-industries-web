/**
 * Accesibilidad de las experiencias.
 *
 * - `reducedMotion`: `prefers-reduced-motion` en vivo, con suscripción que se suelta (un listener de matchMedia vive lo
 *   que el documento: lección 18).
 * - `createNarrator()`: región `aria-live="polite"` que narra el texto que el canvas muestra (el lector de pantalla no
 *   ve píxeles). No repite el mismo texto dos veces seguidas.
 * - `bindSkipLink()`: el enlace "saltar experiencia" lleva a la salida (CTA) sin pasar por puertas.
 * - `setInert()`: lo que no está en pantalla no recibe foco ni lo lee el lector.
 * - Modo estático: tier 0 o reduced motion → la página es un documento legible con scroll normal. El estado inicial
 *   lo decide el script en línea del `<head>` (antes del primer cuadro: lección 14); aquí se confirma o se cambia.
 */

const MQ = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null

export const reducedMotion = {
  get matches(): boolean {
    return !!MQ?.matches
  },
  /** Suscribe a cambios; devuelve la función que suelta el listener. */
  onChange(fn: (reduce: boolean) => void): () => void {
    if (!MQ) return () => {}
    const h = (e: MediaQueryListEvent) => fn(e.matches)
    MQ.addEventListener('change', h)
    return () => MQ.removeEventListener('change', h)
  },
}

export interface Narrator {
  say(text: string): void
  clear(): void
  destroy(): void
}

/** Región viva educada: narra sin interrumpir. Usa un elemento existente o crea uno visualmente oculto. */
export function createNarrator(el?: HTMLElement | null): Narrator {
  const region = el ?? document.createElement('p')
  const created = !el
  region.setAttribute('aria-live', 'polite')
  region.setAttribute('aria-atomic', 'true')
  region.setAttribute('role', 'status')
  if (created) {
    region.className = 'sr-only'
    document.body.append(region)
  }
  let last = ''
  let timer = 0
  return {
    say(text) {
      if (text === last) return
      last = text
      // Vaciar y escribir en otra tarea: algunos lectores no anuncian si el nodo cambia en el mismo tick.
      window.clearTimeout(timer)
      region.textContent = ''
      timer = window.setTimeout(() => (region.textContent = text), 60)
    },
    clear() {
      last = ''
      region.textContent = ''
    },
    destroy() {
      window.clearTimeout(timer)
      if (created) region.remove()
    },
  }
}

/** Enlace "saltar experiencia": `onSkip` hace el salto (y mueve el foco); devuelve la función para soltarlo. */
export function bindSkipLink(link: HTMLAnchorElement, onSkip: () => void): () => void {
  const h = (e: MouseEvent) => {
    e.preventDefault()
    onSkip()
  }
  link.addEventListener('click', h)
  return () => link.removeEventListener('click', h)
}

/** Saca (o devuelve) un bloque del orden de foco y del árbol de accesibilidad. */
export function setInert(el: HTMLElement, inert: boolean): void {
  el.inert = inert
  if (inert) el.setAttribute('aria-hidden', 'true')
  else el.removeAttribute('aria-hidden')
}

/** Mueve el foco a un elemento sin que el navegador scrollee (el scroll lo maneja la experiencia). */
export function focusQuietly(el: HTMLElement | null): void {
  if (!el) return
  if (!el.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

/** ¿Pide el entorno la página estática? (tier 0 o reduced motion). */
export function wantsStatic(tier: number): boolean {
  return tier === 0 || reducedMotion.matches
}

/** Enciende o apaga el modo estático (clase `is-static` en <html>). */
export function setStaticMode(on: boolean): void {
  document.documentElement.classList.toggle('is-static', on)
  document.documentElement.classList.toggle('is-immersive', !on)
}
