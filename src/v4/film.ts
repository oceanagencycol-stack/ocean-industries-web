/**
 * La línea de tiempo de la v4: UNA secuencia.
 *
 * El scroll mueve la película a velocidad CONSTANTE de principio a fin (cada segundo de película cuesta lo mismo de
 * scroll): no hay capítulos que se detengan ni cruces que corran. Todo lo demás son capas de esa misma toma:
 *
 *   scroll (amortiguado) → t (segundo del máster) → el cuadro (stage.ts: gradación, medio, foco, destellos)
 *                                                 → los rótulos .beat[data-t="entra:sale"] (letras, cifras, servicios)
 *                                                 → telemetría (altímetro, código de tiempo, capítulos) y rótulos anclados
 *
 * Cada .beat ocupa en el documento exactamente su tramo de scroll (para el sonido, los anclajes y la analítica), pero
 * su contenido vive fijo sobre la película: nada sube, nada tapa la imagen, nada cambia de escena.
 * Al final la película se resuelve en blanco y el epílogo (trabajo, agenda, pagos) sigue sobre esa misma luz.
 */
import { lang, onLang } from '../ui/i18n'
import { SCRIPT } from '../ui/live'
import { createStage, SCRIMS, type Look, type Stage, type StageFrame } from './stage'
import { ALT, CALLOUTS as CALLOUT_DEFS, FOCUS, MEDIA, ROCA as ROCA_H, ROCA_V, WATERLINE as WATERLINE_H, WATERLINE_V, flash, formatAlt, look, num, vec } from './script'
import simboloUrl from '../../marca/v3/simbolo-simetrico.svg?url'
import logoUrl from '../../marca/v3/logo-sin-r.svg?url'
import { preload } from './preload'
import timing from './film.json'

const FPS = timing.fps
const FR = timing.frames
const SHOTS = FR.length - 1
const DUR = (FR[SHOTS] - 1) / FPS
const FADE = 0.55 // s de película para entrar o salir un rótulo
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
const ALT_WORDS = { es: ['Altitud', 'Profundidad'], en: ['Altitude', 'Depth'], pt: ['Altitude', 'Profundidade'] }

/** segundo del máster → unidades de toma (el guion técnico está en tomas) */
function toU(t: number): number {
  const f = clamp(t, 0, DUR) * FPS
  let i = 0
  while (i < SHOTS - 1 && FR[i + 1] <= f) i++
  return i + clamp((f - FR[i]) / (FR[i + 1] - FR[i] - 1))
}

interface Beat {
  el: HTMLElement
  inner: HTMLElement
  t0: number
  t1: number
  ch: number
  lines: { el: HTMLElement; at: number; last: number }[]
  shade: number[]
  /** cajas del texto (l, t, r, b en px de pantalla) que el shader recoge detrás del rótulo */
  scrims: number[]
  /** fuerza de esa luz de lectura (data-scrim, 1 por defecto) */
  scrimK: number
  /** segundos de película que tarda en entrar (data-fade; el sello se arma más despacio) */
  fade: number
  a: number
  e: number
  on: boolean
}

type Box = [number, number, number, number]

/** une cajas vecinas (a menos de `gap` px) y deja como mucho `max`, uniendo las que menos área agregan */
function cluster(boxes: Box[], gap: number, max: number): Box[] {
  const join = (a: Box, c: Box) => {
    a[0] = Math.min(a[0], c[0])
    a[1] = Math.min(a[1], c[1])
    a[2] = Math.max(a[2], c[2])
    a[3] = Math.max(a[3], c[3])
  }
  for (let again = true; again; ) {
    again = false
    for (let i = 0; i < boxes.length && !again; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], c = boxes[j]
        if (a[0] - gap < c[2] && c[0] - gap < a[2] && a[1] - gap < c[3] && c[1] - gap < a[3]) {
          join(a, c)
          boxes.splice(j, 1)
          again = true
          break
        }
      }
    }
  }
  const area = (a: Box) => (a[2] - a[0]) * (a[3] - a[1])
  while (boxes.length > max) {
    let bi = 0, bj = 1, best = Infinity
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], c = boxes[j]
        const grown = (Math.max(a[2], c[2]) - Math.min(a[0], c[0])) * (Math.max(a[3], c[3]) - Math.min(a[1], c[1])) - area(a) - area(c)
        if (grown < best) {
          best = grown
          bi = i
          bj = j
        }
      }
    }
    join(boxes[bi], boxes[bj])
    boxes.splice(bj, 1)
  }
  return boxes
}

/** lo que se lee en un rótulo: palabras de los titulares, etiquetas, textos, botones, cifras */
// «Arriba» va en tinta abisal sobre el cielo claro: esa no se oscurece
const READ = '.w, .kicker > span, .deck, .actions > *, .where, .lt, .figs > div, .stat, .berg__low b, .berg__low span, .valeria-open, .proof'

function split(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
    const text = el.textContent ?? ''
    el.textContent = ''
    // el lector de pantalla lee la frase entera de un texto oculto (un aria-label en un span no vale: Lighthouse,
    // aria-prohibited-attr); las letras sueltas van ocultas para él
    const sr = document.createElement('span')
    sr.className = 'sr-only'
    sr.textContent = text
    let seed = 7
    for (const word of text.split(/(\s+)/)) {
      if (!word) continue
      if (/^\s+$/.test(word)) {
        el.append(document.createTextNode(' '))
        continue
      }
      const w = document.createElement('span')
      w.className = 'w'
      w.setAttribute('aria-hidden', 'true')
      for (const c of word) {
        const s = document.createElement('span')
        s.className = 'ch'
        seed = (seed * 9301 + 49297 + c.charCodeAt(0) * 7) % 233280
        s.style.setProperty('--r', (0.1 + (seed / 233280) * 0.9).toFixed(3))
        s.textContent = c
        w.append(s)
      }
      el.append(w)
    }
    el.append(sr)
  })
}

export function initFilm(opts: { reduced: boolean; lite: boolean }): void {
  const html = document.documentElement
  const canvas = document.querySelector<HTMLCanvasElement>('.stage__gl')
  const video = document.querySelector<HTMLVideoElement>('.stage__src')
  const poster = document.querySelector<HTMLImageElement>('.stage__poster img')
  const reel = document.querySelector<HTMLElement>('.film-track')
  const altiVal = document.querySelector<HTMLElement>('[data-alti]')
  const altiLabel = document.querySelector<HTMLElement>('[data-alti-label]')
  const altiBox = document.querySelector<HTMLElement>('.alti')
  const tcEl = document.querySelector<HTMLElement>('[data-tc]')
  const nowEl = document.querySelector<HTMLElement>('[data-now]')
  const scrub = document.querySelector<HTMLElement>('.scrub')
  const ticks = [...document.querySelectorAll<HTMLAnchorElement>('.scrub a[data-ch]')]
  const berg = document.querySelector<HTMLElement>('.berg')
  /** v6: la marca grabada en la roca del fondo (el grabado se proyecta sobre la cara lisa del último cuadro) */
  const roca = document.querySelector<HTMLElement>('.roca-film')
  const rocaGlifos = roca ? [...roca.querySelectorAll<HTMLElement>('.roca__glifo')] : []
  let rocaVis = -1
  roca?.querySelector<HTMLElement>('.roca__glifo--simbolo')?.style.setProperty('--glifo', `url("${simboloUrl}")`)
  roca?.querySelector<HTMLElement>('.roca__glifo--logo')?.style.setProperty('--glifo', `url("${logoUrl}")`)
  const chatBox = document.querySelector<HTMLElement>('[data-chat]')
  if (!canvas || !video || !reel) return

  split(document)
  document.querySelectorAll<HTMLElement>('[data-k]').forEach((el) => el.style.setProperty('--k', el.dataset.k ?? '0'))

  const beats: Beat[] = [...document.querySelectorAll<HTMLElement>('.beat[data-t]')].map((el) => {
    const [t0, t1] = (el.dataset.t ?? '0:0').split(':').map(Number)
    el.style.setProperty('--t0', String(t0))
    el.style.setProperty('--t1', String(t1))
    const lines = [...el.querySelectorAll<HTMLElement>('.ln')].map((l) => ({ el: l, at: Number(l.dataset.at ?? 0), last: -1 }))
    return {
      el,
      inner: el.querySelector<HTMLElement>('.beat__in') ?? el,
      t0,
      t1,
      ch: Number(el.dataset.ch ?? -1),
      lines,
      shade: (el.dataset.shade ?? '0,0,0,0').split(',').map(Number),
      scrims: [],
      scrimK: Number(el.dataset.scrim ?? 1),
      fade: Number(el.dataset.fade ?? FADE),
      a: -1,
      e: -1,
      on: true,
    }
  })
  const chapters = beats.filter((b) => b.ch >= 0)
  const agentes = beats.find((b) => b.el.id === 'agentes')
  ticks.forEach((a) => {
    const c = chapters.find((b) => b.ch === Number(a.dataset.ch))
    if (c) a.style.setProperty('--at', (c.t0 / DUR).toFixed(4))
  })

  const messages = SCRIPT.es.map(([who, text]) => {
    const node = document.createElement('p')
    node.className = who === 'cli' ? 'msg msg--in' : 'msg msg--out'
    node.textContent = text
    return node
  })
  // Valeria escribe antes de cada respuesta, y la conversación termina en el resultado: la cita agendada
  const typing = document.createElement('p')
  typing.className = 'msg msg--out msg--typing'
  typing.setAttribute('aria-hidden', 'true')
  typing.append(document.createElement('i'), document.createElement('i'), document.createElement('i'))
  typing.hidden = true
  const OK: Record<string, [string, string]> = {
    es: ['Videollamada agendada', 'Mañana · 10:00 a. m.'],
    en: ['Video call booked', 'Tomorrow · 10:00 a.m.'],
    pt: ['Videochamada agendada', 'Amanhã · 10:00'],
  }
  const ok = document.createElement('p')
  ok.className = 'va__ok'
  ok.innerHTML = '<span class="va__okic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path class="va__tick" d="M9 15l2 2 4-4"/></svg></span><span class="va__okt"><b></b><span></span></span>'
  ok.hidden = true
  const items: HTMLElement[] = [...messages, ok]
  chatBox?.replaceChildren(...messages, typing, ok)
  function translateChat() {
    const script = SCRIPT[lang()]
    messages.forEach((node, i) => { node.textContent = script[i][1] })
    const [t, d] = OK[lang()] ?? OK.es
    ok.querySelector('b')!.textContent = t
    ok.querySelector('.va__okt > span')!.textContent = d
  }
  const transcript = document.querySelector('[data-transcript]')
  if (transcript) {
    const rows = SCRIPT.es.map((line, i) => {
      const node = messages[i].cloneNode(false) as HTMLElement
      node.dataset.es = line[1]
      node.dataset.en = SCRIPT.en[i][1]
      node.dataset.pt = SCRIPT.pt[i][1]
      node.textContent = SCRIPT[lang()][i][1]
      return node
    })
    transcript.replaceChildren(...rows)
  }
  translateChat()
  let lastAlt = ''
  let lastTc = ''
  let lastNow = -2
  let lastHud = ''
  let lastChat = -1
  onLang(() => {
    split(document)
    translateChat()
    if (!html.classList.contains('no-stage')) requestAnimationFrame(refresh)
    for (const b of beats) for (const l of b.lines) l.last = -1
    lastAlt = ''
    lastNow = -2
    lastChat = -1
  })

  // ---- el largo del recorrido: cada segundo de película cuesta lo mismo ----
  let V = innerHeight
  let W = innerWidth
  let sps = 1 // px de scroll por segundo de película
  let reelTop = 0
  let stage: Stage | null = null
  function measure() {
    lastChat = -1
    V = innerHeight
    W = innerWidth
    sps = Math.round(V * (W < 700 ? 0.5 : 0.62))
    html.style.setProperty('--sps', `${sps}px`)
    html.style.setProperty('--vh', `${V / 100}px`)
    reelTop = reel!.getBoundingClientRect().top + scrollY
    stage?.resize()
  }

  // ---- el escenario ----
  let sd = opts.lite || W < 900
  // el teléfono en vertical usa el máster 9:16 (sus propias tomas): foco al centro, sin etiquetas, su roca y su línea de agua
  const SRC = timing.src as { hd: string; sd: string; vhd?: string; vsd?: string }
  const vert = W / V < 0.75 && !!SRC.vhd
  const ROCA = vert ? ROCA_V : ROCA_H
  const WATERLINE = vert ? WATERLINE_V : WATERLINE_H
  if (vert) html.classList.add('film-vert')
  try {
    stage = createStage(canvas, video, poster, sd)
  } catch {
    stage = null
  }
  if (!stage) {
    html.classList.add('no-stage')
    document.querySelector('.pre')?.remove()
    return
  }

  sd ||= stage.software
  const L: Look = { exposure: 1, contrast: 1, saturation: 1, tint: [1, 1, 1], vignette: 0, grain: 0, fade: 0 }
  const frame: StageFrame = {
    t: 0, vel: 0, focus: [0.5, 0.5], zoom: 1.045, look: L, medium: { w: [0, 0, 0, 0] }, flash: 0, shade: [0, 0, 0, 0], hud: 0,
    scrim: new Float32Array(SCRIMS * 4), scrimA: new Float32Array(SCRIMS), scrimN: 0,
  }
  const fpos: [number, number] = [0.5, 0.5]

  /** del video a la pantalla con el encuadre actual (el mismo cálculo del shader) */
  /** matrix3d que lleva la caja w×h a las cuatro esquinas P (arriba izq., arriba der., abajo der., abajo izq.) */
  function homography(w: number, h: number, P: [number, number][]): string {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = P
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3
    const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3
    const det = dx1 * dy2 - dx2 * dy1 || 1e-9
    const g = (dx3 * dy2 - dx2 * dy3) / det
    const k = (dx1 * dy3 - dx3 * dy1) / det
    const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, c = x0
    const d = y1 - y0 + g * y1, e = y3 - y0 + k * y3, f = y0
    const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, c, f, 0, 1]
    return `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`
  }

  function project(vx: number, vy: number, out: [number, number]): [number, number] {
    const vidA = video!.videoWidth ? video!.videoWidth / video!.videoHeight : vert ? 9 / 16 : 1920 / 1068
    const sa = W / V
    let sx = 1, sy = 1
    if (sa > vidA) sy = vidA / sa
    else sx = sa / vidA
    sx /= frame.zoom
    sy /= frame.zoom
    const cx = clamp(frame.focus[0], sx / 2, 1 - sx / 2)
    const cy = clamp(1 - frame.focus[1], sy / 2, 1 - sy / 2)
    out[0] = ((vx - cx) / sx + 0.5) * W
    out[1] = (1 - ((1 - vy - cy) / sy + 0.5)) * V
    return out
  }
  function focusAt(u: number) {
    vec(FOCUS, u, fpos)
    if (vert) fpos[0] = fpos[1] = 0.5
    const portrait = W / V < 1
    frame.focus[0] = portrait ? fpos[0] : 0.5 + (fpos[0] - 0.5) * 0.35
    frame.focus[1] = portrait ? fpos[1] : 0.5 + (fpos[1] - 0.5) * 0.35
  }
  measure()
  focusAt(0)
  // Update the projection before the SVG rebuilds its path on rotation.
  addEventListener('resize', () => {
    measure()
    if (html.classList.contains('pre-on')) focusAt(0)
  })

  // ---- el preloader: la película entera en memoria y el borde de la Tierra dibujado ----
  const src = (vert ? (sd ? SRC.vsd : SRC.vhd) : sd ? SRC.sd : SRC.hd) as string
  let quick = false
  try {
    quick = sessionStorage.getItem('ocean-v4-film') === '1'
  } catch {
    /* noop */
  }
  // el preloader dibuja el borde con el encuadre del primer cuadro tal como lo verá el hero (zoom de llegada incluido)
  const projectHero = (vx: number, vy: number, out: [number, number]) => {
    const z = frame.zoom
    frame.zoom = 1.045
    project(vx, vy, out)
    frame.zoom = z
    return out
  }
  let failed = false
  let release!: () => void
  const decoded = new Promise<void>(resolve => { release = resolve })
  let timeout = 0
  let objectUrl: string | null = null
  function fallback() {
    if (failed) return
    failed = true
    clearTimeout(timeout)
    html.classList.remove('has-stage', 'pre-on')
    html.classList.add('no-stage')
    document.querySelector('.pre')?.remove()
    for (const beat of beats) {
      beat.inner.inert = false
      beat.inner.classList.remove('is-snug', 'is-tight')
      beat.inner.style.removeProperty('--fit')
    }
    release()
    stage?.destroy()
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  }
  const pre = preload(src, projectHero, { reduced: opts.reduced, quick, decoded })
  video.addEventListener('error', fallback, { once: true })
  canvas.addEventListener('webglcontextlost', fallback, { once: true })
  video.addEventListener('loadeddata', () => {
    clearTimeout(timeout)
    release()
    try { sessionStorage.setItem('ocean-v4-film', '1') } catch { /* private mode */ }
  }, { once: true })
  pre.url.then(blob => {
    if (failed) { if (blob) URL.revokeObjectURL(blob); return }
    objectUrl = blob
    timeout = window.setTimeout(fallback, 10000)
    video.src = blob ?? src
    video.preload = 'auto'
    video.load()
  })
  let intro = 0 // 0 → 1 cuando el negro se abre
  let introStart = -1
  pre.opened.then(() => {
    introStart = performance.now()
  })

  // ---- el puntero ----
  const mouse: [number, number] = [0, 0]
  if (!opts.reduced && matchMedia('(hover: hover)').matches) {
    addEventListener(
      'pointermove',
      (e) => {
        if (html.classList.contains('pre-on')) return
        mouse[0] = (e.clientX / W) * 2 - 1
        mouse[1] = (e.clientY / V) * 2 - 1
      },
      { passive: true },
    )
  }

  const CALLOUTS = (vert ? [] : CALLOUT_DEFS).map((c) => ({ ...c, el: document.querySelector<HTMLElement>(`.co[data-co="${c.id}"]`), side: 0 }))
  function geometry(el: HTMLElement, ang: number, len: number) {
    const rad = (ang * Math.PI) / 180
    const ex = Math.cos(rad) * len
    const ey = Math.sin(rad) * len
    el.style.setProperty('--ang', `${ang}deg`)
    el.style.setProperty('--len', `${len}px`)
    el.style.setProperty('--lx', `${ex + (ex < 0 ? -8 : 8)}px`)
    el.style.setProperty('--ly', `${ey}px`)
    el.style.setProperty('--tx', ex < 0 ? '-100%' : '0%')
  }
  for (const c of CALLOUTS) if (c.el) geometry(c.el, c.ang ?? -32, c.len ?? 90)
  const pos: [number, number] = [0, 0]
  const mtmp: [number, number, number, number] = [0, 0, 0, 0]

  // Measure type after layout or translation. During scroll only compare numbers.
  const obstacles: { t0: number; t1: number; box: DOMRect }[] = []
  const labelSizes = CALLOUTS.map(c => ({ label: c.el?.querySelector<HTMLElement>('.co__label'), w: 0, h: 0, x: 0, y: 0, shown: false }))
  // ---- que cada rótulo quepa entre la barra y la telemetría ----
  // Pantallas bajas (iPhone SE, portátiles de 1280 × 720) y textos más largos en EN/PT: primero se recoge lo
  // secundario (.is-tight: el problema y la descripción de cada servicio, los países); si aún no cabe, la tipografía
  // grande baja con --fit. Se mide en el layout (offsetTop), sin las transformaciones de entrada.
  function room(inner: HTMLElement): number {
    const cs = getComputedStyle(inner)
    const avail = inner.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
    let top = Infinity, bottom = -Infinity
    for (const child of inner.children) {
      const el = child as HTMLElement
      const st = getComputedStyle(el)
      if (st.display === 'none' || st.position === 'absolute' || st.position === 'fixed') continue
      top = Math.min(top, el.offsetTop - parseFloat(st.marginTop))
      bottom = Math.max(bottom, el.offsetTop + el.offsetHeight + parseFloat(st.marginBottom))
    }
    return bottom > top ? avail / (bottom - top) : 1
  }
  /** la línea de agua más baja del tramo del iceberg (las leyendas bajan con ella mientras la cámara sube) */
  function lowestWaterline(b: Beat): number {
    const z = frame.zoom
    frame.zoom = 1.045
    let y = 0
    for (const t of [b.t0, (b.t0 + b.t1) / 2, b.t1]) {
      const u = toU(t)
      focusAt(u)
      project(0.5, num(WATERLINE, u), pos)
      y = Math.max(y, pos[1] / V)
    }
    frame.zoom = z
    return y
  }
  /** el borde de arriba de la telemetría que vive abajo (el índice; en el teléfono también el altímetro) */
  function hudTop(): number {
    let y = V
    for (const el of [scrub, altiBox]) {
      const r = el?.getBoundingClientRect()
      if (r && r.height && r.top > V * 0.6) y = Math.min(y, r.top)
    }
    return y
  }
  /** la leyenda de «Arriba» y «Debajo» no puede montarse sobre el capítulo, la barra ni la telemetría */
  function bergCollides(inner: HTMLElement): boolean {
    const col = inner.querySelector('.low__l')
    if (!col) return false
    const marks = [...inner.querySelectorAll('.berg__low > *, .berg__top > *')].map(e => e.getBoundingClientRect()).filter(r => r.height)
    const navBottom = document.querySelector('.nav')?.getBoundingClientRect().bottom ?? 0
    const floor = hudTop() - 6
    if (marks.some(m => m.bottom > floor || m.top < navBottom + 4)) return true
    const text = [...col.querySelectorAll('.kicker > span, .w, .lt')].map(e => e.getBoundingClientRect()).filter(r => r.height)
    return marks.some(m => text.some(r => m.left < r.right + 6 && r.left < m.right + 6 && m.top < r.bottom + 6 && r.top < m.bottom + 6))
  }
  function fit() {
    // lecturas y escrituras por tandas: unas pocas maquetaciones en total, no una por rótulo
    const all = beats.map(b => b.inner)
    for (const el of all) {
      el.classList.remove('is-snug', 'is-tight')
      el.style.removeProperty('--fit')
    }
    // el iceberg se mide en el peor momento de su tramo; el reloj vuelve a poner su línea al dibujar
    const bergBeat = berg ? beats.find(b => b.inner.contains(berg)) : undefined
    if (berg && bergBeat) berg.style.setProperty('--wl', `${(lowestWaterline(bergBeat) * 100).toFixed(2)}%`)
    const fails = (el: HTMLElement) => room(el) < 0.995 || bergCollides(el)
    // 1 · menos aire entre los bloques
    let todo = all.filter(fails)
    for (const el of todo) el.classList.add('is-snug')
    // 2 · se recoge lo secundario
    todo = todo.filter(fails)
    for (const el of todo) el.classList.add('is-tight')
    // 3 · la tipografía grande baja hasta caber: bisección entre 0,62 y 1, por tandas
    const lo = new Map<HTMLElement, number>(), hi = new Map<HTMLElement, number>()
    for (const el of todo) {
      lo.set(el, 0.62)
      hi.set(el, 1)
    }
    for (let i = 0; i < 6 && todo.length; i++) {
      for (const el of todo) el.style.setProperty('--fit', ((lo.get(el)! + hi.get(el)!) / 2).toFixed(3))
      for (const el of todo) {
        const s = (lo.get(el)! + hi.get(el)!) / 2
        if (fails(el)) hi.set(el, s)
        else lo.set(el, s)
      }
    }
    for (const el of todo) el.style.setProperty('--fit', lo.get(el)!.toFixed(3))
  }

  let altiScrim: number[] = []
  function refreshBounds() {
    if (!html.classList.contains('no-stage')) fit()
    obstacles.length = 0
    for (const b of beats) {
      for (const node of b.inner.querySelectorAll('.w,.lt,.figs,.stat,.actions,.phone-ov,.deck,.kicker > span,.where,.berg p,.valeria-open,.proof')) {
        const box = node.getBoundingClientRect()
        if (box.width && box.height) obstacles.push({ t0: b.t0 - .22, t1: b.t1 + .22, box })
      }
      const boxes: Box[] = []
      for (const node of b.inner.querySelectorAll(READ)) {
        if (node.closest('.phone-ov')) continue
        const r = node.getBoundingClientRect()
        if (r.width > 1 && r.height > 1) boxes.push([r.left, r.top, r.right, r.bottom])
      }
      b.scrims = cluster(boxes, 24, 6).flat()
    }
    for (const el of [altiBox, scrub, document.querySelector('.nav')]) {
      if (el) obstacles.push({ t0: -1, t1: DUR + 1, box: el.getBoundingClientRect() })
    }
    const a = altiBox?.getBoundingClientRect()
    altiScrim = a && a.height ? [a.left, a.top, a.right, a.bottom] : []
    for (const size of labelSizes) {
      size.w = size.label?.offsetWidth ?? 0
      size.h = size.label?.offsetHeight ?? 0
    }
  }
  function refresh() { refreshBounds(); dirty = true; wake() }
  addEventListener('resize', () => requestAnimationFrame(refresh))
  document.fonts?.ready.then(refresh)
  // El decorado conserva su movimiento ambiental. La tipografía solo cambia con el guion.
  let dirty = true
  let scheduled = false
  let lastIntro = -1
  function wake() {
    if (!scheduled && !failed && !document.hidden) {
      scheduled = true
      requestAnimationFrame(tick)
    }
  }
  addEventListener('scroll', wake, { passive: true })
  document.addEventListener('visibilitychange', wake)
  const counters = [...document.querySelectorAll<HTMLElement>('[data-count]')].map(el => ({
    el, to: Number(el.dataset.count), beat: beats.find(b => b.el.contains(el)), shown: -1,
  }))
  // ---- el reloj ----

  let tS = 0



  let prev = performance.now()
  let clock = 0
  let started = false
  let pastFilm = false
  /** v6: al terminar la película (fondo del mar) la telemetría se apaga mientras sube el epílogo */
  let lastTail = -1
  const setv = (el: HTMLElement, k: string, v: number, p: number) => {
    if (Math.abs(v - p) > 0.002 || ((v === 0 || v === 1) && v !== p)) {
      el.style.setProperty(k, v.toFixed(4))
      return v
    }
    return p
  }

  function tick(now: number) {
    scheduled = false
    if (failed || document.hidden) return
    const past = scrollY > reelTop + DUR * sps + V
    const tail = clamp((scrollY - reelTop - DUR * sps) / (V * 0.3))
    if (Math.abs(tail - lastTail) > 0.001) {
      html.style.setProperty('--hud-out', (1 - tail).toFixed(3))
      html.classList.toggle('film-past', tail >= 1)
      lastTail = tail
    }
    if (past && pastFilm && intro === 1 && !dirty) return
    if (!past || intro < 1) wake()
    const elapsed = (now - prev) / 1000
    const dt = Math.min(0.05, elapsed)
    prev = now
    clock += dt

    // el negro se abre: la exposición sube como un amanecer
    if (introStart >= 0) intro = clamp((now - introStart) / (quick || opts.reduced ? 420 : 1200))
    const introE = intro * intro * (3 - 2 * intro)

    const y = scrollY
    const tPrev = tS
    tS = clamp((y - reelTop) / sps, 0, DUR)
    const rate = Math.abs(tS - tPrev) / Math.max(elapsed, 0.001)
    const speed = opts.reduced || Math.abs(tS - tPrev) > 1.5 ? 0 : clamp((rate - 3) / 12) * Math.sign(tS - tPrev)
    frame.vel += (speed - frame.vel) * (1 - Math.exp(-elapsed * 8))

    const u = toU(tS)
    ;(window as Window & { __oceanU?: number }).__oceanU = past ? -1 : u
    frame.t = tS
    look(u, L)
    L.exposure *= 0.05 + 0.95 * introE
    focusAt(u)
    frame.zoom = 1.045 + (opts.reduced ? 0 : Math.sin(clock * 0.21) * 0.003 * clamp(tS / 2)) + Math.abs(frame.vel) * 0.025
    vec(MEDIA, u, mtmp)
    const on = opts.reduced ? 0 : introE
    const m = frame.medium.w
    for (let k = 0; k < 4; k++) m[k] = mtmp[k] * on
    frame.flash = opts.reduced ? 0 : flash(u) * 0.8
    const render = stage!.ready && (!past || !pastFilm || !started)
    pastFilm = past
    if (!started && stage!.ready) {
      started = true
      html.classList.add('has-stage')
    }
    if (!dirty && tS === tPrev && intro === lastIntro) {
      if (render) stage!.render(frame, mouse, dt)
      return
    }
    dirty = false
    lastIntro = intro
    frame.hud = introE * (1 - clamp(L.fade * 2.2))
    const hud = frame.hud.toFixed(3)
    if (hud !== lastHud) {
      html.style.setProperty('--hud', hud)
      lastHud = hud
    }

    // los rótulos de la película
    let sl = 0, sb = 0, sc = 0, sr = 0
    const scR = frame.scrim, scA = frame.scrimA
    let scN = 0
    for (const b of beats) {
      if (!b.on && (tS < b.t0 - .28 || tS > b.t1 + .28)) continue
      const first = b.t0 <= 0
      // el primero entra con el amanecer; los demás con su tiempo
      const a = first ? clamp(intro * 1.6 - 0.35) : clamp((tS - b.t0 + .28) / b.fade)
      const e = clamp((tS - (b.t1 + .28 - FADE)) / FADE)
      b.a = setv(b.inner, '--a', a, b.a)
      b.e = setv(b.inner, '--e', e, b.e)
      const span = b.t1 - b.t0
      for (const l of b.lines) {
        const lt = first ? clamp(intro * 1.7 - 0.45 - l.at * 4) : clamp((tS - b.t0 + .28 - l.at * span) / 0.63)
        l.last = setv(l.el, '--l', lt, l.last)
        l.el.classList.toggle('is-set', lt === 1 && e === 0)
      }
      const vis = a * (1 - e)
      const visible = vis > 0.001
      if (visible !== b.on) {
        b.on = visible
        b.inner.classList.toggle('is-on', visible)
        if (visible) b.inner.removeAttribute('inert')
        else b.inner.setAttribute('inert', '')
      }
      if (visible) {
        sl += b.shade[0] * vis
        sb += b.shade[1] * vis
        sc += b.shade[2] * vis
        sr += b.shade[3] * vis
        // la luz de lectura sigue al rótulo: entra y sale con él
        const k = vis * b.scrimK
        for (let q = 0; k > 0.001 && q < b.scrims.length && scN < SCRIMS - 1; q += 4, scN++) {
          scR[scN * 4] = b.scrims[q] / W
          scR[scN * 4 + 1] = 1 - b.scrims[q + 3] / V
          scR[scN * 4 + 2] = b.scrims[q + 2] / W
          scR[scN * 4 + 3] = 1 - b.scrims[q + 1] / V
          scA[scN] = k
        }
      }
    }
    // y la telemetría, mientras se ve
    if (altiScrim.length && frame.hud > 0.01 && scN < SCRIMS) {
      scR[scN * 4] = altiScrim[0] / W
      scR[scN * 4 + 1] = 1 - altiScrim[3] / V
      scR[scN * 4 + 2] = altiScrim[2] / W
      scR[scN * 4 + 3] = 1 - altiScrim[1] / V
      scA[scN++] = frame.hud * 0.85
    }
    frame.scrimN = scN
    frame.shade[0] = Math.min(1, sl)
    frame.shade[1] = Math.min(1, sb)
    frame.shade[2] = Math.min(1, sc)
    frame.shade[3] = Math.min(1, sr)
    if (render) stage!.render(frame, mouse, dt)

    // Valeria: la conversación avanza con su tramo
    if (chatBox && agentes) {
      const S = items.length
      const p = clamp((tS - agentes.t0 - 0.4) / (agentes.t1 - agentes.t0 - 1.6))
      const f = p * S
      const n = opts.reduced ? S : Math.max(1, Math.min(S, 1 + Math.floor(f)))
      // los puntos aparecen en la segunda mitad del paso que antecede a una respuesta de Valeria
      const typingOn = !opts.reduced && n < messages.length && messages[n].classList.contains('msg--out') && f - Math.floor(f) > 0.42
      const key = n * 2 + (typingOn ? 1 : 0)
      if (key !== lastChat) {
        lastChat = key
        for (let i = 0; i < S; i++) items[i].hidden = i >= n
        typing.hidden = !typingOn
        // arriba mientras cabe; cuando se llena, lo nuevo empuja a lo viejo hacia arriba (como una app)
        const shown = [...items, typing].filter((x) => !x.hidden)
        if (shown.length) {
          const cs = getComputedStyle(chatBox)
          const first = shown[0].offsetTop
          const last = Math.max(...shown.map((x) => x.offsetTop + x.offsetHeight))
          const need = last - first + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
          chatBox.classList.toggle('is-full', need > chatBox.clientHeight + 1)
        }
      }
    }

    // telemetría
    const altM = num(ALT, u)
    const l = lang()
    const altTxt = formatAlt(altM, l)
    if (altTxt !== lastAlt && altiVal) {
      altiVal.textContent = altTxt
      if (altiLabel) altiLabel.textContent = ALT_WORDS[l][altM < 0 ? 1 : 0]
      lastAlt = altTxt
    }
    altiBox?.style.setProperty('--tape', `${(-40 - ((tS * 6.1) % 25)).toFixed(2)}%`)
    const tc = `${String(Math.floor(tS / 60)).padStart(2, '0')}:${String(Math.floor(tS % 60)).padStart(2, '0')}:${String(Math.floor((tS % 1) * FPS)).padStart(2, '0')}`
    if (tc !== lastTc && tcEl) {
      tcEl.textContent = tc
      lastTc = tc
    }
    scrub?.style.setProperty('--prog', (tS / DUR).toFixed(4))
    let ch = 0
    for (const c of chapters) if (tS >= c.t0 - 0.3) ch = c.ch
    if (ch !== lastNow) {
      lastNow = ch
      for (const link of ticks) {
        if (Number(link.dataset.ch) === ch) {
          link.setAttribute('aria-current', 'true')
          if (nowEl) nowEl.textContent = link.textContent
        } else link.removeAttribute('aria-current')
      }
    }

    // rótulos anclados a los sujetos
    for (let ci = 0; ci < CALLOUTS.length; ci++) {
      const c = CALLOUTS[ci], size = labelSizes[ci]
      size.shown = false
      const el = c.el
      if (!el) continue
      const o = (c.wide && W < 900 ? 0 : clamp((u - c.from) / 0.03) * clamp((c.to - u) / 0.03)) * introE
      if (o <= 0.001) {
        if (el.style.getPropertyValue('--o') !== '0') el.style.setProperty('--o', '0')
        continue
      }
      vec(c.path, u, pos)
      project(pos[0], pos[1], pos)
      if (W < 700) {
        const side = pos[0] > W * 0.5 ? -1 : 1
        if (c.side !== side) {
          c.side = side
          geometry(el, side < 0 ? 205 : -25, 44)
        }
      } else if (c.side !== 0) {
        c.side = 0
        geometry(el, c.ang ?? -32, c.len ?? 90)
      }
      const angle = (W < 700 ? (c.side < 0 ? 205 : -25) : c.ang ?? -32) * Math.PI / 180
      const len = W < 700 ? 44 : c.len ?? 90
      const dx = Math.cos(angle) * len
      const dy = Math.sin(angle) * len
      const x = pos[0] + dx + (dx < 0 ? -8 - size.w : 8)
      const y = pos[1] + dy - size.h / 2
      let blocked = x < 8 || y < 8 || x + size.w > W - 8 || y + size.h > V - 8
      for (let j = 0; !blocked && j < obstacles.length; j++) {
        const r = obstacles[j], box = r.box
        if (tS < r.t0 || tS > r.t1) continue
        blocked = x < box.right + 5 && x + size.w > box.left - 5 && y < box.bottom + 5 && y + size.h > box.top - 5
        // ni la etiqueta, ni la línea, ni el punto cruzan el texto
        for (let s = 0; !blocked && s <= 4; s++) {
          const px = pos[0] + dx * s * 0.25, py = pos[1] + dy * s * 0.25
          blocked = px > box.left - 6 && px < box.right + 6 && py > box.top - 6 && py < box.bottom + 6
        }
      }
      for (let j = 0; !blocked && j < ci; j++) {
        const r = labelSizes[j]
        blocked = r.shown && x < r.x + r.w + 5 && x + size.w > r.x - 5 && y < r.y + r.h + 5 && y + size.h > r.y - 5
      }
      if (blocked) { el.style.setProperty('--o', '0'); continue }
      size.shown = true
      size.x = x
      size.y = y
      el.style.setProperty('--o', o.toFixed(3))
      el.style.setProperty('--x', `${pos[0].toFixed(1)}px`)
      el.style.setProperty('--y', `${pos[1].toFixed(1)}px`)
    }
    if (berg) {
      project(0.5, num(WATERLINE, u), pos)
      berg.style.setProperty('--wl', `${((pos[1] / V) * 100).toFixed(2)}%`)
    }
    if (roca) {
      const p = opts.reduced ? (u >= ROCA.u0 ? 1 : 0) : clamp((u - ROCA.u0) / (ROCA.u1 - ROCA.u0))
      const vis = p > 0 ? 1 : 0
      if (vis !== rocaVis) {
        roca.classList.toggle('is-on', vis === 1)
        rocaVis = vis
      }
      const quad = 'q' in ROCA ? (ROCA as { q?: [number, number][] }).q : undefined
      if (vis && quad) {
        // la losa en perspectiva: el grabado se calca sobre su plano (homografía caja → cuatro esquinas)
        const P = quad.map(([qx, qy]) => { project(qx, qy, pos); return [pos[0], pos[1]] as [number, number] })
        const w = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1])
        const h = Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1])
        roca.style.cssText = `left:0;top:0;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform-origin:0 0;transform:${homography(w, h, P)}`
        const sm = (a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t) }
        roca.style.setProperty('--hondo', `${Math.max(1.5, w / 170).toFixed(1)}px`)
        roca.style.setProperty('--grabado', sm(0, 0.45).toFixed(3))
        roca.style.setProperty('--luz', (sm(0.15, 0.55) * (1 - sm(0.75, 1) * 0.55)).toFixed(3))
        roca.style.setProperty('--on', '0')
        // el haz recorre el grabado de izquierda a derecha y se queda rozando el borde
        const bx = 0.05 + sm(0.1, 0.75) * 1.0
        for (const g of rocaGlifos) {
          g.style.setProperty('--lx', `${(((bx * w - g.offsetLeft) / Math.max(1, g.offsetWidth)) * 100).toFixed(1)}%`)
          g.style.setProperty('--ly', `${(((h * 0.4 - g.offsetTop) / Math.max(1, g.offsetHeight)) * 100).toFixed(1)}%`)
        }
      } else if (vis) {
        project(ROCA.x0, ROCA.y0, pos)
        const x0 = pos[0], y0 = pos[1]
        project(ROCA.x1, ROCA.y1, pos)
        let w = pos[0] - x0, h = pos[1] - y0, x = x0, y = y0
        // en el teléfono la cara es más ancha que la pantalla: el grabado se queda en un ancho seguro
        const maxW = innerWidth * 0.78
        if (w > maxW) { const k = maxW / w; x += (w - maxW) / 2; y += (h * (1 - k)) / 2; w = maxW; h *= k }
        roca.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`
        const sm = (a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t) }
        roca.style.setProperty('--hondo', `${Math.max(1, Math.round(w / 260))}px`)
        roca.style.setProperty('--grabado', sm(0, 0.3).toFixed(3))
        roca.style.setProperty('--luz', (sm(0.1, 0.45) * (1 - sm(0.8, 1) * 0.4)).toFixed(3))
        roca.style.setProperty('--on', sm(0.55, 0.9).toFixed(3))
        // el haz barre la cara de izquierda a derecha y se asienta en el centro
        const bx = 0.1 + sm(0, 0.6) * 0.9 - sm(0.5, 0.8) * 0.5
        for (const g of rocaGlifos) {
          const r = g.getBoundingClientRect()
          g.style.setProperty('--lx', `${(((x + bx * w - r.left) / Math.max(1, r.width)) * 100).toFixed(1)}%`)
          g.style.setProperty('--ly', `${(((y + h * 0.45 - r.top) / Math.max(1, r.height)) * 100).toFixed(1)}%`)
        }
      }
    }

    if (!opts.reduced) {
      for (const c of counters) {
        const value = Math.round(c.to * clamp((c.beat?.a ?? 1) * 1.25))
        if (value !== c.shown) {
          c.el.textContent = String(value)
          c.shown = value
        }
      }
    }
  }

  new ResizeObserver(() => { measure(); dirty = true; wake() }).observe(document.querySelector('main')!)
  document.fonts?.ready.then(measure)
  refresh()
  tS = clamp((scrollY - reelTop) / sps, 0, DUR)
  wake()

  if (new URLSearchParams(location.search).has('qa')) {
    ;(window as Window & { __film?: unknown }).__film = {
      get t() {
        return tS
      },
      get u() {
        return toU(tS)
      },
      get ready() {
        return stage!.ready
      },
      get intro() {
        return intro
      },
      get sps() {
        return sps
      },
      get reelTop() {
        return reelTop
      },
      get video() {
        return { rs: video.readyState, ct: video.currentTime, src: video.currentSrc, seeking: video.seeking }
      },
      measure,
    }
  }
}
