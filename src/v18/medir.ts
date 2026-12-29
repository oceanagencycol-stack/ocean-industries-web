/**
 * La medición de la web (GA4, propiedad G-X204J5B0PQ), una sola capa para la portada y las páginas internas.
 *
 *  - Mide solo en oceanindustries.com.co: ni vistas previas, ni local, ni `?qa`, ni navegadores automáticos.
 *  - Respeta el Control Global de Privacidad (GPC) y «No rastrear»: con cualquiera de los dos no se carga nada.
 *  - Sin publicidad: los permisos de anuncios van negados siempre. En el Espacio Económico Europeo, el Reino Unido y
 *    Suiza tampoco se guardan cookies de analítica (modo de consentimiento de Google).
 *  - No estorba: gtag se pide con la primera acción de la persona o 3,5 s después de cargar, lo que pase primero.
 *  - Nunca lleva datos personales: ni el contacto, ni la empresa, ni lo que la persona escribe.
 * Los nombres de los eventos siguen los de las versiones anteriores (section_view, contact_interaction,
 * booking_interaction, cta_click), para que los reportes continúen; generate_lead es la conversión.
 *
 * En las páginas de clínicas, hoteles e inmobiliarias cada evento lleva además `sector`, `producto` y `origen` (de <html data-sector>).
 * Los cinco pasos de esas páginas, sus nombres y quién manda cada uno: content/paginas/demos.mjs y docs/v21/MEDICION.md.
 */
const GA_ID = 'G-X204J5B0PQ'
const HOSTS = /^(www\.)?oceanindustries\.com\.co$/
type Valor = string | number | boolean | undefined
export type Datos = Record<string, Valor>
type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void }
const w = window as W
const nav = navigator as Navigator & { globalPrivacyControl?: boolean }

export const mide =
  HOSTS.test(location.hostname) &&
  !new URLSearchParams(location.search).has('qa') &&
  nav.globalPrivacyControl !== true &&
  nav.doNotTrack !== '1' &&
  !navigator.webdriver

const lang = document.documentElement.lang.slice(0, 2)
/** a qué grupo pertenece la página: la portada, una solución, una ciudad… (sale de <html data-pagina>) */
const grupo = document.documentElement.dataset.pagina || (/^\/(en|zh)?\/?$/.test(location.pathname) ? 'inicio' : 'otra')

/** de qué producto es la página: palabras fijas del sitio, nunca algo que la persona escribió */
const { sector, producto, origen } = document.documentElement.dataset
const DEL_PRODUCTO: Datos = sector ? { sector, producto, origen } : {}

export function track(evento: string, datos: Datos = {}): void {
  if (!mide || !w.gtag) return
  w.gtag('event', evento, { ...DEL_PRODUCTO, ...datos, idioma: lang })
}

const EEE = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH']

/** dónde está el enlace, en palabras cortas y estables */
function lugar(el: Element): string {
  if (el.closest('[data-dock-bar], .ln-dock')) return 'dock'
  if (el.closest('.nav, .ln-nav')) return 'barra'
  if (el.closest('.foot, .ln-foot')) return 'pie'
  if (el.closest('[data-lead]')) return 'formulario'
  if (el.closest('[data-intro]')) return 'intro'
  return el.closest('section[id], [data-seccion]')?.id || (el.closest('[data-seccion]') as HTMLElement | null)?.dataset.seccion || 'pagina'
}

export function initMedir(): void {
  if (!mide) return
  w.dataLayer = w.dataLayer || []
  w.gtag = function gtag() {
    // gtag espera el objeto `arguments`, no un arreglo
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments)
  }
  w.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', region: EEE })
  w.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' })
  w.gtag('js', new Date())
  w.gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false, content_group: grupo, content_language: lang, ...DEL_PRODUCTO, ...(sector && { send_page_view: false }) })
  // en esas páginas la visita se manda aquí, una sola vez, para que traiga los mismos datos que los pasos que siguen
  if (sector) track('page_view', { resultado: 'vista' })

  // la etiqueta entra con la primera acción de la persona o a los 3,5 s: nunca compite con la primera pantalla
  let pedido = false
  const pedir = () => {
    if (pedido) return
    pedido = true
    for (const e of GESTOS) removeEventListener(e, pedir)
    const s = document.createElement('script')
    s.async = true
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
    document.head.append(s)
  }
  const GESTOS = ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const
  for (const e of GESTOS) addEventListener(e, pedir, { passive: true })
  const luego = () => setTimeout(pedir, 3500)
  if (document.readyState === 'complete') luego()
  else addEventListener('load', luego, { once: true })
  // quien se va antes de los 3,5 s también cuenta: si la página se oculta, la etiqueta se pide de una vez
  document.addEventListener('visibilitychange', () => document.hidden && pedir(), { once: true })

  // section_view: una vez por sección, cuando su centro pasa por la pantalla
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (!e.isIntersecting) continue
          io.unobserve(e.target)
          track('section_view', { seccion: e.target.id })
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    document.querySelectorAll('main section[id]').forEach((s) => io.observe(s))
  }

  // un solo oído para todos los clics: cubre también lo que se arma después (el dock, las fichas, el paso 2)
  document.addEventListener(
    'click',
    (ev) => {
      const a = (ev.target as Element | null)?.closest?.<HTMLElement>('a[href], button')
      if (!a) return
      const href = a.getAttribute('href') || ''
      const donde = lugar(a)
      if (a.dataset.lang && a.closest('nav')) return track('language_change', { destino: a.dataset.lang, lugar: donde })
      // abrir la demo es probarla: ni contacto ni solicitud. Pedirla por WhatsApp sí es un contacto, y dice para qué
      if (a.dataset.demo !== undefined) return track('demo_open', { lugar: donde, resultado: 'abierta' })
      if (/^https:\/\/(wa\.me|api\.whatsapp\.com)/.test(href)) return track('contact_interaction', { channel: 'whatsapp', location: donde, motivo: a.dataset.motivo })
      if (href.startsWith('tel:')) return track('contact_interaction', { channel: 'phone', location: donde })
      if (href.startsWith('sms:')) return track('contact_interaction', { channel: 'sms', location: donde })
      if (href.startsWith('mailto:')) return track('contact_interaction', { channel: 'email', location: donde })
      if (/^https:\/\/(app\.)?cal\.com/.test(href)) return track('booking_interaction', { source: donde })
      if (/^https?:/.test(href) && new URL(href).host !== location.host) {
        const sitio = new URL(href).host
        // una fuente citada o un perfil de la empresa no es la visita a un trabajo
        const que = a.dataset.fuente !== undefined ? 'source_visit' : /(^|\.)(instagram|tiktok|linkedin)\.com$|^share\.google$/.test(sitio) ? 'profile_visit' : 'project_visit'
        return track(que, { sitio, lugar: donde })
      }
      if (a.matches('.btn, .hero__contact, .editorial-link, .hub__card-go, .ho, .ln-work a, .ln-related a, .ln-elegir a, .ln-ciudades a, .ln-lista h3 a, [data-cta]'))
        track('cta_click', { location: donde, label: (a.dataset.cta || a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) })
    },
    { passive: true },
  )
}
