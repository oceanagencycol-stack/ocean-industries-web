/**
 * Carga de assets por grupos con prioridad, progreso real y subida a GPU sin tirones.
 *
 * - Manifiesto por grupos: la apertura primero; lo pesado en su propio grupo (se carga cuando el segmento se acerca).
 * - Progreso real: los archivos se leen en streaming y cuentan bytes (Content-Length); los ítems procedurales
 *   (`make`) cuentan como unidades con su peso declarado.
 * - glTF con `GLTFLoader` + `DRACOLoader('/vendor/draco/')` + `KTX2Loader('/vendor/basis/').detectSupport(renderer)` +
 *   `MeshoptDecoder`. Los cargadores se importan con `import()` solo cuando un grupo los necesita (lección 11: lo
 *   pesado que la primera pantalla no pinta no se precarga).
 * - Imágenes con `createImageBitmap` (decodifica fuera del hilo principal).
 * - Cola de subida a GPU: `renderer.initTexture` desde `requestIdleCallback` (timeout 2000 ms) solo si quedan > 5 ms
 *   libres en el cuadro; `flush()` síncrono antes de mostrar una etapa o abrir una puerta.
 * - `dispose(group)` libera geometrías, materiales, texturas e ImageBitmaps del grupo.
 */
import { type BufferGeometry, type Material, Object3D, Texture, type WebGLRenderer } from 'three'
import type { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'

export type AssetKind = 'gltf' | 'image' | 'ktx2' | 'json' | 'binary'

export interface AssetItem {
  key: string
  /** Archivo a cargar (mismo origen o con CORS). */
  url?: string
  kind?: AssetKind
  /** Generador procedural (canvas, geometría…): alternativa a `url`. */
  make?: () => unknown | Promise<unknown>
  /** Peso relativo para el progreso (bytes estimados). Por defecto: Content-Length o 64 KB. */
  bytes?: number
  /** Si el resultado es (o contiene) texturas, encolarlas para subirlas a la GPU en tiempo libre. */
  upload?: boolean
}

export interface AssetGroup {
  id: string
  /** Menor = antes. La apertura es 0. */
  priority: number
  items: AssetItem[]
}

export interface Manifest {
  groups: AssetGroup[]
}

export type Progress = (p: number, key?: string) => void

const DEFAULT_BYTES = 64 * 1024
/** Margen de cuadro que debe quedar libre para subir una textura (ms). */
const IDLE_MARGIN_MS = 5

interface Loaders {
  gltf: GLTFLoader
  ktx2: KTX2Loader
}

type IdleDeadlineLike = { timeRemaining(): number; didTimeout: boolean }

const ric: (cb: (d: IdleDeadlineLike) => void, o: { timeout: number }) => number =
  typeof requestIdleCallback === 'function'
    ? (cb, o) => requestIdleCallback(cb, o)
    : (cb) => {
        // Safari sin requestIdleCallback: una tarea con presupuesto medido.
        const start = performance.now()
        return window.setTimeout(() => cb({ didTimeout: false, timeRemaining: () => Math.max(0, 12 - (performance.now() - start)) }), 16)
      }

export class Assets {
  private renderer: WebGLRenderer | null
  private groups = new Map<string, AssetGroup>()
  private values = new Map<string, unknown>()
  private owner = new Map<string, string>()
  private loading = new Map<string, Promise<void>>()
  private loaders: Promise<Loaders> | null = null
  private queue: Texture[] = []
  private idleId = 0

  constructor(renderer: WebGLRenderer | null, manifest: Manifest = { groups: [] }) {
    this.renderer = renderer
    for (const g of manifest.groups) this.addGroup(g)
  }

  addGroup(group: AssetGroup): void {
    this.groups.set(group.id, group)
  }

  has(key: string): boolean {
    return this.values.has(key)
  }

  get<T>(key: string): T {
    if (!this.values.has(key)) throw new Error(`[assets] "${key}" no está cargado`)
    return this.values.get(key) as T
  }

  /** Registra un valor creado fuera del cargador para que `dispose(group)` también lo libere. */
  register<T>(group: string, key: string, value: T): T {
    this.values.set(key, value)
    this.owner.set(key, group)
    return value
  }

  /** Carga todos los grupos por prioridad (la apertura primero). */
  async loadAll(onProgress?: Progress): Promise<void> {
    const list = [...this.groups.values()].sort((a, b) => a.priority - b.priority)
    for (let i = 0; i < list.length; i++) {
      await this.loadGroup(list[i].id, (p, key) => onProgress?.((i + p) / list.length, key))
    }
  }

  /** Carga un grupo (memorizado: dos llamadas comparten la misma carga). */
  loadGroup(id: string, onProgress?: Progress): Promise<void> {
    const running = this.loading.get(id)
    if (running) return running
    const group = this.groups.get(id)
    if (!group) return Promise.reject(new Error(`[assets] grupo "${id}" no existe`))
    const p = this.runGroup(group, onProgress)
    this.loading.set(id, p)
    return p
  }

  private async runGroup(group: AssetGroup, onProgress?: Progress): Promise<void> {
    const weights = group.items.map((it) => it.bytes ?? DEFAULT_BYTES)
    const done = group.items.map(() => 0)
    const report = (key?: string) => {
      let total = 0
      let got = 0
      for (let i = 0; i < weights.length; i++) {
        total += weights[i]
        got += done[i] * weights[i]
      }
      onProgress?.(total ? got / total : 1, key)
    }
    report()
    await Promise.all(
      group.items.map(async (it, i) => {
        const value = await this.loadItem(it, (f, bytes) => {
          if (bytes && !it.bytes) weights[i] = bytes
          done[i] = f
          report(it.key)
        })
        this.register(group.id, it.key, value)
        if (it.upload) this.enqueueTextures(value)
        done[i] = 1
        report(it.key)
      }),
    )
  }

  private async loadItem(it: AssetItem, onItem: (f: number, bytes?: number) => void): Promise<unknown> {
    if (it.make) {
      const v = await it.make()
      onItem(1)
      return v
    }
    if (!it.url) throw new Error(`[assets] "${it.key}" sin url ni make`)
    const kind = it.kind ?? kindOf(it.url)
    const buf = await fetchWithProgress(it.url, onItem)
    switch (kind) {
      case 'json':
        return JSON.parse(new TextDecoder().decode(buf))
      case 'image': {
        // Decodifica fuera del hilo principal; volteo como espera WebGL (en ImageBitmap `flipY` de la textura no aplica).
        const bmp = await createImageBitmap(new Blob([buf]), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
        const tex = new Texture(bmp)
        tex.flipY = false
        tex.needsUpdate = true
        return tex
      }
      case 'ktx2': {
        const { ktx2 } = await this.getLoaders()
        return new Promise((res, rej) => ktx2.parse(buf, res, rej))
      }
      case 'gltf': {
        const { gltf } = await this.getLoaders()
        const base = it.url.slice(0, it.url.lastIndexOf('/') + 1)
        return gltf.parseAsync(buf, base)
      }
      default:
        return buf
    }
  }

  /** Cargadores de glTF/KTX2/Draco/Meshopt, importados solo cuando hacen falta. */
  private getLoaders(): Promise<Loaders> {
    if (!this.loaders) {
      this.loaders = (async () => {
        const [{ GLTFLoader }, { DRACOLoader }, { KTX2Loader }, { MeshoptDecoder }] = await Promise.all([
          import('three/addons/loaders/GLTFLoader.js'),
          import('three/addons/loaders/DRACOLoader.js'),
          import('three/addons/loaders/KTX2Loader.js'),
          import('three/addons/libs/meshopt_decoder.module.js'),
        ])
        // Decodificadores autoalojados (npm run vendor): nunca un CDN.
        const draco = new DRACOLoader().setDecoderPath('/vendor/draco/')
        const ktx2 = new KTX2Loader().setTranscoderPath('/vendor/basis/')
        if (this.renderer) ktx2.detectSupport(this.renderer)
        const gltf = new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder)
        return { gltf, ktx2 }
      })()
    }
    return this.loaders
  }

  /* ---------------------------- subida a GPU ---------------------------- */

  /** Encola texturas (sueltas, en materiales o en un glTF) para subirlas en tiempo libre. */
  enqueueTextures(value: unknown): void {
    for (const t of collectTextures(value)) this.enqueueUpload(t)
  }

  enqueueUpload(tex: Texture): void {
    if (!this.renderer || this.queue.includes(tex)) return
    this.queue.push(tex)
    this.schedule()
  }

  /** Sube ya todo lo pendiente (antes de una etapa o una puerta: el tirón queda donde no se ve). */
  flush(): void {
    if (!this.renderer) return
    while (this.queue.length) this.renderer.initTexture(this.queue.shift()!)
  }

  get pendingUploads(): number {
    return this.queue.length
  }

  private schedule(): void {
    if (this.idleId || !this.queue.length) return
    this.idleId = ric(this.drain, { timeout: 2000 })
  }

  private drain = (deadline: IdleDeadlineLike): void => {
    this.idleId = 0
    if (!this.renderer) return
    if (deadline.didTimeout) {
      // Venció el plazo: sube una sola para garantizar avance sin comerse el cuadro.
      const t = this.queue.shift()
      if (t) this.renderer.initTexture(t)
    } else {
      while (this.queue.length && deadline.timeRemaining() > IDLE_MARGIN_MS) this.renderer.initTexture(this.queue.shift()!)
    }
    this.schedule()
  }

  /* ---------------------------- liberación ---------------------------- */

  /** Libera todo lo que pertenece a un grupo (y permite volver a cargarlo). */
  dispose(group: string): void {
    for (const [key, g] of [...this.owner]) {
      if (g !== group) continue
      disposeValue(this.values.get(key))
      this.values.delete(key)
      this.owner.delete(key)
    }
    this.loading.delete(group)
    this.queue = this.queue.filter((t) => t.source.data !== null)
  }

  disposeAll(): void {
    for (const g of new Set(this.owner.values())) this.dispose(g)
    if (this.idleId && typeof cancelIdleCallback === 'function') cancelIdleCallback(this.idleId)
    this.queue = []
  }
}

/* ------------------------------------------------------------------ */

function kindOf(url: string): AssetKind {
  const ext = url.split('?')[0].split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'glb' || ext === 'gltf') return 'gltf'
  if (ext === 'ktx2') return 'ktx2'
  if (ext === 'json') return 'json'
  if (/^(png|jpe?g|webp|avif|gif)$/.test(ext)) return 'image'
  return 'binary'
}

/** fetch con progreso por bytes (si el servidor manda Content-Length). */
async function fetchWithProgress(url: string, onItem: (f: number, bytes?: number) => void): Promise<ArrayBuffer> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`[assets] ${res.status} en ${url}`)
  const total = Number(res.headers.get('content-length')) || 0
  if (!res.body || !total) {
    const buf = await res.arrayBuffer()
    onItem(1, buf.byteLength)
    return buf
  }
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let got = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    got += value.length
    // Content-Length puede ser el tamaño comprimido (gzip): el progreso se topa en 0,99 hasta terminar.
    onItem(Math.min(0.99, got / total), total)
  }
  const out = new Uint8Array(got)
  let at = 0
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  onItem(1, total)
  return out.buffer
}

function collectTextures(value: unknown, out = new Set<Texture>()): Set<Texture> {
  if (!value) return out
  if (value instanceof Texture) out.add(value)
  else if (value instanceof Object3D) {
    value.traverse((o) => {
      const mat = (o as Object3D & { material?: Material | Material[] }).material
      for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) texturesOfMaterial(m, out)
    })
  } else if (isGltf(value)) collectTextures(value.scene, out)
  return out
}

function texturesOfMaterial(m: Material, out: Set<Texture>): void {
  for (const v of Object.values(m)) if (v instanceof Texture) out.add(v)
  const uniforms = (m as Material & { uniforms?: Record<string, { value: unknown }> }).uniforms
  if (uniforms) for (const u of Object.values(uniforms)) if (u.value instanceof Texture) out.add(u.value)
}

function isGltf(v: unknown): v is GLTF {
  return typeof v === 'object' && v !== null && 'scene' in v && (v as GLTF).scene instanceof Object3D
}

/** Libera un valor cargado: objetos 3D, glTF, texturas, ImageBitmaps. */
export function disposeValue(value: unknown): void {
  if (!value) return
  if (value instanceof Texture) {
    const data = value.source.data as unknown
    value.dispose()
    if (typeof ImageBitmap !== 'undefined' && data instanceof ImageBitmap) data.close()
    return
  }
  if (typeof ImageBitmap !== 'undefined' && value instanceof ImageBitmap) {
    value.close()
    return
  }
  if (isGltf(value)) return disposeValue(value.scene)
  if (value instanceof Object3D) {
    const textures = new Set<Texture>()
    value.traverse((o) => {
      const mesh = o as Object3D & { geometry?: BufferGeometry; material?: Material | Material[] }
      mesh.geometry?.dispose()
      for (const m of Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []) {
        texturesOfMaterial(m, textures)
        m.dispose()
      }
    })
    for (const t of textures) disposeValue(t)
    value.removeFromParent()
    return
  }
  const d = value as { dispose?: () => void }
  if (typeof d.dispose === 'function') d.dispose()
}
