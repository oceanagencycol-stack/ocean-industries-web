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
    [['agéndame con el doctor Gómez el martes 5 de enero a las 8 am', 'cita', /5 de enero, 8:00/], ['sí', 'cita_agendada'], ['muévela para el miércoles', 'cita', '6 de enero'], ['pásala para las 10', 'cita', '10:00 a. m.'], ['sí', 'cita_agendada'], ['qué tengo el miércoles', 'busca', /30 de diciembre no tienes nada\. El miércoles, 6 de enero: .*Doctor Gómez/]],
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
    [['no me dejes olvidar el cumpleaños de Sofía el 20 de enero', 'tarea', 'Sofía.'], ['avísame a las 5 que tengo que recoger a la niña', 'tarea_aviso', 'Anotado: recoger a la niña.'], ['añade a mi lista leche, huevos y pan', 'tarea', 'leche, huevos y pan'], ['ya compré la leche', 'tarea_hecha', 'leche'], ['listo lo de los huevos', 'tarea_hecha', 'huevos'], ['borra todas las tareas', 'borrar_pregunta', 'tareas'], ['sí', 'borrado'], ['qué tengo pendiente', 'lista', 'nada pendiente']],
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
