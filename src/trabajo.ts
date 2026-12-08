/**
 * /trabajo — El archipiélago. La página es HTML real y se lee entera sin JavaScript (islas una tras otra, con sus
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
import type { Arch } from './trabajo/scene'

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

// el mundo en la carta: x −135…100, z 80…−130
const MX = (x: number) => 10 + ((x + 135) / 235) * 220
const MZ = (z: number) => 10 + ((80 - z) / 210) * 180
let shipDot: SVGCircleElement | null = null
let shipLine: SVGPathElement | null = null
const cartaIsles: SVGGElement[] = []

function buildCarta(): void {
  if (!carta) return
  const route = ['M', MX(-128), MZ(72), ...ISLES.flatMap((s) => ['L', MX(s.x), MZ(s.z)]), 'L', MX(88), MZ(-118)].join(' ')
  const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element = carta) => {
    const n = document.createElementNS(NS, tag)
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v))
    parent.appendChild(n)
    return n
  }
  // la retícula de la carta
  for (let i = 1; i < 6; i++) el('line', { x1: i * 40, y1: 0, x2: i * 40, y2: 200, class: 'carta__grid' })
  for (let i = 1; i < 5; i++) el('line', { x1: 0, y1: i * 40, x2: 240, y2: i * 40, class: 'carta__grid' })
  el('path', { d: route, class: 'carta__route' })
  shipLine = el('path', { d: route, class: 'carta__done', pathLength: 1000 })
  ISLES.forEach((s, i) => {
    const a = el('a', { href: `#${s.id}`, class: 'carta__isle' })
    a.setAttribute('aria-label', names[i])
    const g = el('g', {}, a) as SVGGElement
    const r = (s.r / 235) * 220
    el('circle', { cx: MX(s.x), cy: MZ(s.z), r: r * 1.55, class: 'carta__ring' }, g)
    el('circle', { cx: MX(s.x), cy: MZ(s.z), r: r * 0.9, class: 'carta__land' }, g)
    const tx = el('text', { x: MX(s.x) + r * 1.55 + 4, y: MZ(s.z) + 3, class: 'carta__num' }, g)
    tx.textContent = String(i + 1).padStart(2, '0')
    a.addEventListener('click', (e) => {
      e.preventDefault()
      goTo(stops.findIndex((st) => st.id === s.id))
    })
    cartaIsles.push(g)
  })
  shipDot = el('circle', { cx: 0, cy: 0, r: 3.2, class: 'carta__ship' })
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
    tt = t({ es: 'Navegando', en: 'Sailing', pt: 'Navegando' })
  } else if (st.kind === 'isle') {
    n = `${String(st.i + 1).padStart(2, '0')} / 07`
    tt = names[st.i]
    c = `${ISLES[st.i].lat} · ${ISLES[st.i].lon}`
    if (cartaNav) cartaNav.dataset.side = ISLES[st.i].side === 'l' ? 'r' : 'l'
  } else if (st.kind === 'intro') {
    n = '00 / 07'
    tt = t({ es: 'Carta del archipiélago', en: 'Chart of the archipelago', pt: 'Carta do arquipélago' })
    if (cartaNav) cartaNav.dataset.side = 'r'
  } else if (st.kind === 'cross') {
    tt = t({ es: 'En tránsito · Pacífico → Miami', en: 'In transit · Pacific → Miami', pt: 'Em trânsito · Pacífico → Miami' })
    if (cartaNav) cartaNav.dataset.side = 'l'
  } else {
    n = '07 / 07'
    tt = t({ es: 'Todo el archipiélago', en: 'The whole archipelago', pt: 'Todo o arquipélago' })
    if (cartaNav) cartaNav.dataset.side = 'l'
  }
  if (readN) readN.textContent = n
  if (readT) readT.textContent = tt
  if (readC) readC.textContent = c
  cartaIsles.forEach((g, i) => g.classList.toggle('is-on', !!st && st.kind === 'isle' && st.i === i))
  if (cartaR) cartaR.textContent = n
}

// ---------- el vuelo ----------
let arch: Arch | null = null
let lenis: import('lenis').default | null = null
let uNow = 0

function tick(): void {
  const y = lenis ? lenis.scroll : window.scrollY
  uNow = progress(y)
  arch?.setProgress(uNow)
  readout(uNow)
  if (arch && shipDot && shipLine) {
    const p = arch.camXZ()
    shipDot.setAttribute('cx', MX(p.x).toFixed(1))
    shipDot.setAttribute('cy', MZ(p.z).toFixed(1))
    shipLine.style.strokeDashoffset = String(1000 - (uNow / last) * 1000)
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
  const tags = Array.from(document.querySelectorAll<HTMLElement>('.arch-tag'))
  try {
    if (matchMedia('(pointer: fine)').matches) {
      const { default: Lenis } = await import('lenis')
      lenis = new Lenis({ autoRaf: false, lerp: 0.1, smoothWheel: true })
    }
    const { mountArchipelago } = await import('./trabajo/scene')
    const blocks = Array.from(document.querySelectorAll<HTMLElement>('.tb-bar, .arch-intro__in, .arch-cross__in, .arch-end__in, .isle__panel, .arch-read, .carta'))
    const avoid = () =>
      blocks
        .map((b) => b.getBoundingClientRect())
        .filter((r) => r.bottom > 0 && r.top < window.innerHeight && r.width > 0)
    arch = mountArchipelago({ canvas, tags, narrow, low, avoid })
    html.classList.add('arch-live')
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
