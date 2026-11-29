/**
 * v9 · La red: un globo de puntos en 3D, en tiempo real (Three.js), con la red de operación de OCEAN.
 *
 *  - La tierra son ~7.500 puntos precalculados (tools/globo/puntos.mjs → public/v9/globo.bin, 60 KB) sobre una esfera
 *    oscura con borde de luz y una retícula fina; las ciudades laten y arcos de luz viajan entre ellas.
 *  - Arrastrar gira el globo (con inercia); en reposo gira solo. Pasar o enfocar una ciudad de la lista la trae al
 *    frente. Los nombres son HTML proyectado (se apagan al pasar detrás).
 *  - Solo corre mientras se ve. Movimiento reducido: un cuadro quieto mirando a las Américas. Sin WebGL: la lista.
 */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, Group, LineSegments, Line, Mesh, MeshBasicMaterial,
  PerspectiveCamera, Points, Scene, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderer,
} from 'three'

type City = { id: string; lat: number; lon: number; base?: boolean }

const D = Math.PI / 180
const R = 1

function toVec(lat: number, lon: number, r = R, out = new Vector3()) {
  const c = Math.cos(lat * D)
  return out.set(c * Math.cos(lon * D) * r, Math.sin(lat * D) * r, -c * Math.sin(lon * D) * r)
}

/** el arco entre dos ciudades: círculo máximo levantado sobre la esfera */
function arc(a: City, b: City, steps = 72) {
  const va = toVec(a.lat, a.lon).normalize()
  const vb = toVec(b.lat, b.lon).normalize()
  const ang = va.angleTo(vb)
  const lift = 0.05 + ang * 0.22
  const pos = new Float32Array((steps + 1) * 3)
  const t = new Float32Array(steps + 1)
  const v = new Vector3()
  for (let i = 0; i <= steps; i++) {
    const s = i / steps
    // slerp
    const k1 = Math.sin((1 - s) * ang) / Math.sin(ang)
    const k2 = Math.sin(s * ang) / Math.sin(ang)
    v.copy(va).multiplyScalar(k1).addScaledVector(vb, k2).normalize().multiplyScalar(R + Math.sin(s * Math.PI) * lift)
    pos.set([v.x, v.y, v.z], i * 3)
    t[i] = s
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('aT', new BufferAttribute(t, 1))
  return g
}

export async function mountGlobo(
  stage: HTMLElement,
  section: HTMLElement,
  { reduced, cities, links }: { reduced: boolean; cities: City[]; links: [string, string][] },
): Promise<{ dispose(): void }> {
  const buf = await fetch('/v9/globo.bin').then((r) => r.arrayBuffer())
  const ll = new Float32Array(buf)

  const canvas = document.createElement('canvas')
  canvas.className = 'red9__gl'
  canvas.setAttribute('aria-hidden', 'true')
  stage.prepend(canvas)

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  const PR = Math.min(devicePixelRatio || 1, 2)
  renderer.setPixelRatio(PR)
  renderer.setClearColor(0x000000, 0)

  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, 0.1, 50)
  camera.position.set(0, 0, 4.4)

  const tilt = new Group() // rotación X (latitud)
  const spin = new Group() // rotación Y (longitud)
  tilt.add(spin)
  scene.add(tilt)

  // núcleo oscuro: tapa los puntos de atrás
  spin.add(new Mesh(new SphereGeometry(R * 0.992, 64, 48), new MeshBasicMaterial({ color: new Color('#050b12') })))

  // borde de luz (fresnel), por fuera
  const halo = new Mesh(
    new SphereGeometry(R * 1.16, 64, 48),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: BackSide,
      blending: AdditiveBlending,
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV;
        void main(){ float d = clamp(abs(dot(vN, vV)) / 0.51, 0., 1.); float k = pow(d, 2.4) * 0.42;
          gl_FragColor = vec4(vec3(0.70,0.76,0.82) * k, k); }`,
    }),
  )
  tilt.add(halo)

  // retícula: paralelos y meridianos cada 30°
  {
    const seg: number[] = []
    const a = new Vector3(), b = new Vector3()
    for (let lat = -60; lat <= 60; lat += 30)
      for (let lon = 0; lon < 360; lon += 3) {
        toVec(lat, lon, R * 1.001, a); toVec(lat, lon + 3, R * 1.001, b)
        seg.push(a.x, a.y, a.z, b.x, b.y, b.z)
      }
    for (let lon = 0; lon < 360; lon += 30)
      for (let lat = -84; lat < 84; lat += 3) {
        toVec(lat, lon, R * 1.001, a); toVec(lat + 3, lon, R * 1.001, b)
        seg.push(a.x, a.y, a.z, b.x, b.y, b.z)
      }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(seg), 3))
    spin.add(new LineSegments(g, new ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `varying float vF; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*position); vF = dot(n, normalize(-mv.xyz)); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying float vF; void main(){ gl_FragColor = vec4(0.70,0.75,0.80, 0.075 * smoothstep(0.0, 0.5, vF)); }`,
    })))
  }

  // la tierra: puntos
  const n = ll.length / 2
  const pos = new Float32Array(n * 3)
  const rnd = new Float32Array(n)
  const v = new Vector3()
  for (let i = 0; i < n; i++) {
    toVec(ll[i * 2], ll[i * 2 + 1], R * 1.002, v)
    pos.set([v.x, v.y, v.z], i * 3)
    rnd[i] = Math.random()
  }
  const lg = new BufferGeometry()
  lg.setAttribute('position', new BufferAttribute(pos, 3))
  lg.setAttribute('aR', new BufferAttribute(rnd, 1))
  const uni = { uTime: { value: 0 }, uPR: { value: PR }, uSize: { value: 2.1 } }
  const land = new Points(lg, new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: uni,
    vertexShader: `uniform float uTime, uPR, uSize; attribute float aR; varying float vF; varying float vT;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*position);
        vF = dot(n, normalize(-mv.xyz)); vT = 0.75 + 0.25*sin(uTime*1.3 + aR*40.);
        gl_PointSize = uSize*uPR*(0.55 + 0.45*smoothstep(0.,0.8,vF)); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float vF; varying float vT;
      void main(){ vec2 c = gl_PointCoord-.5; float d = length(c); if(d>.5) discard;
        float a = smoothstep(.5,.15,d) * mix(0.0, 0.92, smoothstep(-0.05, 0.55, vF)) * vT;
        gl_FragColor = vec4(mix(vec3(0.43,0.51,0.58), vec3(0.88,0.91,0.93), smoothstep(0.2,0.9,vF)), a); }`,
  }))
  spin.add(land)

  // las ciudades: núcleo + anillo que se expande
  const byId = new Map(cities.map((c) => [c.id, c]))
  const cpos = new Float32Array(cities.length * 3)
  const cph = new Float32Array(cities.length)
  const cbase = new Float32Array(cities.length)
  cities.forEach((c, i) => {
    toVec(c.lat, c.lon, R * 1.006, v)
    cpos.set([v.x, v.y, v.z], i * 3)
    cph[i] = i * 0.37
    cbase[i] = c.base ? 1 : 0
  })
  const cg = new BufferGeometry()
  cg.setAttribute('position', new BufferAttribute(cpos, 3))
  cg.setAttribute('aP', new BufferAttribute(cph, 1))
  cg.setAttribute('aB', new BufferAttribute(cbase, 1))
  const hot = new Float32Array(cities.length)
  cg.setAttribute('aH', new BufferAttribute(hot, 1))
  const marks = new Points(cg, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: uni,
    vertexShader: `uniform float uTime, uPR; attribute float aP, aB, aH; varying float vF, vPh, vB, vH;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*position);
        vF = dot(n, normalize(-mv.xyz)); vPh = fract(uTime*0.42 + aP); vB = aB; vH = aH;
        gl_PointSize = (54. + aB*14. + aH*18.)*uPR; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float vF, vPh, vB, vH;
      void main(){ float d = length(gl_PointCoord-.5)*2.;
        float core = smoothstep(0.16, 0.06, d) + smoothstep(0.34, 0.0, d)*0.35;
        float r = mix(0.12, 0.98, vPh); float ring = smoothstep(0.035, 0.0, abs(d-r)) * (1.-vPh) * 0.9;
        float a = (core + ring*(0.6+vB*0.4) + vH*smoothstep(0.5,0.0,d)*0.35) * smoothstep(0.0, 0.35, vF);
        gl_FragColor = vec4(vec3(1.), a); }`,
  }))
  spin.add(marks)

  // los arcos: luz que viaja
  const arcs: Line[] = []
  links.forEach(([a, b], i) => {
    const A = byId.get(a), B = byId.get(b)
    if (!A || !B) return
    const m = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { uTime: uni.uTime, uOff: { value: i * 0.29 } },
      vertexShader: `attribute float aT; varying float vT; varying float vF;
        void main(){ vT = aT; vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*position);
          vF = dot(n, normalize(-mv.xyz)); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uTime, uOff; varying float vT; varying float vF;
        void main(){ float h = fract(uTime*0.22 + uOff); float x = (vT - h);
          float head = exp(-x*x*260.) + exp(-(x+1.)*(x+1.)*260.);
          float tail = smoothstep(-0.35, 0.0, x) * step(x, 0.0) * 0.55;
          float a = (0.16 + head*1.1 + tail*0.5) * smoothstep(-0.25, 0.25, vF);
          gl_FragColor = vec4(vec3(0.9,0.93,0.95), a); }`,
    })
    const l = new Line(arc(A, B), m)
    spin.add(l)
    arcs.push(l)
  })

  // nombres (HTML proyectado)
  const labels = [...stage.querySelectorAll<HTMLElement>('[data-city-label]')]
  const lv = new Vector3()

  // orientación: mira a las Américas
  let rx = 14 * D, ry = -Math.PI / 2 - -72 * D
  let vx = 0, vy = 0
  let tx: number | null = null, ty: number | null = null
  const AUTO = reduced ? 0 : 0.0016

  let W = 0, H = 0
  const size = () => {
    const r = stage.getBoundingClientRect()
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height))
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    camera.updateProjectionMatrix()
  }
  size()
  const ro = new ResizeObserver(() => { size(); if (reduced) draw(0) })
  ro.observe(stage)

  // arrastrar
  let drag = false, px = 0, py = 0, idle = 0
  const down = (e: PointerEvent) => {
    drag = true; px = e.clientX; py = e.clientY; tx = ty = null
    stage.setPointerCapture(e.pointerId); stage.classList.add('is-drag')
  }
  const move = (e: PointerEvent) => {
    if (!drag) return
    const dx = e.clientX - px, dy = e.clientY - py
    px = e.clientX; py = e.clientY
    vy = dx * 0.0052; vx = dy * 0.0038
    ry += vy; rx = Math.max(-0.75, Math.min(0.9, rx + vx))
    idle = 0
  }
  const up = () => { drag = false; stage.classList.remove('is-drag') }
  if (!reduced) {
    stage.addEventListener('pointerdown', down)
    stage.addEventListener('pointermove', move)
    stage.addEventListener('pointerup', up)
    stage.addEventListener('pointercancel', up)
  }

  // la lista: traer una ciudad al frente
  const focusCity = (id: string | null) => {
    hot.fill(0)
    if (!id) { tx = ty = null; cg.attributes.aH.needsUpdate = true; return }
    const i = cities.findIndex((c) => c.id === id)
    if (i < 0) return
    hot[i] = 1
    cg.attributes.aH.needsUpdate = true
    const c = cities[i]
    tx = Math.max(-0.75, Math.min(0.9, c.lat * D))
    // el ángulo más corto
    let t = -Math.PI / 2 - c.lon * D
    while (t - ry > Math.PI) t -= Math.PI * 2
    while (t - ry < -Math.PI) t += Math.PI * 2
    ty = t
    labels.forEach((l) => l.classList.toggle('is-hot', l.dataset.cityLabel === id))
    if (reduced) { rx = tx; ry = ty; draw(0) }
  }
  section.querySelectorAll<HTMLElement>('[data-city]').forEach((el) => {
    const id = el.dataset.city!
    el.addEventListener('pointerenter', () => focusCity(id))
    el.addEventListener('focus', () => focusCity(id))
    el.addEventListener('pointerleave', () => { focusCity(null); labels.forEach((l) => l.classList.remove('is-hot')) })
    el.addEventListener('blur', () => { focusCity(null); labels.forEach((l) => l.classList.remove('is-hot')) })
  })

  const draw = (t: number) => {
    uni.uTime.value = t
    tilt.rotation.x = rx
    spin.rotation.y = ry
    scene.updateMatrixWorld()
    renderer.render(scene, camera)
    // nombres
    for (const l of labels) {
      const c = byId.get(l.dataset.cityLabel!)
      if (!c) continue
      toVec(c.lat, c.lon, R * 1.01, lv)
      spin.localToWorld(lv)
      const facing = lv.clone().normalize().dot(camera.position.clone().sub(lv).normalize())
      lv.project(camera)
      const x = (lv.x * 0.5 + 0.5) * W, y = (-lv.y * 0.5 + 0.5) * H
      l.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
      l.style.opacity = String(Math.max(0, Math.min(1, (facing - 0.15) * 3)))
    }
  }

  let raf = 0, live = false, t0 = performance.now()
  const loop = (now: number) => {
    raf = 0
    if (!live) return
    const t = (now - t0) / 1000
    if (!drag) {
      if (tx !== null && ty !== null) {
        rx += (tx - rx) * 0.07; ry += (ty - ry) * 0.07
      } else {
        vx *= 0.94; vy *= 0.94
        ry += vy + (idle > 40 ? AUTO : 0)
        rx = Math.max(-0.75, Math.min(0.9, rx + vx))
        rx += (14 * D - rx) * (idle > 120 ? 0.01 : 0)
        idle++
      }
    }
    draw(t)
    raf = requestAnimationFrame(loop)
  }
  const io = new IntersectionObserver(([e]) => {
    live = e.isIntersecting && !reduced
    section.classList.toggle('is-live', e.isIntersecting)
    if (live && !raf) raf = requestAnimationFrame(loop)
  }, { rootMargin: '120px 0px' })
  io.observe(stage)
  const vis = () => { if (document.hidden) live = false; else if (section.classList.contains('is-live') && !reduced) { live = true; raf ||= requestAnimationFrame(loop) } }
  document.addEventListener('visibilitychange', vis)

  draw(0)
  stage.classList.add('is-gl')

  return {
    dispose() {
      live = false
      cancelAnimationFrame(raf)
      io.disconnect(); ro.disconnect()
      document.removeEventListener('visibilitychange', vis)
      renderer.dispose()
      canvas.remove()
      arcs.length = 0
    },
  }
}
