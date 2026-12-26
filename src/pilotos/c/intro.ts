/**
 * La intro de C · Blanco (v2, 10-dic-2026): del espacio al fondo del mar, filmada en luz.
 *
 * Una sola cámara que cae: órbita al amanecer → nubes → mar turquesa → bajo el agua → arena blanca, donde la luz del
 * agua se junta en un círculo. Ese círculo es la hoja: crece desde el centro hasta ser el papel (#F4F2EC) y ahí empieza
 * la portada (el símbolo se dibuja). Película de 4 tomas Kling 4 entre 5 cuadros clave Seedream (ElevenLabs), armada por
 * `tools/v17/intro-blanco.py`; banda sonora original y efectos de ElevenLabs en una sola pista (`tema-blanco.m4a`).
 *
 * Coreografía (segundos del máster, ver `T`): dos rótulos en tinta que suben desde su máscara como frases completas, un
 * altímetro de una sola línea (km → m → profundidad) a la derecha, el aire del cuadro que se acerca (paralaje del
 * puntero), y al final la luz del fondo que se abre en círculo.
 *
 * Una vez por sesión (`?intro=1` la fuerza, `?nointro=1` la quita). Con movimiento reducido, ahorro de datos, 2G o sin
 * JS, la página abre en la hoja. Sonido solo si se toca «Con sonido». «Saltar», Escape, la rueda o deslizar abren la
 * hoja de inmediato.
 */
import { ponPelicula } from '../../v19/peli'
import { lockScroll, reduced, saveData, lite } from '../comun/scroll'
import { t } from './i18n'

const KEY = 'oc-c-intro'
/** Marcas del máster (s). Se ajustan con la película: `tools/v17/intro-blanco.py` imprime los cortes. */
const T = {
  dur: 16.6,
  cuts: [5.2, 8.7, 12.2],
  capA: [0.7, 4.4] as const,
  capB: [9.4, 13.4] as const,
  /** la luz del fondo empieza a abrirse este tanto antes del final */
  open: 0.55,
}
/** altímetro: [segundo, valor en metros (negativo = bajo el agua)] */
const ALT: [number, number][] = [
  // medido sobre la película armada (tools/v17/intro-blanco.py): nubes a 2,2 s, mar a 8,7 s, el agua se rompe a 10,4 s
  [0, 418000],
  [2.2, 9000],
  [3.6, 2400],
  [5.2, 600],
  [8.7, 40],
  [10.4, 0],
  [12.2, -3],
  [16.6, -14],
]

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
function altAt(s: number): number {
  for (let i = 1; i < ALT.length; i++) {
    const [t0, v0] = ALT[i - 1], [t1, v1] = ALT[i]
    if (s <= t1) {
      const k = Math.max(0, Math.min(1, (s - t0) / (t1 - t0)))
      // arriba se cae en escala logarítmica (los km se van rápido); abajo, lineal
      if (v0 > 0 && v1 > 0) return Math.exp(Math.log(v0) + (Math.log(v1) - Math.log(v0)) * ease(k))
      return v0 + (v1 - v0) * ease(k)
    }
  }
  return ALT[ALT.length - 1][1]
}
function fmtAlt(m: number): string {
  if (m >= 10000) return `${Math.round(m / 1000).toLocaleString('es-CO')} km`
  if (m >= 1000) return `${(m / 1000).toFixed(1).replace('.', ',')} km`
  if (m > 0.5) return `${Math.round(m)} m`
  if (m > -0.5) return '0 m'
  return `−${Math.round(-m)} m`
}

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
  // el arranque de la página (index.html, data-ocean-boot) ya decidió antes de pintar: si no toca, la intro está oculta
  const skip = !found || document.documentElement.classList.contains('no-intro') || q.has('nointro') || (!q.has('intro') && (reduced || lite || saveData || slow || seen || location.hash.length > 1))
  if (skip) {
    document.documentElement.classList.remove('intro-on')
    performance.mark('ocean:intro-bypassed')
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
  performance.mark('ocean:intro-start')
  // Keep underlying links out of the focus order while the movie owns the viewport.
  const blocked = [...document.body.children].filter((n): n is HTMLElement => n instanceof HTMLElement && n!==el && !n.matches('script,style,noscript') && !n.inert)
  blocked.forEach(n=>n.inert=true)
  el.setAttribute('role','dialog')
  el.setAttribute('aria-modal','true')
  // el foco entra a la película, no a un botón: antes «Saltar» salía con el aro azul puesto desde el primer segundo
  el.tabIndex=-1
  el.focus({preventScroll:true})
  scrollTo(0, 0)
  lockScroll(true)

  const video = el.querySelector<HTMLVideoElement>('[data-intro-video]')!
  const film = el.querySelector<HTMLElement>('.intro__film')!
  const bar = el.querySelector<HTMLElement>('[data-intro-bar]')!
  const altEl = el.querySelector<HTMLElement>('[data-alt]')
  const altTick = el.querySelector<HTMLElement>('[data-alt-tick]')
  const caps = [...el.querySelectorAll<HTMLElement>('[data-cap]')]
  const capRange: Record<string, readonly [number, number]> = { a: T.capA, b: T.capB }
  const soundBtn = el.querySelector<HTMLButtonElement>('[data-intro-sound]')!
  const soundLbl = el.querySelector<HTMLElement>('[data-sound-lbl]')!
  const vert = matchMedia('(max-aspect-ratio: 4/5)').matches
  const wide = innerWidth * devicePixelRatio > 1700
  // la vertical solo la ve una ventana angosta de computador: queda en H.264
  const corre = vert ? ((video.src = '/v17/intro/blanco-v.mp4'), () => video.play()) : ponPelicula(video, `/v17/intro/blanco-${wide ? 1920 : 1280}`)
  video.preload = 'auto'

  let done = false
  let raf = 0
  let watchdog = 0
  let stallTimer = 0
  let startTimer = 0
  const gestures = new AbortController()
  let fadeFrame = 0
  let fadeGeneration = 0

  // la marca de la intro, exactamente donde está la de la barra (al abrir, una se funde en la otra)
  const navLogo = document.querySelector<HTMLElement>('.nav__logo')
  const introLogo = el.querySelector<HTMLElement>('.intro__logo')!
  function placeLogo() {
    if (!navLogo) return
    const r = navLogo.getBoundingClientRect()
    Object.assign(introLogo.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` })
  }
  placeLogo()

  // ---- profundidad: el cuadro se acerca despacio y responde un poco al puntero ----
  let px = 0, py = 0, tx = 0, ty = 0
  const fine = matchMedia('(pointer: fine)').matches
  if (fine)
    addEventListener('pointermove', (e) => {
      tx = (e.clientX / innerWidth - 0.5) * 2
      ty = (e.clientY / innerHeight - 0.5) * 2
    }, { passive: true, signal:gestures.signal })

  // ---- el sonido (solo tras tocar el botón): una pista ya mezclada, a tiempo con la película ----
  let audio: HTMLAudioElement | null = null
  let soundOn = false
  function fadeTo(a: HTMLAudioElement, v: number, ms: number) {
    cancelAnimationFrame(fadeFrame)
    const generation=++fadeGeneration
    const from = a.volume, t0 = performance.now()
    const step = () => {
      if(generation!==fadeGeneration)return
      const k = Math.min(1, (performance.now() - t0) / ms)
      a.volume = from + (v - from) * k
      if (k < 1) fadeFrame=requestAnimationFrame(step)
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
      if (!audio) audio = new Audio('/v17/intro/audio/tema-blanco.m4a')
      audio.volume = 0
      audio.currentTime = Math.min(video.currentTime, T.dur)
      audio.play().then(() => {document.documentElement.dataset.sono='';if(!done&&soundOn)fadeTo(audio!,0.8,700);else if(done||!soundOn)audio?.pause()}).catch(() => {})
    } else if (audio) fadeTo(audio, 0, 400)
  })

  // ---- el reloj de la intro ----
  let last = performance.now()
  function tick(now: number) {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    const D = video.duration && isFinite(video.duration) ? video.duration : T.dur
    const s = video.currentTime
    bar.style.transform = `scaleX(${(s / D).toFixed(4)})`
    for (const c of caps) {
      const [a, b] = capRange[c.dataset.cap!] || [0, 0]
      c.classList.toggle('is-on', s >= a && s < b)
    }
    if (altEl) altEl.textContent = fmtAlt(altAt(s * (T.dur / D)))
    if (altTick) altTick.style.transform = `translateY(${((s / D) * 100).toFixed(2)}%)`
    // cada toma, un empujón de luz muy breve en el corte (las tomas ya empalman; esto marca el paso)
    el.classList.toggle('is-under', s * (T.dur / D) >= ALT[5][0])
    // el aire: acercamiento continuo + paralaje del puntero (suavizado por dt)
    const k = 1 - Math.exp(-dt * 3)
    px += (tx - px) * k
    py += (ty - py) * k
    const z = 1.06 - 0.06 * (s / D)
    film.style.transform = `translate3d(${(-px * 9).toFixed(2)}px, ${(-py * 7).toFixed(2)}px, 0) scale(${z.toFixed(4)})`
    if (s >= D - T.open && !done) open(false)
  }

  // ---- la luz del fondo se abre en círculo y es la hoja ----
  function open(skipped: boolean) {
    if (done) return
    done = true
    clearTimeout(watchdog);clearTimeout(stallTimer);clearTimeout(startTimer)
    gestures.abort()
    cancelAnimationFrame(raf)
    // Release the page synchronously. An animation or failed media must never own scroll.
    lockScroll(false)
    root.classList.remove('intro-on')
    performance.mark(skipped?'ocean:intro-skipped':'ocean:intro-film-ended')
    blocked.forEach(n=>n.inert=false)
    el.removeAttribute('aria-modal')
    if(el.contains(document.activeElement))document.querySelector<HTMLElement>('main')?.focus({preventScroll:true})
    onSheet()
    let cleaned = false
    const finish = () => {
      if(cleaned)return
      cleaned=true
      el.remove()
      performance.mark('ocean:intro-released')
      video.pause()
      video.removeAttribute('src')
      video.load()
      fadeGeneration++;cancelAnimationFrame(fadeFrame)
      audio?.pause()
      removeEventListener('resize',placeLogo)
    }
    if(skipped){finish();return}
    el.classList.add('is-opening')
    el.style.pointerEvents='none'
    video.pause()
    if (audio && soundOn) fadeTo(audio, 0, 600)
    const sheet = el.querySelector<HTMLElement>('[data-intro-sheet]')
    const R = Math.hypot(innerWidth, innerHeight) / 2 + 40
    // Cosmetic animation is optional: always remove the overlay after a bounded delay.
    const cleanupTimer=window.setTimeout(finish,1900)
    try {
      const anim=sheet?.animate([
        { clipPath: `circle(${Math.min(innerWidth, innerHeight)*.05}px at 50% 50%)`,opacity:.6 },
        { clipPath: `circle(${R}px at 50% 50%)`,opacity:1 }
      ],{duration:1500,easing:'cubic-bezier(0.7, 0, 0.16, 1)',fill:'forwards'})
      if(!anim){clearTimeout(cleanupTimer);finish();return}
      const settle=()=>{clearTimeout(cleanupTimer);finish()}
      anim.finished.then(settle,settle)
    }catch{clearTimeout(cleanupTimer);finish()}
  }

  el.querySelector('[data-intro-skip]')!.addEventListener('click', () => open(true))
  const onKey = (e: KeyboardEvent) => {
    if(e.key==='Tab'){
      const controls=[...el.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')];const first=controls[0],last=controls[controls.length-1];
      if(first&&last&&((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last))){e.preventDefault();(e.shiftKey?last:first).focus();return}
    }
    if (e.key === 'Escape' || e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      if (e.key === ' ' && (e.target as HTMLElement)?.closest?.('button')) return
      open(true)
    }
  }
  addEventListener('keydown', onKey,{signal:gestures.signal})
  // la rueda o deslizar: quien quiere bajar, baja
  let wheel = 0
  addEventListener('wheel', (e) => (wheel += Math.abs(e.deltaY)) > 120 && open(true), { passive: true,signal:gestures.signal })
  let y0 = 0
  addEventListener('touchstart', (e) => (y0 = e.touches[0].clientY), { passive: true,signal:gestures.signal })
  addEventListener('touchmove', (e) => Math.abs(e.touches[0].clientY - y0) > 50 && open(true), { passive: true,signal:gestures.signal })
  addEventListener('pagehide',()=>open(true),{signal:gestures.signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)open(true)},{signal:gestures.signal})

  const start = () => {
    if(done)return
    el.classList.add('is-playing')
    performance.mark('ocean:intro-playing')
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }
  video.addEventListener('playing', start, { once: true })
  video.addEventListener('playing',()=>clearTimeout(stallTimer))
  video.addEventListener('waiting',()=>{clearTimeout(stallTimer);stallTimer=window.setTimeout(()=>open(true),2500)})
  video.addEventListener('ended',()=>open(false))
  watchdog=window.setTimeout(()=>open(true),22000)
  // sin autoplay, la intro no detiene a nadie. Si se daña a mitad de camino, también se abre la hoja
  corre().then(() => video.addEventListener('error', () => open(true)), () => open(true))
  // red lenta: si en 3,5 s no arrancó, se abre la hoja
  startTimer=window.setTimeout(() => !el.classList.contains('is-playing') && open(true), 3500)
  addEventListener('resize', placeLogo)
}
