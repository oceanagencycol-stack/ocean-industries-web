/**
 * Quemado: una imagen se consume desde un origen y deja ver lo que hay detrás.
 *
 * Campo = 50 % distancia al origen + 50 % FBM, contra un umbral `progress · 1,5` (a progreso 1 todo quedó atrás).
 * Del frente hacia adentro: brasa HDR (antes del carbonizado), carbón oscuro y, al final, el hueco.
 * El FBM (5 octavas) es lo caro: antes de calcularlo se descarta lo que la distancia sola ya decide (intacto seguro o
 * quemado seguro). En la variante de malla el hueco es `discard` temprano.
 *
 * Dos usos:
 *  - `DissolvePass`: transición de pantalla completa de la textura A a la B.
 *  - `DISSOLVE_GLSL` + `dissolveUniforms()`: el mismo campo dentro de cualquier ShaderMaterial (define
 *    `DISSOLVE_DISCARD` para que el hueco descarte el fragmento).
 */
import { Color, type Texture, Vector2, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import { FullscreenPass, GLSL_NOISE } from './fullscreen'

/** GLSL del campo de quemado. Requiere GLSL_NOISE antes. */
export const DISSOLVE_GLSL = /* glsl */ `
uniform float uBurn;
uniform vec2 uBurnOrigin;
uniform float uBurnAspect;
uniform float uEmberWidth;
uniform float uCharWidth;
uniform float uBurnScale;
uniform vec3 uEmber;

// Distancia normalizada (0..1) al origen: 1 en la esquina mas lejana.
float dsv_distance(vec2 uv) {
  vec2 a = vec2(uBurnAspect, 1.0);
  vec2 o = uBurnOrigin;
  vec2 far = vec2(o.x < 0.5 ? 1.0 : 0.0, o.y < 0.5 ? 1.0 : 0.0);
  return clamp(length((uv - o) * a) / max(length((far - o) * a), 1e-3), 0.0, 1.0);
}

// x = hueco (0..1), y = brasa (0..1), z = carbon (0..1).
vec3 dsv_state(vec2 uv) {
  float thr = uBurn * 1.5;
  float d = 0.5 * dsv_distance(uv);
  // Descartes baratos: el FBM aporta 0..0,5 al campo.
  if (d > thr + uEmberWidth) return vec3(0.0);
  if (d + 0.5 < thr - uCharWidth) return vec3(1.0, 0.0, 1.0);
  float f = d + 0.5 * wl_fbm(uv * vec2(uBurnAspect, 1.0) * uBurnScale);
  float hole = 1.0 - smoothstep(thr - uCharWidth - 0.006, thr - uCharWidth + 0.006, f);
  float charred = 1.0 - smoothstep(thr - uCharWidth * 0.35, thr + uEmberWidth * 0.15, f);
  float lead = 1.0 - smoothstep(thr, thr + uEmberWidth, f);
  float behind = smoothstep(thr - uCharWidth * 0.6, thr, f);
  return vec3(hole, lead * behind, charred);
}

// Aplica el estado a un color: carbon, brasa HDR (con nucleo blanco solo en la cresta) y hueco hacia behind.
vec3 dsv_apply(vec3 front, vec3 behind, vec3 s) {
  vec3 col = mix(front, front * 0.04, s.z);
  float e = s.y;
  // e*e estrecha la banda (linea de brasa fina, no una nube) y la cresta se vuelve blanca.
  col += uEmber * e * e * 2.2 + vec3(1.0) * pow(e, 10.0) * 0.9;
  return mix(col, behind, s.x);
}
`

export interface DissolveParams {
  burn: number
  origin: Vector2
  aspect: number
  ember: Color
}

/** Uniforms del campo (para mezclarlos con los de otro material). */
export function dissolveUniforms(opts: { ember?: string; emberWidth?: number; charWidth?: number; scale?: number } = {}) {
  return {
    uBurn: { value: 0 },
    uBurnOrigin: { value: new Vector2(0.5, 0.5) },
    uBurnAspect: { value: 1 },
    uEmberWidth: { value: opts.emberWidth ?? 0.035 },
    uCharWidth: { value: opts.charWidth ?? 0.04 },
    uBurnScale: { value: opts.scale ?? 3.2 },
    uEmber: { value: new Color(opts.ember ?? '#00B4F0') },
  }
}

const PASS_FRAG = /* glsl */ `
uniform sampler2D tA;
uniform sampler2D tB;
varying vec2 vUv;
${GLSL_NOISE}
${DISSOLVE_GLSL}
void main() {
  vec3 s = dsv_state(vUv);
  vec3 b = texture2D(tB, vUv).rgb;
  if (s.x >= 1.0) { gl_FragColor = vec4(b, 1.0); return; }
  vec3 a = texture2D(tA, vUv).rgb;
  gl_FragColor = vec4(dsv_apply(a, b, s), 1.0);
}
`

/** Transición de pantalla completa A → B. */
export class DissolvePass {
  readonly pass: FullscreenPass

  constructor(opts: Parameters<typeof dissolveUniforms>[0] = {}) {
    this.pass = new FullscreenPass({
      fragmentShader: PASS_FRAG,
      uniforms: { tA: { value: null }, tB: { value: null }, ...dissolveUniforms(opts) },
    })
  }

  get uniforms() {
    return this.pass.uniforms
  }

  /** Progreso 0..1 y origen en uv (0,0 abajo-izquierda). */
  set(progress: number, origin?: { x: number; y: number }, aspect?: number): void {
    const u = this.pass.uniforms
    u.uBurn.value = progress
    if (origin) (u.uBurnOrigin.value as Vector2).set(origin.x, origin.y)
    if (aspect) u.uBurnAspect.value = aspect
  }

  render(renderer: WebGLRenderer, a: Texture, b: Texture, target: WebGLRenderTarget | null): void {
    this.pass.uniforms.tA.value = a
    this.pass.uniforms.tB.value = b
    this.pass.render(renderer, target)
  }

  dispose(): void {
    this.pass.dispose()
  }
}
