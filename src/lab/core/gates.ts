/**
 * Puertas: momentos en que la experiencia pide un gesto para seguir.
 *
 * circleGate — dibujar un círculo. El trazo se acepta si:
 *   1. la suma del ángulo con signo alrededor del centroide supera 5,76 rad (~330°: una vuelta casi completa),
 *   2. el coeficiente de variación del radio (desv/media) es < 0,35 (redondo, no un garabato),
 *   3. la distancia entre inicio y fin es menor que el radio medio (cerrado).
 *   Devuelve el centroide y el radio: son la semilla del efecto (la escarcha nace donde se dibujó).
 *
 * holdGate — mantener pulsado. El aviso aparece cuando el segmento llega a 0,6; mantener 1,4 s completa. Alternativas:
 *   Espacio/Enter sostenido, y el botón accesible (una activación sin puntero, como la de un lector de pantalla,
 *   completa de una vez: mantener no puede ser la única forma de pasar).
 *
 * `evaluateCircle` es puro (sin DOM): lo prueba `tools/test-gates.mjs` en Node.
 */
export interface Point {
  x: number
  y: number
}

export type CircleReason = 'ok' | 'pocos-puntos' | 'pequeno' | 'angulo' | 'irregular' | 'abierto'

export interface CircleVerdict {
  ok: boolean
  reason: CircleReason
  /** Suma del ángulo con signo (rad). Positiva = sentido de las agujas en pantalla (y hacia abajo). */
  angle: number
  /** Coeficiente de variación del radio. */
  cv: number
  /** Distancia inicio–fin (px). */
  gap: number
  /** Radio medio (px). */
  radius: number
  centroid: Point
}

export const CIRCLE = {
  minAngle: 5.76,
  maxCv: 0.35,
  minPoints: 12,
  /** Un círculo diminuto es un toque, no un gesto. */
  minRadius: 24,
} as const

/** Juzga un trazo. */
export function evaluateCircle(points: readonly Point[], opts: typeof CIRCLE = CIRCLE): CircleVerdict {
  const n = points.length
  const empty: CircleVerdict = { ok: false, reason: 'pocos-puntos', angle: 0, cv: 1, gap: 0, radius: 0, centroid: { x: 0, y: 0 } }
  if (n < opts.minPoints) return empty
  let cx = 0
  let cy = 0
  for (const p of points) {
    cx += p.x
    cy += p.y
  }
  cx /= n
  cy /= n
  // Radio medio y desviación.
  let sum = 0
  const radii = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    radii[i] = Math.hypot(points[i].x - cx, points[i].y - cy)
    sum += radii[i]
  }
  const mean = sum / n
  let varSum = 0
  for (let i = 0; i < n; i++) varSum += (radii[i] - mean) ** 2
  const cv = mean > 0 ? Math.sqrt(varSum / n) / mean : 1
  // Ángulo con signo acumulado, con cada paso desenvuelto a (-π, π].
  let angle = 0
  let prev = Math.atan2(points[0].y - cy, points[0].x - cx)
  for (let i = 1; i < n; i++) {
    const a = Math.atan2(points[i].y - cy, points[i].x - cx)
    let d = a - prev
    if (d > Math.PI) d -= 2 * Math.PI
    else if (d <= -Math.PI) d += 2 * Math.PI
    angle += d
    prev = a
  }
  const gap = Math.hypot(points[n - 1].x - points[0].x, points[n - 1].y - points[0].y)
  const base = { angle, cv, gap, radius: mean, centroid: { x: cx, y: cy } }
  if (mean < opts.minRadius) return { ok: false, reason: 'pequeno', ...base }
  if (Math.abs(angle) <= opts.minAngle) return { ok: false, reason: 'angulo', ...base }
  if (cv >= opts.maxCv) return { ok: false, reason: 'irregular', ...base }
  if (gap >= mean) return { ok: false, reason: 'abierto', ...base }
  return { ok: true, reason: 'ok', ...base }
}

/* ------------------------------------------------------------------ */
/*  circleGate (DOM)                                                   */
/* ------------------------------------------------------------------ */

export interface CircleGateOptions {
  /** Superficie donde se dibuja (recibe los pointer events). */
  surface: HTMLElement
  /** Cada punto nuevo del trazo (para dibujarlo). */
  onMove?(points: readonly Point[]): void
  onAccept(verdict: CircleVerdict, points: readonly Point[]): void
  onReject?(verdict: CircleVerdict, points: readonly Point[]): void
  /** Distancia mínima entre muestras (px CSS). */
  minStep?: number
}

export interface CircleGate {
  enable(): void
  disable(): void
  destroy(): void
}

export function circleGate(opts: CircleGateOptions): CircleGate {
  const { surface } = opts
  const minStep = opts.minStep ?? 3
  let points: Point[] = []
  let active: number | null = null
  let enabled = true

  const local = (e: PointerEvent): Point => {
    const r = surface.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const down = (e: PointerEvent) => {
    if (!enabled || active !== null || e.button > 0) return
    // No robar el gesto a los controles que viven encima de la superficie.
    if ((e.target as HTMLElement).closest('button, a')) return
    active = e.pointerId
    surface.setPointerCapture(e.pointerId)
    points = [local(e)]
    opts.onMove?.(points)
  }
  const move = (e: PointerEvent) => {
    if (e.pointerId !== active) return
    // Eventos fusionados: trazos más fieles en pantallas de 120 Hz y punteros rápidos.
    const list = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e]
    for (const ev of list.length ? list : [e]) {
      const p = local(ev)
      const last = points[points.length - 1]
      if (Math.hypot(p.x - last.x, p.y - last.y) >= minStep) points.push(p)
    }
    opts.onMove?.(points)
  }
  const up = (e: PointerEvent) => {
    if (e.pointerId !== active) return
    active = null
    if (surface.hasPointerCapture(e.pointerId)) surface.releasePointerCapture(e.pointerId)
    const verdict = evaluateCircle(points)
    if (verdict.ok) opts.onAccept(verdict, points)
    else opts.onReject?.(verdict, points)
  }
  surface.addEventListener('pointerdown', down)
  surface.addEventListener('pointermove', move)
  surface.addEventListener('pointerup', up)
  surface.addEventListener('pointercancel', up)
  return {
    enable: () => (enabled = true),
    disable: () => {
      enabled = false
      active = null
    },
    destroy() {
      surface.removeEventListener('pointerdown', down)
      surface.removeEventListener('pointermove', move)
      surface.removeEventListener('pointerup', up)
      surface.removeEventListener('pointercancel', up)
    },
  }
}

/** Un círculo sintético (para el botón "Entrar": la escarcha necesita una semilla igual). */
export function syntheticCircle(cx: number, cy: number, r: number, n = 48): Point[] {
  const out: Point[] = []
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r })
  }
  return out
}

/* ------------------------------------------------------------------ */
/*  holdGate                                                           */
/* ------------------------------------------------------------------ */

export interface HoldGateOptions {
  /** Botón que se mantiene pulsado (y alternativa accesible). */
  button: HTMLButtonElement
  /** Bloque del aviso (se muestra/oculta). */
  prompt: HTMLElement
  /** Segundos que hay que mantener. */
  duration?: number
  /** Progreso del segmento en que aparece el aviso. */
  showAt?: number
  onShow?(): void
  onHide?(): void
  onHoldProgress?(p: number): void
  onHoldComplete(): void
}

export interface HoldGate {
  /** Progreso del segmento (0..1): decide si el aviso está visible. */
  setProgress(p: number): void
  /** Avanza o descarga la carga (lo llama el bucle; mide tiempo real). */
  update(): void
  /** Completa sin gesto (salto de depuración que reproduce el estado de un scroll natural). */
  complete(): void
  reset(): void
  readonly shown: boolean
  readonly done: boolean
  readonly charge: number
  destroy(): void
}

export function holdGate(opts: HoldGateOptions): HoldGate {
  const duration = opts.duration ?? 1.4
  const showAt = opts.showAt ?? 0.6
  const { button, prompt } = opts
  let shown = false
  let done = false
  let charge = 0
  let pointerHeld = false
  let keyHeld = false
  let lastUpdate = -1

  const show = (on: boolean) => {
    if (on === shown) return
    shown = on
    prompt.hidden = !on
    prompt.inert = !on
    if (on) opts.onShow?.()
    else {
      pointerHeld = keyHeld = false
      opts.onHide?.()
    }
  }
  const finish = () => {
    if (done) return
    done = true
    charge = 1
    pointerHeld = keyHeld = false
    opts.onHoldProgress?.(1)
    opts.onHoldComplete()
    show(false)
  }

  const onDown = (e: PointerEvent) => {
    if (!shown || done || e.button > 0) return
    pointerHeld = true
    button.setPointerCapture(e.pointerId)
  }
  const onUp = () => (pointerHeld = false)
  const isHoldKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter'
  // En captura: la puerta atiende Espacio antes que el scroll virtual.
  const onKeyDown = (e: KeyboardEvent) => {
    if (!shown || done || !isHoldKey(e)) return
    e.preventDefault()
    keyHeld = true
  }
  const onKeyUp = (e: KeyboardEvent) => {
    if (!isHoldKey(e) || !keyHeld) return
    // preventDefault también aquí: sin esto, soltar Espacio sobre el botón dispararía su `click`.
    e.preventDefault()
    keyHeld = false
  }
  // Activación sin puntero ni teclado (lector de pantalla, control por voz): completa.
  const onClick = (e: MouseEvent) => {
    if (shown && !done && e.detail === 0 && !keyHeld) finish()
  }
  const onBlur = () => (pointerHeld = keyHeld = false)

  button.addEventListener('pointerdown', onDown)
  button.addEventListener('pointerup', onUp)
  button.addEventListener('pointercancel', onUp)
  button.addEventListener('lostpointercapture', onUp)
  button.addEventListener('click', onClick)
  window.addEventListener('keydown', onKeyDown, true)
  window.addEventListener('keyup', onKeyUp, true)
  window.addEventListener('blur', onBlur)
  prompt.hidden = true
  prompt.inert = true

  return {
    setProgress(p) {
      show(!done && p >= showAt)
    },
    update() {
      // Tiempo real, no el dt del bucle (topado a 1/20 s): en un equipo lento "mantener 1,4 s" sigue siendo 1,4 s.
      const now = performance.now()
      const dt = lastUpdate < 0 ? 0 : Math.min(0.25, (now - lastUpdate) / 1000)
      lastUpdate = now
      if (done || !shown) return
      const holding = pointerHeld || keyHeld
      const prev = charge
      // Cargar toma `duration`; soltar descarga el doble de rápido.
      charge = holding ? Math.min(1, charge + dt / duration) : Math.max(0, charge - (2 * dt) / duration)
      if (charge !== prev) opts.onHoldProgress?.(charge)
      if (charge >= 1) finish()
    },
    complete: finish,
    reset() {
      done = false
      charge = 0
      pointerHeld = keyHeld = false
      opts.onHoldProgress?.(0)
    },
    get shown() {
      return shown
    },
    get done() {
      return done
    },
    get charge() {
      return charge
    },
    destroy() {
      button.removeEventListener('pointerdown', onDown)
      button.removeEventListener('pointerup', onUp)
      button.removeEventListener('pointercancel', onUp)
      button.removeEventListener('lostpointercapture', onUp)
      button.removeEventListener('click', onClick)
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('keyup', onKeyUp, true)
      window.removeEventListener('blur', onBlur)
    },
  }
}
