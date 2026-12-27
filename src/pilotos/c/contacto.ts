/**
 * El contacto en C: siempre a un toque, un canal principal por idioma y los demás a un toque más.
 *  - Canales oficiales (Juan, 10-dic): WhatsApp Colombia +57 312 276 6853, llamada y SMS en EE. UU. +1 202 828 5095,
 *    correo oceanagencycol@gmail.com y la reserva en Cal.com.
 *  - El dock (abajo a la derecha): el canal principal del idioma (ES WhatsApp · EN reservar y luego llamar o SMS ·
 *    ZH correo, con el hueco de WeChat) y un botón «+» que abre los demás. El mensaje de WhatsApp cambia según la
 *    sección que se ve. Se retira donde el contacto ya está a la vista (el formulario, el pie) y durante la intro.
 *  - El formulario (v18): qué necesitas, qué quieres resolver, la empresa y un WhatsApp o correo para responder; el cargo
 *    y el plazo son opcionales. Valida en el navegador con el mismo criterio del servidor, registra en /api/lead (→ CRM) y,
 *    según el botón, abre la agenda de Cal.com con las respuestas en las notas o deja la cotización pedida en la página.
 *    Sin JS, el formulario va a Cal.com.
 */
import { LANG, t } from './i18n'
import { leerContacto } from '../../v18/contacto-valida.js'
import { avisar, quitarAviso } from '../../v18/aviso-campo'
import { enviarLead } from '../../v18/enviar'
import { track } from '../../v18/medir'
import { dockYield } from '../../v18/dock-cede'

const WA = 'https://wa.me/573122766853'
const CAL = 'https://cal.com/ocean-industries-2e5al7/agenda-demo-gratuita'
const TEL = '+12028285095'
const MAIL = 'oceanagencycol@gmail.com'

/** el mensaje de WhatsApp según lo que se está viendo */
const CTX: [string, Parameters<typeof t>[0]][] = [
  ['#llamada', 'waCall'],
  ['#productos', 'waCall'],
  ['#trabajo', 'waWork'],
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
  tel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 3.8 9.6 4.5l1 4-2 1.4a10.5 10.5 0 0 0 5.5 5.5l1.4-2 4 1 .7 2.2c.2.7-.2 1.4-.9 1.6l-1.8.5C10.8 19.6 4.4 13.2 5.3 6.5l.5-1.8c.2-.7.9-1.1 1.6-.9Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  sms: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 11h.01M12 11h.01M16 11h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m4.5 7 7.5 6 7.5-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  wechat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 4.5c-3.9 0-7 2.6-7 5.8 0 1.8 1 3.4 2.6 4.5l-.6 2 2.4-1.2c.8.3 1.7.4 2.6.4M14.5 9.5c3.6 0 6.5 2.3 6.5 5.2 0 1.6-.9 3-2.3 4l.5 1.8-2.1-1.1c-.8.3-1.7.4-2.6.4-3.6 0-6.5-2.3-6.5-5.1s2.9-5.2 6.5-5.2Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
}
type Ch = 'wa' | 'cal' | 'tel' | 'sms' | 'mail' | 'wechat'
const ORDER_BY_LANG: Record<typeof LANG, Ch[]> = {
  es: ['wa', 'cal', 'tel', 'sms', 'mail'],
  en: ['cal', 'tel', 'sms', 'wa', 'mail'],
  // 'wechat' entra después de 'mail' cuando exista el número: un canal que dice «próximamente» no le sirve a nadie
  zh: ['mail', 'cal', 'wa', 'tel'],
}
function channel(c: Ch): { href: string | null; label: string; sub: string; ext: boolean } {
  switch (c) {
    case 'wa':
      return { href: waHref(t(contextKey())), label: 'WhatsApp', sub: '+57 312 276 6853', ext: true }
    case 'cal':
      return { href: CAL, label: t('chCal'), sub: t('chCalSub'), ext: true }
    case 'tel':
      return { href: `tel:${TEL}`, label: t('chTel'), sub: '+1 (202) 828-5095', ext: false }
    case 'sms':
      return { href: `sms:${TEL}`, label: t('chSms'), sub: '+1 (202) 828-5095', ext: false }
    case 'mail':
      return { href: `mailto:${MAIL}?subject=${encodeURIComponent(t('mailSubject'))}`, label: t('chMail'), sub: MAIL, ext: false }
    case 'wechat':
      // WECHAT: pendiente de Juan (el número de WeChat se publica cuando exista)
      return { href: null, label: t('chWechat'), sub: t('chWechatSub'), ext: false }
  }
}

/** el dock: el canal principal del idioma y «+» con los demás */
function buildDock(dock: HTMLElement): void {
  const order = ORDER_BY_LANG[LANG]
  const main = order[0]
  const m = channel(main)
  const mainLbl = main === 'wa' ? t('chWaMain') : m.label
  dock.innerHTML =
    `<div class="dock__menu" id="dock-menu" role="menu" hidden aria-label="${t('chOther')}"><p class="dock__menuh">${t('chOther')}</p><ul>` +
    order
      .slice(1)
      .map((c) => {
        const x = channel(c)
        const inner = `<i>${ICON[c]}</i><span><b>${x.label}</b><em>${x.sub}</em></span>`
        return x.href
          ? `<li role="none"><a role="menuitem" data-ch="${c}" href="${x.href}"${x.ext ? ' target="_blank" rel="noopener"' : ''} data-contact>${inner}</a></li>`
          : `<li role="none" class="is-soon"><span role="menuitem" aria-disabled="true" data-ch="${c}">${inner}</span></li>`
      })
      .join('') +
    '</ul></div>' +
    `<button class="dock__more" type="button" aria-expanded="false" aria-controls="dock-menu" aria-label="${t('chOther')}">${ICON.more}</button>` +
    `<a class="dock__cal" data-ch="${main}" href="${m.href}"${m.ext ? ' target="_blank" rel="noopener"' : ''} data-dock data-contact>${ICON[main]}<span>${mainLbl}</span><i aria-hidden="true">→</i></a>`
  const more = dock.querySelector<HTMLButtonElement>('.dock__more')!
  const menu = dock.querySelector<HTMLElement>('.dock__menu')!
  const set = (open: boolean) => {
    more.setAttribute('aria-expanded', String(open))
    dock.classList.toggle('is-open', open)
    if (open) {
      menu.hidden = false
      requestAnimationFrame(() => menu.classList.add('is-in'))
      menu.querySelector<HTMLElement>('a')?.focus({ preventScroll: true })
    } else {
      menu.classList.remove('is-in')
      setTimeout(() => !dock.classList.contains('is-open') && (menu.hidden = true), 260)
    }
  }
  more.addEventListener('click', () => set(more.getAttribute('aria-expanded') !== 'true'))
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dock.classList.contains('is-open')) {
      set(false)
      more.focus()
    }
  })
  document.addEventListener('pointerdown', (e) => !dock.contains(e.target as Node) && dock.classList.contains('is-open') && set(false))
  menu.addEventListener('click', (e) => (e.target as HTMLElement).closest('a') && set(false))
  // WhatsApp lleva el mensaje de lo que se está viendo (se actualiza al tocarlo y al hacer scroll)
  const refreshWa = () => dock.querySelectorAll<HTMLAnchorElement>('a[data-ch="wa"]').forEach((a) => (a.href = waHref(t(contextKey()))))
  dock.addEventListener('pointerdown', refreshWa)
  dock.addEventListener('focusin', refreshWa)
}

/** el botón flotante: se arma aparte, por turnos, porque mirar qué hay debajo de él cuesta y no cambia el largo de la página */
export function mountDock(): void {
  const dock = document.querySelector<HTMLElement>('[data-dock-bar]')
  const form = document.querySelector<HTMLFormElement>('[data-lead]')
  if (dock && form) {
    // el dock se va cuando el formulario ocupa la pantalla (ya hay tres formas de contacto a la vista)
    // se retira con un respiro: primero termina de entrar el formulario, después se va el dock
    let formIn = false
    let footIn = false
    // el pie lleva el selector de idioma justo donde vive el dock: cuando el pie entra, el dock se va
    const sync = () => {
      const away=formIn||footIn
      dock.classList.toggle('is-away',away)
      dock.inert=away||dock.classList.contains('is-yield')
    }
    const foot = document.querySelector('.foot')
    if (foot)
      new IntersectionObserver(([e]) => {
        footIn = e.isIntersecting
        sync()
      }).observe(foot)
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
}

export function mountContact(): void {
  const form = document.querySelector<HTMLFormElement>('[data-lead]')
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
      [t('fSize'), val('tamano')],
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
      quitarAviso(f)
      f.closest('.lead__f')?.classList.remove('is-bad')
      if (!form.querySelector('[aria-invalid]')) err.textContent = ''
    }
  })

  /** ¿qué le falta a este campo? '' si está bien */
  type Falta = 'errCheck' | 'errProblem' | 'errCompany' | 'errShort' | 'errContact'
  function bad(n: string): '' | Falta {
    const v = val(n)
    if (n === 'empresa') return v.length < 2 ? 'errCompany' : v.length > 120 ? 'errCheck' : ''
    if (n === 'cargo') return v.length > 120 ? 'errCheck' : ''
    if (n === 'problema') return !v ? 'errProblem' : v.length < 10 ? 'errShort' : v.length > 1000 ? 'errCheck' : ''
    if (n === 'contacto') return leerContacto(v, LANG).ok ? '' : 'errContact'
    return ''
  }
  function check(): string {
    form!.querySelectorAll('.is-bad').forEach((e) => e.classList.remove('is-bad'))
    form!.querySelectorAll<HTMLInputElement>('[aria-invalid]').forEach(quitarAviso)
    const miss = ['problema', 'empresa', 'contacto', 'cargo'].map((n) => [n, bad(n)] as const).filter(([, m]) => m)
    if (!miss.length) return ''
    for (const [n, falta] of miss) {
      const m = form!.querySelector<HTMLInputElement>(`[name="${n}"]`)!
      m.closest('.lead__f')?.classList.add('is-bad')
      avisar(m, t(falta as Falta))
    }
    form!.querySelector<HTMLElement>(`[name="${miss[0][0]}"]`)!.focus()
    track('form_error', { motivo: 'campos', campos: miss.map(([n]) => n).join(',') })
    // si solo falta una cosa se dice cuál; si faltan varias, el aviso general (cada campo dice lo suyo)
    return t(miss.length === 1 ? (miss[0][1] as Falta) : 'errCheck')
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
      tamano: val('tamano'),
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
