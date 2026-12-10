/**
 * Video a sangre después de pintar: cada <video data-video> muestra su póster (un <img> hermano) y pide el video
 * cuando la página está quieta y el plano se acerca. Vertical en pantallas altas. Nunca con movimiento reducido ni
 * con ahorro de datos: ahí queda el póster.
 */
import { reduced, saveData } from './scroll'
import { CALL, envAt, whoAt } from './call'

const whenCalm = (f: () => void) =>
  addEventListener('load', () => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 300)), { once: true })

export function lazyVideos(): void {
  if (reduced || saveData) return
  const tall = innerWidth / innerHeight < 0.8
  const vids = [...document.querySelectorAll<HTMLVideoElement>('video[data-video]')]
  whenCalm(() => {
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          const v = e.target as HTMLVideoElement
          if (e.isIntersecting && !v.src) {
            v.src = (tall && v.dataset.srcV) || v.dataset.src!
            v.addEventListener('playing', () => v.classList.add('is-live'), { once: true })
            if (!v.hasAttribute('data-once')) v.play().catch(() => {})
          }
          if (!v.hasAttribute('data-once') && v.src) {
            if (e.isIntersecting) v.play().catch(() => {})
            else v.pause()
          }
        }
      },
      { rootMargin: '60% 0px' },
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
    const n = Math.max(40, Math.floor(W / 3))
    peaks = Array.from({ length: n + 1 }, (_, i) => {
      let m = 0
      for (let k = -2; k <= 2; k++) m = Math.max(m, envAt(((i + k * 0.25) / n) * D))
      return Math.pow(m, 0.8)
    })
  }
  const shape = () => {
    const n = peaks.length - 1
    const mid = H / 2
    ctx.beginPath()
    ctx.moveTo(0, mid)
    for (let i = 0; i <= n; i++) ctx.lineTo((i / n) * W, mid - 1 - peaks[i] * (H / 2 - 2))
    for (let i = n; i >= 0; i--) ctx.lineTo((i / n) * W, mid + 1 + peaks[i] * (H / 2 - 2) * 0.55)
    ctx.closePath()
  }
  let lastX = -1
  const draw = (t: number) => {
    const x = (t / D) * W
    if (Math.abs(x - lastX) < 0.25 && lastX >= 0) return
    lastX = x
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    shape()
    ctx.fillStyle = 'rgba(214,228,242,0.13)'
    ctx.fill()
    for (const l of CALL.lines) {
      const x0 = (l.start / D) * W
      const x1 = Math.min(x, (l.end / D) * W)
      if (x1 <= x0) continue
      ctx.save()
      ctx.beginPath()
      ctx.rect(x0, 0, x1 - x0, H)
      ctx.clip()
      shape()
      ctx.fillStyle = l.who === 'ai' ? '#00B4F0' : '#FFFFFF'
      ctx.shadowColor = l.who === 'ai' ? 'rgba(0,180,240,.7)' : 'rgba(255,255,255,.4)'
      ctx.shadowBlur = 10
      ctx.fill()
      ctx.restore()
    }
    // el instante: una línea fina de luz
    const who = whoAt(t)
    ctx.fillStyle = who === 'caller' ? '#fff' : '#00B4F0'
    ctx.globalAlpha = 0.9
    ctx.fillRect(Math.round(x), 4, 1, H - 8)
    ctx.globalAlpha = 1
  }
  resize()
  addEventListener('resize', () => {
    resize()
    lastX = -1
  })
  return { draw, refresh: () => (lastX = -1) }
}
