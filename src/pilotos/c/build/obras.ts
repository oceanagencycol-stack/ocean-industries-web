/**
 * El archipiélago blanco (C · fase 2): genera en el build el HTML de las islas desde content/v17/obras.json.
 * Sin JS se lee como una lista de trabajos con su captura y su enlace; con JS se vuelve la carta náutica.
 * Las piezas sin captura (lo que no tiene dominio vivo o lo que tiene datos reales) llevan un dibujo tipográfico.
 */
import { sello, selloDe } from '../../../../tools/v19/sello.mjs'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export interface Isla {
  id: string
  aprobado: 'si' | 'no'
  pendiente?: boolean
  nombre: string
  tipo: string
  lugar: string
  coord: string
  linea: string
  ficha: string
  url: string
  dominio: string
  img?: string
  /** el mismo sitio en movimiento: public/v17/trabajo/<clip>.webm y .mp4 */
  clip?: string
  mock?: string
  vivo: boolean
  nota?: string
}
interface Producto {
  id: string
  nombre: string
  linea: string
  mock: string
  href?: string
}
export interface Obras {
  islas: Isla[]
  casa: { nombre: string; tipo: string; linea: string; productos: Producto[] }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** dibujos de línea sobre papel (320 × 200): tinta y un solo acento */
const A = 'var(--accent)'
export const MOCKS: Record<string, string> = {
  casa:
    '<path d="M70 168V92l90-52 90 52v76" /><path d="M58 98 160 38l102 60" /><path d="M70 122h180M70 146h180" class="m-soft" />' +
    '<rect x="92" y="100" width="22" height="16" rx="2"/><rect x="149" y="100" width="22" height="16" rx="2"/><rect x="206" y="100" width="22" height="16" rx="2"/>' +
    '<rect x="92" y="126" width="22" height="16" rx="2"/><rect x="206" y="126" width="22" height="16" rx="2"/><path d="M150 168v-20h20v20"/>' +
    `<path d="M40 182c40-10 70 6 104-4s52-30 88-24 44 18 60 14" stroke="${A}" stroke-dasharray="3 5" stroke-width="1.6"/>` +
    `<circle cx="292" cy="168" r="3.5" fill="${A}" stroke="none"/>`,
  web: '<rect x="40" y="30" width="240" height="140" rx="8"/><path d="M40 50h240" class="m-soft"/><path d="M62 82h120M62 98h160M62 114h90" />' +
    `<rect x="62" y="132" width="70" height="20" rx="10" stroke="${A}"/>`,
  crm:
    '<path d="M36 40h72M124 40h72M212 40h72" />' +
    '<rect x="36" y="52" width="72" height="34" rx="5"/><rect x="36" y="94" width="72" height="34" rx="5"/><rect x="36" y="136" width="72" height="34" rx="5" class="m-soft"/>' +
    `<rect x="124" y="52" width="72" height="34" rx="5" stroke="${A}" stroke-width="1.6" transform="rotate(-4 160 69)"/>` +
    '<rect x="124" y="94" width="72" height="34" rx="5"/><rect x="212" y="52" width="72" height="34" rx="5"/>' +
    '<path d="M46 64h40M46 104h30M134 106h44M222 64h36" class="m-soft"/>',
  workspace:
    '<path d="M36 46h248" /><path d="M36 72h248M36 98h248M36 124h248M36 150h248" class="m-soft"/>' +
    '<circle cx="48" cy="60" r="4"/><circle cx="48" cy="86" r="4"/><circle cx="48" cy="112" r="4"/><circle cx="48" cy="138" r="4"/>' +
    '<path d="M62 60h90M62 86h70M62 112h104M62 138h60"/>' +
    `<path d="M190 60h60M206 86h70M180 112h40M230 138h40" stroke="${A}" stroke-width="5" stroke-linecap="round"/>`,
  finanzas:
    '<path d="M60 28h110v136l-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8z"/><path d="M76 52h78M76 70h60M76 88h70M76 106h50" class="m-soft"/>' +
    '<path d="M76 132h40M138 132h16"/>' +
    `<path d="M196 70h86a10 10 0 0 1 10 10v34a10 10 0 0 1-10 10h-58l-18 14v-14h-10a10 10 0 0 1-10-10V80a10 10 0 0 1 10-10z" stroke="${A}"/>` +
    `<path d="M218 98l10 10 22-22" stroke="${A}" stroke-width="2"/>`,
  menu:
    '<rect x="90" y="22" width="140" height="160" rx="6"/><path d="M128 46h64" /><path d="M108 78h70M108 102h60M108 126h80M108 150h54" />' +
    '<path d="M182 78h30M172 102h40M192 126h20M166 150h46" class="m-dot"/>' +
    `<circle cx="160" cy="34" r="3" fill="${A}" stroke="none"/>`,
  permit:
    '<path d="M86 24h112l36 36v118H86z"/><path d="M198 24v36h36"/><path d="M106 72h80M106 90h100M106 108h70" class="m-soft"/>' +
    `<path d="M26 128c30-14 50 10 80-4M20 148c34-12 58 10 92-4M30 168c26-10 44 6 70-2" stroke="${A}" stroke-width="1.6"/>` +
    '<circle cx="200" cy="150" r="18"/><path d="M190 150l7 7 13-14"/>',
  ui:
    '<rect x="54" y="40" width="150" height="104" rx="18" class="m-soft"/><rect x="88" y="62" width="150" height="104" rx="18"/>' +
    `<rect x="122" y="84" width="150" height="104" rx="18" stroke="${A}"/>` +
    '<path d="M246 160l12 28 5-11 11-5z" fill="var(--paper)"/>',
  gadget:
    '<rect x="100" y="28" width="120" height="150" rx="30"/><circle cx="160" cy="86" r="34"/>' +
    `<path d="M136 86c6-10 10 10 16 0s10 10 16 0 10 10 16 0" stroke="${A}" stroke-width="1.8"/>` +
    '<circle cx="138" cy="146" r="7"/><circle cx="182" cy="146" r="7"/>',
}

export function mockSvg(kind: string, cls = 'mock'): string {
  return `<svg class="${cls}" viewBox="0 0 320 200" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${MOCKS[kind] || MOCKS.web}</g></svg>`
}

export type Lang = 'es' | 'en' | 'zh'
type Tr = Partial<Pick<Isla, 'tipo' | 'lugar' | 'linea' | 'ficha' | 'coord' | 'nombre'>>
const UI_ES = { portada: 'Portada de', visitar: 'Visitar', ficha: 'Ver ficha', ver: 'Ver', casaLugar: 'Cali, Colombia' }

export function loadObras(root: string, lang: Lang = 'es'): Obras & { ui: typeof UI_ES } {
  const O: Obras = JSON.parse(readFileSync(resolve(root, 'content/v17/obras.json'), 'utf8'))
  if (lang === 'es') return { ...O, ui: UI_ES }
  const T = JSON.parse(readFileSync(resolve(root, 'content/v17/i18n/obras.json'), 'utf8'))
  const L = T[lang] as Record<string, Tr> & { casa: Tr; productos: Record<string, Partial<Producto>> }
  return {
    islas: O.islas.map((o) => ({ ...o, ...(L[o.id] || {}) })),
    casa: { ...O.casa, ...L.casa, productos: O.casa.productos.map((p) => ({ ...p, ...(L.productos[p.id] || {}) })) } as Obras['casa'],
    ui: { ...UI_ES, ...T.ui[lang] },
  }
}
let UI = UI_ES
let LG: Lang = 'es'

/** las coordenadas en el idioma de la página (O → W en inglés; 北纬/西经 en chino) */
export function coordIn(c: string, lang: Lang): string {
  const m = c.match(/^(\d+°\d+′) N · (\d+°\d+′) O$/)
  if (!m || lang === 'es') return c
  return lang === 'en' ? `${m[1]} N · ${m[2]} W` : `北纬 ${m[1]} · 西经 ${m[2]}`
}

/**
 * Las piezas que ocupan media fila en la galería (las demás van de a tres). Se decide aquí, con la cantidad real, para que
 * ninguna fila quede coja: con siete, abren dos grandes, siguen tres y cierran dos.
 */
export function anchas(total: number): (n: number) => boolean {
  const r = total % 3
  if (r === 0 || total < 2) return () => false
  return r === 2 ? (n) => n > total - 2 : (n) => total >= 4 && (n <= 2 || n > total - 2)
}

/** el video del trabajo, vacío: src/v19/clips.ts le pone el archivo cuando la tarjeta llega a la pantalla */
export const clipHtml = (clip?: string): string => (clip ? `<video data-clip="/v17/trabajo/${clip}" data-sello="${selloDe(`/v17/trabajo/${clip}.webm`)}" muted playsinline disablepictureinpicture preload="none" width="1200" height="750" tabindex="-1" aria-hidden="true"></video>` : '')

/** una isla: la pieza (captura o dibujo), su nombre y su ficha */
function isla(o: Isla, n: number, ancha = false): string {
  const on = o.aprobado === 'si'
  const piece = o.img
    ? `<img src="${sello(`/v17/trabajo/${o.img}-640.webp`)}" srcset="${sello(`/v17/trabajo/${o.img}-640.webp`)} 640w, ${sello(`/v17/trabajo/${o.img}-900.webp`)} 900w, ${sello(`/v17/trabajo/${o.img}.webp`)} 1200w" sizes="(max-width: 760px) 86vw, 44vw" width="1200" height="750" alt="${UI.portada} ${esc(o.dominio)}" loading="lazy" decoding="async" />${clipHtml(o.clip)}`
    : `<div class="piece__mock">${mockSvg(o.mock || 'web')}<span>${esc(o.nombre)}</span></div>`
  const visit = o.vivo && o.url
    ? `<a class="isle__visit" href="${esc(o.url)}" target="_blank" rel="noopener">${UI.visitar} ${esc(o.dominio)} <span aria-hidden="true">↗︎</span></a>`
    : ''
  return (
    `<li class="isle${ancha ? ' editorial-wide' : ''}" data-isle="${o.id}" data-aprobado="${o.aprobado}"${o.pendiente ? ' data-pendiente' : ''}${on ? '' : ' hidden'}>` +
    `<figure class="piece"><div class="piece__frame"><span class="piece__bar" aria-hidden="true"><i></i><i></i><i></i><b>${esc(o.dominio || o.nombre)}</b></span>${piece}</div></figure>` +
    `<div class="isle__txt"><p class="isle__n" aria-hidden="true">${String(n).padStart(2, '0')}</p>` +
    `<h3 class="isle__name">${esc(o.nombre)}</h3><p class="isle__kind"><em>${esc(o.tipo)}</em>${o.lugar ? ` · ${esc(o.lugar)}` : ''}</p>` +
    `<p class="isle__line">${esc(o.linea)}</p>` +
    `<p class="isle__coord" aria-hidden="true">${esc(coordIn(o.coord, LG))}</p>` +
    `<div class="isle__act"><button class="isle__open" type="button" data-ficha="${o.id}">${UI.ficha}</button>${visit}</div>` +
    (o.ficha ? `<template data-ficha-txt>${esc(o.ficha)}</template>` : '') +
    '</div></li>'
  )
}

export function obrasHtml(root: string, lang: Lang = 'es'): string {
  const O = loadObras(root, lang)
  UI = O.ui
  LG = lang
  let n = 0
  // solo lo elegido llega al HTML: lo que queda fuera no se publica (ni oculto)
  const elegidas = O.islas.filter((o) => o.aprobado === 'si')
  const ancha = anchas(elegidas.length)
  const items = elegidas.map((o) => isla(o, ++n, ancha(n))).join('')
  const casa = O.casa
  const prods = casa.productos
    .map(
      (p, i) =>
        `<li class="prodcard" data-prod="${p.id}" style="--i:${i};--d:${Math.abs(i - 3)}"><button type="button" class="prodcard__in" data-ficha="p-${p.id}" aria-haspopup="dialog">` +
        `${mockSvg(p.mock, 'prodcard__mock')}<span class="prodcard__name">${esc(p.nombre)}</span><span class="prodcard__line">${esc(p.linea)}</span></button>` +
        (p.href ? `<a class="sr" href="${p.href}">${UI.ver} ${esc(p.nombre)}</a>` : '') +
        '</li>',
    )
    .join('')
  const home =
    `<li class="isle isle--home" data-isle="casa" data-aprobado="si">` +
    `<div class="home"><ul class="home__cards">${prods}</ul></div>` +
    `<div class="isle__txt"><p class="isle__n" aria-hidden="true">${String(n + 1).padStart(2, '0')}</p>` +
    `<h3 class="isle__name">${esc(casa.nombre)}</h3><p class="isle__kind"><em>${esc(casa.tipo)}</em> · ${esc(UI.casaLugar)}</p>` +
    `<p class="isle__line">${esc(casa.linea)}</p><p class="isle__coord" aria-hidden="true">${coordIn('3°27′ N · 76°32′ O', LG)}</p></div></li>`
  return `<ol class="isles" data-isles>${items}${home}</ol>`
}

/** Approved public work: readable, indexable scope, with live links and no invented ROI. */
export function evidenceHtml(root:string,lang:Lang='es'):string {
  const O=loadObras(root,lang)
  const labels={es:['Alcance de los proyectos','Conoce qué se diseñó y desarrolló en cada proyecto. Los enlaces permiten explorar su presencia pública. No representan cifras de retorno comercial.','Ver sitio del proyecto'],en:['Project scope','Explore what was designed and developed in each project. Links show the public-facing work, not commercial return figures.','View project site'],zh:['项目范围','了解每个项目的设计与开发内容。链接展示公开项目，并不代表商业回报数据。','查看项目网站']}[lang]
  const items=O.islas.filter(o=>o.aprobado==='si'&&o.vivo&&o.url.startsWith('https://')&&o.ficha).map(o=>'<li><h4>'+esc(o.nombre)+'</h4><p>'+esc(o.tipo)+'</p><p>'+esc(o.ficha)+'</p><a href="'+esc(o.url)+'" target="_blank" rel="noopener noreferrer">'+labels[2]+' <span aria-hidden="true">↗︎</span></a></li>').join('')
  return '<details class="project-evidence"><summary>'+labels[0]+' <span aria-hidden="true">+</span></summary><p>'+labels[1]+'</p><ul>'+items+'</ul></details>'
}
