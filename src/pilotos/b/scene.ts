/**
 * Piloto B · el símbolo oficial de OCEAN en cristal, en el mar de noche.
 *
 * - Fondo: el abismo del kit web de Ocean (procedural, un triángulo de pantalla completa), en OCEAN Azul, con una
 *   línea de horizonte y anillos de sonar que nacen detrás del cristal. Es opaco a propósito: Three.js solo refracta lo
 *   opaco, y así el cristal parte la luz que hay detrás (sin eso, sobre un lienzo transparente, parece plástico).
 * - El cristal: las dos mitades de marca/v3/simbolo-simetrico.svg (no se redibuja), extruidas con bisel, en cristal
 *   físico con un tinte azul que crece con el grosor (atenuación), barniz y dispersión.
 * - La voz: la envolvente de la llamada enciende el horizonte y los anillos (cian cuando habla la IA, blanco cuando
 *   habla la persona). El cristal refracta esa luz: se enciende sin volverse una lámpara.
 * - El scroll mueve, parte y vuelve a juntar las mitades; el puntero lo inclina. Solo dibuja cuando hace falta.
 */
import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Points, Scene, ShaderMaterial,
  SRGBColorSpace, Vector2, Vector3, WebGLRenderer, Box3,
} from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import symRaw from '../../../marca/v3/simbolo-simetrico.svg?raw'
import { loop, ORDER } from '../../lab/core/loop'
import type { Quality } from '../../lab/core/quality'

export interface SceneState {
  /** posición del símbolo en fracciones de la pantalla (x: −0,5..0,5 del ancho; y: del alto, + arriba) */
  x: number
  y: number
  scale: number
  /** 0 = juntas, 1 = mitades separadas */
  split: number
  /** −1 adelanta la mitad izquierda, +1 la derecha */
  focus: number
  voice: number
  /** 0 = la persona (blanco), 1 = la IA (cian) */
  who: number
  /** profundidad del recorrido, 0..1 (el fondo se oscurece al bajar) */
  depth: number
}

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
`

const SEA_FRAG = /* glsl */ `
uniform float uTime, uVoice, uWho, uDepth;
uniform vec2 uRes, uCenter;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  vec3 black = vec3(0.012, 0.022, 0.032);
  vec3 cobalt = vec3(0.043, 0.172, 0.694);
  vec3 deep = vec3(0.012, 0.098, 0.357);
  vec3 cyan = vec3(0.0, 0.706, 0.941);
  vec3 ice = vec3(0.796, 0.914, 0.992);
  vec3 voiceCol = mix(ice, cyan, uWho);

  // el mar: de un azul profundo arriba al negro abajo; al bajar en la página, todo se hunde un poco
  float y = uv.y;
  vec3 col = mix(black, deep * 0.75, smoothstep(-0.1, 1.2, y) * (1.0 - 0.55 * uDepth));

  // haces de luz desde la superficie (kit: abyss)
  vec2 o = vec2(0.5 + sin(uTime * 0.05) * 0.06, 1.45);
  vec2 d = (uv - o) * vec2(aspect, 1.0);
  float ang = atan(d.x, -d.y);
  float rays = pow(0.5 + 0.5 * sin(ang * 23.0 + uTime * 0.21), 6.0) * 0.6
             + pow(0.5 + 0.5 * sin(ang * 37.0 - uTime * 0.17 + 1.3), 8.0) * 0.45
             + pow(0.5 + 0.5 * sin(ang * 11.0 + uTime * 0.09 + 2.1), 4.0) * 0.35;
  float fall = smoothstep(1.8, 0.3, length(d)) * smoothstep(-0.2, 0.95, y);
  col += mix(cobalt, cyan, 0.35) * rays * fall * 0.16 * (1.0 - 0.7 * uDepth);

  // detrás del cristal: un resplandor que respira con la voz
  vec2 c = (uv - uCenter) * vec2(aspect, 1.0);
  float r = length(c);
  col += cobalt * exp(-r * r * 7.0) * (0.12 + 0.35 * uVoice);
  col += voiceCol * exp(-r * r * 22.0) * (0.06 + 0.5 * uVoice);

  // el horizonte: una línea de luz que el cristal parte (más intensa con la voz)
  float px = 1.0 / uRes.y;
  float dy = uv.y - uCenter.y + sin(uv.x * aspect * 5.0 + uTime * 0.5) * 0.0015;
  float hfade = exp(-abs(c.x) * 0.9);
  col += voiceCol * (exp(-abs(dy) / (1.4 * px)) * 0.9 + exp(-abs(dy) * 60.0) * 0.12) * hfade * (0.35 + 1.1 * uVoice);

  // anillos de sonar: nacen en el centro y se van; la voz los aviva
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float rr = fract(uTime * 0.11 + fi / 3.0);
    float ring = exp(-abs(r - rr * 0.95) / (1.6 * px)) * (1.0 - rr) * (1.0 - rr);
    col += mix(cyan, voiceCol, 0.5) * ring * (0.16 + 0.9 * uVoice);
  }

  // grano fino y viñeta
  col *= 0.9 + 0.1 * vn(uv * vec2(aspect, 1.0) * 3.0 + uTime * 0.03);
  col += (h21(uv * uRes + fract(uTime)) - 0.5) * 0.012;
  col *= 1.0 - 0.35 * pow(length((uv - 0.5) * vec2(1.0, 1.2)), 2.0);
  gl_FragColor = vec4(col, 1.0);
}
`

const PLANK_VERT = /* glsl */ `
attribute float aSize; attribute float aPhase;
uniform float uTime, uPx;
varying float vA;
void main() {
  vec3 p = position;
  p.y = mod(p.y + uTime * 0.05 * (0.4 + aPhase) + 7.0, 14.0) - 7.0;
  p.x += sin(uTime * 0.2 + aPhase * 6.2831) * 0.15;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float z = -mv.z;
  gl_PointSize = uPx * aSize * (9.0 / max(z, 0.6));
  vA = (0.55 + 0.45 * sin(uTime * (0.7 + aPhase * 1.6) + aPhase * 40.0)) * smoothstep(30.0, 7.0, z) * smoothstep(1.0, 3.0, z);
  gl_Position = projectionMatrix * mv;
}`
const PLANK_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity; varying float vA;
void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a *= a * vA * uOpacity; gl_FragColor = vec4(uColor * a * 1.6, a); }`

function halves(): ExtrudeGeometry[] {
  const vb = (symRaw.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 1 1').split(/[\s,]+/).map(Number)
  const d = symRaw.match(/ d="([^"]+)"/)?.[1] ?? ''
  const parts = d.match(/M[^M]+/g) ?? [d]
  const loader = new SVGLoader()
  const cx = vb[0] + vb[2] / 2
  const cy = vb[1] + vb[3] / 2
  const k = 2 / vb[2]
  return parts.map((p) => {
    const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}"><path d="${p}"/></svg>`)
    const shapes = data.paths.flatMap((path) => SVGLoader.createShapes(path))
    const g = new ExtrudeGeometry(shapes, { depth: 60, bevelEnabled: true, bevelThickness: 26, bevelSize: 14, bevelSegments: 12, curveSegments: 64 })
    g.translate(-cx, -cy, -30)
    g.scale(k, -k, -k) // dos ejes negativos: el SVG va con y hacia abajo y así el orden de las caras no se invierte
    g.computeVertexNormals()
    return g
  })
}

/** el estudio que se refleja: negro con pocas cajas de luz, una de ellas cian (la firma de la voz) */
function studio(): Scene {
  const s = new Scene()
  s.background = new Color('#02050a')
  const box = (w: number, h: number, c: string, i: number, x: number, y: number, z: number, ry = 0, rx = 0) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(i), side: DoubleSide }))
    m.position.set(x, y, z)
    m.rotation.set(rx, ry, 0)
    s.add(m)
  }
  box(1.4, 7, '#ffffff', 6, -5.5, 0.5, 1.5, Math.PI / 2)
  box(1.1, 7, '#7fc8ff', 3.4, 5.5, 0.2, -1, -Math.PI / 2)
  box(9, 0.6, '#ffffff', 7, 0, 5.2, 0.5, 0, Math.PI / 2)
  box(6, 0.3, '#00b4f0', 5, 0, -1.8, -6)
  box(2.2, 2.2, '#cbe9fd', 1.4, 2.5, 2.5, 6, Math.PI)
  // detrás de la cámara: dos franjas que la cara plana del cristal refleja; al girar, la luz le barre la cara
  box(1.6, 18, '#ffffff', 2.6, -3.2, 0, 7.5, Math.PI + 0.35, 0)
  box(0.7, 18, '#9fdcff', 1.8, 3.6, 0, 7, Math.PI - 0.3, 0)
  box(18, 1.2, '#ffffff', 1.2, 0, 4.5, 7.5, Math.PI, 0.5)
  return s
}

export function mountScene(canvas: HTMLCanvasElement, read: () => SceneState, opts: { mobile: boolean; quality: Quality }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
  // DPR del kit (T8): tope por tier y por área; la transmisión dibuja la escena dos veces, así que un escalón menos
  const dprFor = () => Math.min(opts.quality.dpr(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight), opts.mobile ? 1.5 : 1.75)
  let dpr = dprFor()
  renderer.setPixelRatio(dpr)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.outputColorSpace = SRGBColorSpace

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(studio(), 0.02).texture
  pmrem.dispose()
  const camera = new PerspectiveCamera(30, 1, 0.1, 100)
  camera.position.set(0, 0, 9)

  // el mar
  const tri = new BufferGeometry()
  tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  tri.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2))
  const sea = new Mesh(
    tri,
    new ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: SEA_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 }, uVoice: { value: 0 }, uWho: { value: 1 }, uDepth: { value: 0 },
        uRes: { value: new Vector2(1, 1) }, uCenter: { value: new Vector2(0.5, 0.5) },
      },
    }),
  )
  sea.frustumCulled = false
  sea.renderOrder = -100
  scene.add(sea)
  const U = sea.material.uniforms

  // nieve marina
  const N = opts.mobile ? 260 : 520
  const pos = new Float32Array(N * 3), size = new Float32Array(N), phase = new Float32Array(N)
  let sd = 11
  const rnd = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646
  for (let i = 0; i < N; i++) {
    pos.set([(rnd() - 0.5) * 22, (rnd() - 0.5) * 14, 6 - rnd() * 30], i * 3)
    size[i] = 0.3 + Math.pow(rnd(), 3) * 1.5
    phase[i] = rnd()
  }
  const pg = new BufferGeometry()
  pg.setAttribute('position', new BufferAttribute(pos, 3))
  pg.setAttribute('aSize', new BufferAttribute(size, 1))
  pg.setAttribute('aPhase', new BufferAttribute(phase, 1))
  const plankton = new Points(
    pg,
    new ShaderMaterial({
      vertexShader: PLANK_VERT, fragmentShader: PLANK_FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uColor: { value: new Color('#9fd8ff') }, uOpacity: { value: 0.8 } },
    }),
  )
  plankton.frustumCulled = false
  scene.add(plankton)

  // el cristal
  const glass = new MeshPhysicalMaterial({
    color: new Color('#ffffff'),
    metalness: 0,
    roughness: 0.015,
    transmission: 1,
    thickness: 1.5,
    ior: 1.52,
    dispersion: 0.55,
    attenuationColor: new Color('#9cc9ff'),
    attenuationDistance: 3.2,
    clearcoat: 1,
    iridescence: 0.35,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [180, 520],
    clearcoatRoughness: 0.03,
    specularIntensity: 1,
    specularColor: new Color('#e8f6ff'),
    envMapIntensity: 2.4,
  })
  const sym = new Group()
  scene.add(sym)
  const geos = halves()
  // el orden de las mitades en el SVG: la de menor x es la izquierda
  const centers = geos.map((g) => {
    g.computeBoundingBox()
    return g.boundingBox!.getCenter(new Vector3()).x
  })
  const pivots = geos.map((g) => {
    const pv = new Group()
    pv.add(new Mesh(g, glass))
    sym.add(pv)
    return pv
  })
  const sideOf = (i: number) => (centers[i] < 0 ? -1 : 1)
  const symSize = new Box3().setFromObject(sym).getSize(new Vector3())

  // ---- tamaño ----
  let W = 1, H = 1, visH = 1, visW = 1
  const resize = () => {
    dpr = dprFor()
    renderer.setPixelRatio(dpr)
    W = canvas.clientWidth
    H = canvas.clientHeight
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    camera.updateProjectionMatrix()
    visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z
    visW = visH * camera.aspect
    U.uRes.value.set(W * dpr, H * dpr)
    plankton.material.uniforms.uPx.value = dpr * Math.min(1.4, Math.max(0.8, H / 900))
  }
  new ResizeObserver(resize).observe(canvas)
  resize()

  // ---- puntero ----
  let px = 0, py = 0
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    px = (e.clientX / innerWidth) * 2 - 1
    py = (e.clientY / innerHeight) * 2 - 1
  }, { passive: true })

  // ---- bucle ----
  const cur = { x: 0, y: 0, scale: 1, split: 0, focus: 0, voice: 0, who: 1, depth: 0, rx: 0, ry: 0, spin: 0 }
  let first = true
  let visible = true
  let readyRes: () => void
  const ready = new Promise<void>((r) => (readyRes = r))
  document.addEventListener('visibilitychange', () => (visible = !document.hidden))
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting && !document.hidden))
  io.observe(canvas)

  const k = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
  // tiers por tiempo de cuadro (T7): si baja, baja el DPR; la historia no cambia
  opts.quality.on(() => resize())

  function frame(dt: number, t: number) {
    if (!visible && !first) return
    const s = read()
    const kk = k(3.2, dt)
    cur.x += (s.x - cur.x) * kk
    cur.y += (s.y - cur.y) * kk
    cur.scale += (s.scale - cur.scale) * kk
    cur.split += (s.split - cur.split) * k(2.6, dt)
    cur.focus += (s.focus - cur.focus) * k(2.6, dt)
    cur.voice += (s.voice - cur.voice) * k(s.voice > cur.voice ? 18 : 6, dt)
    cur.who += (s.who - cur.who) * k(5, dt)
    cur.depth += (s.depth - cur.depth) * kk
    cur.rx += (py * 0.22 - cur.rx) * k(2.2, dt)
    cur.ry += (px * 0.34 - cur.ry) * k(2.2, dt)
    cur.spin += dt * (0.16 + cur.voice * 0.5)

    // dónde va el símbolo
    const fit = Math.min(visH * 0.46, (visW * 0.62) / (symSize.x / symSize.y)) / symSize.y
    sym.position.set(cur.x * visW, cur.y * visH, 0)
    sym.scale.setScalar(fit * cur.scale * (1 + cur.voice * 0.035))
    sym.rotation.set(cur.rx + Math.sin(t * 0.37) * 0.06, cur.ry + Math.sin(cur.spin) * 0.42, Math.sin(t * 0.23) * 0.025)
    pivots.forEach((pv, i) => {
      const side = sideOf(i)
      const sp = cur.split
      const fwd = side * cur.focus // 1 = esta mitad adelante
      pv.position.set(side * sp * 0.62, 0, sp * (0.35 * fwd - 0.12))
      pv.rotation.set(0, side * sp * 0.55 + sp * fwd * 0.1, 0)
      pv.scale.setScalar(1 + sp * 0.12 * Math.max(0, fwd))
    })
    glass.envMapIntensity = 1.7 + cur.voice * 1.4

    // el centro del cristal en pantalla, para el horizonte y los anillos
    const sp = sym.position.clone().project(camera)
    U.uCenter.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5)
    U.uTime.value = t
    U.uVoice.value = cur.voice
    U.uWho.value = cur.who
    U.uDepth.value = cur.depth
    plankton.material.uniforms.uTime.value = t

    renderer.render(scene, camera)
    if (first) {
      first = false
      loop.afterNextRender(() => readyRes())
    } else opts.quality.sample(dt * 1000)
  }
  // precalentar los shaders antes del primer cuadro (T9)
  renderer.compileAsync(scene, camera).catch(() => {}).finally(() => loop.add(frame, ORDER.render))
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
  return { ready }
}
