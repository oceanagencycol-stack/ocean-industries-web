import { calm, clamp, onTick, passProgress, reduced } from '../comun/scroll'
import '../../v19/gadget/gadget.css'
import { LANG } from './i18n'

const NO_LLEGO = {
  es: ['La prueba del gadget no terminó de cargar.', 'Cargar de nuevo'],
  en: ['The gadget demo didn’t finish loading.', 'Load again'],
  zh: ['Gadget 演示没有加载完成。', '重新加载'],
}[LANG]

/**
 * El código del gadget. Si la red parpadea se vuelve a pedir, y la segunda vez con otra dirección: hay navegadores que recuerdan
 * que falló y no lo intentan de nuevo.
 */
async function codigo(): Promise<typeof import('../../v19/gadget/gadget')> {
  for (let i = 0; ; i++) {
    try {
      return await import('../../v19/gadget/gadget')
    } catch (e) {
      const url = String((e as Error)?.message).match(/https?:\/\/[^\s?'"]+\.js/)?.[0]
      if (url) {
        try {
          return await import(/* @vite-ignore */ `${url}?otra=${i}`)
        } catch {
          // la siguiente
        }
      }
      if (i > 1) throw e
      await new Promise((ok) => setTimeout(ok, 600 * 3 ** i))
    }
  }
}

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
      codigo()
        .then((m) => {
          m.montarGadget(og)
          og.removeEventListener('click', anota)
          tocado?.click()
        })
        .catch(() => {
          og.classList.remove('og--cine')
          og.classList.add('og--sin')
          // sin su código la prueba no se ofrece: se dice, y se deja volver a pedirla
          const p = Object.assign(document.createElement('p'), { className: 'og__p og__fallo', textContent: `${NO_LLEGO[0]} ` })
          const b = Object.assign(document.createElement('button'), { type: 'button', className: 'og__btn', textContent: NO_LLEGO[1] })
          b.addEventListener('click', () => ((location.hash = 'innovacion'), location.reload()))
          p.append(b)
          og.querySelector('[data-og-prueba]')?.before(p)
        })
    },
    { rootMargin: '160% 0px' },
  )
  io.observe(og)
}
