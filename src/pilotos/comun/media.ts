/**
 * Video a sangre después de pintar: cada <video data-video="p1"> muestra su póster (un <img> hermano) y pide el plano
 * cuando la página está quieta y el plano se acerca. Tres cortes por plano (public/v17/pilotos/):
 *   - `-v.mp4`    vertical 608×1080, para pantallas altas (teléfono de pie): más nítido y más liviano que recortar;
 *   - `-720.mp4`  16:9 para pantallas chicas o con poca red;
 *   - `-1080.mp4` 16:9 para el computador.
 * Nunca con movimiento reducido ni con ahorro de datos: ahí queda el póster.
 */
import { reduced, saveData } from './scroll'
import { CALL, envAt, whoAt } from './call'

const whenCalm = (f: () => void) => {
  const go = () => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 1200 }) : setTimeout(f, 300))
  if (document.readyState === 'complete') go()
  else addEventListener('load', go, { once: true })
}

export const tall = () => innerWidth / innerHeight < 0.8

/** el corte que conviene a esta pantalla */
export function cut(name: string): string {
  const slow = /(^|-)(2g|3g)$/.test((navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType ?? '')
  const base = `/v17/pilotos/${name}`
  if (tall()) return `${base}-v.mp4`
  if (slow || innerWidth * Math.min(2, devicePixelRatio || 1) < 1500) return `${base}-720.mp4`
  return `${base}-1080.mp4`
}

export function lazyVideos(): void {
  if (reduced || saveData) return
  const vids = [...document.querySelectorAll<HTMLVideoElement>('video[data-video]')]
  whenCalm(() => {
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          const v = e.target as HTMLVideoElement
          if (e.isIntersecting && !v.src) {
            v.src = cut(v.dataset.video!)
            // el video entra cuando de verdad pinta su primer cuadro (no un cuadro negro)
            const live = () => v.classList.add('is-live')
            if (typeof v.requestVideoFrameCallback === 'function') v.requestVideoFrameCallback(live)
            else (v as HTMLVideoElement).addEventListener('playing', live, { once: true })
            if (!v.hasAttribute('data-manual')) v.play().catch(() => {})
            v.dispatchEvent(new Event('ocean:src'))
          }
          if (!v.hasAttribute('data-manual') && v.src) {
            if (e.isIntersecting) v.play().catch(() => {})
            else v.pause()
          }
        }
      },
      { rootMargin: '80% 0px' },
    )
    vids.forEach((v) => io.observe(v))
  })
}

/** la onda de la llamada: una señal continua, en blanco la persona y en cian la IA; lo que falta, apagado */
export function mountWave(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  let W = 0, H = 0, dpr = 1
  let peaks: number[] = []
  const D = CALL.duration
  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1)
    W = canvas.clientWidth
    H = canvas.clientHeight
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    // barras finas y redondeadas, como un grabador de cinta: una cada 4 px
    const n = Math.max(40, Math.floor(W / 4))
    peaks = Array.from({ length: n }, (_, i) => {
      let m = 0
      for (let k = -2; k <= 2; k++) m = Math.max(m, envAt(((i + 0.5 + k * 0.25) / n) * D))
      return Math.pow(m, 0.75)
    })
  }
  let lastX = -1
  const draw = (t: number) => {
    const x = (t / D) * W
    if (Math.abs(x - lastX) < 0.25 && lastX >= 0) return
    lastX = x
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    const n = peaks.length
    const step = W / n
    const bw = Math.max(1.5, step * 0.5)
    const mid = H / 2
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * step
      const h = Math.max(2, peaks[i] * (H - 6))
      const tt = ((i + 0.5) / n) * D
      const done = cx <= x
      const who = whoAt(tt)
      ctx.fillStyle = !done ? 'rgba(214,228,242,0.16)' : who === 'caller' ? '#ffffff' : who === 'ai' ? '#5fd0ff' : 'rgba(214,228,242,0.4)'
      ctx.beginPath()
      ctx.roundRect(cx - bw / 2, mid - h / 2, bw, h, bw / 2)
      ctx.fill()
    }
    // el instante: una aguja de luz
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.95)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(Math.round(x) - 0.5, 0, 1, H)
  }
  resize()
  addEventListener('resize', () => {
    resize()
    lastX = -1
  })
  return { draw, refresh: () => (lastX = -1) }
}
