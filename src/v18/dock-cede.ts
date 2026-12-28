/**
 * El dock cede el paso (14-dic, como la v12 con la telemetría): mientras se baja y al parar mide la zona del dock (con 16 px
 * de aire) contra lo que hay debajo: cualquier línea de texto visible o control que recibe el clic (`elementsFromPoint`,
 * saltando el dock). Mirar cuesta: en un teléfono lento cada medida son decenas de milisegundos. Por eso se mira con menos
 * afán si se va rápido y, en reposo, cada vez más espaciado mientras nada cambie. Si la zona completa toca algo, la agenda
 * se recoge en un círculo (`is-compact`); si aun así toca, queda solo ese círculo (`is-mini`, sin «+») y si ni eso cabe, el dock se retira (`is-yield`) y vuelve cuando el texto
 * pasa. `qa/dock-choques.cjs` lo prueba en cinco tamaños y tres idiomas.
 */
const CTL = 'a[href],button,input,select,textarea,summary,label,[role="button"],[tabindex]:not([tabindex="-1"])'
export function dockYield(dock: HTMLElement): void {
  const cal = dock.querySelector<HTMLElement>('.dock__cal')
  if (!cal) return
  const AIR = 16
  let fullW = 0
  let raf = 0
  let last = 0
  const range = document.createRange()
  type Box = { left: number; right: number; top: number; bottom: number }
  const meets = (r: Box, z: Box) => r.right > z.left && r.left < z.right && r.bottom > z.top && r.top < z.bottom
  // el texto de `el` (y, bajando solo por las cajas que tocan la zona, el de sus hijos: así se ve también el texto que
  // no recibe el puntero, como los titulares con pointer-events: none)
  const textHits = (el: Element, z: Box, depth = 0): boolean => {
    for (const n of el.childNodes) {
      if (n.nodeType === 3) {
        if (!(n as Text).data.trim()) continue
        range.selectNodeContents(n)
        for (const r of range.getClientRects()) if (meets(r, z)) return true
      } else if (n instanceof HTMLElement && depth < 6 && !dock.contains(n) && n.getAttribute('aria-hidden') !== 'true') {
        if (meets(n.getBoundingClientRect(), z) && n.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false && textHits(n, z, depth + 1))
          return true
      }
    }
    return false
  }
  /** la pantalla del gadget es un dibujo: sus botones y su texto no se ven desde aquí, pero tampoco se tapan. Es redonda */
  const enPantalla = (z: Box): boolean => {
    const p = document.querySelector<HTMLElement>('.og__pantalla')
    if (!p || Number(p.style.opacity || 0) < 0.5) return false
    const r = p.getBoundingClientRect(), rx = (r.width / 2) * 0.86, ry = (r.height / 2) * 0.86
    if (!rx || !ry) return false
    const x = r.left + r.width / 2, y = r.top + r.height / 2
    return ((Math.max(z.left, Math.min(x, z.right)) - x) / rx) ** 2 + ((Math.max(z.top, Math.min(y, z.bottom)) - y) / ry) ** 2 < 1
  }
  const blocked = (z: Box) => {
    if (enPantalla(z)) return true
    const seen = new Set<Element>()
    const xs: number[] = []
    // lo más chico que hay que ver son un renglón de 16 px y un enlace de 20
    for (let x = z.left + 1; x < z.right - 1; x += 20) xs.push(x)
    xs.push(z.right - 1)
    const ys: number[] = []
    for (let y = z.top + 1; y < z.bottom - 1; y += 15) ys.push(y)
    ys.push(z.bottom - 1)
    for (const y of ys)
      for (const x of xs) {
        const top = document.elementsFromPoint(x, y).find((e) => !dock.contains(e))
        if (!top || seen.has(top) || top === document.documentElement || top === document.body) continue
        seen.add(top)
        if (top.closest('[aria-hidden="true"]')) continue
        if (top.closest(CTL)) return true
        if (textHits(top, z)) return true
      }
    return false
  }
  const check = () => {
    raf = 0
    last = performance.now()
    // la primera medida ya pasó: el botón puede verse (antes estaba escondido para no aparecer y encogerse a la vista)
    if (!dock.classList.contains('is-lista')) requestAnimationFrame(() => requestAnimationFrame(() => dock.classList.add('is-lista')))
    if (dock.classList.contains('is-away')) return
    // la caja de referencia se toma sin el desplazamiento de la salida (al retirarse baja 14 px)
    const live = dock.getBoundingClientRect()
    const r = { right: live.right, bottom: live.bottom - (dock.classList.contains('is-yield') ? 14 : 0), width: live.width }
    if (!dock.classList.contains('is-compact') && r.width) fullW = r.width
    const more = dock.querySelector<HTMLElement>('.dock__more')?.getBoundingClientRect().width || 48
    const compactW = more + 8 + 48
    const zone = (w: number) => ({ left: r.right - w - AIR, right: r.right + AIR, top: r.bottom - 48 - AIR, bottom: r.bottom + AIR })
    const full = blocked(zone(fullW || r.width))
    const compact = full && blocked(zone(compactW))
    const mini = compact && blocked(zone(48))
    dock.classList.toggle('is-compact', full)
    dock.classList.toggle('is-mini', compact && !mini)
    dock.classList.toggle('is-yield', mini)
    dock.inert = mini || dock.classList.contains('is-away')
  }
  let y0 = scrollY
  let t0 = performance.now()
  let afan = 130
  const ask = () => {
    if (raf) return
    const wait = afan - (performance.now() - last)
    if (wait > 0) {
      raf = window.setTimeout(() => {
        raf = 0
        ask()
      }, wait)
      return
    }
    raf = requestAnimationFrame(check)
  }
  const alBajar = () => {
    const t = performance.now(), dt = t - t0
    // de pasada no se lee nada: con la página volando, se mira la mitad de veces
    if (dt > 30) (afan = Math.abs(scrollY - y0) / dt > 1.6 ? 280 : 130), (y0 = scrollY), (t0 = t)
    ask()
  }
  addEventListener('scroll', alBajar, { passive: true })
  // en reposo se vuelve a mirar por si algo entró solo (una animación, la vista 3D que monta tarde): a los 350 ms y, si nada
  // cambia, cada vez más espaciado. Cualquier toque, transición o cambio lo pone alerta otra vez
  let calma = 350
  let reloj = 0
  const mira = () => {
    clearTimeout(reloj)
    reloj = window.setTimeout(() => {
      if (!document.hidden) check()
      calma = Math.min(4000, calma * 1.7)
      mira()
    }, calma)
  }
  const alerta = () => {
    if (calma > 350) (calma = 350), mira()
  }
  addEventListener('scrollend', () => ((afan = 130), ask(), (calma = 350), mira()), { passive: true })
  for (const ev of ['pointerup', 'keyup', 'transitionend', 'animationend', 'toggle', 'resize']) document.addEventListener(ev, alerta, { passive: true, capture: true })
  addEventListener('resize', ask)
  // hay navegadores sin `scrollend`: ahí el último scroll también deja la medida pedida
  if (!('onscrollend' in window)) addEventListener('scroll', alerta, { passive: true })
  mira()
  // lo que se monta tarde (la vista 3D del gadget, las fichas) pide una medida en cuanto entra al documento
  new MutationObserver(() => (ask(), alerta())).observe(document.body, { childList: true, subtree: true })
  ask()
}
