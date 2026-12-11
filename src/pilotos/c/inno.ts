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
  const title = dev.querySelector<HTMLElement>('[data-dev-title]')!
  const rows = dev.querySelector<HTMLElement>('[data-dev-rows]')!
  const btns = [...dev.closest('[data-og]')!.querySelectorAll<HTMLButtonElement>('button[data-mode]')]
  function show(m: number) {
    if(dev!.hidden || dev!.closest('.og__dev')?.querySelector('.ogx') || !MODES[m]) return
    dev!.dataset.mode = String(m)
    title.textContent = MODES[m].t
    rows.replaceChildren(...MODES[m].rows.map((t) => Object.assign(document.createElement('li'), { textContent: t })))
    btns.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.mode! === m)))
  }
  btns.forEach((b) => b.addEventListener('click', () => show(+b.dataset.mode!)))
  show(0)
  // Circular first paint; never expose the obsolete rectangular hardware.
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
  // Prepare lightweight 2D near the viewport; WebGL waits for the stage itself.
  if (import.meta.env.VITE_OG_DEMO !== '0') {
    if (!('IntersectionObserver' in window)) { void openLab(); return }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { observer.disconnect(); void openLab() } }, { rootMargin: '500px 0px' })
    observer.observe(figure)
  } else launch.hidden = true
}
