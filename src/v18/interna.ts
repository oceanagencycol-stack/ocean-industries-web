/**
 * Las páginas internas (soluciones, ciudades, empresa, privacidad y 404): la letra y el estilo de la portada, el menú del
 * teléfono, las entradas livianas, el formulario corto, el botón de contacto que cede el paso y la medición.
 * Todo funciona sin JS: los enlaces, el menú (`<details>`), las preguntas y el formulario, que va a la agenda.
 */
import './interna.css'
import './bloques.css'
import { leerContacto } from './contacto-valida.js'
import { dockYield } from './dock-cede'
import { avisar, quitarAviso } from './aviso-campo'
import { enviarLead } from './enviar'
import { initMedir, track } from './medir'
import { iniciarClips } from '../v19/clips'
import { iniciarMar } from '../v19/mar'
import { ponerAnio } from '../v19/anio'

const root = document.documentElement
const lang = root.lang.startsWith('en') ? 'en' : 'es'
/** la palabra con que el equipo reconoce el sector (AGENDA, HOTEL, PROYECTO); solo en las páginas de producto */
const palabra = root.dataset.origen
const TX = {
  es: { problema: 'Cuéntanos en una frase qué quieres resolver.', nombre: 'Escribe el nombre de tu empresa.', revisa: 'Revisa los campos marcados.', corto: 'Cuéntanos un poco más (al menos 10 caracteres).', contacto: 'Déjanos un WhatsApp o un correo válido para poder responderte.', red: 'No pudimos registrar tus respuestas; siguen aquí escritas.', wa: 'Envíalas por WhatsApp', ref: 'Tu referencia', hola: 'Hola OCEAN. Quiero una cotización.', resolver: 'Quiero resolver', empresa: 'Empresa' },
  en: { problema: 'Tell us in one sentence what you want to solve.', nombre: 'Enter your company name.', revisa: 'Please check the highlighted fields.', corto: 'Tell us a bit more (at least 10 characters).', contacto: 'Leave a valid phone number or email so we can reply.', red: 'We could not register your answers; they are still here.', wa: 'Send them on WhatsApp', ref: 'Your reference', hola: 'Hi OCEAN. I would like a quote.', resolver: 'I want to solve', empresa: 'Company' },
}[lang]

initMedir()
iniciarMar()
iniciarClips()

// el idioma elegido a mano se recuerda: el middleware no vuelve a redirigir
document.querySelectorAll<HTMLAnchorElement>('[data-lang]').forEach((a) =>
  a.addEventListener('click', () => (document.cookie = `ocean-lang=${a.dataset.lang}; path=/; max-age=31536000; samesite=lax`)),
)

// ---- el menú del teléfono: se cierra al elegir, al tocar afuera o con Escape ----
const menu = document.querySelector<HTMLDetailsElement>('[data-menu]')
if (menu) {
  menu.addEventListener('click', (e) => (e.target as Element).closest('a') && (menu.open = false))
  document.addEventListener('pointerdown', (e) => !menu.contains(e.target as Node) && (menu.open = false))
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return
    menu.open = false
    menu.querySelector('summary')?.focus()
  })
}

// ---- la llamada de ejemplo y la guía: cada una trae lo suyo solo donde está ----
const tel = document.querySelector<HTMLElement>('[data-llamada]')
ponerAnio()
if (tel) void import('./llamada').then((m) => m.initLlamada(tel)).catch(() => undefined)
const guia = document.querySelector<HTMLElement>('[data-guia]')
if (guia) void import('./guia').then((m) => m.initGuia(guia)).catch(() => undefined)

// ---- las entradas: un gesto corto cuando cada bloque llega; quien pide quietud no ve ninguna ----
const con = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(con?.saveData)
// las páginas de producto se quedan quietas: ahí solo se mueve lo que la persona toca
if (!quieto && !palabra && 'IntersectionObserver' in window) {
  const piezas = [...document.querySelectorAll<HTMLElement>('.ln-sec > h2, .ln-sec__cab, .ln-grid > li, .ln-work, .ln-related li, .ln-elegir li, .ln-ciudades li, .ln-caso > *, .ln-tabla tr, .ln-hechos > div, .ln-form, .ln-sea')]
  for (const el of piezas) {
    el.setAttribute('data-pieza', '')
    if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-in')
  }
  root.classList.add('entra')
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (!e.isIntersecting && e.boundingClientRect.bottom > 0) continue
        e.target.classList.add('is-in')
        io.unobserve(e.target)
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  )
  piezas.forEach((el) => io.observe(el))
}

// ---- el botón de contacto: aparece cuando la portada ya pasó, cede el paso al texto y se va donde ya hay contacto ----
const dock = document.querySelector<HTMLElement>('[data-dock-bar]')
if (dock && 'IntersectionObserver' in window) {
  const cerca = new Set<Element>()
  const zonas = document.querySelectorAll('.ln-act, #contacto, .ln-foot')
  const sync = () => {
    dock.classList.toggle('is-away', cerca.size > 0)
    dock.inert = cerca.size > 0 || dock.classList.contains('is-yield')
  }
  const io = new IntersectionObserver((es) => {
    for (const e of es) e.isIntersecting ? cerca.add(e.target) : cerca.delete(e.target)
    sync()
  })
  zonas.forEach((z) => io.observe(z))
  dockYield(dock)
}

// ---- el formulario corto ----
const form = document.querySelector<HTMLFormElement>('[data-lead-corto]')
if (form) {
  const q = <T extends Element = HTMLElement>(s: string) => form.querySelector<T>(s)!
  const contacto = q<HTMLInputElement>('[name="contacto"]')
  const err = q('[data-lead-err]')
  const boton = q<HTMLButtonElement>('button[type="submit"]')
  form.noValidate = true
  q('[data-lead-contact]').hidden = false
  contacto.disabled = false
  contacto.required = true
  const val = (n: string) => (new FormData(form).get(n) as string | null)?.trim() || ''
  type Falta = 'problema' | 'nombre' | 'revisa' | 'corto' | 'contacto'
  const falta = (n: string): '' | Falta => {
    const v = val(n)
    if (n === 'problema') return !v ? 'problema' : v.length > 1000 ? 'revisa' : v.length < 10 ? 'corto' : ''
    if (n === 'empresa') return v.length < 2 ? 'nombre' : v.length > 120 ? 'revisa' : ''
    return leerContacto(v, lang).ok ? '' : 'contacto'
  }
  const CAMPOS = ['problema', 'empresa', 'contacto']
  let empezo = false
  form.addEventListener('input', (e) => {
    if (!empezo) {
      empezo = true
      track('form_start', { formulario: 'interna' })
    }
    const f = (e.target as HTMLElement).closest<HTMLInputElement>('[aria-invalid]')
    if (f && !falta(f.name)) {
      quitarAviso(f)
      if (!form.querySelector('[aria-invalid]')) err.textContent = ''
    }
  })
  let enviando = false
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (enviando) return
    form.querySelectorAll<HTMLInputElement>('[aria-invalid]').forEach(quitarAviso)
    const mal = CAMPOS.map((n) => [n, falta(n)] as const).filter(([, m]) => m)
    if (mal.length) {
      for (const [n, m] of mal) avisar(q<HTMLInputElement>(`[name="${n}"]`), TX[m as Falta])
      q(`[name="${mal[0][0]}"]`).focus()
      err.textContent = TX[mal.length === 1 ? (mal[0][1] as Falta) : 'revisa']
      track('form_error', { motivo: 'campos', campos: mal.map(([n]) => n).join(',') })
      return
    }
    err.textContent = ''
    enviando = boton.disabled = true
    boton.classList.add('is-busy')
    const r = await enviarLead({ problema: val('problema'), empresa: val('empresa'), contacto: val('contacto'), sitio: val('sitio'), intencion: 'quote', servicio: form.dataset.servicio || 'explore' })
    enviando = boton.disabled = false
    boton.classList.remove('is-busy')
    if (!r.ok) {
      // nunca se dice «recibido» sin serlo: lo escrito se queda y se ofrece otra forma de enviarlo
      const a = document.createElement('a')
      a.href = `https://wa.me/573122766853?text=${encodeURIComponent(`${palabra ? `${palabra}. ` : ''}${TX.hola}\n${TX.resolver}: ${val('problema')}\n${TX.empresa}: ${val('empresa')}`)}`
      a.target = '_blank'
      a.rel = 'noopener'
      a.textContent = TX.wa
      err.replaceChildren(TX.red + ' ', a)
      return
    }
    const ref = q('[data-lead-ref]')
    ref.hidden = !r.referencia
    ref.textContent = r.referencia ? `${TX.ref}: ${r.referencia}` : ''
    q('[data-campos]').hidden = true
    q('[data-listo]').hidden = false
    q('.ln-form__h').focus({ preventScroll: true })
    form.scrollIntoView({ block: 'nearest', behavior: quieto ? 'auto' : 'smooth' })
  })
}
