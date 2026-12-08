/**
 * v16 · El archipiélago de luces (/trabajo): América de noche, de la órbita a la calle.
 *
 * Un solo globo (radio R = 100; 1 unidad ≈ 63,7 km) con datos reales: las luces de las ciudades (NASA, monocromo), el
 * relieve (exagerado ×EXAG y con crestas de ruido para la escala cercana) y la costa de Natural Earth (1:50m para el
 * continente, 1:10m en el Pacífico colombiano y Miami). La malla es más densa donde la cámara baja.
 *
 * El recorrido: la órbita (toda América, dos focos encendidos) → se atraviesan las nubes → el Pacífico colombiano (Cali,
 * Guapi, Buenaventura) → el cruce sobre el Caribe → Miami (cuatro luces) → de vuelta a la órbita, con «tu luz».
 * En cada lugar sube una columna de luz y se abren las dos pantallas con el sistema real (computador y teléfono).
 *
 * Render: WebGPURenderer de Three.js con materiales TSL: WebGPU donde existe y WebGL2 donde no (el mismo código).
 * Monocromo de la casa: el color solo lo ponen las capturas de los clientes.
 */
import * as THREE from 'three/webgpu'
import * as TSL from 'three/tsl'
import { ISLES, STOPS } from './isles'
import { REGION, DETALLES } from './geo'

// Los tipos de TSL son muy estrictos con los nodos encadenados; aquí se usan sin tipos (el resultado sí va tipado).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const T: any = TSL
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any

export interface AmericaOptions {
  canvas: HTMLCanvasElement
  /** una etiqueta HTML por lugar (número y nombre), proyectada sobre su luz */
  tags: HTMLElement[]
  narrow: () => boolean
  low: boolean
  /** zonas de texto visibles: ninguna etiqueta se dibuja encima */
  avoid: () => DOMRect[]
  /** la luz del visitante (aproximada por su zona horaria), con su etiqueta */
  you?: { lat: number; lon: number; tag: HTMLElement | null } | null
}

export interface America {
  setProgress(u: number): void
  /** dónde mira la cámara (para el minimapa) */
  camGeo(): { lat: number; lon: number }
  /** 'webgpu' | 'webgl2' */
  backend: string
  dispose(): void
}

const R = 100
const KM = 6371 / R
/** exageración vertical del relieve */
const EXAG = 5
const M2U = EXAG / (KM * 1000)
const D2R = Math.PI / 180

const SPACE = new THREE.Color('#03060c')
const ABYSS = new THREE.Color('#06141d')
const SLATE = new THREE.Color('#2b404f')
const MIST = new THREE.Color('#b2c0cc')
const SNOW = new THREE.Color('#e0e7ed')

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

/** dirección unitaria de (lat, lon): lon 0 → +Z, 90° E → +X, norte → +Y */
function dir(lat: number, lon: number, out = new THREE.Vector3()): THREE.Vector3 {
  const la = lat * D2R
  const lo = lon * D2R
  return out.set(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo))
}
function toGeo(v: THREE.Vector3): { lat: number; lon: number } {
  const n = v.clone().normalize()
  return { lat: Math.asin(n.y) / D2R, lon: Math.atan2(n.x, n.z) / D2R }
}

/** Los cortes de la malla en un eje: una base uniforme y zonas densas donde la cámara baja. */
function axis(from: number, to: number, base: number, dense: [number, number, number][]): number[] {
  const v: number[] = []
  for (let x = from; x <= to + 1e-9; x += base) v.push(x)
  for (const [a, b, st] of dense) for (let x = a; x <= b + 1e-9; x += st) v.push(x)
  v.sort((p, q) => p - q)
  const out: number[] = []
  for (const x of v) if (!out.length || x - out[out.length - 1] > 1e-6) out.push(x)
  return out
}

function globeGeometry(q: 'hi' | 'mid' | 'lo'): THREE.BufferGeometry {
  const b = q === 'hi' ? 0.5 : q === 'mid' ? 0.8 : 1.2
  const dz = q === 'hi' ? 1 : q === 'mid' ? 1.6 : 2.4
  const lons = axis(-180, 180, b, [
    [-79.6, -75.2, 0.02 * dz],
    [-81.0, -79.7, 0.01 * dz],
  ])
  const lats = axis(-90, 90, b, [
    [1.2, 5.4, 0.02 * dz],
    [25.0, 26.3, 0.01 * dz],
  ])
  const nx = lons.length
  const ny = lats.length
  const pos = new Float32Array(nx * ny * 3)
  const nor = new Float32Array(nx * ny * 3)
  const geo = new Float32Array(nx * ny * 2)
  const v = new THREE.Vector3()
  let i = 0
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) {
      dir(lats[y], lons[x], v)
      pos[i * 3] = v.x * R
      pos[i * 3 + 1] = v.y * R
      pos[i * 3 + 2] = v.z * R
      nor[i * 3] = v.x
      nor[i * 3 + 1] = v.y
      nor[i * 3 + 2] = v.z
      geo[i * 2] = lons[x]
      geo[i * 2 + 1] = lats[y]
      i++
    }
  const idx = new Uint32Array((nx - 1) * (ny - 1) * 6)
  let k = 0
  for (let y = 0; y < ny - 1; y++)
    for (let x = 0; x < nx - 1; x++) {
      const a = y * nx + x
      const c = a + nx
      idx[k++] = a
      idx[k++] = a + 1
      idx[k++] = c
      idx[k++] = a + 1
      idx[k++] = c + 1
      idx[k++] = c
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('aGeo', new THREE.BufferAttribute(geo, 2))
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  g.computeBoundingSphere()
  return g
}

/** El relieve en la CPU (para poner las luces, las pantallas y que la cámara nunca entre en la montaña). */
class Relief {
  private data: Uint8ClampedArray | null = null
  private w = 0
  private h = 0
  set(img: HTMLImageElement | ImageBitmap) {
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const ctx = c.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    this.data = ctx.getImageData(0, 0, c.width, c.height).data
    this.w = c.width
    this.h = c.height
  }
  /** altura del terreno en unidades del mundo (ya exagerada); 0 en el mar o sin datos */
  at(lat: number, lon: number): number {
    if (!this.data) return 0
    const [w, s, e, n] = REGION
    const u = (lon - w) / (e - w)
    const v = (n - lat) / (n - s)
    if (u < 0 || u > 1 || v < 0 || v > 1) return 0
    const x = Math.min(this.w - 1, Math.max(0, Math.round(u * (this.w - 1))))
    const y = Math.min(this.h - 1, Math.max(0, Math.round(v * (this.h - 1))))
    return this.data[(y * this.w + x) * 4] * 36 * M2U
  }
}

interface Key {
  lat: number
  lon: number
  /** distancia de la cámara al punto mirado */
  dist: number
  /** grados sobre el horizonte local */
  pitch: number
  /** rumbo de la mirada, grados desde el norte */
  head: number
  /** altura del punto mirado sobre el mar (unidades) */
  ty: number
}

interface Screens {
  group: THREE.Group
  desk: THREE.Mesh
  tel: THREE.Mesh
  telFrame: THREE.Line
  frames: THREE.LineBasicMaterial
  beam: THREE.LineBasicMaterial
  u: { op: N; wipe: N; has: N; tex: N }[]
  loaded: boolean
}

export async function mountAmerica(opts: AmericaOptions): Promise<America> {
  const { canvas, tags, narrow, low, avoid, you } = opts
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: !low, alpha: false, powerPreference: 'high-performance' })
  await renderer.init()
  renderer.setClearColor(SPACE, 1)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const backend = (renderer.backend as any)?.isWebGPUBackend ? 'webgpu' : 'webgl2'
  const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 1000)
  const scene = new THREE.Scene()
  const relief = new Relief()

  // ---------- texturas (datos: sin espacio de color) ----------
  // Se esperan todas antes de armar los materiales: cada nodo de textura necesita su propia textura desde el principio
  // (si varios nacen con la misma de relleno, el compilador los funde en un solo enlace).
  const loader = new THREE.TextureLoader()
  const load = async (url: string) => {
    const t = await loader.loadAsync(url)
    t.colorSpace = THREE.NoColorSpace
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.magFilter = THREE.LinearFilter
    t.anisotropy = 8
    return t
  }
  const [xLuces, xRel, xTierra, ...xDet] = await Promise.all([
    load('/america/luces.webp'),
    load('/america/relieve.webp'),
    load('/america/tierra.webp'),
    ...DETALLES.map((d) => load(`/america/det-${d.id}.webp`)),
  ])
  relief.set(xRel.image as HTMLImageElement)
  const tLuces = { node: T.texture(xLuces) }
  const tRel = { node: T.texture(xRel) }
  const tTierra = { node: T.texture(xTierra) }
  const tDet = xDet.map((x) => ({ node: T.texture(x) }))
  /** relleno propio para cada pantalla (las capturas llegan después) */
  const blank = () => {
    const d = new THREE.DataTexture(new Uint8Array([3, 6, 9, 255]), 1, 1)
    d.needsUpdate = true
    return d
  }

  // ---------- uniformes ----------
  const uTime = T.uniform(0)
  const uNear = T.uniform(0)
  const uOrbit = T.uniform(1)
  const uFogK = T.uniform(0)
  const uSonar = T.uniform(new THREE.Vector3(0, 0, 1))
  const uSonarOn = T.uniform(0)
  const uAll = T.uniform(0)
  const N_ = ISLES.length
  const uAct = ISLES.map(() => T.uniform(0))
  const siteDir = ISLES.map((s) => dir(s.geo[0], s.geo[1]))

  const cSpace = T.color(SPACE)
  const cAbyss = T.color(ABYSS)
  const cSlate = T.color(SLATE)
  const cMist = T.color(MIST)
  const cSnow = T.color(SNOW)

  // ---------- el globo ----------
  const [RW, RS, RE, RN] = REGION
  const regionUV = (g: N) => T.vec2(g.x.sub(RW).div(RE - RW), g.y.sub(RS).div(RN - RS))
  const inBox = (g: N, box: readonly number[], soft: number) =>
    T.smoothstep(box[0], box[0] + soft, g.x)
      .mul(T.smoothstep(box[2], box[2] - soft, g.x))
      .mul(T.smoothstep(box[1], box[1] + soft, g.y))
      .mul(T.smoothstep(box[3], box[3] - soft, g.y))
  /** máscara tierra/agua (1 = tierra): la del continente y, dentro de cada caja de detalle, la fina */
  const landMask = (g: N, vertex: boolean) => {
    const uvR = regionUV(g)
    const pick = (t: { node: N }, uvN: N) => (vertex ? t.node.sample(uvN).level(T.float(0)) : t.node.sample(uvN))
    let m = pick(tTierra, uvR).r.mul(inBox(g, REGION, 0.5))
    DETALLES.forEach((d, i) => {
      const b = d.box
      const uvD = T.vec2(g.x.sub(b[0]).div(b[2] - b[0]), g.y.sub(b[1]).div(b[3] - b[1]))
      m = T.mix(m, pick(tDet[i], uvD).r, inBox(g, b, 0.12))
    })
    return m
  }
  const aGeo = T.attribute('aGeo', 'vec2')

  // vértice: la altura (metros) y el desplazamiento
  const vMeters = T.varying(T.float(0), 'vMeters')
  const globeMat = new THREE.MeshBasicNodeMaterial()
  // vértice: la altura (metros) y el desplazamiento
  globeMat.positionNode = makePosition()
  function makePosition(): N {
    return T.Fn(() => {
      const g = aGeo
      const mV = landMask(g, true)
      const land = T.smoothstep(0.35, 0.65, mV)
      const raw = tRel.node.sample(regionUV(g)).level(T.float(0)).r.mul(inBox(g, REGION, 0.5))
      const nd = T.normalLocal
      const n1 = T.mx_fractal_noise_float(nd.mul(1400.0), 4, 2.1, 0.5)
      const ridge = T.float(1).sub(T.abs(n1))
      const meters = raw.mul(255 * 36).mul(T.float(0.62).add(ridge.mul(0.75))).add(ridge.mul(60)).mul(land)
      vMeters.assign(meters)
      return T.positionLocal.add(nd.mul(meters.mul(M2U).add(land.mul(0.0006))))
    })()
  }
  // línea de 1 px con antialias cada 1/k de v, que se apaga cuando se vuelve demasiado densa
  const iso = (v: N, k: number, w: number) => {
    const x = v.mul(k)
    const fw = T.max(T.fwidth(x), 1e-4)
    const f = T.abs(T.fract(x.sub(0.5)).sub(0.5)).div(fw)
    return T.float(1).sub(T.min(f.div(w), 1)).mul(T.float(1).sub(T.smoothstep(0.18, 0.55, fw)))
  }

  globeMat.colorNode = T.Fn(() => {
    const g = aGeo
    const pw = T.positionWorld
    const up = T.normalize(pw)
    const mF = landMask(g, false)
    const landF = T.smoothstep(0.4, 0.6, mF)
    const reg = inBox(g, REGION, 0.5)
    // relieve sombreado: la normal sale de las derivadas de la posición; luz de luna rasante desde el noroeste local
    let nrm = T.normalize(T.cross(T.dFdx(pw), T.dFdy(pw)))
    nrm = nrm.mul(T.sign(T.dot(nrm, up)))
    const east = T.normalize(T.cross(T.vec3(0, 1, 0), up))
    const north = T.cross(up, east)
    const L = T.normalize(up.mul(0.55).add(north.mul(0.55)).sub(east.mul(0.45)))
    const shade = T.saturate(T.dot(nrm, L))
    // activación de cada lugar (la luz que se visita) y el sonar
    let glow: N = T.float(0)
    for (let i = 0; i < N_; i++) {
      const d = T.length(up.sub(T.vec3(siteDir[i].x, siteDir[i].y, siteDir[i].z))).mul(R)
      glow = T.max(glow, uAct[i].mul(T.float(1).sub(T.smoothstep(0.1, 1.6, d))))
    }
    glow = T.max(glow, uAll.mul(0.35))
    // la tierra
    const landCol = T.mix(cSpace, cAbyss.mul(2.6), T.float(0.18).add(shade.mul(shade).mul(0.82)))
    const minor = iso(vMeters, 1 / 250, 1.0)
    const major = iso(vMeters, 1 / 1000, 1.3)
    const contour = cMist
      .mul(minor)
      .mul(T.float(0.025).add(glow.mul(0.16)))
      .add(cSnow.mul(major).mul(T.float(0.04).add(glow.mul(0.4))))
      .mul(T.float(0.2).add(uNear.mul(0.8)))
    // las luces de las ciudades, y de cerca, la trama de las calles (destellos donde hay luz)
    const uvR = regionUV(g)
    const lum = T.smoothstep(0.14, 0.7, tLuces.node.sample(uvR).r).mul(reg)
    // de cerca la mancha de luz se vuelve ciudad: puntos (celdas de Worley de ~700 m) que solo existen donde hay luz
    const cell = T.mx_worley_noise_float(up.mul(9000.0))
    const dots = T.float(1).sub(T.smoothstep(0.0, 0.16, cell)).mul(T.smoothstep(0.08, 0.5, lum))
    const farL = T.pow(lum, 1.5).mul(T.float(1.5).add(glow.mul(1.2))).mul(T.float(1).sub(uNear.mul(0.96)))
    const nearL = dots.mul(T.float(1.5).add(glow)).add(lum.mul(0.035)).mul(uNear)
    const lights = cSnow.mul(farL.add(nearL))
    // el agua: noche, retícula de la carta (cada 10° de lejos, cada 1° de cerca)
    const g10 = T.max(iso(g.x, 0.1, 0.8), iso(g.y, 0.1, 0.8))
    const g1 = T.max(iso(g.x, 1, 0.8), iso(g.y, 1, 0.8))
    const grid = cSlate.mul(g10.mul(0.2).add(g1.mul(0.16).mul(uNear)))
    const sd = T.length(up.sub(uSonar)).mul(R)
    const ph = T.fract(sd.div(0.42).sub(uTime.mul(0.22)))
    const ring = T.pow(T.float(1).sub(T.abs(ph.mul(2).sub(1))), 26).mul(T.exp(sd.div(-1.6))).mul(T.smoothstep(0.08, 0.25, sd))
    const sea = cSpace.mul(0.9).add(grid)
    let col = T.mix(sea, landCol.add(contour).mul(landF.mul(0.85).add(0.15)), landF)
    col = col.add(lights.mul(landF.mul(0.8).add(0.2)))
    col = col.add(cMist.mul(ring).mul(0.4).mul(uSonarOn))
    // la costa: la línea más viva del mapa
    const aa = T.max(T.fwidth(mF), 1e-4)
    const coast = T.float(1).sub(T.smoothstep(aa.mul(0.6), aa.mul(1.8), T.abs(mF.sub(0.5))))
    col = col.add(cSnow.mul(coast).mul(T.float(0.22).add(glow.mul(0.55)).add(uOrbit.mul(0.08))).mul(reg))
    // el borde del planeta (de lejos) y la bruma (de cerca)
    const view = T.normalize(pw.sub(T.cameraPosition))
    const fres = T.float(1).sub(T.saturate(T.dot(view, up).negate()))
    col = col.add(cMist.mul(T.pow(fres, 5)).mul(0.3).mul(uOrbit))
    const dist = T.length(pw.sub(T.cameraPosition))
    const fogCol = T.mix(cSpace, cSlate, 0.32)
    col = T.mix(col, fogCol, T.float(1).sub(T.exp(dist.mul(uFogK).negate())))
    return col
  })()
  const globe = new THREE.Mesh(globeGeometry(low ? 'lo' : narrow() ? 'mid' : 'hi'), globeMat)
  globe.frustumCulled = false
  scene.add(globe)

  // ---------- la atmósfera ----------
  const atmoMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  atmoMat.colorNode = T.Fn(() => {
    const pw = T.positionWorld
    const v = T.normalize(T.cameraPosition.sub(pw))
    const rim = T.float(1).sub(T.abs(T.dot(T.normalize(pw), v)))
    return cMist.mul(T.pow(rim, 3.2)).mul(T.float(0.28).add(uOrbit.mul(0.25)))
  })()
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.03, 96, 64), atmoMat)
  atmo.frustumCulled = false
  scene.add(atmo)

  // ---------- las nubes: tres capas (exageradas como el relieve) que la cámara atraviesa al bajar ----------
  const uCloud = T.uniform(0.5)
  const clouds: THREE.Mesh[] = []
  ;[1.7, 2.5, 3.5].forEach((hgt, k) => {
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false })
    const p = T.normalize(T.positionLocal)
    const nz = T.mx_fractal_noise_float(p.mul(9.0 + k * 3.1).add(T.vec3(uTime.mul(0.004), k * 7.3, 0)), 5, 2.0, 0.55)
    const dens = T.smoothstep(0.3 + k * 0.05, 0.75, nz)
    m.colorNode = T.mix(cSlate, cMist, dens.mul(0.7)).mul(0.55)
    m.opacityNode = dens.mul(uCloud).mul(0.55 - k * 0.08)
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(R + hgt, 160, 100), m)
    mesh.frustumCulled = false
    mesh.renderOrder = 4 + k
    clouds.push(mesh)
    scene.add(mesh)
  })

  // ---------- las estrellas (siguen a la cámara) ----------
  const starGeo = new THREE.BufferGeometry()
  {
    const n = 2600
    const p = new Float32Array(n * 3)
    const c = new Float32Array(n * 3)
    const v = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      v.randomDirection()
      p.set([v.x, v.y, v.z], i * 3)
      const b = 0.15 + Math.pow(Math.random(), 3) * 0.85
      c.set([b * 0.88, b * 0.92, b], i * 3)
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(p, 3))
    starGeo.setAttribute('color', new THREE.BufferAttribute(c, 3))
  }
  const starMat = new THREE.PointsMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: false, size: 1 })
  const stars = new THREE.Points(starGeo, starMat)
  stars.renderOrder = -1
  stars.frustumCulled = false
  scene.add(stars)

  // ---------- las luces de OCEAN: columna, destello y pantallas ----------
  const siteH = ISLES.map(() => 0.02)
  const sitePos = ISLES.map(() => new THREE.Vector3())
  const colMat = () => {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
    const k = T.uniform(1)
    const uvn = T.uv()
    const across = T.pow(T.float(1).sub(T.abs(uvn.x.mul(2).sub(1))), 2.4)
    const along = T.pow(T.float(1).sub(uvn.y), 2.0)
    m.colorNode = cSnow.mul(across.mul(along).mul(k))
    return { m, k }
  }
  const dotMat = () => {
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    const k = T.uniform(1)
    const d = T.length(T.uv().sub(0.5)).mul(2)
    const core = T.float(1).sub(T.smoothstep(0.0, 0.1, d))
    const halo = T.exp(d.mul(-6.0)).mul(T.float(1).sub(T.smoothstep(0.7, 1, d)))
    // un pulso que sale de la luz, como el sonar
    const ph = T.fract(uTime.mul(0.45))
    const pulse = T.exp(T.pow(d.sub(ph.mul(0.95)).mul(14), 2).negate()).mul(T.float(1).sub(ph)).mul(0.8)
    m.colorNode = cSnow.mul(core.mul(1.5).add(halo.mul(0.6)).add(pulse)).mul(k)
    return { m, k }
  }
  const colGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
  const beacons = ISLES.map(() => {
    const c = colMat()
    const d = dotMat()
    const col = new THREE.Mesh(colGeo, c.m)
    const dot = new THREE.Sprite(d.m)
    col.frustumCulled = false
    dot.frustumCulled = false
    col.renderOrder = 8
    dot.renderOrder = 9
    scene.add(col, dot)
    return { col, dot, ck: c.k, dk: d.k }
  })
  // la luz del visitante
  const youB = you
    ? (() => {
        const d = dotMat()
        const dot = new THREE.Sprite(d.m)
        dot.frustumCulled = false
        dot.renderOrder = 9
        scene.add(dot)
        return { dot, k: d.k, pos: dir(you.lat, you.lon).multiplyScalar(R + 0.02) }
      })()
    : null

  // las pantallas
  const DW = 0.4
  const DH = DW * 0.625
  const TW = DW * 0.288
  const TH = DW * 0.624
  const LIFT = 0.26
  const texLoader = new THREE.TextureLoader()
  const screens: Screens[] = ISLES.map((s) => {
    const group = new THREE.Group()
    const mk = (w: number, h: number) => {
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })
      const tex = T.texture(blank())
      const op = T.uniform(0)
      const wipe = T.uniform(0)
      const has = T.uniform(0)
      const uvn = T.uv()
      const y = T.float(1).sub(uvn.y)
      const shown = T.float(1).sub(T.smoothstep(wipe.sub(0.015), wipe, y))
      const front = T.exp(T.pow(y.sub(wipe).mul(70), 2).negate()).mul(T.float(1).sub(T.step(0.999, wipe)))
      const base = T.mix(T.vec3(0.012, 0.024, 0.035), tex.sample(uvn).rgb, has)
      const scan = T.float(0.965).add(T.sin(uvn.y.mul(820).sub(uTime.mul(1.6))).mul(0.035))
      m.colorNode = base.mul(scan).add(cSnow.mul(front).mul(0.9))
      m.opacityNode = op.mul(T.max(shown, front))
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)
      return { mesh, u: { op, wipe, has, tex } }
    }
    const d = mk(DW, DH)
    const t = mk(TW, TH)
    const out = s.side === 'l' ? 1 : -1
    t.mesh.position.set(out * DW * 0.655, -DH * 0.09, DW * 0.09)
    d.mesh.renderOrder = 10
    t.mesh.renderOrder = 11
    const frames = new THREE.LineBasicMaterial({ color: MIST, transparent: true, opacity: 0, depthWrite: false })
    const rect = (w: number, h: number, pad: number) => {
      const x = w / 2 + pad
      const y = h / 2 + pad
      // WebGPU no dibuja LineLoop: el rectángulo se cierra a mano
      return new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-x, -y, 0), new THREE.Vector3(x, -y, 0), new THREE.Vector3(x, y, 0), new THREE.Vector3(-x, y, 0), new THREE.Vector3(-x, -y, 0)])
    }
    const fDesk = new THREE.Line(rect(DW, DH, DW * 0.018), frames)
    const fTel = new THREE.Line(rect(TW, TH, DW * 0.014), frames)
    fTel.position.copy(t.mesh.position)
    const beam = new THREE.LineBasicMaterial({ color: SNOW, transparent: true, opacity: 0, depthWrite: false })
    const beamLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -LIFT - DH * 0.1, 0), new THREE.Vector3(0, -DH * 0.53, 0)]), beam)
    group.add(d.mesh, t.mesh, fDesk, fTel, beamLine)
    group.visible = false
    scene.add(group)
    return { group, desk: d.mesh, tel: t.mesh, telFrame: fTel, frames, beam, u: [d.u, t.u], loaded: false }
  })
  function loadShots(i: number) {
    const sc = screens[i]
    if (sc.loaded) return
    sc.loaded = true
    const s = ISLES[i]
    const big = !narrow() && !low && window.devicePixelRatio * window.innerWidth > 1600
    const set = (k: number, url: string) =>
      texLoader.load(url, (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.minFilter = THREE.LinearMipmapLinearFilter
        t.anisotropy = 8
        sc.u[k].tex.value = t
        sc.u[k].has.value = 1
      })
    set(0, `/trabajo/${s.shot}-${big ? 1440 : 960}.webp`)
    set(1, `/trabajo/${s.tel}-tel.webp`)
  }

  // ---------- el hilo: de luz en luz (y el gran arco del cruce) ----------
  const uProg = T.uniform(0)
  const route = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false }))
  route.frustumCulled = false
  route.renderOrder = 7
  const siteT: number[] = []
  const youRoute = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false }))
  youRoute.frustumCulled = false
  youRoute.renderOrder = 7
  const uYou = T.uniform(0)
  {
    const aT = T.attribute('aT', 'float')
    const aL = T.attribute('aL', 'float')
    const dash = T.step(0.42, T.fract(aL.mul(5.0)))
    const done = T.step(aT, uProg)
    const head = T.exp(T.pow(aT.sub(uProg).mul(110), 2).negate())
    const rm = route.material as THREE.LineBasicNodeMaterial
    rm.colorNode = T.mix(cMist, cSnow, head)
    rm.opacityNode = done.mul(0.6).add(done.oneMinus().mul(0.1)).mul(dash).add(head.mul(0.95))
    const ym = youRoute.material as THREE.LineBasicNodeMaterial
    ym.colorNode = cMist
    ym.opacityNode = T.step(aT, uYou).mul(dash).mul(0.55)
  }
  scene.add(route, youRoute)

  /** arco entre dos puntos del globo: sube según la distancia */
  function arc(a: THREE.Vector3, ha: number, b: THREE.Vector3, hb: number, lift: number): THREE.Vector3[] {
    const da = a.clone().normalize()
    const db = b.clone().normalize()
    const ang = da.angleTo(db)
    const n = Math.max(24, Math.round(ang * 900))
    const pts: THREE.Vector3[] = []
    const q = new THREE.Vector3()
    for (let i = 0; i <= n; i++) {
      const t = i / n
      // interpolación esférica
      const s = Math.sin(ang)
      q.copy(da)
        .multiplyScalar(Math.sin((1 - t) * ang) / s)
        .addScaledVector(db, Math.sin(t * ang) / s)
      const h = ha + (hb - ha) * t + Math.sin(Math.PI * t) * lift
      pts.push(q.clone().multiplyScalar(R + h))
    }
    return pts
  }
  function lineGeo(pts: THREE.Vector3[], tFrom: number[] | null): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry().setFromPoints(pts)
    const aL = new Float32Array(pts.length)
    for (let i = 1; i < pts.length; i++) aL[i] = aL[i - 1] + pts[i].distanceTo(pts[i - 1])
    const aT = new Float32Array(pts.length)
    for (let i = 0; i < pts.length; i++) aT[i] = tFrom ? tFrom[i] : aL[i] / Math.max(1e-6, aL[pts.length - 1])
    g.setAttribute('aL', new THREE.BufferAttribute(aL, 1))
    g.setAttribute('aT', new THREE.BufferAttribute(aT, 1))
    return g
  }

  // ---------- poner cada luz en su sitio (cuando llega el relieve, a su altura) ----------
  function placeSites() {
    ISLES.forEach((s, i) => {
      siteH[i] = relief.at(s.geo[0], s.geo[1]) * 0.85 + 0.004
      sitePos[i].copy(siteDir[i]).multiplyScalar(R + siteH[i])
    })
    // el hilo: cada tramo con su arco; t del recorrido proporcional al índice del tramo (cada luz, un paso)
    const pts: THREE.Vector3[] = []
    const ts: number[] = []
    siteT.length = 0
    const segs = ISLES.length - 1
    for (let i = 0; i < segs; i++) {
      const a = sitePos[i]
      const b = sitePos[i + 1]
      const chord = a.distanceTo(b)
      const lift = 0.12 + chord * 0.22 + (chord > 10 ? chord * 0.08 : 0)
      const seg = arc(a, siteH[i], b, siteH[i + 1], lift)
      seg.forEach((p, j) => {
        if (i > 0 && j === 0) return
        pts.push(p)
        ts.push((i + j / (seg.length - 1)) / segs)
      })
    }
    for (let i = 0; i <= segs; i++) siteT.push(i / segs)
    route.geometry.dispose()
    route.geometry = lineGeo(pts, ts)
    if (youB && you) {
      const yh = relief.at(you.lat, you.lon) * 0.85 + 0.004
      youB.pos.copy(dir(you.lat, you.lon)).multiplyScalar(R + yh)
      const chord = youB.pos.distanceTo(sitePos[0])
      if (chord > 0.5) {
        youRoute.geometry.dispose()
        youRoute.geometry = lineGeo(arc(youB.pos, yh, sitePos[0], siteH[0], 0.12 + chord * 0.25), null)
      }
    }
    buildKeys()
  }

  // ---------- la cámara por paradas ----------
  let keys: Key[] = []
  function buildKeys() {
    const nar = narrow()
    const near = nar ? 1.32 : 1
    keys = STOPS.map((st) => {
      if (st.kind === 'intro') return { lat: 8, lon: -76, dist: nar ? 560 : 290, pitch: 70, head: 0, ty: 0 }
      if (st.kind === 'cross') return { lat: 14.5, lon: -79.2, dist: nar ? 34 : 26, pitch: 40, head: 352, ty: 0 }
      if (st.kind === 'end') return { lat: 10, lon: -77, dist: nar ? 600 : 330, pitch: 76, head: 0, ty: 0 }
      const s = ISLES[st.i]
      return { lat: s.geo[0], lon: s.geo[1], dist: 1.3 * near, pitch: 17, head: s.heading, ty: siteH[st.i] + LIFT * 0.7 }
    })
    // rumbos sin saltos (el camino corto)
    for (let k = 1; k < keys.length; k++) {
      let d = keys[k].head - keys[k - 1].head
      while (d > 180) d -= 360
      while (d < -180) d += 360
      keys[k].head = keys[k - 1].head + d
    }
  }
  placeSites()

  const last = STOPS.length - 1
  function keyAt(uu: number): Key {
    const k0 = Math.max(0, Math.min(last - 1, Math.floor(uu)))
    const f = Math.min(1, Math.max(0, uu - k0))
    const a = keys[k0]
    const b = keys[k0 + 1]
    const lerp = (x: number, y: number) => x + (y - x) * f
    // de la órbita a la calle: la distancia baja en escala logarítmica, y el punto mirado llega antes que la cámara
    const big = Math.abs(Math.log(a.dist / b.dist)) > 3
    const fp = big ? (a.dist > b.dist ? 1 - Math.pow(1 - f, 2.2) : Math.pow(f, 2.2)) : f
    return {
      lat: a.lat + (b.lat - a.lat) * fp,
      lon: a.lon + (b.lon - a.lon) * fp,
      dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist))),
      pitch: lerp(a.pitch, b.pitch),
      head: lerp(a.head, b.head),
      ty: lerp(a.ty, b.ty),
    }
  }

  // ---------- estado ----------
  let u = 0
  let uShown = 0
  const actShown = new Float32Array(N_)
  const mouse = new THREE.Vector2()
  const mouseShown = new THREE.Vector2()
  const t0 = performance.now()
  let w = 0
  let h = 0
  let rects: DOMRect[] = []
  let rectsAt = 0

  function resize() {
    w = canvas.clientWidth || window.innerWidth
    h = canvas.clientHeight || window.innerHeight
    const nar = narrow()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : nar ? 1.5 : 1.75))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = nar ? 50 : 38
    camera.updateProjectionMatrix()
    buildKeys()
  }
  resize()
  const ro = new ResizeObserver(() => resize())
  ro.observe(canvas)
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    mouse.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  // el encuadre: con el panel a la izquierda, la luz se corre a la derecha (y al revés); en el teléfono, arriba
  function viewShift(uu: number): { x: number; y: number } {
    const nar = narrow()
    let x = 0
    let y = nar ? 0.2 : 0
    for (let k = 0; k <= last; k++) {
      const st = STOPS[k]
      if (st.kind !== 'isle') continue
      const wgt = 1 - smooth(0, 1, Math.abs(uu - k))
      if (!nar) x += wgt * (ISLES[st.i].side === 'l' ? -0.17 : 0.17)
    }
    if (nar) y *= 1 - Math.max(1 - smooth(0, 1, uu), smooth(last - 1, last, uu))
    const start = 1 - smooth(0, 0.9, uu)
    // en el teléfono el globo sube y deja abajo el titular
    if (nar) y += start * 0.3
    if (!nar) {
      x += start * -0.2
      y += start * 0.03
    }
    y += smooth(last - 0.8, last, uu) * (nar ? 0.3 : 0.2)
    return { x, y }
  }

  const V = new THREE.Vector3()
  const up = new THREE.Vector3()
  const east = new THREE.Vector3()
  const north = new THREE.Vector3()
  const fwd = new THREE.Vector3()
  const tgt = new THREE.Vector3()
  const Y = new THREE.Vector3(0, 1, 0)
  const look = { lat: 0, lon: 0 }
  const tagPos = new THREE.Vector3()
  const tmp = new THREE.Vector3()

  let frames = 0
  let lastNow = performance.now()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ;(window as any).__archFrames = () => frames
  function frame(now: number) {
    if (document.hidden) return
    frames++
    const time = (now - t0) / 1000
    // suavizados independientes de los cuadros por segundo (el mismo vuelo a 30 o a 144 Hz)
    const dt = Math.min(0.5, Math.max(0.001, (now - lastNow) / 1000))
    lastNow = now
    const ease = (rate: number) => 1 - Math.exp(-dt * rate)
    uTime.value = time
    uShown += (u - uShown) * ease(4.6)
    if (Math.abs(u - uShown) < 1e-4) uShown = u
    const key = keyAt(uShown)
    // vida: deriva lenta y el puntero
    mouseShown.lerp(mouse, ease(3))
    const intro = 1 - smooth(0, 0.6, uShown)
    const endW = smooth(last - 0.6, last, uShown)
    const lon = key.lon + (intro + endW) * Math.sin(time * 0.06) * 5
    const head = (key.head + Math.sin(time * 0.11) * 2.5 + mouseShown.x * 4) * D2R
    const pitch = (key.pitch - mouseShown.y * 2.5) * D2R
    look.lat = key.lat
    look.lon = lon
    dir(key.lat, lon, up)
    east.crossVectors(Y, up).normalize()
    north.crossVectors(up, east)
    fwd.copy(north).multiplyScalar(Math.cos(head)).addScaledVector(east, Math.sin(head))
    tgt.copy(up).multiplyScalar(R + key.ty)
    camera.position.copy(tgt).addScaledVector(fwd, -key.dist * Math.cos(pitch)).addScaledVector(up, key.dist * Math.sin(pitch))
    // nunca dentro de la montaña
    const cg = toGeo(camera.position)
    const floor = R + relief.at(cg.lat, cg.lon) * 1.15 + 0.06
    const cl = camera.position.length()
    if (cl < floor) camera.position.multiplyScalar(floor / cl)
    camera.up.copy(up).multiplyScalar(Math.cos(pitch)).addScaledVector(fwd, Math.sin(pitch)).normalize()
    camera.lookAt(tgt)
    const alt = camera.position.length() - R
    const horizon = Math.sqrt(Math.max(0, (R + alt) ** 2 - R * R))
    camera.near = Math.max(0.004, alt * 0.12)
    camera.far = horizon + Math.sqrt((R * 1.03) ** 2 - R * R) + 40
    const sh = viewShift(uShown)
    camera.setViewOffset(w, h, sh.x * w, sh.y * h, w, h)
    camera.updateProjectionMatrix()

    // la altura manda: bruma, curvas de nivel, borde del planeta, nubes, estrellas
    uNear.value = 1 - smooth(0.9, 5, alt)
    uOrbit.value = smooth(6, 60, alt)
    uFogK.value = 0.14 * (1 - smooth(1, 8, alt))
    uCloud.value = alt > 4.5 ? 0.22 + 0.6 * (1 - smooth(4.5, 9, alt)) : alt > 1.2 ? 0.85 : 0.1 + 0.75 * smooth(0.6, 1.2, alt)
    stars.position.copy(camera.position)
    stars.scale.setScalar(camera.far * 0.9)
    starMat.opacity = 0.25 + 0.75 * smooth(1, 20, alt)

    // qué luz se visita
    const all = smooth(last - 0.85, last, uShown)
    let sonarK = -1
    let sonarW = 0
    for (let k = 0; k <= last; k++) {
      const st = STOPS[k]
      if (st.kind !== 'isle') continue
      const i = st.i
      const target = 1 - smooth(0.12, 0.62, Math.abs(uShown - k))
      actShown[i] += (target - actShown[i]) * ease(7)
      uAct[i].value = actShown[i]
      if (actShown[i] > sonarW) {
        sonarW = actShown[i]
        sonarK = i
      }
      if (Math.abs(u - k) < 2.2) loadShots(i)
    }
    uAll.value = Math.max(all, intro * 0.4)
    if (sonarK >= 0) uSonar.value.copy(siteDir[sonarK])
    uSonarOn.value = sonarW

    // el hilo, encendido hasta donde va la cámara
    const k0 = Math.floor(uShown)
    const k1 = Math.min(last, k0 + 1)
    const stopT = (k: number) => {
      const st = STOPS[k]
      if (st.kind === 'isle') return siteT[st.i] ?? 0
      if (st.kind === 'cross') return ((siteT[2] ?? 0) + (siteT[3] ?? 0)) / 2
      if (st.kind === 'end') return 1
      return 0
    }
    uProg.value = stopT(k0) + (stopT(k1) - stopT(k0)) * (uShown - k0)
    uYou.value = smooth(last - 0.6, last - 0.05, uShown)

    // columnas y destellos: tamaño constante en pantalla (proporcional a la distancia)
    beacons.forEach((b, i) => {
      const p = sitePos[i]
      const d = camera.position.distanceTo(p)
      const a = actShown[i]
      b.dot.position.copy(p)
      b.dot.scale.setScalar(d * (0.028 + 0.04 * smooth(4, 60, alt)) * (1 + a * 0.3))
      b.dk.value = 0.8 + a * 0.4
      const colH = Math.min(14, Math.max(0.9, d * 0.42)) * (0.55 + 0.45 * Math.max(a, all, intro))
      b.col.position.copy(p)
      b.col.up.copy(siteDir[i])
      tmp.copy(camera.position).sub(p)
      tmp.addScaledVector(siteDir[i], -tmp.dot(siteDir[i]))
      b.col.lookAt(tmp.add(p))
      b.col.scale.set(d * 0.006, colH, 1)
      b.ck.value = 0.35 + 0.65 * Math.max(a, intro * 0.8, all)
    })
    if (youB) {
      const d = camera.position.distanceTo(youB.pos)
      youB.dot.position.copy(youB.pos)
      youB.dot.scale.setScalar(d * 0.022)
      youB.k.value = 0.55 * smooth(last - 0.7, last, uShown)
      youB.dot.visible = youB.k.value > 0.01
    }

    // las pantallas
    screens.forEach((sc, i) => {
      const a = actShown[i]
      const vis = a > 0.01
      sc.group.visible = vis
      if (!vis) return
      const n = siteDir[i]
      sc.group.position.copy(n).multiplyScalar(R + siteH[i] + LIFT - (1 - a) * 0.08)
      sc.group.up.copy(n)
      tmp.copy(camera.position).sub(sc.group.position)
      tmp.addScaledVector(n, -tmp.dot(n))
      sc.group.lookAt(tmp.add(sc.group.position))
      const out = ISLES[i].side === 'l' ? 1 : -1
      if (narrow()) sc.tel.position.set(out * DW * 0.42, -DH * 0.24, DW * 0.14)
      else sc.tel.position.set(out * DW * 0.655, -DH * 0.09, DW * 0.09)
      sc.telFrame.position.copy(sc.tel.position)
      const wipe = smooth(0.05, 0.95, a)
      sc.u.forEach((un, j) => {
        un.op.value = smooth(0, 0.35, a)
        un.wipe.value = j === 1 ? smooth(0.25, 1, a) : wipe
      })
      sc.frames.opacity = 0.55 * a
      sc.beam.opacity = 0.8 * a
    })

    // las etiquetas: solo las luces que no se visitan (y ninguna encima de texto ni detrás del planeta)
    if (now - rectsAt > 200) {
      rects = avoid()
      rectsAt = now
    }
    let visiting = 0
    for (let i = 0; i < N_; i++) visiting = Math.max(visiting, actShown[i])
    const place = (tag: HTMLElement, p: THREE.Vector3, n: THREE.Vector3, base: number) => {
      const facing = V.copy(camera.position).sub(p).normalize().dot(n) > 0.02
      tagPos.copy(p).project(camera)
      const px = ((tagPos.x + 1) / 2) * w
      const py = ((1 - tagPos.y) / 2) * h
      let keep = facing && tagPos.z < 1 ? 1 : 0
      if (px < 70 || px > w - 70 || py < 60 || py > h - 40) keep = 0
      for (const r of rects) if (px > r.left - 24 && px < r.right + 24 && py > r.top - 30 && py < r.bottom + 40) keep = 0
      tag.style.opacity = (base * keep).toFixed(3)
      tag.style.transform = `translate3d(${px}px, ${py}px, 0)`
    }
    // de lejos, las luces de un mismo lugar se apilan: solo la primera de cada grupo lleva etiqueta
    const far = smooth(3, 10, alt)
    tags.forEach((tag, i) => {
      const lead = i === 0 || i === 3
      const op = Math.max(0, 1 - visiting * 2.4) * (far > 0.5 ? (lead ? 1 : 0) : 1)
      place(tag, sitePos[i], siteDir[i], op)
    })
    if (youB && you?.tag) place(you.tag, youB.pos, tmp.copy(youB.pos).normalize().clone(), smooth(last - 0.5, last, uShown))

    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(frame)
  loadShots(0)

  return {
    setProgress(v: number) {
      u = Math.min(last, Math.max(0, v))
    },
    camGeo() {
      return { lat: look.lat, lon: look.lon }
    },
    backend,
    dispose() {
      renderer.setAnimationLoop(null)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      renderer.dispose()
    },
  }
}
