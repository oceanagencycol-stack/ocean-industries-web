/**
 * En constante desarrollo: la línea de versiones se dibuja con el scroll y el Ocean Gadget se arma en líneas.
 * La pantalla del gadget sigue el estudio de interfaz del prototipo (cuatro pantallas); sus pasos se encienden en
 * orden para mostrar el flujo. Todo es de ejemplo: no está conectado a nada.
 */
import { clamp, onTick, passProgress, reduced } from '../comun/scroll'
import { LANG, MODES as M } from './i18n'
import './gadget-launch.css'

const MODES = M.map(([t, ...rows]) => ({ t, rows }))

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
  const btns = [...dev.closest('[data-og]')!.querySelectorAll<HTMLButtonElement>('button[data-mode]')]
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
      if (dev.hidden || r.bottom < 0 || r.top > innerHeight) return
      step++
      light()
    }, 1400)
  // Progressive enhancement: the approved drawing is always the fallback.
  const figure = dev.closest<HTMLElement>('.og__dev')
  if (!figure) return
  const launch = document.createElement('button')
  launch.type = 'button'
  launch.className = 'ogx-launch'
  launch.dataset.ogLaunch = ''
  launch.textContent = { es: 'Explorar y probar en 3D', en: 'Explore and test in 3D', zh: '探索并体验 3D' }[LANG]
  figure.append(launch)
  const openLab = async (manual = false) => {
    if (launch.disabled || launch.hidden) return
    launch.disabled = true
    try {
      const { mountGadgetLab } = await import('./gadget-lab')
      mountGadgetLab(figure, dev, launch, manual)
    } catch {
      launch.textContent = { es: 'Reintentar la demo', en: 'Retry demo', zh: '重试演示' }[LANG]
      launch.disabled = false
    }
  }
  launch.addEventListener('click', () => void openLab(true))
  // Replace the illustration automatically when the product is approached, retaining it if import fails.
  if (import.meta.env.VITE_OG_DEMO !== '0') {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { observer.disconnect(); void openLab() } }, { rootMargin: '180px 0px' })
    observer.observe(figure)
  } else launch.hidden = true
  void timer
}
