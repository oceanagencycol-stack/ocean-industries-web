/**
 * El gadget de la web de punta a punta, sin navegador: conversaciones completas, lo que se ve en la pantalla redonda, los
 * archivos que entrega y lo que recuerda. Lo que entiende de cada frase se prueba aparte (gadget-entiende.test.mjs).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { crearSistema, cuentas, dinero, leerNota, recuerda, enBlanco } from '../src/v19/gadget/sistema.ts'
import { componer, cuerda, ICONOS, LADO, MISIONES, ORBE, partes, renglones, toque } from '../src/v19/gadget/pantalla.ts'
import { TEXTOS, VOCES } from '../src/v19/gadget/textos.ts'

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
  di('#mas')
  assert.equal(S.cara().paso.valor, '25')
  di('mejor 30', 'agrega 5 gorras a 12.000', 'ponle 10 % de descuento', 'con iva')
  const c = S.memoria().cotizaciones.at(-1)
  assert.deepEqual(cuentas(c), { subtotal: 615000, descuento: 61500, impuesto: 105165, total: 658665 })
  assert.equal(c.estado, 'borrador')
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
    es: { cotizacion: 'cotiza 20 camisetas a 18.500', precio: 'cotiza 20 camisetas', renglones: 'hazme una cotización', cita: 'cita con Laura el martes a las 3', tiempo: 'cuenta 5 minutos', cuanto: 'un temporizador', lista: 'recuérdame comprar café' },
    en: { cotizacion: 'quote 20 shirts at 18.50', precio: 'quote 20 shirts', renglones: 'make me a quote', cita: 'meeting with Laura Tuesday at 3', tiempo: 'set a 5 minute timer', cuanto: 'timer', lista: 'remind me to buy coffee' },
    zh: { cotizacion: '报价20件T恤，每件18美元', precio: '报价20件T恤', renglones: '做一个报价', cita: '周二下午三点和Laura开会', tiempo: '计时5分钟', cuanto: '计时', lista: '提醒我买咖啡' },
  }
  for (const l of LANGS)
    for (const [tema, frases] of Object.entries(TEXTOS[l].sugiere))
      for (const f of frases) {
        const { S, di } = gadget(l)
        if (tema === 'reuniones') S.ir('memory')
        else if (antes[l][tema]) di(antes[l][tema])
        if (tema !== 'inicio') assert.equal(S.tema(), tema, `${l}: «${antes[l][tema]}» debía llevar a ${tema}`)
        assert.ok(S.capta(f), `${l}/${tema}: «${f}»`)
        const r = di(f)
        assert.notEqual(r.hizo, 'nose', `${l}/${tema}: «${f}»`)
        assert.notEqual(r.hizo, 'no_encontro', `${l}/${tema}: «${f}»`)
      }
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
      assert.ok(cara.botones.length <= 2 && cara.botones.length >= 1, donde)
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
