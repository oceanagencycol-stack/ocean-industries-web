/**
 * El guion técnico de la película: todo en «unidades de toma» (u). La toma i va de u = i a u = i + 1; los cortes en
 * segundos los da film.json (sale de tools/v6-film.py). Así se puede volver a montar la película sin tocar el relato.
 *
 * v7 (28-nov): ocho tomas reales con una sola nave y un solo atardecer (tools/v7-film.py).
 *   S0 órbita (2 s quietos) → reentrada         S4 se hunde nivelada (la cámara pasa bajo el agua en u ≈ 4,44)
 *   S1 reentrada → planeo sobre nubes doradas   S5 bajo el agua: rayos y cardumen
 *   S2 a través de las nubes → sobre el océano  S6 al abismo
 *   S3 planeo → roza el agua (u ≈ 3,6)          S7 abismo → la losa; 3,9 s quietos: la marca se graba
 */
import type { Look } from './stage'

export type Key<T> = [u: number, v: T]

/** gradación por momento: la noche, el cielo de tormenta, el agua, el abismo; nunca se lava a blanco */
export const LOOKS: Key<Look>[] = [
  [0.0, { exposure: 1.0, contrast: 1.08, saturation: 0.95, tint: [1, 1, 1.02], vignette: 0.62, grain: 0.045, fade: 0 }],
  [1.0, { exposure: 0.98, contrast: 1.1, saturation: 0.92, tint: [1.01, 1, 1], vignette: 0.55, grain: 0.045, fade: 0 }],
  [2.0, { exposure: 1.0, contrast: 1.08, saturation: 0.95, tint: [1.02, 1, 0.98], vignette: 0.5, grain: 0.04, fade: 0 }],
  [3.0, { exposure: 0.98, contrast: 1.1, saturation: 0.95, tint: [1.02, 1, 0.98], vignette: 0.55, grain: 0.045, fade: 0 }],
  [4.4, { exposure: 1.0, contrast: 1.1, saturation: 0.92, tint: [1, 1, 1.01], vignette: 0.55, grain: 0.045, fade: 0 }],
  [4.6, { exposure: 1.0, contrast: 1.1, saturation: 0.88, tint: [0.94, 1, 1.05], vignette: 0.55, grain: 0.045, fade: 0 }],
  [5.6, { exposure: 1.0, contrast: 1.1, saturation: 0.88, tint: [0.93, 1, 1.06], vignette: 0.52, grain: 0.045, fade: 0 }],
  [6.6, { exposure: 0.9, contrast: 1.18, saturation: 0.85, tint: [0.92, 0.99, 1.08], vignette: 0.72, grain: 0.055, fade: 0 }],
  [7.4, { exposure: 0.96, contrast: 1.14, saturation: 0.88, tint: [0.94, 1, 1.06], vignette: 0.62, grain: 0.05, fade: 0 }],
  [8.0, { exposure: 0.93, contrast: 1.14, saturation: 0.88, tint: [0.94, 1, 1.06], vignette: 0.68, grain: 0.05, fade: 0 }],
]

/** el medio que atraviesa la cámara (estrellas, aire, agua, nieve) */
export const MEDIA: Key<[number, number, number, number]>[] = [
  [0.0, [1, 0, 0, 0]],
  [0.95, [1, 0, 0, 0]],
  [1.3, [0, 0.5, 0, 0]],
  [4.38, [0, 0.35, 0, 0]],
  [4.5, [0, 0, 1, 0]],
  [8.0, [0, 0, 1, 0]],
]

/** destellos de cruce: [centro u, ancho u, intensidad] */
export const FLASHES: [number, number, number][] = [
  [0.92, 0.08, 0.12], // el plasma de la reentrada
  [3.6, 0.05, 0.28], // el vientre toca el agua
  [4.44, 0.04, 0.4], // la cámara entra al agua
]

/** el foco del encuadre (coordenadas del video, 0–1): lo que tiene que quedar en pantalla en el teléfono */
export const FOCUS: Key<[number, number]>[] = [
  [0.0, [0.6, 0.45]],
  [1.0, [0.55, 0.42]],
  [2.0, [0.55, 0.45]],
  [3.0, [0.57, 0.5]],
  [4.0, [0.52, 0.6]],
  [5.0, [0.58, 0.62]],
  [6.0, [0.55, 0.6]],
  [7.0, [0.6, 0.5]],
  [7.6, [0.38, 0.45]],
  [8.0, [0.315, 0.42]], // la losa al centro (en el teléfono, el grabado entero)
]

/** altitud en metros (negativa: profundidad). No es un dato: es la lectura del instrumento de la película. */
export const ALT: Key<number>[] = [
  [0.0, 420000],
  [0.6, 400000],
  [1.0, 120000],
  [1.6, 30000],
  [2.0, 11000],
  [2.6, 4500],
  [3.0, 900],
  [3.55, 4],
  [3.6, 0],
  [4.44, 0],
  [4.6, -6],
  [5.0, -20],
  [6.0, -90],
  [6.6, -900],
  [7.0, -2400],
  [7.6, -3900],
  [8.0, -4120],
]

export interface Callout {
  id: string
  /** desde, hasta (u): entra y sale con un fundido corto */
  from: number
  to: number
  /** trayectoria del sujeto en coordenadas del video */
  path: Key<[number, number]>[]
  side?: 'left' | 'right'
  ang?: number
  len?: number
  /** solo en pantallas anchas */
  wide?: boolean
}

export const CALLOUTS: Callout[] = [
  { id: 'luces', from: 0.06, to: 0.44, path: [[0, [0.26, 0.8]], [0.45, [0.29, 0.78]]], ang: -36, len: 80 },
  { id: 'sub-a', from: 6.62, to: 6.92, path: [[6.62, [0.42, 0.5]], [6.92, [0.4, 0.5]]], side: 'left', ang: 212, len: 80, wide: true },
  { id: 'sub-b', from: 6.62, to: 6.92, path: [[6.62, [0.78, 0.47]], [6.92, [0.8, 0.47]]], ang: -24, len: 110 },
]

/** la línea de agua (y del video): la entrada al mar (se mide en la toma S4) */
export const WATERLINE: Key<number>[] = [
  [4.41, 0.85],
  [4.44, 0.6],
  [4.47, 0.35],
  [4.5, 0.18],
  [4.53, 0.12],
  [4.6, 0.09],
  [5.0, 0.09],
]

/** la línea de agua en el máster vertical (9:16) */
export const WATERLINE_V: Key<number>[] = [
  [4.3, 0.95],
  [4.35, 0.66],
  [4.44, 0.41],
  [4.51, 0.33],
  [4.61, 0.27],
  [5.0, 0.27],
  [5.2, 0.2],
  [5.5, 0.12],
]

/** la losa de la roca en el último cuadro del máster vertical (9:16) */
/** La losa del máster vertical (v89 9:16), medida en su último cuadro 1080×1920 */
export const ROCA_V: { u0: number; u1: number; x0: number; y0: number; x1: number; y1: number; q?: [number, number][] } = {
  u0: 7.64, u1: 7.97, x0: 0.1, y0: 0.216, x1: 0.9, y1: 0.456,
  q: [[0.0963, 0.2156], [0.9037, 0.2208], [0.898, 0.453], [0.1056, 0.456]],
}

/** la cara lisa de la roca del fondo en el último cuadro (coordenadas del video) y cuándo se graba la marca */
/** La losa del último cuadro (t89): caja (x0,y0)–(x1,y1) y, para la perspectiva, sus cuatro esquinas medidas
 *  (arriba izq., arriba der., abajo der., abajo izq.) en coordenadas del video 1920×1068. */
export const ROCA: { u0: number; u1: number; x0: number; y0: number; x1: number; y1: number; q?: [number, number][] } = {
  u0: 7.64, u1: 7.97, x0: 0.135, y0: 0.215, x1: 0.49, y1: 0.56,
  q: [[0.1177, 0.1826], [0.5026, 0.2294], [0.5052, 0.5543], [0.1302, 0.6086]],
}

// ---------- interpolación (sin asignar memoria en el loop) ----------
const ease = (x: number) => x * x * (3 - 2 * x)

const span: [number, number, number] = [0, 0, 0]
function seg<T>(keys: Key<T>[], u: number) {

  const n = keys.length - 1

  if (n === 0) {
    span[0] = span[1] = span[2] = 0
    return span
  }
  let i = 0
  while (i < n - 1 && keys[i + 1][0] < u) i++
  const a = keys[i][0], b = keys[i + 1][0]
  span[0] = i
  span[1] = i + 1
  span[2] = ease(Math.max(0, Math.min(1, (u - a) / (b - a))))
  return span
}

export function num(keys: Key<number>[], u: number): number {
  const [i, j, t] = seg(keys, u)
  return keys[i][1] + (keys[j][1] - keys[i][1]) * t
}

export function vec<N extends number[]>(keys: Key<N>[], u: number, out: N): N {
  const [i, j, t] = seg(keys, u)
  const A = keys[i][1], B = keys[j][1]
  for (let k = 0; k < out.length; k++) out[k] = A[k] + (B[k] - A[k]) * t
  return out
}

export function look(u: number, out: Look): Look {
  const [i, j, t] = seg(LOOKS, u)
  const A = LOOKS[i][1], B = LOOKS[j][1]
  out.exposure = A.exposure + (B.exposure - A.exposure) * t
  out.contrast = A.contrast + (B.contrast - A.contrast) * t
  out.saturation = A.saturation + (B.saturation - A.saturation) * t
  out.vignette = A.vignette + (B.vignette - A.vignette) * t
  out.grain = A.grain + (B.grain - A.grain) * t
  out.fade = A.fade + (B.fade - A.fade) * t
  for (let k = 0; k < 3; k++) out.tint[k] = A.tint[k] + (B.tint[k] - A.tint[k]) * t
  return out
}

export function flash(u: number): number {
  let f = 0
  for (const [c, w, k] of FLASHES) {
    const d = (u - c) / w
    f += k * Math.exp(-d * d)
  }
  return f
}

/** la lectura del instrumento: km arriba de 10 km, m abajo; con el signo tipográfico de menos */
export function formatAlt(m: number, lang: string): string {
  const sep = lang === 'en' ? ',' : '.'

  if (m >= 10000) return `${group(m / 1000, sep)} km`
  if (Math.abs(m) < 0.5) return '0 m'
  return `${m < 0 ? '−' : ''}${group(Math.abs(m), sep)} m`
}

function group(n: number, sep: string) {
  const v = Math.round(n)
  return v < 1000 ? String(v) : Math.floor(v / 1000) + sep + String(v % 1000).padStart(3, '0')
}
