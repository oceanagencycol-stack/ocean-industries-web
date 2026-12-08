/**
 * /trabajo — El archipiélago de luces (v16: América de noche, de la órbita a la calle; antes, v15, islas inventadas). La página es HTML real y se lee entera sin JavaScript (islas una tras otra, con sus
 * capturas). Con WebGL2 y movimiento (html.arch-3d, decidido antes de pintar por el script de arranque), el scroll
 * se vuelve un vuelo: cada sección es una parada de la cámara (src/trabajo/isles.ts → STOPS) y el texto de la isla se
 * queda quieto mientras la cámara la rodea.
 */
import './styles/fonts.css'
import './styles/v3.css'
import './styles/trabajo.css'

import { initLang, onLang, t } from './ui/i18n'
import { initWhatsApp } from './ui/wa'
import { initAnalytics, track } from './ui/analytics'
import { initReveal } from './v3/reveal'
import { ISLES, STOPS } from './trabajo/isles'
import type { America } from './trabajo/america'
import { youFromTimezone } from './trabajo/you'

const html = document.documentElement
const three = html.classList.contains('arch-3d')
const nav = navigator as Navigator & { deviceMemory?: number; hardwareConcurrency?: number }
const low = (nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4
const narrow = () => window.innerWidth < 900

initLang()
initWhatsApp()
initAnalytics()
initReveal()

document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[data-visit]')
  if (a) track('work_visit', { isle: a.dataset.visit })
})

// ---------- las paradas ----------
const stops = Array.from(document.querySelectorAll<HTMLElement>('[data-stop]'))
const last = stops.length - 1
let anchors: number[] = []

/** El scroll en que cada parada está en su centro (la sección quieta a media pantalla). */
function measure(): void {
  const vh = window.innerHeight
  const max = document.documentElement.scrollHeight - vh
  anchors = stops.map((s, k) => {
    if (k === 0) return 0
    const top = s.getBoundingClientRect().top + window.scrollY
    const a = top + (s.offsetHeight - vh) / 2
    return Math.min(max, a)
  })
}

const smooth = (e0: number, e1: number, x: number) => {
  const v = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return v * v * (3 - 2 * v)
}

/** Avance continuo 0 … last: entre dos paradas la cámara viaja; cerca de cada una se queda quieta. */
function progress(y: number): number {
  if (!anchors.length) return 0
  if (y <= anchors[0]) return 0
  for (let k = 0; k < last; k++) {
    const a = anchors[k]
    const b = anchors[k + 1]
    if (y < b) return k + smooth(0.2, 0.8, (y - a) / Math.max(1, b - a))
  }
  return last
}

// ---------- el visor (arriba a la derecha) y la carta ----------
const readN = document.querySelector<HTMLElement>('[data-read-n]')
const readT = document.querySelector<HTMLElement>('[data-read-t]')
const readC = document.querySelector<HTMLElement>('[data-read-c]')
const carta = document.querySelector<SVGSVGElement>('[data-carta]')
const cartaR = document.querySelector<HTMLElement>('[data-carta-r]')
const cartaNav = document.querySelector<HTMLElement>('.carta')
const names = Array.from(document.querySelectorAll<HTMLElement>('.isle__name')).map((h) => h.textContent ?? '')
const NS = 'http://www.w3.org/2000/svg'

// el minimapa: América (land-110m) en equirectangular; la caja viene en data-box
const box = (carta?.dataset.box ?? '-130,-58,-30,62').split(',').map(Number)
const vb = carta?.viewBox.baseVal
const MX = (lon: number) => ((lon - box[0]) / (box[2] - box[0])) * (vb?.width ?? 240)
const MY = (lat: number) => ((box[3] - lat) / (box[3] - box[1])) * (vb?.height ?? 288)
let shipDot: SVGCircleElement | null = null
const cartaIsles: SVGGElement[] = []
/** los dos focos: el Pacífico colombiano (islas 0–2) y Miami (3–6) */
const GROUPS = [
  { from: 0, to: 2, label: '01–03' },
  { from: 3, to: 6, label: '04–07' },
]

function buildCarta(): void {
  if (!carta) return
  const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element = carta) => {
    const n = document.createElementNS(NS, tag)
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v))
    parent.appendChild(n)
    return n
  }
  const c0 = ISLES[0].geo
  const c1 = ISLES[3].geo
  // el arco del cruce
  const mx = (MX(c0[1]) + MX(c1[1])) / 2 - 10
  const my = (MY(c0[0]) + MY(c1[0])) / 2
  el('path', { d: `M${MX(c0[1])} ${MY(c0[0])} Q${mx} ${my} ${MX(c1[1])} ${MY(c1[0])}`, class: 'carta__route' })
  GROUPS.forEach((gr) => {
    const s = ISLES[gr.from]
    const a = el('a', { href: `#${s.id}`, class: 'carta__isle' })
    a.setAttribute('aria-label', names.slice(gr.from, gr.to + 1).join(', '))
    const g = el('g', {}, a) as SVGGElement
    const x = MX(s.geo[1])
    const y = MY(s.geo[0])
    el('circle', { cx: x, cy: y, r: 7, class: 'carta__ring' }, g)
    el('circle', { cx: x, cy: y, r: 2.6, class: 'carta__land' }, g)
    const tx = el('text', { x: x + 10, y: y + 3, class: 'carta__num' }, g)
    tx.textContent = gr.label
    a.addEventListener('click', (e) => {
      e.preventDefault()
      goTo(stops.findIndex((st) => st.id === s.id))
    })
    cartaIsles.push(g)
  })
  shipDot = el('circle', { cx: 0, cy: 0, r: 3, class: 'carta__ship' })
}

function goTo(k: number): void {
  if (k < 0) return
  const y = anchors[k] ?? 0
  if (lenis) lenis.scrollTo(y, { duration: 1.6 })
  else window.scrollTo({ top: y, behavior: html.classList.contains('no-motion') ? 'auto' : 'smooth' })
}

let lastStop = -2
function readout(u: number): void {
  const k = Math.round(u)
  const near = Math.abs(u - k) < 0.35 ? k : -1
  if (near === lastStop) return
  lastStop = near
  const st = near >= 0 ? STOPS[near] : null
  stops.forEach((s, j) => s.classList.toggle('is-on', j === near))
  let n = ''
  let tt = ''
  let c = ''
  if (!st) {
    tt = t({ es: 'En vuelo', en: 'In flight', pt: 'Em voo' })
  } else if (st.kind === 'isle') {
    n = `${String(st.i + 1).padStart(2, '0')} / 07`
    tt = names[st.i]
    c = `${ISLES[st.i].lat} · ${ISLES[st.i].lon}`
    if (cartaNav) cartaNav.dataset.side = ISLES[st.i].side === 'l' ? 'r' : 'l'
  } else if (st.kind === 'intro') {
    n = '00 / 07'
    tt = t({ es: 'América de noche', en: 'The Americas at night', pt: 'A América à noite' })
    // en la portada el minimapa se aparta: el titular y el globo ya dicen dónde estamos
    if (cartaNav) cartaNav.dataset.side = 'off'
  } else if (st.kind === 'cross') {
    tt = t({ es: 'En tránsito · Pacífico → Miami', en: 'In transit · Pacific → Miami', pt: 'Em trânsito · Pacífico → Miami' })
    if (cartaNav) cartaNav.dataset.side = 'l'
  } else {
    n = '07 / 07'
    tt = t({ es: 'Todas las luces', en: 'All the lights', pt: 'Todas as luzes' })
    if (cartaNav) cartaNav.dataset.side = 'l'
  }
  if (readN) readN.textContent = n
  if (readT) readT.textContent = tt
  if (readC) readC.textContent = c
  cartaIsles.forEach((g, j) => g.classList.toggle('is-on', !!st && st.kind === 'isle' && st.i >= GROUPS[j].from && st.i <= GROUPS[j].to))
  if (cartaR) cartaR.textContent = n
}

// ---------- el vuelo ----------
let arch: America | null = null
let lenis: import('lenis').default | null = null
let uNow = 0

function tick(): void {
  const y = lenis ? lenis.scroll : window.scrollY
  uNow = progress(y)
  arch?.setProgress(uNow)
  readout(uNow)
  if (arch && shipDot) {
    const p = arch.camGeo()
    shipDot.setAttribute('cx', MX(p.lon).toFixed(1))
    shipDot.setAttribute('cy', MY(p.lat).toFixed(1))
  }
}

function loop(now: number): void {
  lenis?.raf(now)
  tick()
  requestAnimationFrame(loop)
}

async function start3D(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('.arch-canvas')
  if (!canvas) return
  const tags = Array.from(document.querySelectorAll<HTMLElement>('.arch-tag:not([data-you-tag])'))
  try {
    if (matchMedia('(pointer: fine)').matches) {
      const { default: Lenis } = await import('lenis')
      lenis = new Lenis({ autoRaf: false, lerp: 0.1, smoothWheel: true })
    }
    const { mountAmerica } = await import('./trabajo/america')
    const blocks = Array.from(document.querySelectorAll<HTMLElement>('.tb-bar, .arch-intro__in, .arch-cross__in, .arch-end__in, .isle__panel, .arch-read, .carta'))
    const avoid = () =>
      blocks
        .map((b) => b.getBoundingClientRect())
        .filter((r) => r.bottom > 0 && r.top < window.innerHeight && r.width > 0)
    const you = youFromTimezone()
    arch = await mountAmerica({ canvas, tags, narrow, low, avoid, you: you ? { ...you, tag: document.querySelector<HTMLElement>('[data-you-tag]') } : null })
    html.classList.add('arch-live', `arch-${arch.backend}`)
  } catch (err) {
    // sin el mundo, la página sigue siendo la lista de islas
    console.warn('[trabajo] el archipiélago no arrancó', err)
    html.classList.remove('arch-3d')
    measure()
  }
}

buildCarta()
measure()
window.addEventListener('resize', () => measure(), { passive: true })
window.addEventListener('load', () => measure())
onLang(() => {
  lastStop = -2
  tick()
})
if (three) {
  const go = () => void start3D()
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 600 })
  else setTimeout(go, 60)
}
requestAnimationFrame(loop)
