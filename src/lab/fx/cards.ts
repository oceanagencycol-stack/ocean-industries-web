/**
 * Campo de tarjetas en UN solo `InstancedMesh` (una llamada de dibujo para todas: Premotio dibuja ~23 tarjetas así).
 *
 * - Atlas generado en un canvas en tiempo de ejecución (tipografía Geist + motivos procedurales): cero imágenes.
 * - Disposiciones intercambiables (anillo, rejilla, campo) interpoladas con GSAP: la transición mezcla la foto de donde
 *   estaba cada tarjeta con la disposición nueva calculada en vivo (los parámetros del scroll siguen actuando), con
 *   escalonado por índice y curva expo.
 * - Transparencia correcta en una sola llamada: las instancias se ordenan atrás → adelante en la CPU cada cuadro.
 * - Shader: esquinas redondeadas con borde suave (SDF + fwidth), aberración cromática en los bordes que crece con la
 *   velocidad de cada tarjeta, filo prismático iridiscente y niebla por profundidad.
 */
import {
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearMipmapLinearFilter,
  LinearFilter,
  Matrix4,
  type PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SRGBColorSpace,
  DoubleSide,
  Vector2,
  Vector3,
  NormalBlending,
} from 'three'
import { gsap } from 'gsap'

export type LayoutName = 'ring' | 'grid' | 'field'
export type Motif = 'contours' | 'rings' | 'waves' | 'dots' | 'rays' | 'grid'

export interface CardContent {
  title: string
  kicker: string
  motif: Motif
}

/** Tamaño de la tarjeta en unidades de mundo (2:3). */
export const CARD_W = 1.05
export const CARD_H = 1.575

export const ATLAS_COLS = 6
export const ATLAS_ROWS = 4

/* ------------------------------------------------------------------ */
/*  Atlas                                                              */
/* ------------------------------------------------------------------ */

/** PRNG determinista (los motivos son siempre iguales para la misma tarjeta). */
function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Espera a que Geist esté lista en los pesos que usa el atlas (si no, el canvas dibuja con la de respaldo). */
export async function fontsReady(weights = [300, 500, 600]): Promise<void> {
  if (!document.fonts) return
  await Promise.all(weights.map((w) => document.fonts.load(`${w} 40px Geist`).catch(() => [])))
}

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string }

function drawMotif(ctx: Ctx, motif: Motif, w: number, h: number, r: () => number): void {
  const cx = w * (0.38 + r() * 0.24)
  const cy = h * (0.3 + r() * 0.12)
  ctx.save()
  ctx.lineWidth = Math.max(1, w / 240)
  const line = (a: number) => `rgba(0, 180, 240, ${a})`
  switch (motif) {
    case 'contours':
      for (let k = 0; k < 16; k++) {
        const base = (k + 1) * w * 0.032
        ctx.beginPath()
        for (let s = 0; s <= 96; s++) {
          const a = (s / 96) * Math.PI * 2
          const rr = base * (1 + 0.14 * Math.sin(a * 3 + k * 0.5) + 0.06 * Math.sin(a * 7 - k))
          const x = cx + Math.cos(a) * rr
          const y = cy + Math.sin(a) * rr * 0.8
          if (s) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        }
        ctx.strokeStyle = line(0.12 + 0.5 * (1 - k / 16))
        ctx.stroke()
      }
      break
    case 'rings':
      for (let k = 0; k < 11; k++) {
        ctx.beginPath()
        ctx.setLineDash(k % 3 === 0 ? [] : [w * 0.01, w * 0.02 * (1 + (k % 4))])
        ctx.arc(cx, cy, (k + 1) * w * 0.045, 0, Math.PI * 2)
        ctx.strokeStyle = line(0.15 + 0.55 * (1 - k / 11))
        ctx.stroke()
      }
      ctx.setLineDash([])
      break
    case 'waves':
      for (let k = 0; k < 22; k++) {
        const y0 = h * 0.08 + k * h * 0.025
        const amp = h * 0.018 * (1 + Math.sin(k * 0.7))
        ctx.beginPath()
        for (let x = 0; x <= w; x += w / 60) {
          const y = y0 + Math.sin(x / w * Math.PI * 3 + k * 0.45) * amp
          if (x) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        }
        ctx.strokeStyle = line(0.1 + 0.5 * (k / 22))
        ctx.stroke()
      }
      break
    case 'dots': {
      const n = 14
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const x = w * 0.08 + (i / (n - 1)) * w * 0.84
          const y = h * 0.07 + (j / (n - 1)) * h * 0.5
          const d = Math.hypot(x - cx, y - cy) / (w * 0.5)
          const s = Math.max(0.4, (1 - d) * w * 0.012)
          ctx.beginPath()
          ctx.arc(x, y, s, 0, Math.PI * 2)
          ctx.fillStyle = line(0.2 + 0.6 * Math.max(0, 1 - d))
          ctx.fill()
        }
      }
      break
    }
    case 'rays':
      for (let k = 0; k < 40; k++) {
        const a = (k / 40) * Math.PI * 2 + r() * 0.05
        const r0 = w * 0.05
        const r1 = w * (0.25 + r() * 0.35)
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
        ctx.strokeStyle = line(0.12 + 0.45 * r())
        ctx.stroke()
      }
      break
    case 'grid': {
      // Retícula en perspectiva (un fondo marino visto en ángulo).
      const hy = h * 0.14
      for (let k = -10; k <= 10; k++) {
        ctx.beginPath()
        ctx.moveTo(w / 2 + k * w * 0.012, hy)
        ctx.lineTo(w / 2 + k * w * 0.12, h * 0.62)
        ctx.strokeStyle = line(0.25)
        ctx.stroke()
      }
      for (let k = 0; k < 12; k++) {
        const t = Math.pow(k / 11, 1.8)
        const y = hy + t * (h * 0.62 - hy)
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.strokeStyle = line(0.1 + 0.4 * t)
        ctx.stroke()
      }
      break
    }
  }
  ctx.restore()
}

/** Dibuja el atlas (cols × rows celdas 2:3) en un canvas de `size` px de lado. */
export async function buildCardAtlas(cards: readonly CardContent[], size: number): Promise<HTMLCanvasElement> {
  await fontsReady()
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d') as Ctx
  const cw = Math.floor(size / ATLAS_COLS)
  const ch = Math.floor(size / ATLAS_ROWS)
  const s = ch / 512
  ctx.fillStyle = '#05080B'
  ctx.fillRect(0, 0, size, size)
  cards.slice(0, ATLAS_COLS * ATLAS_ROWS).forEach((card, i) => {
    const x0 = (i % ATLAS_COLS) * cw
    const y0 = Math.floor(i / ATLAS_COLS) * ch
    const r = rng(1013 + i * 7919)
    ctx.save()
    ctx.translate(x0, y0)
    ctx.beginPath()
    ctx.rect(0, 0, cw, ch)
    ctx.clip()
    // Fondo: pizarra con un brillo cian donde está el motivo.
    const bg = ctx.createLinearGradient(0, 0, 0, ch)
    bg.addColorStop(0, '#12273A')
    bg.addColorStop(0.62, '#0E1A24')
    bg.addColorStop(1, '#091118')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, cw, ch)
    const glow = ctx.createRadialGradient(cw * 0.5, ch * 0.32, 0, cw * 0.5, ch * 0.32, cw * 0.75)
    glow.addColorStop(0, 'rgba(0, 180, 240, 0.20)')
    glow.addColorStop(1, 'rgba(0, 180, 240, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, cw, ch)
    drawMotif(ctx, card.motif, cw, ch, r)
    // Velo inferior para que el título se lea siempre.
    const veil = ctx.createLinearGradient(0, ch * 0.55, 0, ch)
    veil.addColorStop(0, 'rgba(9, 17, 24, 0)')
    veil.addColorStop(0.35, 'rgba(9, 17, 24, 0.85)')
    veil.addColorStop(1, 'rgba(9, 17, 24, 0.95)')
    ctx.fillStyle = veil
    ctx.fillRect(0, ch * 0.55, cw, ch * 0.45)
    // Tipografía: índice, marca, filete, título, bajada.
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = 'rgba(232, 244, 250, 0.86)'
    ctx.font = `500 ${Math.round(20 * s)}px Geist, system-ui, sans-serif`
    ctx.letterSpacing = `${(0.02 * 20 * s).toFixed(2)}px`
    ctx.fillText(String(i + 1).padStart(2, '0'), 22 * s, 40 * s)
    ctx.fillStyle = 'rgba(0, 180, 240, 0.95)'
    ctx.font = `600 ${Math.round(11 * s)}px Geist, system-ui, sans-serif`
    ctx.letterSpacing = `${(0.24 * 11 * s).toFixed(2)}px`
    ctx.textAlign = 'right'
    ctx.fillText('OCEAN', cw - 20 * s, 38 * s)
    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.fillRect(22 * s, ch * 0.72, cw - 44 * s, Math.max(1, s))
    ctx.fillStyle = '#F2F7FA'
    ctx.font = `300 ${Math.round(46 * s)}px Geist, system-ui, sans-serif`
    ctx.letterSpacing = `${(-0.03 * 46 * s).toFixed(2)}px`
    ctx.fillText(card.title, 20 * s, ch * 0.84)
    ctx.fillStyle = 'rgba(232, 244, 250, 0.58)'
    ctx.font = `400 ${Math.round(13 * s)}px Geist, system-ui, sans-serif`
    ctx.letterSpacing = `${(0.04 * 13 * s).toFixed(2)}px`
    ctx.fillText(card.kicker, 22 * s, ch * 0.92)
    // Filete interior.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)'
    ctx.lineWidth = Math.max(1, s)
    ctx.strokeRect(6 * s, 6 * s, cw - 12 * s, ch - 12 * s)
    ctx.restore()
  })
  ctx.letterSpacing = '0px'
  return canvas
}

/** Textura del atlas lista para subir (sRGB, mipmaps, anisotropía). */
export function atlasTexture(canvas: HTMLCanvasElement, anisotropy = 4): CanvasTexture {
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.generateMipmaps = true
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  t.anisotropy = anisotropy
  return t
}

/* ------------------------------------------------------------------ */
/*  Shader                                                             */
/* ------------------------------------------------------------------ */

const VERT = /* glsl */ `
attribute float aCell;
attribute float aSeed;
attribute float aVel;
uniform float uBend;
varying vec2 vUv;
varying float vCell;
varying float vSeed;
varying float vVel;
varying float vDepth;
varying float vGrazing;
void main() {
  vUv = uv;
  vCell = aCell;
  vSeed = aSeed;
  vVel = aVel;
  vec3 p = position;
  // Curvatura: en el anillo la tarjeta sigue el arco.
  p.z -= uBend * p.x * p.x * 0.32;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  vec3 n = normalize(normalMatrix * (mat3(instanceMatrix) * normal));
  vGrazing = 1.0 - abs(dot(n, normalize(-mv.xyz)));
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`

const FRAG = /* glsl */ `
uniform sampler2D tAtlas;
uniform vec2 uGrid;
uniform vec2 uCardSize;
uniform float uAberration;
uniform float uOpacity;
uniform float uTime;
uniform vec3 uRim;
uniform vec3 uFog;
uniform float uFogStart;
uniform float uFogDensity;
varying vec2 vUv;
varying float vCell;
varying float vSeed;
varying float vVel;
varying float vDepth;
varying float vGrazing;

float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 atlasUv(vec2 uv) {
  uv = clamp(uv, vec2(0.006), vec2(0.994));
  // La celda llega interpolada (5.9999): se redondea antes de dividir o la tarjeta lee la celda vecina.
  float cell = floor(vCell + 0.5);
  float row = floor(cell / uGrid.x + 0.0001);
  float col = cell - row * uGrid.x;
  return vec2((col + uv.x) / uGrid.x, 1.0 - (row + 1.0 - uv.y) / uGrid.y);
}

void main() {
  vec2 p = (vUv - 0.5) * uCardSize;
  float sd = sdRound(p, uCardSize * 0.5, 0.055 * uCardSize.x);
  float aa = fwidth(sd) * 1.25;
  float alpha = 1.0 - smoothstep(-aa, aa, sd);
  if (alpha < 0.003) discard;
  vec2 uv = vUv;
  if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
  vec2 c = uv - 0.5;
  // Aberracion cromatica: solo cerca de los bordes (el texto del centro queda limpio) y crece con la velocidad.
  float edge = smoothstep(0.32, 0.5, max(abs(c.x), abs(c.y)));
  vec2 off = c * edge * (0.006 * uAberration + 0.035 * vVel);
  vec3 col;
  col.r = texture2D(tAtlas, atlasUv(uv + off)).r;
  col.g = texture2D(tAtlas, atlasUv(uv)).g;
  col.b = texture2D(tAtlas, atlasUv(uv - off)).b;
  // Filo prismatico: banda fina dentro del borde con tono iridiscente que gira.
  float band = 1.0 - smoothstep(0.0, 0.016 * uCardSize.x + aa, -sd);
  float ang = atan(c.y, c.x) / 6.28318;
  vec3 prism = 0.5 + 0.5 * cos(6.28318 * (ang + uTime * 0.04 + vSeed + vec3(0.0, 0.33, 0.67)));
  prism = mix(uRim, prism, 0.35);
  col += prism * band * (0.22 + 1.1 * vGrazing);
  if (!gl_FrontFacing) col *= 0.16;
  float fog = 1.0 - exp(-uFogDensity * max(vDepth - uFogStart, 0.0));
  col = mix(col, uFog, fog);
  gl_FragColor = vec4(col, alpha * uOpacity * (1.0 - fog * 0.7));
}
`

/* ------------------------------------------------------------------ */
/*  Campo                                                              */
/* ------------------------------------------------------------------ */

export interface LayoutParams {
  /** Giro del anillo (rad). */
  spin: number
  /** Desplazamiento horizontal de la rejilla. */
  pan: number
  /** Fase de la ola de la rejilla. */
  wave: number
  /** Tiempo (flotación del campo). */
  time: number
}

export interface CardFieldOptions {
  count: number
  atlas: CanvasTexture
  aberration?: boolean
  fog?: string
}

interface Pose {
  p: Vector3
  q: Quaternion
  s: number
}

const _m = new Matrix4()
const _v = new Vector3()
const _e = new Quaternion()
const _s = new Vector3()
const AX = new Vector3(1, 0, 0)
const AY = new Vector3(0, 1, 0)
const AZ = new Vector3(0, 0, 1)

const easeExpoOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))

export class CardField {
  readonly mesh: InstancedMesh
  readonly material: ShaderMaterial
  readonly count: number
  layout: LayoutName = 'ring'
  readonly params: LayoutParams = { spin: 0, pan: 0, wave: 0, time: 0 }

  private geometry: PlaneGeometry
  private cell: Float32Array
  private seed: Float32Array
  private aCell: InstancedBufferAttribute
  private aSeed: InstancedBufferAttribute
  private aVel: InstancedBufferAttribute
  private from: Pose[]
  private cur: Pose[]
  private prevPos: Vector3[]
  private speed: Float32Array
  private depth: Float32Array
  private order: number[]
  private blend = { t: 1 }
  private tween: gsap.core.Tween | null = null
  private stagger = 0.45
  private rand: Float32Array
  private target: Pose = { p: new Vector3(), q: new Quaternion(), s: 1 }

  constructor(opts: CardFieldOptions) {
    const n = (this.count = opts.count)
    this.geometry = new PlaneGeometry(CARD_W, CARD_H, 14, 1)
    this.material = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: DoubleSide,
      blending: NormalBlending,
      uniforms: {
        tAtlas: { value: opts.atlas },
        uGrid: { value: new Vector2(ATLAS_COLS, ATLAS_ROWS) },
        uCardSize: { value: new Vector2(CARD_W, CARD_H) },
        uAberration: { value: opts.aberration === false ? 0 : 1 },
        uOpacity: { value: 1 },
        uTime: { value: 0 },
        uBend: { value: 1 },
        uRim: { value: new Color('#00B4F0') },
        uFog: { value: new Color(opts.fog ?? '#05080B') },
        uFogStart: { value: 9 },
        uFogDensity: { value: 0.09 },
      },
    })
    this.mesh = new InstancedMesh(this.geometry, this.material, n)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    // Las tarjetas se mueven por todo el espacio: sin culling de la caja de la geometría base.
    this.mesh.frustumCulled = false
    this.cell = new Float32Array(n)
    this.seed = new Float32Array(n)
    this.aCell = new InstancedBufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage)
    this.aSeed = new InstancedBufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage)
    this.aVel = new InstancedBufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage)
    this.geometry.setAttribute('aCell', this.aCell)
    this.geometry.setAttribute('aSeed', this.aSeed)
    this.geometry.setAttribute('aVel', this.aVel)
    const r = rng(42)
    this.rand = new Float32Array(n * 6)
    for (let i = 0; i < n * 6; i++) this.rand[i] = r()
    for (let i = 0; i < n; i++) {
      this.cell[i] = i % (ATLAS_COLS * ATLAS_ROWS)
      this.seed[i] = r()
    }
    this.from = Array.from({ length: n }, () => ({ p: new Vector3(), q: new Quaternion(), s: 1 }))
    this.cur = Array.from({ length: n }, () => ({ p: new Vector3(), q: new Quaternion(), s: 1 }))
    this.prevPos = Array.from({ length: n }, () => new Vector3())
    this.speed = new Float32Array(n)
    this.depth = new Float32Array(n)
    this.order = Array.from({ length: n }, (_, i) => i)
    for (let i = 0; i < n; i++) {
      this.pose(this.layout, i, this.cur[i])
      this.prevPos[i].copy(this.cur[i].p)
    }
  }

  get opacity(): number {
    return this.material.uniforms.uOpacity.value
  }
  set opacity(v: number) {
    this.material.uniforms.uOpacity.value = v
    this.mesh.visible = v > 0.001
  }

  /** Cambia de disposición con una transición escalonada (o de golpe). */
  setLayout(name: LayoutName, opts: { immediate?: boolean; duration?: number; stagger?: number } = {}): void {
    if (name === this.layout && !opts.immediate) return
    this.layout = name
    this.tween?.kill()
    if (opts.immediate) {
      this.blend.t = 1
      this.material.uniforms.uBend.value = name === 'ring' ? 1 : 0
      return
    }
    for (let i = 0; i < this.count; i++) {
      this.from[i].p.copy(this.cur[i].p)
      this.from[i].q.copy(this.cur[i].q)
      this.from[i].s = this.cur[i].s
    }
    this.stagger = opts.stagger ?? 0.45
    this.blend.t = 0
    const duration = opts.duration ?? 1.6
    this.tween = gsap.to(this.blend, { t: 1, duration, ease: 'none' })
    gsap.to(this.material.uniforms.uBend, { value: name === 'ring' ? 1 : 0, duration: duration * 0.7, ease: 'expo.out' })
  }

  /** Pose de la tarjeta `i` en una disposición (calculada en vivo con los parámetros). */
  private pose(layout: LayoutName, i: number, out: Pose): void {
    const n = this.count
    const P = this.params
    const rr = (k: number) => this.rand[i * 6 + k]
    out.s = 1
    switch (layout) {
      case 'ring': {
        const tilt = -0.2
        const a = (i / n) * Math.PI * 2 + P.spin
        const R = 4.8
        _v.set(Math.sin(a) * R, 0, Math.cos(a) * R)
        _e.setFromAxisAngle(AX, tilt)
        out.p.copy(_v).applyQuaternion(_e)
        out.q.setFromAxisAngle(AY, a).premultiply(_e)
        break
      }
      case 'grid': {
        const cols = 8
        const c = i % cols
        const row = Math.floor(i / cols)
        const ph = P.wave + c * 0.55 + row * 0.9
        out.p.set((c - (cols - 1) / 2) * 1.3 + P.pan, (1 - row) * 1.86, Math.sin(ph) * 0.3)
        out.q.setFromAxisAngle(AY, Math.sin(ph) * 0.1)
        break
      }
      case 'field': {
        const side = i % 2 ? 1 : -1
        const x = side * (1.25 + rr(0) * 4.3)
        const y = (rr(1) - 0.5) * 4.4 + Math.sin(P.time * 0.4 + i) * 0.07
        const z = 2.5 - (i / n) * 30 - rr(2) * 1.6
        out.p.set(x, y, z)
        out.q.setFromAxisAngle(AY, -side * (0.25 + rr(3) * 0.35))
        _e.setFromAxisAngle(AX, (rr(4) - 0.5) * 0.3)
        out.q.multiply(_e)
        _e.setFromAxisAngle(AZ, (rr(5) - 0.5) * 0.22)
        out.q.multiply(_e)
        break
      }
    }
  }

  /** Un cuadro: poses, velocidades, orden de profundidad y atributos. */
  update(dt: number, time: number, camera: PerspectiveCamera): void {
    if (!this.mesh.visible) return
    this.params.time = time
    this.material.uniforms.uTime.value = time
    const n = this.count
    const t = this.blend.t
    const S = this.stagger
    const target = this.target
    for (let i = 0; i < n; i++) {
      this.pose(this.layout, i, target)
      const c = this.cur[i]
      if (t >= 1) {
        c.p.copy(target.p)
        c.q.copy(target.q)
        c.s = target.s
      } else {
        // Escalonado: la tarjeta i arranca más tarde según su índice.
        const local = Math.min(1, Math.max(0, t * (1 + S) - S * (i / Math.max(1, n - 1))))
        const k = easeExpoOut(local)
        const f = this.from[i]
        c.p.lerpVectors(f.p, target.p, k)
        // En vuelo la tarjeta se acerca a la cámara (arco).
        c.p.z += Math.sin(local * Math.PI) * 0.9
        c.q.slerpQuaternions(f.q, target.q, k)
        c.s = f.s + (target.s - f.s) * k
      }
      const moved = dt > 0 ? c.p.distanceTo(this.prevPos[i]) / dt : 0
      this.speed[i] += (Math.min(moved * 0.12, 1.5) - this.speed[i]) * Math.min(1, dt * 8)
      this.prevPos[i].copy(c.p)
      // Profundidad en vista para ordenar.
      this.depth[i] = _s.copy(c.p).applyMatrix4(camera.matrixWorldInverse).z
    }
    // Atrás → adelante: la transparencia sale bien en una sola llamada.
    this.order.sort((a, b) => this.depth[a] - this.depth[b])
    const cells = this.aCell.array as Float32Array
    const seeds = this.aSeed.array as Float32Array
    const vels = this.aVel.array as Float32Array
    for (let slot = 0; slot < n; slot++) {
      const i = this.order[slot]
      const c = this.cur[i]
      _s.setScalar(c.s)
      _m.compose(c.p, c.q, _s)
      this.mesh.setMatrixAt(slot, _m)
      cells[slot] = this.cell[i]
      seeds[slot] = this.seed[i]
      vels[slot] = this.speed[i]
    }
    this.mesh.instanceMatrix.needsUpdate = true
    this.aCell.needsUpdate = true
    this.aSeed.needsUpdate = true
    this.aVel.needsUpdate = true
  }

  dispose(): void {
    this.tween?.kill()
    gsap.killTweensOf(this.material.uniforms.uBend)
    this.geometry.dispose()
    this.material.dispose()
    this.mesh.dispose()
  }
}
