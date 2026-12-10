/**
 * En constante desarrollo: la línea de versiones se dibuja con el scroll y el Ocean Gadget se arma en líneas.
 * La pantalla del gadget sigue el estudio de interfaz del prototipo (cuatro pantallas); sus pasos se encienden en
 * orden para mostrar el flujo. Todo es de ejemplo: no está conectado a nada.
 */
import { clamp, onTick, passProgress, reduced } from '../comun/scroll'

const MODES = [
  { t: 'Centro de mando', rows: ['Clientes / CRM', 'Tareas', 'Automatizaciones'] },
  { t: 'Cotización', rows: ['Borrador de la cotización', 'Revisar destinatario', 'Confirmar envío'] },
  { t: 'Voz', rows: ['Mantén para hablar', 'Procesando la voz', 'Respuesta'] },
  { t: 'Presencia', rows: ['Esperando credencial', 'Registro de llegada', 'Notificación'] },
]

export function mountInno(): void {
  const tl = document.querySelector<HTMLElement>('[data-tl]')
  const dev = document.querySelector<HTMLElement>('[data-dev]')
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
  if (!dev) return
  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        dev.classList.add('is-built')
        io.disconnect()
      }
    },
    { rootMargin: '0px 0px -20% 0px' },
  )
  io.observe(dev)
  const title = dev.querySelector<HTMLElement>('[data-dev-title]')!
  const rows = dev.querySelector<HTMLElement>('[data-dev-rows]')!
  const btns = [...document.querySelectorAll<HTMLButtonElement>('[data-mode]')]
  const rails = [...dev.querySelectorAll<SVGRectElement>('.dev__rail rect')]
  let step = 0
  let timer = 0
  function show(m: number) {
    dev!.dataset.mode = String(m)
    title.textContent = MODES[m].t
    rows.replaceChildren(...MODES[m].rows.map((t) => Object.assign(document.createElement('li'), { textContent: t })))
    btns.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.mode! === m)))
    rails.forEach((r, i) => r.classList.toggle('is-on', i === m))
    step = 0
    light()
  }
  function light() {
    ;[...rows.children].forEach((li, i) => li.classList.toggle('is-on', i === step % 3))
    ;[...rows.children].forEach((li, i) => li.classList.toggle('is-done', i < step % 3))
  }
  btns.forEach((b) => b.addEventListener('click', () => show(+b.dataset.mode!)))
  show(0)
  if (!reduced)
    timer = window.setInterval(() => {
      const r = dev.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight) return
      step++
      light()
    }, 1400)
  void timer
}
