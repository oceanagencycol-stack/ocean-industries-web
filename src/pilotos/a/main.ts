import '../comun/base.css'
import './a.css'
import { initScroll, onScroll, reduced, reveals, scrollY, clamp } from '../comun/scroll'
import { mountCall } from '../comun/call'
import { lazyVideos, mountWave } from '../comun/media'

const root = document.documentElement
root.classList.add('js')
if (reduced) root.classList.add('rm')

initScroll()
if (reduced) document.querySelector<HTMLImageElement>('.call__img')!.src = '/v17/pilotos/p2-end.webp'
reveals()
lazyVideos()

// ---- portada: la ciudad se aleja y el titular sube mientras se baja ----
const hero = document.querySelector<HTMLElement>('[data-hero]')!
const heroMedia = document.querySelector<HTMLElement>('[data-hero-media]')!
const heroBody = document.querySelector<HTMLElement>('[data-hero-body]')!
const nav = document.querySelector<HTMLElement>('[data-nav]')!
let lastHero = -1
onScroll(() => {
  const h = hero.offsetHeight
  const p = clamp(scrollY() / h)
  if (!reduced && p !== lastHero && p < 1.01) {
    lastHero = p
    heroMedia.style.transform = `translate3d(0, ${(p * 18).toFixed(2)}%, 0) scale(${(1 + p * 0.08).toFixed(4)})`
    heroBody.style.transform = `translate3d(0, ${(-p * 14).toFixed(2)}vh, 0)`
    heroBody.style.opacity = String(clamp(1 - p * 1.5))
  }
})

// ---- la llamada ----
const section = document.querySelector<HTMLElement>('.call')!
const glow = section.querySelector<HTMLElement>('[data-glow]')!
const callVid = section.querySelector<HTMLVideoElement>('.call__vid')!
const wave = mountWave(section.querySelector<HTMLCanvasElement>('[data-wave]')!)
let envShown = -1
let started = false
mountCall(section, (s) => {
  // el teléfono se enciende una sola vez, cuando entra la llamada
  if (!started && s.phase !== 'intro' && callVid.src) {
    started = true
    callVid.play().catch(() => {})
  }
  const e = s.who ? Math.round(Math.min(1, 0.25 + s.env * 1.1) * 40) / 40 : 0
  if (e !== envShown) {
    envShown = e
    glow.style.setProperty('--env', String(e))
  }
  glow.classList.toggle('is-caller', s.who === 'caller')
  wave.draw(s.t)
  // en la llamada la barra se aparta: la escena es de la voz
  nav.classList.toggle('is-away', s.p > 0 && s.p < 1)
})
// el video de la llamada pudo llegar después de entrar: que no se quede quieto
callVid.addEventListener('loadeddata', () => {
  if (!started && section.querySelector<HTMLElement>('[data-stage]')!.dataset.phase !== 'intro') {
    started = true
    callVid.play().catch(() => {})
  }
})
