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
  fContact: { es: 'Contacto', en: 'Contact', zh: '联系方式' },
  errNet: { es: 'No pudimos enviar tus respuestas. Escríbenos a oceanagencycol@gmail.com.', en: 'We could not send your answers. Email us at oceanagencycol@gmail.com.', zh: '暂时无法提交，请直接发邮件至 oceanagencycol@gmail.com。' },
  doneZhH: { es: 'Recibido.', en: 'Received.', zh: '已收到。' },
  doneZhE: { es: 'Te escribimos en un día hábil.', en: 'We will write within one business day.', zh: '我们会在一个工作日内回复你。' },
  doneZhT: { es: 'Te respondemos al correo o WeChat que dejaste. Si quieres adelantar, escríbenos tú.', en: 'We will reply to the email or WeChat you left. To get ahead, write to us.', zh: '我们会通过你留下的邮箱或微信回复。想更快沟通，也可以直接给我们发邮件。' },
  fService: { es: 'Solución', en: 'Solution', zh: '解决方案' },
  fIntent: { es: 'Solicitud', en: 'Request', zh: '申请' },
  sendRequest: { es: 'Enviar solicitud', en: 'Send request', zh: '提交申请' },
  quoteSend: { es: 'Enviar solicitud de cotización', en: 'Send quote request', zh: '提交报价申请' },
  quoteContact: { es: 'Correo electrónico (obligatorio para cotizar)', en: 'Email (required for a quote)', zh: '电子邮箱或微信（必填）' },
  optionalContact: { es: 'Correo electrónico (opcional)', en: 'Email (optional)', zh: '邮箱或微信（必填）' },
  quoteDone: { es: 'Solicitud recibida.', en: 'Request received.', zh: '已收到申请。' },
  quoteNext: { es: 'Revisaremos el alcance para preparar una propuesta. Aún no se ha emitido una cotización.', en: 'We will review the scope to prepare a proposal. A quote has not yet been issued.', zh: '我们将评估范围并准备方案，目前尚未出具报价。' },
  receiptReference: { es: 'Referencia de solicitud', en: 'Request reference', zh: '申请编号' },
  receiptOk: { es: 'Solicitud enviada al sistema comercial.', en: 'Request sent to our sales system.', zh: '申请已发送至销售系统。' },
  receiptFail: { es: 'No pudimos confirmar el registro. Puedes continuar por la agenda o WhatsApp.', en: 'We could not confirm registration. You can continue via the calendar or WhatsApp.', zh: '暂时无法确认登记，请通过邮箱联系我们。' },
  // los canales
  chCal: { es: 'Reservar cita', en: 'Book a call', zh: '预约会议' },
  chCalSub: { es: 'Elige día y hora', en: 'Pick a day and time', zh: '选择日期和时间' },
  chTel: { es: 'Llamar (EE. UU.)', en: 'Call us', zh: '致电（美国）' },
  chSms: { es: 'SMS (EE. UU.)', en: 'Text us', zh: '短信（美国）' },
  chMail: { es: 'Correo', en: 'Email', zh: '发邮件' },
  chWechat: { es: 'WeChat', en: 'WeChat', zh: '微信' },
  chWechatSub: { es: 'Muy pronto', en: 'Coming soon', zh: '微信号即将公布' },
  chWaMain: { es: 'Escríbenos', en: 'WhatsApp', zh: 'WhatsApp' },
  chOther: { es: 'Otros canales', en: 'Other channels', zh: '其他联系方式' },
  mailSubject: { es: 'Quiero conocer OCEAN', en: 'I would like to talk to OCEAN', zh: '咨询 OCEAN' },
  waCall: { es: 'Hola OCEAN, escuché la llamada de prueba y quiero un asistente así para mi negocio.', en: 'Hi OCEAN, I heard the test call and I want an assistant like that for my business.', zh: '你好，OCEAN。我听了测试通话，想为我的企业做一个这样的助手。' },
  waWork: { es: 'Hola OCEAN, vi su trabajo y quiero algo así para mi empresa.', en: 'Hi OCEAN, I saw your work and I want something like it for my company.', zh: '你好，OCEAN。我看了你们的作品，想为我的公司做类似的东西。' },
  waLab: { es: 'Hola OCEAN, probé las herramientas del LAB y quiero una para mi negocio.', en: 'Hi OCEAN, I tried the LAB tools and I want one for my business.', zh: '你好，OCEAN。我试用了 LAB 的工具，想为我的企业做一个。' },
  waGadget: { es: 'Hola OCEAN, quiero saber más del Ocean Gadget.', en: 'Hi OCEAN, I would like to know more about the Ocean Gadget.', zh: '你好，OCEAN。我想进一步了解 Ocean Gadget。' },
  waTeam: { es: 'Hola Juan, conocí OCEAN en la web y quiero conversar.', en: 'Hi Juan, I found OCEAN on the website and I would like to talk.', zh: '你好，Juan。我在网站上了解了 OCEAN，想和你们聊聊。' },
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
