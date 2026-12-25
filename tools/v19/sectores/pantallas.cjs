/**
 * Las pantallas de ejemplo de las páginas por tipo de negocio (agenda de una clínica, web y reporte de un contratista,
 * tablero de cotizaciones), en español y en inglés. Los nombres y los números son inventados.
 *   NODE_PATH=$(npm root -g) node tools/v19/sectores/pantallas.cjs     → public/v17/sectores/<id>-<idioma>{,-640}.webp
 * Avisa si algún texto no cabe en su sitio.
 */
const { chromium } = require('playwright')
const sharp = require('sharp')
const { mkdirSync, readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const R = resolve(__dirname, '../../..')
const SAL = resolve(R, 'public/v17/sectores')
const f = (d, n) => `data:font/woff2;base64,${readFileSync(resolve(R, `node_modules/@fontsource-variable/${d}/files/${n}`)).toString('base64')}`
const SIMB = readFileSync(resolve(R, 'marca/v3/simbolo-simetrico.svg'), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<svg /, '<svg class="simb" ')
const CSS = `@font-face{font-family:Lexend;font-weight:100 900;src:url(${f('lexend', 'lexend-latin-wght-normal.woff2')})}
@font-face{font-family:Unbounded;font-weight:200 900;src:url(${f('unbounded', 'unbounded-latin-wght-normal.woff2')})}
*{box-sizing:border-box;margin:0;padding:0}html{--ink:#111316;--ink2:#5c5f63;--azul:#1951fc;--mar:#1fb5b8;--sol:#ff7a4d;--linea:rgba(17,19,22,.1)}
body{width:1200px;height:750px;overflow:hidden;background:#efebe3;color:var(--ink);font:400 17px/1.35 Lexend;display:grid;place-items:center;-webkit-font-smoothing:antialiased}
.t{background:#fbfaf6;border-radius:26px;box-shadow:0 0 0 1px rgba(17,19,22,.05),0 40px 80px -44px rgba(42,36,24,.6);overflow:hidden;width:1112px;height:662px;display:flex;flex-direction:column}
b,h2,h3{font-weight:600}h2{font:500 30px/1.1 Unbounded;letter-spacing:-.045em}small{font-size:14.5px;color:var(--ink2)}i{font-style:normal}
.cab{display:flex;align-items:center;gap:16px;padding:24px 30px;border-bottom:1px solid var(--linea)}.cab .d{margin-left:auto;display:flex;gap:10px;align-items:center}
.pil{border-radius:99px;padding:8px 15px;font-size:15px;font-weight:500;background:#efebe3;white-space:nowrap}.pil.n{background:var(--ink);color:#fbfaf6}.pil.a{background:#e6ecff;color:#0f3bd0}
/* agenda */
.ag{flex:1;display:grid;grid-template-columns:92px repeat(3,1fr);position:relative}.ag .h{display:grid;grid-template-rows:50px repeat(5,1fr);padding-left:22px;font-size:14.5px;color:var(--ink2);white-space:nowrap}.ag .h i{padding-top:3px}
.col{border-left:1px solid var(--linea);position:relative;padding-top:50px}.col>b{position:absolute;top:14px;left:18px;font-size:16px}.col>b small{font-weight:400;margin-left:6px}
.ci{position:absolute;left:9px;right:9px;border-radius:13px;padding:11px 14px;font-size:15.5px;line-height:1.3;overflow:hidden}.ci b{display:block;font-size:16px}
.c1{background:#dff3f2}.c2{background:#e6ecff}.c3{background:#ffe9e0}.c4{background:#efebe3}.li{border:2px dashed var(--azul);color:#0f3bd0;background:#fbfaf6;display:grid;place-content:center;text-align:center}
.pie{display:flex;gap:34px;padding:19px 30px;border-top:1px solid var(--linea);font-size:16px}.pie b{font:500 24px/1 Unbounded;letter-spacing:-.04em;margin-right:9px}.pie .ok b{color:#0c7f82}
/* chat */
.ch{width:1010px;height:694px}.av{width:54px;height:54px;border-radius:50%;background:var(--ink);display:grid;place-items:center;color:#fff}.simb{width:30px;height:auto}
.msgs{flex:1;display:flex;flex-direction:column;gap:13px;padding:24px 34px;font-size:26px;line-height:1.3}.hora{align-self:center;font-size:19px;color:var(--ink2)}
.m{max-width:76%;padding:15px 24px;border-radius:26px}.m.p{align-self:flex-end;background:var(--ink);color:#fff;border-bottom-right-radius:6px}.m.o{align-self:flex-start;border:1.5px solid #8aa6ff;border-bottom-left-radius:6px;background:#fff}
.aviso{margin:0 28px 26px;border-radius:18px;background:#dff3f2;padding:19px 25px;font-size:22px;display:flex;gap:14px;align-items:center}.pto{width:11px;height:11px;border-radius:50%;background:var(--mar);flex:none}
/* web del contratista */
.nav{display:flex;align-items:center;gap:9px;padding:15px 20px;border-bottom:1px solid var(--linea)}.nav i{width:12px;height:12px;border-radius:50%;background:#d9d4c8}.nav span{margin-left:12px;font-size:15px;color:var(--ink2)}
.web{flex:1;min-height:0;display:grid;grid-template:minmax(0,1fr)/1.08fr .92fr}.web .tx{padding:36px 34px 28px 40px;display:flex;flex-direction:column}.web .mk{font:600 23px/1 Unbounded;letter-spacing:-.05em;color:#0a3a73}
.web h1{font:600 48px/1.05 Unbounded;letter-spacing:-.055em;margin:30px 0 16px}.web p{font-size:19px;line-height:1.45;color:#35383c}.web .bt{display:flex;gap:12px;margin-top:26px}.web .bt span{border-radius:99px;padding:17px 25px;font-weight:600;font-size:19px;background:var(--sol);color:#1a0d07;white-space:nowrap}.web .bt span+span{background:#fff;box-shadow:inset 0 0 0 1.5px var(--ink);color:var(--ink)}
.web .lic{margin-top:auto;font-size:15.5px;color:var(--ink2)}.web .im{background:linear-gradient(200deg,#8fd0ee 0%,#d6ecf4 46%,#f3efe5 47%,#e8e1d2 100%);position:relative;overflow:hidden}
/* reporte */
.rp{width:1010px;height:694px;padding:38px 46px}.rp h2{font-size:42px}.rp .g{font:500 132px/1 Unbounded;letter-spacing:-.07em;margin:24px 0 4px}.rp .f{display:grid;grid-template-columns:290px 1fr 60px;align-items:center;gap:20px;font-size:25px;padding:12px 0;border-top:1px solid var(--linea)}.rp .f u{display:block;height:19px;border-radius:9px;background:var(--azul);text-decoration:none}.rp .f b{text-align:right}
/* tablero */
.tb{flex:1;padding:4px 30px 0}.fi{display:grid;grid-template-columns:1.5fr 1fr 1.1fr 1.35fr;gap:18px;align-items:center;padding:16px 0;border-bottom:1px solid var(--linea);font-size:17.5px}.fi.e{font-size:14.5px;color:var(--ink2);padding:16px 0 11px}.fi small{display:block}.fi .r{display:flex;align-items:center;gap:10px}.fi .r u{width:32px;height:32px;border-radius:50%;text-decoration:none;display:grid;place-items:center;font-size:13px;font-weight:600;background:#e6ecff;color:#0f3bd0}
.fi.q{background:#fff0c9;margin:0 -30px;padding-left:30px;padding-right:30px;border-bottom:0}.fi.q .pil{background:var(--ink);color:#fff}
.al{width:1010px;height:694px;padding:40px 46px;gap:0}.al .k{display:flex;align-items:center;gap:14px;font-size:25px;color:#8a5a00;font-weight:500}.al .k u{width:14px;height:14px;border-radius:50%;background:#f2b21b}.al h2{font-size:48px;margin:18px 0 26px;line-height:1.1}.al li{list-style:none;display:grid;grid-template-columns:120px 1fr;gap:18px;padding:16px 0;border-top:1px solid var(--linea);font-size:25px}.al li small{font-size:22px}.al .bt{margin-top:auto;display:flex;gap:12px}.al .bt span{border-radius:99px;padding:19px 34px;font-size:24px;font-weight:600;background:var(--ink);color:#fff}.al .bt span+span{background:transparent;box-shadow:inset 0 0 0 1.5px var(--ink);color:var(--ink)}`

const cita = (a, h, c, n, d) => `<div class="ci ${c}" style="top:${50 + a * 98}px;height:${h * 98 - 8}px"><b>${n}</b>${d}</div>`
const T = {
  es: {
    agenda: { h: 'Viernes 15 de enero', v: ['Día', 'Semana'], horas: ['9 a. m.', '10 a. m.', '11 a. m.', '12 m.', '1 p. m.'], cols: [['Valoraciones', ''], ['Cabina 1', ''], ['Cabina 2', '']], ci: [[[0, 1, 'c1', 'Laura M.', 'Valoración · 45 min'], [1, 1, 'li', 'Libre', 'El asistente la ofrece'], [2, 1.5, 'c2', 'Diana R.', 'Control · confirmó']], [[0, 1.5, 'c3', 'Paola G.', 'Limpieza facial · confirmó'], [2, 2, 'c1', 'Andrea V.', 'Hidratación · sesión 2 de 4']], [[.5, 1.5, 'c4', 'Marcela T.', 'Cambió la hora por chat'], [2.5, 2, 'c2', 'Sofía C.', 'Masaje · paquete']]], pie: [['12', 'citas hoy'], ['9', 'confirmadas por WhatsApp'], ['1', 'espacio por llenar']] },
    chat: { n: 'Clínica Aurora', e: 'Asistente de IA · ejemplo', hora: '10:47 p. m.', m: [['p', 'Hola, ¿tienen cita para limpieza facial esta semana?'], ['o', '¡Hola! Sí. Tengo jueves 10:00 a. m. o viernes 3:00 p. m. ¿Cuál te sirve?'], ['p', 'Viernes 3'], ['o', 'Listo, dejé tu solicitud. Te confirmamos y te recordamos un día antes.']], a: 'La cita quedó en la agenda. Nadie tuvo que estar despierto.' },
    web: { u: 'baylineair.example', mk: 'Bayline Air', h: 'Tu aire vuelve a enfriar hoy.', p: 'Reparación, mantenimiento e instalación en Kendall, Hialeah y Doral.', b: ['Llamar ahora', 'Enviar fotos'], l: 'Licencia CAC000000 (ejemplo) · Hablamos español' },
    rep: { h: 'De dónde llegó el trabajo', g: '35', s: 'llamadas y solicitudes este mes · datos de ejemplo', f: [['Perfil de Google', 16], ['Página «No enfría»', 9], ['Mantenimiento', 5], ['Anuncios', 3], ['Referidos', 2]] },
    tab: { h: 'Cotizaciones abiertas', p: ['28 abiertas', '3 sin mover'], e: ['Cliente', 'Responsable', 'Último contacto', 'Próximo paso'], f: [['Distribuidora Ceiba', 'Pedido de 40 cajas', 'MR', 'Mónica', 'Ayer', 'Enviar versión 2'], ['Grupo Mangle', 'Cubierta de bodega', 'JP', 'Julián', 'Hace 9 días', 'Llamar hoy', 1], ['Posada Los Almendros', 'Dotación de cocina', 'MR', 'Mónica', 'Hace 2 días', 'Espera aprobación'], ['Frío Andino', 'Mantenimiento anual', 'CT', 'Camilo', 'Hoy', 'Visita el martes'], ['Techos del Sur', 'Suministro de láminas', 'JP', 'Julián', 'Hace 3 días', 'Mensaje automático'], ['Taller Ibarra', 'Piezas a la medida', 'CT', 'Camilo', 'Hace 1 día', 'Enviar planos']] },
    al: { k: 'Sin respuesta hace 9 días', h: 'Grupo Mangle espera una llamada', l: [['Día 0', 'Se envió la cotización de la cubierta.'], ['Día 2', 'Preguntó por el plazo de instalación.'], ['Día 5', 'Se le respondió. No ha contestado.'], ['Hoy', 'Conviene llamar: pidió empezar en febrero.']], b: ['Llamar', 'Ver el historial'] },
  },
  en: {
    agenda: { h: 'Friday, January 15', v: ['Day', 'Week'], horas: ['9 a.m.', '10 a.m.', '11 a.m.', '12 p.m.', '1 p.m.'], cols: [['Consultations', ''], ['Room 1', ''], ['Room 2', '']], ci: [[[0, 1, 'c1', 'Laura M.', 'Consultation · 45 min'], [1, 1, 'li', 'Open', 'The assistant offers it'], [2, 1.5, 'c2', 'Diana R.', 'Check-up · confirmed']], [[0, 1.5, 'c3', 'Paola G.', 'Facial · confirmed'], [2, 2, 'c1', 'Andrea V.', 'Hydration · session 2 of 4']], [[.5, 1.5, 'c4', 'Marcela T.', 'Moved the time by chat'], [2.5, 2, 'c2', 'Sofia C.', 'Massage · package']]], pie: [['12', 'visits today'], ['9', 'confirmed by message'], ['1', 'slot to fill']] },
    chat: { n: 'Aurora Aesthetics', e: 'AI assistant · sample', hora: '10:47 p.m.', m: [['p', 'Hi, do you have anything for a facial this week?'], ['o', 'Hi! Yes. I have Thursday at 10:00 a.m. or Friday at 3:00 p.m. Which works for you?'], ['p', 'Friday at 3'], ['o', 'Done, your request is in. We’ll confirm it and remind you the day before.']], a: 'The visit is on the calendar. Nobody had to stay up.' },
    web: { u: 'baylineair.example', mk: 'Bayline Air', h: 'Your AC, cooling again today.', p: 'Repair, maintenance and installation in Kendall, Hialeah and Doral.', b: ['Call now', 'Send photos'], l: 'License CAC000000 (sample) · Hablamos español' },
    rep: { h: 'Where the work came from', g: '35', s: 'calls and requests this month · sample data', f: [['Google profile', 16], ['“Not cooling” page', 9], ['Maintenance', 5], ['Ads', 3], ['Referrals', 2]] },
    tab: { h: 'Open quotes', p: ['28 open', '3 gone quiet'], e: ['Customer', 'Owner', 'Last contact', 'Next step'], f: [['Harbor Supply', '40-case order', 'MR', 'Monica', 'Yesterday', 'Send version 2'], ['Mangrove Builders', 'Warehouse roof', 'JP', 'Julian', '9 days ago', 'Call today', 1], ['Almond Inn', 'Kitchen equipment', 'MR', 'Monica', '2 days ago', 'Waiting for approval'], ['Northwind Cooling', 'Annual maintenance', 'CT', 'Chris', 'Today', 'Visit on Tuesday'], ['Southside Roofing', 'Metal panels', 'JP', 'Julian', '3 days ago', 'Automatic message'], ['Ibarra Shop', 'Custom parts', 'CT', 'Chris', '1 day ago', 'Send drawings']] },
    al: { k: 'No reply for 9 days', h: 'Mangrove Builders is waiting for a call', l: [['Day 0', 'The warehouse roof quote went out.'], ['Day 2', 'They asked about the install date.'], ['Day 5', 'We replied. No answer yet.'], ['Today', 'Worth a call: they wanted to start in February.']], b: ['Call', 'See history'] },
  },
}
// una fachada sencilla con la unidad de aire: dibujo propio
const CASA = `<svg viewBox="0 0 510 610" width="100%" height="100%" preserveAspectRatio="xMidYMax slice"><rect x="60" y="150" width="470" height="330" fill="#fbfaf6"/><path d="M30 156 250 52 530 156z" fill="#d06a45"/><path d="M30 156h500v14H30z" fill="#a84f2f"/><rect x="110" y="230" width="110" height="120" rx="6" fill="#0a3a73"/><path d="M165 230v120M110 290h110" stroke="#fbfaf6" stroke-width="6"/><rect x="290" y="230" width="100" height="250" rx="6" fill="#1f8f99"/><circle cx="374" cy="362" r="6" fill="#fbfaf6"/><g transform="translate(96 396)"><rect width="164" height="130" rx="14" fill="#e9e6de" stroke="#b9b3a4" stroke-width="3"/><circle cx="82" cy="65" r="48" fill="#cfc9ba"/><g stroke="#8d8674" stroke-width="5" stroke-linecap="round"><path d="M82 65 82 24M82 65 118 86M82 65 46 86"/></g><circle cx="82" cy="65" r="10" fill="#8d8674"/></g><path d="M0 526h530v90H0z" fill="#9cc88f"/><path d="M455 526c-6-70 4-120-10-190" stroke="#8a6a45" stroke-width="13" fill="none"/><g fill="#3f8f5b"><path d="M446 340c-60-40-104-20-124 14 44-14 84-12 124-14z"/><path d="M446 340c-30-64-76-72-108-54 44 8 78 26 108 54z"/><path d="M446 340c10-70 54-90 84-80-34 18-62 44-84 80z"/><path d="M446 340c44-34 84-26 100 2-36-8-68-8-100-2z"/></g></svg>`
const V = {
  agenda: (x) => `<div class="t"><div class="cab"><h2>${x.h}</h2><div class="d"><span class="pil n">${x.v[0]}</span><span class="pil">${x.v[1]}</span></div></div><div class="ag"><div class="h"><span></span>${x.horas.map((h) => `<i>${h}</i>`).join('')}</div>${x.cols.map(([n], i) => `<div class="col"><b>${n}</b>${x.ci[i].map((c) => cita(...c)).join('')}</div>`).join('')}</div><div class="pie">${x.pie.map(([n, t], i) => `<span${i === 1 ? ' class="ok"' : ''}><b>${n}</b>${t}</span>`).join('')}</div></div>`,
  chat: (x) => `<div class="t ch"><div class="cab"><span class="av">${SIMB}</span><div><h3 style="font-size:25px">${x.n}</h3><small style="font-size:20px;color:var(--azul)">${x.e}</small></div></div><div class="msgs"><span class="hora">${x.hora}</span>${x.m.map(([q, t]) => `<div class="m ${q}">${t}</div>`).join('')}</div><div class="aviso"><i class="pto"></i>${x.a}</div></div>`,
  web: (x) => `<div class="t"><div class="nav"><i></i><i></i><i></i><span>${x.u}</span></div><div class="web"><div class="tx"><span class="mk">${x.mk}</span><h1>${x.h}</h1><p>${x.p}</p><div class="bt"><span>${x.b[0]}</span><span>${x.b[1]}</span></div><span class="lic">${x.l}</span></div><div class="im">${CASA}</div></div></div>`,
  rep: (x) => `<div class="t rp"><h2>${x.h}</h2><div class="g">${x.g}</div><small style="font-size:22px;margin-bottom:22px">${x.s}</small>${x.f.map(([n, v]) => `<div class="f"><span>${n}</span><u style="width:${(v / 16) * 100}%"></u><b>${v}</b></div>`).join('')}</div>`,
  tab: (x) => `<div class="t"><div class="cab"><h2>${x.h}</h2><div class="d"><span class="pil">${x.p[0]}</span><span class="pil" style="background:#fff0c9">${x.p[1]}</span></div></div><div class="tb"><div class="fi e">${x.e.map((t) => `<span>${t}</span>`).join('')}</div>${x.f.map(([a, b, c, d, e, g, q]) => `<div class="fi${q ? ' q' : ''}"><span><b>${a}</b><small>${b}</small></span><span class="r"><u>${c}</u>${d}</span><span>${e}</span><span><i class="pil${q ? '' : ''}">${g}</i></span></div>`).join('')}</div></div>`,
  al: (x) => `<div class="t al"><span class="k"><u></u>${x.k}</span><h2>${x.h}</h2><ul>${x.l.map(([d, t]) => `<li><small>${d}</small><span>${t}</span></li>`).join('')}</ul><div class="bt"><span>${x.b[0]}</span><span>${x.b[1]}</span></div></div>`,
}
const ID = { agenda: 'clinica', chat: 'clinica-chat', web: 'contratista', rep: 'contratista-reporte', tab: 'cotizaciones', al: 'cotizaciones-aviso' }
;(async () => {
  mkdirSync(SAL, { recursive: true })
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 750 }, deviceScaleFactor: 2 })
  for (const l of ['es', 'en'])
    for (const [k, pinta] of Object.entries(V)) {
      await p.setContent(`<!doctype html><html lang="${l}"><style>${CSS}</style><body>${pinta(T[l][k]).replace(/(\d) (a|p)\. m\./g, '$1\u00a0$2.\u00a0m.')}</body></html>`)
      await p.evaluate(() => document.fonts.ready)
      const mal = await p.evaluate(() => { const t = document.querySelector('.t').getBoundingClientRect(); return [...document.querySelectorAll('.t *')].filter((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return !e.closest('svg') && !e.matches('.web,.im') && r.width && (r.right > t.right + 1 || r.bottom > t.bottom + 1 || (c.overflow === 'hidden' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1))) }).map((e) => e.textContent.slice(0, 40)) })
      if (mal.length) console.error(`${ID[k]}-${l}: no cabe`, mal)
      const png = await p.screenshot()
      for (const [w, s, q] of [[1200, '', 84], [640, '-640', 80]]) await sharp(png).resize(w).webp({ quality: q, effort: 6 }).toFile(`${SAL}/${ID[k]}-${l}${s}.webp`)
    }
  await b.close()
})()
