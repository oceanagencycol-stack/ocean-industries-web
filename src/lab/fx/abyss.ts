/**
 * Ambiente marino compartido por las demos (procedural, 2 llamadas de dibujo):
 * - `Abyss`: fondo de pantalla completa dentro de la escena (degradado Slate → Black, haces de luz desde la superficie,
 *   bruma bioluminiscente). Se dibuja primero y sin profundidad.
 * - `Plankton`: nieve marina en puntos con brillo aditivo; cae y deriva en la GPU (sin trabajo de CPU por cuadro).
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Mesh, Points, ShaderMaterial, Vector2 } from 'three'
import { fullscreenTriangle, GLSL_NOISE } from './fullscreen'

const ABYSS_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const ABYSS_FRAG = /* glsl */ `
uniform float uTime;
uniform float uDepth;
uniform float uLift;
uniform float uRays;
uniform vec2 uRes;
uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec3 uGlow;
varying vec2 vUv;
${GLSL_NOISE}
void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  float y = uv.y + uLift;
  vec3 col = mix(uBottom, uTop, smoothstep(-0.15, 1.2, y) * (1.0 - uDepth * 0.7));
  // Haces de luz desde la superficie: bandas angulares alrededor de un punto sobre la pantalla.
  vec2 o = vec2(0.5 + sin(uTime * 0.05) * 0.06, 1.4);
  vec2 d = (uv - o) * vec2(aspect, 1.0);
  float ang = atan(d.x, -d.y);
  float rays = pow(0.5 + 0.5 * sin(ang * 23.0 + uTime * 0.21), 6.0) * 0.6;
  rays += pow(0.5 + 0.5 * sin(ang * 37.0 - uTime * 0.17 + 1.3), 8.0) * 0.45;
  rays += pow(0.5 + 0.5 * sin(ang * 11.0 + uTime * 0.09 + 2.1), 4.0) * 0.35;
  float fall = smoothstep(1.7, 0.3, length(d)) * smoothstep(-0.25, 0.95, y);
  col += uGlow * rays * fall * 0.075 * uRays * (1.0 - uDepth * 0.85);
  // Bruma bioluminiscente abajo al centro.
  float haze = exp(-pow(length((uv - vec2(0.5, 0.36)) * vec2(aspect * 0.65, 1.5)), 2.0) * 2.4);
  col += uGlow * haze * (0.018 + 0.03 * uDepth);
  col *= 0.9 + 0.1 * wl_noise(uv * vec2(aspect, 1.0) * 3.0 + uTime * 0.03);
  gl_FragColor = vec4(col, 1.0);
}
`

export class Abyss {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>

  constructor(opts: { top?: string; bottom?: string; glow?: string } = {}) {
    this.mesh = new Mesh(
      fullscreenTriangle(),
      new ShaderMaterial({
        vertexShader: ABYSS_VERT,
        fragmentShader: ABYSS_FRAG,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uDepth: { value: 0 },
          uLift: { value: 0 },
          uRays: { value: 1 },
          uRes: { value: new Vector2(1, 1) },
          uTop: { value: new Color(opts.top ?? '#16304A') },
          uBottom: { value: new Color(opts.bottom ?? '#05080B') },
          uGlow: { value: new Color(opts.glow ?? '#00B4F0') },
        },
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -100
  }

  get uniforms() {
    return this.mesh.material.uniforms
  }

  setSize(pixelW: number, pixelH: number): void {
    this.uniforms.uRes.value.set(pixelW, pixelH)
  }

  dispose(): void {
    this.mesh.material.dispose()
  }
}

const PLANKTON_VERT = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uPx;
varying float vAlpha;
void main() {
  vec3 p = position;
  // Nieve marina: cae despacio y deriva; envuelve en altura.
  p.y = mod(p.y - uTime * 0.07 * (0.4 + aPhase) + 7.0, 14.0) - 7.0;
  p.x += sin(uTime * 0.2 + aPhase * 6.2831) * 0.18;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float z = -mv.z;
  gl_PointSize = uPx * aSize * (9.0 / max(z, 0.6));
  float tw = 0.55 + 0.45 * sin(uTime * (0.7 + aPhase * 1.6) + aPhase * 40.0);
  vAlpha = tw * smoothstep(34.0, 7.0, z) * smoothstep(0.4, 2.2, z);
  gl_Position = projectionMatrix * mv;
}
`

const PLANKTON_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a *= a * vAlpha * uOpacity;
  gl_FragColor = vec4(uColor * a * 1.8, a);
}
`

export class Plankton {
  readonly points: Points<BufferGeometry, ShaderMaterial>

  /** `n` puntos en una caja de 26 × 14 × `depth` (z de +12 hacia atrás). */
  constructor(n: number, opts: { depth?: number; color?: string; seed?: number } = {}) {
    const depth = opts.depth ?? 44
    const pos = new Float32Array(n * 3)
    const size = new Float32Array(n)
    const phase = new Float32Array(n)
    let s = opts.seed ?? 7
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (r() - 0.5) * 26
      pos[i * 3 + 1] = (r() - 0.5) * 14
      pos[i * 3 + 2] = 12 - r() * depth
      size[i] = 0.35 + Math.pow(r(), 3) * 1.7
      phase[i] = r()
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setAttribute('aSize', new BufferAttribute(size, 1))
    g.setAttribute('aPhase', new BufferAttribute(phase, 1))
    const m = new ShaderMaterial({
      vertexShader: PLANKTON_VERT,
      fragmentShader: PLANKTON_FRAG,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uColor: { value: new Color(opts.color ?? '#9FE6FF') }, uOpacity: { value: 1 } },
    })
    this.points = new Points(g, m)
    this.points.frustumCulled = false
    this.points.renderOrder = 10
  }

  get uniforms() {
    return this.points.material.uniforms
  }

  /** Tamaño de punto según DPR y alto de pantalla. */
  setSize(cssH: number, dpr: number): void {
    this.uniforms.uPx.value = dpr * Math.min(1.4, Math.max(0.8, cssH / 900))
  }

  dispose(): void {
    this.points.geometry.dispose()
    this.points.material.dispose()
  }
}

/**
 * Horizonte: línea de luz cian sobre agua oscura con reflejo ondulado y estrellas finas. Fragment shader de pantalla
 * completa (usa `vUv`): como pasada (`FullscreenPass`) o como malla dentro de una escena (`uOpacity` para mezclar).
 * La línea mide ~1,6 px de pantalla a cualquier resolución.
 */
export const HORIZON_FRAG = /* glsl */ `
uniform float uTime;
uniform float uGlow;
uniform float uRise;
uniform float uOpacity;
uniform float uHorizon;
uniform vec2 uRes;
uniform vec3 uCyan;
uniform vec3 uDeep;
varying vec2 vUv;
${GLSL_NOISE}
void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  float hy = uHorizon + uRise * 0.04;
  float wave = sin(uv.x * aspect * 6.0 + uTime * 0.6) * 0.0022 + sin(uv.x * aspect * 13.0 - uTime * 0.9) * 0.001;
  float d = uv.y - hy - wave;
  vec3 sky = mix(uDeep * 2.2, uDeep * 0.35, smoothstep(0.0, 0.62, d));
  float px = 1.0 / uRes.y;
  float line = exp(-abs(d) / (1.6 * px)) * 3.2 + exp(-abs(d) * 34.0) * 0.45;
  float ripple = 0.5 + 0.5 * sin(uv.y * uRes.y * 0.11 + uTime * 1.3 + wl_noise(vec2(uv.x * aspect * 7.0, uv.y * 38.0 - uTime * 0.4)) * 6.0);
  vec3 water = uDeep * 0.45 + uCyan * exp(d * 11.0) * 0.16 * ripple;
  vec3 col = mix(sky, water, step(d, 0.0));
  float halo = exp(-pow((uv.x - 0.5) * aspect * 1.05, 2.0) * 1.4) * exp(-abs(d) * 6.5);
  col += uCyan * (line * (0.55 + 0.45 * halo) + halo * 0.22) * uGlow;
  vec2 g = floor(uv * uRes / 3.0);
  float star = step(0.9978, wl_hash(g)) * smoothstep(0.06, 0.5, d);
  col += vec3(0.7, 0.9, 1.0) * star * 0.5 * (0.55 + 0.45 * sin(uTime * 1.7 + wl_hash(g + 3.0) * 40.0));
  gl_FragColor = vec4(col, uOpacity);
}
`

/** Uniforms del horizonte (comparten nombres con HORIZON_FRAG). */
export function horizonUniforms() {
  return {
    uTime: { value: 0 },
    uGlow: { value: 1 },
    uRise: { value: 0 },
    uOpacity: { value: 1 },
    /** Altura de la línea (0 abajo, 1 arriba). */
    uHorizon: { value: 0.36 },
    uRes: { value: new Vector2(1, 1) },
    uCyan: { value: new Color('#00B4F0') },
    uDeep: { value: new Color('#0E1A24') },
  }
}
