/**
 * Lo que entiende el Ocean Gadget de la web (src/v19/gadget/entiende.ts), con frases como las dice la gente.
 * Cada fila es [frase, huella]: la huella resume la orden en un renglón. Si alguien reporta una frase que falló, se agrega aquí.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { entender } from '../src/v19/gadget/entiende.ts'

// viernes 25 de diciembre de 2026, 2:32 p. m.
const AHORA = new Date(2026, 11, 25, 14, 32)
const p = (n) => String(n).padStart(2, '0')
const f = (c) => (c ? `${p(c.fecha.getDate())}/${p(c.fecha.getMonth() + 1)} ${p(c.fecha.getHours())}:${p(c.fecha.getMinutes())}${c.hora ? '' : '?'}` : '')
const ren = (r) => r.map((x) => `${x.cantidad}×${x.que}@${x.precio}`).join('+')
export const huella = (o) => {
  const x = [o.t]
  if (o.renglones) x.push(ren(o.renglones) || '∅')
  if (o.agrega) x.push('+' + ren(o.agrega))
  for (const k of ['cantidad', 'precio', 'quita', 'tipo', 'con', 'motivo', 'cliente', 'moneda', 'desc', 'iva', 'min', 'por', 'que', 'n', 'de', 'seg', 'nombre', 'texto', 'valor', 'si', 'cosa']) if (o[k] !== undefined) x.push(`${k}=${o[k]}`)
  if (o.cuando) x.push(f(o.cuando))
  return x.join(' | ')
}
const corre = (lang, filas, ctx) => {
  const mal = []
  for (const [frase, espera] of filas) {
    const r = huella(entender(frase, lang, AHORA, ctx))
    if (r !== espera) mal.push(`«${frase}»\n    dio     ${r}\n    esperaba ${espera}`)
  }
  assert.equal(mal.length, 0, `${mal.length} de ${filas.length}\n  ` + mal.join('\n  '))
}

test('cotiza: cantidad, producto, precio y cliente en cualquier orden', () => {
  corre('es', [
    ['Cotiza 20 camisetas a 18.500 para el colegio San José', 'cotizar | 20×Camisetas@18500 | cliente=Colegio San José'],
    ['cotízame veinte camisetas a dieciocho mil quinientos', 'cotizar | 20×Camisetas@18500'],
    ['Hola, me puedes hacer una cotización de 5 sillas a 120 mil pesos cada una para Café Marea por favor', 'cotizar | 5×Sillas@120000 | cliente=Café Marea | moneda=COP'],
    ['hazme una cotización para la Clínica Norte de 3 computadores a 2 millones y medio', 'cotizar | 3×Computadores@2500000 | cliente=Clínica Norte'],
    ['necesito cotizar una página web por 3 millones', 'cotizar | 1×Página web@3000000'],
    ['cotiza 20 camisetas a 18.500 y 10 gorras a 12.000', 'cotizar | 20×Camisetas@18500+10×Gorras@12000'],
    ['cotiza 20 camisetas a 18500, 10 gorras a 12000 y 2 pendones a 85 mil para Juan Pérez', 'cotizar | 20×Camisetas@18500+10×Gorras@12000+2×Pendones@85000 | cliente=Juan Pérez'],
    ['20 uniformes a 45 mil', 'cotizar | 20×Uniformes@45000'],
    ['cotiza 5 cajas de 12 a 30 mil', 'cotizar | 5×Cajas de 12@30000'],
    ['cotiza una caja de 24 gaseosas a 30 mil', 'cotizar | 1×Caja de 24 gaseosas@30000'],
    ['cotización de 100 volantes a 350 pesos con iva', 'cotizar | 100×Volantes@350 | moneda=COP | iva=19'],
    ['cotiza 10 cascos a 40.000 con 10% de descuento más iva del 19 por ciento', 'cotizar | 10×Cascos@40000 | desc=10 | iva=19'],
    ['cotiza 4 puertas de garaje a 1,250 dólares para Miami Homes', 'cotizar | 4×Puertas de garaje@1250 | cliente=Miami Homes | moneda=USD'],
    ['cotiza una consultoría de 3 horas a 80 dólares la hora', 'cotizar | 3×Consultoría@80 | moneda=USD'],
    ['quiero un presupuesto de 12 almuerzos a $15.000', 'cotizar | 12×Almuerzos@15000'],
    ['cotiza 20 camisetas', 'cotizar | 20×Camisetas@0'],
    ['Hazme una cotización', 'cotizar | ∅'],
    ['cotización para Laura', 'cotizar | ∅ | cliente=Laura'],
    ['cotiza media docena de tortas a 60 mil', 'cotizar | 6×Tortas@60000'],
    ['cotísame 8 llantas a 320.000', 'cotizar | 8×Llantas@320000'],
    ['véndeme 30 cafés a 4.500 para la oficina de mañana', 'cotizar | 30×Cafés@4500 | cliente=Oficina'],
    ['cotiza 15 metros de tela de algodón a 22 mil el metro', 'cotizar | 15×Metros de tela de algodón@22000'],
  ])
  corre('en', [
    ['Quote 20 shirts at 18.50 for San Jose School', 'cotizar | 20×Shirts@18.5 | cliente=San Jose School'],
    ['Can you make me a quote for 10 chairs at $80 each', 'cotizar | 10×Chairs@80 | moneda=USD'],
    ['quote twenty five hard hats at 32 dollars for Bayline Air', 'cotizar | 25×Hard hats@32 | cliente=Bayline Air | moneda=USD'],
    ['quote a website for 3,000 dollars', 'cotizar | 1×Website@3000 | moneda=USD'],
    ['quote 4 garage doors at 1,250 and 2 openers at 300 with 10% off plus 7% tax', 'cotizar | 4×Garage doors@1250+2×Openers@300 | desc=10 | iva=7'],
    ['I need an estimate', 'cotizar | ∅'],
    ['quote 12 lunches', 'cotizar | 12×Lunches@0'],
    ['12 mugs at 9 dollars', 'cotizar | 12×Mugs@9 | moneda=USD'],
  ])
  corre('zh', [
    ['报价20件T恤，每件18美元，给圣何塞学校', 'cotizar | 20×T恤@18 | cliente=圣何塞学校 | moneda=USD'],
    ['给海湾公司报价十把椅子，单价80美元', 'cotizar | 10×椅子@80 | cliente=海湾公司 | moneda=USD'],
    ['做一个报价', 'cotizar | ∅'],
  ])
})

test('corrige la cotización que está en pantalla', () => {
  const ctx = { vista: 'cotizacion', renglon: { que: 'Camisetas', cantidad: 20, precio: 18500 }, moneda: 'COP' }
  corre('es', [
    ['mejor 30', 'ajustar | cantidad=30'],
    ['que sean 25', 'ajustar | cantidad=25'],
    ['cámbialo a 15.000', 'ajustar | precio=15000'],
    ['a 17 mil cada una', 'ajustar | precio=17000'],
    ['agrega 5 gorras a 12.000', 'ajustar | +5×Gorras@12000'],
    ['y 5 gorras a 12.000', 'ajustar | +5×Gorras@12000'],
    ['ponle 10 % de descuento', 'ajustar | desc=10'],
    ['con iva', 'ajustar | iva=19'],
    ['sin iva', 'ajustar | iva=0'],
    ['sin descuento', 'ajustar | desc=0'],
    ['es para la Clínica Norte', 'ajustar | cliente=Clínica Norte'],
    ['quita las gorras', 'ajustar | quita=gorras'],
    ['quita la segunda', 'ajustar | quita=2'],
    ['agrega 10 más', 'ajustar | cantidad=30'],
    ['apruébala', 'si'],
    ['sí, dale', 'si'],
    ['cancela', 'no'],
    ['no, mejor 40', 'ajustar | cantidad=40'],
    ['qué tengo pendiente', 'lista | de=todo'],
    ['recuérdame llamar a Ana', 'tarea | que=Llamar a Ana'],
    ['agenda una cita mañana a las 3', 'cita | tipo=Cita | 26/12 15:00'],
    ['cotiza 3 sillas a 90 mil', 'cotizar | 3×Sillas@90000'],
  ], ctx)
  corre('es', [['18.500', 'ajustar | precio=18500'], ['a 20 mil', 'ajustar | precio=20000'], ['veinte mil pesos', 'ajustar | precio=20000 | moneda=COP']], { vista: 'cotizacion', falta: 'precio', renglon: { que: 'Camisetas', cantidad: 20, precio: 0 } })
  corre('es', [['20 camisetas a 18.500', 'ajustar | +20×Camisetas@18500'], ['20 camisetas', 'ajustar | +20×Camisetas@0'], ['camisetas', 'ajustar | +1×Camisetas@0']], { vista: 'cotizacion', falta: 'renglones' })
  corre('en', [
    ['make it 30', 'ajustar | cantidad=30'],
    ['at 15 each', 'ajustar | precio=15'],
    ['add 5 caps at 12', 'ajustar | +5×Caps@12'],
    ['10% off', 'ajustar | desc=10'],
    ['approve it', 'si'],
    ['yes', 'si'],
    ['remove the caps', 'ajustar | quita=caps'],
  ], { vista: 'cotizacion', renglon: { que: 'Shirts', cantidad: 20, precio: 18.5 }, moneda: 'USD' })
})

test('agenda: con quién, cuándo y para qué', () => {
  corre('es', [
    ['agéndame una cita el martes a las 3 con Laura', 'cita | tipo=Cita | con=Laura | 29/12 15:00'],
    ['Agenda reunión con el doctor Pérez mañana a las 10 y media para revisar la propuesta', 'cita | tipo=Reunión | con=el doctor Pérez | motivo=revisar la propuesta | 26/12 10:30'],
    ['pon una cita el 5 de enero a las 4 de la tarde', 'cita | tipo=Cita | 05/01 16:00'],
    ['programa una visita técnica el jueves a las 9', 'cita | tipo=Visita | motivo=técnica | 31/12 09:00'],
    ['almuerzo con Pedro mañana a la 1', 'cita | tipo=Almuerzo | con=Pedro | 26/12 13:00'],
    ['cita con Lucas el lunes', 'cita | tipo=Cita | con=Lucas | 28/12 09:00?'],
    ['agenda una llamada de media hora con Mónica el viernes a las 11', 'cita | tipo=Llamada | con=Mónica | min=30 | 01/01 11:00'],
    ['quiero una cita', 'cita | tipo=Cita'],
    ['resérvame el miércoles en la tarde con María de los Ángeles', 'cita | con=María de los Ángeles | 30/12 15:00?'],
  ])
  corre('en', [
    ['schedule a meeting with Laura on Tuesday at 3', 'cita | tipo=Meeting | con=Laura | 29/12 15:00'],
    ['book a call with Dr. Perez tomorrow at 10:30 am about the proposal', 'cita | tipo=Call | con=Dr. Perez | motivo=the proposal | 26/12 10:30'],
    ['set up a visit next Thursday at noon', 'cita | tipo=Visit | 31/12 12:00'],
    ['lunch with Pedro tomorrow at 1', 'cita | tipo=Lunch | con=Pedro | 26/12 13:00'],
  ])
  corre('zh', [['明天下午三点和Laura开会', 'cita | tipo=会议 | con=Laura | 26/12 15:00'], ['下周二上午10点预约', 'cita | tipo=预约 | 29/12 10:00']])
  corre('es', [
    ['a las 4', 'mover | 25/12 16:00'],
    ['mejor el miércoles', 'mover | 30/12 09:00?'],
    ['mejor a las 5 y media', 'mover | 25/12 17:30'],
    ['con Andrés', 'mover | con=Andrés'],
    ['que dure una hora', 'mover | min=60'],
    ['sí', 'si'],
    ['guárdala', 'si'],
    ['no', 'no'],
    ['cotiza 3 sillas a 90 mil', 'cotizar | 3×Sillas@90000'],
  ], { vista: 'cita' })
  corre('es', [['4', 'mover | 25/12 16:00'], ['a las 9 de la mañana', 'mover | 26/12 09:00']], { vista: 'cita', falta: 'cuando' })
})

test('tareas: guarda, lista, completa y borra', () => {
  corre('es', [
    ['recuérdame llamar a Ana', 'tarea | que=Llamar a Ana'],
    ['Recuérdame llamar a Ana mañana a las 9', 'tarea | que=Llamar a Ana | 26/12 09:00'],
    ['recuérdame mañana pagar la luz', 'tarea | que=Pagar la luz | 26/12 09:00?'],
    ['agrega una tarea: enviar la propuesta', 'tarea | que=Enviar la propuesta'],
    ['tengo que comprar pintura', 'tarea | que=Comprar pintura'],
    ['anota comprar café', 'tarea | que=Comprar café'],
    ['no olvidar la reunión del lunes', 'tarea | que=La reunión | 28/12 09:00?'],
    ['recuérdame en 10 minutos sacar el pan', 'tarea | que=Sacar el pan | 25/12 14:42'],
    ['qué tengo pendiente', 'lista | de=todo'],
    ['¿Qué tengo pendiente hoy?', 'lista | de=todo'],
    ['mis tareas', 'lista | de=tareas'],
    ['muéstrame mis citas', 'lista | de=citas'],
    ['mis cotizaciones', 'lista | de=cotizaciones'],
    ['qué hay para hoy', 'lista | de=todo'],
    ['resumen del día', 'lista | de=todo'],
    ['marca la primera como hecha', 'hecha | n=1'],
    ['ya llamé a Ana', 'hecha | que=llame a ana'],
    ['completa la segunda tarea', 'hecha | n=2'],
    ['borra la última', 'quitar | n=-1'],
    ['borra todo', 'borrar'],
    ['ponme una alarma a las 5', 'tarea | que=Alarma | 25/12 17:00'],
  ])
  corre('en', [
    ['remind me to call Ana', 'tarea | que=Call Ana'],
    ['remind me to pay the rent tomorrow at 9', 'tarea | que=Pay the rent | 26/12 09:00'],
    ['add a task: send the proposal', 'tarea | que=Send the proposal'],
    ['what do I have pending', 'lista | de=todo'],
    ['show me my tasks', 'lista | de=tareas'],
    ['mark the first one as done', 'hecha | n=1'],
    ['delete everything', 'borrar'],
  ])
  corre('zh', [['提醒我明天上午9点给Ana打电话', 'tarea | que=给Ana打电话 | 26/12 09:00'], ['我有什么待办', 'lista | de=todo']])
})

test('tiempo: arranca, alarga, pausa y sigue', () => {
  corre('es', [
    ['pon un temporizador de 5 minutos', 'tiempo | seg=300'],
    ['cuenta media hora', 'tiempo | seg=1800'],
    ['avísame en 10 minutos', 'tiempo | seg=600'],
    ['avísame en 10 minutos para sacar el pan', 'tiempo | seg=600 | nombre=Sacar el pan'],
    ['pomodoro', 'tiempo | seg=1500'],
    ['cinco minutos', 'tiempo | seg=300'],
    ['un temporizador', 'tiempo | seg=0'],
  ])
  corre('en', [['set a timer for 5 minutes', 'tiempo | seg=300'], ['25-minute timer', 'tiempo | seg=1500'], ['timer', 'tiempo | seg=0'], ['half an hour', 'tiempo | seg=1800']])
  corre('zh', [['计时五分钟', 'tiempo | seg=300']])
  corre('es', [['pausa', 'pausa'], ['sigue', 'sigue'], ['agrega 2 minutos', 'alargar | seg=120'], ['dame 5 minutos más', 'alargar | seg=300'], ['cancela', 'no'], ['cuánto falta', 'resta']], { vista: 'tiempo' })
})

test('llegada, notas, cuentas y preguntas', () => {
  corre('es', [
    ['ya llegué', 'llegada'],
    ['registra mi llegada', 'llegada'],
    ['registra mi salida', 'salida'],
    ['me voy', 'salida'],
    ['toma nota', 'nota'],
    ['toma nota: el cliente quiere la web en azul', 'nota | texto=El cliente quiere la web en azul'],
    ['anota que quedamos en enviar la propuesta el viernes', 'nota | texto=Quedamos en enviar la propuesta el viernes'],
    ['empieza la reunión', 'nota'],
    ['cuánto es el 19% de 2.400.000', 'calculo | valor=456000'],
    ['cuánto es 15 por 23', 'calculo | valor=345'],
    ['1200 entre 4', 'calculo | valor=300'],
    ['suma 3500 más 4200', 'calculo | valor=7700'],
    ['la mitad de 90', 'calculo | valor=45'],
    ['cuánto es 100 más 19%', 'calculo | valor=119'],
    ['dos más tres por cuatro', 'calculo | valor=14'],
    ['qué hora es', 'hora'],
    ['¿Qué día es hoy?', 'fecha'],
    ['qué puedes hacer', 'ayuda'],
    ['ayuda', 'ayuda'],
    ['¿quién eres?', 'quien'],
    ['qué hace OCEAN', 'ocean'],
    ['cuánto cuesta', 'precio'],
    ['dónde lo compro', 'precio'],
    ['quiero hablar con una persona', 'persona'],
    ['va a llover mañana', 'clima'],
    ['hola', 'saludo'],
    ['buenas tardes', 'saludo'],
    ['gracias', 'gracias'],
    ['chao', 'adios'],
    ['silencio', 'sonido | si=false'],
    ['activa la voz', 'sonido | si=true'],
    ['inicio', 'inicio'],
    ['asdkjh qweoiu', 'nose'],
    ['', 'nose'],
    ['...', 'nose'],
  ])
  corre('en', [
    ['I just arrived', 'llegada'],
    ['check me out', 'salida'],
    ['take a note: the client wants it in blue', 'nota | texto=The client wants it in blue'],
    ['what is 15 times 23', 'calculo | valor=345'],
    ['how much is 19% of 2400', 'calculo | valor=456'],
    ['what time is it', 'hora'],
    ['what can you do', 'ayuda'],
    ['who are you', 'quien'],
    ['what does OCEAN do', 'ocean'],
    ['how much does it cost', 'precio'],
    ['hello', 'saludo'],
    ['thanks', 'gracias'],
    ['blah foo', 'nose'],
  ])
  corre('zh', [['现在几点', 'hora'], ['你能做什么', 'ayuda'], ['我到了', 'llegada'], ['你好', 'saludo'], ['15乘23等于多少', 'calculo | valor=345']])
})

test('como habla la gente: 70 frases en español, 54 en inglés y 27 en chino', () => {
  corre('es', [
    ['Cotíceme 50 almuerzos ejecutivos a 14.900 para la empresa Alfa Seguridad', 'cotizar | 50×Almuerzos ejecutivos@14900 | cliente=Alfa Seguridad'],
    ['buenas necesito que me cotice veinte sillas plásticas a treinta y cinco mil', 'cotizar | 20×Sillas plásticas@35000'],
    ['una cotización de ladrillos, 500 a 1.200', 'cotizar | 500×Ladrillos@1200'],
    ['cotiza 500 ladrillos a 1200 pesos y 20 bultos de cemento a 32 mil para la obra de Jamundí', 'cotizar | 500×Ladrillos@1200+20×Bultos de cemento@32000 | cliente=Obra de Jamundí | moneda=COP'],
    ['cotiza el mantenimiento de 4 aires acondicionados a 120.000 cada uno', 'cotizar | 4×Mantenimiento de aires acondicionados@120000'],
    ['me cotizas por favor 2 pasabocas de 50 mil', 'cotizar | 2×Pasabocas@50000'],
    ['cotizame 1 logo a 800 mil', 'cotizar | 1×Logo@800000'],
    ['cuánto sale 20 camisetas a 18.500', 'cotizar | 20×Camisetas@18500'],
    ['hágame un presupuesto para pintar una casa, 120 metros a 18.000 el metro', 'cotizar | 120×Pintar una casa@18000'],
    ['cotiza 15 pares de guantes a 9.500 con 5% de descuento', 'cotizar | 15×Pares de guantes@9500 | desc=5'],
    ['cotiza servicio de aseo por 1.200.000 mensual para Edificio Torre Azul', 'cotizar | 1×Servicio de aseo@1200000 | cliente=Edificio Torre Azul'],
    ['cotiza 3 meses de pauta a 1.500.000 al mes', 'cotizar | 3×Meses de pauta@1500000'],
    ['50 empanadas a 2.500 y 10 gaseosas a 4.000', 'cotizar | 50×Empanadas@2500+10×Gaseosas@4000'],
    ['vendí 3 cascos a 45.000', 'cotizar | 3×Cascos@45000'],
    ['cotízale 10 camisas a 60.000 a María Gómez', 'cotizar | 10×Camisas@60000 | cliente=María Gómez'],
    ['prepárame una cotización de 30 botellas de aceite a $22.000 más IVA', 'cotizar | 30×Botellas de aceite@22000 | iva=19'],
    ['agéndame con Carlos mañana a las 2', 'cita | con=Carlos | 26/12 14:00'],
    ['quiero reunirme con Diana el próximo lunes a las 8 am', 'cita | con=Diana | 28/12 08:00'],
    ['necesito una cita médica el 12 de enero a las 7:30 de la mañana', 'cita | tipo=Cita médica | 12/01 07:30'],
    ['agenda la entrega del pedido el sábado a mediodía', 'cita | motivo=entrega del pedido | 26/12 12:00'],
    ['tengo reunión con el equipo el lunes a las 9', 'cita | tipo=Reunión | con=el equipo | 28/12 09:00'],
    ['pon en la agenda llamar a Andrés el martes a las 10', 'cita | motivo=llamar a Andrés | 29/12 10:00'],
    ['anótame una cita con Rosa a las 6', 'cita | tipo=Cita | con=Rosa | 25/12 18:00'],
    ['cancela la cita', 'quitar | cosa=cita'],
    ['recuérdame que tengo que pagar la nómina el 30', 'tarea | que=Pagar la nómina | 30/12 09:00?'],
    ['recuérdame a las 5 recoger a los niños', 'tarea | que=Recoger a los niños | 25/12 17:00'],
    ['que no se me olvide comprar leche', 'tarea | que=Comprar leche'],
    ['agrega comprar tornillos a la lista', 'tarea | que=Comprar tornillos'],
    ['nueva tarea revisar el inventario', 'tarea | que=Revisar el inventario'],
    ['apunta que Pedro debe 200 mil', 'nota | texto=Pedro debe 200 mil'],
    ['pon 10 minutos', 'tiempo | seg=600'],
    ['pon un cronómetro de 3 minutos', 'tiempo | seg=180'],
    ['cuéntame 45 segundos', 'tiempo | seg=45'],
    ['despiértame en 20 minutos', 'tiempo | seg=1200'],
    ['modo enfoque 50 minutos', 'tiempo | seg=3000'],
    ['pon pomodoro', 'tiempo | seg=1500'],
    ['¿cuántas tareas tengo?', 'lista | de=tareas'],
    ['qué me falta por hacer', 'lista | de=todo'],
    ['cómo va el día', 'lista | de=todo'],
    ['cuánto llevo cotizado', 'lista | de=cotizaciones'],
    ['acabo de llegar', 'llegada'],
    ['marcar entrada', 'llegada'],
    ['registrar salida', 'salida'],
    ['cuánto es 3 por 4 más 2', 'calculo | valor=14'],
    ['cuánto es el 10 por ciento de 50 mil', 'calculo | valor=5000'],
    ['divide 1500 entre 3', 'calculo | valor=500'],
    ['cuánto es 25 más 30', 'calculo | valor=55'],
    ['quién te hizo', 'ocean'],
    ['eres chatgpt', 'quien'],
    ['qué es esto', 'quien'],
    ['para qué sirves', 'ayuda'],
    ['cómo te llamas', 'quien'],
    ['me llamas', 'persona'],
    ['quiero comprarlo', 'precio'],
    ['cuánto vale el gadget', 'precio'],
    ['habla más duro', 'sonido | si=true'],
    ['no entendí', 'repite'],
    ['muchas gracias', 'gracias'],
    ['vale', 'si'],
    ['ok', 'si'],
    ['no gracias', 'no'],
    ['empezar de nuevo', 'borrar'],
    ['la primera ya está', 'hecha | n=1'],
    ['te amo', 'gracias'],
    ['qué opinas de la política', 'nose'],
    ['mándale un whatsapp a Juan', 'afuera | que=Mándale un whatsapp a Juan'],
    ['envía un correo a Laura', 'afuera | que=Envía un correo a Laura'],
    ['comparte el acta por correo', 'enviar | por=correo | que=Comparte el acta por correo'],
    ['mándale la cotización a Pedro por WhatsApp', 'enviar | por=whatsapp | que=Mándale la cotización a Pedro por WhatsApp'],
    ['tengo que enviar la cotización', 'tarea | que=Enviar la cotización'],
    ['llama a Mónica', 'afuera | que=Llama a Mónica'],
    ['prende las luces', 'afuera | que=Prende las luces'],
    ['cuál es la capital de Francia', 'clima'],
  ])
  corre('en', [
    ['Quote me 50 boxed lunches at 14.90 for Alpha Security', 'cotizar | 50×Boxed lunches@14.9 | cliente=Alpha Security'],
    ['hey can you quote 20 plastic chairs at thirty five dollars', 'cotizar | 20×Plastic chairs@35 | moneda=USD'],
    ['I need a quote for replacing a garage door for $1,800', 'cotizar | 1×Replacing a garage door@1800 | moneda=USD'],
    ['quote the installation of 4 AC units at 1200 each for Miami Homes', 'cotizar | 4×Installation of AC units@1200 | cliente=Miami Homes'],
    ['give me a price on 3 websites at 2500', 'cotizar | 3×Websites@2500'],
    ['estimate for painting 120 square feet at 3 dollars a square foot', 'cotizar | 120×Square feet@3 | moneda=USD'],
    ['20 shirts at 18.50', 'cotizar | 20×Shirts@18.5'],
    ['quote 2 hours of consulting at 90 an hour', 'cotizar | 2×Hours of consulting@90'],
    ['50 tacos at $3 and 10 sodas at $2', 'cotizar | 50×Tacos@3+10×Sodas@2 | moneda=USD'],
    ['quote 12 hats at 15 plus tax', 'cotizar | 12×Hats@15 | iva=7'],
    ['book me with Carlos tomorrow at 2', 'cita | con=Carlos | 26/12 14:00'],
    ['I want to meet with Diana next Monday at 8 am', 'cita | con=Diana | motivo=meet | 28/12 08:00'],
    ['dentist appointment january 12 at 7:30 am', 'cita | tipo=Dentist appointment | 12/01 07:30'],
    ['schedule the delivery on Saturday at noon', 'cita | motivo=delivery | 26/12 12:00'],
    ['I have a meeting with the team Monday at 9', 'cita | tipo=Meeting | con=the team | 28/12 09:00'],
    ['put on the calendar call Andrew Tuesday at 10', 'cita | tipo=Call | motivo=Andrew | 29/12 10:00'],
    ['cancel the appointment', 'quitar | cosa=cita'],
    ['remind me to pay payroll on the 30th', 'tarea | que=Pay payroll | 30/12 09:00?'],
    ['remind me at 5 to pick up the kids', 'tarea | que=Pick up the kids | 25/12 17:00'],
    ['don\'t let me forget to buy milk', 'tarea | que=Buy milk'],
    ['add buy screws to my list', 'tarea | que=Buy screws'],
    ['new task review the inventory', 'tarea | que=Review the inventory'],
    ['note that Peter owes 200', 'nota | texto=Peter owes 200'],
    ['10 minutes', 'tiempo | seg=600'],
    ['set a 3 minute timer', 'tiempo | seg=180'],
    ['wake me up in 20 minutes', 'tiempo | seg=1200'],
    ['focus for 50 minutes', 'tiempo | seg=3000'],
    ['how many tasks do I have', 'lista | de=tareas'],
    ['what\'s left to do', 'lista | de=todo'],
    ['how\'s my day looking', 'lista | de=todo'],
    ['I\'m here', 'llegada'],
    ['clock in', 'llegada'],
    ['log my departure', 'salida'],
    ['what\'s 3 times 4 plus 2', 'calculo | valor=14'],
    ['10 percent of 50 thousand', 'calculo | valor=5000'],
    ['divide 1500 by 3', 'calculo | valor=500'],
    ['who made you', 'ocean'],
    ['are you chatgpt', 'quien'],
    ['what is this', 'quien'],
    ['what\'s your name', 'quien'],
    ['call me', 'persona'],
    ['I want to buy it', 'precio'],
    ['speak louder', 'sonido | si=true'],
    ['I didn\'t hear you', 'repite'],
    ['thank you so much', 'gracias'],
    ['no thanks', 'no'],
    ['start over', 'borrar'],
    ['the first one is done', 'hecha | n=1'],
    ['text Juan', 'afuera | que=Text Juan'],
    ['send an email to Laura', 'afuera | que=Send an email to Laura'],
    ['call Monica', 'afuera | que=Call Monica'],
    ['turn on the lights', 'afuera | que=Turn on the lights'],
    ['what\'s the capital of France', 'clima'],
    ['schedule lunch with Ana Friday at 1', 'cita | tipo=Lunch | con=Ana | 01/01 13:00'],
  ])
  corre('zh', [
    ['报价20件T恤每件18美元', 'cotizar | 20×T恤@18 | moneda=USD'],
    ['给圣何塞学校报价20件T恤,每件18', 'cotizar | 20×T恤@18 | cliente=圣何塞学校'],
    ['请帮我报价5台空调单价1200美元', 'cotizar | 5×空调@1200 | moneda=USD'],
    ['报价一个网站3000美元', 'cotizar | 1×网站@3000 | moneda=USD'],
    ['二十把椅子每把八十美元', 'cotizar | 20×椅子@80 | moneda=USD'],
    ['明天上午十点和李先生开会', 'cita | tipo=会议 | con=李先生 | 26/12 10:00'],
    ['预约下周三下午两点半', 'cita | tipo=预约 | 30/12 14:30'],
    ['1月5日下午四点见张总', 'cita | motivo=见张总 | 05/01 16:00'],
    ['提醒我五点接孩子', 'tarea | que=接孩子 | 25/12 17:00'],
    ['提醒我买牛奶', 'tarea | que=买牛奶'],
    ['计时十分钟', 'tiempo | seg=600'],
    ['倒计时3分钟', 'tiempo | seg=180'],
    ['我有哪些任务', 'lista | de=tareas'],
    ['今天有什么安排', 'lista | de=todo'],
    ['打卡', 'llegada'],
    ['下班', 'salida'],
    ['3乘4加2', 'calculo | valor=14'],
    ['2400的19%', 'calculo | valor=456'],
    ['现在几点了', 'hora'],
    ['今天几号', 'fecha'],
    ['你是谁', 'quien'],
    ['OCEAN是做什么的', 'ocean'],
    ['多少钱', 'precio'],
    ['联系客服', 'persona'],
    ['谢谢', 'gracias'],
    ['取消', 'no'],
    ['好的', 'si'],
  ])
})

test('servicios por horas: la cantidad son horas y el temporizador sigue siendo temporizador', () => {
  const h = { es: { vista: 'cotizacion', renglon: { que: 'Horas de consultoría', cantidad: 10, precio: 80000 }, moneda: 'COP' }, en: { vista: 'cotizacion', renglon: { que: 'Hours of consulting', cantidad: 10, precio: 80 }, moneda: 'USD' }, zh: { vista: 'cotizacion', renglon: { que: '咨询（小时）', cantidad: 10, precio: 80 }, moneda: 'USD' } }
  corre('es', [['cotiza 10 horas de consultoría a 80.000', 'cotizar | 10×Horas de consultoría@80000'], ['cotiza 8 horas de clase de inglés a 45 mil para Sara', 'cotizar | 8×Horas de clase de inglés@45000 | cliente=Sara']])
  corre('es', [
    ['mejor 12 horas', 'ajustar | cantidad=12'],
    ['que sean 15 horas', 'ajustar | cantidad=15'],
    ['15 horas', 'ajustar | cantidad=15'],
    ['agrega 2 horas de diseño a 90.000', 'ajustar | +2×Horas de diseño@90000'],
    ['cuenta 2 horas', 'tiempo | seg=7200'],
  ], h.es)
  corre('en', [['make it 12 hours', 'ajustar | cantidad=12'], ['12 hours', 'ajustar | cantidad=12'], ['count 5 minutes', 'tiempo | seg=300']], h.en)
  corre('zh', [['报价10小时咨询，每小时80美元', 'cotizar | 10×咨询（小时）@80 | moneda=USD']])
  corre('zh', [['改成12小时', 'ajustar | cantidad=12'], ['计时5分钟', 'tiempo | seg=300']], h.zh)
})

test('mezcla de idiomas: en la página en español entiende inglés, y al revés', () => {
  corre('es', [['remind me to call Ana', 'tarea | que=Call Ana'], ['what time is it', 'hora'], ['明天下午三点和Laura开会', 'cita | tipo=会议 | con=Laura | 26/12 15:00']])
  corre('en', [['cotiza 20 camisetas a 18.500', 'cotizar | 20×Camisetas@18500'], ['qué hora es', 'hora']])
})

test('con mayúscula y punto final, como lo escribe el dictado, se entiende igual', () => {
  const sin = (o) => JSON.stringify(o, (k, v) => (k === 'usa' ? undefined : typeof v === 'string' ? v.toLowerCase().replace(/[.。]+$/, '').trim() : v))
  const src = ['gadget-entiende', 'gadget-sistema', 'gadget-vida'].map((f) => readFileSync(new URL(`./${f}.test.mjs`, import.meta.url), 'utf8')).join('\n')
  const frases = [...new Set([...src.matchAll(/\['((?:[^'\\\n]|\\.){2,120})',/g)].map((m) => m[1].replace(/\\'/g, "'")))]
  assert.ok(frases.length > 900, `${frases.length} frases`)
  for (const f of frases) {
    const l = /\p{Script=Han}/u.test(f) ? 'zh' : /[áéíóúñ¿¡]|\b(?:el|la|los|las|de|un|una|para|con|que|me|mi|a|en|sin|cotiza|cita|cuenta|tarea|agrega|mejor|quita)\b/i.test(f) ? 'es' : 'en'
    const escrita = l === 'zh' ? `${f}。` : `${f[0].toUpperCase()}${f.slice(1)}.`
    assert.equal(sin(entender(escrita, l, AHORA, {})), sin(entender(f, l, AHORA, {})), `«${escrita}»`)
  }
})

test('el día de la semana con su número: manda la fecha, y no queda repetido en el asunto', () => {
  corre('es', [
    ['cita con Laura el martes 5 de enero a las 3', 'cita | tipo=Cita | con=Laura | 05/01 15:00'],
    ['cita el martes 5 a las 3 con Ana', 'cita | tipo=Cita | con=Ana | 05/01 15:00'],
    ['cita con Ana el martes, 5 de enero, a las 3:00 p. m.', 'cita | tipo=Cita | con=Ana | 05/01 15:00'],
    ['recuérdame pagar la luz el martes 5 de enero', 'tarea | que=Pagar la luz | 05/01 09:00?'],
    // si el número no cae ese día, no era una fecha
    ['cita con Laura el jueves a las 7', 'cita | tipo=Cita | con=Laura | 31/12 07:00'],
    ['cotiza para el martes 20 camisetas a 18.500', 'cotizar | 20×Camisetas@18500'],
  ])
  corre('en', [
    ['meeting with Laura on Tuesday, January 5 at 3', 'cita | tipo=Meeting | con=Laura | 05/01 15:00'],
    ['meeting with Laura Tuesday the 5th at 3 pm', 'cita | tipo=Meeting | con=Laura | 05/01 15:00'],
    ['book a call with Mike on Monday 4 January at 10', 'cita | tipo=Call | con=Mike | 04/01 10:00'],
  ])
  corre('zh', [
    ['1月5日周二下午三点和Laura开会', 'cita | tipo=会议 | con=Laura | 05/01 15:00'],
    ['周二1月5日下午三点和Laura开会', 'cita | tipo=会议 | con=Laura | 05/01 15:00'],
  ])
})
