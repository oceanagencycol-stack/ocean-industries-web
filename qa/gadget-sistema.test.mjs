/**
 * El gadget de la web de punta a punta, sin navegador: conversaciones completas, lo que se ve en la pantalla redonda, los
 * archivos que entrega y lo que recuerda. Lo que entiende de cada frase se prueba aparte (gadget-entiende.test.mjs).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { crearSistema, cuentas, dinero, leerNota, recuerda, enBlanco } from '../src/v19/gadget/sistema.ts'
import { componer, cuerda, ICONOS, LADO, MISIONES, ORBE, partes, renglones, toque } from '../src/v19/gadget/pantalla.ts'
import { TEXTOS, VOCES } from '../src/v19/gadget/textos.ts'
import { junta, unaVez } from '../src/v19/gadget/voz.ts'
import { enPalabras, huella, paraLeer, recorta } from '../src/v19/gadget/leer.ts'
import { GRABADAS, TANDA } from '../src/v19/gadget/voces.ts'
import { donde, frases } from '../tools/v19/voz/frases.mjs'

// `?raw` lo resuelve Vite; aquí, con dos renglones
registerHooks({
  load: (url, ctx, next) => (url.endsWith('?raw') ? { format: 'module', shortCircuit: true, source: 'export default ' + JSON.stringify(readFileSync(new URL(url.slice(0, -4)), 'utf8')) } : next(url, ctx)),
  // documentos.ts no lleva extensiones raras: solo el logotipo
  resolve: (s, ctx, next) => (s.endsWith('?raw') ? { url: new URL(s, ctx.parentURL).href, shortCircuit: true } : next(s, ctx)),
})
const A = await import('../src/v19/gadget/documentos.ts')

const LANGS = ['es', 'en', 'zh']
const INICIO = new Date(2026, 11, 25, 14, 32).getTime()
/** un sistema con reloj propio y un atajo para conversar: «frase», «#botón», «@icono», «+segundos» */
function gadget(lang = 'es', op = {}) {
  let t = INICIO
  const S = crearSistema({ lang, ahora: () => t, ...op })
  const di = (...xs) => {
    let r
    for (const x of xs) {
      if (x[0] === '+') (t += Number(x.slice(1)) * 1000), (r = S.tic())
      else if (x[0] === '#') r = S.tocar(x.slice(1))
      else if (x[0] === '@') r = S.ir(x.slice(1))
      else r = S.decir(x)
    }
    return r
  }
  return { S, di, ahora: () => t }
}

test('una cotización completa: se arma, se corrige, espera la aprobación y solo entonces hay PDF', () => {
  const { S, di } = gadget()
  assert.match(di('cotiza 20 camisetas a 18.500 para el colegio San José').texto, /370\.000 para Colegio San José/)
  assert.equal(S.cara().aro, 'pregunta')
  assert.equal(S.tocar('pdf'), null)
  // con el «+» la consola dice el total nuevo, pero no lo lee en voz alta cada vez
  const mas = di('#mas')
  assert.equal(S.cara().paso.valor, '25')
  assert.match(mas.texto, /462\.500 para Colegio San José/)
  // y no se sugiere lo que ya tiene
  assert.equal(S.sobra('Con IVA'), false)
  assert.equal(mas.calla, true)
  assert.match(di('repite').texto, /462\.500/)
  assert.ok(!di('repite').calla)
  di('mejor 30', 'agrega 5 gorras a 12.000', 'ponle 10 % de descuento', 'con iva')
  const c = S.memoria().cotizaciones.at(-1)
  assert.deepEqual(cuentas(c), { subtotal: 615000, descuento: 61500, impuesto: 105165, total: 658665 })
  assert.equal(c.estado, 'borrador')
  for (const x of ['Con IVA', '10 % de descuento', 'Agrega 5 gorras a 12.000']) assert.equal(S.sobra(x), true, x)
  assert.match(di('sí').texto, /Aprobada por \$ 658\.665/)
  assert.equal(c.estado, 'aprobada')
  assert.ok(S.cara().botones.some((b) => b.id === 'pdf'))
  assert.equal(S.tocar('pdf').efecto.t, 'pdf')
  // lo aprobado no se toca: el cambio va en otra
  di('mejor 40')
  assert.equal(c.renglones[1].cantidad, 5)
  assert.equal(S.memoria().cotizaciones.length, 2)
  di('cancela')
  assert.equal(S.memoria().cotizaciones.length, 1)
})

test('pregunta lo que falta, una cosa a la vez', () => {
  const { S, di } = gadget()
  assert.equal(di('hazme una cotización').voz, 'cotizaQue')
  assert.equal(di('20 camisetas').voz, 'cotizaPrecio')
  assert.equal(di('18.500').voz, 'cotizaLista')
  assert.equal(cuentas(S.memoria().cotizaciones.at(-1)).total, 370000)
  assert.equal(di('quiero una cita con Laura').voz, 'citaCuando')
  assert.equal(di('el martes').voz, 'citaLista')
  di('a las 4', 'sí')
  const x = S.memoria().citas.at(-1)
  assert.equal(new Date(x.fecha).toString(), new Date(2026, 11, 29, 16).toString())
  assert.equal(x.estado, 'agendada')
  assert.equal(di('un temporizador').voz, 'tiempoCuanto')
  assert.equal(di('5 minutos').voz, 'tiempoVa')
  assert.equal(di('nueva tarea').voz, 'tareaQue')
  assert.equal(di('llamar a Ana').voz, 'tareaLista')
})

test('no pisa una cita, no repite una llegada y no finge lo que no hace', () => {
  const { S, di } = gadget()
  di('cita con Laura el martes a las 3', 'sí')
  const r = di('cita con Pedro el martes a las 3 y cuarto')
  assert.equal(r.voz, 'citaCruce')
  assert.match(r.texto, /Laura/)
  di('no')
  assert.equal(S.memoria().citas.length, 1)
  assert.equal(di('ya llegué').voz, 'llegada')
  assert.equal(di('+600', 'ya llegué').voz, 'llegadaYa')
  assert.match(di('+5400', 'me voy').texto, /1 h 40 min/)
  // llamar o escribir sale de la web: se ofrece como tarea, y solo queda si dice que sí
  assert.equal(di('llama a Mónica').voz, 'afuera')
  assert.equal(S.memoria().tareas.length, 0)
  di('sí')
  assert.equal(S.memoria().tareas[0].que, 'Llamar a Mónica')
  assert.equal(di('mándale un correo a Pedro', 'no').hizo, 'inicio')
  assert.equal(S.memoria().tareas.length, 1)
})

test('el tiempo es de verdad: cuenta, pausa, suma y avisa una sola vez; las tareas también avisan', () => {
  const { S, di } = gadget()
  di('cuenta 5 minutos', '+60')
  assert.equal(S.cara().grande, '4:00')
  assert.ok(Math.abs(S.avance() - 0.8) < 1e-9)
  di('pausa', '+600')
  assert.equal(S.cara().grande, '4:00')
  di('sigue', 'agrega 2 minutos')
  assert.equal(S.cara().grande, '6:00')
  assert.ok(S.espera())
  assert.equal(di('+361').voz, 'tiempoFin')
  assert.equal(di('+5'), null)
  assert.ok(!S.espera())
  const r = di('recuérdame en 10 minutos llamar a Ana')
  assert.equal(r.voz, 'tareaAviso')
  assert.equal(di('+599'), null)
  assert.equal(di('+2').voz, 'recuerdo')
  assert.equal(S.cara().texto, 'Llamar a Ana')
  di('#' + S.cara().botones[0].id)
  assert.equal(S.memoria().tareas[0].hecha, true)
})

test('una nota dictada saca las tareas y las fechas, y pasa las tareas a la lista una sola vez', () => {
  const { S, di } = gadget()
  const r = S.dictado('Quedamos en enviar la propuesta el viernes a las 10. Laura va a revisar el contrato y hay que comprar pintura. El cliente prefiere el azul')
  assert.equal(r.voz, 'notaLista')
  const n = S.memoria().notas[0]
  assert.deepEqual(n.tareas, ['Quedamos en enviar la propuesta el viernes a las 10', 'Laura va a revisar el contrato', 'Hay que comprar pintura'])
  assert.equal(n.fechas.length, 1)
  di('#atareas')
  assert.equal(S.memoria().tareas.length, 3)
  assert.equal(S.tocar('atareas'), null)
  assert.equal(S.dictado('  ').hizo, 'dicta_nada')
  for (const l of LANGS) assert.deepEqual(leerNota('', l, new Date(INICIO)), { tareas: [], fechas: [] })
})

test('borrar todo pregunta primero, y la memoria aguanta datos dañados', () => {
  const { S, di } = gadget()
  di('recuérdame llamar a Ana', 'borra todo')
  assert.equal(S.memoria().tareas.length, 1)
  di('sí')
  assert.deepEqual({ ...S.memoria(), n: 0 }, enBlanco())
  for (const x of [null, '', '{', '[]', '{"v":2}', '{"v":1}', '{"v":1,"cotizaciones":{},"citas":[],"tareas":[],"notas":[]}']) assert.equal(recuerda(x), null)
  di('cotiza 20 camisetas a 18.500')
  const otra = gadget('es', { memoria: recuerda(JSON.stringify(S.memoria())) })
  assert.match(otra.di('qué tengo pendiente').texto, /1 cotización/)
})

test('las frases que sugiere las entiende, en su momento y en los tres idiomas', () => {
  const antes = {
    es: { cotizacion: 'cotiza 20 camisetas a 18.500', precio: 'cotiza 20 camisetas', cantidad: 'cotiza camisetas', renglones: 'hazme una cotización', cita: 'cita con Laura el martes a las 3', tiempo: 'cuenta 5 minutos', cuanto: 'un temporizador', lista: 'recuérdame comprar café' },
    en: { cotizacion: 'quote 20 shirts at 18.50', precio: 'quote 20 shirts', cantidad: 'quote shirts', renglones: 'make me a quote', cita: 'meeting with Laura Tuesday at 3', tiempo: 'set a 5 minute timer', cuanto: 'timer', lista: 'remind me to buy coffee' },
    zh: { cotizacion: '报价20件T恤，每件18美元', precio: '报价20件T恤', cantidad: '', renglones: '做一个报价', cita: '周二下午三点和Laura开会', tiempo: '计时5分钟', cuanto: '计时', lista: '提醒我买咖啡' },
  }
  for (const l of LANGS)
    for (const [tema, frases] of Object.entries(TEXTOS[l].sugiere))
      for (const f of frases) {
        // en chino siempre se dice cuántos: el clasificador lo pide
        if (l === 'zh' && tema === 'cantidad') continue
        const { S, di } = gadget(l)
        if (tema === 'reuniones') S.ir('memory')
        else if (antes[l][tema]) di(antes[l][tema])
        if (tema !== 'inicio') assert.equal(S.tema(), tema, `${l}: «${antes[l][tema]}» debía llevar a ${tema}`)
        assert.equal(S.mejor([f, 'zzz']), f, `${l}/${tema}: «${f}»`)
        const r = di(f)
        assert.notEqual(r.hizo, 'nose', `${l}/${tema}: «${f}»`)
        assert.notEqual(r.hizo, 'no_encontro', `${l}/${tema}: «${f}»`)
      }
})

// conversaciones enteras, como las diría la gente: [lo que dice, lo que hizo, la cifra que queda en la pantalla]
const CHARLAS = {
  es: [
    [['hola cómo estás', 'animo'], ['cotízame una página web de cuatro millones para la panadería Doña Rosa', 'cotiza', '$ 4.000.000'], ['súmale el iva', 'cotiza_cambio', '$ 4.760.000'], ['quítale el iva', 'cotiza_cambio', '$ 4.000.000'], ['hazle un descuento del 5', 'cotiza_cambio', '$ 3.800.000'], ['rebájale el 10 por ciento', 'cotiza_cambio', '$ 3.600.000'], ['cuánto es en total', 'cotiza', '$ 3.600.000'], ['y cuánto queda', 'cotiza', '$ 3.600.000'], ['gracias', 'gracias'], ['mándasela a Carlos por WhatsApp', 'enviar_antes', '$ 3.600.000'], ['muéstrame la cotización', 'cotiza', '$ 3.600.000'], ['apruébala', 'cotiza_aprobada', '$ 3.600.000'], ['cuánto es en total', 'total', '$ 3.600.000'], ['descarga el pdf', 'pdf'], ['mándala por correo a ventas@acme.com', 'enviar', '$ 3.600.000'], ['bórrala', 'cotiza_borrada']],
    [['necesito una cotización de 3 cámaras de seguridad a 250 mil cada una instalación incluida', 'cotiza', '$ 750.000'], ['es para Carlos', 'cotiza', '$ 750.000'], ['envíala por correo', 'enviar_antes', '$ 750.000'], ['sí', 'cotiza_aprobada'], ['ahora sí, envíala', 'enviar']],
    [['hazme una cotización por 15 almuerzos a 18 mil y 15 jugos a 5 mil', 'cotiza', '$ 345.000'], ['quita los jugos', 'cotiza_cambio', '$ 270.000'], ['que sean 20 almuerzos', 'cotiza_cambio', '$ 360.000'], ['descarga el pdf', 'cotiza', '$ 360.000'], ['apruébala', 'cotiza_aprobada', '$ 360.000'], ['descarga el pdf', 'pdf'], ['agrégale 3 postres de 6 mil', 'cotiza_cambio', '$ 378.000']],
    [['agéndame con Carlos el lunes a las 10 de la mañana', 'cita', '10:00 a. m.'], ['sí', 'cita_agendada', '10:00 a. m.'], ['mueve la cita para el jueves', 'cita', '10:00 a. m.'], ['sí', 'cita_agendada', '10:00 a. m.'], ['cambia la reunión a las 4', 'cita', '4:00 p. m.'], ['sí', 'cita_agendada', '4:00 p. m.'], ['agrégala a mi calendario', 'ics'], ['hola', 'saludo'], ['mueve la cita con Carlos para el viernes a las 11', 'cita', '11:00 a. m.'], ['sí', 'cita_agendada', '11:00 a. m.'], ['hola', 'saludo'], ['mueve la cita', 'cita_pregunta', '11:00 a. m.'], ['el lunes a las 9', 'cita', '9:00 a. m.'], ['sí', 'cita_agendada', '9:00 a. m.'], ['qué citas tengo', 'lista'], ['cancela la cita', 'cita_borrada'], ['qué reuniones tengo', 'lista']],
    [['llegué al trabajo', 'llegada'], ['ya me voy', 'salida'], ['pon un temporizador de 10 minutos para el café', 'tiempo', '10:00'], ['cancélalo', 'tiempo_cancelado'], ['cuánto cuestas', 'precio'], ['cuándo sale a la venta', 'precio'], ['funcionas sin internet', 'quien'], ['qué modelo de ia usas', 'quien'], ['dónde quedan mis datos', 'datos'], ['me estás grabando', 'datos'], ['te amo', 'gracias'], ['quiero una demo', 'persona'], ['dónde están ubicados', 'ocean'], ['hacen páginas web', 'ocean'], ['qué servicios tienen', 'ocean'], ['me puedes llamar', 'persona'], ['gracias eres genial', 'gracias']],
    [['cotiza 20 camisetas a 18.500 y 5 gorras a 12.000', 'cotiza', '$ 430.000'], ['las gorras a 10 mil', 'cotiza_cambio', '$ 420.000'], ['que sean 8 gorras', 'cotiza_cambio', '$ 450.000'], ['sube las camisetas a 25', 'cotiza_cambio', '$ 542.500'], ['las camisetas a 17.500', 'cotiza_cambio', '$ 517.500'], ['las camisetas mejor 30', 'cotiza_cambio', '$ 605.000'], ['cambia las gorras por 12 vasos a 8 mil', 'cotiza_cambio', '$ 621.000'], ['quita los vasos', 'cotiza_cambio', '$ 525.000'], ['agrega 5 gorras a 12.000', 'cotiza_cambio', '$ 585.000'], ['agrega 10 mugs', 'cotiza_pregunta', '$ 585.000']],
    [['cotiza 20 camisetas a 18.500', 'cotiza', '$ 370.000'], ['las camisetas a 17.500', 'cotiza_cambio', '$ 350.000'], ['mejor a 17.000', 'cotiza_cambio', '$ 340.000'], ['que sean 30 camisetas', 'cotiza_cambio', '$ 510.000'], ['ponle 40', 'cotiza_cambio', '$ 680.000'], ['déjalo en 35', 'cotiza_cambio', '$ 595.000'], ['réstale 5', 'cotiza_cambio', '$ 510.000'], ['súmale 10', 'cotiza_cambio', '$ 680.000'], ['agrégale 10 más', 'cotiza_cambio', '$ 850.000'], ['quítale 5', 'cotiza_cambio', '$ 765.000'], ['bájale 1.000', 'cotiza_cambio', '$ 720.000'], ['súbele 500', 'cotiza_cambio', '$ 742.500'], ['el doble', 'cotiza_cambio', '$ 1.485.000'], ['la mitad', 'cotiza_cambio', '$ 742.500'], ['5 más', 'cotiza_cambio', '$ 825.000'], ['2 menos', 'cotiza_cambio', '$ 792.000'], ['a nombre de Panadería La Espiga', 'cotiza', '$ 792.000'], ['el cliente es Carlos Gómez', 'cotiza', '$ 792.000'], ['cámbiale el cliente a Pedro', 'cotiza', '$ 792.000'], ['ya pagué la luz', 'no_encontro']],
    [['cotiza cambio de aceite 120 mil y balanceo 60 mil', 'cotiza', '$ 180.000']],
    [['quiero cotizar una boda para 80 personas a 120 mil por persona', 'cotiza', '$ 9.600.000']],
    [['cotiza un tour a Cartagena para 4 personas a 350 mil cada una', 'cotiza', '$ 1.400.000']],
    [['cotiza una boda para 80 personas a 12 millones', 'cotiza', '$ 12.000.000']],
    [['hazme una factura de 20 camisetas a 18500', 'cotiza', '$ 370.000']],
    [['cuánto me cobras por una página web', 'interes']],
    [['cotiza 12 clases de inglés a 40 mil, con el 15% de descuento y sin iva, para Marta Ruiz', 'cotiza', '$ 408.000'], ['el precio es 45 mil', 'cotiza_cambio', '$ 459.000'], ['ponle iva del 5', 'cotiza_cambio', '$ 481.950'], ['quítale el descuento', 'cotiza_cambio', '$ 567.000'], ['no, mejor 10', 'cotiza_cambio', '$ 472.500'], ['listo, apruébala por favor', 'cotiza_aprobada', '$ 472.500']],
    [['cita mañana', 'cita_pregunta', '9:00 a. m.'], ['a las 5', 'cita', '5:00 p. m.'], ['sí', 'cita_agendada', '5:00 p. m.']],
    [['cita con el odontólogo el 15 de enero a las 3 y media', 'cita', '3:30 p. m.'], ['cambia el nombre a doctora Rojas', 'cita', '3:30 p. m.'], ['una hora más tarde', 'cita', '4:30 p. m.'], ['más temprano', 'cita', '4:00 p. m.'], ['al otro día', 'cita', '4:00 p. m.'], ['que dure una hora', 'cita', '4:00 p. m.'], ['sí por favor', 'cita_agendada', '4:00 p. m.']],
    [['agéndame una videollamada con Ana y Pedro pasado mañana a las 11 am para revisar el presupuesto', 'cita', '11:00 a. m.'], ['perfecto', 'cita_agendada', '11:00 a. m.']],
    [['agéndame el próximo martes de 2 a 3 con Felipe', 'cita', '2:00 p. m.']],
    [['reunión con Marta entre las 4 y las 6 el jueves', 'cita', '4:00 p. m.']],
    [['cita hoy a las 10', 'cita', '10:00 p. m.']],
    [['cita hoy a las 2', 'cita_pregunta', '3:30 p. m.']],
    [['cumpleaños de mamá el 5 de marzo', 'tarea']],
    [['pagar el arriendo el viernes', 'tarea']],
    [['recuérdame cotizar las camisetas el lunes', 'tarea']],
    [['recuérdame enviar la cotización a Pedro mañana a las 9', 'tarea_aviso']],
    [['agenda una reunión con Pedro mañana a las 3 para revisar la cotización', 'cita', '3:00 p. m.']],
    [['tengo que cotizar unas camisetas', 'tarea']],
    [['tengo que cotizar 20 camisetas a 18 mil', 'cotiza', '$ 360.000']],
    [['cotiza 3 sillas a 90 mil para mañana', 'cotiza', '$ 270.000']],
    [['cotiza 50 volantes talla media carta 80 mil', 'cotiza', '$ 4.000.000']],
    [['cotiza 20 camisetas a 18.500', 'cotiza', '$ 370.000'], ['cuánto es 20 por 3', 'calculo'], ['agrega una tarea comprar café', 'tarea']],
    [['cotiza 20 camisetas a 18.500', 'cotiza', '$ 370.000'], ['agrega una tarea: comprar café', 'tarea']],
    [['cotiza 20 camisetas a 18.500', 'cotiza', '$ 370.000'], ['suma 20 y 30', 'calculo']],
    [['cotiza 20 camisetas a 18.500', 'cotiza', '$ 370.000'], ['mejor no', 'cotiza_cancelada']],
    [['cotiza 20 camisetas a 18.500', 'cotiza', '$ 370.000'], ['no', 'cotiza_cancelada'], ['sí', 'saludo']],
    [['cotiza 20 camisetas a 18.500', 'cotiza', '$ 370.000'], ['sí pero cámbialo a 30', 'cotiza_cambio', '$ 555.000'], ['me equivoqué, son 25', 'cotiza_cambio', '$ 462.500'], ['eran 22', 'cotiza_cambio', '$ 407.000'], ['perdón, a 19 mil', 'cotiza_cambio', '$ 418.000'], ['con envío de 15 mil', 'cotiza_cambio', '$ 433.000'], ['agrégale el envío a 15.000', 'cotiza', '$ 433.000'], ['sin envío', 'cotiza_cambio', '$ 418.000'], ['quita el envío', 'no_encontro'], ['es mucho', 'cotiza_pregunta', '$ 418.000'], ['muy caro', 'cotiza_pregunta', '$ 418.000'], ['baja el precio', 'cotiza_pregunta', '$ 418.000'], ['y si le hago un descuento del 8%', 'cotiza', '$ 384.560'], ['cuánto sería sin descuento', 'cotiza_cambio', '$ 418.000'], ['en dólares', 'cotiza', 'US$ 418.000'], ['cámbialo a dólares', 'cotiza', 'US$ 418.000'], ['en pesos', 'cotiza', '$ 418.000']],
    [['cotiza 20 camisetas a 18.500 para Ana', 'cotiza', '$ 370.000'], ['agenda una cita con Ana mañana a las 3', 'cita', '3:00 p. m.'], ['muéstrame la cotización de Ana', 'cotiza', '$ 370.000'], ['qué tengo pendiente', 'lista'], ['muéstrame la cita con Ana', 'cita', '3:00 p. m.'], ['gracias', 'gracias'], ['abre la cotización', 'cotiza', '$ 370.000']],
    [['llama a Mónica', 'afuera'], ['sí', 'tarea'], ['ya la llamé', 'tarea_hecha'], ['listo', 'saludo']],
    [['llama a Mónica', 'afuera'], ['no', 'inicio']],
    [['toma nota de la reunión', 'dicta']],
    [['anota: el proveedor queda en enviar la muestra el martes y Pedro va a pagar el anticipo mañana', 'nota'], ['descarga el acta', 'acta'], ['pasa las tareas a mi lista', 'nota_tareas'], ['qué tengo que hacer mañana', 'lista']],
    [['pon un temporizador', 'tiempo_pregunta'], ['5', 'tiempo', '5:00'], ['pausa', 'tiempo_pausa'], ['sigue', 'tiempo_sigue'], ['súmale 2 minutos', 'tiempo_mas'], ['cuánto falta', 'tiempo_resta'], ['quítalo', 'tiempo_cancelado']],
    [['cuenta regresiva de 90 segundos', 'tiempo', '1:30'], ['párala', 'tiempo_pausa'], ['reanuda', 'tiempo_sigue'], ['reinicia', 'tiempo', '1:30']],
    [['registra mi llegada', 'llegada'], ['a qué hora llegué', 'llegada_ver'], ['registra mi salida', 'salida']],
    [['habla más duro', 'sonido'], ['silencio', 'sonido'], ['repite', 'repite'], ['ayuda', 'ayuda'], ['qué más puedes hacer', 'ayuda'], ['borra todo', 'borrar_pregunta'], ['sí', 'borrado']],
    [['cuál es la capital de Francia', 'red'], ['quién ganó el partido', 'red'], ['recomiéndame un restaurante', 'red'], ['qué opinas de la política', 'nose'], ['tradúceme hola al inglés', 'red'], ['abre WhatsApp', 'persona'], ['manda un mensaje a mi mamá que llego tarde', 'afuera'], ['busca en internet vuelos a Miami', 'red'], ['cuánto está el dólar', 'red'], ['jajaja', 'nose'], ['asdfgh', 'nose']],
    [['cotiza 20 camisetas a 18.500 con envío de 15 mil', 'cotiza', '$ 385.000'], ['no quiero el envío', 'cotiza_cambio', '$ 370.000'], ['no la apruebes todavía', 'luego'], ['qué tengo pendiente', 'lista'], ['apruébala', 'cotiza', '$ 370.000']],
    [['cotiza 20 camisetas a 18.500 más bordado de 3 mil para Ana', 'cotiza', '$ 373.000']],
    [['cotiza 5 cajas de 1000 tornillos a 30 mil', 'cotiza', '$ 150.000']],
    [['cotiza 3 cajas de 12 a 30 mil y transporte de 50 mil', 'cotiza', '$ 140.000']],
    [['cita con Ana mañana a las 3', 'cita', '3:00 p. m.'], ['ahora no', 'luego'], ['muéstrame la cita', 'cita', '3:00 p. m.']],
  ],
  en: [
    [['hey can you quote me 3 security cameras at 250 each for Miami Homes', 'cotiza', '$750'], ['add tax', 'cotiza_cambio', '$802.50'], ['give them a 5 percent discount', 'cotiza_cambio', '$762.38'], ["what's the total", 'cotiza', '$762.38'], ['send it to Carlos by email', 'enviar_antes', '$762.38'], ['show me the quote', 'cotiza', '$762.38'], ['download the pdf', 'cotiza', '$762.38'], ['approve it', 'cotiza_aprobada', '$762.38'], ['download the pdf', 'pdf'], ['how much is it', 'total', '$762.38'], ['share it on WhatsApp', 'enviar', '$762.38'], ['delete it', 'cotiza_borrada']],
    [['quote 20 shirts at 18.50 and 5 caps at 12', 'cotiza', '$430'], ['caps at 10', 'cotiza_cambio', '$420'], ['make it 8 caps', 'cotiza_cambio', '$450'], ['change the shirts to 25', 'cotiza_cambio', '$542.50'], ['shirts at 17.50', 'cotiza_cambio', '$517.50'], ['replace the caps with 12 mugs at 8', 'cotiza_cambio', '$533.50'], ['remove the mugs', 'cotiza_cambio', '$437.50'], ['add 10 more', 'cotiza_cambio', '$612.50'], ['take off 5', 'cotiza_cambio', '$525'], ['double it', 'cotiza_cambio', '$1,050'], ['half', 'cotiza_cambio', '$525'], ['the client is Carlos Gomez', 'cotiza', '$525']],
    [['schedule a meeting with Carlos on Monday at 10 am', 'cita', '10:00 AM'], ['yes', 'cita_agendada', '10:00 AM'], ['move the meeting to Thursday', 'cita', '10:00 AM'], ['yes', 'cita_agendada', '10:00 AM'], ['change it to 4', 'cita', '4:00 PM'], ['yes', 'cita_agendada', '4:00 PM'], ['add it to my calendar', 'ics'], ['hello', 'saludo'], ['push the meeting with Carlos back to Friday at 11', 'cita', '11:00 AM'], ['yes', 'cita_agendada', '11:00 AM'], ['what meetings do I have', 'lista'], ['cancel the meeting', 'cita_borrada']],
    [['remind me in 10 minutes to call my mom', 'tarea_aviso'], ['remind me to pay the electric bill tomorrow', 'tarea'], ['what do I have to do', 'lista'], ['I already paid the electric bill', 'tarea_hecha'], ['I called my mom', 'tarea_hecha'], ['set an alarm for 5', 'tarea_aviso'], ['set a timer for 10 minutes for the coffee', 'tiempo', '10:00'], ['how much is left', 'tiempo_resta'], ['cancel it', 'tiempo_cancelado']],
    [["I'm here", 'llegada'], ["I'm leaving", 'salida'], ['when can I buy you', 'precio'], ['do you work offline', 'quien'], ['what AI model do you use', 'quien'], ['where does my data go', 'datos'], ['are you recording me', 'datos'], ['I love you', 'gracias'], ['I want a demo', 'persona'], ['where are you located', 'ocean'], ['do you build websites', 'ocean'], ['do you make apps', 'ocean'], ['can you call me', 'persona'], ['what services do you have', 'ocean'], ["thanks you're awesome", 'gracias']],
    [['take a note we need to send the proposal on Friday and Laura will review the contract', 'nota'], ['download the minutes', 'acta'], ['add them to my tasks', 'nota_tareas']],
    [['quote a wedding for 80 people at 45 per person', 'cotiza', '$3,600']],
    [['quote a party for 30 guests at 1200', 'cotiza', '$1,200']],
    [['send an invoice for 20 shirts at 18', 'cotiza', '$360']],
    [['quote oil change 60 and wheel balance 40', 'cotiza_pregunta', '$0']],
    [['how much do you charge for a website', 'interes']],
    [['quote 12 English classes at 40 with a 15% discount no tax for Marta Ruiz', 'cotiza', '$408'], ['tax of 7', 'cotiza_cambio', '$436.56'], ['remove the discount', 'cotiza_cambio', '$513.60']],
    [['meeting tomorrow', 'cita_pregunta', '9:00 AM'], ['at 5', 'cita', '5:00 PM'], ['yes', 'cita_agendada', '5:00 PM']],
    [['appointment with the dentist January 15 at 3:30', 'cita', '3:30 PM'], ['change the name to Dr. Rojas', 'cita', '3:30 PM'], ['an hour later', 'cita', '4:30 PM'], ['earlier', 'cita', '4:00 PM'], ['the next day', 'cita', '4:00 PM'], ['make it one hour long', 'cita', '4:00 PM'], ['yes please', 'cita_agendada', '4:00 PM']],
    [['book me next Tuesday from 2 to 3 with Felipe', 'cita', '2:00 PM']],
    [['meeting today at 10', 'cita', '10:00 PM']],
    [["mom's birthday March 5", 'tarea']],
    [['pay the rent on Friday', 'tarea']],
    [['remind me to send the quote to Pedro tomorrow at 9', 'tarea_aviso']],
    [['schedule a call with Pedro tomorrow at 3 to review the quote', 'cita', '3:00 PM']],
    [['can you quote me a kitchen remodel at 12,500 for the Garcia family', 'cotiza', '$12,500']],
    [['I need a quote for 5 AC units at $1,200 each and 2 installs at 350', 'cotiza', '$6,700']],
    [['quote 20 shirts at 18.50', 'cotiza', '$370'], ['how much is 20 times 3', 'calculo'], ['add a task buy coffee', 'tarea']],
    [['quote 20 shirts at 18.50', 'cotiza', '$370'], ['never mind', 'cotiza_cancelada']],
    [['quote 20 shirts at 18.50', 'cotiza', '$370'], ['yes but make it 30', 'cotiza_cambio', '$555'], ['sorry I meant 25', 'cotiza_cambio', '$462.50'], ['they were 22', 'cotiza_cambio', '$407'], ['at 19 instead', 'cotiza_cambio', '$418'], ['with shipping for 15', 'cotiza_cambio', '$433'], ['no shipping', 'cotiza_cambio', '$418'], ['lower the price', 'cotiza_pregunta', '$418'], ['17', 'cotiza', '$374'], ['what time is it', 'hora'], ['make it 40', 'cotiza_cambio', '$680'], ['how much would it be with a discount of 10%', 'cotiza_cambio', '$612'], ['in pesos', 'cotiza', 'COP 612'], ['in dollars', 'cotiza', '$612'], ['okay', 'cotiza_aprobada', '$612'], ['approve it', 'pdf'], ['print it', 'pdf']],
    [['quote 20 shirts at 18.50 for Ana', 'cotiza', '$370'], ['book a meeting with Ana tomorrow at 3', 'cita', '3:00 PM'], ['show me the quote for Ana', 'cotiza', '$370'], ['what do I have pending', 'lista'], ['show me the meeting with Ana', 'cita', '3:00 PM'], ['thanks', 'gracias'], ['open the quote', 'cotiza', '$370']],
    [['call Monica', 'afuera'], ['yes', 'tarea'], ['I called her', 'tarea_hecha']],
    [['call Monica', 'afuera'], ['no', 'inicio']],
    [['take meeting notes', 'dicta']],
    [['write down the supplier will send the sample on Tuesday and Pedro is going to pay the deposit tomorrow', 'nota'], ['download the minutes', 'acta'], ['move them to my tasks', 'nota_tareas'], ['what do I have to do tomorrow', 'lista']],
    [['set a timer', 'tiempo_pregunta'], ['5', 'tiempo', '5:00'], ['pause', 'tiempo_pausa'], ['resume', 'tiempo_sigue'], ['add 2 minutes', 'tiempo_mas'], ['how much time is left', 'tiempo_resta'], ['delete it', 'tiempo_cancelado']],
    [['countdown 90 seconds', 'tiempo', '1:30'], ['stop it', 'tiempo_pausa'], ['resume', 'tiempo_sigue'], ['restart', 'tiempo', '1:30']],
    [['check me in', 'llegada'], ['what time did I arrive', 'llegada_ver'], ['how long have I been here', 'llegada_ver'], ['check me out', 'salida']],
    [['speak louder', 'sonido'], ['be quiet', 'sonido'], ['say that again', 'repite'], ['help', 'ayuda'], ['clear everything', 'borrar_pregunta'], ['yes', 'borrado']],
    [['who won the game', 'red'], ['recommend a restaurant', 'red'], ['translate hello to Spanish', 'red'], ['open WhatsApp', 'persona'], ["send a message to my mom that I'm running late", 'afuera'], ['search flights to Miami', 'red'], ['haha', 'nose'], ['asdfgh', 'nose']],
    [['quote 20 shirts at 18.50 with shipping of 15', 'cotiza', '$385'], ["I don't want the shipping", 'cotiza_cambio', '$370'], ["don't approve it yet", 'luego'], ['what do I have pending', 'lista'], ['approve it', 'cotiza', '$370'], ['yes', 'cotiza_aprobada', '$370']],
  ],
  zh: [
    [['你好', 'saludo'], ['报价3个监控摄像头，每个250美元，给迈阿密之家', 'cotiza', 'US$750'], ['加税', 'cotiza_cambio', 'US$802.50'], ['打九折', 'cotiza_cambio', 'US$722.25'], ['一共多少钱', 'cotiza', 'US$722.25'], ['发给Carlos', 'enviar_antes', 'US$722.25'], ['打开报价', 'cotiza', 'US$722.25'], ['下载PDF', 'cotiza', 'US$722.25'], ['批准', 'cotiza_aprobada', 'US$722.25'], ['下载PDF', 'pdf'], ['用WhatsApp发出去', 'enviar', 'US$722.25'], ['谢谢', 'gracias']],
    [['报价20件T恤，每件18美元，5顶帽子，每顶12美元', 'cotiza', 'US$420'], ['帽子单价10美元', 'cotiza_cambio', 'US$410'], ['帽子改成8顶', 'cotiza_cambio', 'US$440'], ['T恤改成25件', 'cotiza_cambio', 'US$530'], ['去掉帽子', 'cotiza_cambio', 'US$450'], ['再加10件', 'cotiza_cambio', 'US$630'], ['减少5件', 'cotiza_cambio', 'US$540'], ['翻倍', 'cotiza_cambio', 'US$1,080'], ['客户是王先生', 'cotiza', 'US$1,080']],
    [['下周一上午十点和Carlos开会', 'cita', '10:00'], ['好的', 'cita_agendada', '10:00'], ['改到周四', 'cita', '10:00'], ['好的', 'cita_agendada', '10:00'], ['改到下午四点', 'cita', '16:00'], ['好的', 'cita_agendada', '16:00'], ['加到我的日历', 'ics'], ['把会议推迟到周五', 'cita', '16:00'], ['取消会议', 'cita_borrada'], ['有哪些会议', 'lista']],
    [['十分钟后提醒我给妈妈打电话', 'tarea_aviso'], ['明天提醒我交电费', 'tarea'], ['我有什么任务', 'lista'], ['我已经交电费了', 'tarea_hecha'], ['计时10分钟', 'tiempo', '10:00'], ['还有多久', 'tiempo_resta'], ['取消', 'tiempo_cancelado']],
    [['我到了', 'llegada'], ['我走了', 'salida'], ['你多少钱', 'precio'], ['什么时候上市', 'precio'], ['离线能用吗', 'quien'], ['我的数据存在哪里', 'datos'], ['你们做网站吗', 'ocean'], ['你们在哪里', 'ocean'], ['我想要演示', 'persona'], ['给我打电话', 'persona'], ['你真厉害', 'gracias'], ['再见', 'adios']],
    [['报价20件T恤，每件18美元', 'cotiza', 'US$360'], ['改成30件', 'cotiza_cambio', 'US$540'], ['不对，是25件', 'cotiza_cambio', 'US$450'], ['单价17美元', 'cotiza_cambio', 'US$425'], ['再加运费15美元', 'cotiza_cambio', 'US$440'], ['便宜一点', 'cotiza_pregunta', 'US$440'], ['16美元', 'cotiza', 'US$441'], ['现在几点了', 'hora'], ['改成40件', 'cotiza_cambio', 'US$1,065'], ['好的', 'cotiza_aprobada', 'US$1,065'], ['批准', 'pdf'], ['打印', 'pdf']],
    [['报价20件T恤，每件18美元，给Ana', 'cotiza', 'US$360'], ['明天下午三点和Ana开会', 'cita', '15:00'], ['打开报价', 'cotiza', 'US$360'], ['我有什么待办', 'lista'], ['谢谢', 'gracias']],
    [['打电话给Monica', 'afuera'], ['好的', 'tarea'], ['我已经打了电话了', 'tarea_hecha']],
    [['开始会议记录', 'dicta']],
    [['记笔记：供应商周二会发送样品，Pedro明天要付定金', 'nota'], ['下载纪要', 'acta'], ['我有什么任务', 'lista']],
    [['计时', 'tiempo_pregunta'], ['5', 'tiempo', '5:00'], ['暂停', 'tiempo_pausa'], ['继续', 'tiempo_sigue'], ['加2分钟', 'tiempo_mas'], ['还剩多久', 'tiempo_resta'], ['取消', 'tiempo_cancelado']],
    [['我到了', 'llegada'], ['我几点到的', 'llegada_ver'], ['下班', 'salida']],
    [['静音', 'sonido'], ['打开声音', 'sonido'], ['再说一遍', 'repite'], ['帮助', 'ayuda'], ['清除所有数据', 'borrar_pregunta'], ['好的', 'borrado']],
    [['谁赢了比赛', 'red'], ['推荐一家餐厅', 'red'], ['今天天气怎么样', 'red'], ['哈哈', 'nose']],
    [['报价20件T恤，每件18美元', 'cotiza', 'US$360'], ['先不批准', 'luego'], ['我有什么待办', 'lista']],
  ],
}
test('conversaciones enteras: corrige un renglón por su nombre, suma, resta, mueve citas y contesta lo que le pregunten', () => {
  for (const l of LANGS)
    for (const charla of CHARLAS[l]) {
      const { S, di } = gadget(l)
      for (const [frase, hizo, cifra] of charla) {
        const r = di(frase), c = S.cara()
        assert.equal(r.hizo, hizo, `${l}: «${frase}» hizo ${r.hizo}, no ${hizo}`)
        if (cifra) assert.equal((c.paso?.cifra ? c.paso.valor : c.grande).replace(/\u00a0/g, ' '), cifra, `${l}: «${frase}»`)
      }
    }
})

test('lo que se le pide significa lo mismo desde cualquier pantalla', () => {
  // con una cotización o una cita a la vista, «cuenta 5 minutos» no cambia la cantidad ni la duración
  const pantallas = {
    es: ['cotiza 3 sillas a 90.000', 'cotiza 3 sillas a 90.000|sí', 'cotiza 3 sillas', 'cita con Ana mañana a las 10', 'cita con Ana mañana a las 10|sí', 'cuenta 2 minutos', 'un temporizador', 'recuérdame comprar café', 'anota que hay que llamar a Luis', 'llegué', '¿qué hora es?', '@memory', '@quote'],
    en: ['quote 3 chairs at 90', 'quote 3 chairs at 90|yes', 'quote 3 chairs', 'meeting with Ana tomorrow at 10', 'meeting with Ana tomorrow at 10|yes', 'set a 2 minute timer', 'timer', 'remind me to buy coffee', 'take a note: we need to call Luis', "I'm here", 'what time is it', '@memory', '@quote'],
    zh: ['报价3把椅子，每把90美元', '报价3把椅子，每把90美元|好的', '报价3把椅子', '明天上午十点和Ana开会', '明天上午十点和Ana开会|好的', '计时2分钟', '计时', '提醒我买咖啡', '记笔记：需要给Luis打电话', '我到了', '现在几点了', '@memory', '@quote'],
  }
  const mas = { es: ['cuenta 5 minutos', '5 minutos'], en: ['count 5 minutes', '5 minutes'], zh: ['5分钟'] }
  for (const l of LANGS) {
    const frases = [...TEXTOS[l].sugiere.inicio, ...TEXTOS[l].sugiere.lista, ...TEXTOS[l].sugiere.reuniones, ...mas[l]]
    for (const f of new Set(frases)) {
      const base = gadget(l).di(f).hizo
      for (const p of pantallas[l]) {
        // «5 minutos» con una cita en pantalla sí es su duración
        if (mas[l].at(-1) === f && /Ana/.test(p)) continue
        const { di } = gadget(l)
        di(...p.split('|'))
        const r = di(f).hizo
        const bien = r === base || (base === 'lista' && r === 'lista') || (base === 'cita' && r === 'cita_cruce') || (f === mas[l].at(-1) && r === 'tiempo')
        assert.ok(bien, `${l}: «${f}» después de «${p}» hizo ${r}, no ${base}`)
      }
    }
  }
})

test('y las frases largas dan lo mismo, al centavo, haya lo que haya en pantalla', () => {
  // con otra cotización abierta, «10 chairs for 500 in total» volvía a multiplicar: se vio en la vista previa, no en las pruebas
  const antes = {
    es: ['cotiza 3 sillas a 90.000', 'cotiza 3 sillas a 90.000|sí', 'cotiza 3 sillas', 'cotiza 3 sillas a 90.000 y 2 mesas', 'quiero cotizar', 'cita con Ana mañana a las 10', 'cita con Ana', 'cuenta 2 minutos', 'recuérdame comprar café', 'anota que hay que llamar a Luis', '¿cuánto es 20 por 3?'],
    en: ['quote 3 chairs at 90', 'quote 3 chairs at 90|yes', 'quote 3 chairs', 'quote 3 chairs at 90 and 2 desks', 'I want a quote', 'meeting with Ana tomorrow at 10', 'meeting with Ana', 'set a 2 minute timer', 'remind me to buy coffee', 'take a note: we need to call Luis', "what's 20 times 3"],
    zh: ['报价3把椅子，每把90美元', '报价3把椅子，每把90美元|好的', '报价3把椅子', '明天上午十点和Ana开会', '计时2分钟', '提醒我买咖啡', '记笔记：需要给Luis打电话'],
  }
  const frases = {
    es: ['Cotiza 10 lámparas por 500 mil en total', 'Cotiza 10 lámparas y 2 camas por 900 mil en total', 'Cotiza 10 lámparas a 50 mil y 2 camas', 'Cotiza 10 lámparas y 2 camas', 'Cotiza 20 camisetas a 18.500 para Laura y 5 gorras', 'Toma nota: comprar pan, llamar al contador y enviar la factura', 'Anota: enviar la factura'],
    en: ['Quote 10 lamps for 500 in total', 'Quote 10 lamps and 2 beds for 900 total', 'Quote 10 lamps at 50 and 2 beds', 'Quote twenty shirts at eighteen fifty for Laura', 'Take a note: buy bread, call the accountant and send the invoice'],
    zh: ['报价10盏灯，一共500美元', '报价10盏灯和2张床，一共900美元', '记笔记：发报价给Pedro，买面包'],
  }
  for (const l of LANGS) for (const f of frases[l]) {
    const dice = (previas) => {
      const s = crearSistema({ lang: l, enCasa: l === 'es', ahora: () => INICIO })
      for (const p of previas) s.decir(p)
      return s.decir(s.mejor([f])).texto
    }
    const solo = dice([])
    for (const p of antes[l]) assert.equal(dice(p.split('|')), solo, `${l}: «${f}» después de «${p}»`)
  }
})

test('en voz alta las cifras, las horas y los plazos se leen como se dicen', () => {
  for (const [l, a, b] of [
    ['es', 'Son $ 370.000. ¿La apruebo?', 'Son trescientos setenta mil pesos. ¿La apruebo?'],
    ['es', 'Ahora son $ 1.200.000. ¿La apruebo así?', 'Ahora son un millón doscientos mil pesos. ¿La apruebo así?'],
    ['es', 'Son $ 2.000.000 para Laura. ¿La apruebo?', 'Son dos millones de pesos para Laura. ¿La apruebo?'],
    ['es', 'Son US$ 802,50. ¿La apruebo?', 'Son ochocientos dos dólares con cincuenta centavos. ¿La apruebo?'],
    ['es', 'El IVA del 19 % son $ 70.300.', 'El iva del diecinueve por ciento son setenta mil trescientos pesos.'],
    ['es', 'Martes, 29 de diciembre, 3:00 p. m. ¿La agendo?', 'Martes veintinueve de diciembre, a las tres de la tarde. ¿La agendo?'],
    ['es', 'Agendada: viernes, 1 de enero, 1:15 p. m.', 'Agendada: viernes primero de enero, a la una y cuarto de la tarde.'],
    ['es', 'Son las 8:30 p. m.', 'Son las ocho y media de la noche.'],
    ['es', 'Son las 12:00 p. m.', 'Son las doce del mediodía.'],
    ['es', 'Son las 5:07 a. m.', 'Son las cinco y siete de la mañana.'],
    ['es', 'Listo, cuento 1 min 30 s.', 'Listo, cuento un minuto y treinta segundos.'],
    ['es', 'Salida registrada: 5:15 p. m. Estuviste 1 h 5 min.', 'Salida registrada: a las cinco y cuarto de la tarde. Estuviste una hora y cinco minutos.'],
    ['es', 'Anotado: comprar 21 camisetas, 1 mapa y 200 sillas.', 'Anotado: comprar veintiuna camisetas, un mapa y doscientas sillas.'],
    ['es', 'Anotado: llamar al +57 300 555 0199.', 'Anotado: llamar al más cincuenta y siete, tres cero cero, cinco cinco cinco, cero uno, nueve nueve.'],
    ['es', 'Anotado: ir a la Calle 5 # 38-25.', 'Anotado: ir a la Calle cinco número treinta y ocho, veinticinco.'],
    ['es', 'Da -0,5.', 'Da menos cero coma cinco.'],
    ['es', 'Anotado: vuelo AV 8421 a las 5.', 'Anotado: vuelo AV ocho mil cuatrocientos veintiuno a las cinco.'],
    ['en', 'That’s $360. Should I approve it?', 'That’s $360. Should I approve it?'],
    ['en', 'Okay, counting 5 min.', 'Okay, counting 5 minutes.'],
    ['zh', '共 US$360。要批准吗？', '共 360美元。要批准吗？'],
  ])
    assert.equal(paraLeer(a, l), b)
  for (const [n, b] of [[0, 'cero'], [16, 'dieciséis'], [100, 'cien'], [101, 'ciento uno'], [1000, 'mil'], [21_000, 'veintiún mil'], [1_000_000, 'un millón'], [1_234_567, 'un millón doscientos treinta y cuatro mil quinientos sesenta y siete'], [2_000_000_000, 'dos mil millones']]) assert.equal(enPalabras(n), b)
  // una nota larga se corta donde termina una frase, y nunca pasa del tope de la función
  assert.equal(recorta('Una frase. '.repeat(60), 100).length <= 100, true)
  assert.match(recorta('Una frase. '.repeat(60), 100), /frase\.$/)
  assert.ok(recorta('palabra '.repeat(200), 420).length <= 420)
})

test('cada frase fija del gadget tiene su grabación, y ninguna sobra', () => {
  for (const l of LANGS) {
    const lista = frases(l), hay = new Set(GRABADAS[l].split(' '))
    assert.equal(new Set(lista.map((f) => f.id)).size, lista.length, `${l}: dos frases con la misma huella`)
    const faltan = lista.filter((f) => !hay.has(f.id) || !existsSync(donde(l, f.id)))
    assert.deepEqual(faltan.map((f) => f.dicho), [], `${l}: hay que grabarlas (docs/v19/NOTAS.md, «Séptima parte»)`)
    assert.equal(hay.size, lista.length, `${l}: hay grabaciones de frases que ya no se usan: corre tools/v19/voz/monta.py`)
    // lo que contesta a los ejemplos de la página se dice completo, sin depender de ningún servicio
    assert.ok(hay.has(huella(paraLeer(TEXTOS[l].voz.saludo, l))))
  }
  // los navegadores las guardan un año: si una cambia y el sello no, habría quien oyera dos voces distintas
  const h = createHash('sha1')
  for (const l of LANGS) for (const id of GRABADAS[l].split(' ')) h.update(readFileSync(donde(l, id)))
  assert.equal(TANDA, h.digest('hex').slice(0, 8), 'cambió una grabación: corre tools/v19/voz/monta.py')
})

test('todo lo que dice existe en los tres idiomas y nada queda en blanco', () => {
  for (const l of LANGS) {
    for (const v of VOCES) assert.ok(TEXTOS[l].voz[v].length > 1, `${l}: ${v}`)
    for (const [k, v] of Object.entries(TEXTOS[l].ui)) assert.ok(v, `${l}: ui.${k}`)
    assert.deepEqual(Object.keys(TEXTOS[l]).sort(), Object.keys(TEXTOS.es).sort())
  }
  // las frases grabadas no llevan cifras: una sola grabación sirve para cualquier dato
  for (const l of LANGS) for (const v of VOCES) assert.doesNotMatch(TEXTOS[l].voz[v], /\d/, `${l}: ${v}`)
  assert.equal(dinero(370000, 'COP', 'es'), '$ 370.000')
  assert.equal(dinero(18.5, 'USD', 'en'), '$18.50')
})

// ---- la pantalla redonda ----
/** ancho aproximado de Lexend y Unbounded: suficiente para probar que todo cabe */
const medir = (s, px, peso, titular) => [...s].reduce((w, c) => w + (/\p{Script=Han}/u.test(c) ? 1 : /[ .,:;'·|il]/.test(c) ? 0.3 : titular ? 0.8 : 0.58), 0) * px
const CASOS = {
  es: ['', '@quote', '@nfc', '@memory', 'hola', 'qué puedes hacer', 'llama a Mónica', 'cuánto cuesta', 'cuánto es 19% de 2.400.000', 'ya llegué', 'ya llegué|+60|me voy', 'cuenta 5 minutos', 'un temporizador', 'cuenta 5 minutos|+301', 'cotiza 20 camisetas a 18.500 para el colegio San José', 'cotiza 20 camisetas a 18.500 para el colegio San José|sí', 'cotiza 20 camisetas a 18.500|agrega 5 gorras a 12.000|agrega 3 sacos a 90.000|agrega 2 morrales a 120.000|agrega 9 lápices a 1.000|con iva|10 % de descuento', 'cotiza 999 mantenimientos preventivos y correctivos de aires acondicionados industriales a 1.250.000 para la Corporación Autónoma Regional del Valle del Cauca', 'hazme una cotización', 'cotiza 20 camisetas', 'cita con Laura el martes a las 3 para revisar la propuesta de la página web nueva', 'cita con Laura el martes a las 3|sí', 'recuérdame llamar a Ana', 'recuérdame llamar a Ana|recuérdame comprar café|recuérdame pagar la luz mañana|cita con Laura el martes a las 3|sí|cotiza 3 sillas a 90 mil|qué tengo pendiente', 'toma nota: Laura va a revisar el contrato y hay que comprar pintura mañana', 'toma nota: el cliente prefiere el azul'],
  en: ['', '@quote', 'what can you do', 'call Monica', 'quote 20 shirts at 18.50 for San Jose School', 'quote 20 shirts at 18.50|yes', 'meeting with Laura Tuesday at 3', 'meeting with Laura Tuesday at 3|yes', 'I’m here', 'set a 5 minute timer', 'take a note: we need to send the proposal on Friday'],
  zh: ['', '@quote', '你能做什么', '报价20件T恤，每件18美元，给圣何塞学校', '报价20件T恤，每件18美元|好的', '明天下午三点和Laura开会', '我到了', '计时5分钟'],
}
const caras = function* () {
  for (const l of LANGS) for (const oye of [true, false]) for (const guion of CASOS[l]) {
    const { S, di } = gadget(l, { oye: () => oye })
    if (guion) di(...guion.split('|'))
    yield { l, guion, cara: S.cara(), S }
  }
  // en otros equipos los botones dicen otra cosa, y también tienen que caber
  for (const l of LANGS) for (const entrega of [{ archivo: 'comparte', enviar: 'menu', cita: 'archivo' }, { archivo: 'no', enviar: 'whatsapp', cita: 'google' }]) for (const guion of CASOS[l].filter((x) => x.includes('|') || /^(?:toma nota|anota|take a note|note|记笔记|cita|meeting|明天)/i.test(x))) {
    const { S, di } = gadget(l, { entrega })
    di(...guion.split('|'))
    yield { l, guion: `${guion} (${entrega.archivo})`, cara: S.cara(), S }
  }
}
test('en la pantalla todo cabe dentro del círculo, nada se pisa y los botones responden donde se ven', () => {
  let n = 0
  for (const { l, guion, cara } of caras())
    for (const chica of [false, true]) {
      const { piezas, zonas } = componer(cara, chica, medir, l === 'zh')
      const donde = `${l}${chica ? ' teléfono' : ''}: «${guion}»`
      n++
      for (const p of piezas) {
        if (p.k === 'texto') {
          const w = medir(p.s, p.px, p.peso), x0 = p.al === 'left' ? p.x : p.al === 'right' ? p.x - w : p.x - w / 2
          assert.ok(p.s.trim(), donde)
          assert.ok(x0 >= 466 - cuerda(p.y, 0) && x0 + w <= 466 + cuerda(p.y, 0), `${donde}: «${p.s}» se sale`)
          assert.ok(p.px >= (chica ? 26 : 19), `${donde}: «${p.s}» quedó en ${p.px}`)
        }
        if (p.k === 'boton') for (const x of [p.x, p.x + p.w]) for (const y of [p.y, p.y + p.h]) assert.ok(Math.hypot(x - 466, y - 466) < 455 + p.h * 0.3, `${donde}: el botón ${p.b.texto} se sale`)
      }
      // lo que se toca mide lo que mide un dedo: 44 px en un teléfono de 390, donde la pantalla mide unos 290
      for (const z of zonas) {
        const alto = z.redonda ? z.w * 2 : z.h
        if (chica) assert.ok(alto * (290 / LADO) >= 25, `${donde}: ${z.id}`)
        const cx = z.redonda ? z.x : z.x + z.w / 2, cy = z.redonda ? z.y : z.y + z.h / 2
        assert.equal(toque(cx, cy, { piezas, zonas }, cara.modo), z.id, `${donde}: ${z.id}`)
      }
      // las filas, el paso y los botones no se montan unos sobre otros
      const cajas = piezas.filter((p) => ['texto', 'cifra', 'boton'].includes(p.k) && p.y < 800).map((p) => (p.k === 'boton' ? [p.y, p.y + p.h] : p.k === 'cifra' ? [p.y - p.px * 0.72, p.y] : [p.y - p.px * 0.7, p.y]))
      const renglonesY = [...new Map(cajas.map((c) => [Math.round(c[0]), c])).values()].sort((a, b) => a[0] - b[0])
      const botonY = piezas.find((p) => p.k === 'boton')?.y ?? 999
      for (const c of renglonesY) if (c[0] < botonY) assert.ok(c[1] <= botonY + 1, `${donde}: algo toca los botones`)
      // en la pantalla, uno o dos botones; los demás van solo en la consola y siempre después
      const dos = cara.botones.filter((b) => !b.lado)
      assert.ok(dos.length <= 2 && dos.length >= 1, donde)
      assert.deepEqual(cara.botones.slice(0, dos.length), dos, donde)
      assert.equal(piezas.filter((p) => p.k === 'boton').length, dos.length, donde)
    }
  assert.ok(n > 150)
})

test('los iconos y la orbe responden, y escuchando, cualquier toque termina', () => {
  const { S } = gadget()
  const comp = componer(S.cara(), false, medir)
  for (const { m, x, y } of ICONOS) assert.equal(toque(x, y, comp, 'inicio'), `ir:${m}`)
  assert.equal(toque(466, ORBE.inicio.y, comp, 'inicio'), 'orbe')
  assert.equal(toque(466, ORBE.tarjeta.y, { piezas: [], zonas: [] }, 'tarjeta'), 'orbe')
  assert.equal(toque(4, 4, comp, 'inicio'), null)
  assert.equal(toque(300, 500, comp, 'voz'), 'parar')
  assert.deepEqual(MISIONES, ['home', 'quote', 'voice', 'nfc', 'memory'])
  assert.deepEqual(partes('$ 370.000').map((p) => p.s), ['$ ', '370.000'])
  assert.deepEqual(partes('3:00 p. m.').map((p) => p.s), ['3:00', ' p. m.'])
  assert.ok(renglones(medir, 'una frase larga que no cabe en un solo renglón', 40, 400, 400, false).every((r) => medir(r, 40, 400) <= 400))
})

// ---- mandar ----
test('manda lo que está listo, y primero pide la aprobación', () => {
  const { S, di } = gadget()
  // sin nada que mandar no se inventa: ofrece dejarlo como tarea
  assert.equal(di('mándala por WhatsApp').hizo, 'afuera')
  di('cotiza 20 camisetas a 18.500 para Ana')
  const antes = di('mándala por WhatsApp')
  assert.equal(antes.hizo, 'enviar_antes')
  assert.ok(antes.espera && !antes.efecto)
  assert.equal(S.memoria().cotizaciones.at(-1).estado, 'borrador')
  di('sí')
  for (const [frase, por] of [['mándala por WhatsApp', 'whatsapp'], ['envíala por correo', 'correo'], ['compártela', ''], ['envíale la cotización a Ana', ''], ['mándasela por wasap', 'whatsapp'], ['#enviar', '']]) {
    const { efecto } = di(frase)
    assert.equal(efecto?.t, 'enviar', frase)
    assert.equal(efecto.por, por, frase)
    assert.equal(efecto.que.cosa, 'cotizacion', frase)
  }
  // una pregunta suelta no le quita el tema
  di('¿qué hora es?')
  assert.equal(di('mándala por WhatsApp').efecto?.que.cosa, 'cotizacion')
  // falta el precio: primero lo pregunta
  di('cotiza 3 sillas')
  assert.equal(di('mándala por WhatsApp').hizo, 'cotiza_pregunta')
  // la cita y la nota también
  di('cita con Laura mañana a las 3')
  assert.equal(di('mándale la cita por WhatsApp').hizo, 'enviar_antes')
  assert.equal(di('sí', 'mándasela por WhatsApp').efecto?.que.cosa, 'cita')
  di('toma nota: hay que enviar la propuesta el viernes')
  assert.equal(di('comparte el acta por correo').efecto?.que.cosa, 'nota')
  assert.equal(di('mándasela a Laura').efecto?.que.cosa, 'nota')
  // lo que hay que mandar después es una tarea, y queda con su nombre
  di('cotiza 20 camisetas a 18.500 para Ana', 'sí', 'hay que mandarla el lunes')
  assert.equal(S.memoria().tareas.at(-1).que, 'Mandar la cotización para Ana')
  assert.equal(di('mándala mañana a las 9').hizo, 'afuera')
  // los mensajes a alguien siguen siendo cosa de afuera
  assert.equal(di('mándale un whatsapp a Juan').hizo, 'afuera')
  assert.equal(di('escríbele a Pedro que ya voy').hizo, 'afuera')
})
test('los botones dicen lo que ese equipo puede hacer', () => {
  const ids = (entrega, ...pasos) => {
    const { S, di } = gadget('es', { entrega })
    di(...pasos)
    return S.cara().botones.map((b) => (b.lado ? '+' : '') + b.texto).join(' | ')
  }
  const COT = ['cotiza 20 camisetas a 18.500', 'sí'], CITA = ['cita con Laura mañana a las 3', 'sí'], NOTA = ['toma nota: hay que enviar la propuesta el viernes']
  const pc = { archivo: 'baja', enviar: 'whatsapp', cita: 'archivo' }, iphone = { archivo: 'comparte', enviar: 'menu', cita: 'archivo' }, android = { archivo: 'baja', enviar: 'menu', cita: 'google' }, dentro = { archivo: 'no', enviar: 'whatsapp', cita: 'google' }
  assert.equal(ids(pc, ...COT), 'Descargar PDF | Listo | +Por WhatsApp')
  assert.equal(ids(iphone, ...COT), 'Compartir PDF | Listo')
  assert.equal(ids(android, ...COT), 'Descargar PDF | Listo | +Compartir')
  assert.equal(ids(dentro, ...COT), 'Enviar por WhatsApp | Listo')
  assert.equal(ids(pc, ...CITA), 'Al calendario | Listo | +Google Calendar | +Por WhatsApp')
  assert.equal(ids(android, ...CITA), 'Al calendario | Listo | +Por WhatsApp')
  assert.equal(ids(iphone, ...NOTA), 'Compartir acta | Pasar a tareas')
  assert.equal(ids(dentro, ...NOTA), 'Enviar por WhatsApp | Pasar a tareas')
  assert.match(gadget('es', { entrega: dentro }).di(...COT).texto, /abre esta página en tu navegador/)
})
test('el mensaje lleva las cuentas completas, dice de dónde salió y el enlace de la cita lleva la hora bien', () => {
  const { S, di } = gadget()
  di('cotiza 20 camisetas a 18.500 para Ana', 'agrega 5 gorras a 12.000', '10 % de descuento', 'con iva', 'sí')
  const c = S.memoria().cotizaciones.at(-1)
  const { titulo, texto } = A.enTexto({ cosa: 'cotizacion', de: c }, 'es')
  assert.equal(titulo, 'Cotización OG-0001')
  assert.equal(
    texto.replace(/\u00a0/g, ' '),
    ['Para: Ana', '', '20 × Camisetas: $ 370.000 ($ 18.500 c/u)', '5 × Gorras: $ 60.000 ($ 12.000 c/u)', 'Subtotal: $ 430.000', '10 % de descuento: -$ 43.000', 'IVA 19 %: $ 73.530', 'Total: $ 460.530', '', TEXTOS.es.doc.firma].join('\n'),
  )
  di('reunión con Laura el martes a las 3 para revisar el contrato', 'sí')
  const k = S.memoria().citas.at(-1)
  const u = new URL(A.enlaceGoogle(k, 'es'))
  assert.equal(u.origin + u.pathname, 'https://calendar.google.com/calendar/render')
  assert.equal(u.searchParams.get('text'), 'Reunión con Laura')
  const [a, b] = u.searchParams.get('dates').split('/')
  const hora = (s) => new Date(s.replace(/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z/, '$1-$2-$3T$4:$5:$6Z')).getTime()
  assert.equal(hora(a), k.fecha)
  assert.equal(hora(b) - hora(a), k.min * 60_000)
  assert.match(A.enAplicacion(u.href), /^intent:\/\/calendar\.google\.com\/.*package=com\.google\.android\.calendar;S\.browser_fallback_url=https%3A%2F%2F/)
  assert.match(A.enTexto({ cosa: 'cita', de: k }, 'es').texto, /^Martes,? 29 de diciembre, 3:00 p\. m\. \(30 min\)\nRevisar el contrato/)
  // y en los tres idiomas sale completo, con la firma
  for (const l of LANGS) {
    const g = gadget(l)
    g.di(...{ es: ['cotiza 2 sillas a 90 mil', 'sí'], en: ['quote 2 chairs at 90', 'yes'], zh: ['报价2把椅子，每把90美元', '好的'] }[l])
    const m = A.enTexto({ cosa: 'cotizacion', de: g.S.memoria().cotizaciones.at(-1) }, l).texto
    assert.match(m, /180/, l)
    assert.ok(m.endsWith(TEXTOS[l].doc.firma), l)
    assert.ok(!/undefined|NaN/.test(m), m)
    const n = A.enTexto({ cosa: 'nota', de: { id: 9, texto: 'x'.repeat(4000), fecha: INICIO, tareas: ['uno'], fechas: ['dos'] } }, l)
    assert.ok(n.texto.length < 1800 && n.titulo.length > 6, l)
  }
})

// ---- lo que llega del micrófono ----
test('une lo que va llegando del micrófono sin repetir ni perder', () => {
  assert.equal(junta(['cotiza 20 camisetas', ' y 5 gorras']), 'cotiza 20 camisetas y 5 gorras')
  assert.equal(junta(['Cotiza', 'cotiza veinte', 'cotiza veinte camisetas']), 'cotiza veinte camisetas')
  assert.equal(junta(['', ' hola ', '']), 'hola')
  assert.equal(junta(['报价20件', 'T恤，每件18美元']), '报价20件 T恤，每件18美元')
  assert.equal(junta(['周二下午', '三点和Laura开会']), '周二下午三点和Laura开会')
  assert.equal(unaVez('cotiza 20 camisetas cotiza 20 camisetas'), 'cotiza 20 camisetas')
  assert.equal(unaVez('cotiza 20 camisetas a 18.500'), 'cotiza 20 camisetas a 18.500')
  assert.equal(unaVez('no no'), 'no no')
})

// ---- los archivos ----
const latin = (b) => Buffer.from(b).toString('latin1')
test('los PDF son válidos, dicen que son una demostración y llevan el logotipo oficial', () => {
  const casos = [
    ['es', ['cotiza 20 camisetas a 18.500 para el colegio San José (Cía.)', 'con iva', 'sí']],
    ['en', ['quote 20 shirts at 18.50 for San Jose School', 'yes']],
    ['zh', ['报价20件T恤，每件18美元，给圣何塞学校', '好的']],
  ]
  for (const [l, frases] of casos) {
    const { S, di } = gadget(l)
    di(...frases)
    S.dictado(l === 'zh' ? '需要周五发送提案' : l === 'es' ? 'Hay que enviar la propuesta el viernes' : 'We need to send the proposal on Friday')
    for (const pdf of [A.pdfCotizacion(S.memoria().cotizaciones.at(-1), l), A.pdfActa(S.memoria().notas[0], l)].map(latin)) {
      assert.ok(pdf.startsWith('%PDF-1.4') && pdf.endsWith('%%EOF\n'))
      const x = Number(pdf.match(/startxref\n(\d+)/)[1])
      assert.equal(pdf.slice(x, x + 4), 'xref')
      for (const [i, m] of [...pdf.slice(x).matchAll(/(\d{10}) 00000 n/g)].entries()) assert.ok(pdf.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`), `${l}: objeto ${i + 1}`)
      for (const m of pdf.matchAll(/\/Length (\d+) >>\nstream\n/g)) assert.equal(pdf.slice(m.index + m[0].length + Number(m[1]), m.index + m[0].length + Number(m[1]) + 9), 'endstream')
      assert.match(pdf, l === 'es' ? /Demostraci\\363n del Ocean Gadget/ : /Ocean Gadget/)
      assert.match(pdf, /f\*\n/) // el hueco de la O del logotipo
    }
  }
  const { S, di } = gadget()
  di('cotiza 20 camisetas a 18.500')
  // una cotización larga sigue en otra hoja sin perder renglones
  const c = S.memoria().cotizaciones[0]
  c.renglones = Array.from({ length: 40 }, (_, i) => ({ que: `Producto ${i + 1}`, cantidad: 1, precio: 1000 }))
  const largo = latin(A.pdfCotizacion(c, 'es'))
  assert.ok(Number(largo.match(/\/Count (\d+)/)[1]) > 1)
  for (let i = 1; i <= 40; i++) assert.ok(largo.includes(`(Producto ${i})`), String(i))
})

test('la cita para el calendario cumple el formato y el nombre del archivo es seguro', () => {
  const { S, di } = gadget()
  di('cita con Laura; Gómez, S.A. el martes a las 3 para revisar la propuesta', 'sí')
  const c = S.memoria().citas[0]
  c.motivo = 'revisar, con calma; la propuesta de la página web nueva y el presupuesto del año que viene'
  const s = A.ics(c, 'es', INICIO)
  for (const l of ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'TRIGGER:-PT15M', 'END:VCALENDAR']) assert.ok(s.includes(l + '\r\n'), l)
  assert.ok(s.split('\r\n').every((l) => Buffer.byteLength(l) <= 75))
  assert.match(s.replace(/\r\n /g, ''), /DESCRIPTION:Revisar\\, con calma\\; la propuesta/)
  const [ini, fin] = ['DTSTART', 'DTEND'].map((k) => s.match(new RegExp(`${k}:(\\d{8}T\\d{6}Z)`))[1])
  assert.equal(ini, new Date(2026, 11, 29, 15).toISOString().replace(/[-:]|\.\d{3}/g, ''))
  assert.notEqual(ini, fin)
  assert.equal(A.nombreArchivo('Cotización', 'OG-0001', 'Colegio San José & Cía. / ../x'), 'Cotizacion-OG-0001-Colegio-San-Jose-Cia-x')
})

test('una fecha que ya pasó este año es la del que viene, y lo dice', () => {
  const dia = (lang, frase, ctx = new Date(2026, 11, 28, 10, 0)) => {
    const s = crearSistema({ lang, ahora: () => ctx.getTime() })
    return s.decir(frase).texto
  }
  assert.match(dia('es', 'cita con Laura el 20 de diciembre a las 3'), /20 de diciembre de 2027/)
  assert.match(dia('en', 'meeting with Laura on December 20 at 3 pm'), /December 20, 2027/)
  assert.match(dia('zh', '12月20日下午三点和Laura开会'), /2027年12月20日/)
  // la de dentro de unos días no necesita el año, aunque ya sea otro
  assert.doesNotMatch(dia('es', 'cita con Laura el 5 de enero a las 3'), /2027/)
})

test('un aviso para mañana dice que es mañana', () => {
  const s = (lang, frase) => crearSistema({ lang, ahora: () => new Date(2026, 11, 29, 12, 0).getTime() }).decir(frase).texto
  assert.match(s('es', 'recuérdame llamar a Carlos mañana a las 10 de la mañana'), /Te aviso mañana a las 10:00/)
  assert.match(s('en', 'remind me to call Carlos tomorrow at 10 am'), /let you know tomorrow at 10:00/)
  assert.match(s('zh', '提醒我明天上午十点给王先生打电话'), /明天.*提醒你/)
  assert.doesNotMatch(s('es', 'recuérdame llamar a Carlos hoy a las 4 de la tarde'), /mañana/)
})

test('en inglés «eighteen fifty» son 18.50, y el micrófono lo escribe de varias maneras', () => {
  const S = () => crearSistema({ lang: 'en', ahora: () => new Date(2026, 11, 29, 12, 0).getTime() })
  const oye = (...frases) => {
    const s = S()
    return frases.map((f) => s.decir(s.mejor([f])).texto).at(-1)
  }
  for (const [f, total] of [
    ['Quote 20 shirts at 1850 for Laura.', '$370 for Laura'],
    ['Quote 20 shirts at 18 50.', '$370.'],
    ['Quote 20 shirts at eighteen fifty.', '$370.'],
    ['Quote twenty shirts at twelve ninety-nine each.', '$259.80'],
    ['Quote 150 invitations at three twenty-five.', '$487.50'],
    ['Quote 20 shirts at nine oh five.', '$181.'],
    // lo que sí es así: con coma, cerrado en cientos, pocas unidades, o un número normal
    ['Quote 20 shirts at 1,850.', '$37,000'],
    ['Quote 20 shirts at 1800.', '$36,000'],
    ['Quote 3 laptops at 1250.', '$3,750'],
    ['Quote 20 shirts at twenty five.', '$500.'],
  ]) assert.ok(oye(f).includes(total), `${f} → ${oye(f)}`)
  assert.match(oye('Quote 20 shirts.', '1850.'), /\$370\./)
  assert.match(oye('Quote 20 shirts at 18.50.', 'Make it nineteen ninety-nine.'), /\$399\.80/)
  assert.match(oye('Quote 20 shirts at 18.50.', 'Make it 30.'), /\$555/)
  // una hora no es un precio
  assert.match(oye('Meeting with Laura Tuesday at seven thirty.'), /7:30/)
  // escrito a mano, 1850 es 1850
  assert.match(S().decir('Quote 20 shirts at 1850').texto, /\$37,000/)
})

test('en chino «十八块五» son 18.5', () => {
  const di = (f) => crearSistema({ lang: 'zh', ahora: () => new Date(2026, 11, 29, 12, 0).getTime() }).decir(f).texto
  for (const f of ['报价20件T恤，每件18块5。', '报价20件T恤，每件十八块五。', '报价20件T恤，每件十八块五毛。']) assert.match(di(f), /370/, f)
  assert.match(di('报价20件T恤，每件三块二毛五。'), /65/)
  assert.match(di('报价20件T恤，每件18块。'), /360/)
})

// Esto escribió el servicio de voz el 29-dic-2026 al oír en voz alta las frases que la página ofrece de ejemplo. No es lo que está
// escrito en los botones: pone puntos, comas y espacios donde quiere, y cambia precios por horas
test('las frases de ejemplo, como las escribe de verdad el servicio de voz', () => {
  const oye = (lang, frases) => {
    const s = crearSistema({ lang, ahora: () => new Date(2026, 11, 29, 12, 0).getTime() })
    return frases.map(([f, debe]) => {
      const r = s.decir(s.mejor([f])).texto
      assert.ok(r.includes(debe), `«${f}» → ${r}`)
    })
  }
  oye('es', [['Cotiza veinte camisetas a dieciocho mil quinientos.', '370.000'], ['Mejor treinta.', '555.000'], ['Agrega cinco gorras a 12 000.', '615.000'], ['Diez por ciento de descuento.', '553.500'], ['Con IVA.', '658.665']])
  oye('es', [['Tres sillas a 90 000 para Laura.', '270.000 para Laura']])
  oye('es', [['Cotiza dos pares de zapatos por 300 000 en total.', '$ 300.000'], ['15% De descuento y súmale el IVA.', '$ 303.450']])
  oye('es', [['Cotiza una nevera a 2,5 millones.', '$ 2.500.000'], ['Cotiza 40 empanadas a 2 500.', '$ 100.000'], ['Cotiza un corte a 25 000 para Andrés Felipe.', '$ 25.000 para Andrés Felipe']])
  oye('es', [['Cita con Laura el martes a las 3:00 p.m.', '5 de enero, 3:00'], ['Mejor el miércoles.', '6 de enero'], ['Que dure una hora.', '1 h']])
  oye('es', [['Toma nota. Hay que enviar la propuesta el viernes.', '1 tarea']])
  oye('en', [['Quote 20 shirts at 1850.', '$370.'], ['Make it 30.', '$555.'], ['Add five caps at 12:00.', '$615.'], ['10% Off.', '$553.50'], ['Plus tax.', '$592']])
  oye('en', [['Quote 20 shirts at 12:50 for Laura.', '$250 for Laura'], ['Add a meeting with Laura at 4:00.', '4:00 PM']])
  oye('en', [['Three chairs at 90 for Laura.', '$270 for Laura']])
  oye('en', [['Meeting with Laura, Tuesday at 3:00.', 'January 5, 3:00'], ['At 4:00.', '4:00 PM'], ['Wednesday instead.', 'January 6'], ['For one hour.', '1 h']])
  oye('en', [['Set a five-minute timer.', '5 min'], ['How much is left?', '5 min']])
  oye('en', [['Take a note. We need to send a proposal on Friday.', '1 task']])
  oye('zh', [['报价20件 T 恤，每件 18美元。', '360'], ['30件。', '540'], ['九折？', '486'], ['加税7%。', '520.02']])
  oye('zh', [['周二下午3点和 Laura 开会。', '1月5日'], ['计时五分钟。', '5'], ['还有多久？', '5'], ['提醒我给 Anna 打电话。', 'Anna'], ['我有什么待办？', '1']])
})

// «10 sillas por 500 mil en total» llegó a cotizarse en cinco millones: el número era de todo y se tomó por el de cada una
test('un precio dado por el total se reparte, y no se multiplica', () => {
  const dice = (lang, frases) => {
    const s = crearSistema({ lang, enCasa: lang === 'es', ahora: () => new Date(2026, 11, 29, 12, 0).getTime() })
    for (const [f, debe] of frases) {
      const r = s.decir(s.mejor([f])).texto
      assert.ok(r.includes(debe), `«${f}» → ${r}`)
    }
  }
  const camisetas = ['Cotiza 20 camisetas a 18.500.', '$ 370.000'], shirts = ['Quote 20 shirts at 18.50.', '$370'], zh = ['报价20件T恤，每件18美元。', 'US$360']
  dice('es', [['Cotiza dos pares de zapatos por trescientos mil en total.', '$ 300.000']])
  dice('es', [['Cotiza 10 sillas por un total de 500 mil.', '$ 500.000'], ['Déjala en 450 mil en total.', '$ 450.000'], ['Con IVA.', '$ 535.500'], ['Déjalo todo en 500 mil.', '$ 500.000']])
  dice('es', [['Cotiza 10 sillas y 2 mesas por 900 mil en total.', '$ 900.000']])
  dice('es', [['Cotiza 5 chicles por 2.000 en total.', '$ 2.000']])
  dice('es', [['Cotiza diez almuerzos.', '¿A qué precio'], ['150 mil en total.', '$ 150.000']])
  dice('es', [['Cotiza camisetas por 500 mil en total.', '¿Cuántas'], ['Son 25.', '$ 500.000']])
  dice('es', [camisetas, ['Agrega 5 gorras por 60 mil en total.', '$ 430.000'], ['El total debe ser 400 mil.', '$ 400.000']])
  dice('en', [['Quote 10 chairs, 500 total, for Laura.', '$500 for Laura'], ['Make it 450 total.', '$450'], ['What’s the total?', '$450']])
  dice('en', [shirts, ['Add 5 caps for 60 total.', '$430']])
  dice('zh', [['报价10把椅子，一共500美元。', 'US$500'], ['总共改成450美元。', 'US$450'], ['一共多少钱？', 'US$450']])
  // y lo que no es el precio de todo se queda como estaba
  dice('es', [camisetas, ['Mejor 30 en total.', '$ 555.000'], ['10% de descuento sobre el total.', '$ 499.500'], ['Recuérdame pagar 500 mil en total a Carlos.', 'Anotado']])
  dice('es', [['Cotiza 10 sillas a 50 mil cada una, en total 500 mil.', '$ 500.000']])
  dice('es', [['Cotiza 5 estaciones totales a 8 millones.', '$ 40.000.000']])
  dice('en', [shirts, ['Make it 25 total.', '$462.50'], ['10% off the total.', '$416.25']])
  dice('zh', [zh, ['一共30件。', 'US$540']])
  // y contesta igual de rápido: ya está completa, no hay que esperar a que siga
  for (const [l, f] of [['es', 'Cotiza dos pares de zapatos por 300 000 en total para Laura.'], ['en', 'Quote 10 chairs for 500 in total.']]) assert.equal(crearSistema({ lang: l, ahora: () => 0 }).pausa(f), 1100, f)
})

test('una nota es una nota aunque hable de facturas, y cada cosa por hacer sale aparte', () => {
  const hoy = new Date(2026, 11, 29, 15, 0), nueva = (lang) => crearSistema({ lang, enCasa: lang === 'es', ahora: () => hoy.getTime() })
  const que = (lang, f) => {
    const s = nueva(lang), r = s.decir(s.mejor([f]))
    return [r.vista, r.texto]
  }
  // «factura» y «cotización» son palabras de oficina: no toda frase que las diga pide una cotización
  for (const [l, f] of [
    ['es', 'Toma nota: comprar café, llamar al contador y enviar la factura.'], ['es', 'Toma nota de esto: la factura de enero vale 300 mil.'], ['es', 'Nota: revisar presupuesto.'], ['es', 'Escribe esto: el cliente quiere la factura a nombre de la empresa.'], ['es', 'Pon en mis notas: cotización aprobada por Ana.'], ['es', 'Toma nota: enviar la cotización a Pedro mañana.'],
    ['en', 'Take a note: buy coffee, call the accountant and send the invoice.'], ['en', 'Write this down: the client wants the invoice by Monday.'], ['zh', '记笔记：发报价给Pedro，买咖啡。'],
  ]) assert.match(que(l, f)[1], /nota|note|记录/, `«${f}» → ${que(l, f)[1]}`)
  for (const [l, f, debe] of [['es', 'Anota: enviar la factura.', 'Anotado: enviar la factura'], ['es', 'Apunta: cotizar las sillas con el proveedor.', 'Anotado: cotizar las sillas'], ['zh', '提醒我发报价给Pedro。', '发报价给Pedro'], ['es', 'Hazme una factura de 20 camisetas a 18 mil.', '$ 360.000'], ['es', 'Toma nota y cotiza 20 camisetas a 18.500.', '$ 370.000']])
    assert.ok(que(l, f)[1].includes(debe), `«${f}» → ${que(l, f)[1]}`)
  const tareas = (lang, f) => leerNota(f, lang, hoy).tareas
  assert.deepEqual(tareas('es', 'Comprar café, llamar al contador y enviar la factura.'), ['Comprar café', 'Llamar al contador', 'Enviar la factura'])
  assert.deepEqual(tareas('es', 'Pedro va a mandar las fotos y Ana queda de escribir el texto.'), ['Pedro va a mandar las fotos', 'Ana queda de escribir el texto'])
  assert.deepEqual(tareas('es', 'Pagar la luz, el agua y el gas.'), ['Pagar la luz, el agua y el gas'])
  assert.deepEqual(tareas('es', 'Tuvimos una llamada y revisión del plan con Ana.'), [])
  assert.deepEqual(tareas('en', 'We need to call Pedro on Monday and send him the contract.'), ['We need to call Pedro on Monday', 'Send him the contract'])
  assert.deepEqual(tareas('en', 'We had a call and review of the plan with Ana.'), [])
  assert.deepEqual(tareas('zh', '买咖啡，给会计打电话，发发票。'), ['买咖啡', '给会计打电话', '发发票'])
  assert.equal(leerNota('Hay que enviar la propuesta el viernes y llamar a Pedro el lunes.', 'es', hoy).fechas.length, 2)
})

test('varias cosas en una frase son varios renglones, y ninguna se pierde', () => {
  const queda = (lang, frases) => {
    const s = crearSistema({ lang, enCasa: lang === 'es', ahora: () => new Date(2026, 11, 29, 12, 0).getTime() })
    const dice = frases.map((f) => s.decir(s.mejor([f])).texto), c = s.memoria().cotizaciones.at(-1)
    return [c.renglones.map((r) => `${r.cantidad} ${r.que} ${Math.round(r.precio * 100) / 100}`).join(' | '), dice.at(-1), c.cliente ?? '']
  }
  // «10 sillas a 50 mil y 2 mesas» se quedaba en las sillas, sin decir nada de las mesas
  assert.deepEqual(queda('es', ['Cotiza 10 sillas a 50 mil y 2 mesas.', 'A 200 mil.']).slice(0, 2), ['10 Sillas 50000 | 2 Mesas 200000', 'Son $ 900.000. ¿La apruebo?'])
  assert.equal(queda('es', ['Cotiza 10 sillas y 2 mesas.', 'A 50 mil.', 'A 200 mil.'])[0], '10 Sillas 50000 | 2 Mesas 200000')
  assert.equal(queda('es', ['Cotiza una mesa y 4 sillas.', 'Las sillas a 80 mil.', 'A 300 mil.'])[0], '1 Mesa 300000 | 4 Sillas 80000')
  assert.equal(queda('es', ['Cotiza 20 camisetas a 18.500.', 'Agrega 5 gorras y 3 medias.'])[0], '20 Camisetas 18500 | 5 Gorras 0 | 3 Medias 0')
  assert.deepEqual(queda('es', ['Cotiza 20 camisetas a 18.500 para Laura y 5 gorras.', '12 mil.']), ['20 Camisetas 18500 | 5 Gorras 12000', 'Son $ 430.000 para Laura. ¿La apruebo?', 'Laura'])
  assert.equal(queda('es', ['Cotiza una cena para dos y una botella de vino.'])[2], '')
  assert.equal(queda('es', ['Cotiza 10 sillas a 50 mil y 2 mesas.', '900 mil en total.'])[0], '10 Sillas 50000 | 2 Mesas 200000')
  assert.equal(queda('es', ['Cotiza 10 sillas y 2 mesas.', '900 mil por todo.'])[0], '1 10 sillas y 2 mesas 900000')
  assert.equal(queda('en', ['Quote 20 shirts at 18.50, 5 caps at 12, and 3 mugs.', '9.'])[0], '20 Shirts 18.5 | 5 Caps 12 | 3 Mugs 9')
  assert.equal(queda('zh', ['报价10把椅子和2张桌子。', '50美元。', '200美元。'])[0], '10 椅子 50 | 2 桌子 200')
  // y lo que es una sola cosa no se parte
  for (const [l, f, debe] of [
    ['es', 'Cotiza una página web con 5 secciones y 2 idiomas.', '1 Página web con 5 secciones y 2 idiomas 0'], ['es', 'Cotiza 20 camisetas a 18.500 y 2 días de entrega.', '20 Camisetas 18500'], ['es', 'Cotiza 20 camisetas a 18.500 y 3 cuotas.', '20 Camisetas 18500'],
    ['es', 'Cotiza 5 camisetas talla 12.', '5 Camisetas talla 12 0'], ['es', 'Cotiza 3 combos de 2 hamburguesas.', '3 Combos de 2 hamburguesas 0'], ['en', 'Quote a website with 5 pages and 2 languages.', '1 Website with 5 pages and 2 languages 0'],
  ]) assert.equal(queda(l, [f])[0], debe, f)
})
