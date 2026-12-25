// Escenarios públicos y ficticios del Ocean Gadget: sin contactos, claves ni acciones en la red.
export type Language = 'es' | 'en' | 'zh'
export type Mission = 'home' | 'quote' | 'voice' | 'nfc' | 'memory'
export const missions: Mission[] = ['home', 'quote', 'voice', 'nfc', 'memory']
export const words = {
  es: {
    names: ['Centro de mando', 'Cotización', 'Voz', 'Presencia', 'Reuniones'],
    first: ['Tu operación, en un toque', 'Prepara una y apruébala', 'Pregúntale a tu negocio', 'Registra una llegada', 'Recuerda lo que se acordó'],
    ready: 'Demostración', running: 'En curso', pending: 'Espera tu aprobación', done: 'Listo', cancelled: 'Cancelado',
    start: 'Iniciar', next: 'Continuar', approve: 'Aprobar', cancel: 'Cancelar', reset: 'Repetir',
    pdf: 'Descargar la cotización de ejemplo (PDF)', minutes: 'Descargar el acta de ejemplo (PDF)', call: 'Escucha a Faro contestar una llamada',
    screen: 'Pantalla del Ocean Gadget', turn: 'Toca la pantalla. Arrastra para girarlo.', steps: 'Pasos de la demostración',
  },
  en: {
    names: ['Command center', 'Quote', 'Voice', 'Presence', 'Meetings'],
    first: ['Your operation, one tap away', 'Prepare one and approve it', 'Ask your business', 'Log an arrival', 'Recall what was agreed'],
    ready: 'Demo', running: 'In progress', pending: 'Waiting for your approval', done: 'Done', cancelled: 'Cancelled',
    start: 'Start', next: 'Continue', approve: 'Approve', cancel: 'Cancel', reset: 'Repeat',
    pdf: 'Download the sample quote (PDF)', minutes: 'Download the sample minutes (PDF)', call: 'Hear Faro answer a call',
    screen: 'Ocean Gadget screen', turn: 'Tap the screen. Drag to turn it.', steps: 'Demo steps',
  },
  zh: {
    names: ['指挥中心', '报价', '语音', '到岗', '会议'],
    first: ['轻触即可管理业务', '准备报价并批准', '向你的业务提问', '登记一次到达', '回顾会议约定'],
    ready: '演示', running: '进行中', pending: '等待你的批准', done: '完成', cancelled: '已取消',
    start: '开始', next: '继续', approve: '批准', cancel: '取消', reset: '重来',
    pdf: '下载示例报价（PDF）', minutes: '下载示例会议纪要（PDF）', call: '听 Faro 接听电话',
    screen: 'Ocean Gadget 屏幕', turn: '触摸屏幕，拖动可旋转。', steps: '演示步骤',
  },
} as const
const flows = {
  es: {
    home: ['Consulta clientes y tareas de ejemplo', '3 clientes activos y 2 tareas abiertas', 'El resumen del día, listo'],
    quote: ['Borrador para Cliente Demo: US$ 1.250', 'Revisa el destinatario y apruébala', 'Correo simulado con el PDF', 'Llamada de seguimiento simulada'],
    voice: ['«¿Qué tengo pendiente hoy?»', 'Busca en las tareas de ejemplo', '«Dos cosas: enviar la propuesta y llamar a Mónica.»'],
    nfc: ['Acerca la tarjeta de prueba', 'Credencial reconocida', 'Llegada registrada: 8:02 a. m.', 'Un solo aviso, sin repetidos'],
    memory: ['Abre una reunión de ejemplo', 'Lee la transcripción inventada', 'Encuentra dos tareas y una decisión', '«Quedamos en enviar la propuesta el viernes.»'],
  },
  en: {
    home: ['Check sample customers and tasks', '3 active customers and 2 open tasks', 'The day’s summary is ready'],
    quote: ['Draft for Demo Client: US$ 1,250', 'Check the recipient and approve it', 'Simulated email with the PDF', 'Simulated follow-up call'],
    voice: ['“What do I have pending today?”', 'Looks through the sample tasks', '“Two things: send the proposal and call Monica.”'],
    nfc: ['Hold the test card close', 'Credential recognized', 'Arrival logged: 8:02 a.m.', 'One alert, no duplicates'],
    memory: ['Open a sample meeting', 'Reads the made-up transcript', 'Finds two tasks and one decision', '“We agreed to send the proposal on Friday.”'],
  },
  zh: {
    home: ['查询示例客户与任务', '3 位活跃客户，2 项待办', '今日摘要已就绪'],
    quote: ['为示例客户起草：US$ 1,250', '核对收件人并批准', '模拟发送邮件与 PDF', '模拟跟进电话'],
    voice: ['“我今天有什么待办？”', '在示例任务中查找', '“两件事：发送提案，并致电 Monica。”'],
    nfc: ['靠近测试卡', '已识别凭证', '到岗已登记：8:02', '只通知一次，不重复'],
    memory: ['打开示例会议', '读取虚构转录', '找到两项任务和一项决定', '“我们约定周五发送提案。”'],
  },
} as const
export const steps = (lang: Language, mission: Mission): readonly string[] => flows[lang][mission]
export type DemoState = { mission: Mission; step: number; status: 'ready' | 'running' | 'pending' | 'done' | 'cancelled' }
export const initial = (mission: Mission = 'home'): DemoState => ({ mission, step: -1, status: 'ready' })
export function advance(state: DemoState, lang: Language, confirm = false): DemoState {
  if (state.status === 'done' || state.status === 'cancelled') return state
  if (state.status === 'pending' && !confirm) return state
  const ultimo = steps(lang, state.mission).length - 1
  const step = state.step + 1
  if (step > ultimo) return { ...state, status: 'done' }
  return { ...state, step, status: state.mission === 'quote' && step === 1 ? 'pending' : step === ultimo ? 'done' : 'running' }
}
