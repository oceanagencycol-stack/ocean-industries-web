/**
 * Los bloques de las páginas internas que no estaban en la v18: la ruta, los datos de un vistazo, la llamada de ejemplo
 * con su transcripción, la tabla comparativa, lo que cambia el precio, lo que conviene saber (con sus fuentes), el índice
 * de soluciones, los proyectos en detalle, la guía de pruebas y quién dirige la empresa.
 * Todo se lee sin JS: el audio trae sus controles y las casillas de la guía funcionan solas.
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { esc, ICONO, U } from './cascara.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const T = {
  es: {
    ia: 'Faro, con IA', oir: 'Escuchar la llamada', avance: 'Avance de la llamada', guion: 'Lo que se dice en la llamada', idioma: { es: 'en español', en: 'en inglés' }, ficticia: 'Llamada de ejemplo',
    fuente: 'Fuente:', concepto: 'Qué se compara', reto: 'Qué había que resolver', hecho: 'Qué se construyó', comprobar: 'Compruébalo tú.', visitar: 'Visitar', parecido: 'Algo así para tu empresa:', verSol: 'Ver la solución', abrir: 'Abrir',
    pasan: ['de 24', 'pruebas pasan'], copiar: 'Copiar lo que falta', copiado: 'Copiado', limpiar: 'Reiniciar', guiaDe: 'Escrita por el equipo de OCEAN', actualizada: 'Actualizada el', faltan: 'Pruebas que faltan o fallan', todas: 'Las 24 pruebas pasan.',
  },
  en: {
    ia: 'Faro, AI', oir: 'Hear the call', avance: 'Call progress', guion: 'What is said on the call', idioma: { es: 'in Spanish', en: 'in English' }, ficticia: 'Sample call',
    fuente: 'Source:', concepto: 'What is compared', reto: 'What had to be solved', hecho: 'What was built', comprobar: 'Check it yourself.', visitar: 'Visit', parecido: 'Something like this for your company:', verSol: 'See the solution', abrir: 'Open',
    pasan: ['of 24', 'checks pass'], copiar: 'Copy what is missing', copiado: 'Copied', limpiar: 'Reset', guiaDe: 'Written by the OCEAN team', actualizada: 'Updated on', faltan: 'Checks that are missing or fail', todas: 'All 24 checks pass.',
  },
}
export const TX = T

const fuera = ' target="_blank" rel="noopener"'
const min = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const sec = (id, h, clase, dentro) => `      <section class="ln-sec ${clase}" id="${id}" aria-labelledby="h-${id}">
        ${dentro.replace('%h', `<h2 id="h-${id}">${h}</h2>`)}
      </section>
`

/** la llamada de ejemplo, con sus tiempos: content/v17/tiempos/<id>.json */
export const llamadaDe = (id) => JSON.parse(readFileSync(resolve(ROOT, `content/v17/tiempos/${id}.json`), 'utf8'))

/** la ruta: Inicio / Soluciones / esta página. La misma va en los datos estructurados (tools/v17/ld.mjs) */
export function migas(ruta, l) {
  return `<nav class="ln-migas" aria-label="${U[l].ruta}"><ol>${ruta.map(([href, n], i) => (i === ruta.length - 1 ? `<li><span aria-current="page">${esc(n)}</span></li>` : `<li><a href="${href}">${esc(n)}</a></li>`)).join('')}</ol></nav>`
}

export const datos = (filas) => (filas ? `      <dl class="ln-datos">${filas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>\n` : '')

export function llamada(ej, l) {
  if (!ej) return ''
  const t = T[l], c = llamadaDe(ej.audio), otro = c.lang !== l ? ` lang="${c.lang}"` : ''
  const lineas = c.lines
    .map((x) => `<li data-de="${x.who}" data-t="${x.start}"><span>${x.who === 'ai' ? t.ia : esc(ej.persona)}</span><p>${esc(x.text)}</p></li>`)
    .join('')
  return sec(
    'ejemplo', ej.h, 'ln-llamada',
    `<div class="ln-llamada__txt">
          %h
          <p>${esc(ej.p)}</p>
          <div class="ln-tel" data-llamada>
            <button class="ln-tel__oir" type="button" data-oir hidden>${ICONO.oir}<span class="sr">${t.oir}</span></button>
            <p class="ln-tel__quien"><b>${esc(ej.negocio)}</b><span>${t.ficticia} · ${t.idioma[c.lang]}</span></p>
            <input class="ln-tel__av" type="range" min="0" max="${c.duration}" step="0.1" value="0" aria-label="${t.avance}" data-avance hidden />
            <span class="ln-tel__t" data-tiempo hidden>0:00 / ${min(c.duration)}</span>
            <audio controls preload="none" src="/v17/demo/${c.audio}" data-audio></audio>
          </div>
        </div>
        <ol class="ln-guion" aria-label="${t.guion}"${otro} data-guion>${lineas}</ol>`,
  )
}

/** la comparación: tabla de verdad en el computador; en el teléfono, una ficha por fila (los papeles van explícitos) */
export function tabla(x, l) {
  if (!x) return ''
  const t = T[l]
  return sec(
    'comparar', x.h, 'ln-comparar',
    `<div class="ln-sec__cab">%h<p>${esc(x.p)}</p></div>
        <table class="ln-tabla" role="table" aria-labelledby="h-comparar">
          <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col"><span class="sr">${t.concepto}</span></th>${x.cols.map((c) => `<th role="columnheader" scope="col">${esc(c)}</th>`).join('')}</tr></thead>
          <tbody role="rowgroup">${x.rows
            .map(([h, ...v]) => `<tr role="row"><th role="rowheader" scope="row">${esc(h)}</th>${v.map((y, i) => `<td role="cell"><b aria-hidden="true">${esc(x.cols[i])}</b><span>${esc(y)}</span></td>`).join('')}</tr>`)
            .join('')}</tbody>
        </table>`,
  )
}

export function precio(r) {
  if (!r.precio) return ''
  return sec('precio', r.precioH, 'ln-lista', `%h
        <ul class="ln-grid">${r.precio.map(([n, d]) => `<li><h3>${esc(n)}</h3><p>${esc(d)}</p></li>`).join('')}</ul>`)
}

/** normas y datos de afuera: cada uno con su fuente, y la fecha en que se revisaron */
export function saber(r, l) {
  if (!r.saber) return ''
  const t = T[l]
  return sec(
    'saber', r.saberH, 'ln-saber',
    `%h
        <ul class="ln-grid">${r.saber.map(([h, p, [n, u]]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p><p class="ln-fuente">${t.fuente} <a href="${esc(u)}"${fuera} data-fuente><span class="sub">${esc(n)}</span> <span aria-hidden="true">↗</span></a></p></li>`).join('')}</ul>
        <p class="ln-nota">${esc(r.nota)}${r.guia ? ` <a href="${r.guia[0]}"><span class="sub">${esc(r.guia[1])}</span>&nbsp;<span aria-hidden="true">→</span></a>` : ''}</p>`,
  )
}

// ---------------------------------------------------------------- el índice de soluciones
export function elegir(r) {
  return sec(
    'elegir', r.elegirH, 'ln-elegir',
    `%h
        <ul>${r.elegir.map(([p, s, href, n]) => `<li><a href="${href}"><h3>${esc(p)}</h3><p>${esc(s)}</p><span>${esc(n)} <i aria-hidden="true">${ICONO.flecha}</i></span></a></li>`).join('')}</ul>`,
  )
}
/** @param {(slug: string) => { nombre: string, img: string }} de */
export function tarjetas(r, de) {
  return sec(
    'todas', r.tarjetasH, 'ln-tarjetas',
    `%h
        <ul class="ln-works ln-works--2">${r.tarjetas
          .map(([slug, linea]) => {
            const x = de(slug)
            return `<li class="ln-work"><figure>${x.img}</figure><h3>${esc(x.nombre)}</h3><p>${esc(linea)}</p><a href="/${slug}"><span class="sub">${esc(x.ver)}</span>&nbsp;<span aria-hidden="true">→</span></a></li>`
          })
          .join('')}</ul>`,
  )
}
/** por tipo de negocio: a quién le sirve cada página, dicho por su problema */
export function sectores(r) {
  if (!r.sectores) return ''
  return sec(
    'sectores', r.sectoresH, 'ln-ciudades ln-sectores',
    `%h
        <ul>${r.sectores.map(([href, n, d]) => `<li><a href="${href}"><b>${esc(n)}</b><span>${esc(d)}</span><i aria-hidden="true">${ICONO.flecha}</i></a></li>`).join('')}</ul>`,
  )
}
export function ciudades(r) {
  return sec(
    'ciudades', r.ciudadesH, 'ln-ciudades',
    `%h
        <ul>${r.ciudades.map(([href, n, d]) => `<li><a href="${href}"><b>${esc(n)}</b><span>${esc(d)}</span><i aria-hidden="true">${ICONO.flecha}</i></a></li>`).join('')}</ul>`,
  )
}

// ---------------------------------------------------------------- los proyectos
/** @param {(id: string) => any} obra  @param {(o: any, sizes: string, primera?: boolean) => string} img */
export function casos(r, l, obra, img) {
  const t = T[l]
  return `      <div class="ln-casos">
${r.casos
  .map((c, i) => {
    const o = obra(c.id)
    return `        <article class="ln-caso" id="${c.id}" aria-labelledby="h-${c.id}">
          <figure><span class="ln-ventana" aria-hidden="true"><i></i><i></i><i></i><b>${esc(o.dominio)}</b></span>${img(o, '(max-width: 900px) 92vw, 52vw', i === 0)}</figure>
          <div class="ln-caso__txt">
            <h2 id="h-${c.id}">${esc(o.nombre)}</h2>
            <p class="k">${esc([o.tipo, o.lugar].filter(Boolean).join(' · '))}</p>
            <h3>${t.reto}</h3>
            <p>${esc(c.reto)}</p>
            <h3>${t.hecho}</h3>
            <ul>${c.hecho.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            <p class="ln-caso__ver"><b>${t.comprobar}</b> ${esc(c.comprobar)}</p>
            ${c.nota ? `<p class="ln-caso__nota">${esc(c.nota)}</p>` : ''}
            <p class="ln-caso__act"><a class="btn" href="${esc(o.url)}"${fuera}>${t.visitar} ${esc(o.dominio)} <i aria-hidden="true">${ICONO.flecha}</i></a><span>${t.parecido} <a href="${c.solucion[0]}">${esc(c.solucion[1])}</a></span></p>
          </div>
        </article>`
  })
  .join('\n')}
      </div>
`
}
/** @param {{ nombre: string, linea: string, svg: string }[]} productos */
export function casa(r, productos) {
  return sec(
    'casa', r.casaH, 'ln-casa',
    `<div class="ln-sec__cab">%h<p>${esc(r.casaP)}</p></div>
        <ul class="ln-grid">${productos.map((p) => `<li>${p.svg}<h3>${esc(p.nombre)}</h3><p>${esc(p.linea)}</p></li>`).join('')}</ul>`,
  )
}

// ---------------------------------------------------------------- la guía
export function guia(r, l) {
  const t = T[l]
  let n = 0
  const total = r.grupos.reduce((a, [, x]) => a + x.length, 0)
  if (total !== 24) throw new Error(`[paginas] ${r.slug}: son ${total} pruebas y los títulos dicen 24`)
  return `      <section class="ln-sec ln-guia" id="pruebas" aria-label="${esc(r.name)}" data-guia data-copiado="${t.copiado}" data-faltan="${t.faltan}" data-todas="${t.todas}">
        <div class="ln-avance" data-guia-barra hidden>
          <p role="status"><b data-guia-n>0</b> ${t.pasan[0]} <span class="ln-avance__x">${t.pasan[1]}</span></p>
          <span class="ln-avance__l" aria-hidden="true"><i data-guia-l></i></span>
          <button type="button" data-guia-limpiar>${t.limpiar}</button>
          <button type="button" data-guia-copiar>${t.copiar}</button>
        </div>
${r.grupos
  .map(
    ([h, xs], g) => `        <div class="ln-grupo">
          <h2 id="g-${g + 1}">${esc(h)}</h2>
          <ol start="${n + 1}" aria-labelledby="g-${g + 1}">${xs
            .map(([haz, debe]) => {
              n++
              return `<li><input type="checkbox" id="p-${n}" data-prueba /><label for="p-${n}"><span class="ln-grupo__n" aria-hidden="true">${n}</span><span class="ln-grupo__haz"><b>${esc(r.columnas[0])}</b>${esc(haz)}</span><span class="ln-grupo__debe"><b>${esc(r.columnas[1])}</b>${esc(debe)}</span></label></li>`
            })
            .join('')}</ol>
        </div>`,
  )
  .join('\n')}
      </section>
`
}

// ---------------------------------------------------------------- la empresa
export function fundador(f) {
  if (!f) return ''
  return sec(
    'fundador', f.h, 'ln-fundador',
    `<div>%h<p class="ln-fundador__n"><b>${esc(f.nombre)}</b> ${esc(f.cargo)}</p>${f.p.map((x) => `<p>${esc(x)}</p>`).join('')}<a class="link" href="${f.enlace[0]}">${esc(f.enlace[1])}</a></div>
        <dl class="ln-hechos">${f.hechos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`,
  )
}
export function perfiles(r) {
  if (!r.perfiles) return ''
  return sec(
    'perfiles', r.perfilesH, 'ln-ciudades',
    `%h
        <ul>${r.perfiles.map(([red, n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="me noopener"><b>${esc(red)}</b><span>${esc(n)}</span><i aria-hidden="true">${ICONO.flecha}</i></a></li>`).join('')}</ul>`,
  )
}
