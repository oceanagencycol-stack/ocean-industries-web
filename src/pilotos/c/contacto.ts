/**
 * El contacto en C: siempre a un toque, un canal principal por idioma y los demás a un toque más.
 *  - Canales oficiales (Juan, 10-dic): WhatsApp Colombia +57 312 276 6853, llamada y SMS en EE. UU. +1 202 828 5095,
 *    correo oceanagencycol@gmail.com y la reserva en Cal.com.
 *  - El dock (abajo a la derecha): un solo botón con el canal principal del idioma (ES WhatsApp · EN reservar · ZH correo).
 *    El mensaje de WhatsApp cambia según la sección que se ve. Se retira donde el contacto ya está a la vista (el
 *    formulario, el pie) y donde taparía un texto o un control.
 *  - El formulario (v18): qué necesitas, qué quieres resolver, la empresa y un WhatsApp o correo para responder; el cargo
 *    y el plazo son opcionales. Valida en el navegador con el mismo criterio del servidor, registra en /api/lead (→ CRM) y,
 *    según el botón, abre la agenda de Cal.com con las respuestas en las notas o deja la cotización pedida en la página.
 *    Sin JS, el formulario va a Cal.com.
 */
import { LANG, t } from './i18n'
import { leerContacto } from '../../v18/contacto-valida.js'
import { enviarLead } from '../../v18/enviar'
import { track } from '../../v18/medir'
import { dockYield } from '../../v18/dock-cede'

const WA = 'https://wa.me/573122766853'
const CAL = 'https://cal.com/ocean-industries-2e5al7/agenda-demo-gratuita'
const MAIL = 'oceanagencycol@gmail.com'

/** el mensaje de WhatsApp según lo que se está viendo */
const CTX: [string, Parameters<typeof t>[0]][] = [
  ['#llamada', 'waCall'],
  ['#trabajo', 'waWork'],
  ['#soluciones', 'waHello'],
  ['#lab', 'waLab'],
  ['#innovacion', 'waGadget'],
  ['#equipo', 'waTeam'],
  ['#cierre', 'waHello'],
]
function contextKey(): Parameters<typeof t>[0] {
  let key: Parameters<typeof t>[0] = 'waHello'
  for (const [sel, k] of CTX) {
    const el = document.querySelector(sel)
    if (el && el.getBoundingClientRect().top < innerHeight * 0.5) key = k
  }
  return key
}
const waHref = (txt: string) => `${WA}?text=${encodeURIComponent(txt)}`

const ICON = {
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1 0 12 3.2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.2 8.4c.3-.4.8-.4 1 0l.7 1.4c.1.3 0 .6-.2.8l-.4.4a5.6 5.6 0 0 0 2.7 2.7l.4-.4c.2-.2.5-.3.8-.2l1.4.7c.4.2.4.7 0 1-.6.6-1.5.9-2.3.6a8 8 0 0 1-4.7-4.7c-.3-.8 0-1.7.6-2.3Z" fill="currentColor"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m4.5 7 7.5 6 7.5-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
}
type Ch = keyof typeof ICON
/** el canal de cada idioma: en chino, el correo (WhatsApp y Cal.com pueden no abrir en China continental) */
const CANAL: Record<typeof LANG, Ch> = { es: 'wa', en: 'cal', zh: 'mail' }
function channel(c: Ch): { href: string; label: string; ext: boolean } {
  if (c === 'wa') return { href: waHref(t(contextKey())), label: 'WhatsApp', ext: true }
  if (c === 'cal') return { href: CAL, label: t('chCal'), ext: true }
  return { href: `mailto:${MAIL}?subject=${encodeURIComponent(t('mailSubject'))}`, label: t('chMail'), ext: false }
}

/** el dock: un solo botón, el canal principal del idioma (los demás están en el formulario y en el pie) */
function buildDock(dock: HTMLElement): void {
  const c = CANAL[LANG]
  const x = channel(c)
  dock.innerHTML = `<a class="dock__cal" data-ch="${c}" href="${x.href}"${x.ext ? ' target="_blank" rel="noopener"' : ''} aria-label="${x.label}" data-dock data-contact>${ICON[c]}</a>`
  // WhatsApp lleva el mensaje de lo que se está viendo (se actualiza al tocarlo)
  const refreshWa = () => dock.querySelectorAll<HTMLAnchorElement>('a[data-ch="wa"]').forEach((a) => (a.href = waHref(t(contextKey()))))
  dock.addEventListener('pointerdown', refreshWa)
  dock.addEventListener('focusin', refreshWa)
}

export function mountContact(): void {
  const dock = document.querySelector<HTMLElement>('[data-dock-bar]')
  const form = document.querySelector<HTMLFormElement>('[data-lead]')
  if (dock && form) {
    // el dock se va cuando el formulario ocupa la pantalla (ya hay tres formas de contacto a la vista)
    // se retira con un respiro: primero termina de entrar el formulario, después se va el dock
    let formIn = false
    let footIn = false
    let topIn = true
    // el pie lleva el selector de idioma justo donde vive el dock: cuando el pie entra, el dock se va
    const sync = () => {
      const away=formIn||footIn||topIn
      dock.classList.toggle('is-away',away)
      dock.inert=away||dock.classList.contains('is-yield')
    }
    const foot = document.querySelector('.foot')
    if (foot)
      new IntersectionObserver(([e]) => {
        footIn = e.isIntersecting
        sync()
      }).observe(foot)
    // la portada ya trae sus propias acciones: el dock entra cuando termina
    const top = document.querySelector('.portada')
    if (top)
      new IntersectionObserver(([e]) => {
        topIn = e.isIntersecting
        sync()
      }, { rootMargin: '0px 0px -40% 0px' }).observe(top)
    else topIn = false
    const io = new IntersectionObserver(
      ([e]) => {
        formIn = e.isIntersecting
        sync()
      },
      { threshold: [0, 0.05] },
    )
    io.observe(form)
  }
  if (dock) {
    buildDock(dock)
    dockYield(dock)
  }
  if (!form) return

  const err = form.querySelector<HTMLElement>('[data-lead-err]')!
  const notes = form.querySelector<HTMLInputElement>('[data-notes]')!
  const step1 = form.querySelector<HTMLElement>('[data-step="1"]')!
  const step2 = form.querySelector<HTMLElement>('[data-step="2"]')!
  const val = (n: string) => (new FormData(form).get(n) as string | null)?.trim() || ''
  // en chino la agenda y WhatsApp pueden no abrir: la solicitud se registra y se queda en la página
  const ZH = LANG === 'zh'
  // The native fallback is retained; JS uses accessible field-level validation.
  form.noValidate = true

  // lo que solo sirve con JS se enciende aquí: sin JS el formulario va directo a la agenda, que pide sus propios datos
  const contact = form.querySelector<HTMLElement>('[data-lead-contact]')!
  const contactInput = form.querySelector<HTMLInputElement>('[name="contacto"]')!
  const service = form.querySelector<HTMLElement>('[data-lead-service]')!
  const quoteBtn = form.querySelector<HTMLButtonElement>('[data-lead-quote]')!
  const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!
  contact.hidden = service.hidden = quoteBtn.hidden = false
  contactInput.disabled = false
  contactInput.required = true
  service.querySelectorAll<HTMLInputElement>('input').forEach((x) => (x.disabled = false))

  /** la solución elegida antes de llegar aquí (una ficha, una página interna con ?servicio=) queda marcada */
  const pick = (v: string | undefined | null) => {
    const r = v && service.querySelector<HTMLInputElement>(`input[value="${CSS.escape(v)}"]`)
    if (r) r.checked = true
  }
  pick(new URLSearchParams(location.search).get('servicio'))
  document.addEventListener('click', (e) => pick((e.target as Element | null)?.closest?.<HTMLElement>('[data-servicio]')?.dataset.servicio))

  let intencion: 'demo' | 'quote' = 'demo'
  const quote = () => intencion === 'quote'
  const serviceText = () => service.querySelector('input:checked + span')?.textContent?.trim() || ''
  /** las respuestas en palabras, solo las que la persona llenó. `conContacto`: nunca en la dirección de la agenda */
  const pieces = (conContacto: boolean): [string, string][] =>
    ([
      [t('fService'), serviceText()],
      [t('fProblem'), val('problema')],
      [t('fCompany'), val('empresa')],
      [t('fRole'), val('cargo')],
      [t('fWhen'), val('horizonte')],
      [t('fContact'), conContacto ? val('contacto') : ''],
    ] as [string, string][]).filter(([, v]) => v)
  const summary = (conContacto = true) => pieces(conContacto).map(([k, v]) => `${k}: ${v}`).join(' · ')
  const waText = () => [t(quote() ? 'waQuote' : 'waHello'), ...pieces(false).map(([k, v]) => `${k}: ${v}`)].join('\n')
  const waLinks = [...form.querySelectorAll<HTMLAnchorElement>('[data-lead-wa]')]
  const syncWa = () => (val('empresa') || val('problema')) && waLinks.forEach((a) => (a.href = waHref(waText())))
  // WhatsApp del formulario: lleva lo que ya se haya escrito
  waLinks.forEach((a) => a.addEventListener('click', syncWa))

  let started = false
  form.addEventListener('input', (e) => {
    if (!started) {
      started = true
      track('form_start', { formulario: 'portada' })
    }
    // el campo corregido deja de estar en rojo apenas vuelve a estar bien, sin esperar al envío
    const f = (e.target as HTMLElement).closest<HTMLInputElement>('[aria-invalid]')
    if (f && !bad(f.name)) {
      f.removeAttribute('aria-invalid')
      f.closest('.lead__f')?.classList.remove('is-bad')
      if (!form.querySelector('[aria-invalid]')) err.textContent = ''
    }
  })

  /** ¿qué le falta a este campo? '' si está bien */
  function bad(n: string): '' | 'errCheck' | 'errShort' | 'errContact' {
    const v = val(n)
    if (n === 'empresa') return v.length < 2 || v.length > 120 ? 'errCheck' : ''
    if (n === 'cargo') return v.length > 120 ? 'errCheck' : ''
    if (n === 'problema') return !v ? 'errCheck' : v.length < 10 ? 'errShort' : v.length > 1000 ? 'errCheck' : ''
    if (n === 'contacto') return leerContacto(v, LANG).ok ? '' : 'errContact'
    return ''
  }
  function check(): string {
    form!.querySelectorAll('.is-bad').forEach((e) => e.classList.remove('is-bad'))
    form!.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'))
    const miss = ['problema', 'empresa', 'contacto', 'cargo'].map((n) => [n, bad(n)] as const).filter(([, m]) => m)
    if (!miss.length) return ''
    for (const [n] of miss) {
      const m = form!.querySelector<HTMLElement>(`[name="${n}"]`)!
      m.closest('.lead__f')?.classList.add('is-bad')
      m.setAttribute('aria-invalid','true')
    }
    form!.querySelector<HTMLElement>(`[name="${miss[0][0]}"]`)!.focus()
    track('form_error', { motivo: 'campos', campos: miss.map(([n]) => n).join(',') })
    // si solo falta una cosa se dice cuál; si faltan varias, el aviso general (cada campo queda marcado)
    return t(miss.length === 1 ? (miss[0][1] as 'errCheck') : 'errCheck')
  }

  let leadReference = ''
  /** el registro: /api/lead (→ n8n → CRM). `generation` descarta la respuesta de un envío que la persona ya cambió */
  async function sendLead(): Promise<boolean> {
    leadReference = ''
    const requestGeneration = generation
    const result = await enviarLead({
      contacto: val('contacto'),
      intencion,
      servicio: val('servicio') || 'explore',
      empresa: val('empresa'),
      cargo: val('cargo'),
      problema: val('problema'),
      horizonte: val('horizonte'),
      sitio: val('sitio'),
    })
    if (requestGeneration === generation) leadReference = result.referencia
    return result.ok
  }
  const doneH = form.querySelector<HTMLElement>('.lead__doneh')!
  const doneT = form.querySelector<HTMLElement>('.lead__donet')!
  const calBtn = form.querySelector<HTMLAnchorElement>('[data-lead-cal]')!
  const calLbl = calBtn.querySelector<HTMLElement>('.btn__lbl')!
  const receipt = form.querySelector<HTMLElement>('[data-lead-receipt]')!
  let submitting=false
  let generation=0
  const defaultDoneH=doneH.innerHTML, defaultDoneT=doneT.textContent!, defaultCalLabel=calLbl.textContent!
  const show2 = () =>
    requestAnimationFrame(() => {
      form.dataset.leadState = 'done'
      form.scrollIntoView({block:'start',behavior:'instant'})
      step1.hidden = true
      step2.hidden = false
      doneH.focus({preventScroll:true})
    })
  const busy = (on: boolean) => {
    submitting = on
    submitBtn.disabled = quoteBtn.disabled = on
    submitBtn.classList.toggle('is-busy', on && !quote())
    quoteBtn.classList.toggle('is-busy', on && quote())
  }
  const mailHref = () => `mailto:${MAIL}?subject=${encodeURIComponent(t('mailSubject'))}&body=${encodeURIComponent(summary())}`

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    if(submitting || form.dataset.leadState==='done')return
    intencion = (e.submitter as HTMLButtonElement | null)?.value === 'quote' ? 'quote' : 'demo'
    const m = check()
    if (m) {
      err.textContent = m
      return
    }
    err.textContent = ''
    notes.value = summary(false)
    const ticket=++generation
    receipt.hidden=true
    busy(true)
    if (ZH || quote()) {
      // cotización, y en chino siempre: se registra aquí mismo y la respuesta llega por el canal que dejó la persona
      void sendLead().then((ok) => {
        if(ticket!==generation)return
        busy(false)
        if (!ok) {
          // nunca se dice «recibido» sin serlo: lo escrito queda en el formulario y se ofrece otra forma de enviarlo
          err.textContent = t('errNet')+' '
          const fallback=document.createElement('a')
          fallback.href=ZH ? mailHref() : waHref(waText())
          if(!ZH){fallback.target='_blank';fallback.rel='noopener'}
          fallback.textContent=ZH ? t('chMail') : t('errNetWa')
          err.append(fallback)
          return
        }
        receipt.hidden = !leadReference
        receipt.textContent = leadReference ? t('receiptReference')+': '+leadReference : ''
        doneH.textContent = t('quoteDone')
        doneT.textContent = quote()?t('quoteNext'):t('doneZhT')
        if (ZH) {
          calBtn.href = mailHref()
          calBtn.removeAttribute('target')
          calLbl.textContent = t('chMail')
        } else calLbl.textContent = t('quoteCal')
        syncWa()
        show2()
      })
      return
    }
    void sendLead().then(ok=>{if(ticket!==generation)return;busy(false);receipt.hidden=false;receipt.classList.toggle('is-fail',!ok);receipt.textContent=t(ok?'receiptOk':'receiptFail')+(ok&&leadReference?' '+t('receiptReference')+': '+leadReference:'')})
    // la agenda se abre en otra pestaña con las respuestas en las notas; aquí queda el paso 2.
    // Only business context goes into the calendar URL; the contact stays in the lead payload.
    const url = new URL(form.action)
    url.searchParams.set('notes', summary(false))
    calBtn.href = url.toString()
    syncWa()
    track('booking_interaction', { source: 'formulario' })
    window.open(url.toString(), '_blank', 'noopener,noreferrer')
    show2()
  })
  form.querySelector('[data-lead-edit]')?.addEventListener('click', () => {
    generation++;busy(false);receipt.hidden=true
    doneH.innerHTML=defaultDoneH;doneT.textContent=defaultDoneT;calLbl.textContent=defaultCalLabel;calBtn.href=CAL;calBtn.target='_blank'
    step2.hidden = true
    step1.hidden = false
    form.dataset.leadState = 'edit'
    form.querySelector<HTMLTextAreaElement>('[name="problema"]')?.focus()
  })
}
