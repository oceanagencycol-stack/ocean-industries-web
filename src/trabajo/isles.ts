/**
 * El archipiélago (/trabajo): las siete islas. Cada isla es un sistema de OCEAN en producción (comprobado en vivo el
 * 7-dic-2026). El texto vive en trabajo.html (trilingüe, legible sin JavaScript); aquí solo la geografía del mundo 3D,
 * las capturas y las coordenadas reales del lugar.
 *
 * Mundo: X hacia el este, Z hacia el sur, Y hacia arriba. Dos costas: el Pacífico colombiano (suroeste) y Miami
 * (noreste), con el canal en medio. El recorrido va en orden: Colombia → el cruce → Miami.
 */
export interface Isle {
  id: string
  /** centro en el mundo */
  x: number
  z: number
  /** radio base de la isla y altura de la cumbre */
  r: number
  h: number
  /** semilla de la forma (cada isla tiene su costa) */
  seed: number
  /** lado del panel de texto en el computador: la isla queda al otro lado */
  side: 'l' | 'r'
  /** capturas: escritorio y teléfono (public/trabajo/) */
  shot: string
  tel: string
  /** coordenadas del lugar, para la carta y el visor */
  lat: string
  lon: string
  /** v16 · el archipiélago de luces: el lugar real (grados, nivel ciudad) y hacia dónde mira la cámara al llegar
   *  (rumbo en grados desde el norte) */
  geo: [number, number]
  heading: number
}

export const ISLES: Isle[] = [
  { id: 'metiq', x: -62, z: 40, r: 11, h: 7.5, seed: 1.3, side: 'l', shot: 'metiq', tel: 'metiq', lat: '3,45° N', lon: '76,53° O', geo: [3.45, -76.53], heading: 20 },
  { id: 'naidiko', x: -86, z: 14, r: 10, h: 6.2, seed: 2.7, side: 'r', shot: 'naidiko', tel: 'naidiko', lat: '2,57° N', lon: '77,89° O', geo: [2.57, -77.89], heading: 250 },
  { id: 'arroyo', x: -54, z: -6, r: 9.5, h: 6.6, seed: 4.1, side: 'l', shot: 'arroyo', tel: 'arroyo', lat: '3,88° N', lon: '77,03° O', geo: [3.88, -77.03], heading: 35 },
  { id: 'pleamar', x: 16, z: -36, r: 10, h: 6.4, seed: 5.9, side: 'r', shot: 'pleamar', tel: 'pleamar', lat: '25,76° N', lon: '80,19° O', geo: [25.76, -80.19], heading: 290 },
  { id: 'supermachi', x: 44, z: -52, r: 11.5, h: 8, seed: 7.2, side: 'l', shot: 'supermachi', tel: 'supermachimenu', lat: '25,77° N', lon: '80,33° O', geo: [25.77, -80.33], heading: 235 },
  { id: 'sancho', x: 20, z: -74, r: 9.5, h: 6, seed: 8.8, side: 'r', shot: 'sancho', tel: 'sancho', lat: '25,76° N', lon: '80,40° O', geo: [25.76, -80.4], heading: 175 },
  { id: 'outstanding', x: 58, z: -92, r: 12, h: 8.5, seed: 9.6, side: 'l', shot: 'outstanding', tel: 'outstanding', lat: '25,45° N', lon: '80,48° O', geo: [25.45, -80.48], heading: 120 },
]

/**
 * Las paradas del recorrido, en el orden de las secciones de la página: la entrada, las tres islas del Pacífico, el
 * cruce, las cuatro de Miami y la vista de todo el archipiélago. Una isla = su índice en ISLES.
 */
export type Stop = { kind: 'intro' } | { kind: 'isle'; i: number } | { kind: 'cross' } | { kind: 'end' }

export const STOPS: Stop[] = [
  { kind: 'intro' },
  { kind: 'isle', i: 0 },
  { kind: 'isle', i: 1 },
  { kind: 'isle', i: 2 },
  { kind: 'cross' },
  { kind: 'isle', i: 3 },
  { kind: 'isle', i: 4 },
  { kind: 'isle', i: 5 },
  { kind: 'isle', i: 6 },
  { kind: 'end' },
]
