/**
 * v7 · «deep»: la capa inmersiva sobre la película y el fondo del mar.
 *
 *  - HUD de cabina: esquinas de visor, lecturas de la nave bajo la altitud (medio, presión, temperatura del casco,
 *    luz exterior) y una línea de estado que avisa los cambios de medio (reentrada, amerizaje, inmersión…).
 *    Todo sale de `window.__oceanU` (la posición de la película en tomas, la escribe film.ts) y de ALT (script.ts):
 *    es la telemetría de la película, ilustrativa, no datos reales.
 *  - Sonar: anillos desde el centro en el abismo (mismos cruces que el sonido) y un «ping» donde se hace clic.
 *  - Nieve marina: partículas lentas sobre el epílogo oscuro, solo mientras se ve.
 *  Con movimiento reducido: lecturas sí, animaciones no.
 */
import { ALT, num } from '../v4/script'

type Lang = 'es' | 'en' | 'pt'
const WATER = 4.44
const TOUCH = 3.6

const MEDIA: [number, Record<Lang, string>][] = [
  [0, { es: 'Órbita', en: 'Orbit', pt: 'Órbita' }],
  [0.6, { es: 'Reentrada', en: 'Re-entry', pt: 'Reentrada' }],
  [1.6, { es: 'Atmósfera', en: 'Atmosphere', pt: 'Atmosfera' }],
  [TOUCH - 0.05, { es: 'Amerizaje', en: 'Splashdown', pt: 'Amerissagem' }],
  [WATER + 0.05, { es: 'Océano', en: 'Ocean', pt: 'Oceano' }],
  [6.6, { es: 'Abismo', en: 'Abyss', pt: 'Abismo' }],
  [7.62, { es: 'Fondo', en: 'Seabed', pt: 'Fundo' }],
]
const STATUS: [number, Record<Lang, string>][] = [
  [0.62, { es: 'Entrando en la atmósfera', en: 'Entering the atmosphere', pt: 'Entrando na atmosfera' }],
  [1.6, { es: 'Escudo térmico estable', en: 'Heat shield stable', pt: 'Escudo térmico estável' }],
  [2.95, { es: 'Aproximación final', en: 'Final approach', pt: 'Aproximação final' }],
  [TOUCH, { es: 'Contacto con el agua', en: 'Water contact', pt: 'Contato com a água' }],
  [WATER + 0.06, { es: 'Inmersión', en: 'Diving', pt: 'Imersão' }],
  [6.6, { es: 'Sonar activo', en: 'Sonar active', pt: 'Sonar ativo' }],
  [7.64, { es: 'Fondo alcanzado', en: 'Seabed reached', pt: 'Fundo alcançado' }],
]
/** temperatura del casco (°C) por u: el pico de la reentrada y el frío del fondo */
const HULL: [number, number][] = [
  [0, -90], [0.6, -60], [0.95, 1650], [1.3, 1250], [1.8, 220], [2.5, 34], [TOUCH, 27], [WATER, 25], [5, 22], [6, 12], [7, 4], [8, 2],
]

function lerpKeys(k: [number, number][], u: number) {
  if (u <= k[0][0]) return k[0][1]
  for (let i = 1; i < k.length; i++) {
    if (u <= k[i][0]) {
      const [u0, v0] = k[i - 1]
      const [u1, v1] = k[i]
      const t = (u - u0) / (u1 - u0)
      return v0 + (v1 - v0) * (t * t * (3 - 2 * t))
    }
  }
  return k[k.length - 1][1]
}
function pick<T>(list: [number, T][], u: number): T | null {
  let out: T | null = null
  for (const [at, v] of list) if (u >= at) out = v
  return out
}
function lang(): Lang {
  const l = document.documentElement.lang.slice(0, 2)
  return l === 'en' || l === 'pt' ? l : 'es'
}
function fmt(n: number, d: number, l: Lang) {
  return n.toLocaleString(l === 'en' ? 'en-US' : l === 'pt' ? 'pt-BR' : 'es-CO', { minimumFractionDigits: d, maximumFractionDigits: d })
}

export function initDeep(reduced: boolean) {
  const html = document.documentElement
  const hud = document.querySelector<HTMLElement>('.hud7')
  const out = {
    medio: document.querySelector<HTMLElement>('[data-h7="medio"]'),
    pres: document.querySelector<HTMLElement>('[data-h7="pres"]'),
    temp: document.querySelector<HTMLElement>('[data-h7="temp"]'),
    luz: document.querySelector<HTMLElement>('[data-h7="luz"]'),
    status: document.querySelector<HTMLElement>('[data-h7="status"]'),
  }
  const sonar = document.querySelector<HTMLElement>('.hud7__sonar')
  const last: Record<string, string> = {}
  const set = (k: keyof typeof out, v: string) => {
    const el = out[k]
    if (!el || last[k] === v) return
    last[k] = v
    el.textContent = v
  }

  let prevU = -2
  let statusAt = -1
  let statusTimer = 0
  let nextPing = 0

  function ring(x: number, y: number, big: boolean) {
    if (reduced) return
    const r = document.createElement('i')
    r.className = big ? 'sonar7 sonar7--big' : 'sonar7'
    r.style.left = `${x}px`
    r.style.top = `${y}px`
    document.body.appendChild(r)
    r.addEventListener('animationend', () => r.remove(), { once: true })
  }

  function tick(now: number) {
    requestAnimationFrame(tick)
    const u = (window as Window & { __oceanU?: number }).__oceanU
    if (typeof u !== 'number' || !hud) return
    if (u < 0) {
      html.classList.remove('h7-on')
      return
    }
    html.classList.add('h7-on')
    if (Math.abs(u - prevU) < 1e-4 && now < nextPing) return
    const l = lang()
    const alt = num(ALT, u)

    set('medio', (pick(MEDIA, u) ?? MEDIA[0][1])[l])
    // presión: barométrica arriba, hidrostática abajo
    const atm = alt >= 0 ? Math.exp(-alt / 8400) : 1 + -alt / 10.06
    set('pres', atm < 0.001 ? `0 atm` : atm < 10 ? `${fmt(atm, atm < 0.1 ? 3 : 2, l)} atm` : `${fmt(atm, 0, l)} atm`)
    const t = lerpKeys(HULL, u)
    set('temp', `${t < 0 ? '−' : ''}${fmt(Math.abs(t), 0, l)} °C`)
    // luz exterior: sol arriba (atardecer al bajar), se apaga bajo el agua
    const sun = alt >= 0 ? (u < 1.5 ? 100 : 100 - Math.min(1, (u - 1.5) / 2.9) * 38) : 62 * Math.exp(alt / 55)
    set('luz', sun < 0.5 ? (l === 'en' ? 'Headlights' : l === 'pt' ? 'Faróis' : 'Faros') : `${fmt(sun, 0, l)} %`)
    html.classList.toggle('h7-hot', t > 600)
    html.classList.toggle('h7-under', alt < 0)

    // línea de estado: aparece al cruzar un umbral hacia adelante y se va sola
    for (const [at, txt] of STATUS) {
      if (prevU < at && u >= at && prevU > -1) {
        set('status', txt[l])
        statusAt = at
        hud.classList.add('is-status')
        clearTimeout(statusTimer)
        statusTimer = window.setTimeout(() => hud.classList.remove('is-status'), 2600)
      }
    }
    if (statusAt > 0 && Math.abs(u - statusAt) > 0.5) hud.classList.remove('is-status')

    // sonar: en el abismo, anillos desde el centro cada pocos segundos (y al cruzar los mismos puntos que el sonido)
    if (u >= 6.6 && u < 7.95 && sonar) {
      if (now >= nextPing || (prevU < 7.25 && u >= 7.25)) {
        ring(innerWidth / 2, innerHeight * 0.48, true)
        nextPing = now + 3800
      }
    }
    prevU = u
  }
  requestAnimationFrame(tick)

  // ping de sonar donde se hace clic (solo puntero fino, nunca en campos)
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointerdown', (e) => {
      const t = e.target as HTMLElement
      if (e.button !== 0 || t.closest('input, textarea, select, iframe, [contenteditable]')) return
      ring(e.clientX, e.clientY, false)
    }, { passive: true })
  }

  snow(reduced)
}

/** nieve marina sobre el epílogo: pocas partículas, lentas, con brillo de faro cerca del puntero */
function snow(reduced: boolean) {
  const host = document.querySelector<HTMLElement>('.epi--fondo')
  if (!host) return
  const cv = document.createElement('canvas')
  cv.className = 'snow7'
  cv.setAttribute('aria-hidden', 'true')
  host.prepend(cv)
  const ctx = cv.getContext('2d')
  if (!ctx) return
  type P = { x: number; y: number; r: number; v: number; d: number; a: number }
  let ps: P[] = []
  let W = 0
  let H = 0
  let dpr = 1
  let visible = false
  let mx = -9999
  let my = -9999

  function size() {
    dpr = Math.min(2, devicePixelRatio || 1)
    W = cv.width = Math.round(cv.clientWidth * dpr || innerWidth * dpr)
    H = cv.height = Math.round(innerHeight * dpr)
    const n = Math.min(110, Math.round((innerWidth * innerHeight) / 14000))
    ps = Array.from({ length: n }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: (0.4 + Math.random() * 1.3) * dpr,
      v: (0.06 + Math.random() * 0.22) * dpr,
      d: Math.random() * Math.PI * 2,
      a: 0.18 + Math.random() * 0.42,
    }))
  }
  function draw(step: boolean) {
    ctx!.clearRect(0, 0, W, H)
    for (const p of ps) {
      if (step) {
        p.y += p.v
        p.d += 0.004
        p.x += Math.sin(p.d) * 0.12 * dpr
        if (p.y > H + 4) {
          p.y = -4
          p.x = Math.random() * W
        }
      }
      const dx = p.x - mx
      const dy = p.y - my
      const near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / (220 * dpr))
      ctx!.globalAlpha = Math.min(1, p.a + near * 0.55)
      ctx!.beginPath()
      ctx!.arc(p.x, p.y, p.r * (1 + near * 0.6), 0, Math.PI * 2)
      ctx!.fillStyle = '#dfe7ee'
      ctx!.fill()
    }
  }
  function loop() {
    if (!visible) return
    draw(true)
    requestAnimationFrame(loop)
  }
  size()
  addEventListener('resize', () => {
    size()
    if (reduced) draw(false)
  })
  if (reduced) {
    draw(false)
    return
  }
  host.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect()
    mx = (e.clientX - r.left) * dpr
    my = (e.clientY - r.top) * dpr
  }, { passive: true })
  new IntersectionObserver(([en]) => {
    const was = visible
    visible = en.isIntersecting
    if (visible && !was) requestAnimationFrame(loop)
  }).observe(host)
}

/** la forja (src/v7/forja.ts, con Three.js) se pide solo cuando su sección se acerca */
export function initForja(reduced: boolean) {
  const section = document.querySelector<HTMLElement>('.forja')
  const stage = section?.querySelector<HTMLElement>('.forja__stage')
  if (!section || !stage) return
  const probe = document.createElement('canvas')
  if (!probe.getContext('webgl2') && !probe.getContext('webgl')) {
    document.documentElement.classList.add('no-forja')
    return
  }
  let started = false
  new IntersectionObserver(([en], io) => {
    if (!en.isIntersecting || started) return
    started = true
    io.disconnect()
    void import('./forja').then((m) => m.mountForja(stage, section, { reduced }))
  }, { rootMargin: '900px 0px' }).observe(section)
}
