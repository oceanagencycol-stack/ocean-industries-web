/**
 * OCEAN v17 · arranque del cliente (todas las páginas). Dueño: P0.
 *
 * 1. Todo el CSS en estático: va en línea en el HTML (plugin inlineCSS) y no hay saltos (CLS). Los módulos perezosos no
 *    importan CSS.
 * 2. Lo base: barra, movimiento, revelado, medición.
 * 3. Por presencia en el DOM, con import() (cada módulo exporta `iniciar()`; ver src/v17/contratos.ts):
 *      [data-senal],[data-escena] → ./senal/index (P1) · [data-lead] → ./lead/index (P4)
 *      [data-proceso],[data-oceanlab] → ./secciones/index (P2) · #payForm → ./pagos (P3) · [data-bucle] → ./foto (P3)
 *      [data-vivo-slot] → ./vivo/index (P6)
 * 4. El abismo (P5): con whenCalm(), solo con movimiento, sin ahorro de datos ni 2G/3G, con deviceMemory ≥ 4 (o
 *    desconocida) y sin ?tier=0. Si el movimiento se reanuda después, se monta entonces.
 * 5. En la home, las anclas viejas: #pay → la página de pagos; #book → #agenda.
 */
import '../styles/fonts.css'
import '../styles/v17-fuentes.css'
import '../styles/v17-base.css'
import '../styles/v17-senal.css'
import '../styles/v17-secciones.css'
import '../styles/v17-producto.css'
import '../styles/v17-form.css'
import '../styles/v17-abismo.css'
import '../styles/v17-vivo.css'

import { RUTAS } from '../../content/v17/sitio.mjs'
import { iniciarAnalitica } from './base/analitica'
import { iniciarBarra } from './base/barra'
import { whenCalm } from './base/calma'
import { importar, vigilarPrecargas } from './base/carga'
import { iniciarMovimiento, movimientoPermitido } from './base/movimiento'
import { iniciarRevelar } from './base/revelar'
import { escuchar } from './contratos'

type Iniciable = { iniciar: () => void | Promise<void> }

const hay = (sel: string) => document.querySelector(sel) !== null

function cargarPorPresencia(): void {
  const tabla: [string, () => Promise<Iniciable>][] = [
    ['[data-senal],[data-escena]', () => import('./senal/index')],
    ['[data-lead]', () => import('./lead/index')],
    ['[data-proceso],[data-oceanlab]', () => import('./secciones/index')],
    ['#payForm', () => import('./pagos')],
    ['[data-bucle]', () => import('./foto')],
    ['[data-vivo-slot]', () => import('./vivo/index')],
  ]
  for (const [sel, cargar] of tabla) {
    if (!hay(sel)) continue
    void importar(cargar).then((m) => m?.iniciar())
  }
}

/** ¿Este equipo y esta red pueden con el lienzo? (PLAN §2.2: nunca con ahorro de datos, 2G/3G ni poca memoria) */
function abismoPosible(): boolean {
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string }
    deviceMemory?: number
  }
  if (new URLSearchParams(location.search).get('tier') === '0') return false
  if (nav.connection?.saveData) return false
  if (/(^|-)(2g|3g)$/.test(nav.connection?.effectiveType ?? '')) return false
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false
  return true
}

let abismoPedido = false
function intentarAbismo(): void {
  if (abismoPedido || !movimientoPermitido() || !abismoPosible()) return
  abismoPedido = true
  whenCalm(() => {
    if (!movimientoPermitido()) {
      abismoPedido = false
      return
    }
    void importar(() => import('./abismo/index')).then((m) => m?.montar())
  })
}

/** Las anclas de la v16 en la home: #pay → /pagos (o /en/payments); #book → #agenda. */
function anclasViejas(): void {
  if (document.body.dataset.pagina !== 'home') return
  const idioma = document.body.dataset.idioma === 'en' ? 'en' : 'es'
  const revisar = () => {
    if (location.hash === '#pay') location.replace(RUTAS.pagos[idioma])
    else if (location.hash === '#book') {
      history.replaceState(null, '', '#agenda')
      document.getElementById('agenda')?.scrollIntoView()
    }
  }
  revisar()
  window.addEventListener('hashchange', revisar)
}

anclasViejas()
vigilarPrecargas()
iniciarMovimiento()
iniciarBarra()
iniciarRevelar()
iniciarAnalitica()
cargarPorPresencia()
intentarAbismo()
escuchar('movimiento', ({ permitido }) => {
  if (permitido) intentarAbismo()
})
