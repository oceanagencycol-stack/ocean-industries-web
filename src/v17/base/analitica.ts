/**
 * Medición (GA4 G-X204J5B0PQ, IP anonimizada). Dueño: P0.
 * - Solo mide en oceanindustries.com.co: ni vistas previas, ni local, ni con ?qa.
 * - gtag se carga después de `load` (un módulo, sin script en línea: la CSP sigue estricta).
 * - `track(nombre, params)` con el catálogo tipado de abajo. NUNCA datos personales en los parámetros (ni nombre, ni
 *   correo, ni teléfono, ni lo que alguien escribió en un formulario).
 * - page_view lo manda GA solo; section_view (40 % en vista, una vez por sección) y los clics de contacto, agenda y
 *   botones se miden aquí por delegación.
 */
import { GA4 } from '../../../content/v17/sitio.mjs'

type Gtag = (...args: unknown[]) => void
declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: Gtag
  }
}

type Valor = string | number | boolean | undefined
/** Parámetros abiertos: los conocidos van tipados; otros, si hacen falta, con valores simples. */
type Abiertos = { [k: string]: Valor }

/** El catálogo de eventos (PLAN §13.9: generate_lead, booking_complete y live_demo_start son eventos clave). */
export interface EventosGA {
  section_view: { section: string } & Abiertos
  cta_click: { location: string; label?: string } & Abiertos
  contact_interaction: { channel: 'whatsapp' | 'phone' | 'email' | 'instagram' | 'google'; location: string } & Abiertos
  demo_start: { scenario: string; mode?: 'grabada' | 'vista-previa' } & Abiertos
  demo_progress: { scenario: string; percent: number } & Abiertos
  demo_complete: { scenario: string } & Abiertos
  demo_switch: { from: string; to: string } & Abiertos
  demo_skip: { scenario: string } & Abiertos
  preview_pause: { scenario: string } & Abiertos
  lead_form_start: { product: string } & Abiertos
  generate_lead: { product: string; stored?: boolean } & Abiertos
  booking_open: { product?: string; location?: string; via?: string } & Abiertos
  booking_complete: { product?: string } & Abiertos
  booking_fallback: { product?: string; reason?: string } & Abiertos
  live_demo_open: { scenario: string } & Abiertos
  live_demo_start: { scenario: string } & Abiertos
  live_demo_tool: { scenario: string; tool: string } & Abiertos
  live_demo_end: { scenario: string; seconds?: number; reason?: string } & Abiertos
  live_demo_error: { scenario: string; reason: string } & Abiertos
  payment_start: { currency?: string } & Abiertos
  payment_approved: { currency?: string } & Abiertos
}
export type EventoGA = keyof EventosGA

/** Manda un evento a GA4 (no hace nada fuera del dominio real). */
export function track<K extends EventoGA>(nombre: K, params: EventosGA[K]): void {
  window.gtag?.('event', nombre, params)
}

/** ¿Se mide en esta visita? */
export function midiendo(): boolean {
  if (new URLSearchParams(location.search).has('qa')) return false
  return /(^|\.)oceanindustries\.com\.co$/.test(location.hostname)
}

function dondeEsta(el: Element): string {
  const seccion = el.closest('section[id]')
  if (seccion) return seccion.id
  if (el.closest('.menu')) return 'menu'
  if (el.closest('.barra')) return 'barra'
  if (el.closest('.pie')) return 'pie'
  return 'pagina'
}

function etiqueta(el: Element): string {
  return (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
}

export function iniciarAnalitica(): void {
  if (!midiendo()) return
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    // gtag necesita el objeto `arguments` tal cual
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', GA4, { anonymize_ip: true })
  const cargar = () => {
    const s = document.createElement('script')
    s.async = true
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA4}`
    document.head.appendChild(s)
  }
  if (document.readyState === 'complete') window.setTimeout(cargar, 0)
  else window.addEventListener('load', () => window.setTimeout(cargar, 0), { once: true })

  // section_view: una vez por sección, con el 40 % en vista
  if ('IntersectionObserver' in window) {
    const vistas = new Set<string>()
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          const id = (e.target as HTMLElement).id
          if (!e.isIntersecting || vistas.has(id)) continue
          vistas.add(id)
          io.unobserve(e.target)
          track('section_view', { section: id })
        }
      },
      { threshold: 0.4 },
    )
    document.querySelectorAll('main section[id]').forEach((s) => io.observe(s))
  }

  // un solo oyente para todos los clics (cubre lo que se pinta después)
  document.addEventListener(
    'click',
    (ev) => {
      const el = (ev.target as Element | null)?.closest?.('a, button')
      if (!el) return
      const location = dondeEsta(el)
      const href = el.getAttribute('href') || ''
      if (/wa\.me|api\.whatsapp/.test(href)) return track('contact_interaction', { channel: 'whatsapp', location })
      if (href.startsWith('tel:')) return track('contact_interaction', { channel: 'phone', location })
      if (href.startsWith('mailto:')) return track('contact_interaction', { channel: 'email', location })
      if (/instagram\.com/.test(href)) return track('contact_interaction', { channel: 'instagram', location })
      if (/share\.google|google\.com\/maps|g\.page/.test(href)) return track('contact_interaction', { channel: 'google', location })
      if (/(^|\/\/)(app\.)?cal\.com/.test(href)) return track('booking_open', { location, via: 'enlace' })
      if (el.classList.contains('btn')) track('cta_click', { location, label: etiqueta(el) })
    },
    { passive: true },
  )
}
