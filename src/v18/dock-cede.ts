/**
 * El dock cede el paso (14-dic, como la v12 con la telemetría): en cada cuadro con scroll (a lo sumo cada 90 ms) y cada
 * medio segundo en reposo mide la zona del dock (con 16 px de aire) contra lo que hay debajo: cualquier línea de texto
 * visible o control que recibe el clic (`elementsFromPoint`, saltando el dock). Si la zona completa toca algo, la agenda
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
  const blocked = (z: Box) => {
    const seen = new Set<Element>()
    const xs: number[] = []
    for (let x = z.left + 1; x < z.right - 1; x += 12) xs.push(x)
    xs.push(z.right - 1)
    for (let y = z.top + 1; y <= z.bottom - 1; y += 10)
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
  const ask = () => {
    if (raf) return
    const wait = 90 - (performance.now() - last)
    if (wait > 0) {
      raf = window.setTimeout(() => {
        raf = 0
        ask()
      }, wait)
      return
    }
    raf = requestAnimationFrame(check)
  }
  addEventListener('scroll', ask, { passive: true })
  // al parar, lo que entra con su animación se mide otra vez a los 350 y 800 ms (sin esperar al pulso de 1 s)
  let settle = 0
  const afterStop = () => {
    ask()
    clearTimeout(settle)
    settle = window.setTimeout(() => {
      check()
      settle = window.setTimeout(check, 450)
    }, 300)
  }
  addEventListener('scrollend', afterStop, { passive: true })
  addEventListener('resize', ask)
  // lo que entra solo (las animaciones de entrada, la vista 3D que monta tarde) se mide cada medio segundo, sin pedir cuadros
  setInterval(() => !document.hidden && check(), 500)
  // lo que se monta tarde (la vista 3D del gadget, las fichas) pide una medida en cuanto entra al documento
  new MutationObserver(ask).observe(document.body, { childList: true, subtree: true })
  ask()
}
