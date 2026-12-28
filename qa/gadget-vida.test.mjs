/**
 * El gadget con gente de verdad: conversaciones como las que haría quien lo prueba en la calle, sin leer las sugerencias.
 * Salieron de probarlo a mano el 27-dic-2026, cuando Juan Diego avisó que fallaba: la mayoría se entendía mal o no se entendía.
 *
 * Cada charla es un arreglo de renglones: [lo que dice, qué hizo, algo que tiene que estar en la respuesta]. El reloj va en el
 * domingo 27 de diciembre de 2026, 10:05 a. m., en Colombia. Si alguien reporta una frase, se agrega aquí con lo que esperaba.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crearSistema } from '../src/v19/gadget/sistema.ts'
import { llano, milesJuntos, numeros } from '../src/v19/gadget/numeros.ts'

// quien publica corre esto en otro país: la hora de la persona es la de Colombia, sea cual sea la de la máquina
process.env.TZ = 'America/Bogota'
const INICIO = new Date(2026, 11, 27, 10, 5).getTime()
function platica(lang, charlas, op = {}) {
  const mal = []
  for (const charla of charlas) {
    let t = INICIO
    const S = crearSistema({ lang, ahora: () => t, enCasa: lang === 'es', ...op })
    for (const [frase, hizo, dice] of charla) {
      const r = frase[0] === '#' ? S.tocar(frase.slice(1)) : S.decir(frase)
      t += 4000
      const bien = r && (Array.isArray(hizo) ? hizo.includes(r.hizo) : r.hizo === hizo) && (!dice || (dice instanceof RegExp ? dice.test(r.texto) : r.texto.includes(dice)))
      if (!bien) {
        mal.push(`«${frase}»\n    hizo     ${r?.hizo}: ${r?.texto}\n    esperaba ${hizo}${dice ? `: ${dice}` : ''}`)
        break
      }
    }
  }
  assert.equal(mal.length, 0, `${mal.length} de ${charlas.length}\n  ` + mal.join('\n  '))
}

test('números como se dicen: miles con espacio, «dieciocho quinientos», «dos millones trescientos»', () => {
  const n = (s, l = 'es') => numeros(llano(milesJuntos(s)), l).map((x) => x.v).join(' ')
  for (const [s, v] of [
    ['a 18 500', '18500'], ['20 camisetas a 18 500 y 5 gorras a 12 000', '20 18500 5 12000'], ['a dieciocho quinientos', '18500'], ['a 18 quinientos', '18500'],
    ['cuarenta y cinco quinientos', '45500'], ['2 millones 300', '2300000'], ['un millón doscientos', '1200000'], ['dos millones quinientos mil', '2500000'],
    ['18 mil 500', '18500'], ['a 90 mil 4 veces', '90000 4'], ['noventa mil cuatro veces', '90000 4'], ['5 barras de chocolate', '5'], ['20 barras', '20000'],
    ['300 555 0199', '300 555 199'], ['mil doscientos', '1200'], ['dos mil quinientos', '2500'],
  ]) assert.equal(n(s), v, s)
})

test('cotizar en Colombia: los precios sin moneda van en pesos, y nadie cobra 18 pesos', () => {
  platica('es', [
    [['cotiza 100 empanadas a 800', 'cotiza', '$ 80.000']],
    [['cotiza 100 hojas a 500', 'cotiza', '$ 50.000']],
    [['20 camisetas a 18', 'cotiza', '$ 360.000']],
    [['cotiza 20 camisetas a dieciocho quinientos', 'cotiza', '$ 370.000']],
    [['cotiza cinco almuerzos a veinte', 'cotiza', '$ 100.000']],
    [['cotiza una consultoría en 1500 dólares', 'cotiza', 'US$ 1.500']],
    [['cotiza 20 camisetas a 18 500', 'cotiza', '$ 370.000'], ['sí', 'cotiza_aprobada', '$ 370.000'], ['descárgala', 'pdf'], ['cotiza 10 gorras a 12 mil', 'cotiza', '$ 120.000'], ['dale', 'cotiza_aprobada', '$ 120.000']],
    [['cotiza un plan de contenido mensual en 1 millón 800', 'cotiza', '$ 1.800.000']],
    [['cotiza el servicio de aseo a 90 mil 4 veces al mes', 'cotiza', '$ 90.000']],
  ])
  // fuera de Colombia sigue la regla de siempre
  platica('es', [[['cotiza 20 camisetas a 18', 'cotiza', 'US$ 360']], [['cotiza 20 camisetas a 18.500', 'cotiza', '$ 370.000']]], { enCasa: false })
})

test('una cotización de principio a fin, dicha a pedazos', () => {
  platica('es', [
    [
      ['necesito que me ayudes con una cotización', 'cotiza_pregunta', 'Qué cotizo'], ['claro es para una empresa de eventos', 'cotiza_pregunta', 'Qué cotizo'], ['son 10 mesas', 'cotiza_pregunta', 'precio'],
      ['a 45 mil', 'cotiza', '$ 450.000 para Empresa de eventos'], ['y 80 sillas a 3 mil', 'cotiza_cambio', '$ 690.000'], ['cuánto da', 'cotiza', '$ 690.000'],
      ['hazle el 5 por ciento de descuento por favor', 'cotiza_cambio', '$ 655.500'], ['perfecto apruébala', 'cotiza_aprobada', '$ 655.500'],
      ['ahora agéndame la entrega para el jueves a las 8 de la mañana', 'cita', /Entrega, jueves, 31 de diciembre, 8:00/], ['sí', 'cita_agendada'],
      ['y recuérdame el miércoles llamar para confirmar', 'tarea', 'Anotado: llamar para confirmar'], ['qué tengo esta semana', 'busca', /Entrega, jue 8:00 a\. m\.; llamar para confirmar/],
      ['cuánto falta para la entrega', 'busca', '3 días'],
    ],
    [['quiero hacer una cotización', 'cotiza_pregunta'], ['camisetas', 'cotiza_pregunta', '¿Cuántas camisetas?'], ['20', 'cotiza_pregunta', 'precio'], ['18500', 'cotiza', '$ 370.000'], ['sí', 'cotiza_aprobada']],
    [['cotiza camisetas', 'cotiza_pregunta', 'Cuántas'], ['20 a 18.500', 'cotiza', '$ 370.000']],
    [['cotiza computadores a 2 millones', 'cotiza_pregunta', '¿Cuántos computadores?'], ['5', 'cotiza', '$ 10.000.000']],
    [['cotiza una torta y dos cajas de vino a 60 mil', 'cotiza_pregunta', 'Torta: ¿a qué precio?'], ['85 mil', 'cotiza', '$ 205.000']],
    [['necesito cotizarle a un cliente 5 lámparas de 80 mil', 'cotiza', '$ 400.000'], ['cuánto sería el iva', 'parte', '$ 76.000'], ['ponle descuento', 'cotiza_pregunta', 'por ciento'], ['del 10', 'cotiza_cambio', '$ 360.000'], ['cobra también la instalación en 150 mil', 'cotiza_cambio', '$ 495.000'], ['quita la instalación', 'cotiza_cambio', '$ 360.000']],
  ])
})

test('corregir sin que se enrede: nombres, porcentajes, partes y lo que no va en una cotización', () => {
  platica('es', [
    [['me puedes cotizar 200 volantes a 300 pesos', 'cotiza', '$ 60.000'], ['el precio es 250', 'cotiza_cambio', '$ 50.000'], ['ponle el nombre de Carlos Pérez', 'cotiza', 'para Carlos Pérez'], ['aprobar', 'cotiza_aprobada', '$ 50.000']],
    [['cotiza 3 pizzas a 45 mil', 'cotiza'], ['cámbiale el nombre a cliente Andrés', 'cotiza', 'para Andrés.'], ['ponle fecha', 'no_campo'], ['agrégale el logo', 'no_campo'], ['cuántas pizzas son', 'cotiza', '$ 135.000'], ['apruébala', 'cotiza_aprobada', '$ 135.000']],
    [['cotiza el arriendo de un apartamento a 2 millones 500 mil', 'cotiza', '$ 2.500.000'], ['no, son 2 millones 300', 'cotiza_cambio', '$ 2.300.000'], ['súbele el 10 por ciento', 'cotiza_cambio', '$ 2.530.000']],
    [['cotiza 5 computadores a 3 millones 200 mil', 'cotiza', '$ 16.000.000'], ['cuánto es la mitad', 'parte', '$ 8.000.000'], ['divídelo en 4 cuotas', 'parte', '$ 4.000.000'], ['cuánto es el total', 'cotiza', '$ 16.000.000']],
    // otra pregunta es otra cuenta, no una más en la misma
    [['necesito una cotización para 100 almuerzos a 15 mil', 'cotiza', '$ 1.500.000'], ['cuánto me valen 30 camisetas a 25 mil', 'cotiza', '$ 750.000'], ['hazme la cuenta de 12 sillas a 85 mil y 3 mesas a 220 mil', 'cotiza', '$ 1.680.000']],
    [['cotiza 10 cafés a 4500', 'cotiza'], ['sí', 'cotiza_aprobada'], ['30 camisetas a 25 mil', 'cotiza', '$ 750.000']],
    [['nueva cotización', 'cotiza_pregunta'], ['borra la cotización', 'cotiza_borrada']],
    [['cotiza 20 camisetas a 18.500', 'cotiza'], ['mejor 30', 'cotiza_cambio', '$ 555.000'], ['deshaz', 'deshace', '$ 370.000'], ['agrega 5 gorras a 12.000', 'cotiza_cambio', '$ 430.000'], ['así no', 'deshace', '$ 370.000']],
  ])
})

test('la agenda: pregunta y contesta sin crear citas de más, y mueve la que uno dice', () => {
  platica('es', [
    [['agéndame con el doctor Gómez el martes 5 de enero a las 8 am', 'cita', /5 de enero, 8:00/], ['sí', 'cita_agendada'], ['muévela para el miércoles', 'cita', '6 de enero'], ['pásala para las 10', 'cita', '10:00 a. m.'], ['sí', 'cita_agendada'], ['qué tengo el miércoles', 'busca', /30 de diciembre no tienes nada\. El miércoles, 6 de enero: .*el doctor Gómez/]],
    [['agéndame una videollamada con Miguel hoy a las 7 de la noche', 'cita', '7:00 p. m.'], ['sí', 'cita_agendada'], ['a qué hora es la videollamada', 'busca', '7:00 p. m.'], ['cuál es mi próxima cita', 'busca', 'Miguel'], ['estoy libre el jueves', 'busca', 'no tienes nada'], ['tengo algo el jueves', 'busca', 'no tienes nada']],
    [['ponme una reunión el lunes', 'cita_pregunta', 'hora'], ['a las 9 de la mañana', 'cita', '28 de diciembre, 9:00'], ['sí', 'cita_agendada'], ['cámbiame la reunión del lunes para el martes', 'cita', '29 de diciembre, 9:00'], ['sí', 'cita_agendada'], ['qué tengo mañana', 'busca', 'Mañana no tienes nada'], ['cancela la reunión del martes', 'cita_borrada']],
    [['agéndame peluquería el sábado a las 11', 'cita', 'Peluquería, sábado, 2 de enero'], ['sí', 'cita_agendada'], ['agenda almuerzo con mi papá el domingo a la 1', 'cita', /Almuerzo con .*papá, domingo/], ['sí', 'cita_agendada'], ['cuándo es la peluquería', ['busca', 'red'], '']],
    [['agéndame con Laura', 'cita_pregunta'], ['el viernes por la tarde', 'cita', '3:00 p. m.'], ['a las 4 y media', 'cita', '4:30 p. m.'], ['invita a Pedro', 'cita', 'Laura y Pedro'], ['que sea virtual', 'cita', 'virtual'], ['que dure 45 minutos', 'cita', '45 min'], ['sí', 'cita_agendada']],
    [['buenas tardes necesito agendar una cita médica para mi hijo el lunes a las 7 de la mañana', 'cita', 'Cita médica para mi hijo, lunes'], ['sí', 'cita_agendada'], ['y otra el martes a la misma hora', 'cita', 'Cita médica para mi hijo, martes, 29 de diciembre, 7:00'], ['sí', 'cita_agendada'], ['a qué hora es la cita de mi hijo', 'busca', 'lunes, 28 de diciembre']],
    [['reserva una mesa para 4 el viernes a las 8', 'cita', '8:00 p. m.']],
    [['tengo una reunión con humberto a las 11 en el café', 'cita', 'en el café']],
    [['agéndame una reunión con Humberto a las 11 en el café Quindío para revisar la propuesta', 'cita', /Reunión con Humberto.*en el café Quindío/]],
    // la que quedó sin confirmar no se pierde
    [['agéndame una reunión con Juan mañana a las 10', 'cita'], ['recuérdame comprar pan', 'tarea'], ['qué reuniones tengo', 'lista'], ['cancela la reunión con Juan', 'cita_borrada']],
    [['agendar cita con Ana el lunes a las 3', 'cita'], ['sí', 'cita_agendada'], ['cancélala', 'cita_borrada']],
    [['elimina todas las citas', 'lista'], ['cita con Ana el lunes a las 3', 'cita'], ['sí', 'cita_agendada'], ['elimina todas las citas', 'borrar_pregunta', 'citas'], ['sí', 'borrado']],
  ])
})

test('tareas y avisos con las palabras de cada quien, sin cortar los nombres', () => {
  platica('es', [
    [['no me dejes olvidar el cumpleaños de Sofía el 20 de enero', 'tarea', 'Sofía el miércoles, 20 de enero.'], ['avísame a las 5 que tengo que recoger a la niña', 'tarea_aviso', 'Anotado: recoger a la niña.'], ['añade a mi lista leche, huevos y pan', 'tarea', 'leche, huevos y pan'], ['ya compré la leche', 'tarea_hecha', 'leche'], ['listo lo de los huevos', 'tarea_hecha', 'huevos'], ['borra todas las tareas', 'borrar_pregunta', 'tareas'], ['sí', 'borrado'], ['qué tengo pendiente', 'lista', 'nada pendiente']],
    [['pendiente llamar al contador', 'tarea', 'llamar al contador'], ['acuérdame de comprar tinta', 'tarea', 'comprar tinta'], ['no olvides pagar la nómina el viernes', 'tarea', 'Anotado: pagar la nómina'], ['hazme acuerdo de llamar a Sofía a las 6', 'tarea_aviso', 'llamar a Sofía.'], ['ponme un recordatorio para las 7 pm de sacar la basura', 'tarea_aviso', 'sacar la basura'], ['crea un recordatorio', 'tarea_pregunta'], ['regar las matas', 'tarea', 'regar las matas']],
    [['agrega leche', 'tarea', 'leche']],
    [['anota que el cliente quiere rojo', 'nota'], ['léeme la nota', 'abre', 'El cliente quiere rojo.'], ['borra la nota', 'nota_borrada']],
    [['toma nota de esto', 'dicta']],
    [['guarda esto: la clave es comprar en enero', 'nota']],
  ])
})

test('el temporizador obedece desde cualquier pantalla', () => {
  platica('es', [
    [['cuenta 5 minutos', 'tiempo'], ['qué hora es', 'hora'], ['cuánto falta', 'tiempo_resta', '4 min'], ['para el temporizador', 'tiempo_pausa'], ['cancela el temporizador', 'tiempo_cancelado'], ['quita el temporizador', 'no_encontro', 'nada contando']],
    [['pon 3 minutos para los huevos', 'tiempo'], ['cuánto le falta al temporizador', 'tiempo_resta'], ['listo ya', 'tiempo_cancelado']],
    [['pon 10 minutos', 'tiempo'], ['pon alarma en 2 minutos', 'tiempo', '2 min']],
    [['cuánto tiempo queda', 'no_encontro', 'nada contando']],
    [['pon una alarma a las 6', 'tarea_aviso'], ['apaga la alarma', ['tarea_borrada', 'no_encontro']]],
  ])
})

test('las cuentas siguen, y sabe de fechas y de horas en otras ciudades', () => {
  platica('es', [
    [['suma 45000 más 38000', 'calculo', '83.000'], ['y menos 10000', 'calculo', '73.000'], ['divídelo entre 2', 'calculo', '36.500']],
    [['raíz cuadrada de 144', 'calculo', 'Da 12.'], ['5 al cuadrado', 'calculo', '25'], ['cuánto es 370 mil entre 12', 'calculo', '30.833,33.']],
    [['qué hora es en Madrid', 'zona', 'En Madrid son las 4:05 p. m.']],
    [['cuántos días faltan para el 31 de diciembre', 'faltan', 'Faltan 4 días'], ['qué día cae el 5 de enero', 'cae', 'martes, 5 de enero']],
  ])
})

test('quien prueba si lo oyen, saluda, se queja o pide algo de OCEAN recibe una respuesta de verdad', () => {
  platica('es', [
    ...['me escuchas', 'me oyes', 'aló', 'estás ahí', 'probando', 'probando uno dos tres', 'hola me escuchas', 'prueba de sonido', 'uno dos tres'].map((f) => [[f, 'oigo', 'aquí estoy']]),
    ...['hola cómo estás', 'cómo vas', 'bien y tú', 'todo bien'].map((f) => [[f, 'animo']]),
    ...['no me entiendes', 'no sirves', 'esto no funciona', 'te equivocaste', 'eres bruto'].map((f) => [[f, 'perdon']]),
    ...['quiero una página web', 'necesito una página web para mi restaurante', 'necesito automatizar mi negocio', 'quiero un agente de ia para mi negocio', 'tengo un restaurante', 'quiero cotizar con ustedes', 'quiero una cotización de una página web para mi negocio', 'cuánto cuesta una página web', 'cuánto me cobran por una app'].map((f) => [[f, 'interes']]),
    ...['necesito una cita con ustedes', 'quiero agendar una reunión con ocean', 'quiero una demo', 'quiero hablar con una persona'].map((f) => [[f, 'persona']]),
    ...['quiero uno', 'me interesa el gadget', 'cuánto cuesta el gadget', 'cómo compro el gadget'].map((f) => [[f, 'precio']]),
    ...['háblame en inglés', 'hablas inglés', 'cambia el idioma'].map((f) => [[f, 'idioma']]),
    [['cuéntame un chiste', 'chiste']], [['qué es un agente de ia', 'define', 'agente']], [['hazme una demostración', 'cotiza_ejemplo']], [['sube el volumen', 'volumen']], [['enciende las luces', 'afuera', 'aparatos']], [['cuánto vale un almuerzo ejecutivo', 'red']],
    [['me llamo Juan Diego', 'nombre', 'Mucho gusto, Juan Diego'], ['hola', 'saludo', 'Hola, Juan Diego'], ['cómo me llamo', 'nombre', 'Juan Diego']],
    [['hola, soy Juan Diego', 'nombre', 'Juan Diego']],
    // lo que no sabe hacer no es un callejón: ofrece anotarlo
    [['registra que llegó el señor Pérez', 'nose', 'anotado'], ['sí', 'tarea', 'señor Pérez']],
    [['abre youtube', 'nose', 'no lo hago aquí']],
    // un teléfono no es un precio
    [['cotiza una cámara', 'cotiza_pregunta'], ['llama al 3001234567', 'afuera']],
  ])
})

test('lo mismo, en inglés y en chino', () => {
  platica('en', [
    ...['hey can you hear me', 'testing one two three', 'are you there'].map((f) => [[f, 'oigo']]),
    [['quote shirts', 'cotiza_pregunta', 'How many shirts?'], ['20', 'cotiza_pregunta', 'price'], ['18', 'cotiza', '$360']],
    [['quote 20 shirts at 18.50 for Laura', 'cotiza', '$370'], ['make it 30', 'cotiza_cambio', '$555'], ['raise it 10 percent', 'cotiza_cambio', '$610.50'], ['split it in 3 payments', 'parte', '$203.50'], ['undo', 'deshace', '$555'], ["put the client's name as Mike Jones", 'cotiza', 'Mike Jones']],
    [['schedule a call with Mike tomorrow at 10', 'cita', 'Call with Mike'], ['yes', 'cita_agendada'], ['what do I have tomorrow', 'busca', 'Mike'], ['move the call to Tuesday', 'cita', 'December 29, 10:00'], ['yes', 'cita_agendada'], ['cancel the call with Mike', 'cita_borrada']],
    [['12 times 18', 'calculo', '216'], ['minus 6', 'calculo', '210'], ['divide it by 3', 'calculo', '70']],
    [['how much time is left', 'no_encontro'], ['set a timer for 5 minutes', 'tiempo'], ['stop the timer', 'tiempo_pausa']],
    ...['I need a website for my restaurant', 'how much does a website cost', 'I have a clinic', 'can you build me an app'].map((f) => [[f, 'interes']]),
    [['book a meeting with you guys', 'persona']], [['how much is the gadget', 'precio']], [['speak Spanish', 'idioma']],
    [['my name is Mike', 'nombre', 'Mike'], ['hello', 'saludo', 'Mike']],
  ])
  platica('zh', [
    [['听得到吗', 'oigo']], [['你好吗', 'animo']], [['我想要一个网站', 'interes']], [['做一个网站多少钱', 'interes']], [['说英语', 'idioma']],
    [['报价20件T恤，每件18美元，给Laura', 'cotiza', '360'], ['改成30件', 'cotiza_cambio', '540'], ['撤销', 'deshace', '360']],
  ])
})

test('«deshaz» devuelve cada paso, también lo que se hizo con el dedo', () => {
  const S = crearSistema({ lang: 'es', ahora: () => INICIO, enCasa: true })
  S.decir('cotiza 20 camisetas a 18.500')
  S.tocar('mas'), S.tocar('mas'), S.tocar('mas')
  assert.match(S.decir('cuánto es').texto, /647\.500/)
  assert.match(S.decir('deshaz').texto, /370\.000/)
  S.decir('sí')
  S.decir('deshaz')
  assert.equal(S.memoria().cotizaciones.at(-1).estado, 'borrador')
  S.decir('recuérdame comprar pan')
  S.decir('deshaz')
  assert.equal(S.memoria().tareas.length, 0)
})

// ---- 28-dic-2026: de usted, de vos y con las palabras de aquí ----

test('de usted y de vos: «cotíceme», «regáleme», «póngale», «hágale pues»', () => {
  platica('es', [
    [['me regala una cotización de 20 camisetas a 18 mil quinientos pa’ Laura', 'cotiza', '$ 370.000 para Laura'], ['quítale 5 y súmale el IVA', 'cotiza_cambio', '$ 330.225']],
    [['cotíceme 5 pantalones a 70 y 5 camisas a 45', 'cotiza', '$ 575.000'], ['listo, apruébela', 'cotiza_aprobada']],
    [['cotice 12 camisetas a 25 mil', 'cotiza', '$ 300.000'], ['no no, eran 15', 'cotiza_cambio', '$ 375.000'], ['y a 22', 'cotiza_cambio', '$ 330.000'], ['así está bien', 'cotiza_aprobada']],
    [['cotice 12 camisetas a 25 mil', 'cotiza'], ['me equivoqué, son gorras', 'cotiza', '$ 300.000'], ['póngala a nombre de Constructora Pacífico', 'cotiza', 'Constructora Pacífico'], ['apruébela y deme el pdf', 'cotiza_aprobada']],
    [['quisiera una cotización de cinco arreglos florales a 85 mil', 'cotiza', '$ 425.000'], ['póngale 10% de descuento', 'cotiza_cambio', '$ 382.500'], ['hágale pues', 'cotiza_aprobada']],
    [['agéndeme con don Carlos el lunes a primera hora', 'cita', 'don Carlos, lunes, 28 de diciembre, 8:00 a. m.'], ['córralo media hora', 'cita', '8:30 a. m.'], ['sí, agéndelo', 'cita_agendada', '8:30 a. m.']],
    [['hágame una citica con Mary pasado mañana tipo 5', 'cita', '5:00 p. m.'], ['adelántela una hora', 'cita', '4:00 p. m.'], ['atrásela 15 minutos', 'cita', '4:15 p. m.'], ['confírmela', 'cita_agendada']],
    [['me hace acuerdo de pagar la luz mañana', 'tarea', 'pagar la luz mañana']], [['hágame acuerdo de llamar a mi pa a las 6', 'tarea_aviso', 'mi pa']],
    [['póngame 10 minuticos', 'tiempo'], ['párelo', 'tiempo_pausa'], ['sígale', 'tiempo_sigue']], [['usted quién es', 'quien']], [['usted qué sabe hacer', 'ayuda']], [['oiga, usted me entiende?', 'oigo']], [['no le entendí', 'repite']],
    [['en qué me puede ayudar', 'ayuda']], [['vea, yo tengo un restaurante en Cali', 'interes']], [['me ayuda a hacer una cuenta', ['ayuda', 'calculo', 'cuenta']]],
  ])
})

test('a quién va: «cotízale a María 10 camisas», «hazle una cotización al señor Ruiz por…»', () => {
  const quien = (lang, f) => {
    const S = crearSistema({ lang, ahora: () => INICIO, enCasa: lang === 'es' })
    const r = S.decir(f), c = S.memoria().cotizaciones.at(-1)
    return `${c?.cliente} | ${c?.renglones.map((x) => `${x.cantidad} ${x.que}`).join(', ')} | ${r?.texto}`
  }
  for (const [f, v] of [
    ['cotízale a María 10 camisas a 60 mil', 'María | 10 Camisas | Son $ 600.000 para María. ¿La apruebo?'],
    ['necesito cotizarle a Óscar 3 días de alquiler de sonido a 350 mil', 'Óscar | 3 Días de alquiler de sonido | Son $ 1.050.000 para Óscar. ¿La apruebo?'],
    ['cotízale a la señora Gloria 2 manteles a 45 mil', 'Señora Gloria | 2 Manteles | Son $ 90.000 para la señora Gloria. ¿La apruebo?'],
    ['hazle una cotización al señor Ruiz por 2 mesas a 300 mil', 'Señor Ruiz | 2 Mesas | Son $ 600.000 para el señor Ruiz. ¿La apruebo?'],
    ['cotízale al Dr. Pérez 3 sillas a 80 mil', 'Dr. Pérez | 3 Sillas | Son $ 240.000 para el Dr. Pérez. ¿La apruebo?'],
    ['cotiza 7 llantas a 280 mil para don Pedro', 'Don Pedro | 7 Llantas | Son $ 1.960.000 para don Pedro. ¿La apruebo?'],
    ['cotiza al por mayor 30 camisas a 20 mil', 'undefined | 30 Camisas | Son $ 600.000. ¿La apruebo?'],
  ]) assert.equal(quien('es', f).replace(/\u00a0/g, ' '), v, f)
  for (const [f, v] of [
    ['quote 20 t-shirts at 18', 'undefined | 20 T-shirts'], ['send Laura a quote for 3 chairs at 80', 'Laura | 3 Chairs'], ['quote Laura 3 chairs at 80', 'Laura | 3 Chairs'],
    ['can you send Mr. Smith a quote for 2 desks at 300', 'Mr. Smith | 2 Desks'], ['send me a quote for 10 mugs at 8', 'undefined | 10 Mugs'],
  ]) assert.ok(quien('en', f).startsWith(v), `${f} → ${quien('en', f)}`)
})

test('las cuentas de un negocio: con IVA, sin IVA, con descuento y repartidas', () => {
  platica('es', [
    ...[
      ['cuánto es 1.250.000 más el 19%', '1.487.500'], ['cuánto es 1.250.000 más IVA', '1.487.500'], ['cuánto es 119 mil sin IVA', '100.000'], ['cuánto es el IVA de 350 mil', '66.500'],
      ['80 mil con el 20% de descuento', '64.000'], ['20% de descuento a 80 mil', '64.000'], ['cuánto me toca si dividimos 180 mil entre 4', '45.000'], ['divide 300 mil en 3 cuotas', '100.000'],
      ['cuánto es 1 millón 200 dividido 12', '100.000'], ['12 por 35 más 10', '430'],
    ].map(([f, v]) => [[f, 'calculo', `Da ${v}.`]]),
    [['cuánto es 15 por ciento de 480 mil', 'calculo', '72.000'], ['y la mitad de eso', 'calculo', '36.000']],
  ])
  platica('en', [['how much is 20% off 80', '64'], ["what's 1250 plus 8% tax", '1,350'], ['split 180 between 4 people', '45'], ['divide 90 by 3', '30']].map(([f, v]) => [[f, 'calculo', `That’s ${v}.`]]))
})

test('la lista se parte en tareas, y al anotar dice para cuándo quedó', () => {
  platica('es', [
    [['apúnteme comprar leche, pan y huevos', 'tarea'], ['ya compré la leche', 'tarea_hecha', 'comprar leche. Te quedan 2'], ['listo el pan', 'tarea_hecha', 'comprar pan. Te queda 1']],
    [['agrega leche, huevos y pan a la lista', 'tarea'], ['ya compré la leche', 'tarea_hecha', 'Te quedan 2']], [['pon leche, huevos y pan en la lista de mercado', 'tarea'], ['qué me falta', 'lista', '3 tareas']],
    [['recuérdame llamar a Pedro y mandar la factura', 'tarea'], ['qué me falta', 'lista', '1 tarea']],
    [['recuérdame pagar la tarjeta el 5', 'tarea', 'Anotado: pagar la tarjeta el martes, 5 de enero.']], [['hoy tengo que pagar el agua', 'tarea', 'pagar el agua hoy.']],
    [['recuérdame llamar a Pedro el viernes a las 9', 'tarea', 'llamar a Pedro el viernes, 1 de enero, a las 9:00 a. m.']],
    [['qué me toca hoy', 'lista']], [['tengo cita odontológica el martes a las 9', 'cita', 'Cita odontológica, martes, 29 de diciembre']], [['¿tengo algo el martes a las 9?', 'busca']],
    [['agéndame con los de contabilidad el jueves a las 3', 'cita', 'Cita con los de contabilidad, jueves']], [['trabajan con restaurantes', 'interes']],
  ])
  platica('en', [
    [['add milk, eggs and bread to my list', 'tarea'], ['I bought the milk', 'tarea_hecha', '2 left']], [['remind me to pay the card on the 5th', 'tarea', 'pay the card on Tuesday, January 5.']],
    [['schedule a call with Mike tomorrow at 3', 'cita'], ['push it back 30 minutes', 'cita', '3:30 PM'], ['ok, schedule it please', 'cita_agendada', '3:30 PM']],
    [['put a dentist appointment on Tuesday at 9', 'cita', 'Dentist appointment, Tuesday']], [['I just got to the office', 'llegada']], [['do you work for restaurants?', 'interes']],
  ])
})
