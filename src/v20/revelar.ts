/** Los titulares suben y las fotos se descubren una sola vez, cuando llegan a la pantalla. */
import { $$ } from './base'
import { quieto } from './quieto'

export function iniciarRevelar(): void {
  const todo = $$('[data-sube],[data-corte]')
  if (quieto || !('IntersectionObserver' in window)) return todo.forEach((n) => n.classList.add('vista'))
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        // también se muestra lo que quedó por encima tras un salto de scroll
        if (e.isIntersecting || e.boundingClientRect.top < 0) {
          e.target.classList.add('vista')
          io.unobserve(e.target)
        }
      }),
    { rootMargin: '0px 0px -12% 0px', threshold: [0, 0.1] },
  )
  todo.forEach((n) => io.observe(n))
}
