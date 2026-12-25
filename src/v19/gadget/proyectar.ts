/** De un cuadrado a las cuatro esquinas de la pantalla en la foto, y al revés (para saber qué se tocó). */
export type Punto = readonly [number, number]
export type M3 = [number, number, number, number, number, number, number, number, number]

/** del cuadrado de lado `lado` (arriba izquierda, arriba derecha, abajo derecha, abajo izquierda) a `q` */
export function proyeccion(q: readonly Punto[], lado: number): M3 {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3
  const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3
  const det = dx1 * dy2 - dx2 * dy1 || 1e-9
  const g = (sx * dy2 - dx2 * sy) / det
  const h = (dx1 * sy - sx * dy1) / det
  return [(x1 - x0 + g * x1) / lado, (x3 - x0 + h * x3) / lado, x0, (y1 - y0 + g * y1) / lado, (y3 - y0 + h * y3) / lado, y0, g / lado, h / lado, 1]
}
/** adónde va a dar en la foto un punto del cuadrado */
export const llevar = ([a, b, c, d, e, f, g, h, i]: M3, [u, v]: Punto): Punto => {
  const w = g * u + h * v + i || 1e-9
  return [(a * u + b * v + c) / w, (d * u + e * v + f) / w]
}
export const css3d = (m: M3) => `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, 1].map((v) => +v.toFixed(9)).join()})`
/** el punto del cuadrado que cae en (x, y) */
export function deVuelta(m: M3, x: number, y: number): Punto {
  const [a, b, c, d, e, f, g, h, i] = m
  const A = e * i - f * h, B = c * h - b * i, C = b * f - c * e
  const D = f * g - d * i, E = a * i - c * g, F = c * d - a * f
  const G = d * h - e * g, H = b * g - a * h, I = a * e - b * d
  const w = G * x + H * y + I || 1e-9
  return [(A * x + B * y + C) / w, (D * x + E * y + F) / w]
}
