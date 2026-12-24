/** La tira de proyectos: se arrastra con el ratón, se desliza con el dedo y tiene flechas. */
import { $, $$ } from './base'
import { quieto } from './quieto'

export function iniciarTira(): void {
  const tira = document.querySelector<HTMLElement>('[data-tira]')
  if (!tira) return
  const piezas = $$('.pieza', tira)
  const flechas = $$<HTMLButtonElement>('[data-tira-mover]')
  const paso = () => (piezas[1] ? piezas[1].offsetLeft - piezas[0].offsetLeft : tira.clientWidth)
  const estado = () => {
    const max = tira.scrollWidth - tira.clientWidth
    flechas[0].disabled = tira.scrollLeft < 8
    flechas[1].disabled = tira.scrollLeft > max - 8
  }
  flechas.forEach((b) => b.addEventListener('click', () => tira.scrollBy({ left: paso() * Number(b.dataset.tiraMover), behavior: quieto ? 'auto' : 'smooth' })))
  tira.addEventListener('scroll', estado, { passive: true })
  new ResizeObserver(estado).observe(tira)
  estado()

  let x0 = 0, s0 = 0, v = 0, ux = 0, id = -1, movio = false
  tira.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button) return
    id = e.pointerId
    x0 = ux = e.clientX
    s0 = tira.scrollLeft
    v = 0
    movio = false
  })
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return
    const dx = e.clientX - x0
    if (!movio && Math.abs(dx) < 6) return
    movio = true
    tira.classList.add('arrastra')
    v = v * 0.7 + (ux - e.clientX) * 0.3
    ux = e.clientX
    tira.scrollLeft = s0 - dx
  })
  const soltar = (e: PointerEvent) => {
    if (e.pointerId !== id) return
    id = -1
    if (!movio) return
    const p = paso()
    const a = Math.round((tira.scrollLeft + v * 9) / p) * p
    tira.scrollTo({ left: a, behavior: quieto ? 'auto' : 'smooth' })
    setTimeout(() => tira.classList.remove('arrastra'), quieto ? 0 : 520)
  }
  addEventListener('pointerup', soltar)
  addEventListener('pointercancel', soltar)
  // soltar después de arrastrar no abre el sitio
  tira.addEventListener('click', (e) => movio && (e.preventDefault(), (movio = false)), true)
  tira.addEventListener('dragstart', (e) => e.preventDefault())
  void $
}
