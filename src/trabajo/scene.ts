/**
 * El archipiélago en Three.js: un mar de noche visto como una carta náutica viva.
 *
 *  - Un solo terreno: las siete islas y el fondo del mar salen de la misma función de altura (en el vértice). La tierra
 *    se dibuja con curvas de nivel finas (la IA es línea) y la costa con luz; el fondo, con batimetría tenue. La isla
 *    que se visita se enciende (las curvas pasan a blanco) y un sonar sale de ella por el agua.
 *  - Sobre cada isla flotan dos pantallas con las capturas reales del sistema (computador y teléfono), unidas a la
 *    cumbre por un haz de 1 px. Aparecen con un barrido de luz de arriba abajo.
 *  - La ruta del recorrido, punteada sobre el agua, se va encendiendo detrás de la cámara.
 *  - La cámara sigue una curva por paradas (STOPS); la página le pasa el avance (u) en cada cuadro.
 *
 * Monocromo de la casa: sin verde ni azul en el mundo; el color solo lo ponen las capturas de los clientes.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Group,
  Line,
  LineBasicMaterial,
  LineLoop,
  LinearMipmapLinearFilter,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three'
import { ISLES, STOPS, type Isle } from './isles'

export interface ArchOptions {
  canvas: HTMLCanvasElement
  /** una etiqueta HTML por isla (número y nombre), proyectada sobre su cumbre */
  tags: HTMLElement[]
  /** teléfono / pantalla estrecha: encuadre vertical y menos vértices */
  narrow: () => boolean
  low: boolean
  /** zonas de texto visibles: ninguna etiqueta se dibuja encima */
  avoid: () => DOMRect[]
}

export interface Arch {
  /** avance del recorrido: 0 = la entrada … STOPS.length − 1 = todo el archipiélago */
  setProgress(u: number): void
  /** posición de la cámara en el plano (para la carta) */
  camXZ(): { x: number; z: number }
  dispose(): void
}

const N = ISLES.length
const SPACE = new Color('#03060c')
const ABYSS = new Color('#06141d')
const SLATE = new Color('#2b404f')
const MIST = new Color('#b2c0cc')
const SNOW = new Color('#e0e7ed')

const NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return v;
}`

const TERRAIN_VS = /* glsl */ `
uniform vec4 uIsle[${N}];
uniform float uSeed[${N}];
uniform float uAct[${N}];
varying float vH;
varying float vAct;
varying vec3 vW;
${NOISE}
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec2 q = wp.xz;
  // el fondo del mar: lomas suaves entre -3,6 y -1
  float h = -2.4 + (fbm(q * 0.03) - 0.5) * 2.4;
  float act = 0.0;
  for (int i = 0; i < ${N}; i++) {
    vec4 I = uIsle[i];
    // la costa se tuerce (deformación del dominio): cada isla con su forma, nada de conos
    vec2 wq = q + 7.0 * vec2(fbm(q * 0.045 + uSeed[i]), fbm(q * 0.045 + uSeed[i] * 1.7 + 4.3)) - 3.5;
    vec2 d = wq - I.xy;
    float n = fbm(wq * 0.07 + uSeed[i]);
    float dist = length(d) / (I.z * (0.6 + 0.85 * n));
    // la plataforma bajo el agua, que sube hacia la costa
    float shelf = -0.35 - 2.2 * smoothstep(0.85, 2.6, dist);
    h = max(h, shelf);
    // la tierra: un cuerpo ancho y cordilleras (ruido en cresta) con varias cumbres
    float m = 1.0 - smoothstep(0.0, 1.0, dist);
    float body = smoothstep(0.0, 0.6, m);
    float r1 = 1.0 - abs(fbm(wq * 0.09 + uSeed[i] * 2.3) * 2.0 - 1.0);
    float r2 = fbm(wq * 0.24 + uSeed[i] * 5.1);
    float land = I.w * body * (0.26 + 0.9 * pow(r1, 1.7) * (0.55 + 0.8 * r2)) * (0.55 + 0.45 * m) - 0.45;
    h = max(h, land);
    act = max(act, uAct[i] * (1.0 - smoothstep(0.6, 2.8, dist)));
  }
  vH = h;
  vAct = act;
  wp.y = h > 0.0 ? h : h * 0.5;
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`

const TERRAIN_FS = /* glsl */ `
uniform vec3 uSpace;
uniform vec3 uAbyss;
uniform vec3 uSlate;
uniform vec3 uMist;
uniform vec3 uSnow;
uniform float uTime;
uniform vec2 uSonar;
uniform float uSonarOn;
uniform float uAll;
varying float vH;
varying float vAct;
varying vec3 vW;

// línea de 1 px (con antialias) cada 1/k unidades de v
float iso(float v, float k, float w){
  float x = v * k;
  float f = abs(fract(x - 0.5) - 0.5) / max(fwidth(x), 1e-4);
  return 1.0 - min(f / w, 1.0);
}

void main(){
  float a = clamp(max(vAct, uAll), 0.0, 1.0);
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  float shade = clamp(dot(n, normalize(vec3(-0.45, 0.8, 0.4))), 0.0, 1.0);
  vec3 col = uSpace;
  float d = length(vW - cameraPosition);
  if (vH > 0.0) {
    // tierra: relieve gris muy oscuro y curvas de nivel cada 0,5 (mayores cada 2,5)
    col = mix(uSpace, uAbyss * 2.4, 0.2 + 0.8 * shade * shade);
    float minor = iso(vH, 1.45, 1.0);
    float major = iso(vH, 0.36, 1.3);
    col += uMist * minor * (0.07 + 0.38 * a);
    col += uSnow * major * (0.06 + 0.75 * a);
    // la cumbre de la isla encendida guarda un poco de luz
    col += uSnow * smoothstep(2.5, 9.0, vH) * 0.05 * a;
  } else {
    // agua: batimetría tenue (más viva en lo bajo) y la retícula de la carta cada 10 unidades
    float shallow = smoothstep(-3.6, 0.0, vH);
    float bath = iso(vH, 1.6, 1.0);
    col += uSlate * bath * (0.18 + 0.42 * shallow) * (0.55 + 0.9 * a);
    float grid = max(iso(vW.x, 0.1, 0.7), iso(vW.z, 0.1, 0.7));
    col += uSlate * grid * 0.16;
    // el sonar: anillos que salen de la isla visitada
    float sd = length(vW.xz - uSonar);
    float ph = fract(sd / 15.0 - uTime * 0.16);
    float ring = pow(1.0 - abs(ph * 2.0 - 1.0), 28.0) * exp(-sd / 34.0) * smoothstep(8.0, 14.0, sd);
    col += uMist * ring * 0.34 * uSonarOn;
  }
  // la costa: la línea más viva de la carta
  float coast = 1.0 - smoothstep(0.0, 0.16, abs(vH));
  col += uSnow * coast * (0.16 + 0.84 * a);
  // bruma: lo lejano se funde con la noche
  col = mix(col, uSpace, 1.0 - exp(-d * 0.0105));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`

const SCREEN_VS = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

const SCREEN_FS = /* glsl */ `
uniform sampler2D map;
uniform float uHas;
uniform float uOp;
uniform float uWipe;
uniform float uTime;
uniform vec3 uSnow;
varying vec2 vUv;
void main(){
  vec3 c = mix(vec3(0.012, 0.024, 0.035), texture2D(map, vUv).rgb, uHas);
  // barrido de arriba abajo: lo descubierto se ve, el frente es una línea de luz
  float y = 1.0 - vUv.y;
  float shown = 1.0 - smoothstep(uWipe - 0.015, uWipe, y);
  float front = exp(-pow((y - uWipe) * 70.0, 2.0)) * (1.0 - step(0.999, uWipe));
  // líneas de barrido muy finas: es una proyección, pero se lee
  c *= 0.965 + 0.035 * sin(vUv.y * 820.0 - uTime * 1.6);
  c += uSnow * front * 0.9;
  gl_FragColor = vec4(c, uOp * max(shown, front));
  #include <colorspace_fragment>
}`

const ROUTE_VS = /* glsl */ `
attribute float aT;
varying float vT;
varying float vD;
void main(){
  vT = aT;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vD = length(wp.xyz - cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`

const ROUTE_FS = /* glsl */ `
uniform float uProg;
uniform vec3 uMist;
uniform vec3 uSnow;
varying float vT;
varying float vD;
void main(){
  float dash = step(0.45, fract(vT * 260.0));
  float done = step(vT, uProg);
  float head = exp(-pow((vT - uProg) * 90.0, 2.0));
  vec3 c = mix(uMist, uSnow, head);
  float a = (done * 0.5 + (1.0 - done) * 0.07) * dash + head * 0.9;
  a *= exp(-vD * 0.008);
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`

/** las pantallas: altura sobre la cumbre y escala */
const LIFT = 6.4
const SCALE = 1.3

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

interface Screens {
  group: Group
  desk: Mesh<PlaneGeometry, ShaderMaterial>
  tel: Mesh<PlaneGeometry, ShaderMaterial>
  frames: LineBasicMaterial
  beam: LineBasicMaterial
  telFrame: LineLoop
  loaded: boolean
}

export function mountArchipelago(opts: ArchOptions): Arch {
  const { canvas, tags, narrow, low, avoid } = opts
  let rects: DOMRect[] = []
  let rectsAt = 0
  const renderer = new WebGLRenderer({ canvas, antialias: !low, alpha: false, powerPreference: 'high-performance' })
  renderer.setClearColor(SPACE, 1)
  const camera = new PerspectiveCamera(38, 1, 0.5, 900)

  // ---------- el terreno ----------
  const W = 250
  const D = 220
  const seg = low ? 180 : narrow() ? 220 : 340
  const geo = new PlaneGeometry(W, D, seg, Math.round((seg * D) / W))
  geo.rotateX(-Math.PI / 2)
  geo.translate(-10, 0, -26)
  const act = new Float32Array(N)
  const terrainMat = new ShaderMaterial({
    vertexShader: TERRAIN_VS,
    fragmentShader: TERRAIN_FS,
    uniforms: {
      uIsle: { value: ISLES.map((s) => new Vector4(s.x, s.z, s.r, s.h)) },
      uSeed: { value: ISLES.map((s) => s.seed) },
      uAct: { value: act },
      uSpace: { value: SPACE },
      uAbyss: { value: ABYSS },
      uSlate: { value: SLATE },
      uMist: { value: MIST },
      uSnow: { value: SNOW },
      uTime: { value: 0 },
      uSonar: { value: new Vector2(ISLES[0].x, ISLES[0].z) },
      uSonarOn: { value: 0 },
      uAll: { value: 0 },
    },
  })
  const terrain = new Mesh(geo, terrainMat)
  terrain.frustumCulled = false

  // ---------- la ruta ----------
  const start = new Vector3(-128, 0.12, 72)
  const finish = new Vector3(88, 0.12, -118)
  const routePts = [start, ...ISLES.map((s) => new Vector3(s.x, 0.12, s.z)), finish]
  const curve = new CatmullRomCurve3(routePts, false, 'centripetal')
  const SAMPLES = 900
  const pts = curve.getPoints(SAMPLES)
  const rGeo = new BufferGeometry().setFromPoints(pts)
  const ts = new Float32Array(pts.length)
  for (let i = 0; i < pts.length; i++) ts[i] = i / (pts.length - 1)
  rGeo.setAttribute('aT', new BufferAttribute(ts, 1))
  const routeMat = new ShaderMaterial({
    vertexShader: ROUTE_VS,
    fragmentShader: ROUTE_FS,
    transparent: true,
    depthWrite: false,
    uniforms: { uProg: { value: 0 }, uMist: { value: MIST }, uSnow: { value: SNOW } },
  })
  const route = new Line(rGeo, routeMat)
  route.frustumCulled = false
  // la ruta, en la escala del recorrido: la isla j está en (j + 1) / (puntos − 1) de la curva
  const routeAt = (j: number) => (j + 1) / (routePts.length - 1)

  // ---------- las pantallas ----------
  const loader = new TextureLoader()
  const screens: Screens[] = ISLES.map((s) => makeScreens(s))
  function makeScreens(s: Isle): Screens {
    const group = new Group()
    group.position.set(s.x, s.h + LIFT, s.z)
    group.scale.setScalar(SCALE)
    const mk = (w: number, h: number) =>
      new Mesh(
        new PlaneGeometry(w, h),
        new ShaderMaterial({
          vertexShader: SCREEN_VS,
          fragmentShader: SCREEN_FS,
          transparent: true,
          depthWrite: false,
          side: DoubleSide,
          uniforms: {
            map: { value: null as Texture | null },
            uHas: { value: 0 },
            uOp: { value: 0 },
            uWipe: { value: 0 },
            uTime: { value: 0 },
            uSnow: { value: SNOW },
          },
        }),
      )
    const desk = mk(10, 6.25)
    const tel = mk(2.88, 6.24)
    const out = s.side === 'l' ? 1 : -1
    tel.position.set(out * 6.55, -0.55, 0.9)
    desk.renderOrder = 2
    tel.renderOrder = 3
    const frames = new LineBasicMaterial({ color: MIST, transparent: true, opacity: 0, depthWrite: false })
    const rect = (w: number, h: number, pad: number) => {
      const x = w / 2 + pad
      const y = h / 2 + pad
      return new BufferGeometry().setFromPoints([new Vector3(-x, -y, 0), new Vector3(x, -y, 0), new Vector3(x, y, 0), new Vector3(-x, y, 0)])
    }
    const fDesk = new LineLoop(rect(10, 6.25, 0.18), frames)
    const fTel = new LineLoop(rect(2.88, 6.24, 0.14), frames)
    fTel.position.copy(tel.position)
    const beam = new LineBasicMaterial({ color: SNOW, transparent: true, opacity: 0, depthWrite: false })
    const beamLine = new Line(new BufferGeometry().setFromPoints([new Vector3(0, -(LIFT + 2.5) / SCALE, 0), new Vector3(0, -3.3, 0)]), beam)
    group.add(desk, tel, fDesk, fTel, beamLine)
    group.visible = false
    return { group, desk, tel, frames, beam, telFrame: fTel, loaded: false }
  }
  function load(i: number) {
    const sc = screens[i]
    if (sc.loaded) return
    sc.loaded = true
    const s = ISLES[i]
    const big = !narrow() && !low && window.devicePixelRatio * window.innerWidth > 1600
    const set = (m: Mesh<PlaneGeometry, ShaderMaterial>, url: string) =>
      loader.load(url, (t) => {
        t.colorSpace = SRGBColorSpace
        t.minFilter = LinearMipmapLinearFilter
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
        m.material.uniforms.map.value = t
        m.material.uniforms.uHas.value = 1
      })
    set(sc.desk, `/trabajo/${s.shot}-${big ? 1440 : 960}.webp`)
    set(sc.tel, `/trabajo/${s.tel}-tel.webp`)
  }

  // ---------- la cámara por paradas ----------
  const camPos: Vector3[] = []
  const camTgt: Vector3[] = []
  const stopRoute: number[] = []
  function buildKeys() {
    camPos.length = 0
    camTgt.length = 0
    stopRoute.length = 0
    const nar = narrow()
    let prev = new Vector3(-150, 0, 120)
    STOPS.forEach((st, k) => {
      if (st.kind === 'intro') {
        camPos.push(nar ? new Vector3(-150, 96, 128) : new Vector3(-138, 52, 98))
        camTgt.push(new Vector3(-30, 0, -18))
        stopRoute.push(0)
      } else if (st.kind === 'isle') {
        const s = ISLES[st.i]
        const c = new Vector3(s.x, 0, s.z)
        const a = c.clone().sub(prev).setY(0).normalize()
        const dist = nar ? 44 : 37
        const up = nar ? 17 : 12.5
        camPos.push(c.clone().addScaledVector(a, -dist).add(new Vector3(0, s.h + up, 0)))
        camTgt.push(new Vector3(s.x, s.h + (nar ? 5.4 : 4.4), s.z))
        stopRoute.push(routeAt(st.i))
        prev = c
      } else if (st.kind === 'cross') {
        camPos.push(new Vector3(-44, nar ? 44 : 34, 14))
        camTgt.push(new Vector3(26, 0, -62))
        stopRoute.push((routeAt(2) + routeAt(3)) / 2)
        prev = new Vector3(-44, 0, 14)
      } else {
        camPos.push(nar ? new Vector3(-10, 260, 40) : new Vector3(-14, 178, 36))
        camTgt.push(new Vector3(-14, 0, -30))
        stopRoute.push(1)
      }
      void k
    })
  }
  buildKeys()
  let posCurve = new CatmullRomCurve3(camPos, false, 'centripetal', 0.5)
  let tgtCurve = new CatmullRomCurve3(camTgt, false, 'centripetal', 0.5)

  // ---------- estado ----------
  let u = 0
  let uShown = 0
  const actShown = new Float32Array(N)
  const mouse = new Vector2()
  const mouseShown = new Vector2()
  const t0 = performance.now()
  let raf = 0
  let w = 0
  let h = 0

  function resize() {
    w = canvas.clientWidth || window.innerWidth
    h = canvas.clientHeight || window.innerHeight
    const nar = narrow()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : nar ? 1.5 : 1.75))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = nar ? 52 : 38
    camera.updateProjectionMatrix()
    buildKeys()
    posCurve = new CatmullRomCurve3(camPos, false, 'centripetal', 0.5)
    tgtCurve = new CatmullRomCurve3(camTgt, false, 'centripetal', 0.5)
  }
  resize()
  const ro = new ResizeObserver(() => resize())
  ro.observe(canvas)

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    mouse.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  const look = new Vector3()
  const tagPos = new Vector3()
  const last = STOPS.length - 1

  // el lado del encuadre: con el panel a la izquierda, la isla se corre a la derecha (y al revés); en el teléfono,
  // el panel va abajo y la isla sube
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
    if (nar) {
      // la entrada y el final, centrados
      const edge = Math.max(1 - smooth(0, 1, uu), smooth(last - 1, last, uu))
      y *= 1 - edge
    }
    // en la entrada el archipiélago queda a la derecha del titular
    const start = 1 - smooth(0, 0.9, uu)
    if (!nar) {
      x += start * -0.14
      y += start * 0.06
    }
    // al final el archipiélago sube y deja abajo el cierre
    y += smooth(last - 0.8, last, uu) * (nar ? 0.12 : 0.16)
    return { x, y }
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    if (document.hidden) return
    const time = (now - t0) / 1000
    uShown += (u - uShown) * 0.085
    if (Math.abs(u - uShown) < 1e-4) uShown = u
    const tt = Math.min(1, Math.max(0, uShown / last))
    posCurve.getPoint(tt, camera.position)
    tgtCurve.getPoint(tt, look)
    mouseShown.lerp(mouse, 0.05)
    camera.position.x += mouseShown.x * 0.9
    camera.position.y += -mouseShown.y * 0.5
    camera.lookAt(look)
    const sh = viewShift(uShown)
    camera.setViewOffset(w, h, sh.x * w, sh.y * h, w, h)

    // qué isla se enciende
    let sonarK = -1
    let sonarW = 0
    const all = smooth(last - 0.85, last, uShown)
    const intro = 1 - smooth(0.15, 0.9, uShown)
    for (let k = 0; k <= last; k++) {
      const st = STOPS[k]
      if (st.kind !== 'isle') continue
      const i = st.i
      const target = 1 - smooth(0.12, 0.62, Math.abs(uShown - k))
      actShown[i] += (target - actShown[i]) * 0.12
      act[i] = Math.max(actShown[i], all * 0.55, intro * 0.32)
      if (actShown[i] > sonarW) {
        sonarW = actShown[i]
        sonarK = i
      }
      if (Math.abs(u - k) < 2.2) load(i)
    }
    const tu = terrainMat.uniforms
    tu.uTime.value = time
    tu.uAll.value = Math.max(all * 0.35, intro * 0.12)
    if (sonarK >= 0) tu.uSonar.value.set(ISLES[sonarK].x, ISLES[sonarK].z)
    tu.uSonarOn.value = sonarW

    // la ruta, encendida hasta donde va la cámara
    const k0 = Math.floor(uShown)
    const k1 = Math.min(last, k0 + 1)
    const f = uShown - k0
    routeMat.uniforms.uProg.value = stopRoute[k0] + (stopRoute[k1] - stopRoute[k0]) * f

    // las pantallas
    screens.forEach((sc, i) => {
      const a = actShown[i]
      const vis = a > 0.01
      sc.group.visible = vis
      if (!vis) return
      sc.group.lookAt(camera.position.x, sc.group.position.y, camera.position.z)
      // en el teléfono, el celular se monta sobre la esquina del computador: las dos pantallas caben
      const out = ISLES[i].side === 'l' ? 1 : -1
      if (narrow()) sc.tel.position.set(out * 4.2, -1.5, 1.4)
      else sc.tel.position.set(out * 6.55, -0.55, 0.9)
      sc.telFrame.position.copy(sc.tel.position)
      sc.group.position.y = ISLES[i].h + LIFT - (1 - a) * 1.8
      const wipe = smooth(0.05, 0.95, a)
      for (const m of [sc.desk, sc.tel]) {
        const un = m.material.uniforms
        un.uOp.value = smooth(0, 0.35, a)
        un.uWipe.value = m === sc.tel ? smooth(0.25, 1, a) : wipe
        un.uTime.value = time
      }
      sc.frames.opacity = 0.55 * a
      sc.beam.opacity = 0.8 * a
    })

    // las etiquetas de las islas que no se visitan (al final, todas)
    if (now - rectsAt > 200) {
      rects = avoid()
      rectsAt = now
    }
    let visiting = 0
    for (let i = 0; i < N; i++) visiting = Math.max(visiting, actShown[i])
    tags.forEach((tag, i) => {
      const s = ISLES[i]
      tagPos.set(s.x, s.h + 1.6, s.z).project(camera)
      const behind = tagPos.z > 1
      const op = behind ? 0 : Math.max(0, 1 - visiting * 2.4) * (0.35 + 0.65 * Math.max(all, 1 - smooth(60, 150, camera.position.distanceTo(tagPos.set(s.x, s.h, s.z)))))
      tagPos.set(s.x, s.h + 1.6, s.z).project(camera)
      const sx = (tagPos.x + 1) / 2
      const sy = (1 - tagPos.y) / 2
      let keep = 1
      const px = sx * w
      const py = sy * h
      if (px < 80 || px > w - 80) keep = 0
      for (const r of rects) if (px > r.left - 24 && px < r.right + 24 && py > r.top - 30 && py < r.bottom + 40) keep = 0
      tag.style.opacity = (op * keep).toFixed(3)
      tag.style.transform = `translate3d(${((tagPos.x + 1) / 2) * w}px, ${((1 - tagPos.y) / 2) * h}px, 0)`
    })

    renderer.render(scene, camera)
  }

  // ---------- la escena ----------
  const scene = new Scene()
  scene.add(terrain, route, ...screens.map((s) => s.group))
  load(0)
  raf = requestAnimationFrame(frame)

  return {
    setProgress(v: number) {
      u = Math.min(last, Math.max(0, v))
    },
    camXZ() {
      return { x: camera.position.x, z: camera.position.z }
    },
    dispose() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      renderer.dispose()
    },
  }
}
