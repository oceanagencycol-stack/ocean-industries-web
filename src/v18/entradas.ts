/**
 * El teléfono también se mueve (v18). La versión liviana (`html.lite`) apaga las escenas pesadas, no la vida de la página:
 * los titulares suben por líneas, las piezas entran con un gesto corto y el hilo del canal elegido corre. Todo es CSS
 * (transform y opacity) encendido por IntersectionObserver; con movimiento reducido o ahorro de datos (`html.calm`) no
 * se anima nada y todo está a la vista desde el principio.
 */
import { calm, lite } from '../pilotos/comun/scroll'

const PIEZAS = '.prod__photo, .isle .piece, .hub__stage, .hub__card, .crew__list li, .close .steps li, .og__escenas li, .orbe'

export function mountEntradas(): void {
  // «Leer más» en el teléfono (la carta y la trayectoria del fundador): el texto está en la página, a un toque
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-mas]')) {
    const c = document.getElementById(b.getAttribute('aria-controls')!)
    if (!c) continue
    b.addEventListener('click', () => {
      c.classList.add('is-open')
      b.setAttribute('aria-expanded', 'true')
      b.hidden = true
      const p = c.querySelector<HTMLElement>('p')
      if (p) {
        p.tabIndex = -1
        p.focus({ preventScroll: true })
      }
    })
  }

  if (!lite || calm || !('IntersectionObserver' in window)) return
  const piezas = [...document.querySelectorAll<HTMLElement>(PIEZAS)]
  // lo que ya se está viendo no se esconde para volver a entrar
  for (const el of [...piezas, ...document.querySelectorAll<HTMLElement>('[data-rise], [data-fade]')])
    if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-in')
  piezas.forEach((el) => el.setAttribute('data-pieza', ''))
  document.documentElement.classList.add('entra')
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (!e.isIntersecting && e.boundingClientRect.bottom > 0) continue
        e.target.classList.add('is-in')
        io.unobserve(e.target)
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  )
  piezas.forEach((el) => io.observe(el))
  // el hilo del canal elegido corre solo mientras el tablero está en pantalla
  const hub = document.querySelector('[data-hub]')
  if (hub) new IntersectionObserver(([e]) => hub.classList.toggle('en-vista', e.isIntersecting)).observe(hub)
}
