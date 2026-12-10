# Revisión del chino (zh-Hans) — v17 fase 2

Traducción hecha por el constructor (no literal, adaptada). **Necesita revisión de un hablante nativo de mandarín** antes de publicar.
Cómo corregir: cambiar el texto en el archivo fuente indicado y volver a correr `npm run build` (el HTML chino sale de `tools/v17/idiomas.mjs`).

Puntos a mirar con atención: tono (usamos 你 en la página y 您 en la llamada del hotel), nombres de lugares (卡塔赫纳, 卡利, 迈阿密-戴德), términos de producto (智能助手, 看板, 报价器), y los subtítulos de la llamada (el audio sigue en español).

Pendiente de Juan: el hueco de WeChat (`<!-- WECHAT -->` en el formulario) y un correo público de OCEAN; WhatsApp, Cal.com y Google están bloqueados en China continental.

## 1. Página — `content/v17/i18n/pagina.json`

| Español | 中文 |
|---|---|
| OCEAN · Piloto C · Blanco | OCEAN · 看得见效果的软件与 AI |
| Piloto de dirección v17: la llamada de prueba de OCEAN, construida pieza por pieza sobre una superficie blanca. | OCEAN 打造 AI 语音助手、定制运营软件与自动化。收听一通测试电话，试用四个可操作的工具，看看已上线的作品。 |
| Introducción: del espacio al fondo del mar | 开场：从太空到海底 |
| Ir a la llamada de prueba | 跳到测试通话 |
| OCEAN, inicio | OCEAN 首页 |
| Agenda una demo | 预约演示 |
| Con sonido | 开启声音 |
| Saltar | 跳过 |
| Película creada con IA | 影片由 AI 生成 |
| De lo más alto | 从最高处 |
| a lo más profundo. | 到最深处。 |
| Contacto | 联系 |
| Escríbenos por WhatsApp | WhatsApp 联系我们 |
| Software e IA | 软件与 AI， |
| que se demuestran, | 靠演示说话， |
| no se prometen. | 不靠承诺。 |
| Asistentes de voz que atienden, clasifican y agendan, y software operativo a la medida. Escucha una llamada de prueba, de principio a fin. | 接听、分类、预约的语音助手，以及量身定制的运营软件。完整收听一通测试电话。 |
| Escuchar la llamada | 收听通话 |
| Cartagena, de noche. | 卡塔赫纳，夜里。 |
| Suena el teléfono del hotel. | 酒店的电话响了。 |
| Llamada entrante | 来电 |
| Hotel Casa Marea | Casa Marea 酒店 |
| Lo que hizo el asistente | 助手做了什么 |
| Entendió | 理解 |
| Reserva existente, traslado desde el aeropuerto | 已有预订，需要机场接送 |
| Registró | 登记 |
| Laura Méndez, aterriza a las 9:15 p. m. | Laura Méndez，晚上 9:15 落地 |
| Agendó | 安排 |
| Traslado mañana, 9:40 p. m., llegadas nacionales | 明晚 9:40 接机，国内到达口 |
| Confirmó | 确认 |
| WhatsApp a la huésped y aviso a recepción | WhatsApp 通知客人，并告知前台 |
| Nadie del hotel | 酒店里没有人 |
| levantó el teléfono. | 接起电话。 |
| Asistente de IA | AI 助手 |
| Huésped | 客人 |
| Llamada de prueba · negocio ficticio · voces generadas con IA | 测试通话 · 虚构酒店 · AI 生成语音 · 西班牙语通话，中文字幕 |
| Hoy vendemos dos cosas. | 我们目前提供两样东西。 |
| Las dos se pueden ver funcionar. | 两样都能亲眼看到运行。 |
| Atiende. | 接听。 |
| Asistentes de voz y recepción inteligente: atienden la llamada, clasifican la solicitud, agendan y hacen el seguimiento. | 语音助手与智能前台：接听来电、分类需求、完成预约并跟进。 |
| Servicios de propiedades, HVAC y contratistas. | 物业服务、暖通空调与承包商。 |
| Hoteles y operadores turísticos. | 酒店与旅游运营商。 |
| Opera. | 运营。 |
| Software operativo a la medida: inventario, proyectos, CRM, documentación, automatizaciones e IA empresarial. | 定制运营软件：库存、项目、CRM、文档、自动化与企业 AI。 |
| Construcción, distribución y servicios con varias sedes. | 建筑、分销与多门店服务。 |
| Distribuidoras y constructoras. | 分销商与建筑公司。 |
| Bitácora de trabajo | 作品航海日志 |
| El trabajo, | 作品， |
| en producción. | 都已上线。 |
| Cada isla es una pieza que hoy funciona en internet. Baja para navegar la carta, arrástrala o elige una isla. | 每座岛都是一件今天在互联网上运行的作品。向下滚动航行，拖动海图，或直接选一座岛。 |
| Islas del archipiélago | 群岛中的岛屿 |
| Arrastra la carta | 拖动海图 |
| Cerrar la ficha | 关闭详情 |
| Cerrar | 关闭 |
| Visitar | 访问 |
| ¿Quieres algo así para tu empresa? | 想为你的公司做一个这样的吗？ |
| Las posibilidades, | 可能性， |
| sin límites. | 没有边界。 |
| Cuatro herramientas de verdad, con datos de ejemplo. No son capturas: úsalas. La primera ya la escuchaste: | 四个真实可用的工具，用示例数据运行。不是截图：直接上手。第一个你已经听过了： |
| la llamada | 那通电话 |
| El agente | WhatsApp |
| de WhatsApp | 智能助手 |
| Responde, entiende lo que le piden, ofrece opciones y agenda. Escríbele o toca una respuesta: es un hotel de ejemplo en Cartagena. | 它会回复、理解需求、给出选项并完成预约。直接输入或点选回复：这是卡塔赫纳的一家示例酒店。 |
| Demo con datos de ejemplo · sin conexión a WhatsApp | 示例数据演示 · 未连接 WhatsApp |
| ¿Lo quieres con tu negocio? | 想用在你的生意上？ |
| o escríbenos | 或给我们留言 |
| Reiniciar | 重新开始 |
| Asistente de IA · en línea | AI 助手 · 在线 |
| Hola, soy el asistente del Hotel Casa Marea. ¿En qué te ayudo? | 你好，我是 Casa Marea 酒店的助手。有什么可以帮你？ |
| Escribe un mensaje | 输入消息 |
| Enviar | 发送 |
| El tablero | 客户 |
| de clientes | 看板 |
| Cada conversación es una tarjeta. Arrástrala de etapa (o usa las flechas del teclado) y mira cómo se mueven los totales y la automatización. | 每段对话都是一张卡片。把它拖到下一个阶段（或用方向键），看总额和自动化如何跟着变化。 |
| Demo con datos de ejemplo · empresas ficticias | 示例数据演示 · 虚构公司 |
| ¿Lo quieres con tus clientes? | 想用在你的客户上？ |
| Arrastra una tarjeta a «Ganado». | 把一张卡片拖到「成交」。 |
| El cotizador | 实时 |
| en vivo | 报价器 |
| Un contratista de Miami cotiza mientras habla con el cliente: cambia el trabajo, el área o el material y el total se recalcula al instante. | 迈阿密的承包商边和客户通话边报价：换工种、面积或材料，总价立刻重算。 |
| Demo con datos de ejemplo · tarifas ficticias | 示例数据演示 · 虚构费率 |
| ¿Lo quieres con tus precios? | 想用你自己的价格？ |
| Trabajo | 工种 |
| Techo | 屋顶 |
| Pintura exterior | 外墙粉刷 |
| Puerta de garaje | 车库门 |
| Área | 面积 |
| pies² | 平方英尺 |
| Material | 材料 |
| Estándar | 标准 |
| Superior | 高级 |
| Huracán (Miami-Dade) | 防飓风（迈阿密-戴德） |
| Urgente: empezar esta semana | 加急：本周开工 |
| Total estimado | 预估总价 |
| El documento | 自动生成 |
| que se arma solo | 的文件 |
| Una propuesta que se escribe campo a campo mientras la llenas, con su número, su alcance y sus fechas. Pruébalo o deja que se arme sola. | 一份随你填写逐项生成的提案，带编号、范围和日期。自己试试，或让它自动完成。 |
| Demo con datos de ejemplo | 示例数据演示 |
| ¿Lo quieres con tus documentos? | 想用在你的文件上？ |
| Cliente | 客户 |
| Ej.: Constructora Pacífico | 例如：太平洋建筑公司 |
| Proyecto | 项目 |
| Ej.: Agente de voz para la recepción | 例如：前台语音助手 |
| Ciudad | 城市 |
| Ej.: Cartagena | 例如：卡塔赫纳 |
| Alcance | 范围 |
| Agente de voz | 语音助手 |
| Entrega | 交付 |
| 2 semanas | 2 周 |
| 4 semanas | 4 周 |
| 8 semanas | 8 周 |
| Armarla sola | 自动生成 |
| Imprimir o guardar en PDF | 打印或存为 PDF |
| Vista previa de la propuesta | 提案预览 |
| Propuesta N.º 0142 | 提案编号 0142 |
| Propuesta para | 提案对象： |
| tu cliente | 你的客户 |
| El nombre del proyecto aparece aquí. | 项目名称会显示在这里。 |
| Calendario | 时间表 |
| Firma del cliente | 客户签名 |
| Agente de voz que atiende y agenda | 接听并预约的语音助手 |
| Agente de WhatsApp con respuestas y citas | 能回复并预约的 WhatsApp 助手 |
| Tablero de clientes con automatizaciones | 带自动化的客户看板 |
| En constante desarrollo | 持续开发中 |
| Nueve versiones | 四天， |
| en cuatro días. | 九个版本。 |
| Así se construye en OCEAN: algo funciona hoy, mejor mañana. Esta es la bitácora del Ocean Gadget, del 28 de noviembre al 1 de diciembre de 2026. | 这就是 OCEAN 的做法：今天能用，明天更好。以下是 Ocean Gadget 从 2026 年 11 月 28 日到 12 月 1 日的开发日志。 |
| Versiones del Ocean Gadget | Ocean Gadget 版本 |
| El núcleo arranca en la placa. | 核心系统在电路板上启动。 |
| La pantalla se enciende con la marca. | 屏幕亮起品牌标识。 |
| Aprobar o rechazar desde la pantalla. | 在屏幕上批准或拒绝。 |
| Ajustes | 调校 |
| Color, arranque y conexión, afinados. | 色彩、启动与连接全面优化。 |
| Mantienes y le hablas. | 按住就能对它说话。 |
| Notas de voz y herramientas sin red. | 语音笔记与离线工具。 |
| Voz, WhatsApp y agenda, conectados. | 语音、WhatsApp 与日程已打通。 |
| Estable | 稳定 |
| Más firme, todos los días. | 每天都更稳定。 |
| Túnel | 隧道 |
| Se usa desde cualquier red. | 在任何网络下都能用。 |
| 28 nov | 11 月 28 日 |
| 1 dic | 12 月 1 日 |
| Una interfaz física y conversacional, programable, para operar la empresa sin abrir una pantalla: le hablas, consulta, crea tareas, agenda y llama. | 一个实体的、可对话、可编程的界面，不用打开屏幕就能管理公司：你对它说话，它就能查询、建任务、排日程、打电话。 |
| Prototipo en desarrollo · hecho en OCEAN | 开发中的原型 · OCEAN 出品 |
| Pantallas del gadget | 设备屏幕 |
| Centro de mando | 指挥中心 |
| Cotización | 报价 |
| Voz | 语音 |
| Presencia | 到岗 |
| ¿Uno para tu operación? | 想为你的业务配一台？ |
| Hablemos | 聊聊 |
| Dibujo del Ocean Gadget OG-001 con su pantalla de ejemplo | Ocean Gadget OG-001 及示例屏幕的线稿 |
| Demo · sin conexión | 演示 · 未联网 |
| Clientes / CRM | 客户 / CRM |
| Tareas | 任务 |
| Automatizaciones | 自动化 |
| Pantalla de ejemplo, según el estudio de interfaz del prototipo. | 示例屏幕，依据原型的界面研究绘制。 |
| Mientras tanto, en el taller | 与此同时，在工作室里 |
| Agentes que convierten cada conversación en un seguimiento. | 把每一段对话变成一次跟进的智能助手。 |
| Agentes de voz | 语音助手 |
| La recepción que escuchaste arriba, en español y en inglés. | 你在上面听到的前台，支持西班牙语和英语。 |
| Kit de web inmersiva | 沉浸式网页套件 |
| La base de esta web: papel, tinta y movimiento. | 本网站的基础：纸、墨与动态。 |
| Esta web | 本网站 |
| Versión 17, construida en público, pieza por pieza. | 第 17 版，公开打造，一块一块拼成。 |
| Quiénes somos | 我们是谁 |
| Detrás de OCEAN, | OCEAN 的背后， |
| personas. | 是人。 |
| Fundador y CEO | 创始人兼首席执行官 |
| Cali, Colombia | 哥伦比亚 · 卡利 |
| Juan Manuel Cuero Bravo, fundador de OCEAN, sonríe sentado con un saco oscuro a rayas finas, en un salón de luz cálida con flores rosadas al fondo. | OCEAN 创始人 Juan Manuel Cuero Bravo 身穿深色细条纹西装，坐在暖光的房间里微笑，身后有粉色花束。 |
| Empecé OCEAN porque vi a muchas empresas buenas perder clientes por cosas pequeñas: una llamada que nadie contestó, una cotización que llegó tarde, un dato que vivía en tres hojas de cálculo. | 我创办 OCEAN，是因为看到很多好公司因为小事丢掉客户：一通没人接的电话，一份迟到的报价，一个散落在三张表格里的数据。 |
| Aquí no prometemos lo que no podemos mostrar. Construimos el sistema, lo ponemos a funcionar contigo y lo seguimos mejorando cada semana, como hacemos con nuestras propias herramientas. | 在这里，我们不承诺拿不出来的东西。我们把系统建好，和你一起让它运转起来，并且每周持续改进，就像对待我们自己的工具一样。 |
| Si algo de lo que viste te sirve, escríbeme. Me gusta conocer los problemas de primera mano. | 如果你看到的东西对你有用，欢迎给我留言。我喜欢第一时间了解真实的问题。 |
| Borrador · pendiente de Juan | 草稿 · 待 Juan 确认 |
| El equipo | 团队 |
| Desarrollo agéntico y web | 智能体与网页开发 |
| Gestión de proyectos | 项目管理 |
| Contenido y edición | 内容与剪辑 |
| Atención al cliente | 客户服务 |
| Practicante | 实习生 |
| Por confirmar | 待确认 |
| Mira el sistema | 亲眼看看 |
| funcionar. | 系统运行。 |
| Cuatro respuestas y eliges un horario. Si prefieres, escríbenos por WhatsApp. | 回答四个问题，然后挑选时间。也可以直接 WhatsApp 联系我们。 |
| Empresa | 公司 |
| Nombre de tu empresa | 你的公司名称 |
| Tu cargo | 你的职位 |
| Ej.: gerente de operaciones | 例如：运营经理 |
| ¿Qué quieres resolver? | 你想解决什么问题？ |
| Ej.: de noche nadie contesta las reservas | 例如：夜里没人接预订电话 |
| ¿Cuándo te gustaría implementarlo? | 你希望什么时候落地？ |
| Este mes | 本月 |
| En 1 a 3 meses | 1 到 3 个月内 |
| En 3 a 6 meses | 3 到 6 个月内 |
| Estoy explorando | 先了解看看 |
| Continuar a la agenda | 继续选择时间 |
| Usamos estas respuestas solo para preparar tu demostración. | 这些回答只用于准备你的演示。 |
| Listo. | 好了。 |
| Elige el día y la hora. | 请选择日期和时间。 |
| La agenda se abrió en otra pestaña con tus respuestas. Si no la ves, ábrela aquí o envíanos el resumen por WhatsApp. | 日程页已在新标签页中打开并附上你的回答。如果没看到，可以在这里打开，或通过 WhatsApp 把摘要发给我们。 |
| Abrir la agenda | 打开日程 |
| Enviar por WhatsApp | 通过 WhatsApp 发送 |
| Cambiar mis respuestas | 修改我的回答 |
| Llamada de prueba con un negocio ficticio y voces generadas con IA. | 测试通话使用虚构商家与 AI 生成语音。 |
| La película y las imágenes de esta web se crearon con IA. | 本网站的影片与图像由 AI 生成。 |
| Hotel Casa Marea · Cartagena | Casa Marea 酒店 · 卡塔赫纳 |
| Idioma | 语言 |
| Hola OCEAN, quiero ver una demostración. | 你好，OCEAN，我想看一次演示。 |
| Hola OCEAN, quiero un agente de WhatsApp. | 你好，OCEAN，我想要一个 WhatsApp 助手。 |
| Hola OCEAN, quiero un CRM a la medida. | 你好，OCEAN，我想要一个定制 CRM。 |
| Hola OCEAN, quiero un cotizador. | 你好，OCEAN，我想要一个报价工具。 |
| Hola OCEAN, quiero automatizar documentos. | 你好，OCEAN，我想把文件自动化。 |
| Hola OCEAN, vi su trabajo y quiero algo así. | 你好，OCEAN，我看了你们的作品，也想做一个类似的。 |
| Hola OCEAN, quiero una demostración. | 你好，OCEAN，我想预约一次演示。 |
| Miami | 迈阿密 |
| Cartagena | 卡塔赫纳 |

## 2. Archipiélago — `content/v17/i18n/obras.json`

- `naidiko`: 网店与品牌 · 哥伦比亚 · 卡利 · 来自太平洋沿岸的巴西莓果浆：品牌、商品目录和 WhatsApp 下单，都在一个网站里。 · 一个诞生于瓜皮、在卡利销售的品牌网站。下单就像聊天：商品目录、常见问题，以及一键打开 WhatsApp、订单已自动写好的按钮。
- `arroyo`: 个人网站与内容策略 · 哥伦比亚 · 卡利 · 从家乡走向世界：一位太平洋沿岸企业家的线上形象，包括他的日程和专栏。 · 为一位企业家全面重塑线上形象：讲述家乡与机遇之间的联系，配上他自己的日程，以及持续供给内容的策略。
- `metiq`: 软件产品（SaaS） · 哥伦比亚 · 贵金属价格情报：给出带概率区间的预测，而不是承诺。 · 一项订阅服务，预测黄金、白银和铂金价格及其概率区间。套餐、支付与提醒集中在一个平台上。
- `fathom`: 会员平台 · 哥伦比亚 · 仅限邀请的俱乐部，附带神秘礼盒：会员、支付与社群。 · 一个不是谁都能找到的会员制俱乐部：邀请加入、本地支付订阅，以及实体神秘礼盒。视觉灵感来自塔塔科阿沙漠。
- `ethnos`: 多语种编辑杂志 · 线上 · 三种语言 · 非洲侨民 · 以西班牙语、英语和葡萄牙语呈现的非洲裔思想，并配有独立的编辑后台。 · 一本关于非洲侨民的政治、土地与记忆的数字杂志。期刊、栏目，以及让编辑团队自主发布的后台。
- `porchlight`: 原型 · 居家与照护管家 · 美国 · 华盛顿特区 · 一个语音和文字助手，和家人一起制定家庭照护计划。 · 为华盛顿东部社区打造的原型：一个支持英语和西班牙语的语音与文字助手，倾听需求并制定餐食、手续、出行与照护计划。不收集个人数据：计划只保存在浏览器里。
- `alma`: 双语网站与在线预约 · 美国 · 佛罗里达州海厄利亚 · 西班牙语和英语的心理健康服务：服务介绍、常见疑问，一键预约。 · 一家心理健康中心的网站：不带压力地讲清服务，常见问题，两种语言，在任何屏幕上一键预约。
- `casa332`: 沉浸式 3D 导览 · 美国 · 华盛顿特区国会山 · 一栋翻新的维多利亚式住宅：影片随滚动推进，之后可以在 3D 中漫步。 · 一段 76 秒、随滚动推进且没有剪切的影片，之后是房子的 3D 模型：自由行走、自动导览或选择楼层。三层主屋加一套花园单元。
- `casa`: 自家出品 · OCEAN 自有产品 · 把我们每天在用的东西，做成产品。
- producto `crm`: 每段对话都变成一张卡片、一个阶段和一次跟进。
- producto `workspace`: 团队工作空间与客户应用：看板、工时与自动化。
- producto `finanzas`: 用 WhatsApp 发一张收据照片，当天的账目就自动记好。
- producto `menu`: 数字菜单 · 餐厅的互动菜单，适用于每一张餐桌。
- producto `permit`: 从订单到许可文件包：风荷载计算与可直接提交的文件。
- producto `ui`: 我们的界面组件库：玻璃质感、动效与无障碍，零依赖。
- producto `gadget`: 一个实体、可对话的界面。开发中的原型。

## 3. Subtítulos de la llamada — `content/v17/i18n/llamada-zh.json`

1. Casa Marea 酒店，晚上好，我是虚拟助手。请问有什么可以帮您？
2. 你好，晚上好。我订了明天的房间，但航班到得很晚。你们能到机场接我吗？
3. 当然可以。请问您的姓名？
4. Laura Méndez。
5. 谢谢您，Laura。已经找到您的预订：双人房，两晚，明天入住。您几点落地？
6. 晚上九点一刻，从波哥大过来。
7. 好的。我为您安排九点四十的接机，在国内到达口。司机会举着写有您名字的牌子等您。
8. 太好了，非常感谢！
9. 不客气。我会通过 WhatsApp 发确认给您，并通知前台。祝您旅途愉快，Laura。

## 4. Textos del JS — `src/pilotos/c/i18n.ts` y `src/pilotos/c/lab.ts` (bloques `zh`)

- zh-CN
- 声音
- 开启声音
- 收听通话
- 暂停通话
- 岛屿
- OCEAN 自有产品
- 查看原型
- 访问
- 请检查标出的栏目。
- 请再多写一点（至少 10 个字）。
- 你好，OCEAN。我想预约一次演示。
- 公司
- 职位
- 想解决的问题
- 时间
- 我想要这样的助手
- 我想用在自己的客户上
- 我想要用自己价格的报价器
- 我想让文件这样生成
- 你好，我是 Casa Marea 酒店的助手。有什么可以帮你？
- AI 助手 · 在线
- 正在输入…
- 把一张卡片拖到「成交」。
- 用左右方向键切换阶段。
- 可移动卡片
- 进入「成交」→
- 已创建项目、发送预付款发票并通知团队。
- 已发送欢迎消息。
- 已安排 3 天后跟进。
- 材料
- 人工
- 加急
- 许可
- 迈阿密-戴德，防飓风
- 天
- 天
- 工期
- ，本周开工
- 你的客户
- 城市
- 项目名称会显示在这里。
- 周
- {w} 周：本周启动，{d} 交付。每周结束时都有一次可运行的演示。
- 我想预订
- 有机场接送吗？
- 转人工
- 好的。请问哪几天入住，几位？
- 1 月 12 日到 14 日，2 位
- 这个周末，3 位
- 这几天有房。可以选这两种：
- 海景房含早餐 · 或 · 带阳台和浴缸的套房。你想要哪一种？
- 海景房
- 阳台套房
- 好的。用谁的名字预留？
- 王先生
- 好了，{n}。房间已为你预留，确认链接已发给你，前台也已知悉。
- 房间已预留 · {h} · 已通知前台
- 有的，我按你的航班来安排。你几点降落卡塔赫纳？
- 晚上 9:15
- 中午左右
- 安排好了：司机会在落地后 25 分钟在国内到达口等你。司机出发去机场时我会发消息给你。
- 接机已安排 · 国内到达
- 现在就为你转接前台。我已把对话摘要留给他们，你不用再说一遍。
- 已带着摘要转给前台
- 我可以帮你预订、安排接送，或者转接前台。你想先做哪件事？
- 我想预订
- 有机场接送吗？
- 转人工

## Pulido 2 (10-dic-2026) — cambios para revisión nativa

Cambiados en `content/v17/i18n/pagina.json` (buscar pulir el tono, más natural y menos literal):

| Español | Antes | Ahora |
|---|---|---|
| Cartagena, de noche. | 卡塔赫纳，夜里。 | 卡塔赫纳，深夜。 |
| Hoy vendemos dos cosas. | 我们目前提供两样东西。 | 目前，我们专注两款产品。 |
| Las dos se pueden ver funcionar. | 两样都能亲眼看到运行。 | 两款都能亲眼看到运行。 |
| ¿Lo quieres con tu negocio? | 想用在你的生意上？ | 想用在你的业务上？ |
| ¿Lo quieres con tus clientes? | 想用在你的客户上？ | 想用来管理你的客户？ |
| ¿Lo quieres con tus precios? | 想用你自己的价格？ | 想换成你自己的价格？ |
| Entendió / Registró / Agendó / Confirmó | 理解 / 登记 / 安排 / 确认 | 理解需求 / 记录信息 / 完成预约 / 发送确认 |
| Bitácora de trabajo | 作品航海日志 | 作品日志 |
| Islas del archipiélago | 群岛中的岛屿 | 作品群岛 |
| Presencia (pantalla del Gadget) | 到岗 | 考勤 |
| Hablemos | 聊聊 | 聊一聊 |

Siguen pendientes de un hablante nativo, por prioridad: el lema de la portada (软件与 AI，靠演示说话，不靠承诺。), el
lema del pie (从最高处 / 到最深处。), «可能性，没有边界。», los subtítulos de la llamada (`llamada-zh.json`) y el trato 你/您.
