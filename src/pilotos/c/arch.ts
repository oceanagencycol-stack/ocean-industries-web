/**
 * El archipiélago blanco: el trabajo como una carta náutica en tinta sobre el papel.
 *   - Las islas (una por trabajo aprobado) se dibujan con curvas de nivel; la ruta se traza con el scroll.
 *   - En cada parada la pieza real (captura del dominio público o dibujo) se coloca sobre la hoja con sombra suave.
 *   - Se navega bajando, arrastrando la carta (ratón), deslizando de lado (táctil) o eligiendo la isla en el índice.
 *   - «Ver ficha» abre la hoja del trabajo; cada ficha termina en la agenda o WhatsApp.
 * Sin JS es una lista; con movimiento reducido, la carta queda quieta y las islas se leen una debajo de otra.
 */
import { t as tr } from './i18n'
import { clamp, damp, finePointer, loop, onTick, reduced, scrollToY, scrollY, smooth, stickyProgress } from '../comun/scroll'

const NS = 'http://www.w3.org/2000/svg'
const mk = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element) => {
  const e = document.createElementNS(NS, tag)
  for (const k in attrs) e.setAttribute(k, String(attrs[k]))
  parent?.append(e)
  return e
}

/** números pseudoaleatorios estables (la carta es la misma en cada visita) */
function rng(seed: number) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

/** contorno orgánico cerrado (Catmull-Rom → Bézier) */
function blob(cx: number, cy: number, r: number, rand: () => number, k = 13, wob = 0.34): string {
  const pts: [number, number][] = []
  const ph = rand() * 6.28
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2
    const rr = r * (1 - wob / 2 + wob * (0.5 + 0.5 * Math.sin(a * 2 + ph)) * 0.6 + rand() * wob * 0.5)
    pts.push([cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr * 0.82])
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < k; i++) {
    const p0 = pts[(i - 1 + k) % k], p1 = pts[i], p2 = pts[(i + 1) % k], p3 = pts[(i + 2) % k]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d + 'Z'
}

/** ruta suave que pasa por los centros */
function route(pts: [number, number][]): string[] {
  const segs: string[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 5, p1[1] + (p2[1] - p0[1]) / 5 + 70]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 5, p2[1] - (p3[1] - p1[1]) / 5 - 70]
    segs.push(`C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`)
  }
  return segs
}

export function mountArch(): void {
  const run = document.querySelector<HTMLElement>('[data-arch]')
  const svg = document.querySelector<SVGSVGElement>('[data-chart]')
  if (!run || !svg) return
  const stage = run.querySelector<HTMLElement>('.arch__stage')!
  const isles = [...run.querySelectorAll<HTMLElement>('.isle:not([hidden])')]
  const N = isles.length
  run.style.setProperty('--n', String(N))
  const switcher = document.querySelector<HTMLElement>('[data-arch-switch]')
  let mapMode = !switcher
  document.documentElement.classList.toggle('arch-on', mapMode)
  if (!N) return

  // ---------------- la carta y su índice ----------------
  // se arman la primera vez que alguien pasa al archipiélago: la página abre en la galería y medir la ruta cuesta
  let camX = 0, camY = 0
  const armar = () => {
    const R = rng(17)
    const GAP = 640
    const centers: [number, number][] = isles.map((_, i) => [320 + i * GAP, 520 + Math.sin(i * 1.7 + 0.4) * 210 + (R() - 0.5) * 60])
    const W0 = centers[N - 1][0] + 700
    const world = mk('g', { class: 'chart__world' }, svg)
    const grat = mk('g', { class: 'chart__grat' }, world)
    for (let x = -600; x < W0 + 600; x += 260) mk('line', { x1: x, y1: -600, x2: x, y2: 1700 }, grat)
    for (let y = -520; y < 1700; y += 260) mk('line', { x1: -800, y1: y, x2: W0 + 800, y2: y }, grat)
    // sondas: profundidades sueltas, como en una carta de verdad
    const snd = mk('g', { class: 'chart__snd' }, world)
    for (let i = 0; i < N * 26; i++) {
      const x = -200 + R() * (W0 + 400), y = 60 + R() * 920
      if (centers.some(([cx, cy]) => Math.hypot((x - cx) / 1.4, y - cy) < 190)) continue
      const t = mk('text', { x: x.toFixed(0), y: y.toFixed(0) }, snd)
      t.textContent = String(Math.round(8 + R() * 90))
    }
    // la ruta: la carta entera, punteada y clara; lo navegado, en azul
    const segs = route(centers)
    const dRoute = `M${centers[0][0]} ${centers[0][1]}${segs.join('')}`
    mk('path', { d: dRoute, class: 'chart__route' }, world)
    const sailed = mk('path', { d: dRoute, class: 'chart__sailed' }, world)
    const total = sailed.getTotalLength() || 1
    const at: number[] = [0]
    for (let i = 1; i < N; i++) {
      const p = mk('path', { d: `M${centers[0][0]} ${centers[0][1]}${segs.slice(0, i).join('')}` })
      svg.append(p)
      at.push(p.getTotalLength())
      p.remove()
    }
    sailed.style.strokeDasharray = `${total} ${total}`
    // las islas: tres curvas de nivel, rocas y su nombre
    const islandEls = centers.map(([cx, cy], i) => {
      const g = mk('g', { class: 'chart__isle' }, world)
      const r = 92 + R() * 30
      const rr = rng(100 + i * 31)
      mk('path', { d: blob(cx, cy, r * 1.55, rr, 15, 0.22), class: 'c-shoal', pathLength: 1 }, g)
      mk('path', { d: blob(cx, cy, r, rr, 13), class: 'c-coast', pathLength: 1 }, g)
      mk('path', { d: blob(cx + 6, cy - 4, r * 0.62, rr, 11), class: 'c-in', pathLength: 1 }, g)
      mk('path', { d: blob(cx + 10, cy - 8, r * 0.3, rr, 9), class: 'c-in', pathLength: 1 }, g)
      for (let k = 0; k < 4; k++) mk('circle', { cx: (cx + (rr() - 0.5) * r * 3.4).toFixed(1), cy: (cy + r * 0.9 + rr() * 50).toFixed(1), r: (1.6 + rr() * 2).toFixed(1), class: 'c-rock' }, g)
      const name = isles[i].querySelector('.isle__name')?.textContent || ''
      const coord = isles[i].querySelector('.isle__coord')?.textContent || ''
      const lab = mk('g', { class: 'c-label' }, g)
      const t = mk('text', { x: cx + r * 1.35, y: cy - r * 0.95, class: 'c-name' }, lab)
      t.textContent = name
      const c = mk('text', { x: cx + r * 1.35, y: cy - r * 0.95 + 20, class: 'c-coord' }, lab)
      c.textContent = coord
      mk('circle', { cx, cy, r: 5, class: 'c-port' }, g)
      return g
    })
    const ship = mk('g', { class: 'chart__ship' }, world)
    mk('circle', { r: 16, class: 'ship__ring' }, ship)
    mk('circle', { r: 5.5, class: 'ship__dot' }, ship)

    const index = run.querySelector<HTMLElement>('[data-arch-index]')!
    const dots = isles.map((isle, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'arch__dot'
      const name = isle.querySelector('.isle__name')?.textContent || ''
      // el nombre accesible empieza por lo que se ve (WCAG 2.5.3): «01 Nombre», con «Isla» solo para el lector
      b.innerHTML = `<span class="arch__dotn"><span class="sr">${tr('isle')} </span>${String(i + 1).padStart(2, '0')}</span><span class="arch__dotname">${name}</span>`
      b.addEventListener('click', () => go(i))
      index.append(b)
      return b
    })
    ;[camX, camY] = centers[0]
    return { world, sailed, total, at, islandEls, ship, dots }
  }
  let C: ReturnType<typeof armar> | null = null

  const runTop = () => run.getBoundingClientRect().top + scrollY()
  const span = () => run.offsetHeight - innerHeight
  /** el scroll en que la isla i queda quieta en el centro de su tramo */
  const yFor = (i: number) => runTop() + (N > 1 ? i / (N - 1) : 0) * span()
  function go(i: number, immediate = false) {
    scrollToY(yFor(clamp(i, 0, N - 1)), immediate)
    hintOff()
  }

  // ---------------- arrastrar la carta / deslizar de lado ----------------
  const hint = run.querySelector<HTMLElement>('.arch__hint')
  const hintOff = () => hint?.classList.add('is-off')
  let drag: { x: number; y0: number; moved: boolean } | null = null
  stage.addEventListener('pointerdown', (e) => {
    if (!mapMode || (e.target as HTMLElement).closest('a, button, .piece, .home')) return
    if (e.pointerType === 'mouse' && finePointer) {
      drag = { x: e.clientX, y0: scrollY(), moved: false }
      stage.setPointerCapture(e.pointerId)
      stage.classList.add('is-drag')
    }
  })
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x
    if (Math.abs(dx) > 3) drag.moved = true
    const per = span() / Math.max(1, N - 1)
    scrollToY(clamp(drag.y0 - (dx / (innerWidth * 0.42)) * per, runTop(), runTop() + span()), true)
    hintOff()
  })
  const end = () => {
    if (!drag) return
    drag = null
    stage.classList.remove('is-drag')
    go(Math.round(f))
  }
  stage.addEventListener('pointerup', end)
  stage.addEventListener('pointercancel', end)
  let tx = 0, ty = 0
  stage.addEventListener('touchstart', (e) => ((tx = e.touches[0].clientX), (ty = e.touches[0].clientY)), { passive: true })
  stage.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty
      if (mapMode && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(cur + (dx < 0 ? 1 : -1))
    },
    { passive: true },
  )
  stage.addEventListener('keydown', (e) => {
    if (!mapMode) return
    if (e.key === 'ArrowRight') go(cur + 1)
    if (e.key === 'ArrowLeft') go(cur - 1)
  })

  // ---------------- la ficha ----------------
  const dlg = document.querySelector<HTMLDialogElement>('[data-ficha-dlg]')!
  const fPic = dlg.querySelector<HTMLElement>('[data-ficha-pic]')!
  const fKind = dlg.querySelector<HTMLElement>('[data-ficha-kind]')!
  const fH = dlg.querySelector<HTMLElement>('[data-ficha-h]')!
  const fP = dlg.querySelector<HTMLElement>('[data-ficha-p]')!
  const fVisit = dlg.querySelector<HTMLAnchorElement>('[data-ficha-visit]')!
  run.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ficha]')
    if (!b) return
    const id = b.dataset.ficha!
    if (id.startsWith('p-')) {
      const card = b.closest('.prodcard')!
      fPic.innerHTML = `<div class="piece__mock piece__mock--big">${card.querySelector('svg')!.outerHTML}</div>`
      fKind.textContent = tr('ownProduct')
      fH.textContent = card.querySelector('.prodcard__name')!.textContent
      fP.textContent = card.querySelector('.prodcard__line')!.textContent
      const href = card.querySelector<HTMLAnchorElement>('a.sr')?.getAttribute('href')
      fVisit.hidden = !href
      if (href) {
        fVisit.href = href
        fVisit.removeAttribute('target')
        fVisit.textContent = tr('seeProto')
      }
    } else {
      const isle = b.closest<HTMLElement>('.isle')!
      const img = isle.querySelector<HTMLImageElement>('.piece img')
      fPic.innerHTML = img
        ? `<img src="${img.currentSrc || img.src}" srcset="${img.srcset}" sizes="(max-width: 760px) 92vw, 52vw" alt="${img.alt}" width="1200" height="750" />`
        : isle.querySelector('.piece__frame')!.innerHTML
      fKind.textContent = isle.querySelector('.isle__kind')!.textContent
      fH.textContent = isle.querySelector('.isle__name')!.textContent
      const t = isle.querySelector<HTMLTemplateElement>('template[data-ficha-txt]')
      fP.textContent = t ? t.content.textContent || t.innerHTML : isle.querySelector('.isle__line')!.textContent
      const v = isle.querySelector<HTMLAnchorElement>('.isle__visit')
      fVisit.hidden = !v
      if (v) {
        fVisit.href = v.href
        fVisit.target = '_blank'
        fVisit.textContent = v.textContent || tr('visit')
      }
    }
    dlg.showModal()
    document.documentElement.classList.add('ficha-open')
  })
  fVisit.addEventListener('click', () => fVisit.getAttribute('href')?.startsWith('#') && dlg.close())
  dlg.addEventListener('close', () => document.documentElement.classList.remove('ficha-open'))
  dlg.addEventListener('click', (e) => e.target === dlg && dlg.close())

  // ---------------- el bucle: cámara, ruta e islas ----------------
  let f = 0
  let cur = -1
  let lastKey = ''
  const anchor = () => (innerWidth < 761 ? [innerWidth * 0.5, innerHeight * 0.17] : [innerWidth * 0.25, innerHeight * 0.42])
  const scaleNow = () => (innerWidth < 761 ? Math.min(0.62, innerHeight / 1500) : clamp(innerHeight / 1080, 0.56, 1))
  if (switcher && !reduced) {
    switcher.hidden = false
    const buttons = [...switcher.querySelectorAll<HTMLButtonElement>('[data-arch-mode]')]
    buttons.forEach(button => button.addEventListener('click', () => {
      const next = button.dataset.archMode === 'map'
      if (mapMode === next) return
      mapMode = next
      document.documentElement.classList.toggle('arch-on', next)
      buttons.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.archMode === 'map') === next)))
      isles.forEach(el => { el.removeAttribute('inert'); el.classList.remove('is-on','is-past') })
      cur = -1; lastKey = ''; drag = null; stage.classList.remove('is-drag')
      if (!next) loop.hold('arch', false)
      loop.wake(1200)
    }))
  }
  onTick((_t, dt) => {
    if (!mapMode) return loop.hold('arch', false)
    const r = run.getBoundingClientRect()
    if (r.bottom < -50 || r.top > innerHeight + 50) return loop.hold('arch', false)
    const { world, sailed, total, at, islandEls, ship, dots } = (C ??= armar())
    const p = stickyProgress(run)
    const raw = p * (N - 1)
    const i0 = Math.min(N - 2, Math.floor(raw))
    const tt = raw - i0
    f = N > 1 ? i0 + smooth(0.22, 0.78, tt) : 0
    const c = clamp(Math.round(raw), 0, N - 1)
    if (c !== cur) {
      cur = c
      isles.forEach((el, i) => {
        el.classList.toggle('is-on', i === c)
        el.classList.toggle('is-past', i < c)
        if (!reduced) el.toggleAttribute('inert', i !== c)
      })
      dots.forEach((d, i) => d.toggleAttribute('aria-current', i === c))
      islandEls.forEach((g, i) => g.classList.toggle('is-here', i === c))
    }
    islandEls.forEach((g, i) => {
      g.classList.toggle('is-drawn', i <= f + 0.55 || reduced)
      // el rótulo de la isla que quedó atrás se apaga: si no, asoma cortado por el borde y se cruza con el título
      g.classList.toggle('is-past', !reduced && i < f - 0.45)
    })
    // la cámara sigue al punto de la ruta (con su inercia)
    const k = Math.min(N - 2, Math.floor(f))
    const fr = f - k
    const len = N > 1 ? at[k] + (at[Math.min(N - 1, k + 1)] - at[k]) * fr : 0
    const pt = sailed.getPointAtLength(len)
    camX = reduced ? pt.x : damp(camX, pt.x, 6, dt)
    camY = reduced ? pt.y : damp(camY, pt.y, 6, dt)
    loop.hold('arch', Math.abs(camX - pt.x) + Math.abs(camY - pt.y) > 0.3)
    const s = scaleNow()
    const [ax, ay] = anchor()
    const key = `${camX.toFixed(1)}|${camY.toFixed(1)}|${len.toFixed(1)}|${s}`
    if (key === lastKey) return
    lastKey = key
    world.setAttribute('transform', `translate(${(ax - camX * s).toFixed(1)} ${(ay - camY * s).toFixed(1)}) scale(${s.toFixed(4)})`)
    sailed.style.strokeDashoffset = String(total - len)
    ship.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`)
  })
  addEventListener('resize', () => (lastKey = ''))
}
