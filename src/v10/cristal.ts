/**
 * v10 · El símbolo de OCEAN en cristal (Three.js). Una sola pieza para dos usos:
 *
 *  - `intro`: vive dentro del preloader (src/v4/preload.ts). Sus dos mitades llegan girando desde lados opuestos y se
 *    cierran en la forma exacta; luego queda respirando con la luz que lo recorre; al abrirse la película se recoge.
 *  - `free`: el símbolo grande del epílogo, que sigue al puntero y se puede girar arrastrando (con inercia).
 *
 * La marca NO se redibuja: las dos mitades salen tal cual de marca/v3/simbolo-simetrico.svg (`?raw`) y se extruyen con
 * bisel. El material es cristal físico (transmisión, IOR 1,5, capa de barniz y una dispersión mínima) sobre un entorno
 * de estudio neutro (RoomEnvironment), que gira despacio para que los reflejos recorran las aristas. Monocromo.
 * Solo dibuja cuando se ve; con la pestaña oculta se detiene.
 */
import {
  ACESFilmicToneMapping, Box3, CanvasTexture, Color, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, Vector3, WebGLRenderer, AdditiveBlending, DoubleSide,
} from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import symRaw from '../../marca/v3/simbolo-simetrico.svg?raw'

export interface Cristal {
  /** primer cuadro dibujado */
  ready: Promise<void>
  /** las mitades llegan y se cierran (intro) */
  assemble(ms?: number): Promise<void>
  /** se recoge girando y se apaga (intro) */
  exit(ms?: number): Promise<void>
  dispose(): void
}

const ease = (t: number) => 1 - Math.pow(1 - t, 4)
const smooth = (t: number) => t * t * (3 - 2 * t)

function halves(): ExtrudeGeometry[] {
  const vb = (symRaw.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 1 1').split(/[\s,]+/).map(Number)
  const d = symRaw.match(/ d="([^"]+)"/)?.[1] ?? ''
  const parts = d.match(/M[^M]+/g) ?? [d]
  const loader = new SVGLoader()
  const cx = vb[0] + vb[2] / 2
  const cy = vb[1] + vb[3] / 2
  const k = 2 / vb[2] // ancho del símbolo = 2 unidades
  return parts.map((p) => {
    const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}"><path d="${p}"/></svg>`)
    const shapes = data.paths.flatMap((path) => SVGLoader.createShapes(path))
    const g = new ExtrudeGeometry(shapes, {
      depth: 52,
      bevelEnabled: true,
      bevelThickness: 22,
      bevelSize: 13,
      bevelSegments: 10,
      curveSegments: 56,
    })
    // al centro del símbolo, en unidades, con Y hacia arriba (el SVG la tiene hacia abajo)
    g.translate(-cx, -cy, -26)
    g.scale(k, -k, k)
    g.computeVertexNormals()
    return g
  })
}

/**
 * El estudio que se refleja en el cristal: un cuarto casi negro con pocas cajas de luz (dos laterales altas, una tira
 * cenital y un contraluz). Sobre el negro de la web el cristal se lee por sus aristas, no como plástico blanco.
 */
function studio(): Scene {
  const s = new Scene()
  s.background = new Color('#04070b')
  const box = (w: number, h: number, v: number, x: number, y: number, z: number, ry = 0, rx = 0) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(v, v, v), side: DoubleSide }))
    m.position.set(x, y, z)
    m.rotation.set(rx, ry, 0)
    s.add(m)
  }
  box(1.6, 7, 5.5, -5.5, 0.5, 1.5, Math.PI / 2)      // caja lateral izquierda
  box(1.2, 7, 3.2, 5.5, 0.2, -1, -Math.PI / 2)       // caja lateral derecha (más baja)
  box(9, 0.7, 7, 0, 5.2, 0.5, 0, Math.PI / 2)        // tira cenital
  box(6, 0.35, 4, 0, -1.8, -6)                       // contraluz bajo
  box(2.2, 2.2, 1.6, 2.5, 2.5, 6, Math.PI)           // luz de frente, suave
  return s
}

function backTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const x = c.getContext('2d')!
  const g = x.createRadialGradient(256, 256, 0, 256, 256, 256)
  g.addColorStop(0, 'rgba(70,86,100,1)')
  g.addColorStop(0.18, 'rgba(38,52,64,1)')
  g.addColorStop(0.4, 'rgba(14,22,30,1)')
  g.addColorStop(0.68, 'rgba(4,7,13,1)')
  g.addColorStop(1, 'rgba(3,6,12,1)')
  x.fillStyle = g
  x.fillRect(0, 0, 512, 512)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/** un halo suave detrás del cristal: le da algo que refractar sobre el negro */
function haloTexture() {
  // lo que hay detrás del cristal: líneas finas y nítidas (la estrella del símbolo y tres anillos de sonar). El cristal
  // las refracta y las parte: de ahí sale la lectura de cristal tallado. El resplandor ancho va en CSS, fuera del 3D.
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const x = c.getContext('2d')!
  const m = 512
  const core = x.createRadialGradient(m, m, 0, m, m, 54)
  core.addColorStop(0, 'rgba(255,255,255,0.85)')
  core.addColorStop(0.4, 'rgba(224,231,237,0.25)')
  core.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = core
  x.fillRect(m - 54, m - 54, 108, 108)
  for (const [w, h] of [[1024, 2], [2, 760]] as const) {
    const s = x.createRadialGradient(m, m, 0, m, m, Math.max(w, h) / 2)
    s.addColorStop(0, 'rgba(255,255,255,0.95)')
    s.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = s
    x.fillRect(m - w / 2, m - h / 2, w, h)
  }
  x.lineWidth = 1.5
  for (const [r, a] of [[180, 0.35], [300, 0.22], [430, 0.12]] as const) {
    x.strokeStyle = `rgba(224,231,237,${a})`
    x.beginPath()
    x.arc(m, m, r, 0, Math.PI * 2)
    x.stroke()
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

export function mountCristal(
  host: HTMLElement,
  { mode, reduced = false, fit = 0.62, fitTall, lift = 0 }: { mode: 'intro' | 'free'; reduced?: boolean; fit?: number; fitTall?: number; lift?: number },
): Cristal {
  const canvas = document.createElement('canvas')
  canvas.className = 'cristal__gl'
  canvas.setAttribute('aria-hidden', 'true')
  host.append(canvas)

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75))
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = SRGBColorSpace

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const env = pmrem.fromScene(studio(), 0.02).texture
  scene.environment = env
  pmrem.dispose()

  const camera = new PerspectiveCamera(28, 1, 0.1, 100)

  const glass = new MeshPhysicalMaterial({
    color: new Color('#ffffff'),
    metalness: 0,
    roughness: 0.0,
    transmission: 1,
    thickness: 0.8,
    ior: 1.55,
    dispersion: 0.22,
    attenuationColor: new Color('#e3e9ee'),
    attenuationDistance: 5,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    specularIntensity: 1,
    envMapIntensity: 2.2,
  })

  const sym = new Group()
  scene.add(sym)
  const geos = halves()
  const meshes = geos.map((g) => {
    const m = new Mesh(g, glass)
    sym.add(m)
    return m
  })

  const halo = new Mesh(
    new PlaneGeometry(4.2, 4.2),
    // opaco a propósito: Three.js solo refracta lo opaco (lo transparente no entra al pase de transmisión)
    new MeshBasicMaterial({ map: haloTexture(), transparent: false, depthWrite: false, blending: AdditiveBlending, toneMapped: false }),
  )
  halo.position.z = -0.9
  scene.add(halo)
  // el fondo del cristal: un disco opaco y oscuro que se funde al borde. Sin él, Three.js rellena lo que hay detrás
  // de un lienzo transparente con gris al 50 % y el cristal refracta gris (parece plástico).
  const back = new Mesh(new PlaneGeometry(12, 12), new MeshBasicMaterial({ map: backTexture(), depthWrite: false, toneMapped: false }))
  back.position.z = -2.2
  scene.add(back)
  const wall = new Mesh(new PlaneGeometry(400, 400), new MeshBasicMaterial({ color: new Color('#03060c'), depthWrite: false, toneMapped: false }))
  wall.position.z = -2.4
  scene.add(wall)
  // orden explícito: fondo, disco, líneas (sin escritura de profundidad, el orden de dibujo manda)
  wall.renderOrder = -3
  back.renderOrder = -2
  halo.renderOrder = -1

  // el tamaño: el símbolo (2 × ~1,7 unidades) ocupa `fit` del lado menor del lienzo
  const box = new Box3().setFromObject(sym)
  const size = box.getSize(new Vector3())
  let W = 1, H = 1
  const resize = () => {
    const r = host.getBoundingClientRect()
    W = Math.max(1, Math.round(r.width))
    H = Math.max(1, Math.round(r.height))
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    const half = Math.tan((camera.fov * Math.PI) / 360)
    const f = camera.aspect < 1 && fitTall ? fitTall : fit
    const needH = size.y / f
    const needW = size.x / f / camera.aspect
    const dist = Math.max(needH, needW) / (2 * half)
    // `lift`: sube el símbolo esa fracción del alto visible (la cámara baja y mira de frente)
    camera.position.set(0, -lift * 2 * dist * half, dist)
    camera.near = dist / 20
    camera.far = dist * 4
    camera.updateProjectionMatrix()
    dirty = true
  }

  // ---- el estado ----
  let dirty = true
  let assembleP = mode === 'intro' && !reduced ? 0 : 1 // 0 = mitades lejos, 1 = cerradas
  let exitP = 0
  let rx = 0, ry = mode === 'intro' ? -0.35 : 0.25
  let vx = 0, vy = 0
  let px = 0, py = 0 // puntero normalizado (-1..1)
  let tpx = 0, tpy = 0
  let dragging = false
  let lx = 0, ly = 0
  let idle = 0

  const pose = (t: number) => {
    const a = ease(assembleP)
    const e = smooth(exitP)
    // las dos mitades llegan desde lados opuestos (una es la otra girada 180°: la simetría se conserva)
    meshes.forEach((m, i) => {
      const s = i ? 1 : -1
      const far = 1 - a
      m.position.set(s * 1.9 * far, s * 1.2 * far, -1.6 * far)
      m.rotation.set(0, 0, s * -1.3 * far)
    })
    const breathe = reduced ? 0 : Math.sin(t * 0.6) * 0.05
    sym.rotation.x = rx + py * -0.22 + breathe * 0.5
    sym.rotation.y = ry + px * 0.32 + (mode === 'intro' ? (1 - a) * -0.9 : 0)
    sym.rotation.z = e * 0.7
    const sc = (0.86 + 0.14 * a) * (1 - 0.35 * e)
    sym.scale.setScalar(sc)
    halo.material.color.setScalar((mode === 'intro' ? 1 : 0.7) * a * (1 - e))
    halo.scale.setScalar(0.75 + 0.35 * a + Math.sin(t * 1.4) * 0.02)
    // los reflejos recorren las aristas: el estudio gira despacio
    scene.environmentRotation.set(0.25 + Math.sin(t * 0.21) * 0.25, t * 0.32, 0)
    renderer.toneMappingExposure = 1.05 * (1 - e)
  }

  // ---- el bucle ----
  let raf = 0
  let live = true
  let t0 = performance.now()
  let resolveReady: () => void = () => {}
  const ready = new Promise<void>((r) => (resolveReady = r))
  let first = true
  const anims: { from: number; to: number; ms: number; t0: number; key: 'a' | 'e'; done: () => void }[] = []

  const frame = (now: number) => {
    raf = 0
    if (!live) return
    const t = (now - t0) / 1000
    for (let i = anims.length - 1; i >= 0; i--) {
      const an = anims[i]
      const k = Math.min(1, (now - an.t0) / an.ms)
      const v = an.from + (an.to - an.from) * k
      if (an.key === 'a') assembleP = v
      else exitP = v
      if (k >= 1) { anims.splice(i, 1); an.done() }
    }
    px += (tpx - px) * 0.06
    py += (tpy - py) * 0.06
    if (!dragging) {
      vx *= 0.94
      vy *= 0.94
      ry += vy + (mode === 'free' && idle > 90 && !reduced ? 0.0022 : 0)
      rx += vx
      rx += (0 - rx) * (mode === 'free' ? 0.02 : 0.04)
      idle++
    }
    if (mode === 'intro' && !reduced) ry += 0.0016
    pose(t)
    renderer.render(scene, camera)
    if (first) { first = false; resolveReady() }
    if (reduced && !anims.length && !dirty) return
    dirty = false
    raf = requestAnimationFrame(frame)
  }

  const ro = new ResizeObserver(() => { resize(); raf ||= requestAnimationFrame(frame) })
  ro.observe(host)
  resize()

  // ---- el puntero ----
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' && !dragging) return
    tpx = (e.clientX / innerWidth) * 2 - 1
    tpy = (e.clientY / innerHeight) * 2 - 1
    if (dragging) {
      vy = (e.clientX - lx) * 0.006
      vx = (e.clientY - ly) * 0.004
      ry += vy
      rx = Math.max(-0.8, Math.min(0.8, rx + vx))
      lx = e.clientX
      ly = e.clientY
      idle = 0
    }
  }
  addEventListener('pointermove', onMove, { passive: true })
  const down = (e: PointerEvent) => { dragging = true; lx = e.clientX; ly = e.clientY; host.setPointerCapture(e.pointerId); host.classList.add('is-drag') }
  const up = () => { dragging = false; host.classList.remove('is-drag') }
  if (mode === 'free' && !reduced) {
    host.addEventListener('pointerdown', down)
    host.addEventListener('pointerup', up)
    host.addEventListener('pointercancel', up)
  }

  // ---- solo cuando se ve ----
  const io = new IntersectionObserver(([e]) => {
    live = e.isIntersecting && !document.hidden
    if (live) { t0 = performance.now() - 0; raf ||= requestAnimationFrame(frame) }
  })
  io.observe(host)
  const vis = () => { live = !document.hidden; if (live) raf ||= requestAnimationFrame(frame) }
  document.addEventListener('visibilitychange', vis)

  const run = (key: 'a' | 'e', to: number, ms: number) =>
    new Promise<void>((done) => {
      const from = key === 'a' ? assembleP : exitP
      anims.push({ from, to, ms, t0: performance.now(), key, done })
      raf ||= requestAnimationFrame(frame)
    })

  raf = requestAnimationFrame(frame)

  return {
    ready,
    assemble: (ms = 1500) => (reduced ? Promise.resolve() : run('a', 1, ms)),
    exit: (ms = 900) => run('e', 1, reduced ? 1 : ms),
    dispose() {
      live = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', vis)
      geos.forEach((g) => g.dispose())
      glass.dispose()
      env.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
