/**
 * El contacto en C: siempre a un toque.
 *  - El dock (abajo a la derecha): la agenda y WhatsApp. Se retira solo donde el contacto ya está a la vista (el
 *    formulario del cierre) y mientras corre la intro (que lleva su propio «Agenda una demo»).
 *  - El formulario de cuatro respuestas: valida en el navegador, registra al cliente en /api/lead (→ CRM), abre la
 *    agenda de Cal.com con las respuestas en las notas y deja el paso 2 (abrir la agenda o mandar el resumen por
 *    WhatsApp). Sin JS, el formulario va a Cal.com.
 */
import { t } from './i18n'

const WA = 'https://wa.me/573138721665'

export function mountContact(): void {
  const dock = document.querySelector<HTMLElement>('[data-dock-bar]')
  const form = document.querySelector<HTMLFormElement>('[data-lead]')
  const close = document.querySelector<HTMLElement>('#cierre')
  if (dock && form) {
    // el dock se va cuando el formulario ocupa la pantalla (ya hay tres formas de contacto a la vista)
    const act = form.querySelector('.lead__act')!
    // se retira con un respiro: primero termina de entrar el formulario, después se va el dock
    let t = 0
    let formIn = false
    let footIn = false
    // el pie lleva el selector de idioma justo donde vive el dock: cuando el pie entra, el dock se va
    const sync = () => dock.classList.toggle('is-away', formIn || footIn)
    const foot = document.querySelector('.foot')
    if (foot)
      new IntersectionObserver(([e]) => {
        footIn = e.isIntersecting
        sync()
      }).observe(foot)
    const io = new IntersectionObserver(
      ([e]) => {
        clearTimeout(t)
        formIn = e.intersectionRatio > 0.98
        if (formIn) t = window.setTimeout(() => sync(), 1300)
        else sync()
      },
      { threshold: [0, 0.98, 1] },
    )
    io.observe(act)
  }
  void close
  if (dock) dockYield(dock)
  if (!form) return

  const err = form.querySelector<HTMLElement>('[data-lead-err]')!
  const notes = form.querySelector<HTMLInputElement>('[data-notes]')!
  const step1 = form.querySelector<HTMLElement>('[data-step="1"]')!
  const step2 = form.querySelector<HTMLElement>('[data-step="2"]')!
  const val = (n: string) => (new FormData(form).get(n) as string | null)?.trim() || ''

  const summary = () =>
    `${t('fCompany')}: ${val('empresa')} · ${t('fRole')}: ${val('cargo')} · ${t('fProblem')}: ${val('problema')} · ${t('fWhen')}: ${val('horizonte')}`
  const waText = () =>
    `${t('waHello')}\n${t('fCompany')}: ${val('empresa')}\n${t('fRole')}: ${val('cargo')}\n${t('fProblem')}: ${val('problema')}\n${t('fWhen')}: ${val('horizonte')}`

  // WhatsApp del formulario: lleva lo que ya se haya escrito
  form.querySelectorAll<HTMLAnchorElement>('[data-lead-wa]').forEach((a) =>
    a.addEventListener('click', () => {
      if (val('empresa') || val('problema')) a.href = `${WA}?text=${encodeURIComponent(waText())}`
    }),
  )

  function check(): string {
    form!.querySelectorAll('.is-bad').forEach((e) => e.classList.remove('is-bad'))
    const miss: HTMLElement[] = []
    for (const n of ['empresa', 'cargo']) if (!val(n)) miss.push(form!.querySelector(`[name="${n}"]`)!)
    const p = form!.querySelector<HTMLInputElement>('[name="problema"]')!
    if (val('problema').length < 10) miss.push(p)
    if (!val('horizonte')) miss.push(form!.querySelector('.lead__when')!)
    miss.forEach((m) => m.closest('.lead__f')?.classList.add('is-bad'))
    if (miss.length) {
      const f = miss[0]
      ;(f.matches('input') ? f : f.querySelector('input'))?.focus()
      return miss.length === 1 && miss[0] === p && val('problema') ? t('errShort') : t('errCheck')
    }
    return ''
  }

  /**
   * El registro de clientes: las respuestas van a /api/lead (→ n8n → CRM) sin frenar al cliente. No se espera la
   * respuesta: la agenda se abre igual (paso 2) y, si la red falla, el resumen sigue en las notas de Cal.com y en
   * WhatsApp. keepalive deja terminar el envío aunque la pestaña cambie.
   */
  function sendLead(): void {
    const body = JSON.stringify({
      empresa: val('empresa'),
      cargo: val('cargo'),
      problema: val('problema'),
      horizonte: val('horizonte'),
      sitio: val('sitio'),
      lang: document.documentElement.lang.slice(0, 2),
      pagina: location.pathname,
    })
    try {
      void fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true, credentials: 'same-origin' }).catch(() => {})
    } catch {
      /* sin fetch: sigue la agenda */
    }
  }

  form.addEventListener('submit', (e) => {
    const m = check()
    if (m) {
      e.preventDefault()
      err.textContent = m
      return
    }
    err.textContent = ''
    notes.value = summary()
    sendLead()
    // la agenda se abre en otra pestaña (target=_blank) con las respuestas; aquí queda el paso 2
    const url = new URL(form.action)
    url.searchParams.set('notes', summary())
    form.querySelector<HTMLAnchorElement>('[data-lead-cal]')!.href = url.toString()
    form.querySelectorAll<HTMLAnchorElement>('[data-lead-wa]').forEach((a) => (a.href = `${WA}?text=${encodeURIComponent(waText())}`))
    // el envío nativo (GET a Cal.com) sigue su curso; el paso 2 aparece al siguiente cuadro
    requestAnimationFrame(() => {
      step1.hidden = true
      step2.hidden = false
      step2.querySelector<HTMLElement>('[data-lead-cal]')?.focus()
    })
  })
  form.querySelector('[data-lead-edit]')?.addEventListener('click', () => {
    step2.hidden = true
    step1.hidden = false
    form.querySelector<HTMLInputElement>('[name="empresa"]')?.focus()
  })
}

/**
 * El dock cede el paso: mide su caja contra los titulares y botones a la vista; si se tocan (con aire), la agenda se
 * recoge en un círculo (`is-compact`) y vuelve cuando el texto se va. Se mide al hacer scroll y cada 300 ms.
 */
const OBST =
  'h1 .ln > span, h2 .ln > span, .bench__h, .isle__name, .isle__act > *, .prod__word .ln > span, .prod__name, .call__endh .ln > span, .founder__h, .og__h, .mate__n, .hero__row .btn, .close__lede, .lead__act > *, .tl__v b, .og__modes button'
function dockYield(dock: HTMLElement): void {
  const cal = dock.querySelector<HTMLElement>('.dock__cal')
  if (!cal) return
  let fullW = 0
  let raf = 0
  const check = () => {
    raf = 0
    if (dock.classList.contains('is-away')) return
    const compact = dock.classList.contains('is-compact')
    const r = dock.getBoundingClientRect()
    if (!compact) fullW = r.width
    const air = 14
    const box = { l: r.right - (fullW || r.width) - air, r: r.right + air, t: r.top - air, b: r.bottom + air }
    let hit = false
    for (const el of document.querySelectorAll<HTMLElement>(OBST)) {
      const o = el.getBoundingClientRect()
      if (o.bottom < box.t || o.top > box.b || o.width === 0) continue
      if (o.right > box.l && o.left < box.r) {
        // solo lo que se ve (no lo que está escondido o transparente)
        const cs = getComputedStyle(el)
        if (cs.visibility === 'hidden' || +cs.opacity < 0.05) continue
        hit = true
        break
      }
    }
    if (hit !== compact) dock.classList.toggle('is-compact', hit)
  }
  const ask = () => (raf ||= requestAnimationFrame(check))
  addEventListener('scroll', ask, { passive: true })
  addEventListener('resize', ask)
  setInterval(ask, 300)
  ask()
}
