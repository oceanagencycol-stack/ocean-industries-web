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
    const io = new IntersectionObserver(
      ([e]) => {
        clearTimeout(t)
        if (e.intersectionRatio > 0.98) t = window.setTimeout(() => dock.classList.add('is-away'), 1300)
        else dock.classList.remove('is-away')
      },
      { threshold: [0, 0.98, 1] },
    )
    io.observe(act)
  }
  void close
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
