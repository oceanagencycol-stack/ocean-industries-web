/**
 * Calidad por tiers 0–3.
 *
 * Tier 0 = página estática sin WebGL (o sin WebGL2, o GPU de software). Ahorro de datos topa en tier 1.
 * Tier 1 = WebGL con lo mínimo (DPR 1, sin pasadas caras). Tier 2 = escritorio/teléfono bueno. Tier 3 = todo.
 *
 * 1. Tier inicial por pistas: WebGL2, `WEBGL_debug_renderer_info` (GPU de software → 0; bloqueadas/débiles → 1),
 *    núcleos, memoria, puntero grueso y `saveData`.
 * 2. En ejecución: buffer de 60 tiempos de cuadro. Promedio > 22 ms baja un tier; < 12 ms sube uno. Dos segundos de
 *    enfriamiento entre cambios, y anti-oscilación: nunca sube más de una vez por cada bajada reciente, y un tier
 *    que falló dos veces queda como techo.
 * 3. DPR por tier `[0, 1, 1.5, 2]`, limitado por `devicePixelRatio` y por área (`w·h·dpr² ≤ 3,7 M px`).
 * 4. `?tier=0..3` fija el tier (sin adaptación) y `?debug` enciende los paneles.
 */
export type Tier = 0 | 1 | 2 | 3

/** Qué enciende cada tier. Las demos leen de aquí; nunca preguntan "¿es móvil?". */
export interface TierFeatures {
  /** Hay experiencia WebGL (tier 0 = página estática). */
  webgl: boolean
  /** Tope de DPR del tier (antes de limitar por pantalla y área). */
  dpr: number
  /** Muestras MSAA del render target de escena (0 = sin MSAA). */
  msaa: number
  /** Pasada de revelado por congelación. */
  frost: boolean
  /** Resolución de la simulación de escarcha respecto del lienzo. */
  frostScale: number
  /** Grano de película en la pasada final. */
  grain: boolean
  /** Aberración cromática de las tarjetas. */
  aberration: boolean
  /** Desenfoque de profundidad / blur caros (las demos no los usan; quedan como interruptor del kit). */
  dof: boolean
  blur: boolean
  /** Partículas de plancton. */
  particles: number
  /** Lado del atlas de tarjetas (px). */
  atlas: number
}

export const FEATURES: Record<Tier, TierFeatures> = {
  0: { webgl: false, dpr: 0, msaa: 0, frost: false, frostScale: 0, grain: false, aberration: false, dof: false, blur: false, particles: 0, atlas: 0 },
  1: { webgl: true, dpr: 1, msaa: 0, frost: true, frostScale: 1 / 6, grain: false, aberration: false, dof: false, blur: false, particles: 700, atlas: 1024 },
  2: { webgl: true, dpr: 1.5, msaa: 4, frost: true, frostScale: 1 / 4, grain: true, aberration: true, dof: false, blur: true, particles: 1600, atlas: 2048 },
  3: { webgl: true, dpr: 2, msaa: 4, frost: true, frostScale: 1 / 3, grain: true, aberration: true, dof: true, blur: true, particles: 2600, atlas: 2048 },
}

/** Tope de píxeles del lienzo: w·h·dpr² (Continuance limita a DPR 1–1,05; Premotio y Zero usan 2). */
export const MAX_CANVAS_PIXELS = 3.7e6

/** GPUs de software: tier 0 (la experiencia correría a pocos fps en la CPU). */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|mesa offscreen/i
/** GPUs débiles o con fallos conocidos de WebGL2: tier 1. */
const WEAK = /intel\(r\) (hd )?graphics [2-5]\d{2,3}\b|intel\(r\) hd graphics$|mali-[4t]\d{2}\b|adreno \(tm\) [2-5]\d{2}\b|powervr sgx|apple a[7-9]\b|geforce (8|9|gt 1|gt 2|gt 3)\d{2}\b/i

export interface Hints {
  webgl2: boolean
  renderer: string
  software: boolean
  weak: boolean
  cores: number
  memory: number
  coarse: boolean
  saveData: boolean
}

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }

/** Lee las pistas del dispositivo. Crea un contexto WebGL2 de prueba y lo suelta enseguida. */
export function readHints(): Hints {
  const nav = navigator as Nav
  let webgl2 = false
  let renderer = ''
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: false })
    if (gl) {
      webgl2 = true
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
      // El navegador guarda pocos contextos vivos y descarta el más viejo: el de prueba se suelta ya.
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  } catch {
    webgl2 = false
  }
  return {
    webgl2,
    renderer,
    software: SOFTWARE.test(renderer),
    weak: WEAK.test(renderer),
    cores: nav.hardwareConcurrency || 4,
    memory: nav.deviceMemory || 8,
    coarse: matchMedia('(pointer: coarse)').matches,
    saveData: !!nav.connection?.saveData,
  }
}

/** Tier inicial a partir de las pistas, con las razones (para `?debug`). */
export function tierFromHints(h: Hints): { tier: Tier; reasons: string[] } {
  const reasons: string[] = []
  if (!h.webgl2) return { tier: 0, reasons: ['sin WebGL2'] }
  if (h.software) return { tier: 0, reasons: [`GPU de software (${h.renderer.slice(0, 60)})`] }
  let tier: Tier = 3
  const cap = (t: Tier, why: string) => {
    if (t < tier) {
      tier = t
      reasons.push(why)
    }
  }
  if (h.saveData) cap(1, 'ahorro de datos')
  if (h.weak) cap(1, `GPU débil (${h.renderer.slice(0, 60)})`)
  if (h.memory <= 2) cap(1, `memoria ${h.memory} GB`)
  if (h.cores <= 2) cap(1, `${h.cores} núcleos`)
  if (h.memory <= 4) cap(2, `memoria ${h.memory} GB`)
  if (h.cores <= 4) cap(2, `${h.cores} núcleos`)
  if (h.coarse) cap(2, 'puntero grueso (táctil)')
  if (!reasons.length) reasons.push('pistas de escritorio capaz')
  return { tier, reasons }
}

type Listener = (tier: Tier, prev: Tier, reason: string) => void

/** Parámetros de la adaptación en ejecución. */
const SAMPLES = 60
const SLOW_MS = 22
const FAST_MS = 12
const COOLDOWN_S = 2
/** Ventana en la que una bajada cuenta como "reciente" (s). */
const RECENT_S = 30

export class Quality {
  tier: Tier
  /** Tier fijado por URL: no se adapta. */
  readonly forced: boolean
  readonly debug: boolean
  readonly reasons: string[]
  readonly hints: Hints | null

  private times = new Float32Array(SAMPLES)
  private count = 0
  private head = 0
  private lastChange = -Infinity
  private lastDown = -Infinity
  private upsSinceDown = 0
  private failures = [0, 0, 0, 0]
  private ceiling: Tier = 3
  private listeners = new Set<Listener>()

  constructor(opts: { search?: string; hints?: Hints | null } = {}) {
    const q = new URLSearchParams(opts.search ?? location.search)
    this.debug = q.has('debug')
    const forced = q.get('tier')
    if (forced !== null && /^[0-3]$/.test(forced)) {
      this.tier = Number(forced) as Tier
      this.forced = true
      this.hints = null
      this.reasons = [`?tier=${forced}`]
      return
    }
    this.forced = false
    this.hints = opts.hints ?? readHints()
    const { tier, reasons } = tierFromHints(this.hints)
    this.tier = tier
    this.reasons = reasons
  }

  get features(): TierFeatures {
    return FEATURES[this.tier]
  }

  /** DPR para un lienzo de w×h px CSS: tope del tier, del dispositivo y del área. */
  dpr(w: number, h: number): number {
    const byTier = FEATURES[this.tier].dpr
    if (!byTier) return 0
    const byArea = Math.sqrt(MAX_CANVAS_PIXELS / Math.max(1, w * h))
    return Math.max(0.5, Math.min(byTier, window.devicePixelRatio || 1, byArea))
  }

  on(fn: Listener): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  /** Fija el tier a mano (p. ej. desde el HUD). */
  set(tier: Tier, reason = 'manual', now = performance.now() / 1000): void {
    if (tier === this.tier) return
    const prev = this.tier
    this.tier = tier
    this.lastChange = now
    this.count = 0
    this.head = 0
    for (const fn of this.listeners) fn(tier, prev, reason)
  }

  /** Registra el tiempo de un cuadro (ms). `now` en segundos. */
  sample(frameMs: number, now = performance.now() / 1000): void {
    if (this.tier === 0) return
    this.times[this.head] = frameMs
    this.head = (this.head + 1) % SAMPLES
    if (this.count < SAMPLES) {
      this.count++
      return
    }
    // Con el tier fijado por URL se mide (para el HUD) pero no se adapta.
    if (this.forced || now - this.lastChange < COOLDOWN_S) return
    let sum = 0
    for (let i = 0; i < SAMPLES; i++) sum += this.times[i]
    const avg = sum / SAMPLES
    // En ejecución nunca baja a 0: pasar a la página estática a mitad de la experiencia sería un corte brusco.
    if (avg > SLOW_MS && this.tier > 1) {
      const from = this.tier
      this.failures[from]++
      if (this.failures[from] >= 2) this.ceiling = Math.min(this.ceiling, from - 1) as Tier
      this.lastDown = now
      this.upsSinceDown = 0
      this.set((from - 1) as Tier, `promedio ${avg.toFixed(1)} ms > ${SLOW_MS}`, now)
    } else if (avg < FAST_MS && this.tier < this.ceiling) {
      const recentDown = now - this.lastDown < RECENT_S
      // Anti-oscilación: una sola subida por cada bajada reciente.
      if (recentDown && this.upsSinceDown >= 1) return
      this.upsSinceDown++
      this.set((this.tier + 1) as Tier, `promedio ${avg.toFixed(1)} ms < ${FAST_MS}`, now)
    }
  }

  /** Promedio y p95 de la ventana actual (para el HUD de rendimiento). */
  stats(): { avg: number; p95: number; n: number } {
    const n = Math.min(this.count, SAMPLES)
    if (!n) return { avg: 0, p95: 0, n }
    const arr = Array.from(this.times.subarray(0, n)).sort((a, b) => a - b)
    const avg = arr.reduce((s, x) => s + x, 0) / n
    return { avg, p95: arr[Math.min(n - 1, Math.floor(n * 0.95))], n }
  }
}
