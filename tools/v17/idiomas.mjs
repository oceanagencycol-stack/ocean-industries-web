#!/usr/bin/env node
/**
 * v17 · idiomas: genera en.html (/en) y zh.html (/zh) desde index.html (español, la fuente; / en producción).
 *   node tools/v17/idiomas.mjs        (corre solo antes de cada build: ver package.json)
 * Reemplaza nodos de texto y atributos completos (aria-label, placeholder, alt, content, title, value) con el
 * diccionario content/v17/i18n/pagina.json, traduce los mensajes de WhatsApp de los enlaces, marca el idioma y el
 * selector, y en chino deja el hueco de WeChat. Falla si queda texto en español sin traducir.
 * No se editan a mano los archivos generados.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PAGINAS } from '../../content/paginas/index.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const src = readFileSync(resolve(ROOT, 'index.html'), 'utf8')
const dict = JSON.parse(readFileSync(resolve(ROOT, 'content/v17/i18n/pagina.json'), 'utf8'))
const LANGS = { en: { html: 'en', og: 'en_US' }, zh: { html: 'zh-Hans', og: 'zh_CN' } }
// palabras que se quedan igual en cualquier idioma (nombres propios, marcas, lugares)
const KEEP = /^(Naidikó|Jordan Aragón|Álvaro Arroyo|Ángel Díaz|Laura Méndez|Bogotá|Medellín|Juan Manuel|Cuero Bravo|ÁD|Juan Diego Valencia|Hotel Bahía Azul|Distribuidora Ceiba|Frío Andino|Posada Los Almendros|Techos del Sur|Grupo Mangle|v0\.0\.\d|OCEAN.*|OG-001)$/

const PARES = [['/privacidad', '/privacy'], ...PAGINAS.filter((p) => p.lang === 'es').flatMap((p) => PAGINAS.filter((x) => x.market === p.market && x.lang === 'en').map((x) => [`/${p.slug}`, `/${x.slug}`]))]

let fail = 0
for (const [lang, meta] of Object.entries(LANGS)) {
  const D = dict[lang]
  // lo que solo existe en español (la página de Cali) no se enlaza desde los otros idiomas
  let h = src.replace(/<(li|a)\b[^>]*\sdata-solo="es"[^>]*>[\s\S]*?<\/\1>\s*/g, '')
  if (lang === 'zh') {
    // en chino el primer canal es el correo (WhatsApp, Cal.com y Google están bloqueados en China continental):
    // la barra y la intro escriben un correo; los «o escríbenos» del LAB también. La reserva sigue a un toque en el dock.
    const MAIL = 'mailto:oceanagencycol@gmail.com?subject=OCEAN'
    h = h.replace(/(<a class="(?:nav__cta|intro__cta|mn__cta)") href="https:\/\/cal\.com[^"]*" target="_blank" rel="noopener"( data-contact>)Reservar cita</g, `$1 href="${MAIL}"$2Escríbenos por correo<`)
    h = h.replace(/<a href="https:\/\/wa\.me\/[^"]*" target="_blank" rel="noopener" data-wa data-contact>o escríbenos<\/a>/g, `<a href="${MAIL}" data-contact>o escríbenos por correo</a>`)
  }
  const miss = new Set()
  // nodos de texto completos
  h = h.replace(/>([^<>]+)</g, (m, txt) => {
    const k = txt.trim()
    if (!k) return m
    if (D[k] !== undefined) return '>' + txt.replace(k, D[k]) + '<'
    if (/[áéíóúñ¿¡]/i.test(k) && !KEEP.test(k) && !/^[\s{}()<>=;:.,'"`$\w-]*$/.test(k)) miss.add(k)
    return m
  })
  // atributos completos
  h = h.replace(/\b(aria-label|placeholder|alt|content|title|value)="([^"]+)"/g, (m, a, v) => (D[v] !== undefined ? `${a}="${D[v]}"` : m))
  // mensajes de WhatsApp
  h = h.replace(/(wa\.me\/\d+\?text=)([^"&]+)/g, (m, pre, enc) => {
    const k = decodeURIComponent(enc)
    return D[k] ? pre + encodeURIComponent(D[k]) : m
  })
  // las páginas internas existen en español e inglés: en inglés y en chino se enlaza la versión en inglés
  for (const [es, en] of PARES) h = h.replaceAll(`href="${es}"`, `href="${en}"`)
  // el teléfono y el portátil de la portada muestran su pantalla en inglés fuera del español
  h = h.replace(/(\/v17\/fotos\/(?:telefono|portatil)-3d)-es-/g, '$1-en-')
  // idioma, canónico y selector
  h = h.replace('<html lang="es">', `<html lang="${meta.html}">`)
  // canónico y og:url de cada idioma
  h = h.replace('<link rel="canonical" href="__SITE_URL__/" />', `<link rel="canonical" href="__SITE_URL__/${lang}" />`)
  h = h.replace('<meta property="og:url" content="__SITE_URL__/" />', `<meta property="og:url" content="__SITE_URL__/${lang}" />`)
  h = h.replaceAll(' aria-current="true">ES</a>', '>ES</a>')
  h = h.replaceAll(`data-lang="${lang}">`, `data-lang="${lang}" aria-current="true">`)
  if (!h.includes(`<meta property="og:locale" content="${meta.og}" />`)) throw new Error(`[idiomas] ${lang}: falta og:locale ${meta.og}`)
  if (lang === 'zh') {
    // «El equipo / de OCEAN.» se dice al revés en chino: OCEAN / 团队。
    const eq = /(<h2 id="team-h"[^>]*>\s*<span class="ln"><span>)团队(<\/span><\/span>\s*<span class="ln"><span><em>)OCEAN。/
    if (!eq.test(h)) throw new Error('[idiomas] zh: cambió el titular del equipo')
    h = h.replace(eq, '$1OCEAN$2团队。')
    h = h.replace(
      '<!--CONTACTO_ZH-->',
      '<!-- WECHAT: pendiente de Juan (WhatsApp, Cal.com y Google están bloqueados en China continental) -->\n' +
        '            <p class="lead__cn" data-wechat>邮箱（首选）：<a href="mailto:oceanagencycol@gmail.com?subject=OCEAN" data-contact>oceanagencycol@gmail.com</a>　·　微信：微信号即将公布</p>',
    )
  }
  h = '<!-- generado por tools/v17/idiomas.mjs desde index.html: no editar a mano -->\n' + h
  if (miss.size) {
    fail++
    console.error(`[idiomas] ${lang}: ${miss.size} textos sin traducir:\n  ` + [...miss].join('\n  '))
  }
  const out = resolve(ROOT, `${lang}.html`)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, h)
  console.log(`[idiomas] ${lang}.html`)
}
if (fail) process.exit(1)
