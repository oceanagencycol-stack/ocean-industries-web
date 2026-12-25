import { calm, clamp, onTick, passProgress, reduced } from '../comun/scroll'
import '../../v19/gadget/gadget.css'

/** Innovación: la bitácora de versiones, que se dibuja al bajar, y la escena del Ocean Gadget, que se pide al acercarse. */
export function mountInno(): void {
  const tl = document.querySelector<HTMLElement>('[data-tl]')
  if (tl) {
    const vs = [...tl.querySelectorAll<HTMLElement>('.tl__v')]
    let last = -1
    onTick(() => {
      const r = tl.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight) return
      // la línea se dibuja mientras la sección cruza el centro de la pantalla
      const p = reduced ? 1 : clamp((passProgress(tl) - 0.18) / 0.42)
      const q = Math.round(p * 1000) / 1000
      if (q === last) return
      last = q
      tl.style.setProperty('--p', String(q))
      vs.forEach((v, i) => v.classList.toggle('is-on', q >= (i + 0.3) / vs.length))
    })
  }
  const og = document.querySelector<HTMLElement>('[data-og]')
  if (!og || !('IntersectionObserver' in window)) return
  // el recorrido con el scroll ocupa su alto desde el principio: la página no cambia de largo cuando llega el código
  if (!calm && matchMedia('(min-width: 1000px) and (min-height: 540px) and (hover: hover) and (pointer: fine)').matches) og.classList.add('og--cine')
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      // si alguien toca «Pruébalo» antes de que llegue el código, se le cumple apenas llega
      let tocado: HTMLButtonElement | null = null
      const anota = (e: Event) => (tocado = (e.target as Element).closest<HTMLButtonElement>('.og__actos button, .og__modes button') ?? tocado)
      og.addEventListener('click', anota)
      import('../../v19/gadget/gadget')
        .then((m) => {
          m.montarGadget(og)
          og.removeEventListener('click', anota)
          tocado?.click()
        })
        .catch(() => {
          og.classList.remove('og--cine')
          og.classList.add('og--sin')
        })
    },
    { rootMargin: '160% 0px' },
  )
  io.observe(og)
}
