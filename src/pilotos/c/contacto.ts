/**
 * El contacto en C: siempre a un toque, un canal principal por idioma y los demás a un toque más.
 *  - Canales oficiales (Juan, 10-dic): WhatsApp Colombia +57 312 276 6853, llamada y SMS en EE. UU. +1 202 828 5095,
 *    correo oceanagencycol@gmail.com y la reserva en Cal.com.
 *  - El dock (abajo a la derecha): el canal principal del idioma (ES WhatsApp · EN reservar y luego llamar o SMS ·
 *    ZH correo, con el hueco de WeChat) y un botón «+» que abre los demás. El mensaje de WhatsApp cambia según la
 *    sección que se ve. Se retira donde el contacto ya está a la vista (el formulario, el pie) y durante la intro.
 *  - El formulario de cuatro respuestas: valida en el navegador, registra al cliente en /api/lead (→ CRM), abre la
 *    agenda de Cal.com con las respuestas en las notas y deja el paso 2 (abrir la agenda o mandar el resumen por
 *    WhatsApp). Sin JS, el formulario va a Cal.com.
 */
import { LANG, t } from './i18n'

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
  zh: ['mail', 'wechat', 'cal', 'wa', 'tel'],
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

export function mountContact(): void {
  const dock = document.querySelector<HTMLElement>('[data-dock-bar]')
  const form = document.querySelector<HTMLFormElement>('[data-lead]')
  const close = document.querySelector<HTMLElement>('#cierre')
  if (dock && form) {
    // el dock se va cuando el formulario ocupa la pantalla (ya hay tres formas de contacto a la vista)
    const act = form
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
        if (formIn) sync()
        else sync()
      },
      { threshold: [0, 0.05] },
    )
    io.observe(act)
  }
  void close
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
  // en chino la agenda y WhatsApp pueden no abrir: el formulario pide un correo o WeChat y se queda en la página
  const ZH = LANG === 'zh'
  const contact = form.querySelector<HTMLElement>('[data-lead-contact]')
  const contactInput = form.querySelector<HTMLInputElement>('[name="contacto"]')
  if (contact && contactInput) {
    contact.hidden = false
    contactInput.disabled = false
    if (ZH) { contactInput.type = 'text'; contactInput.required = true; contact.querySelector('[data-contact-label]')!.textContent = t('fContact')+'（邮箱或微信，必填）'; contact.querySelector('small')!.textContent = '请留下可联系的邮箱或微信。' }
  }
  // The native fallback is retained; JS uses accessible field-level validation.
  form.noValidate = true
  const intent = form.querySelector<HTMLElement>('[data-lead-intent]')!
  const service = form.querySelector<HTMLElement>('[data-lead-service]')!
  const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!
  const defaultSubmit = ZH ? t('sendRequest') : submitBtn.querySelector('.btn__lbl')!.textContent!
  const defaultLabel = contact?.querySelector('[data-contact-label]')?.textContent || t('optionalContact')
  for (const el of [intent,service]) { el.hidden=false; el.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select').forEach(x=>x.disabled=false) }
  const quote = () => val('intencion') === 'quote'
  const serviceText = () => service.querySelector<HTMLSelectElement>('select')?.selectedOptions[0]?.textContent?.trim() || ''
  const intentText = () => intent.querySelector('input:checked + span')?.textContent?.trim() || ''
  const syncIntent = () => { if(contactInput) contactInput.required = ZH || quote(); if(contact)contact.querySelector('[data-contact-label]')!.textContent = quote()?t('quoteContact'):defaultLabel; submitBtn.querySelector('.btn__lbl')!.textContent=quote()?t('quoteSend'):defaultSubmit }
  intent.addEventListener('change',syncIntent);syncIntent()

  const summary = () =>
    `${t('fCompany')}: ${val('empresa')} · ${t('fRole')}: ${val('cargo')} · ${t('fProblem')}: ${val('problema')} · ${t('fWhen')}: ${val('horizonte')}` +
    ` · ${t('fIntent')}: ${intentText()} · ${t('fService')}: ${serviceText()}` + (val('contacto') ? ` · ${t('fContact')}: ${val('contacto')}` : '')
  const waText = () =>
    `${t('waHello')}\n${t('fCompany')}: ${val('empresa')}\n${t('fRole')}: ${val('cargo')}\n${t('fProblem')}: ${val('problema')}\n${t('fWhen')}: ${val('horizonte')}\n${t('fIntent')}: ${intentText()}\n${t('fService')}: ${serviceText()}`

  // WhatsApp del formulario: lleva lo que ya se haya escrito
  form.querySelectorAll<HTMLAnchorElement>('[data-lead-wa]').forEach((a) =>
    a.addEventListener('click', () => {
      if (val('empresa') || val('problema')) a.href = `${WA}?text=${encodeURIComponent(waText())}`
    }),
  )

  function check(): string {
    form!.querySelectorAll('.is-bad').forEach((e) => e.classList.remove('is-bad'))
    form!.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'))
    const miss: HTMLElement[] = []
    for (const n of ['empresa', 'cargo']) if (val(n).length<2 || val(n).length>120) miss.push(form!.querySelector(`[name="${n}"]`)!)
    const p = form!.querySelector<HTMLTextAreaElement>('[name="problema"]')!
    if (val('problema').length < 10 || val('problema').length > 1000) miss.push(p)
    if (!val('horizonte')) miss.push(form!.querySelector('.lead__when:not(.lead__intent)')!)
    const c = val('contacto')
    const cOk = c.includes('@') ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c) : c.length >= 5
    if (((ZH || quote()) && !c) || (c && (!cOk || c.length>160 || (!ZH && !c.includes('@'))))) miss.push(form!.querySelector('[name="contacto"]')!)
    miss.forEach((m) => { m.closest('.lead__f')?.classList.add('is-bad'); m.setAttribute('aria-invalid','true') })
    if (miss.length) {
      const f = miss[0]
      ;(f.matches('input,textarea') ? f : f.querySelector('input'))?.focus()
      return miss.length === 1 && miss[0] === p && val('problema') ? t('errShort') : t('errCheck')
    }
    return ''
  }

  /**
   * El registro de clientes: las respuestas van a /api/lead (→ n8n → CRM) sin frenar al cliente. No se espera la
   * respuesta: la agenda se abre igual (paso 2) y, si la red falla, el resumen sigue en las notas de Cal.com y en
   * WhatsApp. keepalive deja terminar el envío aunque la pestaña cambie.
   */
  let leadReference = ''
  function sendLead(): Promise<boolean> {
    leadReference = ''
    const requestGeneration = generation
    const body = JSON.stringify({
      contacto: val('contacto'),
      intencion: val('intencion'),
      servicio: val('servicio'),
      empresa: val('empresa'),
      cargo: val('cargo'),
      problema: val('problema'),
      horizonte: val('horizonte'),
      sitio: val('sitio'),
      lang: document.documentElement.lang.slice(0, 2),
      pagina: location.pathname,
    })
    try {
      return fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true, credentials: 'same-origin' })
        .then(async (r) => {
          if(!r.ok)return false
          const result=await r.json()
          // 202 can mean logging only, not delivery to the CRM.
          if(requestGeneration===generation && result.ok===true && result.queued===true && typeof result.referencia==='string' && /^[a-f0-9-]{36}$/i.test(result.referencia))leadReference=result.referencia
          return result.ok===true && result.queued===true
        })
        .catch(() => false)
    } catch {
      return Promise.resolve(false)
    }
  }
  const doneH = form.querySelector<HTMLElement>('.lead__doneh')!
  const doneT = form.querySelector<HTMLElement>('.lead__donet')!
  const calBtn = form.querySelector<HTMLAnchorElement>('[data-lead-cal]')!
  const receipt = form.querySelector<HTMLElement>('[data-lead-receipt]')!
  let submitting=false
  let generation=0
  const defaultDoneH=doneH.innerHTML, defaultDoneT=doneT.textContent!, defaultCalLabel=calBtn.querySelector('.btn__lbl')!.textContent!
  const show2 = () =>
    requestAnimationFrame(() => {
      form.dataset.leadState = 'done'
      form.scrollIntoView({block:'start',behavior:'instant'})
      step1.hidden = true
      step2.hidden = false
      doneH.focus({preventScroll:true})
    })

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    if(submitting || form.dataset.leadState==='done')return
    const m = check()
    if (m) {
      e.preventDefault()
      err.textContent = m
      return
    }
    err.textContent = ''
    notes.value = summary()
    const ticket=++generation
    submitting=true
    receipt.hidden=true
    submitBtn.disabled=true
    if (ZH || quote()) {
      // chino: se registra aquí mismo y la respuesta llega por correo (o WeChat); el paso 2 ofrece escribirnos
      e.preventDefault()
      const btn = submitBtn
      btn.disabled = true
      btn.classList.add('is-busy')
      void sendLead().then((ok) => {
        if(ticket!==generation)return
        submitting=false
        btn.disabled = false
        btn.classList.remove('is-busy')
        if (!ok) {
          err.textContent = t('errNet')+' '
          const fallback=document.createElement('a')
          fallback.href=`mailto:${MAIL}?subject=${encodeURIComponent(t('mailSubject'))}&body=${encodeURIComponent(summary())}`
          fallback.textContent=t('chMail')
          err.append(fallback)
          return
        }
        receipt.hidden = !leadReference
        receipt.textContent = leadReference ? t('receiptReference')+': '+leadReference : ''
        doneH.textContent = t('quoteDone')
        doneT.textContent = quote()?t('quoteNext'):t('doneZhT')
        calBtn.href = `mailto:${MAIL}?subject=${encodeURIComponent(t('mailSubject'))}&body=${encodeURIComponent(summary())}`
        calBtn.removeAttribute('target')
        calBtn.querySelector('.btn__lbl')!.textContent = t('chMail')
        form.querySelectorAll<HTMLAnchorElement>('[data-lead-wa]').forEach((a) => (a.href = `${WA}?text=${encodeURIComponent(waText())}`))
        show2()
      })
      return
    }
    e.preventDefault()
    void sendLead().then(ok=>{if(ticket!==generation)return;submitting=false;submitBtn.disabled=false;receipt.hidden=false;receipt.textContent=t(ok?'receiptOk':'receiptFail')+(ok&&leadReference?' '+t('receiptReference')+': '+leadReference:'')})
    // la agenda se abre en otra pestaña (target=_blank) con las respuestas; aquí queda el paso 2
    const url = new URL(form.action)
    // Only business context goes into the calendar URL; optional contact stays in the lead payload.
    url.searchParams.set('notes', `${t('fCompany')}: ${val('empresa')} · ${t('fRole')}: ${val('cargo')} · ${t('fProblem')}: ${val('problema')} · ${t('fWhen')}: ${val('horizonte')} · ${t('fService')}: ${serviceText()}`)
    form.querySelector<HTMLAnchorElement>('[data-lead-cal]')!.href = url.toString()
    form.querySelectorAll<HTMLAnchorElement>('[data-lead-wa]').forEach((a) => (a.href = `${WA}?text=${encodeURIComponent(waText())}`))
    window.open(url.toString(), '_blank', 'noopener,noreferrer')
    show2()
  })
  form.querySelector('[data-lead-edit]')?.addEventListener('click', () => {
    generation++;submitting=false;submitBtn.disabled=false;receipt.hidden=true
    doneH.innerHTML=defaultDoneH;doneT.textContent=defaultDoneT;calBtn.querySelector('.btn__lbl')!.textContent=defaultCalLabel;calBtn.href=CAL;calBtn.target='_blank'
    step2.hidden = true
    step1.hidden = false
    form.dataset.leadState = 'edit'
    form.querySelector<HTMLInputElement>('[name="empresa"]')?.focus()
  })
}

/**
 * El dock cede el paso (14-dic, como la v12 con la telemetría): en cada cuadro con scroll (a lo sumo cada 90 ms) y cada
 * medio segundo en reposo mide la zona del dock (con 16 px de aire) contra lo que hay debajo: cualquier línea de texto
 * visible o control que recibe el clic (`elementsFromPoint`, saltando el dock). Si la zona completa toca algo, la agenda
 * se recoge en un círculo (`is-compact`); si aun así toca, queda solo ese círculo (`is-mini`, sin «+») y si ni eso cabe, el dock se retira (`is-yield`) y vuelve cuando el texto
 * pasa. `qa/dock-choques.cjs` lo prueba en cinco tamaños y tres idiomas.
 */
const CTL = 'a[href],button,input,select,textarea,summary,label,[role="button"],[tabindex]:not([tabindex="-1"])'
function dockYield(dock: HTMLElement): void {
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
