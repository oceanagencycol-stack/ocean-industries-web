/**
 * OCEAN LAB · 05 · la automatización que trabaja sola (10-dic-2026, pedido de Juan Diego: «mini software interactivos»).
 * Un mensaje entra y un rayo de luz lo lleva por cada paso del flujo: lo entiende la IA, se registra, se agenda y se
 * avisa. El interruptor «Una persona aprueba» inserta un paso humano (el único clic del equipo). Datos y tiempos de
 * ejemplo, sin red. Gramática de color: persona = tinta, IA = azul OCEAN, sistema = mar, resultado = amanecer.
 */
import { reduced } from '../comun/scroll'
import { LANG, LOCALE } from './i18n'

type Who = 'in' | 'ai' | 'sys' | 'human' | 'out'
type Step = { who: Who; h: string; d: string; ms: number }
type Case = { label: string; msg: string; steps: Step[]; human: Step }

const T = {
  es: {
    run: 'Ejecutar',
    again: 'Ejecutar de nuevo',
    running: 'Corriendo…',
    waiting: 'Esperando tu aprobación',
    approve: 'Aprobar',
    sec: 's',
    who: { in: 'Entra', ai: 'IA', sys: 'Sistema', human: 'Persona', out: 'Resultado' },
    cases: [
      {
        label: 'Cotizar un techo',
        msg: '«Hola, necesito cotizar el techo de mi casa en Kendall, es urgente.»',
        steps: [
          { who: 'in', h: 'Llega por WhatsApp', d: 'Cliente nuevo · 7:42 p. m.', ms: 500 },
          { who: 'ai', h: 'La IA lo entiende', d: 'Intención: cotización de techo · prioridad alta · Kendall, FL', ms: 1100 },
          { who: 'sys', h: 'Se registra en el CRM', d: 'Ficha creada · etapa «Nuevo» · responsable: ventas', ms: 700 },
          { who: 'sys', h: 'Se agenda la visita', d: 'Mañana, 9:00 a. m. · primer cupo libre del técnico', ms: 900 },
          { who: 'out', h: 'Cliente y equipo, avisados', d: 'Confirmación al cliente · aviso al técnico con la dirección', ms: 600 },
        ],
        human: { who: 'human', h: 'El gerente aprueba la visita', d: 'Un toque desde el teléfono', ms: 0 },
      },
      {
        label: 'Reservar en el hotel',
        msg: '«¿Tienen habitación para el sábado? Somos dos.»',
        steps: [
          { who: 'in', h: 'Llega por WhatsApp', d: 'Huésped nuevo · 11:08 p. m.', ms: 500 },
          { who: 'ai', h: 'La IA lo entiende', d: 'Intención: reserva · 1 noche · 2 personas', ms: 1000 },
          { who: 'sys', h: 'Revisa la disponibilidad', d: '3 habitaciones libres · tarifa del fin de semana', ms: 800 },
          { who: 'sys', h: 'Aparta la habitación', d: 'Vista al mar · enlace de pago enviado', ms: 700 },
          { who: 'out', h: 'Recepción, al tanto', d: 'Resumen en el tablero de recepción para el turno de la mañana', ms: 600 },
        ],
        human: { who: 'human', h: 'Recepción confirma la tarifa', d: 'Un toque desde el tablero', ms: 0 },
      },
      {
        label: 'Seguir un pedido',
        msg: '«¿Dónde va mi pedido 4471? Lo necesito el viernes.»',
        steps: [
          { who: 'in', h: 'Llega por correo', d: 'Cliente de la distribuidora · 8:15 a. m.', ms: 500 },
          { who: 'ai', h: 'La IA lo entiende', d: 'Intención: estado de pedido · N.º 4471 · fecha límite viernes', ms: 900 },
          { who: 'sys', h: 'Consulta el inventario y la ruta', d: 'En bodega · sale en la ruta del jueves', ms: 1000 },
          { who: 'sys', h: 'Reserva el despacho', d: 'Ruta del jueves · llega el viernes antes del mediodía', ms: 700 },
          { who: 'out', h: 'Cliente tranquilo', d: 'Respuesta con la fecha de entrega y el número de guía', ms: 600 },
        ],
        human: { who: 'human', h: 'Logística aprueba el despacho', d: 'Un toque desde el tablero', ms: 0 },
      },
    ] as Case[],
  },
  en: {
    run: 'Run',
    again: 'Run again',
    running: 'Running…',
    waiting: 'Waiting for your approval',
    approve: 'Approve',
    sec: 's',
    who: { in: 'In', ai: 'AI', sys: 'System', human: 'Person', out: 'Result' },
    cases: [
      {
        label: 'Roof quote',
        msg: '“Hi, I need a quote for my roof in Kendall, it’s urgent.”',
        steps: [
          { who: 'in', h: 'Arrives on WhatsApp', d: 'New customer · 7:42 p.m.', ms: 500 },
          { who: 'ai', h: 'The AI understands it', d: 'Intent: roof quote · high priority · Kendall, FL', ms: 1100 },
          { who: 'sys', h: 'Logged in the CRM', d: 'Record created · stage “New” · owner: sales', ms: 700 },
          { who: 'sys', h: 'The visit is scheduled', d: 'Tomorrow, 9:00 a.m. · the technician’s first open slot', ms: 900 },
          { who: 'out', h: 'Customer and team notified', d: 'Confirmation to the customer · address sent to the technician', ms: 600 },
        ],
        human: { who: 'human', h: 'The manager approves the visit', d: 'One tap from the phone', ms: 0 },
      },
      {
        label: 'Hotel booking',
        msg: '“Do you have a room for Saturday? Two of us.”',
        steps: [
          { who: 'in', h: 'Arrives on WhatsApp', d: 'New guest · 11:08 p.m.', ms: 500 },
          { who: 'ai', h: 'The AI understands it', d: 'Intent: booking · 1 night · 2 guests', ms: 1000 },
          { who: 'sys', h: 'Checks availability', d: '3 rooms free · weekend rate', ms: 800 },
          { who: 'sys', h: 'Holds the room', d: 'Ocean view · payment link sent', ms: 700 },
          { who: 'out', h: 'Front desk in the loop', d: 'Summary on the front-desk board for the morning shift', ms: 600 },
        ],
        human: { who: 'human', h: 'The front desk confirms the rate', d: 'One tap from the board', ms: 0 },
      },
      {
        label: 'Track an order',
        msg: '“Where is my order 4471? I need it by Friday.”',
        steps: [
          { who: 'in', h: 'Arrives by email', d: 'Distributor customer · 8:15 a.m.', ms: 500 },
          { who: 'ai', h: 'The AI understands it', d: 'Intent: order status · No. 4471 · deadline Friday', ms: 900 },
          { who: 'sys', h: 'Checks stock and routes', d: 'In the warehouse · leaves on Thursday’s route', ms: 1000 },
          { who: 'sys', h: 'Books the dispatch', d: 'Thursday route · arrives Friday before noon', ms: 700 },
          { who: 'out', h: 'A calm customer', d: 'Reply with the delivery date and tracking number', ms: 600 },
        ],
        human: { who: 'human', h: 'Logistics approves the dispatch', d: 'One tap from the board', ms: 0 },
      },
    ] as Case[],
  },
  zh: {
    run: '运行',
    again: '再运行一次',
    running: '运行中…',
    waiting: '等待你的批准',
    approve: '批准',
    sec: '秒',
    who: { in: '进入', ai: 'AI', sys: '系统', human: '人工', out: '结果' },
    cases: [
      {
        label: '屋顶报价',
        msg: '“你好，我需要为我在 Kendall 的房子屋顶报价，很急。”',
        steps: [
          { who: 'in', h: '通过 WhatsApp 进入', d: '新客户 · 晚上 7:42', ms: 500 },
          { who: 'ai', h: 'AI 理解了需求', d: '意图：屋顶报价 · 高优先级 · Kendall, FL', ms: 1100 },
          { who: 'sys', h: '录入 CRM', d: '已建档 · 阶段「新客户」 · 负责人：销售', ms: 700 },
          { who: 'sys', h: '安排上门', d: '明天上午 9:00 · 技师最早的空档', ms: 900 },
          { who: 'out', h: '客户和团队都已收到通知', d: '向客户确认 · 把地址发给技师', ms: 600 },
        ],
        human: { who: 'human', h: '经理批准上门', d: '在手机上点一下', ms: 0 },
      },
      {
        label: '酒店预订',
        msg: '“周六还有房间吗？我们两个人。”',
        steps: [
          { who: 'in', h: '通过 WhatsApp 进入', d: '新客人 · 晚上 11:08', ms: 500 },
          { who: 'ai', h: 'AI 理解了需求', d: '意图：预订 · 1 晚 · 2 人', ms: 1000 },
          { who: 'sys', h: '查询空房', d: '3 间空房 · 周末价格', ms: 800 },
          { who: 'sys', h: '保留房间', d: '海景房 · 已发送付款链接', ms: 700 },
          { who: 'out', h: '前台已知晓', d: '摘要已放到前台看板，供早班查看', ms: 600 },
        ],
        human: { who: 'human', h: '前台确认价格', d: '在看板上点一下', ms: 0 },
      },
      {
        label: '查询订单',
        msg: '“我的 4471 号订单到哪了？周五前需要。”',
        steps: [
          { who: 'in', h: '通过邮件进入', d: '经销客户 · 上午 8:15', ms: 500 },
          { who: 'ai', h: 'AI 理解了需求', d: '意图：订单状态 · 4471 号 · 截止周五', ms: 900 },
          { who: 'sys', h: '查询库存和路线', d: '在仓库 · 周四的路线发货', ms: 1000 },
          { who: 'sys', h: '预订发货', d: '周四路线 · 周五中午前送达', ms: 700 },
          { who: 'out', h: '客户放心了', d: '回复送达日期和运单号', ms: 600 },
        ],
        human: { who: 'human', h: '物流批准发货', d: '在看板上点一下', ms: 0 },
      },
    ] as Case[],
  },
}[LANG]

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, reduced ? 0 : ms))
const fmt = (ms: number) => `${(ms / 1000).toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${T.sec}`

export function mountFlow(): void {
  const found = document.querySelector<HTMLElement>('[data-flow]')
  if (!found) return
  const root: HTMLElement = found
  const pick = root.querySelector<HTMLElement>('[data-flow-pick]')!
  const list = root.querySelector<HTMLOListElement>('[data-flow-steps]')!
  const human = root.querySelector<HTMLInputElement>('[data-flow-human]')!
  const run = root.querySelector<HTMLButtonElement>('[data-flow-run]')!
  const time = root.querySelector<HTMLElement>('[data-flow-time]')!
  const clicks = root.querySelector<HTMLElement>('[data-flow-clicks]')!
  let ci = 0
  let gen = 0 // cada corrida tiene su número: una corrida vieja se detiene sola si empieza otra
  let busy = false

  T.cases.forEach((c, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.setAttribute('role', 'radio')
    b.setAttribute('aria-checked', String(i === 0))
    b.textContent = c.label
    b.addEventListener('click', () => {
      ci = i
      pick.querySelectorAll('button').forEach((x, k) => x.setAttribute('aria-checked', String(k === i)))
      draw()
      go()
    })
    pick.appendChild(b)
  })
  human.addEventListener('change', () => {
    draw()
    go()
  })

  const steps = (): Step[] => {
    const c = T.cases[ci]
    const s = [...c.steps]
    if (human.checked) s.splice(s.length - 1, 0, c.human)
    return s
  }

  function draw() {
    gen++
    busy = false
    const c = T.cases[ci]
    list.innerHTML =
      `<li class="fs fs--msg" data-who="in"><p class="fs__msg">${c.msg}</p></li>` +
      steps()
        .map(
          (s, i) =>
            `<li class="fs" data-who="${s.who}" style="--i:${i}"><span class="fs__dot" aria-hidden="true"></span>` +
            `<span class="fs__who">${T.who[s.who]}</span><p class="fs__h">${s.h}</p><p class="fs__d">${s.d}</p>` +
            (s.who === 'human' ? `<button type="button" class="fs__ok" data-flow-ok hidden>${T.approve}</button>` : '') +
            `<span class="fs__t" aria-hidden="true"></span></li>`,
        )
        .join('')
    time.textContent = fmt(0)
    clicks.textContent = '0'
    run.querySelector('span')!.textContent = T.run
    run.disabled = false
    root.classList.remove('is-done', 'is-running')
    root.style.setProperty('--prog', '0')
  }

  async function go() {
    if (busy) draw()
    const my = ++gen
    busy = true
    root.classList.add('is-running')
    root.classList.remove('is-done')
    run.disabled = true
    run.querySelector('span')!.textContent = T.running
    const items = [...list.querySelectorAll<HTMLLIElement>('.fs:not(.fs--msg)')]
    const ss = steps()
    let total = 0
    let nclick = 0
    list.querySelector('.fs--msg')!.classList.add('is-on')
    for (let i = 0; i < items.length; i++) {
      if (my !== gen) return
      const li = items[i]
      const s = ss[i]
      li.classList.add('is-live')
      root.style.setProperty('--prog', String((i + 0.5) / items.length))
      if (s.who === 'human') {
        // el único paso que espera a una persona: el botón se enciende y el reloj se detiene
        const ok = li.querySelector<HTMLButtonElement>('[data-flow-ok]')!
        ok.hidden = false
        run.querySelector('span')!.textContent = T.waiting
        if (reduced) ok.click()
        await new Promise<void>((r) => ok.addEventListener('click', () => r(), { once: true }))
        if (my !== gen) return
        ok.hidden = true
        nclick++
        clicks.textContent = String(nclick)
        run.querySelector('span')!.textContent = T.running
      } else {
        // el reloj corre mientras el paso trabaja
        const t0 = performance.now()
        const tick = () => {
          if (my !== gen) return
          const k = Math.min(s.ms, performance.now() - t0)
          time.textContent = fmt(total + k)
          if (k < s.ms) requestAnimationFrame(tick)
        }
        if (!reduced) requestAnimationFrame(tick)
        await wait(s.ms)
        if (my !== gen) return
        total += s.ms
        time.textContent = fmt(total)
      }
      li.querySelector('.fs__t')!.textContent = s.who === 'human' ? '✓' : `+${fmt(s.ms)}`
      li.classList.remove('is-live')
      li.classList.add('is-on')
    }
    root.style.setProperty('--prog', '1')
    root.classList.remove('is-running')
    root.classList.add('is-done')
    run.disabled = false
    run.querySelector('span')!.textContent = T.again
    busy = false
  }

  run.addEventListener('click', () => go())
  draw()
  // la primera vez que entra en vista, corre sola
  const io = new IntersectionObserver(
    (es) => {
      if (es.some((e) => e.isIntersecting)) {
        io.disconnect()
        setTimeout(() => go(), reduced ? 0 : 700)
      }
    },
    { threshold: 0.45 },
  )
  io.observe(root)
}
