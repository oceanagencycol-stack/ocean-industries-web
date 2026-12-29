/**
 * Las láminas de las páginas de producto: la hoja del día de una clínica, el casillero de llaves de un hotel y el cuadro de unidades de una
 * sala de ventas. Son dibujos, no capturas: muestran el objeto con que ese negocio trabaja hoy, y en azul lo que falta por confirmar.
 * Los nombres y los valores son los de los ejemplos de cada demo (ocean-productos/hotel y /inmobiliario, y Clínica Nácar).
 *   NODE_PATH=$(npm root -g) node tools/v21/laminas.cjs [clinicas|hoteles|inmobiliarias]
 * Escribe public/v17/sectores/<sector>-lamina-<idioma>-{1600,900,680}.webp (la portada, 4:3) y <sector>-<paso>-<idioma>{,-640}.webp (los tres
 * pasos). Cuando existan las capturas de la demo (tools/v21/capturas.cjs), la portada las usa en lugar de la lámina; los pasos no cambian.
 */
const { chromium } = require('playwright')
const sharp = require('sharp')
const { mkdirSync, readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const R = resolve(__dirname, '../..')
const SAL = resolve(R, 'public/v17/sectores')
const letra = (d, n) => `data:font/woff2;base64,${readFileSync(resolve(R, `node_modules/@fontsource-variable/${d}/files/${n}`)).toString('base64')}`
const TINTA = '#111316', GRIS = '#5c5f63', AZUL = '#1951fc', HOJA = '#fdfcf8', RAYA = '#ddd8cc'

const CSS = `@font-face{font-family:Lexend;font-weight:100 900;src:url(${letra('lexend', 'lexend-latin-wght-normal.woff2')})}
@font-face{font-family:Unbounded;font-weight:200 900;src:url(${letra('unbounded', 'unbounded-latin-wght-normal.woff2')})}
*{box-sizing:border-box;margin:0;padding:0}body{position:relative;overflow:hidden;font:400 34px/1.35 Lexend;color:${TINTA};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.a{position:absolute}.hoja{position:absolute;background:${HOJA};box-shadow:0 2px 4px rgba(42,36,24,.1),0 46px 80px -36px rgba(42,36,24,.55)}
h1{font:500 50px/1.1 Unbounded;letter-spacing:-.05em}b{font-weight:600}.g{color:${GRIS}}.z{color:${AZUL}}
/* la hoja del día */
.hr{position:absolute;left:0;right:0;border-top:2px solid ${RAYA}}.hr i{position:absolute;left:34px;top:9px;font-style:normal;font-size:26px;color:${GRIS}}
.ct{position:absolute;padding:3px 0 0 16px;border-left:6px solid ${TINTA};line-height:1.24}.ct b{display:block}.ct.no{border-color:#b9b3a4;color:#7a766b}.ct.no b{text-decoration:line-through;text-decoration-thickness:3px}.ct.al{border-color:#cfc9ba;color:#7a766b}.ct.al b{font-weight:400}
.ch{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:26px;padding:0 60px}.ch .bu{position:static;align-self:flex-start;max-width:880px}.ch .bu.p,.ch>span{align-self:flex-end}
.ct.pe{border:4px dashed ${AZUL};background:#eaefff;color:#0f3bd0;border-radius:6px;padding:8px 16px}
.bu{position:absolute;padding:24px 32px;border-radius:32px;line-height:1.32}.bu.p{background:${TINTA};color:#fff;border-bottom-right-radius:8px}.bu.o{background:#fff;border:4px solid ${AZUL};border-bottom-left-radius:8px}
/* la cuenta, la tarjeta */
.li{display:flex;justify-content:space-between;gap:30px;padding:26px 0;border-bottom:2px solid ${RAYA}}.li:last-child{border:0}
/* el cuadro de unidades */
.cu{position:absolute;border-collapse:collapse;table-layout:fixed;text-align:left}.cu td,.cu th{border:2px solid ${RAYA};padding:0 0 0 20px;font-weight:400;position:relative}.cu th{color:${GRIS};font-size:25px;line-height:1.2}
.cu b{display:block;font-weight:500}.cu small{color:${GRIS};font-size:26px;line-height:1.1}.pt{position:absolute;width:54px;height:54px;border-radius:50%;right:18px;top:50%;margin-top:-27px;box-shadow:0 2px 3px rgba(42,36,24,.22)}.pt.v{background:#e2502b}.pt.r{background:#f3b524}`

const px = (o) => Object.entries(o).map(([k, v]) => `${k}:${typeof v === 'number' ? `${v}px` : v}`).join(';')

// ---------------------------------------------------------------------------------------------------- la hoja del día (clínica)
/** @param cols nombres; @param citas [columna, hora de inicio, horas, nombre, nota, clase]; `alto` son los píxeles de cada hora */
const dia = ({ x, y, w, h, giro, titulo, cols, desde, horas, alto, citas, reloj, letra = 30, cabeza = 190, canal = 118 }) => {
  const an = (w - canal - 24) / cols.length
  return `<div class="hoja" style="${px({ left: x, top: y, width: w, height: h })};transform:rotate(${giro}deg)">
  ${titulo ? `<h1 class="a" style="left:36px;top:40px">${titulo}</h1>` : ''}${cols.map((c, i) => `<b class="a" style="${px({ left: canal + i * an, top: cabeza - 56, 'font-size': letra + 2 })}">${c}</b>`).join('')}
  ${Array.from({ length: horas }, (_, i) => `<div class="hr" style="top:${cabeza + i * alto}px"><i>${reloj(desde + i)}</i></div>`).join('')}
  ${citas.map(([c, t, d, n, nota, k = '']) => `<div class="ct ${k}" style="${px({ left: canal + c * an, top: cabeza + (t - desde) * alto + 5, width: an - 22, height: d * alto - 8, 'font-size': letra - 3 })}"><b style="font-size:${letra}px">${n}</b>${nota}</div>`).join('')}</div>`
}
const reloj12 = (h) => String(h > 12 ? h - 12 : h)

// ---------------------------------------------------------------------------------------------------- el casillero (hotel)
const llave = (x, y = 0) => `<g transform="translate(${x} ${y})"><path fill-rule="evenodd" fill="#d8d4c7" stroke="#9d9786" stroke-width="2" d="M0 246a50 50 0 1 1-.01 0ZM0 270a20 20 0 1 0 .01 0Z"/><rect x="-15" y="342" width="30" height="13" rx="4" fill="#c4bfaf"/><path d="M-9 354h18v112h34v18H9v12h26v17H9v8a9 9 0 0 1-18 0Z" fill="#d8d4c7" stroke="#9d9786" stroke-width="2"/><path d="M-4 360v150" stroke="#f5f3ec" stroke-width="3"/></g>`
const gancho = (x, n, y = 0) => `<g transform="translate(${x} ${y})"><ellipse cy="130" rx="46" ry="29" fill="#f6f4ee"/><text y="141" text-anchor="middle" font-family="Unbounded" font-weight="500" font-size="30" fill="${TINTA}">${n}</text><circle cy="216" r="15" fill="#b98d35"/><path d="M0 216v44" stroke="#d1a64c" stroke-width="12" stroke-linecap="round"/><circle cy="264" r="11" fill="#e0b965"/></g>`
const papelito = (x, t, giro, y = 0, w = Math.max(156, t.length * 15 + 34)) => `<g transform="translate(${x} ${y}) rotate(${giro} 0 262)"><path d="M0 262v40" stroke="#cbbf9f" stroke-width="4"/><rect x="${-w / 2}" y="298" width="${w}" height="74" fill="#f6f1e2"/><text y="345" text-anchor="middle" font-family="Lexend" font-size="28" fill="${TINTA}">${t}</text></g>`
/** la etiqueta de cartón que cuelga de la llave; `renglones` son [texto, y, tamaño, color, peso, familia] */
const etiqueta = (x, y, w, h, giro, hx, hy, renglones) => `<g transform="rotate(${giro} ${hx} ${hy})"><path d="M${hx - 3} ${hy + 4}C${hx - 26} ${hy + 60} ${x + w / 2 - 22} ${y} ${x + w / 2 - 4} ${y + 50}M${hx + 3} ${hy + 4}C${hx + 22} ${hy + 70} ${x + w / 2 + 20} ${y - 6} ${x + w / 2 + 4} ${y + 50}" stroke="#bda878" stroke-width="5" fill="none"/>
  <path filter="url(#s)" fill="${HOJA}" d="M${x + 66} ${y}h${w - 132}l66 76v${h - 76}h${-w}v${76 - h}Z"/><circle cx="${x + w / 2}" cy="${y + 50}" r="27" fill="#e3d8bd"/><circle cx="${x + w / 2}" cy="${y + 50}" r="14" fill="#8d8674"/>
  ${renglones.map(([t, dy, s = 34, c = TINTA, p = 400, f = 'Lexend']) => (t === '-' ? `<path d="M${x + 50} ${y + dy}h${w - 100}" stroke="${RAYA}" stroke-width="3"/>` : `<text x="${x + 50}" y="${y + dy}" font-family="${f}" font-weight="${p}" font-size="${s}" fill="${c}"${f === 'Unbounded' ? ` letter-spacing="${-s * 0.05}"` : ''}>${t}</text>`)).join('')}</g>`
const SOMBRA = '<defs><filter id="s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="26" stdDeviation="24" flood-color="#2a2418" flood-opacity=".32"/></filter></defs>'

// ---------------------------------------------------------------------------------------------------- la torre (inmobiliaria)
const PISOS = [9, 8, 7, 6, 5, 4, 3, 2]
/** valor en millones y estado de cada unidad, como en la demo: d disponible, r reservada, v vendida */
const UNIDADES = { 9: ['1024d', '748v', '664d', '467v'], 8: ['987d', '726d', '645v', '454r'], 7: ['958r', '705d', '629d', '442v'], 6: ['931d', '686r', '612d', '431v'], 5: ['906v', '668d', '598d', '420d'], 4: ['884d', '650d', '583r', '410d'], 3: ['861d', '634d', '569v', '401v'], 2: ['842r', '618d', '556d', '392v'] }
const TUERCE = [3, -5, 6, -2, 0, 5, -6, 2]
const cuadro = ({ x, y, w, pisos, alto, tipos, num, letra = 34, apaga = () => false, marca = () => false }) => `<table class="cu" style="${px({ left: x, top: y, width: w })}"><colgroup><col style="width:70px">${tipos.map(() => '<col>').join('')}</colgroup><tr style="height:88px"><th></th>${tipos.map((t) => `<th>${t}</th>`).join('')}</tr>${pisos
  .map((p, i) => `<tr style="height:${alto}px"><th>${p}</th>${UNIDADES[p].map((u, k) => { const n = `${p}0${k + 1}`, e = u.slice(-1); return `<td style="${apaga(n, u) ? 'opacity:.3' : ''}"><b style="font-size:${letra}px${marca(n, u) ? `;color:${AZUL}` : ''}">${n}</b><small>${num(Number(u.slice(0, -1)))}</small>${e === 'd' ? '' : `<span class="pt ${e}" style="transform:translate(${TUERCE[(i + k) % 8]}px,${TUERCE[(i * 3 + k) % 8]}px)"></span>`}</td>` }).join('')}</tr>`)
  .join('')}</table>`
/** el plano del apartamento 402: 9,25 × 8 m, con sus puertas y ventanas (ocean-productos/inmobiliario/src/marcas/planos.ts) */
const plano = (e, T, letra = 24) => {
  const cuartos = [['balcon', 0, 0, 5.2, 1.5], ['sala', 0, 1.5, 5.2, 3.9], ['ropas', 0, 5.4, 1.3, 2.6], ['cocina', 1.3, 5.4, 2.1, 2.6], ['', 3.4, 5.4, 1.8, 2.6], ['alcoba1', 5.2, 0, 4.05, 3.4], ['bano', 6.6, 3.4, 2.65, 1.6], ['', 5.2, 3.4, 1.4, 2.5], ['bano', 5.2, 5.9, 1.4, 2.1], ['alcoba2', 6.6, 5, 2.65, 3]]
  const huecos = [[3.8, 8, 1, 'h', 'p'], [0.8, 1.5, 3.4, 'h', 'v'], [6.1, 0, 2.2, 'h', 'v'], [7.2, 8, 1.4, 'h', 'v'], [0.3, 8, 0.7, 'h', 'v'], [5.4, 3.4, 0.85, 'h', 'p'], [7.1, 3.4, 0.75, 'h', 'p'], [6.6, 5.05, 0.8, 'v', 'p'], [5.5, 5.9, 0.75, 'h', 'p'], [5.2, 3.9, 1.3, 'v', 'x'], [1.3, 5.4, 3.9, 'h', 'x'], [3.4, 5.4, 2.6, 'v', 'x'], [1.3, 6.7, 0.7, 'v', 'p']]
  const L = (x, y, l, s) => (s === 'h' ? `M${x * e} ${y * e}h${l * e}` : `M${x * e} ${y * e}v${l * e}`)
  return `<svg width="${9.25 * e + 12}" height="${8 * e + 12}" viewBox="-6 -6 ${9.25 * e + 12} ${8 * e + 12}" fill="none"><rect x="0" y="0" width="${5.2 * e}" height="${1.5 * e}" fill="#eceff9"/>
  ${cuartos.map(([, x, y, w, h]) => `<rect x="${x * e}" y="${y * e}" width="${w * e}" height="${h * e}" stroke="${TINTA}" stroke-width="5"/>`).join('')}<rect width="${9.25 * e}" height="${8 * e}" stroke="${TINTA}" stroke-width="9"/>
  ${huecos.map(([x, y, l, s, k]) => `<path d="${L(x, y, l, s)}" stroke="${HOJA}" stroke-width="${k === 'x' ? 8 : 12}"/>${k === 'v' ? `<path d="${L(x, y, l, s)}" stroke="${TINTA}" stroke-width="10"/><path d="${L(x, y, l, s)}" stroke="${HOJA}" stroke-width="5"/>` : k === 'p' ? `<path d="${s === 'h' ? `M${x * e} ${y * e}v${-l * e}a${l * e} ${l * e} 0 0 1 ${l * e} ${l * e}` : `M${x * e} ${y * e}h${l * e}a${l * e} ${l * e} 0 0 1 ${-l * e} ${l * e}`}" stroke="${GRIS}" stroke-width="2.5"/>` : ''}`).join('')}
  ${cuartos.map(([n, x, y, w, h]) => (T[n] ? `<text x="${(x + w / 2) * e}" y="${(y + h / 2 + (n === 'cocina' ? 0.62 : 0)) * e + letra * 0.35}" text-anchor="middle" font-family="Lexend" font-size="${letra * (w < 1.35 ? 0.66 : w < 2.2 ? 0.8 : 1)}" fill="${GRIS}">${T[n]}</text>` : '')).join('')}</svg>`
}

// ---------------------------------------------------------------------------------------------------- los textos
const T = {
  es: {
    clinicas: {
      dia: 'Jueves 7 de enero', cols: ['Martina', 'Elisa'], cuando: 'martes, 9:40 p. m.',
      citas: [[0, 8.33, 1, 'Carolina Peña', 'limpieza facial'], [0, 10.75, 0.8, 'Sra. Ospino', 'control'], [1, 9, 1.5, 'Yuli Marsiglia', 'drenaje, sesión 4 de 6'], [1, 13.25, 0.75, 'Almuerzo', '', 'al'], [1, 14.5, 1.5, 'Paola Díaz', 'masaje'], [0, 13, 0.8, 'Andrea Gómez', 'canceló, gripa', 'no'], [1, 16.4, 0.8, 'Sara Benítez', 'hidratación']],
      pide: [0, 15.17, 1, '3:10 Gabriela', 'por confirmar', 'pe'], hecha: [0, 15.17, 1, '3:10 Gabriela Torres', 'limpieza facial'],
      m: ['hola, ¿precio de la limpieza facial?', 'Cuesta $ 180.000 y dura una hora. ¿Le queda mejor en la mañana o en la tarde?', 'tarde', 'Con Martina, el jueves a las 3:10. ¿La dejo pedida?'], corto: 'Cuesta $ 180.000 y dura una hora. Con Martina hay espacio el jueves a las 3:10. ¿La dejo pedida?', si: 'sí porfa',
      nota: ['Confirmó Renata, 8:05 a. m.', 'Recordarle el miércoles', 'a las 10'], llego: 'WhatsApp, 9:43 p. m.',
    },
    hoteles: {
      hasta: ['hasta el 13', 'sale hoy'], ref: 'CB-Q7ME', por: 'Por confirmar', hab: 'Suite Patio', fechas: '10 al 12 de enero, dos personas', quien: 'Emma Whitlock, escribe en inglés', vuelo: ['Recogerlos en el aeropuerto,', 'aterrizan a las 11:40 p. m.'],
      aviso: ['Salida hasta las 12', 'Si su vuelo sale tarde,', 'le guardamos las maletas.'], mes: 'Enero', dias: 'DLMMJVS', noches: 'Dos noches, dos personas',
      cuenta: [['Suite Patio, 2 noches', '$ 960.000'], ['Traslado desde el aeropuerto', '$ 80.000']], total: ['Total', '$ 1.040.000'], pie: 'Ejemplo, sin impuestos', ok: 'Confirmada', firma: ['Yuranis, 7:46 a. m.', 'Llave 2, y avisar al conductor'],
    },
    inmobiliarias: {
      torre: 'Torre A', proyecto: 'Bahía del Norte', tipos: ['01<br>96 m²', '02<br>74 m²', '03<br>68 m²', '04<br>47 m²'], num: (n) => (n >= 1000 ? `$ ${String(n)[0]}.${String(n).slice(1)} M` : `$ ${n} M`), leyenda: ['vendido', 'reservado', 'sin punto, disponible'],
      apto: '402', dato: '74 m², dos habitaciones', busca: 'Dos habitaciones, hasta $ 680 millones', plano: { balcon: 'Balcón', sala: 'Sala y comedor', ropas: 'Ropas', cocina: 'Cocina', alcoba1: 'Alcoba principal', alcoba2: 'Alcoba 2', bano: 'Baño' },
      sim: [['Precio', '$ 650 millones'], ['Cuota inicial, 30 %', '$ 195 millones'], ['Saldo', '$ 455 millones']], alDia: 'Actualizada hoy, 9:12 a. m.',
      visita: ['Sábado 16, 10:00 a. m.', 'Apartamento 402', 'Ingrid Palomino, por WhatsApp', 'Pregunta si aceptan perro grande', 'La recibe Libia Castellar'],
    },
  },
  en: {
    clinicas: {
      dia: 'Thursday, January 7', cols: ['Martina', 'Elisa'], cuando: 'Tuesday, 9:40 p.m.',
      citas: [[0, 8.33, 1, 'Carolina Peña', 'facial'], [0, 10.75, 0.8, 'Mrs. Ospino', 'check-up'], [1, 9, 1.5, 'Yuli Marsiglia', 'drainage, 4 of 6'], [1, 13.25, 0.75, 'Lunch', '', 'al'], [1, 14.5, 1.5, 'Paola Díaz', 'massage'], [0, 13, 0.8, 'Andrea Gómez', 'cancelled, flu', 'no'], [1, 16.4, 0.8, 'Sara Benítez', 'hydration']],
      pide: [0, 15.17, 1, '3:10 Gabriela', 'to be confirmed', 'pe'], hecha: [0, 15.17, 1, '3:10 Gabriela Torres', 'facial'],
      m: ['hi! how much is a facial?', 'It’s $145 and takes an hour. Do mornings or afternoons work better for you?', 'afternoon', 'Martina has Thursday at 3:10. Should I put you down?'], corto: 'It’s $145 and takes an hour. Martina has Thursday at 3:10. Should I put you down?', si: 'yes please',
      nota: ['Renata confirmed, 8:05 a.m.', 'Remind her Wednesday at 10'], llego: 'WhatsApp, 9:43 p.m.',
    },
    hoteles: {
      hasta: ['until the 13th', 'leaving today'], ref: 'CB-Q7ME', por: 'To be confirmed', hab: 'Courtyard Suite', fechas: 'January 10 to 12, two people', quien: 'Emma Whitlock, writes in English', vuelo: ['Pick them up at the airport,', 'landing at 11:40 p.m.'],
      aviso: ['Check-out by 12', 'Flying out late?', 'We’ll keep your bags.'], mes: 'January', dias: 'SMTWTFS', noches: 'Two nights, two people',
      cuenta: [['Courtyard Suite, 2 nights', 'COP 960,000'], ['Airport pickup', 'COP 80,000']], total: ['Total', 'COP 1,040,000'], pie: 'Sample, before taxes', ok: 'Confirmed', firma: ['Yuranis, 7:46 a.m.', 'Key 2, and tell the driver'],
    },
    inmobiliarias: {
      torre: 'Tower A', proyecto: 'Bahía del Norte', tipos: ['01<br>1,033 sq ft', '02<br>797 sq ft', '03<br>732 sq ft', '04<br>506 sq ft'], num: (n) => `COP ${n >= 1000 ? `${String(n)[0]},${String(n).slice(1)}` : n} M`, leyenda: ['sold', 'reserved', 'no dot, available'],
      apto: '402', dato: '797 sq ft, two bedrooms', busca: 'Two bedrooms, up to COP 680 million', plano: { balcon: 'Balcony', sala: 'Living and dining', ropas: 'Laundry', cocina: 'Kitchen', alcoba1: 'Main bedroom', alcoba2: 'Bedroom 2', bano: 'Bath' },
      sim: [['Price', 'COP 650 million'], ['Down payment, 30%', 'COP 195 million'], ['Balance', 'COP 455 million']], alDia: 'Updated today, 9:12 a.m.',
      visita: ['Saturday 16, 10:00 a.m.', 'Unit 402', 'Ingrid Palomino, on WhatsApp', 'Asks if large dogs are allowed', 'Libia Castellar will meet her'],
    },
  },
}

// ---------------------------------------------------------------------------------------------------- las láminas
const LAMINAS = {
  clinicas: {
    fondo: '#e2dccf',
    lamina: (t) => dia({ x: 60, y: 56, w: 890, h: 1240, giro: -1.4, titulo: t.dia, cols: t.cols, desde: 8, horas: 11, alto: 104, citas: [...t.citas, t.pide], reloj: reloj12, letra: 30 }) +
      `<span class="a g" style="right:66px;top:196px;font-size:30px">${t.cuando}</span><div class="bu p" style="right:60px;top:250px;width:500px;font-size:38px">${t.m[0]}</div><div class="bu o" style="right:104px;top:444px;width:566px;font-size:38px">${t.corto}</div><div class="bu p" style="right:60px;top:724px;font-size:38px">${t.si}</div>`,
    1: (t) => `<div class="ch" style="font-size:45px"><span class="g" style="font-size:31px;margin-bottom:-12px">${t.cuando}</span>${t.m.map((m, i) => `<div class="bu ${i % 2 ? 'o' : 'p'}">${m}</div>`).join('')}</div>`,
    2: (t) => dia({ x: 90, y: 96, w: 1160, h: 900, giro: -1.2, cols: t.cols.slice(0, 2), desde: 14, horas: 5, alto: 200, citas: [...t.citas.filter((c) => c[0] === 1 && c[1] > 14), [...t.pide.slice(0, 4), `${t.pide[4]}<br>${t.llego}`, 'pe']], reloj: reloj12, letra: 46, cabeza: 110, canal: 120 }),
    3: (t) => dia({ x: 90, y: 96, w: 1160, h: 900, giro: -1.2, cols: t.cols.slice(0, 2), desde: 14, horas: 5, alto: 200, citas: [...t.citas.filter((c) => c[0] === 1 && c[1] > 14), t.hecha], reloj: reloj12, letra: 46, cabeza: 110, canal: 120 }) +
      `<div class="hoja" style="left:${t.nota[2] ? 52 : 44}px;top:${t.nota[2] ? 658 : 690}px;padding:26px 34px;background:#fdf0c4;transform:rotate(1.8deg);font-size:42px;line-height:1.32;white-space:nowrap">${t.nota.join('<br>')}</div>`,
  },
  hoteles: {
    fondo: '#e0d9ca',
    lamina: (t) => `<svg class="a" style="left:0;top:0" width="1600" height="1200" viewBox="0 0 1600 1200">${SOMBRA}<g filter="url(#s)"><rect x="-20" y="44" width="1640" height="506" fill="#21343a"/></g><rect x="-20" y="66" width="1640" height="462" fill="none" stroke="#38515a" stroke-width="3"/>
      ${llave(520)}${llave(850)}${llave(1510)}${papelito(190, t.hasta[0], 3)}${papelito(1180, t.hasta[1], -4)}${[190, 520, 850, 1180, 1510].map((x, i) => gancho(x, i + 1)).join('')}
      <g filter="url(#s)"><rect x="962" y="716" width="520" height="252" fill="#f8f5ec"/></g><rect x="980" y="734" width="484" height="216" fill="none" stroke="${TINTA}" stroke-width="3"/><text x="1222" y="816" text-anchor="middle" font-family="Unbounded" font-weight="500" font-size="35" letter-spacing="-1.6" fill="${TINTA}">${t.aviso[0]}</text><text text-anchor="middle" font-family="Lexend" font-size="30" fill="${GRIS}"><tspan x="1222" y="868">${t.aviso[1]}</tspan><tspan x="1222" y="908">${t.aviso[2]}</tspan></text>
      ${etiqueta(196, 440, 648, 660, 2.6, 520, 264, [[t.por, 156, 38, AZUL, 600], [t.hab, 240, 60, TINTA, 500, 'Unbounded'], [t.fechas, 312, 37], ['-', 350], [t.quien, 420, 35], [t.vuelo[0], 476, 35], [t.vuelo[1], 524, 35], [t.ref, 612, 30, GRIS]])}</svg>`,
    1: (t) => `<div class="hoja" style="left:120px;top:70px;width:960px;height:900px;transform:rotate(-1.3deg)"><h1 class="a" style="left:52px;top:46px;font-size:64px">${t.mes}</h1><div class="a" style="left:40px;top:150px;width:880px;display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:42px;line-height:92px">${[...t.dias].map((d) => `<span class="g" style="font-size:32px;line-height:60px">${d}</span>`).join('')}${Array.from({ length: 36 }, (_, i) => { const n = i - 4; const noche = n === 10 || n === 11; return n < 1 ? '<span></span>' : `<span style="${noche ? `background:${AZUL};color:#fff;font-weight:600;${n === 10 ? 'border-radius:16px 0 0 16px' : 'border-radius:0 16px 16px 0'}` : n === 1 ? 'color:#c23f1c' : ''}">${n}</span>` }).join('')}</div></div><div class="hoja" style="left:600px;top:690px;padding:30px 44px;background:#f6ecd0;transform:rotate(1.6deg);font-size:44px"><b style="font-weight:500">${t.hab}</b><br><span class="g" style="font-size:40px">${t.noches}</span></div>`,
    2: (t) => `<div class="hoja" style="left:130px;top:150px;width:940px;padding:52px 60px 60px;transform:rotate(1.1deg);font-size:42px">${t.cuenta.map(([a, b], i) => `<div class="li"${i ? ' style="color:#0f3bd0"' : ''}><span>${a}</span><b style="font-weight:500;white-space:nowrap">${b}</b></div>`).join('')}<div class="li" style="border-top:4px solid ${TINTA};margin-top:-2px;padding-top:38px;align-items:baseline"><span style="font-size:46px">${t.total[0]}</span><b style="font:500 72px/1 Unbounded;letter-spacing:-.06em;white-space:nowrap">${t.total[1]}</b></div><p class="g" style="font-size:32px;margin-top:22px">${t.pie}</p></div>`,
    3: (t) => `<svg class="a" style="left:0;top:0" width="1200" height="900" viewBox="0 0 1200 900">${SOMBRA}<g filter="url(#s)"><rect x="-20" y="-60" width="1240" height="452" fill="#21343a"/></g><rect x="-20" y="-60" width="1240" height="430" fill="none" stroke="#38515a" stroke-width="3"/>${llave(560, -88)}${llave(960, -88)}${papelito(160, t.hasta[0], 3, -88)}${gancho(160, 1, -88)}${gancho(560, 2, -88)}${gancho(960, 3, -88)}
      ${etiqueta(210, 296, 700, 560, -1.8, 560, 176, [[t.por, 158, 40, '#7a766b" text-decoration="line-through'], [t.ok, 236, 66, TINTA, 500, 'Unbounded'], ['-', 280], [t.fechas, 352, 40], [t.firma[0], 422, 40], [t.firma[1], 482, 40]])}</svg>`,
  },
  inmobiliarias: {
    fondo: '#d9d6cb',
    lamina: (t) => `<div class="hoja" style="left:70px;top:44px;width:1090px;height:1190px;transform:rotate(-1.1deg)"><h1 class="a" style="left:40px;top:38px">${t.torre}</h1><span class="a g" style="right:40px;top:50px;font-size:30px">${t.proyecto}</span>${cuadro({ x: 40, y: 122, w: 1010, pisos: PISOS, alto: 106, tipos: t.tipos, num: t.num })}
      <p class="a g" style="left:40px;top:1078px;font-size:28px;display:flex;align-items:center;gap:14px"><span class="pt v" style="position:static;margin:0;width:32px;height:32px"></span>${t.leyenda[0]}<span class="pt r" style="position:static;margin:0 0 0 26px;width:32px;height:32px"></span>${t.leyenda[1]}<span style="margin-left:26px">${t.leyenda[2]}</span></p>
      <svg class="a" style="left:296px;top:726px" width="330" height="126" viewBox="0 0 330 126" fill="none"><path d="M66 18C142 2 270 5 306 40c28 32-26 68-130 74C84 119 14 100 14 66 14 36 70 14 152 9" stroke="${AZUL}" stroke-width="8" stroke-linecap="round"/></svg></div>
      <div class="hoja" style="left:930px;top:528px;width:604px;height:628px;padding:36px 40px;transform:rotate(2.2deg)"><div style="display:flex;align-items:baseline;gap:24px;margin-bottom:22px"><h1 style="font-size:58px">${t.apto}</h1><span style="font-size:30px">${t.dato}</span></div>${plano(55, t.plano, 24)}</div>`,
    1: (t) => `<div class="hoja" style="left:46px;top:150px;width:1108px;height:820px;transform:rotate(-1deg)">${cuadro({ x: 24, y: 60, w: 1060, pisos: [5, 4, 3], alto: 172, tipos: t.tipos, num: t.num, letra: 48, apaga: (n, u) => !(['2', '3'].includes(n[2]) && u.endsWith('d') && Number(u.slice(0, -1)) <= 680), marca: (n, u) => ['2', '3'].includes(n[2]) && u.endsWith('d') && Number(u.slice(0, -1)) <= 680 })}</div><div class="hoja" style="left:64px;top:52px;padding:24px 36px;transform:rotate(.8deg);font-size:44px">${t.busca}</div>`,
    2: (t) => `<div class="hoja" style="left:44px;top:64px;width:640px;height:770px;padding:40px 44px;transform:rotate(-1.2deg)"><h1 style="font-size:66px;margin-bottom:26px">${t.apto}</h1>${plano(59, t.plano, 25)}</div><div class="hoja" style="left:672px;top:262px;width:488px;padding:30px 42px 34px;transform:rotate(1.3deg);font-size:33px">${t.sim.map(([a, b], i) => `<div style="padding:14px 0;${i < 2 ? `border-bottom:2px solid ${RAYA}` : ''}"><span class="g">${a}</span><br><b style="font-weight:500;font-size:44px${i === 1 ? ';color:#0f3bd0' : ''}">${b}</b></div>`).join('')}<p class="g" style="font-size:29px;margin-top:10px">${t.alDia}</p></div>`,
    3: (t) => `<div class="hoja" style="left:120px;top:96px;width:960px;height:700px;padding:62px 66px;transform:rotate(-1.4deg);background-image:repeating-linear-gradient(transparent 0 94px,#d5ddf0 94px 97px);background-position:0 24px"><h1 style="font-size:58px;line-height:97px;margin-top:-22px">${t.visita[0]}</h1>${t.visita.slice(1).map((v, i) => `<p style="font-size:46px;line-height:97px${i === 0 ? ';font-weight:600' : i === 3 ? ';color:#0f3bd0' : ''}">${v}</p>`).join('')}</div>`,
  },
}

;(async () => {
  mkdirSync(SAL, { recursive: true })
  const solo = process.argv.slice(2)
  const b = await chromium.launch()
  let mal = 0
  for (const [sector, d] of Object.entries(LAMINAS)) {
    if (solo.length && !solo.includes(sector)) continue
    for (const l of ['es', 'en'])
      for (const k of ['lamina', '1', '2', '3']) {
        const [w, h] = k === 'lamina' ? [1600, 1200] : [1200, 900]
        const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: k === 'lamina' ? 1.25 : 1 })
        await p.setContent(`<!doctype html><html lang="${l}"><style>${CSS}body{width:${w}px;height:${h}px;background:${d.fondo}}</style><body>${d[k](T[l][sector]).replace(/(\d) (a|p)\. m\./g, '$1\u00a0$2.\u00a0m.').replace(/\$ (\d)/g, '$\u00a0$1')}</body></html>`)
        await p.evaluate(() => document.fonts.ready)
        // ningún renglón se sale de su papel ni se parte donde no debe
        const f = await p.evaluate(() => [...document.querySelectorAll('.ct,.cu td,.cu th,.li,.bu,.hoja>span,.hoja>p')].filter((e) => e.scrollWidth > e.clientWidth + 2 || (e.matches('.ct') && e.scrollHeight > e.clientHeight + 4)).map((e) => e.textContent.slice(0, 40)))
        if (f.length) { mal++; console.error(`${sector}-${k}-${l}: no cabe`, f) }
        const png = await p.screenshot()
        const tamanos = k === 'lamina' ? [[1600, '-1600', 82], [900, '-900', 80], [680, '-680', 78]] : [[1200, '', 82], [640, '-640', 78]]
        for (const [ancho, suf, q] of tamanos) await sharp(png).resize(ancho).webp({ quality: q, effort: 6 }).toFile(`${SAL}/${sector}-${k}-${l}${suf}.webp`)
        await p.close()
      }
  }
  await b.close()
  console.log(mal ? `${mal} láminas con texto que no cabe` : 'láminas listas')
  process.exit(mal ? 1 : 0)
})()
