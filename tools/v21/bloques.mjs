/**
 * Los bloques que solo llevan las páginas de producto (clínicas, hoteles e inmobiliarias): el problema contado por horas, el recorrido en
 * tres pasos, la demostración con cosas para probar, lo que va aparte y las normas en renglones. El texto está en content/paginas/.
 */
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { esc } from '../v18/cascara.mjs'
import { sello } from '../v19/sello.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const DIR = '/v17/sectores'
const hay = (ruta) => existsSync(resolve(ROOT, `public${ruta}`))
const junto = (h) => h.replace(/ (IA|AI)\b/g, '\u00a0$1')
/** la hora no se parte: «9:40 p. m.» y «9:40 p.m.» */
const hora = (t) => esc(t).replace(/(\d) (a|p)\. m\./g, '$1\u00a0$2.\u00a0m.').replace(/(\d) (a|p)\.m\./g, '$1\u00a0$2.m.')
const foto = (src, juego, sizes, w, h, alt, primera) => `<img src="${sello(src)}" srcset="${juego.map(([r, a]) => `${sello(r)} ${a}w`).join(', ')}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" ${primera ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />`

/** lo que muestra cada imagen. Las láminas son dibujos con datos de ejemplo y así se dicen; las capturas salen de la demo */
const ALT = {
  clinicas: {
    es: ['Dibujo de la hoja del día de una clínica con datos de ejemplo. A las 3:10 hay una cita por confirmar que se pidió por mensaje la noche del martes.', 'Dibujo de la conversación de ejemplo: el asistente contesta el precio, pregunta si prefiere mañana o tarde y ofrece el jueves a las 3:10.', 'Dibujo de la agenda de ejemplo: la cita de Gabriela aparece a las 3:10, por confirmar, con la hora en que escribió.', 'Dibujo de la agenda de ejemplo: la cita ya está confirmada por Renata y tiene su recordatorio para el miércoles.', 'La agenda de Clínica Nácar, la demostración con datos ficticios, en un computador.', 'La misma demostración en un teléfono.'],
    en: ['Drawing of a clinic’s day sheet with sample data. At 3:10 there is a visit to be confirmed, requested by message on Tuesday night.', 'Drawing of the sample chat: the assistant gives the price, asks about mornings or afternoons and offers Thursday at 3:10.', 'Drawing of the sample calendar: Gabriela’s visit shows at 3:10, to be confirmed, with the time she wrote.', 'Drawing of the sample calendar: Renata has confirmed the visit and there is a reminder for Wednesday.', 'The calendar in Clínica Nácar, the demo with made-up data, on a computer.', 'The same demo on a phone.'],
  },
  hoteles: {
    es: ['Dibujo de un casillero de llaves con datos de ejemplo. De la llave 2 cuelga una solicitud por confirmar: Suite Patio, del 10 al 12 de enero, con recogida en el aeropuerto.', 'Dibujo de un calendario de ejemplo: enero, con las noches del 10 y el 11 escogidas para la Suite Patio.', 'Dibujo de la cuenta de ejemplo: dos noches en la Suite Patio, el traslado desde el aeropuerto y el total.', 'Dibujo de la misma etiqueta de ejemplo en la llave 2, ahora confirmada por recepción a las 7:46 de la mañana.', 'El panel de recepción de Casa Brisa del Mar, la demostración con datos ficticios, en un computador.', 'El sitio de reservas de la misma demostración en un teléfono.'],
    en: ['Drawing of a hotel key rack with sample data. A request to be confirmed hangs from key 2: Courtyard Suite, January 10 to 12, with an airport pickup.', 'Drawing of a sample January calendar with the nights of the 10th and 11th picked for the Courtyard Suite.', 'Drawing of the sample bill: two nights in the Courtyard Suite, the airport pickup and the total.', 'Drawing of the same sample tag on key 2, now confirmed by the front desk at 7:46 in the morning.', 'The front desk panel of Casa Brisa del Mar, the demo with made-up data, on a computer.', 'The booking site from the same demo on a phone.'],
  },
  inmobiliarias: {
    es: ['Dibujo del cuadro de unidades de una torre con datos de ejemplo: puntos rojos en lo vendido, amarillos en lo reservado y el 402 señalado, con su plano al lado.', 'Dibujo del cuadro de ejemplo, filtrado por dos habitaciones y un tope de precio: quedan resaltados el 502, el 503, el 402 y el 302.', 'Dibujo de la ficha del 402 con datos de ejemplo: el plano, el precio, la cuota inicial y el saldo.', 'Dibujo de la tarjeta de la visita de ejemplo: sábado a las 10:00, apartamento 402, con el nombre del interesado y la asesora que lo recibe.', 'El catálogo de Bahía del Norte, la demostración con datos ficticios, en un computador.', 'La ficha de una unidad de la misma demostración en un teléfono.'],
    en: ['Drawing of a tower’s unit chart with sample data: red dots on sold units, yellow on reserved ones and 402 circled, with its floor plan beside it.', 'Drawing of the sample chart, filtered by two bedrooms and a price cap: 502, 503, 402 and 302 stay highlighted.', 'Drawing of the sample sheet for unit 402: floor plan, price, down payment and balance.', 'Drawing of the sample tour card: Saturday at 10:00, unit 402, with the buyer’s name and the agent meeting them.', 'The catalog of Bahía del Norte, the demo with made-up data, on a computer.', 'A unit sheet from the same demo on a phone.'],
  },
}
const captura = (m, l) => [`${DIR}/${m}-computador-${l}`, `${DIR}/${m}-telefono-${l}`]
/** ¿ya hay capturas de esta demo? Las escribe tools/v21/capturas.cjs; mientras no estén las dos, la portada lleva la lámina */
const conCapturas = (m, l) => captura(m, l).every((r) => hay(`${r}.webp`))

/** los archivos de la portada: para el mapa del sitio */
export const imagenesDeProducto = (m, l) => (conCapturas(m, l) ? captura(m, l).map((r) => `${r}.webp`) : [`${DIR}/${m}-lamina-${l}-1600.webp`])

/** la imagen de la portada: la lámina o, cuando existan, las capturas de la demo en computador y teléfono */
export function vistaDeProducto(m, l) {
  const alt = ALT[m][l]
  if (!conCapturas(m, l)) {
    const r = `${DIR}/${m}-lamina-${l}`
    return `<figure class="ln-vis ln-vis--lamina"><span class="ln-vis__base">${foto(`${r}-1600.webp`, [[`${r}-680.webp`, 680], [`${r}-900.webp`, 900], [`${r}-1600.webp`, 1600]], '(max-width: 900px) 92vw, 46vw', 1600, 1200, alt[0], true)}</span></figure>`
  }
  const [c, t] = captura(m, l)
  return `<figure class="ln-vis ln-vis--pantalla ln-vis--equipos"><span class="ln-vis__base">${foto(`${c}.webp`, [[`${c}-640.webp`, 640], [`${c}.webp`, 1200]], '(max-width: 900px) 78vw, 39vw', 1200, 750, alt[4], true)}</span><span class="ln-vis__sobre">${foto(`${t}.webp`, [[`${t}-390.webp`, 390], [`${t}.webp`, 585]], '(max-width: 900px) 27vw, 13vw', 585, 1266, alt[5])}</span></figure>`
}

/** el problema del negocio, contado por horas: un caso inventado que cualquiera del oficio reconoce */
export const problema = ({ h, p, filas }) => `      <section class="ln-sec ln-usos ln-problema" id="problema" aria-labelledby="h-problema">
        <div class="ln-problema__txt"><h2 id="h-problema">${junto(h)}</h2><p>${esc(p)}</p></div>
        <ol>${filas.map(([t, x]) => `<li><b>${hora(t)}</b><p>${hora(x)}</p></li>`).join('')}</ol>
      </section>
`

/** el recorrido en tres pasos, el mismo de la demostración */
export const recorrido = ({ h, p, pasos }, m, l) => `      <section class="ln-sec ln-recorrido" id="recorrido" aria-labelledby="h-recorrido">
        <div class="ln-sec__cab"><h2 id="h-recorrido">${h}</h2><p>${esc(p)}</p></div>
        <ol>${pasos.map(([t, x], i) => { const r = `${DIR}/${m}-${i + 1}-${l}`; return `<li><figure>${foto(`${r}.webp`, [[`${r}-640.webp`, 640], [`${r}.webp`, 1200]], '(max-width: 760px) 92vw, 30vw', 1200, 900, ALT[m][l][i + 1])}</figure><h3>${esc(t)}</h3><p>${hora(x)}</p></li>` }).join('')}</ol>
      </section>
`

/** la demostración: qué se puede probar, y que probarla no es pedir una cotización */
export const demostracion = ({ h, p, probarH, probar, nota }, x, boton) => `      <section class="ln-sec ln-prueba" id="demostracion" aria-labelledby="h-demostracion">
        <div class="ln-prueba__txt"><h2 id="h-demostracion">${h}</h2><p>${esc(p)}</p><div class="ln-act">${boton}</div></div>
        <div class="ln-prueba__que"><h3>${esc(probarH)}</h3><ul>${probar.map((q) => `<li>${esc(q)}</li>`).join('')}</ul><p>${esc(nota[0])} <a href="${esc(x.hablar.href)}" target="_blank" rel="noopener">${esc(nota[1])}</a>.</p></div>
      </section>
`

/** normas y datos de afuera en renglones, cada uno con su fuente y la fecha en que se revisaron */
export const fuentes = (r, l) => `      <section class="ln-sec ln-lista ln-fuentes" id="saber" aria-labelledby="h-saber">
        <h2 id="h-saber">${r.saberH}</h2>
        <ul class="ln-grid">${r.saber.map(([h, p, [n, u]]) => `<li><h3>${esc(h)}</h3><div><p>${hora(p)}</p><p class="ln-fuente">${l === 'es' ? 'Fuente:' : 'Source:'} <a href="${esc(u)}" target="_blank" rel="noopener" data-fuente><span class="sub">${esc(n)}</span></a></p></div></li>`).join('')}</ul>
        <p class="ln-nota">${esc(r.nota)}${r.guia ? ` <a href="${r.guia[0]}"><span class="sub">${esc(r.guia[1])}</span></a>` : ''}</p>
      </section>
`
