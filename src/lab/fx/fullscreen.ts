/**
 * Piezas para pasadas de pantalla completa.
 *
 * - Un triángulo que cubre la pantalla (3 vértices, sin la diagonal de un quad: ni costura ni fragmentos dobles).
 * - `FullscreenPass`: un ShaderMaterial sobre ese triángulo, con su escena y cámara, que dibuja en un target.
 * - `TargetPool`: render targets reutilizables por tamaño y formato (evita crear y destruir en cada resize).
 * - `PingPong`: dos targets que se alternan lectura/escritura (simulaciones como la escarcha).
 * - `GLSL_NOISE`: hash entero, ruido de valor y FBM (procedurales, sin texturas). Requiere GLSL ES 3.0 (WebGL2).
 */
import {
  BufferAttribute,
  BufferGeometry,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  type ShaderMaterialParameters,
  type TextureDataType,
  type MagnificationTextureFilter,
  type MinificationTextureFilter,
  type PixelFormat,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three'

let triangle: BufferGeometry | null = null

/** Geometría compartida: un triángulo que cubre el clip space (-1..3). */
export function fullscreenTriangle(): BufferGeometry {
  if (!triangle) {
    triangle = new BufferGeometry()
    triangle.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    triangle.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2))
  }
  return triangle
}

/** Vertex shader de todas las pasadas: pasa la uv y no transforma (ya está en clip space). */
export const VERT_FULLSCREEN = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

/** Ruido procedural compartido. */
export const GLSL_NOISE = /* glsl */ `
// Hash entero (sin senos ni fract): sin patrones periodicos en la reticula entera ni perdida de precision.
float wl_hash(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  n ^= n >> 15u;
  return float(n) * (1.0 / 4294967295.0);
}
float wl_noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(wl_hash(i), wl_hash(i + vec2(1.0, 0.0)), u.x), mix(wl_hash(i + vec2(0.0, 1.0)), wl_hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float wl_fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * wl_noise(p);
    p = r * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v / 0.96875;
}
`

/** Cámara compartida de las pasadas (no se usa para proyectar: el vertex shader ignora matrices). */
export const passCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)

export class FullscreenPass {
  readonly material: ShaderMaterial
  readonly mesh: Mesh
  readonly scene: Scene

  constructor(params: ShaderMaterialParameters) {
    this.material = new ShaderMaterial({
      vertexShader: VERT_FULLSCREEN,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      ...params,
    })
    this.mesh = new Mesh(fullscreenTriangle(), this.material)
    this.mesh.frustumCulled = false
    this.scene = new Scene()
    this.scene.add(this.mesh)
    this.scene.matrixWorldAutoUpdate = false
  }

  get uniforms(): ShaderMaterial['uniforms'] {
    return this.material.uniforms
  }

  /** Dibuja la pasada en `target` (null = pantalla). Sin limpiar: la pasada cubre todos los píxeles. */
  render(renderer: WebGLRenderer, target: WebGLRenderTarget | null): void {
    const auto = renderer.autoClear
    renderer.autoClear = false
    renderer.setRenderTarget(target)
    renderer.render(this.scene, passCamera)
    renderer.autoClear = auto
  }

  /** Para `Stage.warmup`. */
  warmupItem(target: WebGLRenderTarget | null = null) {
    return { scene: this.scene, camera: passCamera, target }
  }

  dispose(): void {
    this.material.dispose()
  }
}

export interface TargetOptions {
  type?: TextureDataType
  format?: PixelFormat
  minFilter?: MinificationTextureFilter
  magFilter?: MagnificationTextureFilter
  depth?: boolean
  samples?: number
}

/** Crea un target con valores sensatos para escenas HDR (HalfFloat, lineal, sin mipmaps). */
export function createTarget(w: number, h: number, o: TargetOptions = {}): WebGLRenderTarget {
  const rt = new WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
    type: o.type ?? HalfFloatType,
    format: o.format ?? RGBAFormat,
    minFilter: o.minFilter ?? LinearFilter,
    magFilter: o.magFilter ?? LinearFilter,
    depthBuffer: o.depth ?? false,
    stencilBuffer: false,
    generateMipmaps: false,
    samples: o.samples ?? 0,
  })
  return rt
}

/** Render targets reutilizables: `acquire` devuelve uno libre del mismo tamaño y formato o crea uno. */
export class TargetPool {
  private free = new Map<string, WebGLRenderTarget[]>()
  private all = new Set<WebGLRenderTarget>()

  private key(w: number, h: number, o: TargetOptions): string {
    return [w, h, o.type ?? HalfFloatType, o.format ?? RGBAFormat, o.depth ? 1 : 0, o.samples ?? 0, o.minFilter ?? LinearFilter].join(':')
  }

  acquire(w: number, h: number, o: TargetOptions = {}): WebGLRenderTarget {
    const list = this.free.get(this.key(w, h, o))
    const rt = list?.pop() ?? createTarget(w, h, o)
    this.all.add(rt)
    return rt
  }

  release(rt: WebGLRenderTarget, o: TargetOptions = {}): void {
    const k = this.key(rt.width, rt.height, o)
    const list = this.free.get(k) ?? []
    list.push(rt)
    this.free.set(k, list)
  }

  dispose(): void {
    for (const rt of this.all) rt.dispose()
    this.all.clear()
    this.free.clear()
  }
}

/** Par de targets que se alternan: se lee `read`, se escribe `write`, y `swap()`. */
export class PingPong {
  read: WebGLRenderTarget
  write: WebGLRenderTarget
  private opts: TargetOptions

  constructor(w: number, h: number, opts: TargetOptions = {}) {
    this.opts = opts
    this.read = createTarget(w, h, opts)
    this.write = createTarget(w, h, opts)
  }

  swap(): void {
    const t = this.read
    this.read = this.write
    this.write = t
  }

  setSize(w: number, h: number): void {
    this.read.setSize(Math.max(1, w), Math.max(1, h))
    this.write.setSize(Math.max(1, w), Math.max(1, h))
  }

  get options(): TargetOptions {
    return this.opts
  }

  dispose(): void {
    this.read.dispose()
    this.write.dispose()
  }
}
