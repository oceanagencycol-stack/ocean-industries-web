/** La barra: el color de cada pieza sigue al fondo que tiene debajo, también mientras pasa el agua. Y el menú del teléfono. */
import { $, $$, LANG } from './base'

export interface Tonos {
  arriba: string
  abajo: string
  /** la altura del agua en px; -1 si no está pasando */
  y: number
}
const TXT = { es: ['Menú', 'Cerrar'], en: ['Menu', 'Close'], zh: ['菜单', '关闭'] }[LANG]
const FONDOS: Record<string, string> = { ocean: '#ffffff', llamada: '#05080b', trabajo: '#ffffff', soluciones: '#ffffff', lab: '#cbe9fd', innovacion: '#05080b', equipo: '#ffffff', cierre: '#0b2cb1' }

export function iniciarCabecera() {
  const cab = $('#cab')
  const piezas = $$('[data-t]', cab)
  const boton = $<HTMLButtonElement>('#abrir-menu')
  const menu = $('#menu')
  const secciones = $$('main > section[id]:not(.portada)')
  const nav = $$<HTMLAnchorElement>('.cab__nav a', cab)
  let topes: number[] = []
  let centros: number[] = []
  let ultimo = scrollY
  let enPortada = true
  let abierto = false
  let firma = ''
  let portada: { dentro(): boolean; refrescar(): void } | null = null

  const medir = () => {
    topes = secciones.map((s) => s.offsetTop)
    centros = piezas.map((p) => p.offsetTop + p.offsetHeight / 2)
  }
  const aplicar = (f: string) => {
    if (f === firma) return
    firma = f
    piezas.forEach((p, i) => p.classList.toggle('osc', f[i] === '1'))
  }
  /** lo llama la portada en cada cuadro */
  function tonos({ arriba, abajo, y }: Tonos) {
    if (abierto || !enPortada) return
    aplicar(centros.map((c) => ((c < y ? arriba : abajo) === 'oscuro' ? '1' : '0')).join(''))
  }
  const todos = (osc: boolean) => aplicar((osc ? '1' : '0').repeat(piezas.length))

  function alBajar() {
    const y = scrollY, dy = y - ultimo, antes = enPortada
    enPortada = portada ? portada.dentro() : y < innerHeight
    if (Math.abs(dy) > 5 || y < 10) {
      cab.classList.toggle('arriba', !enPortada && dy > 0 && !abierto && !cab.contains(document.activeElement))
      ultimo = y
    }
    let k = 0
    for (let i = 0; i < topes.length; i++) if (topes[i] <= y + 46) k = i
    const s = secciones[k]
    let aqui = ''
    for (let i = 0; i < topes.length; i++) if (topes[i] <= y + innerHeight * 0.45) aqui = secciones[i].id
    if (!enPortada && !abierto) {
      const pie = y + 46 > (secciones.at(-1)!.offsetTop + secciones.at(-1)!.offsetHeight)
      cab.classList.add('fondo')
      cab.style.setProperty('--fondo', pie ? '#ffffff' : FONDOS[s.id] || '#ffffff')
      todos(!pie && s.dataset.tono === 'oscuro')
    } else if (enPortada) {
      cab.classList.remove('fondo')
      if (!antes) {
        firma = ''
        portada?.refrescar()
      }
    }
    nav.forEach((a) => (a.hash === '#' + aqui ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')))
  }

  function abrir(si: boolean, foco = true) {
    if (si === abierto) return
    abierto = si
    boton.setAttribute('aria-expanded', String(si))
    $('.cab__menut', boton).textContent = TXT[si ? 1 : 0]
    document.body.classList.toggle('quieta', si)
    for (const el of $$('main, footer, .dock')) el.inert = si
    if (si) {
      menu.hidden = false
      void menu.offsetWidth
      menu.classList.add('abierto')
      cab.classList.remove('arriba', 'fondo')
      firma = ''
      todos(true)
    } else {
      menu.classList.remove('abierto')
      setTimeout(() => !abierto && (menu.hidden = true), 820)
      firma = ''
      ultimo = scrollY
      alBajar()
      portada?.refrescar()
      if (foco) boton.focus()
    }
  }
  boton.addEventListener('click', () => abrir(!abierto))
  menu.addEventListener('click', (e) => (e.target as Element).closest('a') && abrir(false, false))
  addEventListener('keydown', (e) => {
    if (!abierto) return
    if (e.key === 'Escape') return abrir(false)
    if (e.key !== 'Tab') return
    // el foco se queda entre la barra y el menú
    const f = [...$$('a,button', cab), ...$$('a,button', menu)].filter((n) => n.offsetParent !== null)
    const a = f[0], z = f.at(-1)!
    if (e.shiftKey && document.activeElement === a) {
      e.preventDefault()
      z.focus()
    } else if (!e.shiftKey && document.activeElement === z) {
      e.preventDefault()
      a.focus()
    }
  })
  matchMedia('(min-width: 1081px)').addEventListener('change', (e) => e.matches && abrir(false, false))
  cab.addEventListener('focusin', () => cab.classList.remove('arriba'))

  new ResizeObserver(() => {
    medir()
    alBajar()
  }).observe(document.body)
  addEventListener('resize', medir, { passive: true })
  addEventListener('scroll', alBajar, { passive: true })
  document.fonts?.ready.then(medir)
  medir()
  return {
    tonos,
    unir(p: { dentro(): boolean; refrescar(): void }) {
      portada = p
      alBajar()
    },
  }
}
