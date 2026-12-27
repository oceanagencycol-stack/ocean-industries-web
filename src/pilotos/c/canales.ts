/**
 * Todos los canales, un solo sistema (10-dic-2026, Juan Diego). Ocho canales en órbita alrededor del símbolo de OCEAN;
 * de cada uno sale un hilo hacia el centro y del centro salen tres hacia el CRM, la agenda y los reportes. Pulsos de
 * luz viajan por los hilos (motion graphics en un solo SVG, un solo bucle de rAF que duerme fuera de vista).
 * Tocar un canal lo elige: su hilo se enciende y la tarjeta cuenta qué entra y qué hace el sistema.
 * Sin tocar nada, el foco pasa solo de canal en canal. Datos de ejemplo.
 */
import { reduced } from '../comun/scroll'
import { LANG } from './i18n'

type Txt = { k: string; in: string; out: string }
const CARDS: Record<'es' | 'en' | 'zh', Record<string, Txt>> = {
  es: {
    wa: { k: 'WhatsApp', in: '«¿Tienen cita para mañana?»', out: 'La IA responde en segundos, ofrece dos horarios y agenda. Queda en el CRM.' },
    call: { k: 'Llamadas', in: 'Suena el teléfono a las 10:40 p. m.', out: 'El agente de voz contesta, entiende y agenda. Tu equipo recibe el resumen.' },
    sms: { k: 'SMS', in: '«Confirmo la visita del jueves.»', out: 'La cita se confirma sola y el técnico recibe la dirección.' },
    mail: { k: 'Correo', in: 'Llega una solicitud de cotización con planos.', out: 'Se clasifica, se arma la cotización en borrador y se avisa al responsable.' },
    meta: { k: 'Instagram y Facebook', in: 'Un comentario: «¿Precio?»', out: 'Respuesta por mensaje privado en el momento, y el contacto entra al CRM.' },
    li: { k: 'LinkedIn', in: 'Un gerente pide información de la empresa.', out: 'Se enriquece la ficha y se propone una reunión en la agenda de ventas.' },
    g: { k: 'Perfil de Google', in: 'Una reseña nueva y una pregunta en el perfil.', out: 'Respuesta sugerida para aprobar con un toque, y alerta si la reseña es baja.' },
    ads: { k: 'Google Ads', in: 'Un cliente llega desde un anuncio.', out: 'Se registra de qué campaña viene y si terminó en cita: el reporte lo muestra.' },
  },
  en: {
    wa: { k: 'WhatsApp', in: '“Do you have an appointment for tomorrow?”', out: 'The AI replies in seconds, offers two slots and books. It lands in the CRM.' },
    call: { k: 'Calls', in: 'The phone rings at 10:40 p.m.', out: 'The voice agent answers, understands and books. Your team gets the summary.' },
    sms: { k: 'SMS', in: '“I confirm Thursday’s visit.”', out: 'The appointment confirms itself and the technician gets the address.' },
    mail: { k: 'Email', in: 'A quote request arrives with drawings.', out: 'It is classified, a draft quote is prepared and the owner is notified.' },
    meta: { k: 'Instagram and Facebook', in: 'A comment: “Price?”', out: 'Instant reply by direct message, and the contact enters the CRM.' },
    li: { k: 'LinkedIn', in: 'A manager asks about the company.', out: 'The record is enriched and a meeting is proposed on the sales calendar.' },
    g: { k: 'Google Business Profile', in: 'A new review and a question on the profile.', out: 'A suggested reply to approve with one tap, and an alert if the rating is low.' },
    ads: { k: 'Google Ads', in: 'A customer comes from an ad.', out: 'The campaign is recorded along with whether it became an appointment: the report shows it.' },
  },
  zh: {
    wa: { k: 'WhatsApp', in: '“明天还能预约吗？”', out: 'AI 几秒内回复，提供两个时段并完成预约，记录进入 CRM。' },
    call: { k: '电话', in: '晚上 10:40 电话响了。', out: '语音助手接听、理解并预约，你的团队收到摘要。' },
    sms: { k: '短信', in: '“我确认周四的上门。”', out: '预约自动确认，技师收到地址。' },
    mail: { k: '邮件', in: '收到一封附带图纸的报价请求。', out: '自动分类，生成报价草稿，并通知负责人。' },
    meta: { k: 'Instagram 和 Facebook', in: '一条评论：“多少钱？”', out: '立即通过私信回复，联系人进入 CRM。' },
    li: { k: 'LinkedIn', in: '一位经理询问公司信息。', out: '完善客户档案，并在销售日历上建议会议。' },
    g: { k: 'Google 商家资料', in: '资料上有一条新评价和一个问题。', out: '给出建议回复，一键批准；评分偏低时提醒。' },
    ads: { k: 'Google Ads', in: '一位客户从广告进入。', out: '记录来自哪个广告系列、是否变成预约，报告里一目了然。' },
  },
}

/** lo que queda guardado en cada salida (CRM, agenda y reportes) después de esa conversación; datos de ejemplo */
const QUEDA: Record<'es' | 'en' | 'zh', Record<string, [string, string, string]>> = {
  es: {
    wa: ['Laura M., contacto nuevo', 'Mañana, 3:00 p. m.', 'Llegó por WhatsApp'],
    call: ['Llamada con resumen', 'Jueves, 9:00 a. m.', 'Fuera de horario'],
    sms: ['Visita confirmada', 'Jueves, 8:00 a. m.', 'Confirmó por SMS'],
    mail: ['Solicitud con planos', 'Revisión hoy, 4:00 p. m.', 'Cotización en borrador'],
    meta: ['Contacto de Instagram', 'Seguimiento mañana', 'Llegó de un comentario'],
    li: ['Ficha de la empresa', 'Reunión propuesta', 'Llegó por LinkedIn'],
    g: ['Reseña y pregunta', 'Seguimiento el lunes', 'Reseñas del mes'],
    ads: ['Contacto y campaña', 'Viernes, 10:00 a. m.', 'Del anuncio a la cita'],
  },
  en: {
    wa: ['Laura M., new contact', 'Tomorrow, 3:00 p.m.', 'Came from WhatsApp'],
    call: ['Call with a summary', 'Thursday, 9:00 a.m.', 'After hours'],
    sms: ['Visit confirmed', 'Thursday, 8:00 a.m.', 'Confirmed by text'],
    mail: ['Request with drawings', 'Review today, 4:00 p.m.', 'Quote in draft'],
    meta: ['Instagram contact', 'Follow-up tomorrow', 'Came from a comment'],
    li: ['Company record', 'Meeting proposed', 'Came from LinkedIn'],
    g: ['Review and question', 'Follow-up on Monday', 'Reviews this month'],
    ads: ['Contact and campaign', 'Friday, 10:00 a.m.', 'From ad to appointment'],
  },
  zh: {
    wa: ['Laura M.，新联系人', '明天下午 3:00', '来自 WhatsApp'],
    call: ['通话与摘要', '周四上午 9:00', '非营业时间来电'],
    sms: ['上门已确认', '周四上午 8:00', '短信确认'],
    mail: ['附图纸的请求', '今天下午 4:00 审核', '报价草稿'],
    meta: ['Instagram 联系人', '明天跟进', '来自评论'],
    li: ['公司档案', '已建议会议', '来自 LinkedIn'],
    g: ['评价与提问', '周一跟进', '本月评价'],
    ads: ['联系人与广告系列', '周五上午 10:00', '从广告到预约'],
  },
}

/** dónde se ve funcionando cada canal: la llamada de Faro o una herramienta del LAB */
const GO: Record<string, string> = { wa: '#demo-wa', call: '#llamada', sms: '#demo-crm', mail: '#demo-quote', meta: '#demo-wa', li: '#demo-crm', g: '#demo-flow', ads: '#demo-crm' }

export function mountCanales(): void {
  const root = document.querySelector<HTMLElement>('[data-hub]')
  if (!root) return
  const hub: HTMLElement = root
  const stage = hub.querySelector<HTMLElement>('.hub__stage')!
  const svg = hub.querySelector<SVGSVGElement>('[data-hub-lines]')!
  const core = hub.querySelector<HTMLElement>('.hub__core')!
  const chs = [...hub.querySelectorAll<HTMLButtonElement>('.hub__ch')]
  const outs = [...hub.querySelectorAll<HTMLElement>('.hub__outs li')]
  const card = { k: hub.querySelector('[data-hub-k]')!, in: hub.querySelector('[data-hub-in]')!, out: hub.querySelector('[data-hub-out]')! }
  const go = hub.querySelector<HTMLAnchorElement>('[data-hub-go]')
  const queda = [...hub.querySelectorAll<HTMLElement>('[data-hub-queda] dd')]
  const C = CARDS[LANG]
  const NS = 'http://www.w3.org/2000/svg'
  let sel = 0

  type Wire = { el: SVGPathElement; ax: number; ay: number; bx: number; by: number; len: number }
  let wires: Wire[] = []
  let outWires: Wire[] = []
  const dots: { w: number; o: boolean; t: number; el: SVGCircleElement }[] = []

  function layout() {
    const r = stage.getBoundingClientRect()
    const W = r.width, H = r.height
    // en el computador el núcleo va a la izquierda y las salidas a la derecha; en el teléfono, las salidas abajo
    if(!W||!H)return
    const wide = W > 640
    stage.classList.toggle('hub--narrow',!wide)
    const cx = W * (wide ? 0.4 : 0.5), cy = H * (wide ? 0.5 : 0.36)
    const R = Math.min(wide ? W * 0.28 : Math.max(0,W / 2 - 43), H * (wide ? 0.39 : 0.26))
    // en un teléfono angosto la órbita se estira hacia arriba y hacia abajo: en redondo, un canal tapaba el nombre del otro
    const Ry = wide ? R : Math.max(R, Math.min(H * 0.28, R * 1.45))
    // los canales ocupan la órbita menos el hueco por donde salen los hilos hacia el CRM, la agenda y los reportes
    const gap = wide ? 0 : Math.PI / 2, half = (wide ? 62 : 48) * (Math.PI / 180)
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
    svg.innerHTML = ''
    core.style.left = `${cx}px`
    core.style.top = `${cy}px`
    wires = chs.map((b, i) => {
      const a = gap + half + (i / (chs.length - 1)) * (Math.PI * 2 - half * 2)
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * Ry
      b.style.left = `${x}px`
      b.style.top = `${y}px`
      // el hilo se curva un poco hacia el centro (como un cable que cuelga)
      const mx = (x + cx) / 2 + Math.sin(a) * R * 0.12, my = (y + cy) / 2 - Math.cos(a) * R * 0.12
      const el = document.createElementNS(NS, 'path')
      el.setAttribute('d', `M${x} ${y} Q${mx} ${my} ${cx} ${cy}`)
      el.setAttribute('class', 'hub__w')
      svg.appendChild(el)
      return { el, ax: x, ay: y, bx: cx, by: cy, len: el.getTotalLength() }
    })
    // las salidas: en el computador a la derecha, en el teléfono abajo
    const orect = (li: HTMLElement) => {
      const q = li.getBoundingClientRect()
      return W > 640 ? { x: q.left - r.left, y: q.top - r.top + q.height / 2 } : { x: q.left - r.left + q.width / 2, y: q.top - r.top }
    }
    outWires = outs.map((li) => {
      const p = orect(li)
      const el = document.createElementNS(NS, 'path')
      const d = W > 640 ? `M${cx} ${cy} C${cx + R * 0.6} ${cy} ${p.x - 60} ${p.y} ${p.x} ${p.y}` : `M${cx} ${cy} C${cx} ${cy + R * 0.5} ${p.x} ${p.y - 50} ${p.x} ${p.y}`
      el.setAttribute('d', d)
      el.setAttribute('class', 'hub__w hub__w--out')
      svg.appendChild(el)
      return { el, ax: cx, ay: cy, bx: p.x, by: p.y, len: el.getTotalLength() }
    })
    dots.length = 0
    if (reduced) { paintSel(); return }
    for (let i = 0; i < 14; i++) {
      const el = document.createElementNS(NS, 'circle')
      el.setAttribute('r', '3')
      el.setAttribute('class', 'hub__dot')
      svg.appendChild(el)
      dots.push({ w: i % chs.length, o: false, t: Math.random(), el })
    }
    paintSel()
  }

  function paintSel() {
    chs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === sel)))
    wires.forEach((w, i) => w.el.classList.toggle('is-on', i === sel))
    const k = chs[sel].dataset.ch!
    const c = C[k]
    hub.dataset.sel = k
    card.k.textContent = c.k
    card.in.textContent = c.in
    card.out.textContent = c.out
    queda.forEach((dd, i) => (dd.textContent = QUEDA[LANG][k][i]))
    go?.setAttribute('href', GO[k])
    hub.querySelector('.hub__card')!.classList.remove('is-new')
    void (hub.querySelector('.hub__card') as HTMLElement).offsetWidth
    hub.querySelector('.hub__card')!.classList.add('is-new')
  }

  chs.forEach((b, i) =>
    b.addEventListener('click', () => {
      sel = i
      paintSel()
      // un pulso sale ya del canal elegido
      const d = dots.find((x) => !x.o) || dots[0]
      if (d) Object.assign(d, { w: i, o: false, t: 0 })
    }),
  )

  let raf = 0, last = 0, inView = false
  function frame(now: number) {
    raf = 0
    const dt = Math.min(0.05, (now - (last || now)) / 1000)
    last = now
    for (const d of dots) {
      const w = d.o ? outWires[d.w % outWires.length] : wires[d.w]
      if (!w) continue
      d.t += dt * (d.o ? 0.55 : 0.42) * (d.w === sel && !d.o ? 1.6 : 1)
      if (d.t >= 1) {
        if (!d.o) {
          // llegó al centro: el núcleo late y el pulso sigue hacia una salida
          core.classList.remove('is-beat')
          void core.offsetWidth
          core.classList.add('is-beat')
          Object.assign(d, { o: true, t: 0, w: Math.floor(Math.random() * outWires.length) })
          outs[d.w]?.classList.add('is-hit')
          setTimeout(() => outs.forEach((o) => o.classList.remove('is-hit')), 500)
        } else {
          Object.assign(d, { o: false, t: 0, w: Math.random() < 0.45 ? sel : Math.floor(Math.random() * chs.length) })
        }
        continue
      }
      const p = w.el.getPointAtLength(w.len * d.t)
      d.el.setAttribute('cx', p.x.toFixed(1))
      d.el.setAttribute('cy', p.y.toFixed(1))
      d.el.setAttribute('opacity', String(Math.min(1, d.t * 6, (1 - d.t) * 6)))
      d.el.classList.toggle('is-sel', !d.o && d.w === sel)
    }
    if (inView) raf = requestAnimationFrame(frame)
  }
  const io = new IntersectionObserver((es) => {
    inView = es.some((e) => e.isIntersecting)
    if (inView && !raf && !reduced) {
      last = 0
      raf = requestAnimationFrame(frame)
    }
  })
  io.observe(hub)
  let rt = 0
  addEventListener('resize', () => {
    clearTimeout(rt)
    rt = window.setTimeout(layout, 150)
  })
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stage)
  document.fonts?.ready.then(layout)
  layout()
}
