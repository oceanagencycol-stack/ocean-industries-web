/**
 * whenCalm(fn): corre `fn` después de `load` y con el hilo libre (requestIdleCallback, tope de 2 s). Es la puerta de todo
 * lo pesado que no hace falta para leer (el lienzo del abismo, PLAN §2.2). Dueño: P0.
 */
type ConIdle = Window & {
  requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number
}

export function whenCalm(fn: () => void, tope = 2000): void {
  const w = window as ConIdle
  const libre = () => {
    if (w.requestIdleCallback) w.requestIdleCallback(() => fn(), { timeout: tope })
    else window.setTimeout(fn, 200)
  }
  if (document.readyState === 'complete') libre()
  else window.addEventListener('load', libre, { once: true })
}
