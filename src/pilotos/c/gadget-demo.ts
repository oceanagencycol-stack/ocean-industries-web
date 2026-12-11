// Public, synthetic scenarios only. No Brain contents, contacts, tokens or network actions.
export type Language = 'es' | 'en' | 'zh'
export type Mission = 'home' | 'quote' | 'voice' | 'nfc' | 'memory'
export const missions: Mission[] = ['home','quote','voice','nfc','memory']
export const words = {
 es: { label:'Modelo conceptual · OG-001', demo:'SIMULACIÓN LOCAL', close:'Cerrar demo', front:'Frente', back:'Reverso', resetView:'Vista inicial', zoomIn:'Acercar', zoomOut:'Alejar', fallback:'Vista 3D no disponible. Puedes continuar con la demo.', title:'Prueba OceanOS', start:'Iniciar prueba', next:'Continuar', approve:'Confirmar simulación', cancel:'Cancelar', reset:'Reiniciar', cmd:'Escribe un comando de prueba', send:'Probar', hint:'Prueba: cotización, voz, NFC o reunión.', safe:'Las misiones son simulaciones. Las acciones reales se identifican por separado y requieren verificación. No se accede al micrófono.', roadmap:'Función en evolución · simulación de la visión futura.', pending:'Por confirmar', done:'Prueba terminada', cancelled:'Prueba cancelada', ready:'Listo para iniciar', running:'En curso', voiceSample:'Escuchar muestra de voz generada con ElevenLabs (Olivia, no es una llamada en vivo)', audio:'Muestra de ElevenLabs', local:'Concepto circular · Ø 51 mm de referencia · no es hardware final.', invalid:'Elige una de las misiones disponibles.', drag:'Toca la pantalla · arrastra para girar · flechas del teclado', names:['Centro de mando','Cotización','Voz','Presencia NFC','Memoria de reuniones'] },
 en: { label:'Concept model · OG-001', demo:'LOCAL SIMULATION', close:'Close demo', front:'Front', back:'Back', resetView:'Reset view', zoomIn:'Zoom in', zoomOut:'Zoom out', fallback:'3D is unavailable. You can continue the demo.', title:'Try OceanOS', start:'Start test', next:'Continue', approve:'Confirm simulation', cancel:'Cancel', reset:'Reset', cmd:'Enter a sample command', send:'Try', hint:'Try: quote, voice, NFC or meeting.', safe:'Missions are simulated. Real actions are separately labeled and require verification. No microphone access.', roadmap:'Feature in development · future vision simulation.', pending:'Awaiting confirmation', done:'Test complete', cancelled:'Test cancelled', ready:'Ready to start', running:'In progress', voiceSample:'Listen to an ElevenLabs voice sample (Olivia, not a live call)', audio:'ElevenLabs sample', local:'Circular concept · reference diameter 51 mm · not final hardware.', invalid:'Choose one of the available missions.', drag:'Tap the screen · drag to rotate · arrow keys', names:['Command center','Quote','Voice','NFC presence','Meeting memory'] },
 zh: { label:'概念模型 · OG-001', demo:'本地模拟', close:'关闭演示', front:'正面', back:'背面', resetView:'重置视角', zoomIn:'放大', zoomOut:'缩小', fallback:'3D 不可用，仍可继续演示。', title:'体验 OceanOS', start:'开始测试', next:'继续', approve:'确认模拟', cancel:'取消', reset:'重置', cmd:'输入测试指令', send:'测试', hint:'试试：报价、语音、NFC 或会议。', safe:'任务为模拟。实际操作单独标示且需要验证。不访问麦克风。', roadmap:'开发中的功能 · 未来愿景模拟。', pending:'等待确认', done:'测试完成', cancelled:'测试已取消', ready:'准备开始', running:'进行中', voiceSample:'试听 ElevenLabs 语音（Olivia，非实时通话）', audio:'ElevenLabs 试听', local:'圆形概念模型 · 参考直径 51 毫米 · 非最终硬件。', invalid:'请选择可用的任务。', drag:'触摸屏幕 · 拖动旋转 · 方向键', names:['指挥中心','报价','语音','NFC 到岗','会议记忆'] }
} as const
const flows = {
 es: { home:['Consultar clientes y tareas ficticias','3 clientes · 2 tareas abiertas','Resumen local generado'], quote:['Crear borrador · Cliente Demo · US$ 1.250','Revisar destinatario ficticio y aprobar','Correo simulado · PDF de ejemplo','Llamada de seguimiento simulada'], voice:['Pulsar para hablar (sin grabación)','Interpretar comando ficticio: consultar tareas','Respuesta de ejemplo: tienes dos tareas abiertas'], nfc:['Acercar tarjeta NFC virtual','Credencial de prueba reconocida','Registro de entrada simulado','Notificación simulada · sin duplicados'], memory:['Iniciar reunión de ejemplo (sin grabación)','Cargar transcripción ficticia','Extraer dos tareas y una decisión','Responder: ¿qué acordamos? · enviar propuesta el viernes'] },
 en: { home:['Check fictional clients and tasks','3 clients · 2 open tasks','Local summary generated'], quote:['Create draft · Demo Client · US$ 1,250','Review fictional recipient and approve','Simulated email · sample PDF','Simulated follow-up call'], voice:['Push to talk (no recording)','Interpret sample command: check tasks','Sample answer: you have two open tasks'], nfc:['Tap virtual NFC card','Test credential recognized','Simulated check-in','Simulated notification · no duplicates'], memory:['Start sample meeting (no recording)','Load fictional transcript','Extract two tasks and one decision','Answer: what did we agree? · send proposal Friday'] },
 zh: { home:['查询虚构客户与任务','3 位客户 · 2 项待办','生成本地摘要'], quote:['起草 · 示例客户 · US$ 1,250','检查虚构收件人并确认','模拟邮件 · 示例 PDF','模拟跟进电话'], voice:['按键说话（不录音）','识别示例指令：查询任务','示例回复：有两项待办任务'], nfc:['接触虚拟 NFC 卡','识别测试凭证','模拟到岗登记','模拟通知 · 无重复'], memory:['开始示例会议（不录音）','加载虚构转录','提取两项任务与一项决定','回答会议约定：周五发送提案'] }
} as const
export function steps(lang: Language, mission: Mission): readonly string[] { return flows[lang][mission] }
export function intent(raw: string): Mission | null {
 const s=raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 if(/cotiza|quote|presupuest|报价/.test(s))return 'quote'
 if(/nfc|tarjeta|presencia|check.?in|到岗|打卡/.test(s))return 'nfc'
 if(/reunion|meeting|memoria|memory|会议|记忆/.test(s))return 'memory'
 if(/voz|voice|habla|语音/.test(s))return 'voice'
 if(/tarea|cliente|task|client|crm|任务|客户/.test(s))return 'home'
 return null
}
export type DemoState={mission:Mission;step:number;status:'ready'|'running'|'pending'|'done'|'cancelled'}
export const initial=(mission:Mission='home'):DemoState=>({mission,step:-1,status:'ready'})
export function advance(state:DemoState,lang:Language,confirm=false):DemoState{
 if(state.status==='done'||state.status==='cancelled')return state
 if(state.status==='pending'&&!confirm)return state
 const next=state.step+1
 if(next>=steps(lang,state.mission).length)return {...state,status:'done'}
 return {...state,step:next,status:state.mission==='quote'&&next===1?'pending':next===steps(lang,state.mission).length-1?'done':'running'}
}
