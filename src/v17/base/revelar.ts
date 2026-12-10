/**
 * Entrada de lectura (PLAN §7): IntersectionObserver sobre [data-revelar] → `.is-in` (máscara + 12 px, 700 ms, una vez).
 * Dueño: P0. El CSS está en src/styles/v17-base.css («Revelar»).
 *
 * Seguros (gotchas 2 y 14 del kit):
 * - El estado oculto solo existe con `html.js` (lo pone el script de arranque antes del primer cuadro) y sin
 *   `html.no-motion`: sin JS, o con menos movimiento, nada se oculta nunca.
 * - Si este módulo no llega, el CSS lo muestra todo a los 3,5 s (animación `rv-seguro`). Al armarse pone `html.rv`, que
 *   apaga esa red para que lo de más abajo espere su turno; si llega tarde (la red ya se disparó), deja todo como está.
 * - A los 3,5 s, todo lo que está en vista o ya quedó por encima sin revelar se muestra (IO que no reportó, saltos de
 *   ancla). En cada salto de scroll, lo que quedó por encima también.
 */
const SEGURO_MS = 3500

export function iniciarRevelar(): void {
  const html = document.documentElement
  const todos = () => Array.from(document.querySelectorAll<HTMLElement>('[data-revelar]:not(.is-in)'))
  const mostrar = (el: Element) => el.classList.add('is-in')

  if (!('IntersectionObserver' in window) || performance.now() > SEGURO_MS - 100) {
    todos().forEach(mostrar)
    return
  }
  html.classList.add('rv')

  const io = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (e.isIntersecting) {
          mostrar(e.target)
          io.unobserve(e.target)
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  )
  todos().forEach((el) => io.observe(el))

  /** Revela lo que sigue oculto por encima de `limite` (px desde arriba del viewport). */
  const barrer = (limite: number) => {
    for (const el of todos()) {
      if (el.getBoundingClientRect().top < limite) {
        mostrar(el)
        io.unobserve(el)
      }
    }
  }
  // a los 3,5 s: lo que está en vista o encima; en cada salto: lo que quedó completamente por encima
  window.setTimeout(() => barrer(window.innerHeight), SEGURO_MS)
  const encima = () => barrer(-1)
  let pendiente = 0
  window.addEventListener(
    'scroll',
    () => {
      if (pendiente) return
      pendiente = window.setTimeout(() => {
        pendiente = 0
        for (const el of todos()) if (el.getBoundingClientRect().bottom < 0) mostrar(el)
      }, 180)
    },
    { passive: true },
  )
  window.addEventListener('hashchange', () => window.setTimeout(encima, 50))
}
