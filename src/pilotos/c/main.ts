/**
 * Piloto C · Blanco. Una superficie de papel y pocas piezas que se colocan y se transforman con el scroll:
 *   portada  → las líneas se dibujan y se vuelven el símbolo de OCEAN (marca/v3, sin redibujar);
 *   llamada  → el símbolo se recoge y una pieza se vuelve el teléfono (el símbolo queda en su pantalla); suena y se
 *              entinta; la voz se dibuja como un horizonte que sube con cada palabra (azul la IA, tinta la persona);
 *   final    → la onda se aplana: queda el horizonte;
 *   Atiende  → el teléfono, quieto, sobre el horizonte;
 *   Opera    → el teléfono se despliega en una hoja de software con sus filas;
 *   cierre   → todo se recoge y vuelve a ser el símbolo.
 * Todo es una función del scroll (Lenis movido por el bucle único): bajar construye, subir desarma.
 */
import '../comun/base.css'
import './c.css'
import './intro.css'
import './arch.css'
import './lab.css'
import './inno.css'
import './team.css'
import './depth.css'
import './pop.css'
import './flow.css'
import './canales.css'
import './type.css'
import './editorial.css'
import '../../v18/pulido.css'
import '../../v21/ano.css'
import { mountInno } from './inno'
import { mountLab } from './lab'
import { mountEditorialLab } from './editorial-lab'
import { mountArch } from './arch'
import { runIntro } from './intro'
import { mountDepth, mountNavLinks, mountPop } from './depth'
import { mountFlow } from './flow'
import { mountCanales } from './canales'
import { mountContact, mountDock } from './contacto'
import { mountEntradas } from '../../v18/entradas'
import { initMedir } from '../../v18/medir'
import { iniciarClips } from '../../v19/clips'
import { ponerAnio } from '../../v19/anio'
import { iniciarMar } from '../../v19/mar'
import { iniciarLejos } from '../../v19/lejos'
import { porTurnos } from '../../v19/turnos'
import { clamp, damp, initScroll, lockScroll, loop, onScroll, onTick, lite, reduced, reveals, scrollY, smooth } from '../comun/scroll'
import { CALL, envAt, mountCall, whoAt, type CallState } from '../comun/call'

const root = document.documentElement
// el arranque (index.html) espera esta señal: si el código no llega en 8 s, muestra todo el contenido sin animar
;(window as Window & { oceanReady?: boolean }).oceanReady = true
root.classList.add('js')
if (reduced) root.classList.add('rm')
if (lite) root.classList.add('lite')

initScroll()
reveals()
mountEntradas()
initMedir()
ponerAnio()

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)]

// ---------------- la barra: se va al bajar, vuelve al subir, nunca estorba a la llamada ----------------
const nav = $('[data-nav]')
let inCall = false
let navHidden = false
let lastY = 0
// el alto de la barra ya viene en el CSS (pulido.css): solo se escribe si cambió, porque tocar una variable de la raíz obliga a
// recalcular el estilo de toda la página (en un teléfono, un cuarto de lo que tardaba en quedar lista)
const updateNavHeight=()=>{
  const h=`${Math.ceil(nav.getBoundingClientRect().height)}px`
  if(getComputedStyle(root).getPropertyValue('--ocean-nav-height').trim()!==h)root.style.setProperty('--ocean-nav-height',h)
}
updateNavHeight()
if('ResizeObserver' in window)new ResizeObserver(updateNavHeight).observe(nav)
else addEventListener('resize',updateNavHeight)
onScroll(() => {
  const y = scrollY()
  if (Math.abs(y - lastY) < 6) return
  navHidden = y > innerHeight * 0.6 && y > lastY && !nav.contains(document.activeElement) && !nav.querySelector('details[open]')
  lastY = y
  nav.classList.toggle('is-away', inCall || navHidden)
  // con la página bajada, la barra lleva papel detrás: el texto nunca se cruza con los enlaces
  nav.classList.toggle('is-solid', y > 40)
})

nav.addEventListener('focusin',()=>{navHidden=false;nav.classList.remove('is-away')})

// ---------------- la portada se va despacio ----------------
const heroBody = $('[data-hero-body]')
const heroArt = $('[data-hero-art]')
onScroll(() => {
  if (reduced) return
  const p = clamp(scrollY() / innerHeight)
  heroBody.style.opacity = clamp(1 - p * 2.2).toFixed(3)
})

// ---------------- las piezas y sus estados ----------------
interface S {
  sx: number; sy: number; sh: number; sDraw: number; sFill: number; sWhite: number
  bx: number; by: number; bw: number; bh: number; br: number; bLine: number; bFill: number; bCard: number; rows: number
  hy: number; hx0: number; hx1: number; hDraw: number; amp: number; ring: number; sea: number
}
const KEYS = ['sx', 'sy', 'sh', 'sDraw', 'sFill', 'sWhite', 'bx', 'by', 'bw', 'bh', 'br', 'bLine', 'bFill', 'bCard', 'rows', 'hy', 'hx0', 'hx1', 'hDraw', 'amp', 'ring', 'sea'] as const
const ASPECT = 679 / 580.8

function states() {
  const W = innerWidth, H = innerHeight
  const ph = W < 761
  const g = Math.max(20, Math.min(64, W * 0.042))
  const cx = ph ? W * 0.5 : W * 0.74
  const base = (o: Partial<S>): S => ({
    sx: cx, sy: H * 0.4, sh: H * 0.3, sDraw: 1, sFill: 1, sWhite: 0,
    bx: cx, by: H * 0.4, bw: H * 0.14, bh: H * 0.14, br: 18, bLine: 0, bFill: 0, bCard: 0, rows: 0,
    hy: ph ? H * 0.56 : H * 0.74, hx0: g, hx1: W - g, hDraw: 0, amp: 0, ring: 0, sea: 0,
    ...o,
  })
  const phone = (x: number, y: number, h: number) => ({ bx: x, by: y, bw: h * 0.48, bh: h, br: h * 0.085 })
  // The initial symbol fits a real layout cell, independently of language and font metrics.
  const art = heroArt.getBoundingClientRect()
  const artX = art.left + art.width / 2
  const artY = art.top + scrollY() + art.height / 2
  const artH = Math.max(0, Math.min(art.height * 0.82, art.width * 0.82 / ASPECT, H * 0.40))
  const hero = base({ sx: artX, sy: artY, sh: artH, sDraw: reduced ? 0 : 1, sFill: reduced ? 0 : 1, ...phone(artX, artY, Math.max(1, artH * 0.65)) })
  if (ph) {
    const p1 = phone(cx, H * 0.27, H * 0.3)
    const p2 = phone(cx, H * 0.21, H * 0.23)
    return {
      // más arriba y más chico (10-dic): debajo viven el titular, la frase y la franja de la oferta
      hero,
      intro: base({ ...p1, sx: cx, sy: p1.by, sh: H * 0.045, bLine: 1, bCard: 1 }),
      ring: base({ ...p1, sx: cx, sy: p1.by, sh: H * 0.045, bLine: 1, bCard: 1, bFill: 1, sWhite: 1, ring: 1 }),
      call: base({ ...p2, sx: cx, sy: p2.by, sh: H * 0.035, bLine: 1, bCard: 1, bFill: 1, sWhite: 1, hDraw: 1, amp: 1 }),
      // al colgar, el teléfono se recoge arriba y deja la frase sola (antes quedaba detrás del titular)
      end: base({ ...phone(cx, H * 0.1, H * 0.1), sx: cx, sy: H * 0.1, sh: H * 0.018, bLine: 1, bCard: 1, bFill: 1, sWhite: 1, hDraw: 1, amp: 0 }),
      prodA: base({ ...p1, sx: cx, sy: p1.by, sh: H * 0.045, bLine: 1, bCard: 1, bFill: 1, sWhite: 1, hy: H * 0.47, hDraw: 1 }),
      prodB: base({ bx: cx, by: H * 0.25, bw: W - g * 2, bh: H * 0.27, br: 14, bLine: 1, bCard: 1, rows: 1, sx: g + W * 0.1, sy: H * 0.15, sh: H * 0.03, hy: H * 0.43, hDraw: 1 }),
      away: base({ sx: cx, sy: H * 0.15, sh: H * 0.13, sDraw: 0, sFill: 0, bx: cx, by: H * 0.15, bw: H * 0.06, bh: H * 0.06, hy: H * 0.25, hx0: W * 0.25, hx1: W * 0.75 }),
      // el horizonte va justo debajo del símbolo, nunca sobre el titular (10-dic, titulares en Unbounded)
      close: base({ sx: cx, sy: H * 0.13, sh: H * 0.12, bx: cx, by: H * 0.13, bw: H * 0.06, bh: H * 0.06, hy: H * 0.2, hx0: W * 0.2, hx1: W * 0.8, hDraw: 1, sea: 1 }),
      g,
    }
  }
  // la entrada de Faro muestra el mismo teléfono en el mismo lugar (pulido.css): al tocar «iniciar» no salta
  const p1 = phone(cx, H * 0.45, H * 0.5)
  // mientras se habla cabe entre los botones de arriba y el horizonte, sin tocar ninguno
  const telY = Math.max(H * 0.175, 142)
  const telH = Math.max(H * 0.24, Math.min(H * 0.42, H * 0.63 - telY))
  const p2 = phone(W * 0.79, telY + telH / 2, telH)
  const pa = phone(cx, H * 0.45, H * 0.44)
  const sw = Math.min(W * 0.38, H * 0.72)
  return {
    hero,
    intro: base({ ...p1, sx: cx, sy: p1.by, sh: H * 0.07, bLine: 1, bCard: 1 }),
    ring: base({ ...p1, sx: cx, sy: p1.by, sh: H * 0.07, bLine: 1, bCard: 1, bFill: 1, sWhite: 1, ring: 1 }),
    call: base({ ...p2, sx: p2.bx, sy: p2.by, sh: H * 0.052, bLine: 1, bCard: 1, bFill: 1, sWhite: 1, hDraw: 1, amp: 1 }),
    end: base({ ...p2, sx: p2.bx, sy: p2.by, sh: H * 0.052, bLine: 1, bCard: 1, bFill: 1, sWhite: 1, hDraw: 1, amp: 0 }),
    prodA: base({ ...pa, sx: cx, sy: pa.by, sh: H * 0.07, bLine: 1, bCard: 1, bFill: 1, sWhite: 1, hy: H * 0.8, hx0: W * 0.52, hDraw: 1 }),
    prodB: base({ bx: cx, by: H * 0.45, bw: sw, bh: sw * 0.66, br: 16, bLine: 1, bCard: 1, rows: 1, sx: cx - sw * 0.5 + sw * 0.1, sy: H * 0.45 - sw * 0.33 + sw * 0.09, sh: sw * 0.07, hy: H * 0.8, hx0: W * 0.52, hDraw: 1 }),
    away: base({ sx: W * 0.82, sy: H * 0.3, sh: H * 0.22, sDraw: 0, sFill: 0, bx: W * 0.82, by: H * 0.3, bw: H * 0.1, bh: H * 0.1, hy: H * 0.44, hx0: W * 0.7, hx1: W - g }),
    // el símbolo cierra a la derecha del titular, sobre la ficha; cuando la ficha sube, se retira solo
    close: base({ sx: W * 0.86, sy: H * 0.2, sh: H * 0.17, bx: W * 0.86, by: H * 0.2, bw: H * 0.08, bh: H * 0.08, hy: H * 0.31, hx0: W * 0.76, hx1: W - g, hDraw: 1, sea: 1 }),
    g,
  }
}
// los productos ahora se muestran con fotos (10-dic): en sus tramos el dibujo se recoge
function hideProd<T extends Record<string, unknown>>(st: T): T {
  for (const k of ['prodA', 'prodB'] as const) {
    const o = st[k] as Record<string, number> | undefined
    if (o) Object.assign(o, { sDraw: 0, sFill: 0, bLine: 0, bCard: 0, bFill: 0, rows: 0, sWhite: 0, hDraw: 0 })
  }
  return st
}
// la versión liviana no dibuja las piezas (html.lite .draw): medirlas sería trabajo perdido justo al abrir
let ST = lite ? ({} as ReturnType<typeof states>) : hideProd(states())

// los tramos del scroll en que cada estado se sostiene; entre uno y otro, la transformación
const callEl = $('.call')
const prodA = $('[data-k="prod-a"]')
const closeEl = $('[data-k="close"]')
const closeH = $('.close__h')
const afterCall = $('#canales')
const top = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY()
type Key = Exclude<keyof typeof ST, 'g'>
function stops(): [number, number, Key][] {
  const H = innerHeight
  const T = top(callEl)
  const Sp = Math.max(0, callEl.offsetHeight - H)
  const gate = callEl.hasAttribute('data-call-gate') && callEl.dataset.callChoice !== 'entered'
  // con la entrada de Faro puesta, el teléfono que se ve es el suyo: el dibujo espera recogido (antes asomaba un pedazo
  // de su contorno entre una sección y otra)
  const callStops: [number,number,Key][] = gate ? [] : [[T,T+0.05*Sp,'intro'],[T+0.08*Sp,T+0.095*Sp,'ring'],[T+0.115*Sp,T+0.89*Sp,'call'],[T+0.925*Sp,T+Sp,'end']]
  return [
    [0, H * 0.1, 'hero'],
    [Math.max(H * .6, top(prodA) - H * .55), Math.max(H * .6, T - H * .65), 'away'],
    ...callStops,
    [Math.max(T + Sp, top(afterCall) - H * .25), top(closeEl) - H * .45, 'away'],
    [top(closeEl) - H * 0.05, 1e9, 'close'],
  ]
}
let STOPS: ReturnType<typeof stops> = []
if (!lite) {
  STOPS = stops()
  const medir = () => { ST = hideProd(states()); STOPS = stops(); loop.wake(500) }
  callEl.addEventListener('faro:layout',()=>{STOPS=stops();loop.wake(500)})
  addEventListener('resize', () => { medir(); placeCues() })
  document.fonts?.ready.then(medir)
  // Dynamic sections (Gadget results, history and images) change subsequent scroll positions.
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(medir)
    observer.observe($('main')); observer.observe(heroArt)
  }
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const cur = {} as S
let closeLift = 0
// el mar del cierre se mueve mientras alguien está ahí; doce segundos sin tocar nada y se calma (el bucle duerme)
let lastInput = performance.now()
for (const ev of ['wheel', 'touchstart', 'pointermove', 'keydown', 'scroll']) addEventListener(ev, () => (lastInput = performance.now()), { passive: true })
function aim(y: number) {
  let a = STOPS[0], b = STOPS[0], f = 0
  for (let i = 0; i < STOPS.length; i++) {
    const s = STOPS[i]
    if (y < s[0]) {
      a = STOPS[Math.max(0, i - 1)]
      b = s
      f = i === 0 ? 1 : ease(clamp((y - a[1]) / Math.max(1, s[0] - a[1])))
      break
    }
    if (y <= s[1]) {
      a = b = s
      f = 1
      break
    }
    a = b = s
  }
  const A = ST[a[2]], B = ST[b[2]]
  closeLift = 0
  if (b[2] === 'close') {
    // en el cierre el símbolo se posa en la página y sube con ella: nunca queda fijo encima del formulario
    if (innerWidth < 761) {
      // teléfono: el símbolo va justo encima del titular, con aire, y sube con él
      const target = closeH.getBoundingClientRect().top - 30 - ST.close.sh / 2
      closeLift = Math.min(0, target - ST.close.sy) * (a[2] === 'close' ? 1 : f)
    } else {
      const t = closeEl.getBoundingClientRect().top - innerHeight * 0.05
      closeLift = Math.min(0, t) * (a[2] === 'close' ? 1 : f)
    }
  }
  // la tinta cambia rápido en el centro del tramo (nunca se queda en un gris a medias); la geometría, despacio
  const fi = smooth(0.3, 0.62, f)
  for (const k of KEYS) cur[k] = A[k] + (B[k] - A[k]) * (k === 'bFill' || k === 'sWhite' ? fi : f)
  cur.sy += closeLift
  cur.by += closeLift
  cur.hy += closeLift
}

// ---------------- el dibujo ----------------
const NS = 'http://www.w3.org/2000/svg'
const svg = $<SVGSVGElement>('[data-draw]')
const sym = $<SVGSVGElement>('svg.sym', svg)
const halves = $$<SVGPathElement>('.sym__half', sym)
halves.forEach((p) => {
  p.setAttribute('pathLength', '1')
  p.setAttribute('vector-effect', 'non-scaling-stroke')
})
const slabCard = $<SVGRectElement>('[data-slab]', svg)
const slabLine = $<SVGRectElement>('[data-slab-line]', svg)
const rows = $$<SVGLineElement>('[data-rows] line', svg)
const hBase = $<SVGPathElement>('[data-h-base]', svg)
const hWave = $<SVGPathElement>('[data-h-wave]', svg)
const hAi = $<SVGPathElement>('[data-h-ai]', svg)
hBase.setAttribute('pathLength', '1')
hBase.style.strokeDasharray = '1 1'
const rings = $$<SVGCircleElement>('[data-ring]', svg)
void NS
// la pantalla del teléfono: HTML encima de la pieza, con su misma medida (alto de diseño en pulido.css)
const tel = $('[data-tel]')
const telT = $('[data-tel-t]', tel)
const TEL_ALTO = 400
let telOn = 0

const attrs = (el: Element, o: Record<string, number | string>) => {
  for (const k in o) el.setAttribute(k, typeof o[k] === 'number' ? (o[k] as number).toFixed(2) : (o[k] as string))
}
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
const INK = [17, 19, 22], PAPER = [244, 242, 236]

let call: CallState | null = null
let voice = 0
let t0 = -1
let sheetReady = false
let lastKey = ''
onTick((time, dt) => {
  if (lite) return
  if (t0 < 0 && sheetReady) t0 = time
  const since = t0 < 0 ? 0 : time - t0
  aim(scrollY())
  // la entrada: las líneas se dibujan y después se llena la tinta
  const drawIn = reduced ? 1 : smooth(0.15, 2.3, since)
  const fillIn = reduced ? 1 : smooth(1.9, 3.1, since)
  const sDraw = cur.sDraw * drawIn
  const sFill = cur.sFill * fillIn
  const ct = call ? call.t : 0
  const env = call && call.who ? envAt(ct) : 0
  voice = damp(voice, env, env > voice ? 22 : 7, dt)
  const ringT = (time * 0.55) % 1
  const seaT = cur.sea > 0.01 && !reduced ? (time * 0.6).toFixed(2) : ''
  // lo que se mueve solo (sin scroll) retiene el bucle: el trazo de entrada, el timbre, la voz y el mar
  loop.hold('draw', !reduced && ((sheetReady && since < 3.3) || (cur.ring > 0.01 && (call?.playing || performance.now()-lastInput<3000)) || (call?.playing ?? false) || Math.abs(voice - env) > 0.002 || (cur.sea > 0.01 && performance.now() - lastInput < 12000)))
  const key = `${sheetReady}|${KEYS.map((k) => cur[k].toFixed(2)).join()}|${sDraw.toFixed(3)}|${sFill.toFixed(3)}|${ct.toFixed(2)}|${voice.toFixed(3)}|${cur.ring > 0.01 ? ringT.toFixed(3) : ''}|${seaT}`
  if (key === lastKey) return
  lastKey = key

  // el símbolo
  const h = cur.sh, w = h * ASPECT
  attrs(sym, { x: cur.sx - w / 2, y: cur.sy - h / 2, width: w, height: h })
  sym.style.color = mix(INK, PAPER, cur.sWhite)
  halves.forEach((p) => {
    p.style.strokeDashoffset = (1 - sDraw).toFixed(4)
    p.style.fillOpacity = sFill.toFixed(3)
    p.style.strokeOpacity = sDraw > 0.001 ? '1' : '0'
  })

  // la pieza: teléfono, hoja de software o nada
  const x = cur.bx - cur.bw / 2, y = cur.by - cur.bh / 2
  for (const r of [slabCard, slabLine]) attrs(r, { x, y, width: Math.max(0, cur.bw), height: Math.max(0, cur.bh), rx: cur.br })
  slabCard.style.opacity = cur.bCard.toFixed(3)
  slabLine.style.strokeDashoffset = (1 - cur.bLine).toFixed(4)
  slabLine.style.strokeOpacity = cur.bLine > 0.001 ? '1' : '0'
  slabLine.style.fillOpacity = cur.bFill.toFixed(3)
  telOn = Math.round(cur.bFill * cur.bCard * 100) / 100
  tel.style.visibility = telOn > 0.02 ? 'visible' : 'hidden'
  tel.style.opacity = String(telOn * Math.max(0, fadeShown))
  if (telOn > 0.02) {
    const b = cur.bh * 0.022
    tel.style.transform = `translate(${(x + b).toFixed(2)}px, ${(y + b).toFixed(2)}px) scale(${((cur.bh - b * 2) / TEL_ALTO).toFixed(4)})`
    tel.style.setProperty('--voz', voice.toFixed(3))
  }
  rows.forEach((l, i) => {
    const d = clamp(cur.rows * 1.7 - i * 0.22)
    const lx = x + cur.bw * 0.1
    const ly = y + cur.bh * (0.36 + i * 0.15)
    const len = cur.bw * (i === 0 ? 0.42 : 0.8 - i * 0.1)
    attrs(l, { x1: lx, y1: ly, x2: lx + len, y2: ly })
    l.style.strokeDashoffset = (1 - d).toFixed(4)
    l.style.opacity = d > 0.001 ? '1' : '0'
  })

  // los anillos: la llamada entrando
  rings.forEach((c, i) => {
    const k = (ringT + i / 3) % 1
    attrs(c, { cx: cur.bx, cy: cur.by, r: cur.bh * 0.54 + k * innerHeight * 0.18 })
    c.style.opacity = ((1 - k) * (1 - k) * cur.ring).toFixed(3)
  })

  // el horizonte y la voz
  hBase.setAttribute('d', `M${cur.hx0.toFixed(1)} ${cur.hy.toFixed(1)}H${cur.hx1.toFixed(1)}`)
  hBase.style.strokeDashoffset = (1 - cur.hDraw).toFixed(4)
  const A = innerHeight * (innerWidth < 761 ? 0.06 : 0.075) * cur.amp * cur.hDraw
  if (A > 0.5 && ct > 0) {
    const D = CALL.duration
    const span = cur.hx1 - cur.hx0
    const xt = cur.hx0 + (ct / D) * span
    let dc = '', da = '', prev: string | null = null
    for (let px = cur.hx0; px <= xt; px += 3) {
      const tt = ((px - cur.hx0) / span) * D
      const w = whoAt(tt)
      const who = w === 'ai' ? 'a' : 'c'
      // el timbre no es voz: el horizonte queda plano hasta que alguien habla
      const yy = cur.hy - (w ? Math.pow(envAt(tt), 0.8) * A : 0)
      const seg = `${px.toFixed(1)} ${yy.toFixed(1)}`
      if (who !== prev) {
        if (who === 'a') da += `M${seg}`
        else dc += `M${seg}`
        prev = who
      } else if (who === 'a') da += `L${seg}`
      else dc += `L${seg}`
    }
    hWave.setAttribute('d', dc)
    hAi.setAttribute('d', da)
  } else if (cur.sea > 0.01) {
    // el final: el horizonte bajo el símbolo se vuelve mar (dos olas de tinta, la de abajo en azul), como la intro
    const T = reduced ? 0 : time
    const span = cur.hx1 - cur.hx0
    const wave = (dy: number, amp: number, k: number, sp: number, ph: number) => {
      let d = ''
      for (let px = 0; px <= span; px += 4) {
        const edge = Math.sin((px / span) * Math.PI) // las olas nacen y mueren en los extremos del horizonte
        const yy = cur.hy + dy * cur.sea + Math.sin(px * k + T * sp + ph) * amp * edge * cur.sea
        d += `${px ? 'L' : 'M'}${(cur.hx0 + px).toFixed(1)} ${yy.toFixed(1)}`
      }
      return d
    }
    hWave.setAttribute('d', wave(13, 4.2, 0.04, 1.1, 0))
    hAi.setAttribute('d', wave(25, 3, 0.055, -0.8, 1.7))
    svg.style.setProperty('--sea', cur.sea.toFixed(3))
  } else {
    hWave.setAttribute('d', '')
    hAi.setAttribute('d', '')
  }
  svg.style.setProperty('--voice', voice.toFixed(3))
  if (sheetReady) svg.setAttribute('data-draw-ready', '')
})

// ---------------- el dibujo cede el paso: si un texto cruza las piezas, las piezas se aclaran ----------------
// los renglones (no las cajas enteras): un titular de bloque ocupa todo el ancho aunque su texto no llegue
const readers = $$('.call__endh .ln > span, .prods__h .ln > span, .market-links a, .solution-links a, .close .steps span, .close__side a, .prod__name, .prod__word .ln > span, .prod__txt, .prod__for, .close__h .ln > span, .close__lede, .close__act > *, .hero__title .ln > span, .hero__kick, .hero__lede, .hero__row .btn, .hero__contact, .lead, .lead__l, .lead__f input:not([type=radio]), .lead__f textarea, .lead__when label, .lead__act > *, .lead__priv, .mate__n, .mate__r, .crew .kick, .ocean-institution h2, .institution__lede, .institution__pillar strong, .institution__pillar p, .institution__regions, .institution__vision > p, .founder__h, .founder__mission, .founder__credentials h4, .founder__credentials p, .founder__facts dt, .founder__facts dd')
const stageEl = $('[data-stage]')
let fade = 1
let fadeShown = -1
onTick((_t, dt) => {
  if (lite) return
  const pad = 16
  const bw = Math.max(cur.bw * (cur.bCard > 0.05 ? 1 : 0), cur.sh * ASPECT)
  const bh = Math.max(cur.bh * (cur.bCard > 0.05 ? 1 : 0), cur.sh)
  const ox0 = Math.min(cur.bx - bw / 2, cur.sx - (cur.sh * ASPECT) / 2) - pad
  const ox1 = Math.max(cur.bx + bw / 2, cur.sx + (cur.sh * ASPECT) / 2) + pad
  const oy0 = Math.min(cur.by - bh / 2, cur.sy - cur.sh / 2) - pad
  const oy1 = Math.max(cur.by + bh / 2, cur.sy + cur.sh / 2) + pad
  let hit = false
  for (const el of readers) {
    const r = el.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight || r.width === 0 || r.height === 0) continue
    if (el.closest('.call__end') && stageEl.dataset.phase !== 'end') continue
    // solo cuenta el texto de verdad (la caja del renglón, no el bloque entero)
    if (r.right > ox0 && r.left < ox1 && r.bottom > oy0 && r.top < oy1 && getComputedStyle(el).visibility !== 'hidden') {
      hit = true
      break
    }
  }
  // Never let a decorative symbol compete with actual text, even during the first scroll frame.
  fade = hit ? 0 : damp(fade, 1, 4, dt)
  loop.hold('fade', Math.abs(fade - (hit ? 0 : 1)) > 0.004)
  const f = Math.round(fade * 100) / 100
  if (f !== fadeShown) {
    fadeShown = f
    svg.style.opacity = String(f)
    tel.style.opacity = String(telOn * f)
  }
})

// ---------------- la llamada ----------------
const section = $('.call')
const cueEls = $$('[data-cue]', section)
function placeCues() {
  const c = ST.call
  const D = CALL.duration
  // cada paso en su segundo, pero nunca encima del anterior (en la llamada de Miami dos pasos caen juntos)
  const gap = innerWidth < 761 ? 64 : 150
  let prev = -1e9
  const xs = cueEls.map((_, i) => {
    const t = CALL.cues[i]?.t ?? 0
    const x = Math.max(c.hx0 + (t / D) * (c.hx1 - c.hx0), prev + gap)
    prev = x
    return x
  })
  // si el último se sale, se corre todo hacia la izquierda
  const over = xs.length ? xs[xs.length - 1] - c.hx1 : 0
  cueEls.forEach((li, i) => li.style.setProperty('--x', `${(xs[i] - Math.max(0, over) * (i / Math.max(1, xs.length - 1))).toFixed(1)}px`))
}
if (!lite) placeCues()
const abrirHoja = () => { sheetReady = true; loop.wake(3500) }
// en los primeros días de enero la primera visita ve el saludo de año nuevo en lugar de la película (src/v21/ano.ts)
if (root.classList.contains('ano-on')) {
  document.querySelector('[data-intro]')?.remove()
  try { localStorage.setItem('oc-2027', '1'); sessionStorage.setItem('oc-c-intro', '1') } catch {}
  import('../../v21/ano').then((m) => m.saludar(abrirHoja)).catch(() => { root.classList.remove('ano-on'); lockScroll(false); abrirHoja() })
} else runIntro(abrirHoja)
document.querySelector('[data-ano-otra]')?.addEventListener('click', () => void import('../../v21/ano').then((m) => m.saludar()).catch(() => undefined))
// el idioma elegido a mano se respeta siempre (el middleware no vuelve a redirigir)
// y quien cambia de idioma a mitad de camino sigue en la misma sección (no vuelve a la portada)
document.querySelectorAll<HTMLAnchorElement>('[data-lang]').forEach((a) =>
  a.addEventListener('click', () => {
    document.cookie = `ocean-lang=${a.dataset.lang}; path=/; max-age=31536000; samesite=lax`
    let here = ''
    for (const id of ['productos', 'llamada', 'canales', 'lab', 'trabajo', 'innovacion', 'equipo', 'founder-credentials-h', 'cierre']) {
      const el = document.getElementById(id)
      if (el && el.getBoundingClientRect().top < innerHeight * 0.4) here = id
    }
    const u = new URL(a.href)
    const activeLab = document.querySelector<HTMLAnchorElement>('[data-lab-switch] a[aria-current=true]')
    u.hash = here === 'lab' && activeLab ? activeLab.hash : here
    a.href = u.toString()
  }),
)
// lo que cambia el largo de la página o lo que se ve al abrir, de una vez; lo demás espera su turno (al final)
mountEditorialLab()
mountArch()
mountInno()
mountContact()
mountPop()
const mobileNav = document.querySelector<HTMLDetailsElement>('.editorial-mobile-nav')
mobileNav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { mobileNav.open = false }))
addEventListener('keydown', e => { if(e.key === 'Escape' && mobileNav?.open) { mobileNav.open = false; mobileNav.querySelector('summary')?.focus() } })
document.addEventListener('pointerdown', e => { if(mobileNav?.open && !mobileNav.contains(e.target as Node)) mobileNav.open = false })

// el equipo: la foto se posa y los trazos de los retratos se dibujan al entrar
{
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return
        e.target.classList.add(e.target.matches('.crew') ? 'is-in' : 'is-placed')
        io.unobserve(e.target)
      }),
    { rootMargin: '0px 0px -15% 0px' },
  )
  document.querySelectorAll('.founder__pic, .orbe, .crew').forEach((el) => io.observe(el))
}

const reloj = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
mountCall(section, (s) => {
  call = s
  inCall = !reduced && s.p > 0.02 && s.p < 0.995
  nav.classList.toggle('is-away', inCall || navHidden)
  if (lite) return
  // la pantalla del teléfono dice lo mismo que la escena: quién habla, cuánto va y si ya terminó
  const fase = s.phase === 'intro' ? 'ring' : s.phase
  if (tel.dataset.fase !== fase) tel.dataset.fase = fase
  if (tel.dataset.quien !== (s.who || '')) tel.dataset.quien = s.who || ''
  const t = reloj(s.t)
  if (telT.textContent !== t) telT.textContent = t
})

porTurnos([mountDock, mountCanales, mountLab, mountFlow, mountDepth, mountNavLinks, iniciarClips, iniciarMar, iniciarLejos])
