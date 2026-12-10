/**
 * Revelado por congelación: la escena aparece detrás de un frente de escarcha que nace del trazo del visitante.
 *
 * Simulación en un par ping-pong de baja resolución (RG HalfFloat): R = intensidad de hielo, G = instante de llegada.
 *  1. Semilla: el trazo (hasta 64 puntos) se dibuja como un campo de distancia a la polilínea.
 *  2. Propagación: 4 pasadas direccionales por cuadro (horizontal, vertical y las 2 diagonales → frente octogonal).
 *     Cada píxel mira 2 vecinos por lado con caída 0,92 por paso; el largo del paso se escala por la luminancia de un
 *     ruido procedural (`0,4 + luma·1,2`), lo que rompe el frente en un borde cristalino. Los valores solo crecen
 *     (`max`). Un piso mínimo mantiene el frente vivo hasta cubrir la pantalla; la caída deja el núcleo más denso.
 *  3. Composición: fuera del hielo se ve la "puerta" (casi negro con un velo de la escena); donde llegó, la escena con
 *     una capa de escarcha (refracción, desaturado, vetas) que se derrite con la edad, y un frente brillante (HDR).
 *
 * La velocidad del frente es independiente del fps: las iteraciones corren a un ritmo en tiempo (calculado para que el
 * frente recorra `speed` px CSS/s a cualquier resolución de simulación), como mucho una por cuadro; una rampa corta
 * por la edad de llegada funde los saltos.
 * Cuando todo se derritió la pasada se apaga (`phase = 'done'`): la escena va directo a la pasada final.
 */
import { Color, HalfFloatType, LinearFilter, type Texture, Vector2, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import { FullscreenPass, GLSL_NOISE, PingPong } from './fullscreen'
import type { Point } from '../core/gates'

/** Piso de intensidad: lo alcanzado nunca baja de aquí (el frente sigue avanzando). */
const FLOOR = 0.035
const MAX_POINTS = 64
const DIRS = [new Vector2(1, 0), new Vector2(0, 1), new Vector2(Math.SQRT1_2, Math.SQRT1_2), new Vector2(Math.SQRT1_2, -Math.SQRT1_2)]

const DEFINES = { FLOOR: FLOOR.toFixed(4), MAX_POINTS: String(MAX_POINTS) }

const SEED_FRAG = /* glsl */ `
uniform vec2 uPoints[MAX_POINTS];
uniform int uCount;
uniform float uRadius;
void main() {
  vec2 px = gl_FragCoord.xy;
  float d = 1e9;
  if (uCount == 1) d = length(px - uPoints[0]);
  for (int i = 0; i < MAX_POINTS - 1; i++) {
    if (i + 1 >= uCount) break;
    vec2 a = uPoints[i];
    vec2 b = uPoints[i + 1];
    vec2 pa = px - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
    d = min(d, length(pa - ba * h));
  }
  float v = 1.0 - smoothstep(uRadius * 0.4, uRadius, d);
  gl_FragColor = vec4(v > 0.0 ? max(v, FLOOR) : 0.0, 0.0, 0.0, 1.0);
}
`

const PROPAGATE_FRAG = /* glsl */ `
uniform sampler2D tState;
uniform vec2 uDir;
uniform float uStep;
uniform float uTime;
${GLSL_NOISE}
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  ivec2 hi = textureSize(tState, 0) - 1;
  vec2 self = texelFetch(tState, px, 0).rg;
  // Luminancia de ruido: dominios de ~9 texeles, distintos por direccion (ramas cristalinas).
  vec2 q = gl_FragCoord.xy * 0.11 + uDir * 13.7;
  float luma = 0.65 * wl_noise(q) + 0.35 * wl_noise(q * 2.7 + 5.1);
  float len = uStep * (0.4 + luma * 1.2);
  float best = 0.0;
  for (int k = 1; k <= 2; k++) {
    float fall = k == 1 ? 0.92 : 0.8464; // 0,92 por vecino
    vec2 off = uDir * len * float(k);
    ivec2 a = clamp(px + ivec2(round(off)), ivec2(0), hi);
    ivec2 b = clamp(px - ivec2(round(off)), ivec2(0), hi);
    best = max(best, texelFetch(tState, a, 0).r * fall);
    best = max(best, texelFetch(tState, b, 0).r * fall);
  }
  float v = self.r;
  float born = self.g;
  if (v <= 0.0 && best > 0.0) {
    v = max(best, FLOOR);
    born = uTime;
  } else {
    v = max(v, best); // solo crece
  }
  gl_FragColor = vec4(v, born, 0.0, 1.0);
}
`

const COMPOSITE_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tState;
uniform float uTime;
uniform float uThaw;
uniform float uVeil;
uniform vec3 uIce;
uniform vec3 uEdge;
uniform vec3 uGate;
uniform vec2 uRes;
uniform vec2 uStateTexel;
varying vec2 vUv;
${GLSL_NOISE}
void main() {
  // El estado vive a baja resolucion: se lee con la uv deformada por ruido (1-2 texeles) para que el frente sea
  // cristalino y no una escalera de pixeles.
  vec2 px = vUv * uRes;
  vec2 warp = vec2(wl_noise(px * 0.045 + 3.1), wl_noise(px * 0.045 + 8.7)) - 0.5;
  vec2 s = texture2D(tState, vUv + warp * uStateTexel * 3.0).rg;
  float age = max(uTime - s.g, 0.0);
  // Alcanzado, con una rampa corta de llegada: el frente avanza a saltos de una iteracion y la rampa los funde.
  float reach = smoothstep(0.0, FLOOR, s.r) * smoothstep(0.0, 0.16, age + step(0.5, s.r));
  float core = smoothstep(FLOOR, 0.6, s.r);
  // La capa de hielo se derrite con la edad; cerca del trazo dura un poco mas.
  float frost = reach * (1.0 - smoothstep(uThaw * (0.35 + 0.25 * core), uThaw * (1.0 + 0.25 * core), age));
  // Cristales: venas finas y dispersas (crestas de ruido en dos orientaciones, enmascaradas por un ruido grande).
  vec2 p = px / 9.0;
  float n1 = wl_noise(p * vec2(0.55, 1.3));
  float n2 = wl_noise(p.yx * vec2(1.2, 0.45) + 3.3);
  float veins = max(1.0 - smoothstep(0.0, 0.03, abs(n1 - 0.5)), 0.7 * (1.0 - smoothstep(0.0, 0.025, abs(n2 - 0.5))));
  veins *= smoothstep(0.4, 0.85, wl_noise(p * 0.12 + 7.0));
  float grain = wl_noise(p * 3.1);
  vec2 refr = (vec2(wl_noise(p * 0.5 + 1.7), wl_noise(p * 0.5 + 9.2)) - 0.5) * frost * 0.006;
  vec3 scene = texture2D(tScene, vUv + refr).rgb;
  float lum = dot(scene, vec3(0.2126, 0.7152, 0.0722));
  // Escarcha: un velo cristalino sobre la escena (no una mancha gris).
  vec3 iced = mix(scene, vec3(lum) * 1.1, 0.3) + uIce * (veins * 0.1 + pow(grain, 6.0) * 0.08);
  vec3 col = mix(scene, iced, frost);
  // Frente: una linea HDR fina, cian, que chispea en las venas.
  float edge = reach * exp(-age * 22.0);
  col += mix(uIce, uEdge, 0.6) * edge * (0.35 + 2.4 * veins + 1.4 * pow(grain, 3.0));
  // Fuera del hielo: la puerta (un velo apenas visible de la escena).
  vec3 gate = uGate + scene * uVeil;
  gl_FragColor = vec4(mix(gate, col, reach), 1.0);
}
`

export interface FrostOptions {
  /** Resolución de la simulación respecto del lienzo (tier: 1/6 … 1/3). */
  scale: number
  /** Largo base del paso (texeles de simulación). */
  spread?: number
  /** Velocidad del frente (px CSS por segundo). */
  speed?: number
  /** Segundos que tarda en derretirse la capa de hielo. */
  thaw?: number
  ice?: string
  /** Color del frente. */
  edge?: string
  gate?: string
  /** Cuánto de la escena se intuye antes del revelado. */
  veil?: number
}

export type FrostPhase = 'idle' | 'running' | 'done'

export class FrostReveal {
  phase: FrostPhase = 'idle'
  /** Segundos desde la semilla. */
  time = 0
  readonly composite: FullscreenPass

  private state: PingPong
  private seedPass: FullscreenPass
  private propagate: FullscreenPass
  private scale: number
  private spread: number
  private speed: number
  private thaw: number
  /** Iteraciones (4 pasadas) por segundo y su acumulador. */
  private rate = 30
  private acc = 0
  private doneAt = Infinity
  private pending: Point[] | null = null
  private cssW = 1
  private cssH = 1
  /** El estado vacío ya se limpió (la composición en reposo lee ceros). */
  private cleared = false

  constructor(opts: FrostOptions) {
    this.scale = opts.scale
    this.spread = opts.spread ?? 1
    this.speed = opts.speed ?? 560
    this.thaw = opts.thaw ?? 1.6
    this.state = new PingPong(8, 8, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter })
    this.seedPass = new FullscreenPass({
      defines: DEFINES,
      fragmentShader: SEED_FRAG,
      uniforms: { uPoints: { value: Array.from({ length: MAX_POINTS }, () => new Vector2()) }, uCount: { value: 0 }, uRadius: { value: 4 } },
    })
    this.propagate = new FullscreenPass({
      defines: DEFINES,
      fragmentShader: PROPAGATE_FRAG,
      uniforms: { tState: { value: null }, uDir: { value: new Vector2(1, 0) }, uStep: { value: 1 }, uTime: { value: 0 } },
    })
    this.composite = new FullscreenPass({
      defines: DEFINES,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tScene: { value: null },
        tState: { value: null },
        uTime: { value: 0 },
        uThaw: { value: this.thaw },
        uVeil: { value: opts.veil ?? 0.06 },
        uIce: { value: new Color(opts.ice ?? '#BFEFFF') },
        uEdge: { value: new Color(opts.edge ?? '#00B4F0') },
        uGate: { value: new Color(opts.gate ?? '#05080B') },
        uRes: { value: new Vector2(1, 1) },
        uStateTexel: { value: new Vector2(1, 1) },
      },
    })
  }

  /** ¿Hace falta la pasada de composición este cuadro? */
  get active(): boolean {
    return this.phase !== 'done'
  }

  setSize(cssW: number, cssH: number, pixelW: number, pixelH: number): void {
    this.cssW = cssW
    this.cssH = cssH
    const w = Math.max(8, Math.round(cssW * this.scale * 2) / 2)
    const h = Math.max(8, Math.round(cssH * this.scale * 2) / 2)
    this.state.setSize(Math.round(w), Math.round(h))
    this.composite.uniforms.uStateTexel.value.set(1 / Math.round(w), 1 / Math.round(h))
    this.cleared = false
    // Una iteración (H, V y 2 diagonales, 2 vecinos por lado) avanza ~4,8 pasos en cada eje. Se ajusta el ritmo de
    // iteraciones para que el frente recorra `speed` px CSS por segundo a cualquier escala de simulación.
    const texelsPerCss = Math.round(w) / Math.max(1, cssW)
    this.rate = Math.min(60, Math.max(8, (this.speed * texelsPerCss) / (4.8 * this.spread)))
    this.composite.uniforms.uRes.value.set(pixelW, pixelH)
    // La simulación vive en la GPU con el tamaño viejo: si ya estaba corriendo, se termina el revelado.
    if (this.phase === 'running') this.revealAll()
  }

  setScale(scale: number): void {
    this.scale = scale
    this.setSize(this.cssW, this.cssH, this.composite.uniforms.uRes.value.x, this.composite.uniforms.uRes.value.y)
  }

  /** Siembra desde un trazo en px CSS (origen arriba-izquierda). */
  seed(points: readonly Point[]): void {
    const step = Math.max(1, (points.length - 1) / (MAX_POINTS - 1))
    const picked: Point[] = []
    for (let i = 0; i < points.length && picked.length < MAX_POINTS; i += step) picked.push(points[Math.min(points.length - 1, Math.round(i))])
    this.pending = picked
    this.phase = 'running'
    this.time = 0
    // Duración: el frente debe llegar a la esquina más lejana del trazo y luego derretirse (con margen).
    let far = 0
    for (const [x, y] of [[0, 0], [this.cssW, 0], [0, this.cssH], [this.cssW, this.cssH]]) {
      let near = Infinity
      for (const p of picked) near = Math.min(near, Math.hypot(p.x - x, p.y - y))
      far = Math.max(far, near)
    }
    this.doneAt = (far / this.speed) * 1.35 + this.thaw * 1.25 + 0.3
    this.acc = 1
  }

  /** Termina de golpe (saltos de depuración, resize, contexto perdido). */
  revealAll(): void {
    this.phase = 'done'
    this.pending = null
  }

  reset(): void {
    this.phase = 'idle'
    this.time = 0
    this.pending = null
    this.doneAt = Infinity
    this.cleared = false
  }

  /** Un paso de simulación: semilla (si hay) + 4 pasadas direccionales. */
  update(renderer: WebGLRenderer, dt: number): void {
    // En reposo el estado está vacío (la composición muestra solo la puerta); hecho, no hay nada que simular.
    if (this.phase !== 'running') return
    this.time += dt
    if (this.pending) {
      const u = this.seedPass.uniforms
      const sx = this.state.read.width / this.cssW
      const sy = this.state.read.height / this.cssH
      const pts = u.uPoints.value as Vector2[]
      this.pending.forEach((p, i) => pts[i].set(p.x * sx, (this.cssH - p.y) * sy))
      u.uCount.value = this.pending.length
      u.uRadius.value = Math.max(2.5, 10 * sx)
      this.seedPass.render(renderer, this.state.write)
      this.state.swap()
      this.pending = null
    }
    // Ritmo fijo en tiempo (no en cuadros): a lo sumo una iteración por cuadro, para no pasar el presupuesto de pasadas.
    this.acc = Math.min(this.acc + dt * this.rate, 2)
    if (this.time >= this.doneAt) this.phase = 'done'
    if (this.acc < 1) return
    this.acc -= 1
    const u = this.propagate.uniforms
    u.uTime.value = this.time
    u.uStep.value = this.spread
    for (const d of DIRS) {
      u.tState.value = this.state.read.texture
      ;(u.uDir.value as Vector2).copy(d)
      this.propagate.render(renderer, this.state.write)
      this.state.swap()
    }
  }

  /** Composición: escena + escarcha → target. */
  render(renderer: WebGLRenderer, scene: Texture, target: WebGLRenderTarget | null): void {
    const u = this.composite.uniforms
    u.tScene.value = scene
    u.tState.value = this.state.read.texture
    u.uTime.value = this.time
    if (this.phase === 'idle') this.clearState(renderer)
    this.composite.render(renderer, target)
  }

  private clearState(renderer: WebGLRenderer): void {
    if (this.cleared) return
    const prev = renderer.getRenderTarget()
    const color = renderer.getClearColor(new Color())
    const alpha = renderer.getClearAlpha()
    renderer.setClearColor(0x000000, 0)
    for (const rt of [this.state.read, this.state.write]) {
      renderer.setRenderTarget(rt)
      renderer.clear(true, false, false)
    }
    renderer.setClearColor(color, alpha)
    renderer.setRenderTarget(prev)
    this.cleared = true
  }

  warmupItems(target: WebGLRenderTarget | null) {
    return [this.seedPass.warmupItem(this.state.write), this.propagate.warmupItem(this.state.write), this.composite.warmupItem(target)]
  }

  dispose(): void {
    this.state.dispose()
    this.seedPass.dispose()
    this.propagate.dispose()
    this.composite.dispose()
  }
}
