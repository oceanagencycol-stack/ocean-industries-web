/**
 * Lo que la portada arma en el build desde sus datos: las llamadas de Faro (content/v20/llamadas.json + sus tiempos) y la
 * tira de proyectos (content/v17/obras.json, solo los aprobados). Todo sale como HTML de verdad: se lee sin JavaScript.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadObras, type Lang } from '../../pilotos/c/build/obras'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const min = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const ico = (n: string) => `<svg class="ico" aria-hidden="true" focusable="false"><use href="#i-${n}" /></svg>`
const leer = (root: string, p: string) => JSON.parse(readFileSync(resolve(root, p), 'utf8'))

interface Tiempos { lang: string; duration: number; audio: string; lines: { who: 'ai' | 'caller'; start: number; end: number; text: string }[]; cues: { t: number }[] }
interface Texto { n: string; d: string; l: string; pasos: [string, string][] }

export function llamadasHtml(root: string, lang: Lang): string {
  const D = leer(root, 'content/v20/llamadas.json') as { orden: Record<Lang, string[]>; ui: Record<Lang, Record<string, string>>; llamadas: Record<string, Record<Lang, Texto>> }
  const u = D.ui[lang]
  const zh: string[] = lang === 'zh' ? leer(root, 'content/v17/i18n/llamada-zh.json').lines : []
  const lista = D.orden[lang].map((id, i) => {
    const T = leer(root, `content/v17/tiempos/${id}.json`) as Tiempos
    const x = D.llamadas[id][lang]
    const sub = lang === 'zh' && id === 'cartagena-hotel'
    const l = !sub && T.lang.slice(0, 2) !== lang ? ` lang="${T.lang.slice(0, 2)}"` : ''
    const lineas = T.lines
      .map((q, k) => `<li data-quien="${q.who}" data-t="${q.start}" data-f="${q.end}"><b>${esc(u[q.who])}</b><p${l}>${esc(sub ? zh[k] : q.text)}</p></li>`)
      .join('')
    const pasos = x.pasos.map(([a, b], k) => `<li data-t="${T.cues[k].t}"><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')
    return (
      `<li class="llam${i ? '' : ' es'}" data-llam="${id}" data-dur="${T.duration}" data-audio="/v17/demo/${T.audio}" data-n="${esc(x.n)}" data-d="${esc(x.d)}">` +
      `<button type="button" class="llam__b" aria-pressed="${i === 0}"><span><b>${esc(x.n)}</b><small>${esc(x.d)}. ${esc(x.l)}</small></span><i>${min(T.duration)}</i></button>` +
      `<noscript><audio controls preload="none" src="/v17/demo/${T.audio}"></audio></noscript>` +
      `<ol class="pasos">${pasos}</ol>` +
      `<details class="guion"><summary>${esc(u.leer)}</summary><ol>${lineas}</ol></details></li>`
    )
  })
  const p = D.llamadas[D.orden[lang][0]][lang]
  const dur = (leer(root, `content/v17/tiempos/${D.orden[lang][0]}.json`) as Tiempos).duration
  return (
    `<div class="faro__cuerpo" data-faro data-oir="${esc(u.oir)}" data-pausa="${esc(u.pausa)}" data-de="${esc(u.de)}" data-error="${esc(u.error)}">` +
    `<div class="oir"><canvas data-mar aria-hidden="true"></canvas><p class="oir__d" data-o-d>${esc(p.d)}</p><p class="oir__n" data-o-n>${esc(p.n)}</p><p class="oir__l" data-o-l aria-hidden="true"></p>` +
    `<div class="oir__pie"><button type="button" class="oir__b" data-o-b><span class="oculto" data-o-t>${esc(u.oir)}</span>${ico('play')}${ico('pausa')}</button>` +
    `<input type="range" min="0" max="${dur}" step="0.1" value="0" aria-label="${esc(u.avance)}" data-o-r /><span class="oir__t" data-o-s>0:00 / ${min(dur)}</span></div><p class="oir__e" data-o-e role="status"></p></div>` +
    `<ol class="llams" aria-label="${esc(u.lista)}">${lista.join('')}</ol></div>`
  )
}

const VER = { es: ['Visitar', 'Cómo se hizo', 'Portada de', '/proyectos'], en: ['Visit', 'How it was made', 'Home page of', '/projects'], zh: ['访问', '制作过程', '网站首页：', '/projects'] }

export function tiraHtml(root: string, lang: Lang): string {
  const [visitar, como, portada, ruta] = VER[lang]
  const items = loadObras(root, lang)
    .islas.filter((o) => o.aprobado === 'si' && o.img && o.vivo)
    .map(
      (o) =>
        `<li class="pieza"><a class="pieza__f" href="${esc(o.url)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="/v17/trabajo/${o.img}.webp" srcset="/v17/trabajo/${o.img}-640.webp 640w, /v17/trabajo/${o.img}.webp 1200w" sizes="(max-width: 760px) 84vw, 52vw" width="1200" height="750" alt="${esc(portada)} ${esc(o.dominio)}" loading="lazy" decoding="async" draggable="false" /></a>` +
        `<div class="pieza__t"><h3>${esc(o.nombre)}</h3><p>${esc(o.tipo)}</p><p class="pieza__a"><a class="enlace" href="${esc(o.url)}" target="_blank" rel="noopener">${visitar} <span class="oculto">${esc(o.nombre)}</span> ${ico('fuera')}</a><a class="enlace" href="${ruta}#${o.id}">${como}<span class="oculto"> ${esc(o.nombre)}</span></a></p></div></li>`,
    )
    .join('')
  return `<ol class="tira__l">${items}</ol>`
}
