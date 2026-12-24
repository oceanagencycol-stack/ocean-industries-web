/**
 * La portada de OCEAN (v20 · «La línea de agua»). HTML de verdad con pocas piezas de código:
 *   portada.ts  las tres escenas y el agua que pasa de una a otra · agua.ts  el agua (WebGL)
 *   cabecera.ts la barra y el menú · faro.ts las llamadas · tira.ts los proyectos · pie.ts el logotipo a media agua
 * El LAB, el gadget y el pie se cargan cuando la persona se acerca. Con movimiento reducido o ahorro de datos, todo quieto.
 */
import './letra.css'
import './base.css'
import './portada.css'
import './secciones.css'
import './lab.css'
import './cierre.css'
import '../pilotos/c/gadget-launch.css'
import { $$, raiz } from './base'
import { iniciarCabecera } from './cabecera'
import { iniciarPortada } from './portada'
import { iniciarFaro } from './faro'
import { iniciarTira } from './tira'
import { iniciarRevelar } from './revelar'
import { mountEditorialLab } from '../pilotos/c/editorial-lab'
import { mountContact } from '../pilotos/c/contacto'
import { initMedir } from '../v18/medir'

// el arranque (index.html) espera esta señal: si el código no llega en 8 s, muestra todo sin animar
;(window as Window & { oceanReady?: boolean }).oceanReady = true
raiz.classList.add('js')

const cab = iniciarCabecera()
cab.unir(iniciarPortada(cab.tonos))
mountEditorialLab()
iniciarRevelar()
iniciarFaro()
iniciarTira()
mountContact()
initMedir()

/** corre `f` una vez, cuando `sel` está a menos de una pantalla y media */
const cerca = (sel: string, f: () => void) => {
  const el = document.querySelector(sel)
  if (!el) return
  if (!('IntersectionObserver' in window)) return f()
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return
    io.disconnect()
    f()
  }, { rootMargin: '150% 0px' })
  io.observe(el)
}
cerca('#lab', () => void Promise.all([import('../pilotos/c/lab'), import('../pilotos/c/flow')]).then(([a, b]) => (a.mountLab(), b.mountFlow())))
cerca('#innovacion', () => void import('../pilotos/c/inno').then((m) => m.mountInno()))
cerca('[data-pie]', () => void import('./pie').then((m) => m.iniciarPie()))

// el idioma elegido a mano se respeta siempre (el middleware no vuelve a redirigir), y quien lo cambia a mitad de camino
// sigue en la misma sección
$$<HTMLAnchorElement>('[data-lang]').forEach((a) =>
  a.addEventListener('click', () => {
    document.cookie = `ocean-lang=${a.dataset.lang}; path=/; max-age=31536000; samesite=lax`
    let aqui = ''
    for (const s of $$('main > section[id]')) if (s.getBoundingClientRect().top < innerHeight * 0.4) aqui = s.id
    const u = new URL(a.href)
    const demo = document.querySelector<HTMLAnchorElement>('[data-lab-switch] a[aria-current=true]')
    u.hash = aqui === 'inicio' ? '' : aqui === 'lab' && demo ? demo.hash : aqui
    a.href = u.toString()
  }),
)
