/**
 * El pie: el logotipo a media agua, con el mismo mar de la portada. Se mueve cuando alguien llega o lo toca y se calma a
 * los pocos segundos (nada queda moviéndose solo). Sin WebGL o con movimiento reducido queda el dibujo quieto del CSS.
 */
import { $, $$, lim, raiz } from './base'
import { crearAgua } from './agua'
import { quieto } from './quieto'

export function iniciarPie(): void {
  const caja = document.querySelector<HTMLElement>('[data-pie]')
  if (!caja) return
  const lienzo = $<HTMLCanvasElement>('canvas', caja)
  const agua = crearAgua(lienzo, true)
  if (!agua) return
  const svg = $<SVGSVGElement>('svg', caja)
  const vb = svg.viewBox.baseVal
  const trazos = $$<SVGPathElement>('path', svg).map((p) => new Path2D(p.getAttribute('d')!))
  let W = 0, H = 0, raf = 0, antes = 0, t = 2, energia = 0.12, nivel = 0.5, obj = 0.5, visible = false

  const escena = (abajo: boolean) => {
    const c = document.createElement('canvas')
    const d = Math.min(devicePixelRatio || 1, 1.5, 2600 / W)
    c.width = Math.round(W * d)
    c.height = Math.round(H * d)
    const g = c.getContext('2d', { alpha: false })!
    g.scale(c.width / W, c.height / H)
    if (abajo) {
      const l = g.createLinearGradient(0, H * 0.3, 0, H)
      l.addColorStop(0, '#2a63ff')
      l.addColorStop(0.42, '#1951fc')
      l.addColorStop(1, '#0b2cb1')
      g.fillStyle = l
    } else g.fillStyle = '#ffffff'
    g.fillRect(0, 0, W, H)
    const r = svg.getBoundingClientRect(), b = caja.getBoundingClientRect()
    g.translate(r.left - b.left, r.top - b.top)
    g.scale(r.width / vb.width, r.height / vb.height)
    g.translate(-vb.x, -vb.y)
    g.fillStyle = abajo ? '#ffffff' : '#0b2cb1'
    trazos.forEach((p) => g.fill(p, 'evenodd'))
    agua.textura(abajo ? 'b' : 'a', c)
  }
  const pintar = () => {
    agua.pintar({ a: 'a', b: 'b', y: H * nivel, t, fuerza: lim(energia), color: '#2a63ff', luz: 0.9 })
  }
  const cuadro = (ahora: number) => {
    raf = 0
    const dt = Math.min(0.05, (ahora - antes) / 1000)
    antes = ahora
    energia += (0 - energia) * (1 - Math.exp(-dt * 0.42))
    nivel += (obj - nivel) * (1 - Math.exp(-dt * 2.2))
    t += dt * lim(energia * 3.2, 0, 1)
    pintar()
    if (visible && !document.hidden && energia > 0.012) raf = requestAnimationFrame(cuadro)
  }
  const mover = (fuerza: number) => {
    if (quieto) return
    energia = Math.max(energia, fuerza)
    if (!raf && visible) {
      antes = performance.now()
      raf = requestAnimationFrame(cuadro)
    }
  }
  const medir = () => {
    const w = caja.clientWidth, h = caja.clientHeight
    if (!w || (w === W && h === H)) return
    W = w
    H = h
    agua.medir(W, H)
    escena(false)
    escena(true)
    pintar()
    agua.ver(true)
    raiz.classList.add('agua-pie')
  }
  new ResizeObserver(medir).observe(caja)
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) mover(0.55)
  }).observe(caja)
  // el agua sigue al puntero: sube donde uno la busca, sin tapar el nombre
  caja.addEventListener(
    'pointermove',
    (e) => {
      const r = caja.getBoundingClientRect()
      obj = lim(0.3 + ((e.clientY - r.top) / r.height) * 0.4, 0.34, 0.66)
      mover(lim(0.26 + Math.abs(e.movementX) * 0.012, 0, 0.7))
    },
    { passive: true },
  )
  caja.addEventListener('pointerleave', () => (obj = 0.5))
  let ultimo = scrollY
  addEventListener(
    'scroll',
    () => {
      if (visible) mover(lim(0.2 + Math.abs(scrollY - ultimo) * 0.006, 0, 0.6))
      ultimo = scrollY
    },
    { passive: true },
  )
}
