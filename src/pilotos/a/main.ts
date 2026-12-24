/**
 * Piloto A · Cine. Tres planos a sangre (la ciudad, la recepción, el agua) y una llamada que el scroll cuenta.
 * Transiciones coreografiadas: la portada se hunde bajo un velo mientras la recepción se abre como una ventana; la
 * llamada termina en un fundido; el agua se enciende al llegar al cierre.
 */
import '../comun/letra-piloto.css'
import '../comun/base.css'
import './a.css'
import { clamp, initScroll, onScroll, passProgress, reduced, reveals, scrollY, smooth } from '../comun/scroll'
import { mountCall, type Phase } from '../comun/call'
import { lazyVideos, mountWave, tall } from '../comun/media'

const root = document.documentElement
root.classList.add('js')
if (reduced) root.classList.add('rm')

initScroll()
reveals()
lazyVideos()
// quieto: la recepción ya con el teléfono encendido
if (reduced) document.querySelectorAll<HTMLImageElement | HTMLSourceElement>('.call__media img, .call__media source').forEach((el) => {
  if (el instanceof HTMLImageElement) el.src = '/v17/pilotos/p2-end.webp'
  else el.srcset = '/v17/pilotos/p2-end-v.webp'
})

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!
const nav = $('[data-nav]')
// la barra se va al bajar y vuelve al subir (y nunca estorba a la llamada)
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

// ---------------- 1 · portada: la ciudad se hunde bajo un velo y el titular se va ----------------
const hero = $('[data-hero]')
const heroMedia = $('[data-hero-media]')
const heroBody = $('[data-hero-body]')
const heroVeil = $('[data-hero-veil]')
let lastHero = -1
onScroll(() => {
  if (reduced) return
  const p = clamp(scrollY() / hero.offsetHeight)
  if (Math.abs(p - lastHero) < 0.0005 || (p >= 1 && lastHero >= 1)) return
  lastHero = p
  const e = smooth(0, 1, p)
  heroMedia.style.transform = `translate3d(0, ${(p * 22).toFixed(2)}%, 0) scale(${(1 + e * 0.12).toFixed(4)})`
  heroBody.style.transform = `translate3d(0, ${(-p * 18).toFixed(2)}vh, 0)`
  heroBody.style.opacity = String(clamp(1 - p * 1.6).toFixed(3))
  heroVeil.style.opacity = String((e * 0.92).toFixed(3))
})

// ---------------- 2 · la llamada ----------------
const section = $('.call')
const stage = $('[data-stage]', section)
const win = $('[data-window]', section)
const glow = $('[data-glow]', section)
const callVid = $<HTMLVideoElement>('.call__vid', section)
const wave = mountWave($<HTMLCanvasElement>('[data-wave]', section))

// la recepción se abre como una ventana mientras la ciudad se va (de un rectángulo redondeado a pantalla completa)
let lastWin = -1
onScroll(() => {
  if (reduced) return
  const top = section.getBoundingClientRect().top
  const q = smooth(0, 1, clamp(1 - top / innerHeight))
  if (Math.abs(q - lastWin) < 0.0005) return
  lastWin = q
  const k = 1 - q
  const ix = tall() ? 6 : 11
  win.style.clipPath = k > 0.001 ? `inset(${(k * 9).toFixed(2)}% ${(k * ix).toFixed(2)}% ${(k * 9).toFixed(2)}% ${(k * ix).toFixed(2)}% round ${(k * 28).toFixed(1)}px)` : ''
  win.style.setProperty('--open', q.toFixed(3))
})

// el plano de la recepción: se acerca al mostrador con el teléfono apagado y se enciende cuando entra la llamada
const LIGHT = 4.7 // el teléfono se enciende en el cuadro 4,9 s del plano
let phaseNow: Phase = 'intro'
function steerVideo() {
  if (!callVid.src) return
  if (phaseNow === 'intro') {
    if (callVid.currentTime > LIGHT - 0.05) callVid.currentTime = 2.4
    callVid.play().catch(() => {})
  } else {
    if (callVid.currentTime < LIGHT) callVid.currentTime = LIGHT
    if (!callVid.ended) callVid.play().catch(() => {})
  }
}
callVid.addEventListener('ocean:src', steerVideo)
callVid.addEventListener('timeupdate', () => {
  if (phaseNow === 'intro' && callVid.currentTime >= LIGHT - 0.12) callVid.pause()
})

let envShown = -1
let lastP = -1
mountCall(section, (s) => {
  if (s.phase !== phaseNow) {
    phaseNow = s.phase
    steerVideo()
    stage.classList.toggle('is-lit', s.phase !== 'intro')
  }
  const e = s.who ? Math.round(Math.min(1, 0.2 + s.env * 1.15) * 40) / 40 : 0
  if (e !== envShown) {
    envShown = e
    glow.style.opacity = String(e)
  }
  glow.classList.toggle('is-caller', s.who === 'caller')
  wave.draw(s.t)
  // en la llamada la barra se aparta: la escena es de la voz
  inCall = s.p > 0.02 && s.p < 0.995
  nav.classList.toggle('is-away', inCall || navHidden)
  // al final, un fundido a negro que entrega al agua
  if (!reduced && Math.abs(s.p - lastP) > 0.0005) {
    lastP = s.p
    stage.style.setProperty('--out', (smooth(0.95, 1, s.p) * 0.7).toFixed(3))
  }
})

// ---------------- 3 y 4 · el agua: oscura bajo los productos, encendida en el cierre ----------------
const sea = $('[data-sea]')
const seaSticky = $('[data-sea-sticky]')
const close = $('.close')
const words = [...document.querySelectorAll<HTMLElement>('.prod__word')]
let lastSea = -1
onScroll(() => {
  if (reduced) return
  const r = close.getBoundingClientRect()
  const lit = smooth(0, 1, clamp(1 - (r.top - innerHeight * 0.1) / (innerHeight * 0.9)))
  const s = sea.getBoundingClientRect()
  const inSea = s.top < innerHeight && s.bottom > 0
  if (!inSea) return
  if (Math.abs(lit - lastSea) > 0.0008) {
    lastSea = lit
    seaSticky.style.setProperty('--lit', lit.toFixed(3))
  }
  // las palabras de producto derivan en sentidos opuestos, despacio
  words.forEach((w, i) => {
    const pp = passProgress(w)
    w.style.translate = `${((pp - 0.5) * (i ? -7 : 7)).toFixed(2)}vw 0`
  })
})
