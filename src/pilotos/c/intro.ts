/**
 * La intro de C: del espacio al fondo del mar, y de la luz del fondo nace la hoja.
 *
 * La película del descenso (v6/v7, recortada a ~16 s por tools/v17/intro-film.py) corre a pantalla completa, muda.
 * En el abismo la nave enciende la losa; la losa se vuelve papel (#F4F2EC) y crece hasta ser la página: ahí empieza la
 * portada (el símbolo se dibuja). «Saltar», Escape, la rueda o deslizar llevan directo a la luz.
 * Una vez por sesión (`?intro=1` la fuerza, `?nointro=1` la quita). Con movimiento reducido, ahorro de datos o sin JS,
 * la página abre en la hoja. Sonido solo si se toca «Con sonido».
 */
import { lockScroll, loop, reduced, saveData } from '../comun/scroll'
import { t } from './i18n'

const KEY = 'oc-c-intro'
/** Las cuatro esquinas de la losa en el último cuadro de cada máster (px del cuadro; en perspectiva) */
const SLAB = {
  h: { w: 1280, h: 720, q: [[148, 133], [645, 168], [645, 396], [160, 439]] },
  v: { w: 540, h: 960, q: [[50, 205], [492, 211], [492, 438], [58, 438]] },
}
const CAPS: [string, number, number][] = [
  ['a', 0.5, 3.7],
  ['b', 8.7, 11.6],
]
/** efectos al pasar por su segundo (con sonido) */
const SFX: [number, string, number][] = [
  [2.0, 'sfx-reentrada', 0.8],
  [6.8, 'sfx-agua', 0.8],
  [8.3, 'sfx-agua', 0.5],
]

export function runIntro(onSheet: () => void): void {
  const found = document.querySelector<HTMLElement>('[data-intro]')
  const q = new URLSearchParams(location.search)
  const conn = navigator as Navigator & { connection?: { effectiveType?: string } }
  const slow = /2g/.test(conn.connection?.effectiveType || '')
  let seen = false
  try {
    seen = sessionStorage.getItem(KEY) === '1'
  } catch {}
  // quien llega a una sección (enlace con #, cambio de idioma) va directo a ella, sin intro
  const skip = !found || q.has('nointro') || (!q.has('intro') && (reduced || saveData || slow || seen || location.hash.length > 1))
  if (skip) {
    found?.remove()
    onSheet()
    return
  }
  const el: HTMLElement = found!
  try {
    sessionStorage.setItem(KEY, '1')
  } catch {}

  const root = document.documentElement
  root.classList.add('intro-on')
  scrollTo(0, 0)
  lockScroll(true)
  // la página queda tapada: el bucle de la página duerme hasta que la hoja se abre (menos trabajo en el arranque)
  loop.pause(true)

  const video = el.querySelector<HTMLVideoElement>('[data-intro-video]')!
  const sheet = el.querySelector<HTMLElement>('[data-intro-sheet]')!
  const bar = el.querySelector<HTMLElement>('[data-intro-bar]')!
  const caps = new Map([...el.querySelectorAll<HTMLElement>('[data-cap]')].map((c) => [c.dataset.cap!, c]))
  const soundBtn = el.querySelector<HTMLButtonElement>('[data-intro-sound]')!
  const soundLbl = el.querySelector<HTMLElement>('[data-sound-lbl]')!
  const vert = matchMedia('(max-aspect-ratio: 4/5)').matches

  let done = false
  let raf = 0

  // ---- dónde queda la losa en pantalla (el video cubre: object-fit cover) ----
  function slabQuad(): number[][] {
    const W = innerWidth, H = innerHeight
    const S = vert ? SLAB.v : SLAB.h
    const s = Math.max(W / S.w, H / S.h)
    const ox = (W - S.w * s) / 2, oy = (H - S.h * s) / 2
    return S.q.map(([x, y]) => [ox + x * s, oy + y * s])
  }
  const poly = (q: number[][]) => `polygon(${q.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`
  const full = () => [[0, 0], [innerWidth, 0], [innerWidth, innerHeight], [0, innerHeight]]
  function placeSheet() {
    const q = slabQuad()
    sheet.style.clipPath = poly(q)
    const cx = q.reduce((a, p) => a + p[0], 0) / 4, cy = q.reduce((a, p) => a + p[1], 0) / 4
    el.style.setProperty('--sx', `${cx.toFixed(0)}px`)
    el.style.setProperty('--sy', `${cy.toFixed(0)}px`)
  }
  // la marca de la intro, exactamente donde está la de la barra (al abrir, una se funde en la otra)
  const navLogo = document.querySelector<HTMLElement>('.nav__logo')
  const introLogo = el.querySelector<HTMLElement>('.intro__logo')!
  function placeLogo() {
    if (!navLogo) return
    const r = navLogo.getBoundingClientRect()
    Object.assign(introLogo.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` })
  }
  placeLogo()

  // ---- el sonido (solo tras tocar el botón) ----
  let audio: HTMLAudioElement | null = null
  const sfx = new Map<string, HTMLAudioElement>()
  const fired = new Set<number>()
  let soundOn = false
  function fadeTo(a: HTMLAudioElement, v: number, ms: number) {
    const from = a.volume, t0 = performance.now()
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / ms)
      a.volume = from + (v - from) * k
      if (k < 1) requestAnimationFrame(step)
      else if (v === 0) a.pause()
    }
    step()
  }
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn
    soundBtn.setAttribute('aria-pressed', String(soundOn))
    soundLbl.textContent = soundOn ? t('soundOn') : t('soundOff')
    el.classList.toggle('is-sound', soundOn)
    if (soundOn) {
      if (!audio) {
        audio = new Audio('/v17/intro/audio/tema.m4a')
        audio.loop = true
        for (const [, n] of SFX) if (!sfx.has(n)) sfx.set(n, Object.assign(new Audio(`/v17/intro/audio/${n}.m4a`), { preload: 'auto' }))
      }
      audio.volume = 0
      audio.currentTime = Math.min(video.currentTime, 30)
      audio.play().then(() => fadeTo(audio!, 0.62, 900)).catch(() => {})
    } else if (audio) fadeTo(audio, 0, 400)
  })

  // ---- el reloj de la intro ----
  function tick() {
    raf = requestAnimationFrame(tick)
    const D = video.duration || 16.25
    const t = video.currentTime
    bar.style.transform = `scaleX(${(t / D).toFixed(4)})`
    for (const [k, a, b] of CAPS) caps.get(k)?.classList.toggle('is-on', t >= a && t < b)
    if (soundOn)
      SFX.forEach(([at, n, g], i) => {
        if (t >= at && !fired.has(i)) {
          fired.add(i)
          const s = sfx.get(n)
          if (s) {
            s.currentTime = 0
            s.volume = g * 0.8
            s.play().catch(() => {})
          }
        }
      })
    // la losa se enciende en el último tramo: la hoja aparece sobre ella, todavía del tamaño de la piedra
    const glow = Math.min(1, Math.max(0, (t - (D - 1.35)) / 1.15))
    if (glow > 0 && !done) {
      placeSheet()
      sheet.style.opacity = (glow * glow * glow * 0.97).toFixed(3)
      el.style.setProperty('--glow', glow.toFixed(3))
    }
    if (t >= D - 0.12 && !done) open(false)
  }

  // ---- la hoja crece hasta ser la página ----
  function open(skipped: boolean) {
    if (done) return
    done = true
    cancelAnimationFrame(raf)
    el.classList.add('is-opening')
    if (audio && soundOn) fadeTo(audio, 0, 1800)
    let from: number[][]
    if (skipped) {
      // saltar: la luz nace en el centro del cuadro y se abre
      const cx = innerWidth / 2, cy = innerHeight / 2
      from = [[cx - 2, cy - 1], [cx + 2, cy - 1], [cx + 2, cy + 1], [cx - 2, cy + 1]]
      el.style.setProperty('--sx', `${cx}px`)
      el.style.setProperty('--sy', `${cy}px`)
      el.classList.add('is-skip')
    } else from = slabQuad()
    sheet.style.opacity = '1'
    const anim = sheet.animate([{ clipPath: poly(from) }, { clipPath: poly(full()) }], {
      duration: skipped ? 1150 : 1500,
      easing: 'cubic-bezier(0.7, 0, 0.2, 1)',
      fill: 'forwards',
    })
    anim.finished.then(() => {
      el.classList.add('is-paper')
      loop.pause(false)
      lockScroll(false)
      root.classList.remove('intro-on')
      onSheet()
      video.pause()
      setTimeout(() => {
        el.remove()
        video.removeAttribute('src')
        video.load()
      }, 900)
    })
  }

  el.querySelector('[data-intro-skip]')!.addEventListener('click', () => open(true))
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      if (e.key === ' ' && (e.target as HTMLElement)?.closest?.('button')) return
      open(true)
    }
  }
  addEventListener('keydown', onKey)
  // la rueda o deslizar: quien quiere bajar, baja
  let wheel = 0
  addEventListener('wheel', (e) => (wheel += Math.abs(e.deltaY)) > 120 && open(true), { passive: true })
  let ty = 0
  addEventListener('touchstart', (e) => (ty = e.touches[0].clientY), { passive: true })
  addEventListener('touchmove', (e) => Math.abs(e.touches[0].clientY - ty) > 50 && open(true), { passive: true })

  const start = () => {
    el.classList.add('is-playing')
    raf = requestAnimationFrame(tick)
  }
  video.addEventListener('playing', start, { once: true })
  // la película se pide después del primer pintado (el póster es lo primero que se ve y el LCP), o antes si la
  // persona toca la pantalla: así no compite con la página por la red ni por el hilo principal
  let filmAsked = false
  const startFilm = () => {
    if (filmAsked || done) return
    filmAsked = true
    video.src = vert ? '/v17/intro/intro-v.mp4' : '/v17/intro/intro-1280.mp4'
    video.preload = 'auto'
    video.play().catch(() => {
      // si el navegador no deja reproducir (sin autoplay), la intro no detiene a nadie
      open(true)
    })
    // red lenta: si en 3,5 s no arrancó, se abre la hoja
    setTimeout(() => !el.classList.contains('is-playing') && open(true), 3500)
  }
  const afterPaint = () => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(startFilm, 0)))
  if (document.readyState === 'complete') afterPaint()
  else {
    addEventListener('load', afterPaint, { once: true })
    setTimeout(startFilm, 2500) // si la carga se alarga, la película no espera más
  }
  addEventListener('pointerdown', startFilm, { once: true, passive: true })
  addEventListener('resize', () => {
    placeLogo()
    if (!done) placeSheet()
  })
}
