/**
 * v7 · La forja: las rocas del fondo suben y arman la marca de OCEAN en 3D, en tiempo real (Three.js).
 *
 *  - La marca NO se redibuja: el símbolo y el logotipo salen tal cual de marca/v3 (`?raw`). Sus trazados dan los
 *    puntos donde se posa cada roca (muestreo con Path2D, regla evenodd) y, al final, el relieve sólido extruido.
 *  - ~2.000 rocas en un InstancedMesh (icosaedros deformados, sombreado plano) viajan desde el fondo hasta su sitio
 *    con el scroll de la sección; la luz del faro sigue al puntero; nieve marina y niebla del abismo.
 *  - Solo corre mientras la sección se ve. Movimiento reducido: la marca ya armada, quieta. Sin WebGL: no aparece.
 */
import {
  ACESFilmicToneMapping, AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DynamicDrawUsage,
  DoubleSide, ExtrudeGeometry, FogExp2, Group, IcosahedronGeometry, InstancedMesh, MathUtils, Matrix4, Mesh, MeshStandardMaterial,
  Object3D, PerspectiveCamera, Points, PointsMaterial, Quaternion, RepeatWrapping, SRGBColorSpace, Scene, SpotLight, Vector3,
  WebGLRenderer,
} from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import logoRaw from '../../marca/v3/logo-sin-r.svg?raw'
import symRaw from '../../marca/v3/simbolo-simetrico.svg?raw'

type Svg = { raw: string; vb: [number, number, number, number]; paths: { d: string; rule: CanvasFillRule }[] }

function parse(raw: string): Svg {
  const doc = new DOMParser().parseFromString(raw, 'image/svg+xml')
  const svg = doc.documentElement
  const vb = (svg.getAttribute('viewBox') ?? '0 0 1 1').split(/[\s,]+/).map(Number) as Svg['vb']
  const paths = [...doc.querySelectorAll('path')].map((p) => ({
    d: p.getAttribute('d') ?? '',
    rule: (p.getAttribute('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero') as CanvasFillRule,
  }))
  return { raw, vb, paths }
}

/** ruido de valor 3D barato y determinista para deformar las rocas */
function hash(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}

function rockGeometry(seed: number) {
  const g = new IcosahedronGeometry(1, 1)
  const pos = g.getAttribute('position') as BufferAttribute
  const v = new Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const n = 0.72 + hash(v.x * 3 + seed, v.y * 3, v.z * 3) * 0.42
    v.multiplyScalar(n)
    v.y *= 0.78
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

/** textura de piedra (ruido en capas) para el relieve sólido */
function stoneTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')!
  const img = x.createImageData(256, 256)
  for (let j = 0; j < 256; j++)
    for (let i = 0; i < 256; i++) {
      let v = 0
      let a = 1
      let f = 1 / 32
      for (let o = 0; o < 4; o++) {
        v += a * hash(Math.floor(i * f), Math.floor(j * f), o)
        a *= 0.5
        f *= 2
      }
      const k = (j * 256 + i) * 4
      const c8 = Math.round(90 + v * 70)
      img.data[k] = img.data[k + 1] = img.data[k + 2] = c8
      img.data[k + 3] = 255
    }
  x.putImageData(img, 0, 0)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(3, 3)
  return t
}

interface Layer {
  svg: Svg
  /** ancho en el mundo, centro (x, y) */
  w: number
  cx: number
  cy: number
}

export async function mountForja(stage: HTMLElement, section: HTMLElement, opts: { reduced: boolean }) {
  const canvas = document.createElement('canvas')
  canvas.className = 'forja__gl'
  canvas.setAttribute('aria-hidden', 'true')
  stage.prepend(canvas)

  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    canvas.remove()
    document.documentElement.classList.add('no-forja')
    return
  }
  const phone = innerWidth < 760
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = SRGBColorSpace

  const scene = new Scene()
  scene.fog = new FogExp2(new Color('#03060c'), 0.055)
  const camera = new PerspectiveCamera(34, 1, 0.1, 100)

  // ---- luces: luna fría arriba, faro que sigue al puntero, contraluz bruma
  scene.add(new AmbientLight(new Color('#6d8799'), 0.7))
  const key = new DirectionalLight(new Color('#e8eef3'), 2.4)
  key.position.set(-4, 7, 6)
  scene.add(key)
  const rim = new DirectionalLight(new Color('#b2c0cc'), 2.2)
  rim.position.set(3, 2, -6)
  scene.add(rim)
  const beam = new SpotLight(new Color('#ffffff'), 260, 40, 0.42, 0.65, 1.6)
  beam.position.set(-3, 2.5, 9)
  scene.add(beam)
  scene.add(beam.target)

  // ---- la marca: símbolo arriba, logotipo abajo (proporciones de marca/v3)
  const logo = parse(logoRaw)
  const sym = parse(symRaw)
  const W = phone ? 6.4 : 8.6
  const logoH = (W * logo.vb[3]) / logo.vb[2]
  const symW = W * 0.34
  const symH = (symW * sym.vb[3]) / sym.vb[2]
  const gap = W * 0.07
  const total = symH + gap + logoH
  const layers: Layer[] = [
    { svg: sym, w: symW, cx: 0, cy: total / 2 - symH / 2 },
    { svg: logo, w: W, cx: 0, cy: -total / 2 + logoH / 2 },
  ]

  // puntos donde se posa cada roca: la marca rasterizada con sus propios trazados
  const step = phone ? 0.105 : 0.082
  const targets: Vector3[] = []
  const probe = document.createElement('canvas').getContext('2d')!
  for (const L of layers) {
    const [vx, vy, vw, vh] = L.svg.vb
    const s = vw / L.w
    const hW = L.w
    const hH = (L.w * vh) / vw
    const p2d = L.svg.paths.map((p) => ({ p: new Path2D(p.d), rule: p.rule }))
    for (let y = -hH / 2; y <= hH / 2; y += step)
      for (let x = -hW / 2; x <= hW / 2; x += step) {
        const jx = x + (hash(x, y, 1) - 0.5) * step * 0.5
        const jy = y + (hash(x, y, 2) - 0.5) * step * 0.5
        const sx = vx + (jx + hW / 2) * s
        const sy = vy + (hH / 2 - jy) * s
        if (p2d.some(({ p, rule }) => probe.isPointInPath(p, sx, sy, rule)))
          targets.push(new Vector3(L.cx + jx, L.cy + jy, (hash(x, y, 3) - 0.5) * 0.09))
      }
  }

  // ---- las rocas
  const N = targets.length
  const DEBRIS = phone ? 260 : 520
  const count = N + DEBRIS
  const rockMat = new MeshStandardMaterial({ color: new Color('#8a98a4'), roughness: 0.9, metalness: 0.06, flatShading: true })
  const rocks = new InstancedMesh(rockGeometry(1.7), rockMat, count)
  rocks.instanceMatrix.setUsage(DynamicDrawUsage)
  const tint = new Color()
  for (let i = 0; i < count; i++) {
    const k = hash(i * 0.71, 3.3, 8.8)
    if (i < N) tint.setRGB(0.55 + k * 0.5, 0.6 + k * 0.5, 0.66 + k * 0.5)
    else tint.setRGB(0.16 + k * 0.14, 0.19 + k * 0.14, 0.23 + k * 0.14)
    rocks.setColorAt(i, tint)
  }
  scene.add(rocks)

  type R = { from: Vector3; to: Vector3; qFrom: Quaternion; qTo: Quaternion; s: number; delay: number; spin: Vector3; axis: Vector3 }
  const R: R[] = []
  const rnd = (i: number, k: number) => hash(i * 0.37, k * 1.13, 9.1)
  for (let i = 0; i < count; i++) {
    const isT = i < N
    const to = isT ? targets[i] : new Vector3((rnd(i, 1) - 0.5) * 34, -5.5 - rnd(i, 2) * 4, -10 - rnd(i, 3) * 10)
    // salen del lecho: abajo, dispersas, más lejos
    const from = new Vector3((rnd(i, 4) - 0.5) * 22, -5.2 - rnd(i, 5) * 3.5, -3 + (rnd(i, 6) - 0.5) * 12)
    const e = new Object3D()
    e.rotation.set(rnd(i, 7) * 6.28, rnd(i, 8) * 6.28, rnd(i, 9) * 6.28)
    const qFrom = e.quaternion.clone()
    e.rotation.set((rnd(i, 10) - 0.5) * 0.6, (rnd(i, 11) - 0.5) * 0.6, rnd(i, 12) * 6.28)
    const qTo = e.quaternion.clone()
    const s = isT ? step * (0.5 + rnd(i, 13) * 0.32) : 0.05 + rnd(i, 14) * 0.22
    // el orden: desde el centro hacia afuera, con algo de azar
    const delay = isT ? Math.min(1, to.length() / (W * 0.55)) * 0.55 + rnd(i, 15) * 0.25 : 0
    R.push({ from, to: isT ? to : from.clone().lerp(to, 0.5), qFrom, qTo, s, delay, spin: new Vector3(rnd(i, 16) - 0.5, rnd(i, 17) - 0.5, rnd(i, 18) - 0.5), axis: new Vector3(rnd(i, 16) - 0.5, rnd(i, 17) - 0.5, rnd(i, 18) - 0.5).normalize() })
  }

  // ---- el relieve sólido de la marca (aparece cuando las rocas ya casi llegaron)
  const stone = stoneTexture()
  const solidMat = new MeshStandardMaterial({
    color: new Color('#3b4650'), roughness: 0.95, metalness: 0.08, bumpMap: stone, bumpScale: 0.6, map: stone,
    transparent: true, opacity: 0, side: DoubleSide,
  })
  const solid = new Group()
  for (const L of layers) {
    const [vx, vy, vw, vh] = L.svg.vb
    const s = L.w / vw
    const data = new SVGLoader().parse(L.svg.raw)
    for (const path of data.paths) {
      const shapes = SVGLoader.createShapes(path)
      const geo = new ExtrudeGeometry(shapes, { depth: 0.16 / s, bevelEnabled: true, bevelThickness: 0.03 / s, bevelSize: 0.02 / s, bevelSegments: 2, curveSegments: 18 })
      const m = new Mesh(geo, solidMat)
      m.scale.set(s, -s, s)
      m.position.set(L.cx - (vx + vw / 2) * s, L.cy + (vy + vh / 2) * s, -0.1)
      solid.add(m)
    }
  }
  scene.add(solid)

  // ---- nieve marina
  const snowN = phone ? 500 : 1100
  const sp = new Float32Array(snowN * 3)
  for (let i = 0; i < snowN; i++) {
    sp[i * 3] = (hash(i, 1, 2) - 0.5) * 30
    sp[i * 3 + 1] = (hash(i, 3, 4) - 0.5) * 18
    sp[i * 3 + 2] = (hash(i, 5, 6) - 0.5) * 20
  }
  const snowGeo = new BufferGeometry()
  snowGeo.setAttribute('position', new BufferAttribute(sp, 3))
  const snow = new Points(snowGeo, new PointsMaterial({ color: new Color('#dfe7ee'), size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }))
  scene.add(snow)

  // ---- tamaño
  function size() {
    const w = stage.clientWidth
    const h = stage.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // que la marca quepa con aire en cualquier proporción
    const fitH = total * (phone ? 2.3 : 2.05)
    const fitW = (W * 1.3) / camera.aspect
    const need = Math.max(fitH, fitW)
    camera.userData.dist = need / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2))
    // la niebla se ajusta a la distancia: la marca siempre se lee, el fondo se pierde
    ;(scene.fog as FogExp2).density = 0.85 / (camera.userData.dist as number) / 1.9
    camera.updateProjectionMatrix()
  }
  size()
  addEventListener('resize', size)

  // ---- puntero (faro y leve paralaje)
  let px = 0
  let py = 0
  let tx = 0
  let ty = 0
  section.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect()
    tx = ((e.clientX - r.left) / r.width) * 2 - 1
    ty = ((e.clientY - r.top) / r.height) * 2 - 1
  }, { passive: true })

  // ---- progreso de la sección
  function progress() {
    if (opts.reduced) return 1
    const r = section.getBoundingClientRect()
    const run = section.offsetHeight - innerHeight
    return MathUtils.clamp(-r.top / Math.max(1, run), 0, 1)
  }

  const m4 = new Matrix4()
  const q = new Quaternion()
  const qs = new Quaternion()
  const pos = new Vector3()
  const scl = new Vector3()
  const ease = (t: number) => 1 - Math.pow(1 - t, 3)
  let visible = false
  let lastP = -1
  const t0 = performance.now()

  function frame() {
    const now = (performance.now() - t0) / 1000
    const p = progress()
    const a = MathUtils.smoothstep(p, 0.04, 0.78)
    section.style.setProperty('--fp', p.toFixed(3))
    stage.classList.toggle('is-formed', a > 0.97)

    for (let i = 0; i < count; i++) {
      const r = R[i]
      const isT = i < N
      const t = isT ? ease(MathUtils.clamp((a - r.delay * 0.62) / 0.38, 0, 1)) : a
      pos.lerpVectors(r.from, r.to, t)
      if (isT && t < 1) {
        // en el viaje: un arco que sube y se abre, como arrastrado por una corriente
        const arc = Math.sin(t * Math.PI)
        pos.x += r.spin.x * arc * 2.2
        pos.y += arc * 1.4
        pos.z += r.spin.z * arc * 2.6
      }
      if (!isT) {
        pos.y += Math.sin(now * 0.3 + i) * 0.08
        pos.x += Math.sin(now * 0.11 + i * 0.7) * 0.15
      }
      q.slerpQuaternions(r.qFrom, r.qTo, isT ? t : 0.2)
      if (!opts.reduced) {
        const wob = (isT ? 1 - t : 1) * 0.6 + 0.02
        q.multiply(qs.setFromAxisAngle(r.axis, now * wob * (0.5 + Math.abs(r.spin.z))))
      }
      const sc = r.s * (isT ? 0.85 + 0.15 * t : 1)
      scl.set(sc, sc, sc)
      m4.compose(pos, q, scl)
      rocks.setMatrixAt(i, m4)
    }
    rocks.instanceMatrix.needsUpdate = true

    solidMat.opacity = MathUtils.smoothstep(a, 0.82, 1) * 0.92
    solid.position.z = -0.16 - 0.25 * (1 - MathUtils.smoothstep(a, 0.82, 1))

    // cámara: baja un poco desde el lecho y se acerca mientras se arma
    px += (tx - px) * 0.05
    py += (ty - py) * 0.05
    const d = camera.userData.dist as number
    const lift = total * (phone ? 0.34 : 0.27)
    camera.position.set(px * 0.9, -lift - 1.2 * (1 - a) - py * 0.5, d * (1.16 - 0.16 * a))
    camera.lookAt(0, -lift - 0.6 * (1 - a), 0)
    beam.position.set(camera.position.x - 2.2 + px * 3, 2.4 - py * 2, d * 0.9)
    beam.target.position.set(px * W * 0.42, -py * total * 0.4, 0)
    beam.intensity = (140 + 220 * a) * Math.pow(d / 14, 2)

    const sAttr = snowGeo.getAttribute('position') as BufferAttribute
    if (!opts.reduced) {
      for (let i = 0; i < snowN; i++) {
        let y = sAttr.getY(i) - 0.004
        if (y < -9) y = 9
        sAttr.setY(i, y)
      }
      sAttr.needsUpdate = true
    }
    renderer.render(scene, camera)
    lastP = p
    if (visible && !opts.reduced) requestAnimationFrame(frame)
  }

  new IntersectionObserver(([en]) => {
    const was = visible
    visible = en.isIntersecting
    if (visible && !was) requestAnimationFrame(frame)
  }, { rootMargin: '120px' }).observe(section)
  if (opts.reduced) {
    frame()
    addEventListener('resize', () => frame())
  }
  void lastP
  document.documentElement.classList.add('has-forja')
}
