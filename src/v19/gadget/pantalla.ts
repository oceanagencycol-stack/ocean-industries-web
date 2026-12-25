/**
 * La pantalla redonda del Ocean Gadget, dibujada en un lienzo.
 * El fondo es negro puro porque se suma (mix-blend-mode: screen) sobre el vidrio del render: lo negro deja ver sus reflejos.
 * `texto` y `boton` van de 0 a 1 y separan la parte que sale en la película (la orbe y los iconos) de la que se puede tocar.
 */
import type { Mission } from '../../pilotos/c/gadget-demo'

export const LADO = 932
const C = LADO / 2
export const MISIONES: Mission[] = ['home', 'quote', 'voice', 'nfc', 'memory']
/** los iconos van en un arco, de izquierda a derecha, por encima de la orbe */
const RADIO = 372
const PASO = 33
export const ICONOS = MISIONES.map((m, i) => {
  const a = ((-90 + (i - 2) * PASO) * Math.PI) / 180
  return { m, a, x: C + RADIO * Math.cos(a), y: C + RADIO * Math.sin(a) }
})
export const TINTA: Record<Mission, [number, number, number]> = {
  home: [86, 214, 236],
  quote: [178, 146, 255],
  voice: [92, 134, 255],
  nfc: [96, 226, 176],
  memory: [255, 158, 118],
}
const TRAZOS: Record<Mission, string> = {
  home: 'M4.5 4.5h5v5h-5zM14.5 4.5h5v5h-5zM4.5 14.5h5v5h-5zM14.5 14.5h5v5h-5z',
  quote: 'M6.5 3.5h7.5l4 4v13H6.5zM14 3.5v4h4M9.5 12h5.5M9.5 16h5.5',
  voice: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.8 11.2a6.2 6.2 0 0 0 12.4 0M12 17.4V21',
  nfc: 'M6 8.2a6.6 6.6 0 0 1 0 7.6M10.2 5.6a11 11 0 0 1 0 12.8M14.4 3.2a15.6 15.6 0 0 1 0 17.6',
  memory: 'M4.5 6h15v14h-15zM4.5 10.5h15M8.5 3.5V8M15.5 3.5V8',
}
const pistas = {} as Record<Mission, Path2D>
const trazo = (m: Mission) => (pistas[m] ??= new Path2D(TRAZOS[m]))

export interface Cuadro {
  mision: Mission
  /** color de la orbe, ya mezclado al pasar de una misión a otra */
  tinta: [number, number, number]
  /** dónde va el foco de los iconos (índice con decimales) */
  foco: number
  titulo: string
  lineas: string[]
  estado: string
  botones: { id: string; texto: string; flojo?: boolean }[]
  /** avance de los pasos: 0 a 1; -1 si no ha empezado */
  avance: number
  pasos: number
  /** energía de la orbe: 0 en reposo, 1 hablando */
  pulso: number
  texto: number
  boton: number
  pulsado?: string
}
const rgba = (c: readonly number[], a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`

function orbe(c: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, col: [number, number, number], pulso: number) {
  c.save()
  c.translate(x, y)
  c.globalCompositeOperation = 'lighter'
  const late = 1 + Math.sin(t * 1.6) * 0.018 + pulso * Math.sin(t * 9) * 0.035
  // halo
  let g = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 2.15)
  g.addColorStop(0, rgba(col, 0.34 + pulso * 0.16))
  g.addColorStop(0.35, rgba(col, 0.1))
  g.addColorStop(1, rgba(col, 0))
  c.fillStyle = g
  c.beginPath()
  c.arc(0, 0, r * 2.15, 0, 7)
  c.fill()
  // dos velos de color que giran: azul de la marca y violeta
  const velos: [readonly number[], number, number][] = [
    [col, 0.55, 0],
    [[150, 96, 255], 0.5, 2.3],
    [[25, 81, 252], 0.75, 4.4],
  ]
  for (const [k, a, f] of velos) {
    const q = t * 0.55 + f
    const dx = Math.cos(q) * r * 0.17
    const dy = Math.sin(q * 1.17) * r * 0.13
    g = c.createRadialGradient(dx, dy, r * 0.55, dx, dy, r * 1.13 * late)
    g.addColorStop(0, rgba(k, a * 0.55))
    g.addColorStop(0.72, rgba(k, a))
    g.addColorStop(1, rgba(k, 0))
    c.fillStyle = g
    c.beginPath()
    c.arc(dx, dy, r * 1.13 * late, 0, 7)
    c.fill()
  }
  // núcleo de luz
  g = c.createRadialGradient(-r * 0.14, -r * 0.2, 0, 0, 0, r * 0.98 * late)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.5, 'rgba(250,252,255,.96)')
  g.addColorStop(0.78, 'rgba(226,238,255,.62)')
  g.addColorStop(1, 'rgba(200,222,255,0)')
  c.fillStyle = g
  c.beginPath()
  c.arc(0, 0, r * late, 0, 7)
  c.fill()
  // la voz: tres ondas alrededor
  if (pulso > 0.02) {
    for (let k = 0; k < 3; k++) {
      c.strokeStyle = rgba(k === 1 ? [255, 255, 255] : col, (0.5 - k * 0.13) * pulso)
      c.lineWidth = 3.2 - k * 0.7
      c.beginPath()
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2
        const on = Math.sin(a * 5 + t * 5.2 + k) * Math.sin(a * 3 - t * 3.1 + k * 2)
        const rr = r * (1.26 + k * 0.13) + on * r * 0.13 * pulso
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr)
      }
      c.stroke()
    }
  }
  c.restore()
}

/** parte un texto en renglones que caben */
export function renglones(c: CanvasRenderingContext2D, s: string, ancho: number, zh: boolean): string[] {
  const out: string[] = []
  let l = ''
  for (const w of zh ? Array.from(s) : s.split(' ')) {
    const n = zh ? l + w : (l + ' ' + w).trim()
    if (l && c.measureText(n).width > ancho) {
      out.push(l)
      l = w.trim()
    } else l = n
  }
  if (l) out.push(l)
  return out
}

export const cajaBotones = (n: number) => {
  const h = 84
  const w = n > 1 ? 226 : 316
  const hueco = 18
  const x0 = C - (n * w + (n - 1) * hueco) / 2
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + hueco), y: 704, w, h }))
}

export function dibujar(c: CanvasRenderingContext2D, q: Cuadro, t: number, familia: string, zh: boolean) {
  c.setTransform(c.canvas.width / LADO, 0, 0, c.canvas.height / LADO, 0, 0)
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = '#000'
  c.fillRect(0, 0, LADO, LADO)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  // el borde: una línea fina y el avance de los pasos
  c.lineWidth = 2
  c.strokeStyle = 'rgba(255,255,255,.13)'
  c.beginPath()
  c.arc(C, C, 455, 0, 7)
  c.stroke()
  if (q.avance >= 0 && q.texto > 0) {
    const a0 = Math.PI * 0.5 + 0.62
    const total = Math.PI * 2 - 1.24
    c.globalAlpha = q.texto
    c.lineWidth = 7
    c.strokeStyle = rgba(q.tinta, 0.95)
    c.shadowColor = rgba(q.tinta, 0.9)
    c.shadowBlur = 22
    c.beginPath()
    c.arc(C, C, 455, a0, a0 + total * Math.max(0.004, Math.min(1, q.avance)))
    c.stroke()
    c.shadowBlur = 0
    c.globalAlpha = 1
  }
  // marcas entre iconos
  c.strokeStyle = 'rgba(255,255,255,.3)'
  c.lineWidth = 3
  for (let i = 0; i < 4; i++) {
    const a = ((-90 + (i - 1.5) * PASO) * Math.PI) / 180
    c.beginPath()
    c.moveTo(C + 364 * Math.cos(a), C + 364 * Math.sin(a))
    c.lineTo(C + 382 * Math.cos(a), C + 382 * Math.sin(a))
    c.stroke()
  }
  // el foco que corre bajo los iconos
  {
    const a = ((-90 + (q.foco - 2) * PASO) * Math.PI) / 180
    const x = C + RADIO * Math.cos(a)
    const y = C + RADIO * Math.sin(a)
    const g = c.createRadialGradient(x, y, 0, x, y, 74)
    g.addColorStop(0, rgba(q.tinta, 0.42))
    g.addColorStop(0.55, rgba(q.tinta, 0.13))
    g.addColorStop(1, rgba(q.tinta, 0))
    c.fillStyle = g
    c.beginPath()
    c.arc(x, y, 74, 0, 7)
    c.fill()
  }
  ICONOS.forEach(({ m, x, y }, i) => {
    const cerca = Math.max(0, 1 - Math.abs(q.foco - i))
    c.save()
    c.translate(x, y)
    const k = 2.15 + cerca * 0.35
    c.scale(k, k)
    c.translate(-12, -12)
    c.lineWidth = 1.55
    c.strokeStyle = `rgba(255,255,255,${0.62 + cerca * 0.38})`
    c.stroke(trazo(m))
    c.restore()
  })
  orbe(c, C, 356, 92, t, q.tinta, q.pulso)
  if (q.texto > 0) {
    c.textAlign = 'center'
    c.textBaseline = 'alphabetic'
    c.globalAlpha = q.texto
    c.fillStyle = '#fff'
    let cuerpo = 50
    c.font = `600 ${cuerpo}px ${familia}`
    const w = c.measureText(q.titulo).width
    if (w > 640) c.font = `600 ${(cuerpo = Math.floor((cuerpo * 640) / w))}px ${familia}`
    c.fillText(q.titulo, C, 556)
    c.fillStyle = rgba([205, 217, 230], 1)
    c.font = `400 30px ${familia}`
    const ls = q.lineas.flatMap((l) => renglones(c, l, 640, zh)).slice(0, 2)
    ls.forEach((l, i) => c.fillText(l, C, 604 + i * 39))
    c.globalAlpha = q.texto * 0.9
    c.fillStyle = rgba(q.tinta, 1)
    c.font = `500 25px ${familia}`
    c.fillText(q.estado, C, 838)
    c.globalAlpha = 1
  }
  if (q.boton > 0) {
    cajaBotones(q.botones.length).forEach((b, i) => {
      const d = q.botones[i]
      const hun = q.pulsado === d.id ? 0.965 : 1
      c.save()
      c.globalAlpha = q.boton
      c.translate(b.x + b.w / 2, b.y + b.h / 2)
      c.scale(hun, hun)
      c.beginPath()
      c.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, b.h / 2)
      if (d.flojo) {
        c.fillStyle = 'rgba(255,255,255,.10)'
        c.fill()
        c.strokeStyle = 'rgba(255,255,255,.4)'
        c.lineWidth = 2
        c.stroke()
        c.fillStyle = '#fff'
      } else {
        c.shadowColor = rgba(q.tinta, 0.75)
        c.shadowBlur = 34
        c.fillStyle = rgba(q.tinta.map((v) => v + (255 - v) * 0.42), 1)
        c.fill()
        c.shadowBlur = 0
        c.fillStyle = '#04070c'
      }
      let s = 31
      c.font = `600 ${s}px ${familia}`
      const w = c.measureText(d.texto).width
      if (w > b.w - 44) c.font = `600 ${(s = Math.floor((s * (b.w - 44)) / w))}px ${familia}`
      c.fillText(d.texto, 0, s * 0.36)
      c.restore()
    })
  }
}

/** qué hay bajo el dedo: un icono, un botón o la orbe */
export function toque(x: number, y: number, botones: Cuadro['botones']): { tipo: 'mision'; m: Mission } | { tipo: 'boton'; id: string } | { tipo: 'orbe' } | null {
  if (Math.hypot(x - C, y - C) > C) return null
  const i = cajaBotones(botones.length).findIndex((b) => x >= b.x - 8 && x <= b.x + b.w + 8 && y >= b.y - 14 && y <= b.y + b.h + 14)
  if (i >= 0) return { tipo: 'boton', id: botones[i].id }
  const ic = ICONOS.find((k) => Math.hypot(x - k.x, y - k.y) < 84)
  if (ic) return { tipo: 'mision', m: ic.m }
  return Math.hypot(x - C, y - 356) < 150 ? { tipo: 'orbe' } : null
}
