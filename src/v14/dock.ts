/**
 * v14 · El contacto siempre a mano. En el epílogo (servicios, red, casos, reels, preguntas) la barra se esconde al
 * bajar y antes no quedaba ninguna forma de escribirnos a la vista: justo donde la prueba convence. El dock es
 * WhatsApp a un toque, con el mensaje ya escrito según lo que la persona está mirando (vio los casos: «quiero algo
 * así»). Se retira donde la página ya ofrece lo mismo (agenda, pagos, pie: [data-fab-hide]), con el menú o el chat
 * abiertos, y vuelve en cuanto salen.
 */
import { waLink } from '../ui/wa'
import { onLang } from '../ui/i18n'

// qué está mirando la persona → con qué mensaje abre WhatsApp
const CONTEXT: [string, string][] = [
  ['#work', 'casos'],
  ['#reels', 'ugc'],
  ['#preguntas', 'dudas'],
]

export function initDock(): void {
  const dock = document.querySelector<HTMLAnchorElement>('[data-dock]')
  if (!dock || !('IntersectionObserver' in window)) return
  const html = document.documentElement
  const fab = document.querySelector<HTMLElement>('.fab')
  let ctx = 'general'
  let on = false

  const blockers = new Set<Element>()
  const centered = new Set<string>()

  function paint() {
    const chatOpen = fab?.getAttribute('aria-expanded') === 'true'
    const show = html.classList.contains('epi-in') && blockers.size === 0 && !chatOpen && !html.classList.contains('is-menu-open')
    const next = CONTEXT.find(([sel]) => centered.has(sel))?.[1] ?? 'general'
    if (next !== ctx || !dock!.dataset.href) {
      ctx = next
      dock!.href = waLink(ctx)
      dock!.dataset.href = '1'
      dock!.dataset.ctx = ctx
    }
    if (show === on) return
    on = show
    dock!.classList.toggle('is-off', !show)
    dock!.tabIndex = show ? 0 : -1
    if (show) dock!.removeAttribute('aria-hidden')
    else dock!.setAttribute('aria-hidden', 'true')
  }

  const block = new IntersectionObserver(
    (entries) => {
      for (const e of entries) e.isIntersecting ? blockers.add(e.target) : blockers.delete(e.target)
      paint()
    },
    { rootMargin: '0px 0px -45% 0px' },
  )
  document.querySelectorAll('[data-fab-hide]').forEach((z) => block.observe(z))

  // el contexto es la sección que cruza la mitad de la pantalla
  const mid = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const key = CONTEXT.find(([sel]) => e.target.matches(sel))?.[0]
        if (key) e.isIntersecting ? centered.add(key) : centered.delete(key)
      }
      paint()
    },
    { rootMargin: '-50% 0px -50% 0px' },
  )
  for (const [sel] of CONTEXT) {
    const el = document.querySelector(sel)
    if (el) mid.observe(el)
  }

  // epi-in y el menú son clases de <html>; el chat, aria-expanded del botón
  new MutationObserver(paint).observe(html, { attributes: true, attributeFilter: ['class'] })
  if (fab) new MutationObserver(paint).observe(fab, { attributes: true, attributeFilter: ['aria-expanded'] })
  onLang(() => {
    dock.href = waLink(ctx)
  })
  paint()
}
