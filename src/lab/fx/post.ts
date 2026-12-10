/**
 * Pasada final (a pantalla): viñeta → tone mapping (AgX o ACES de three) → sRGB → grano → texto diferido → dither.
 *
 * - El tone mapping lo pone three según `renderer.toneMapping` (función `toneMapping()` del prefijo del programa);
 *   la conversión a sRGB, `linearToOutputTexel`. Así el kit usa exactamente las curvas de three.
 * - Texto diferido: una capa de texto (canvas 2D → textura premultiplicada, sin gestión de color) se compone DESPUÉS
 *   del tone mapping, en espacio de pantalla: el blanco del texto es blanco y el cian es #00B4F0, sin que la curva
 *   los toque. Si no hay texto, se usa la variante del programa sin esa lectura (se omite la pasada de texto).
 * - Grano de película ponderado por luminancia (más en medios tonos, nada en negros puros) y dither triangular de
 *   1/255 para que los degradados oscuros de la paleta (Black → Slate) no hagan bandas.
 */
import { LinearFilter, NoColorSpace, CanvasTexture, type IUniform, type Texture, Vector2, type WebGLRenderer } from 'three'
import { FullscreenPass } from './fullscreen'

/** Lectura por defecto de la capa de texto (text-reveal.ts la cambia por el revelado con desenfoque hexagonal). */
export const TEXT_SAMPLE_PLAIN = /* glsl */ `
vec4 textLayer(sampler2D t, vec2 uv) { return texture2D(t, uv); }
`

const FRAG = (textChunk: string) => /* glsl */ `
uniform sampler2D tInput;
uniform float uTime;
uniform float uGrain;
uniform float uVignette;
uniform vec2 uRes;
varying vec2 vUv;
#ifdef USE_TEXT
uniform sampler2D tText;
uniform float uTextOpacity;
${textChunk}
#endif
float pp_hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  vec3 c = texture2D(tInput, vUv).rgb;
  vec2 q = vUv - 0.5;
  q.x *= uRes.x / uRes.y;
  c *= 1.0 - uVignette * smoothstep(0.3, 1.1, length(q));
  #ifdef TONE_MAPPING
  c = toneMapping(c);
  #endif
  vec4 o = linearToOutputTexel(vec4(clamp(c, 0.0, 1.0), 1.0));
  float l = dot(o.rgb, vec3(0.299, 0.587, 0.114));
  float g = pp_hash(gl_FragCoord.xy + fract(uTime * 7.31) * 517.0) - 0.5;
  o.rgb += g * uGrain * (1.0 - abs(l * 2.0 - 1.0)) * smoothstep(0.0, 0.04, l);
  #ifdef USE_TEXT
  vec4 t = textLayer(tText, vUv) * uTextOpacity;
  o.rgb = o.rgb * (1.0 - t.a) + t.rgb;
  #endif
  o.rgb += (pp_hash(gl_FragCoord.xy + 0.37) - pp_hash(gl_FragCoord.xy + 91.7)) / 255.0;
  gl_FragColor = o;
}
`

export interface PostOptions {
  grain?: number
  vignette?: number
  /** GLSL que define `vec4 textLayer(sampler2D t, vec2 uv)` (premultiplicado). Ver text-reveal.ts. */
  textChunk?: string
  /** Uniforms extra que necesita ese GLSL. */
  textUniforms?: Record<string, IUniform>
}

export class PostPass {
  readonly plain: FullscreenPass
  readonly withText: FullscreenPass
  /** Capa de texto actual (null = sin texto). */
  text: Texture | null = null
  textOpacity = 1

  constructor(opts: PostOptions = {}) {
    const uniforms = () => ({
      tInput: { value: null as Texture | null },
      uTime: { value: 0 },
      uGrain: { value: opts.grain ?? 0.045 },
      uVignette: { value: opts.vignette ?? 0.32 },
      uRes: { value: new Vector2(1, 1) },
    })
    const chunk = opts.textChunk ?? TEXT_SAMPLE_PLAIN
    this.plain = new FullscreenPass({ fragmentShader: FRAG(chunk), uniforms: uniforms(), toneMapped: true })
    this.withText = new FullscreenPass({
      fragmentShader: FRAG(chunk),
      defines: { USE_TEXT: '' },
      uniforms: {
        ...uniforms(),
        tText: { value: null },
        uTextOpacity: { value: 1 },
        uTextReveal: { value: 1 },
        uTextTexel: { value: new Vector2(1, 1) },
        ...opts.textUniforms,
      },
      toneMapped: true,
    })
  }

  setGrain(v: number): void {
    this.plain.uniforms.uGrain.value = v
    this.withText.uniforms.uGrain.value = v
  }

  setSize(pixelW: number, pixelH: number): void {
    for (const p of [this.plain, this.withText]) p.uniforms.uRes.value.set(pixelW, pixelH)
    this.withText.uniforms.uTextTexel.value.set(1 / pixelW, 1 / pixelH)
  }

  /** Uniforms de la variante con texto (para el revelado de P1). */
  get textUniforms() {
    return this.withText.uniforms
  }

  render(renderer: WebGLRenderer, input: Texture, time: number): void {
    const useText = !!this.text && this.textOpacity > 0.001
    const pass = useText ? this.withText : this.plain
    const u = pass.uniforms
    u.tInput.value = input
    u.uTime.value = time
    if (useText) {
      u.tText.value = this.text
      u.uTextOpacity.value = this.textOpacity
    }
    pass.render(renderer, null)
  }

  warmupItems() {
    return [this.plain.warmupItem(null), this.withText.warmupItem(null)]
  }

  dispose(): void {
    this.plain.dispose()
    this.withText.dispose()
  }
}

/**
 * Capa de texto dibujada en un canvas 2D al tamaño del lienzo. Textura premultiplicada y sin gestión de color: se
 * compone tal cual en espacio de pantalla.
 */
export class TextLayer {
  readonly canvas = document.createElement('canvas')
  readonly texture: CanvasTexture
  private ctx: CanvasRenderingContext2D
  private draw: ((ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number) => void) | null = null
  private dpr = 1

  constructor() {
    this.ctx = this.canvas.getContext('2d')!
    this.texture = new CanvasTexture(this.canvas)
    this.texture.colorSpace = NoColorSpace
    this.texture.premultiplyAlpha = true
    this.texture.generateMipmaps = false
    this.texture.minFilter = LinearFilter
    this.texture.magFilter = LinearFilter
  }

  /** Define qué se dibuja (se vuelve a llamar en cada resize). */
  set(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number) => void): void {
    this.draw = draw
    this.redraw()
  }

  setSize(cssW: number, cssH: number, dpr: number): void {
    this.dpr = dpr
    this.canvas.width = Math.max(1, Math.floor(cssW * dpr))
    this.canvas.height = Math.max(1, Math.floor(cssH * dpr))
    // Las texturas de WebGL2 son inmutables en tamaño: con otro tamaño se suelta y three la recrea.
    this.texture.dispose()
    this.redraw()
  }

  redraw(): void {
    const { ctx, canvas } = this
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (this.draw) {
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
      this.draw(ctx, canvas.width / this.dpr, canvas.height / this.dpr, this.dpr)
    }
    this.texture.needsUpdate = true
  }

  dispose(): void {
    this.texture.dispose()
    this.canvas.width = this.canvas.height = 1
  }
}
