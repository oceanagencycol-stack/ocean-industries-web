/**
 * Video con alfa apilado: un solo video sin canal alfa (H.264/VP9, compatible en todas partes) con el color en la
 * mitad de arriba y el alfa en gris en la de abajo (tools/optimize-assets.sh alpha). El shader recompone RGBA.
 *
 * - Costura: las filas a menos de un texel de la mitad se leen con `texelFetch` (vecino más cercano). Con filtrado
 *   lineal, la última fila del color mezclaría el blanco del alfa (y la primera del alfa, el color): una línea clara
 *   en el borde del objeto.
 * - La textura solo se marca para subir cuando llega un cuadro nuevo (`requestVideoFrameCallback`); sin esa API,
 *   en cada cuadro mientras el video avanza (`currentTime` cambió).
 * - Póster hasta el primer cuadro (y fundido corto al video), `crossOrigin` para videos en otro dominio (CDN propio),
 *   `muted` + `playsInline` para que el autoplay sea legal en todos los navegadores.
 */
import {
  DoubleSide,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
} from 'three'

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const FRAG = /* glsl */ `
uniform sampler2D tVideo;
uniform sampler2D tPoster;
uniform vec2 uVideoSize;
uniform float uReady;
uniform float uHasPoster;
uniform float uOpacity;
varying vec2 vUv;

// Lee con vecino mas cercano junto a la costura y con filtrado lineal en el resto.
vec4 sampleSide(vec2 uv, bool nearSeam) {
  if (nearSeam) return texelFetch(tVideo, ivec2(clamp(uv, 0.0, 0.99999) * uVideoSize), 0);
  return texture2D(tVideo, uv);
}

void main() {
  float texel = 1.0 / uVideoSize.y;
  // flipY: v = 1 es la fila de arriba del video. Color arriba (0,5..1), alfa abajo (0..0,5).
  vec2 rgbUv = vec2(vUv.x, 0.5 + vUv.y * 0.5);
  vec2 aUv = vec2(vUv.x, vUv.y * 0.5);
  vec3 rgb = sampleSide(rgbUv, rgbUv.y - 0.5 < texel * 1.5).rgb;
  float a = sampleSide(aUv, 0.5 - aUv.y < texel * 1.5).r;
  vec4 video = vec4(rgb, a);
  vec4 poster = uHasPoster > 0.5 ? texture2D(tPoster, vUv) : vec4(0.0);
  vec4 c = mix(poster, video, uReady);
  gl_FragColor = vec4(c.rgb, c.a * uOpacity);
}
`

export interface StackedAlphaOptions {
  /** Fuentes en orden de preferencia (webm VP9 primero, mp4 H.264 de respaldo). */
  src?: string[]
  /** O un <video> ya armado (p. ej. con srcObject). */
  video?: HTMLVideoElement
  poster?: Texture | null
  crossOrigin?: '' | 'anonymous' | 'use-credentials'
  loop?: boolean
  /** Ancho del plano en unidades de mundo (el alto sale del aspecto de la mitad de color). */
  width?: number
  aspect?: number
}

type VideoWithRvfc = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: (now: number, meta: unknown) => void) => number
  cancelVideoFrameCallback?: (id: number) => void
}

export class StackedAlphaVideo {
  readonly video: VideoWithRvfc
  readonly texture: Texture
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>
  /** Ya llegó el primer cuadro. */
  ready = false

  private rvfcId = 0
  private lastTime = -1
  private owned: boolean
  private firstFrameFns = new Set<() => void>()

  constructor(opts: StackedAlphaOptions) {
    this.owned = !opts.video
    const v = (opts.video ?? document.createElement('video')) as VideoWithRvfc
    this.video = v
    v.muted = true
    v.playsInline = true
    v.loop = opts.loop ?? true
    v.preload = 'auto'
    if (opts.crossOrigin !== undefined) v.crossOrigin = opts.crossOrigin
    if (opts.src) {
      for (const url of opts.src) {
        const s = document.createElement('source')
        s.src = url
        s.type = url.endsWith('.webm') ? 'video/webm' : 'video/mp4'
        v.append(s)
      }
    }
    this.texture = new Texture(v)
    this.texture.colorSpace = SRGBColorSpace
    this.texture.minFilter = LinearFilter
    this.texture.magFilter = LinearFilter
    this.texture.generateMipmaps = false
    const aspect = opts.aspect ?? 16 / 9
    const w = opts.width ?? 2
    this.mesh = new Mesh(
      new PlaneGeometry(w, w / aspect),
      new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: {
          tVideo: { value: this.texture },
          tPoster: { value: opts.poster ?? null },
          uHasPoster: { value: opts.poster ? 1 : 0 },
          uVideoSize: { value: new Vector2(2, 2) },
          uReady: { value: 0 },
          uOpacity: { value: 1 },
        },
      }),
    )
    this.mesh.frustumCulled = false
    if (v.requestVideoFrameCallback) this.rvfcId = v.requestVideoFrameCallback(this.onFrame)
  }

  get opacity(): number {
    return this.mesh.material.uniforms.uOpacity.value
  }
  set opacity(o: number) {
    this.mesh.material.uniforms.uOpacity.value = o
  }

  onFirstFrame(fn: () => void): void {
    if (this.ready) fn()
    else this.firstFrameFns.add(fn)
  }

  async play(): Promise<void> {
    try {
      await this.video.play()
    } catch {
      // Autoplay bloqueado (modo ahorro, política): queda el póster; no es un error de la página.
    }
  }

  pause(): void {
    this.video.pause()
  }

  /** Cuadro nuevo del video (requestVideoFrameCallback). */
  private onFrame = (): void => {
    this.markFrame()
    if (this.video.requestVideoFrameCallback) this.rvfcId = this.video.requestVideoFrameCallback(this.onFrame)
  }

  private markFrame(): void {
    const v = this.video
    // Sin dimensiones todavía (un stream recién armado): subir ahora reservaría una textura de 0×0 inmutable.
    if (!v.videoWidth || !v.videoHeight) return
    const size = this.mesh.material.uniforms.uVideoSize.value as Vector2
    if (size.x !== v.videoWidth || size.y !== v.videoHeight) {
      // Tamaño nuevo: en WebGL2 el almacenamiento es inmutable; se suelta y three lo vuelve a reservar.
      if (this.ready) this.texture.dispose()
      size.set(v.videoWidth, v.videoHeight)
      // three reserva una Texture común con image.width/height: en un <video> son los atributos (0 si no se fijan),
      // no el tamaño intrínseco. Se fijan al tamaño real del cuadro.
      v.width = v.videoWidth
      v.height = v.videoHeight
    }
    this.texture.needsUpdate = true
    if (!this.ready) {
      this.ready = true
      for (const fn of this.firstFrameFns) fn()
      this.firstFrameFns.clear()
    }
  }

  /** Por cuadro: respaldo sin rVFC y fundido póster → video. */
  update(dt: number): void {
    const v = this.video
    if (!v.requestVideoFrameCallback && v.readyState >= 2 && v.currentTime !== this.lastTime) {
      this.lastTime = v.currentTime
      this.markFrame()
    }
    const u = this.mesh.material.uniforms.uReady
    if (this.ready && u.value < 1) u.value = Math.min(1, u.value + dt / 0.35)
  }

  dispose(): void {
    if (this.rvfcId && this.video.cancelVideoFrameCallback) this.video.cancelVideoFrameCallback(this.rvfcId)
    this.video.pause()
    if (this.owned) {
      this.video.removeAttribute('src')
      this.video.load()
    }
    this.texture.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
