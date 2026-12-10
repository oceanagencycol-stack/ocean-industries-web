/**
 * Los textos que escribe el JS de C, en los tres idiomas de la web (es, en, zh-Hans). El HTML de cada idioma sale de
 * tools/v17/idiomas.mjs; aquí solo vive lo que el navegador arma (demos, fichas, avisos).
 * El chino está marcado para revisión de un hablante nativo (docs/v17/zh-revision.md).
 */
export type Lang = 'es' | 'en' | 'zh'
const raw = document.documentElement.lang.toLowerCase()
export const LANG: Lang = raw.startsWith('zh') ? 'zh' : raw.startsWith('en') ? 'en' : 'es'
export const LOCALE = { es: 'es-CO', en: 'en-US', zh: 'zh-CN' }[LANG]

const D = {
  // la intro
  soundOn: { es: 'Sonido', en: 'Sound', zh: '声音' },
  soundOff: { es: 'Con sonido', en: 'Sound on', zh: '开启声音' },
  // la llamada
  listen: { es: 'Escuchar la llamada', en: 'Play the call', zh: '收听通话' },
  pause: { es: 'Pausar la llamada', en: 'Pause the call', zh: '暂停通话' },
  // el archipiélago
  isle: { es: 'Isla', en: 'Island', zh: '岛屿' },
  ownProduct: { es: 'Producto propio de OCEAN', en: 'An OCEAN product', zh: 'OCEAN 自有产品' },
  seeProto: { es: 'Ver el prototipo', en: 'See the prototype', zh: '查看原型' },
  visit: { es: 'Visitar', en: 'Visit', zh: '访问' },
  // el contacto
  errCheck: { es: 'Revisa los campos marcados.', en: 'Please check the highlighted fields.', zh: '请检查标出的栏目。' },
  errShort: { es: 'Cuéntanos un poco más (al menos 10 caracteres).', en: 'Tell us a bit more (at least 10 characters).', zh: '请再多写一点（至少 10 个字）。' },
  waHello: { es: 'Hola OCEAN. Quiero una demostración.', en: 'Hi OCEAN. I would like a demo.', zh: '你好，OCEAN。我想预约一次演示。' },
  fCompany: { es: 'Empresa', en: 'Company', zh: '公司' },
  fRole: { es: 'Cargo', en: 'Role', zh: '职位' },
  fProblem: { es: 'Quiero resolver', en: 'I want to solve', zh: '想解决的问题' },
  fWhen: { es: 'Cuándo', en: 'When', zh: '时间' },
  // el lab
  nextChat: { es: 'Quiero un agente así para mi negocio', en: 'I want an agent like this', zh: '我想要这样的助手' },
  nextCrm: { es: 'Quiero esto con mis clientes', en: 'I want this with my clients', zh: '我想用在自己的客户上' },
  nextQuote: { es: 'Quiero un cotizador con mis precios', en: 'I want a quoter with my prices', zh: '我想要用自己价格的报价器' },
  nextDoc: { es: 'Quiero mis documentos así', en: 'I want my documents like this', zh: '我想让文件这样生成' },
  hello: { es: 'Hola, soy el asistente del Hotel Casa Marea. ¿En qué te ayudo?', en: 'Hi, I’m the Hotel Casa Marea assistant. How can I help?', zh: '你好，我是 Casa Marea 酒店的助手。有什么可以帮你？' },
  online: { es: 'Asistente de IA · en línea', en: 'AI assistant · online', zh: 'AI 助手 · 在线' },
  typing: { es: 'escribiendo…', en: 'typing…', zh: '正在输入…' },
  dragHint: { es: 'Arrastra una tarjeta a «Ganado».', en: 'Drag a card to “Won”.', zh: '把一张卡片拖到「成交」。' },
  keysHelp: { es: 'Usa las flechas izquierda y derecha para cambiar de etapa.', en: 'Use the left and right arrows to change stage.', zh: '用左右方向键切换阶段。' },
  movable: { es: 'tarjeta movible', en: 'movable card', zh: '可移动卡片' },
  wonLog: { es: 'pasó a Ganado →', en: 'moved to Won →', zh: '进入「成交」→' },
  wonAuto: { es: 'se creó el proyecto, se envió la factura de anticipo y se avisó al equipo.', en: 'the project was created, the deposit invoice was sent and the team was notified.', zh: '已创建项目、发送预付款发票并通知团队。' },
  movedWelcome: { es: 'Se envió el mensaje de bienvenida.', en: 'The welcome message was sent.', zh: '已发送欢迎消息。' },
  movedFollow: { es: 'Se programó el seguimiento en 3 días.', en: 'A follow-up was scheduled in 3 days.', zh: '已安排 3 天后跟进。' },
  materials: { es: 'Materiales', en: 'Materials', zh: '材料' },
  labor: { es: 'Mano de obra', en: 'Labor', zh: '人工' },
  urgent: { es: 'urgente', en: 'rush', zh: '加急' },
  permit: { es: 'Permiso', en: 'Permit', zh: '许可' },
  permitHur: { es: 'Miami-Dade, huracán', en: 'Miami-Dade, hurricane', zh: '迈阿密-戴德，防飓风' },
  day: { es: 'día', en: 'day', zh: '天' },
  days: { es: 'días', en: 'days', zh: '天' },
  ofWork: { es: 'de obra', en: 'of work', zh: '工期' },
  startsWeek: { es: ', empieza esta semana', en: ', starting this week', zh: '，本周开工' },
  phClient: { es: 'tu cliente', en: 'your client', zh: '你的客户' },
  phCity: { es: 'Ciudad', en: 'City', zh: '城市' },
  phProject: { es: 'El nombre del proyecto aparece aquí.', en: 'The project name appears here.', zh: '项目名称会显示在这里。' },
  weeks: { es: 'semanas', en: 'weeks', zh: '周' },
  calTxt: {
    es: '{w} semanas: arranque esta semana, entrega el {d}. Una demostración funcionando al final de cada semana.',
    en: '{w} weeks: kickoff this week, delivery on {d}. A working demo at the end of every week.',
    zh: '{w} 周：本周启动，{d} 交付。每周结束时都有一次可运行的演示。',
  },
  // el gadget
  modes: {
    es: [['Centro de mando', 'Clientes / CRM', 'Tareas', 'Automatizaciones'], ['Cotización', 'Borrador de la cotización', 'Revisar destinatario', 'Confirmar envío'], ['Voz', 'Mantén para hablar', 'Procesando la voz', 'Respuesta'], ['Presencia', 'Esperando credencial', 'Registro de llegada', 'Notificación']],
    en: [['Command center', 'Clients / CRM', 'Tasks', 'Automations'], ['Quote', 'Draft the quote', 'Review recipient', 'Confirm send'], ['Voice', 'Hold to talk', 'Processing voice', 'Response'], ['Presence', 'Awaiting credential', 'Check-in', 'Notification']],
    zh: [['指挥中心', '客户 / CRM', '任务', '自动化'], ['报价', '起草报价', '确认收件人', '确认发送'], ['语音', '按住说话', '正在处理语音', '回复'], ['到岗', '等待凭证', '到岗登记', '通知']],
  },
} as const

type Key = Exclude<keyof typeof D, 'modes'>
export const t = (k: Key): string => D[k][LANG]
export const MODES = D.modes[LANG]
