/**
 * Piloto B · Cristal. El símbolo oficial de OCEAN en cristal, en el mar de noche, escucha la llamada de prueba.
 *
 * Un solo lienzo fijo detrás de la página (three.js, perezoso, después de `load`, solo con tier ≥ 1). Cada sección pide
 * una pose al cristal (dónde está, qué tan grande, si las mitades se separan y cuál se adelanta) y el cristal llega a ella
 * con amortiguación: no hay cortes, solo movimiento. Durante la llamada la voz enciende el horizonte y los anillos
 * (cian la IA, blanco la persona) y adelanta la mitad de quien habla. Sin WebGL, tier 0 o movimiento reducido: el
 * símbolo en SVG con la misma coreografía (o quieto).
 */
import '../comun/letra-piloto.css'
import '../comun/base.css'
import './b.css'
import { clamp, damp, initScroll, onScroll, onTick, reduced, reveals, saveData, scrollY, smooth } from '../comun/scroll'
import { mountCall, type CallState } from '../comun/call'
import { mountWave } from '../comun/media'
import { Quality } from '../../lab/core/quality'
import type { SceneState } from './scene'

const root = document.documentElement
root.classList.add('js')
if (reduced) root.classList.add('rm')

initScroll()
reveals()

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!
const phone = () => innerWidth < 761

// ---------------- la barra ----------------
const nav = $('[data-nav]')
let inCall = false
let navHidden = false
let lastY = 0
onScroll(() => {
  const y = scrollY()
  if (Math.abs(y - lastY) < 6) return
  navHidden = y > innerHeight * 0.6 && y > lastY
  lastY = y
  nav.classList.toggle('is-away', inCall || navHidden)
})

// ---------------- la portada se va despacio ----------------
const heroBody = $('[data-hero-body]')
const hero = $('[data-scene="hero"]')
onScroll(() => {
  if (reduced) return
  const p = clamp(scrollY() / hero.offsetHeight)
  heroBody.style.transform = `translate3d(0, ${(-p * 16).toFixed(2)}vh, 0)`
  heroBody.style.opacity = String(clamp(1 - p * 1.5).toFixed(3))
})

// ---------------- la pose que cada sección le pide al cristal ----------------
type Pose = Pick<SceneState, 'x' | 'y' | 'scale' | 'split' | 'focus' | 'depth'>
const P = (x: number, y: number, scale: number, split = 0, focus = 0, depth = 0): Pose => ({ x, y, scale, split, focus, depth })
function poses() {
  const ph = phone()
  return {
    hero: ph ? P(0, 0.2, 0.74) : P(0.27, 0.14, 0.92),
    intro: ph ? P(0, 0.22, 0.6, 0, 0, 0.15) : P(0.24, 0.1, 0.74, 0, 0, 0.15),
    ring: ph ? P(0, 0.2, 0.64, 0.12, 0, 0.2) : P(0.22, 0.08, 0.8, 0.12, 0, 0.2),
    call: ph ? P(0, 0.19, 0.62, 1, 0, 0.25) : P(0.24, 0.07, 0.84, 1, 0, 0.25),
    end: ph ? P(0, 0.24, 0.58, 0, 0, 0.3) : P(0.25, 0.1, 0.8, 0, 0, 0.3),
    prodsH: ph ? P(0, 0.26, 0.5, 0.3, 0, 0.45) : P(0.24, 0.02, 0.62, 0.3, 0, 0.45),
    prodA: ph ? P(0, 0.27, 0.5, 0.55, -1, 0.55) : P(0.26, 0, 0.78, 0.55, -1, 0.55),
    prodB: ph ? P(0, 0.27, 0.5, 0.55, 1, 0.65) : P(-0.26, 0, 0.78, 0.55, 1, 0.65),
    close: ph ? P(0, 0.24, 0.62, 0, 0, 0.85) : P(0.25, 0.1, 0.92, 0, 0, 0.85),
  }
}
let POSES = poses()
addEventListener('resize', () => (POSES = poses()))

const target: SceneState = { ...POSES.hero, voice: 0, who: 1 }
const set = (p: Pose) => Object.assign(target, p)

const sections = [...document.querySelectorAll<HTMLElement>('[data-scene]')]
const prodsH = $('.prods__h')
let call: CallState | null = null

function aim() {
  const mid = innerHeight * 0.55
  let active = 'hero'
  for (const s of sections) {
    const r = s.getBoundingClientRect()
    if (r.top <= mid && r.bottom > mid) active = s.dataset.scene!
  }
  if (active === 'hero' || (active === 'prod-a' && prodsH.getBoundingClientRect().bottom > innerHeight * 0.35)) {
    if (active === 'hero') {
      // la portada se funde en la pose del comienzo de la llamada a medida que se baja
      const p = smooth(0, 1, scrollY() / hero.offsetHeight)
      const a = POSES.hero, b = POSES.intro
      set(P(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p, a.scale + (b.scale - a.scale) * p, 0, 0, b.depth * p))
    } else set(POSES.prodsH)
  } else if (active === 'call' && call) {
    set(POSES[call.phase === 'intro' ? 'intro' : call.phase === 'ring' ? 'ring' : call.phase === 'end' ? 'end' : 'call'])
    if (call.phase === 'call') target.focus = call.who === 'ai' ? 1 : call.who === 'caller' ? -1 : 0
  } else if (active === 'prod-a') set(POSES.prodA)
  else if (active === 'prod-b') set(POSES.prodB)
  else if (active === 'close') set(POSES.close)
  const speaking = active === 'call' && call && call.who
  target.voice = speaking ? clamp(0.12 + call!.env * 1.1) : 0
  if (speaking) target.who = call!.who === 'ai' ? 1 : 0
}
onScroll(aim)

// ---------------- la llamada ----------------
const section = $('.call')
const wave = mountWave($<HTMLCanvasElement>('[data-wave]', section))
mountCall(section, (s) => {
  call = s
  wave.draw(s.t)
  inCall = s.p > 0.02 && s.p < 0.995
  nav.classList.toggle('is-away', inCall || navHidden)
  aim()
})

// ---------------- el cristal quieto (SVG): misma coreografía, sin WebGL ----------------
const still = $('[data-still]')
const mark = $('[data-still-mark]')
const halo = $('[data-still-halo]')
const horizon = $('[data-still-horizon]')
const halves = [...mark.querySelectorAll<SVGPathElement>('.glass__half')]
const cur = { ...target }
let gl = false
let lastKey = ''
const offStill = onTick((_t, dt) => {
  if (gl) return
  const k = reduced ? 1 : 0
  for (const key of ['x', 'y', 'scale', 'split', 'focus', 'depth', 'who'] as const) cur[key] = k ? target[key] : damp(cur[key], target[key], 3.2, dt)
  cur.voice = k ? target.voice : damp(cur.voice, target.voice, target.voice > cur.voice ? 18 : 6, dt)
  const key = [cur.x, cur.y, cur.scale, cur.split, cur.focus, cur.voice].map((v) => v.toFixed(4)).join()
  if (key === lastKey) return
  lastKey = key
  mark.style.transform = `translate3d(${(cur.x * 100).toFixed(3)}vw, ${(-cur.y * 100).toFixed(3)}vh, 0) scale(${(cur.scale * (1 + cur.voice * 0.03)).toFixed(4)})`
  halves.forEach((h, i) => {
    const side = i ? 1 : -1
    const fwd = side * cur.focus
    h.style.transform = `translate(${(side * cur.split * 17).toFixed(2)}%, 0) scale(${(1 + cur.split * 0.08 * Math.max(0, fwd)).toFixed(4)})`
    h.style.opacity = String((1 - cur.split * 0.35 * Math.max(0, -fwd)).toFixed(3))
  })
  halo.style.opacity = String((0.35 + cur.voice * 0.65).toFixed(3))
  halo.style.setProperty('--who', cur.who.toFixed(3))
  horizon.style.opacity = String((0.3 + cur.voice * 0.7).toFixed(3))
  still.style.setProperty('--depth', cur.depth.toFixed(3))
})
aim()

// ---------------- el cristal de verdad: perezoso, después de `load`, solo con tier ≥ 1 ----------------
const quality = new Quality()
const canvas = $<HTMLCanvasElement>('[data-canvas]')
if (!reduced && !saveData && quality.tier >= 1) {
  const go = () =>
    import('./scene')
      .then(({ mountScene }) => {
        const scene = mountScene(canvas, () => target, { mobile: phone(), quality })
        return scene.ready
      })
      .then(() => {
        gl = true
        offStill()
        root.classList.add('has-gl')
      })
      .catch(() => {})
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 200))
  if (document.readyState === 'complete') idle()
  else addEventListener('load', idle, { once: true })
}
