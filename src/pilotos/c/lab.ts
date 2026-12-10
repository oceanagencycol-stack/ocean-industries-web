/**
 * OCEAN LAB: cuatro herramientas vivas con datos de ejemplo, sin red.
 *   chat  → el agente de WhatsApp (guion con intención por palabras clave; respuestas rápidas o texto libre)
 *   crm   → el tablero de clientes (arrastrar con puntero o mover con flechas; totales y automatización)
 *   quote → el cotizador (el total se recalcula y cuenta hasta su nuevo valor)
 *   doc   → el documento que se arma campo a campo (y se imprime / guarda en PDF)
 * Cada pieza se coloca sobre la hoja al entrar en vista (se posa: gira, baja y su sombra se asienta).
 */
import { reduced } from '../comun/scroll'

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)]
const CAL = 'https://cal.com/ocean-industries-2e5al7/agenda-demo-gratuita'
/** el siguiente paso, dentro de la pieza: la demo termina en la agenda */
const nextLink = (txt: string) => `<a class="lab__go" href="${CAL}" target="_blank" rel="noopener" data-contact>${txt} <span aria-hidden="true">→</span></a>`
const wait = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms))

export function mountLab(): void {
  // las piezas se posan sobre la hoja al entrar
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-placed')
          io.unobserve(e.target)
        }
      }),
    { rootMargin: '0px 0px -18% 0px' },
  )
  $$('.bench').forEach((b) => io.observe(b))
  chat()
  crm()
  quote()
  doc()
}

// ======================= 1 · el agente de WhatsApp =======================
type Step = { ai: string[]; quick?: string[]; done?: string }
const FLOW: Record<string, Step> = {
  start: { ai: [], quick: ['Quiero reservar', '¿Tienen traslado del aeropuerto?', 'Hablar con una persona'] },
  reservar: { ai: ['Con gusto. ¿Para qué fechas y cuántas personas?'], quick: ['Del 12 al 14 de enero, 2 personas', 'Este fin de semana, 3 personas'] },
  fechas: {
    ai: ['Tengo disponibilidad. Dos opciones para esas fechas:', 'Vista al mar, con desayuno · o · Suite con balcón y bañera. ¿Cuál prefieres?'],
    quick: ['Vista al mar', 'Suite con balcón'],
  },
  habitacion: { ai: ['Perfecto. ¿A nombre de quién la aparto?'], quick: ['Laura Méndez', 'Andrés Ruiz'] },
  nombre: { ai: ['Listo, {n}. La dejé apartada y te envié el enlace para confirmarla. Recepción ya está al tanto.'], done: 'Reserva apartada · {h} · aviso a recepción' },
  traslado: { ai: ['Sí. Lo agendo con tu vuelo. ¿A qué hora aterrizas en Cartagena?'], quick: ['A las 9:15 p. m.', 'Al mediodía'] },
  hora: { ai: ['Hecho: el conductor te espera 25 minutos después del aterrizaje, en llegadas nacionales. Te escribo cuando salga hacia el aeropuerto.'], done: 'Traslado agendado · llegadas nacionales' },
  persona: { ai: ['Te paso con recepción ahora mismo. Ya les dejé el resumen de tu conversación para que no tengas que repetir nada.'], done: 'Conversación entregada a recepción con su resumen' },
  nose: { ai: ['Puedo ayudarte a reservar, a agendar un traslado o pasarte con recepción. ¿Qué prefieres?'], quick: ['Quiero reservar', '¿Tienen traslado del aeropuerto?', 'Hablar con una persona'] },
}

function chat() {
  const root = document.querySelector<HTMLElement>('[data-chat]')
  if (!root) return
  const log = $('[data-chat-log]', root)
  const quick = $('[data-chat-quick]', root)
  const form = $<HTMLFormElement>('[data-chat-form]', root)
  const input = $<HTMLInputElement>('[data-chat-input]', root)
  const state = $('[data-chat-state]', root)
  let at = 'start'
  let busy = false
  let name = ''
  let room = ''

  const add = (cls: string, txt: string) => {
    const li = document.createElement('li')
    li.className = `msg ${cls}`
    li.textContent = txt
    log.append(li)
    log.scrollTo({ top: log.scrollHeight, behavior: reduced ? 'auto' : 'smooth' })
    return li
  }
  function chips(list: string[] = []) {
    quick.replaceChildren(
      ...list.map((q) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.textContent = q
        b.addEventListener('click', () => say(q))
        return b
      }),
    )
  }
  function intent(t: string): string {
    const s = t.toLowerCase()
    if (at === 'reservar' && /\d|fin de semana|enero|febrero|marzo|personas?/.test(s)) return 'fechas'
    if (at === 'fechas') return 'habitacion'
    if (at === 'habitacion') return 'nombre'
    if (at === 'traslado') return 'hora'
    if (/reserv|habitaci|noche|cuarto|disponib/.test(s)) return 'reservar'
    if (/traslad|aeropuerto|vuelo|recoger|aterriz/.test(s)) return 'traslado'
    if (/persona|humano|recepci|alguien|llamar/.test(s)) return 'persona'
    return 'nose'
  }
  async function say(text: string) {
    if (busy || !text.trim()) return
    busy = true
    chips()
    add('msg--me', text.trim())
    const next = intent(text)
    if (at === 'fechas') room = /suite/i.test(text) ? 'Suite con balcón' : 'Vista al mar'
    if (at === 'habitacion') name = text.trim().split(/\s+/).slice(0, 2).join(' ')
    at = next
    const step = FLOW[next]
    for (const line of step.ai) {
      state.textContent = 'escribiendo…'
      const t = add('msg--ai msg--typing', '')
      t.innerHTML = '<i></i><i></i><i></i>'
      await wait(650 + Math.min(900, line.length * 12))
      t.classList.remove('msg--typing')
      t.textContent = line.replace('{n}', name || 'listo')
      state.textContent = 'Asistente de IA · en línea'
    }
    if (step.done) {
      await wait(350)
      const d = add('msg--ok', step.done.replace('{h}', room || 'habitación'))
      requestAnimationFrame(() => d.classList.add('is-lit'))
      root!.classList.add('is-done')
      await wait(500)
      const go = document.createElement('li')
      go.className = 'msg msg--go'
      go.innerHTML = nextLink('Quiero un agente así para mi negocio')
      log.append(go)
      log.scrollTo({ top: log.scrollHeight, behavior: reduced ? 'auto' : 'smooth' })
    }
    chips(step.quick)
    busy = false
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const v = input.value
    input.value = ''
    say(v)
  })
  $('[data-chat-reset]', root).addEventListener('click', () => {
    at = 'start'
    name = room = ''
    busy = false
    root.classList.remove('is-done')
    log.replaceChildren()
    add('msg--ai', 'Hola, soy el asistente del Hotel Casa Marea. ¿En qué te ayudo?')
    chips(FLOW.start.quick)
  })
  chips(FLOW.start.quick)
}

// ======================= 2 · el tablero de clientes =======================
const STAGES = ['Nuevo', 'Contactado', 'Propuesta', 'Ganado']
const LEADS = [
  { n: 'Frío Andino', d: 'HVAC · Miami', v: 4800, s: 0 },
  { n: 'Hotel Bahía Azul', d: 'Hotel · Cartagena', v: 3200, s: 0 },
  { n: 'Distribuidora Ceiba', d: 'Distribución · Cali', v: 6500, s: 1 },
  { n: 'Techos del Sur', d: 'Contratista · Miami', v: 5200, s: 1 },
  { n: 'Posada Los Almendros', d: 'Hotel · Cartagena', v: 2900, s: 2 },
  { n: 'Grupo Mangle', d: 'Constructora · Cartagena', v: 9100, s: 2 },
]
const usd = (v: number) => `US$ ${v.toLocaleString('es-CO')}`

function crm() {
  const root = document.querySelector<HTMLElement>('[data-crm]')
  if (!root) return
  const colsEl = $('[data-crm-cols]', root)
  const logEl = $('[data-crm-log]', root)
  const data = LEADS.map((l, i) => ({ ...l, id: i }))
  const cols = STAGES.map((name, s) => {
    const col = document.createElement('section')
    col.className = 'crm__col'
    col.dataset.s = String(s)
    col.innerHTML = `<header><h4>${name}</h4><span class="crm__sum" data-sum></span></header><ol class="crm__list" aria-label="${name}"></ol>`
    colsEl.append(col)
    return col
  })
  const cards = data.map((l) => {
    const li = document.createElement('li')
    li.className = 'crm__card'
    li.tabIndex = 0
    li.dataset.id = String(l.id)
    li.innerHTML = `<b>${l.n}</b><span>${l.d}</span><em>${usd(l.v)}</em>`
    li.setAttribute('aria-roledescription', 'tarjeta movible')
    li.setAttribute('aria-describedby', 'crm-help')
    return li
  })
  const help = document.createElement('p')
  help.id = 'crm-help'
  help.className = 'sr'
  help.textContent = 'Usa las flechas izquierda y derecha para cambiar de etapa.'
  root.append(help)

  function render(moved?: number) {
    cols.forEach((col, s) => {
      const list = $('.crm__list', col)
      const mine = data.filter((d) => d.s === s)
      list.replaceChildren(...mine.map((d) => cards[d.id]))
      $('[data-sum]', col).textContent = mine.length ? `${mine.length} · ${usd(mine.reduce((a, d) => a + d.v, 0))}` : '—'
    })
    if (moved !== undefined) {
      const d = data[moved]
      const c = cards[moved]
      c.classList.remove('is-moved')
      void c.offsetWidth
      c.classList.add('is-moved')
      if (d.s === 3) {
        logEl.innerHTML = `<b>${d.n}</b> pasó a Ganado → <span class="crm__auto">se creó el proyecto, se envió la factura de anticipo y se avisó al equipo.</span> ${nextLink('Quiero esto con mis clientes')}`
        logEl.classList.add('is-lit')
      } else {
        logEl.textContent = `${d.n} → ${STAGES[d.s]}. ${d.s === 2 ? 'Se programó el seguimiento en 3 días.' : d.s === 1 ? 'Se envió el mensaje de bienvenida.' : ''}`
        logEl.classList.remove('is-lit')
      }
    }
  }
  render()

  function move(id: number, s: number) {
    const d = data[id]
    const ns = Math.max(0, Math.min(3, s))
    if (ns === d.s) return
    d.s = ns
    render(id)
  }
  // teclado
  root.addEventListener('keydown', (e) => {
    const c = (e.target as HTMLElement).closest<HTMLElement>('.crm__card')
    if (!c || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
    e.preventDefault()
    const id = +c.dataset.id!
    move(id, data[id].s + (e.key === 'ArrowRight' ? 1 : -1))
    cards[id].focus()
  })
  // arrastrar (ratón y táctil): la tarjeta se levanta y sigue al dedo; al soltar cae en la columna de abajo
  let drag: { id: number; el: HTMLElement; ghost: HTMLElement; dx: number; dy: number; x: number; y: number; started: boolean } | null = null
  root.addEventListener('pointerdown', (e) => {
    const c = (e.target as HTMLElement).closest<HTMLElement>('.crm__card')
    if (!c || e.button > 0) return
    const r = c.getBoundingClientRect()
    drag = { id: +c.dataset.id!, el: c, ghost: c, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, started: false }
    c.setPointerCapture(e.pointerId)
  })
  root.addEventListener('pointermove', (e) => {
    if (!drag) return
    if (!drag.started) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return
      drag.started = true
      const g = drag.el.cloneNode(true) as HTMLElement
      g.classList.add('crm__ghost')
      g.style.width = `${drag.el.offsetWidth}px`
      document.body.append(g)
      drag.ghost = g
      drag.el.classList.add('is-lifted')
      root.classList.add('is-dragging')
    }
    drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px) rotate(-3deg)`
    const over = cols.find((col) => {
      const r = col.getBoundingClientRect()
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 30 && e.clientY <= r.bottom + 30
    })
    cols.forEach((col) => col.classList.toggle('is-over', col === over))
  })
  const drop = (e: PointerEvent) => {
    if (!drag) return
    const d = drag
    drag = null
    root.classList.remove('is-dragging')
    if (!d.started) return
    const over = cols.find((c) => c.classList.contains('is-over'))
    cols.forEach((c) => c.classList.remove('is-over'))
    d.ghost.remove()
    d.el.classList.remove('is-lifted')
    if (over) move(d.id, +over.dataset.s!)
    void e
  }
  root.addEventListener('pointerup', drop)
  root.addEventListener('pointercancel', drop)
}

// ======================= 3 · el cotizador =======================
const RATES: Record<string, { base: number; per: number; mat: number[]; days: number; label: string }> = {
  techo: { base: 1800, per: 6.2, mat: [1, 1.22, 1.48], days: 6, label: 'Techo' },
  pintura: { base: 900, per: 2.4, mat: [1, 1.18, 1.35], days: 4, label: 'Pintura exterior' },
  garaje: { base: 1400, per: 1.1, mat: [1, 1.3, 1.62], days: 2, label: 'Puerta de garaje' },
}
function quote() {
  const f = document.querySelector<HTMLFormElement>('[data-quote]')
  if (!f) return
  const out = $('[data-q-total]', f)
  const rows = $('[data-q-rows]', f)
  const days = $('[data-q-days]', f)
  const area = $('[data-q-area]', f)
  let shown = 0
  let target = 0
  let raf = 0
  function calc() {
    const fd = new FormData(f!)
    const job = RATES[fd.get('job') as string]
    const a = +(fd.get('area') as string)
    const m = +(fd.get('mat') as string)
    const rush = fd.get('rush') === 'on'
    area.textContent = a.toLocaleString('es-CO')
    const sizeA = job === RATES.garaje ? Math.min(a, 600) : a
    const mat = Math.round((job.base * 0.45 + sizeA * job.per * 0.55) * job.mat[m])
    const lab = Math.round((job.base * 0.55 + sizeA * job.per * 0.45) * (rush ? 1.18 : 1))
    const permit = m === 2 ? 650 : 380
    target = mat + lab + permit
    rows.innerHTML =
      `<li><span>Materiales</span><b>${usd(mat)}</b></li>` +
      `<li><span>Mano de obra${rush ? ' · urgente' : ''}</span><b>${usd(lab)}</b></li>` +
      `<li><span>Permiso${m === 2 ? ' · Miami-Dade, huracán' : ''}</span><b>${usd(permit)}</b></li>`
    const d = Math.max(1, Math.round(job.days * (0.6 + sizeA / 3000) * (rush ? 0.75 : 1)))
    days.innerHTML = `${job.label}: ${d} ${d === 1 ? 'día' : 'días'} de obra${rush ? ', empieza esta semana' : ''}. ${nextLink('Quiero un cotizador con mis precios')}`
    cancelAnimationFrame(raf)
    const from = shown, t0 = performance.now()
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / (reduced ? 1 : 520))
      shown = Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3)))
      out.textContent = usd(shown)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    tick()
    out.classList.remove('is-bump')
    void out.offsetWidth
    out.classList.add('is-bump')
  }
  f.addEventListener('input', calc)
  f.addEventListener('submit', (e) => e.preventDefault())
  calc()
}

// ======================= 4 · el documento =======================
function doc() {
  const root = document.querySelector<HTMLElement>('[data-doc]')
  if (!root) return
  const form = $<HTMLFormElement>('[data-doc-form]', root)
  const sheet = $('[data-doc-sheet]', root)
  const F = (k: string) => $(`[data-f="${k}"]`, sheet)
  const ph: Record<string, string> = { cliente: 'tu cliente', ciudad: 'Ciudad', proyecto: 'El nombre del proyecto aparece aquí.' }
  const now = new Date()
  F('fecha').textContent = now.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
  const flash = (el: HTMLElement) => {
    el.classList.remove('is-flash')
    void el.offsetWidth
    el.classList.add('is-flash')
  }
  function sync(changed?: string) {
    const fd = new FormData(form)
    for (const k of ['cliente', 'ciudad', 'proyecto']) {
      const v = (fd.get(k) as string).trim()
      const el = F(k)
      el.textContent = v || ph[k]
      el.classList.toggle('f-empty', !v)
      if (changed === k) flash(el)
    }
    const alc = fd.getAll('alc') as string[]
    F('alc').replaceChildren(...alc.map((a) => Object.assign(document.createElement('li'), { textContent: a })))
    if (changed === 'alc') flash(F('alc'))
    const w = +(fd.get('semanas') as string)
    const end = new Date(now.getTime() + w * 7 * 864e5)
    F('cal').textContent = `${w} semanas: arranque esta semana, entrega el ${end.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}. Una demostración funcionando al final de cada semana.`
    if (changed === 'semanas') flash(F('cal'))
  }
  form.addEventListener('input', (e) => sync((e.target as HTMLInputElement).name))
  sync()
  // armarla sola: escribe los campos como lo haría una persona
  let auto = false
  $('[data-doc-auto]', root).addEventListener('click', async () => {
    if (auto) return
    auto = true
    const fill: [string, string][] = [
      ['cliente', 'Hotel Bahía Azul'],
      ['ciudad', 'Cartagena'],
      ['proyecto', 'Recepción con IA para reservas y traslados'],
    ]
    for (const [k, v] of fill) {
      const inp = $<HTMLInputElement>(`[name="${k}"]`, form)
      inp.value = ''
      inp.focus({ preventScroll: true })
      for (const ch of v) {
        inp.value += ch
        sync(k)
        await wait(28)
      }
      await wait(180)
    }
    for (const cb of $$<HTMLInputElement>('[name="alc"]', form)) {
      if (!cb.checked) {
        cb.checked = true
        sync('alc')
        await wait(320)
      }
    }
    ;($<HTMLInputElement>('[data-doc-auto]', root) as HTMLElement).blur()
    sheet.classList.add('is-ready')
    auto = false
    if (!root.querySelector('.lab__go')) {
      const p = document.createElement('p')
      p.className = 'docgen__go'
      p.innerHTML = nextLink('Quiero mis documentos así')
      form.append(p)
    }
  })
  $('[data-doc-print]', root).addEventListener('click', () => {
    document.documentElement.classList.add('print-doc')
    window.print()
    setTimeout(() => document.documentElement.classList.remove('print-doc'), 500)
  })
}
