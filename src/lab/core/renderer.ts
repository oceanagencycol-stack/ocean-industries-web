/**
 * El lienzo WebGL de una experiencia.
 *
 * - `antialias: false` cuando hay pasada final (el MSAA del render target de escena o la propia pasada se ocupan) o
 *   cuando el DPR ya es ≥ 1,5 (los bordes se resuelven solos y el MSAA del backbuffer sería memoria perdida).
 * - `powerPreference: 'high-performance'`; `alpha` configurable (content-first lo quiere opaco detrás del DOM).
 * - DPR según el tier (quality.ts), recalculado con `ResizeObserver` y cuando cambia el tier.
 * - Pérdida de contexto: se previene el comportamiento por defecto para que el navegador pueda restaurarlo; three se
 *   reinicia solo y aquí se avisa a la app para que reconstruya lo que vivía en la GPU (estado de simulaciones).
 * - `warmup()` compila los programas con `compileAsync` (KHR_parallel_shader_compile cuando existe) antes de mostrar
 *   una etapa; `warmupIdle()` precalienta pasadas perezosas en tiempo libre.
 * - `renderer.info.autoReset = false`: la app reinicia los contadores una vez por cuadro (`beginFrame`) para que el
 *   HUD vea el total de todas las pasadas del cuadro, no solo la última.
 */
import {
  AgXToneMapping,
  ACESFilmicToneMapping,
  type Camera,
  type Object3D,
  SRGBColorSpace,
  WebGLRenderer,
  type WebGLRenderTarget,
} from 'three'
import type { Quality } from './quality'

export interface StageOptions {
  canvas: HTMLCanvasElement
  quality: Quality
  /** Lienzo con transparencia (por defecto opaco). */
  alpha?: boolean
  /** Hay pasada final de post: el backbuffer no necesita MSAA. */
  finalPass?: boolean
  /** Tone mapping de la pasada final. */
  toneMapping?: 'agx' | 'aces'
  exposure?: number
}

export interface WarmupItem {
  scene: Object3D
  camera: Camera
  /** Render target con el que esa escena se dibuja de verdad (cambia el programa: espacio de color, tone mapping). */
  target?: WebGLRenderTarget | null
}

type ResizeFn = (w: number, h: number, dpr: number) => void

export class Stage {
  readonly renderer: WebGLRenderer
  readonly canvas: HTMLCanvasElement
  /** Tamaño CSS del lienzo. */
  width = 1
  height = 1
  dpr = 1
  /** Contexto perdido (no dibujar). */
  lost = false

  private quality: Quality
  private ro: ResizeObserver
  private resizeFns = new Set<ResizeFn>()
  private lostFns = new Set<(lost: boolean) => void>()
  private offTier: () => void
  private idleId = 0

  constructor(opts: StageOptions) {
    const { canvas, quality } = opts
    this.canvas = canvas
    this.quality = quality
    const rect = canvas.getBoundingClientRect()
    this.width = Math.max(1, Math.round(rect.width || innerWidth))
    this.height = Math.max(1, Math.round(rect.height || innerHeight))
    this.dpr = quality.dpr(this.width, this.height)
    const antialias = !(opts.finalPass ?? true) && this.dpr < 1.5
    this.renderer = new WebGLRenderer({
      canvas,
      antialias,
      alpha: opts.alpha ?? false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    })
    const r = this.renderer
    r.outputColorSpace = SRGBColorSpace
    r.toneMapping = opts.toneMapping === 'aces' ? ACESFilmicToneMapping : AgXToneMapping
    r.toneMappingExposure = opts.exposure ?? 1
    r.info.autoReset = false
    r.setPixelRatio(this.dpr)
    r.setSize(this.width, this.height, false)

    this.ro = new ResizeObserver((entries) => {
      const box = entries[entries.length - 1].contentRect
      this.resize(Math.round(box.width), Math.round(box.height))
    })
    this.ro.observe(canvas)
    this.offTier = quality.on(() => this.resize(this.width, this.height, true))

    canvas.addEventListener('webglcontextlost', this.onLost, false)
    canvas.addEventListener('webglcontextrestored', this.onRestored, false)
  }

  /** Avisa con (w, h, dpr) al cambiar tamaño o DPR; llama una vez de inmediato. */
  onResize(fn: ResizeFn): () => void {
    this.resizeFns.add(fn)
    fn(this.width, this.height, this.dpr)
    return () => this.resizeFns.delete(fn)
  }

  /** Avisa de pérdida (true) y restauración (false) del contexto. */
  onContextChange(fn: (lost: boolean) => void): () => void {
    this.lostFns.add(fn)
    return () => this.lostFns.delete(fn)
  }

  /** Tamaño en píxeles de dispositivo del backbuffer. */
  get pixelWidth(): number {
    return Math.max(1, Math.floor(this.width * this.dpr))
  }
  get pixelHeight(): number {
    return Math.max(1, Math.floor(this.height * this.dpr))
  }

  /** Reinicia los contadores de `renderer.info` (una vez por cuadro, antes de la primera pasada). */
  beginFrame(): void {
    this.renderer.info.reset()
  }

  /** Compila los programas de cada escena con el target con el que se van a dibujar. */
  async warmup(items: WarmupItem[]): Promise<void> {
    const r = this.renderer
    const prev = r.getRenderTarget()
    // Con KHR_parallel_shader_compile el driver compila en paralelo y compileAsync espera sin bloquear; sin la
    // extensión (GPUs de software, algunos móviles) se compila directo: el resultado es el mismo.
    const parallel = r.extensions.has('KHR_parallel_shader_compile')
    const waits: Promise<unknown>[] = []
    for (const it of items) {
      r.setRenderTarget(it.target ?? null)
      // Los programas se crean en el acto con el target actual (espacio de color y tone mapping correctos).
      if (parallel) waits.push(r.compileAsync(it.scene, it.camera))
      else r.compile(it.scene, it.camera)
    }
    r.setRenderTarget(prev)
    await Promise.all(waits)
  }

  /** Precalienta en tiempo libre lo que se usará más tarde (pasadas perezosas). */
  warmupIdle(items: WarmupItem[]): void {
    const run = () => {
      this.idleId = 0
      if (!this.lost) void this.warmup(items)
    }
    if ('requestIdleCallback' in window) this.idleId = requestIdleCallback(run, { timeout: 2000 })
    else setTimeout(run, 200)
  }

  private resize(w: number, h: number, force = false): void {
    w = Math.max(1, w)
    h = Math.max(1, h)
    const dpr = this.quality.dpr(w, h) || 1
    if (!force && w === this.width && h === this.height && dpr === this.dpr) return
    this.width = w
    this.height = h
    this.dpr = dpr
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w, h, false)
    for (const fn of this.resizeFns) fn(w, h, dpr)
  }

  private onLost = (e: Event): void => {
    e.preventDefault()
    this.lost = true
    for (const fn of this.lostFns) fn(true)
  }

  private onRestored = (): void => {
    this.lost = false
    for (const fn of this.lostFns) fn(false)
  }

  /** Suelta todo, incluido el contexto (`dispose` de three no lo suelta: lección 18). */
  dispose(): void {
    this.ro.disconnect()
    this.offTier()
    if (this.idleId && 'cancelIdleCallback' in window) cancelIdleCallback(this.idleId)
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored)
    this.resizeFns.clear()
    this.lostFns.clear()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
