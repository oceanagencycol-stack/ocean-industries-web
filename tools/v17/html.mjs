/**
 * OCEAN v17 · el contexto de cada página y las utilidades de texto del generador. Dueño: P0.
 *
 * Todo el texto visible sale de content/v17/*.mjs (formato en la cabecera de content/v17/sitio.mjs). Las funciones de
 * página y de sección reciben `ctx` y devuelven HTML (texto). Nadie escribe texto visible a mano en el HTML.
 *
 * ── Firmas ────────────────────────────────────────────────────────────────────────────────────────────────────────
 *   await cargarContenido()                     → { [modulo]: { es, en } }  (todos los content/v17/*.mjs salvo sitio)
 *   crearCtx({ idioma, pagina, vivo, contenido }) → ctx
 *
 *   ctx.idioma      'es' | 'en'
 *   ctx.otro        el otro idioma
 *   ctx.pagina      'home' | 'frontdesk' | 'businessos' | 'lab' | 'pagos' | 'privacidad' | '404'
 *   ctx.ruta        ruta de esta página en este idioma ('/', '/en/lab'…); null en la 404
 *   ctx.alterna     ruta de esta página en el otro idioma (en /privacidad, '/privacidad#en' o '/privacidad')
 *   ctx.sitio       el módulo content/v17/sitio.mjs entero (PRODUCTO, CONTACTO, AGENDA, RUTAS, MEDIOS…)
 *   ctx.vivo        true si el build tiene OCEAN_DEMO_VIVO=1 (la demo en vivo solo se pinta si además el escenario
 *                   tiene agente en sitio.DEMO_EN_VIVO)
 *   ctx.base        dominio canónico sin barra final (SITE_URL del entorno o de sitio.mjs)
 *
 *   ctx.t(modulo, 'ruta.a.la.clave', vars?)     texto listo para el HTML: marcadores reemplazados, *acento* →
 *                                               <em class="ac">…</em>, el resto escapado. Si AGENDA.minutos tiene
 *                                               valor y existe la clave «…Min», usa esa; si es null y piden «…Min»,
 *                                               usa la clave sin «Min». Clave inexistente → error de build.
 *   ctx.plano(modulo, 'clave', vars?)           igual, sin acento (los * se quitan): para <title>, alt, aria-label…
 *   ctx.raw(modulo, 'clave')                    el valor crudo (listas, objetos) del idioma de la página.
 *   ctx.fmt(texto, vars?)                       procesa un texto suelto (p. ej. un elemento de una lista de raw()).
 *   ctx.fmtPlano(texto, vars?)                  ídem, sin acento.
 *   ctx.esc(texto)                              escapa &<>"' (para atributos y texto).
 *   ctx.enlace(pagina, idioma?)                 ruta de otra página ('/recepcionista-ia', '/en'…).
 *   ctx.abs(ruta)                               URL absoluta con ctx.base.
 *   ctx.icono(nombre, clase?)                   <svg class="i i--nombre"><use href="#i-nombre"/></svg> del sprite
 *                                               (flecha, play, pausa, microfono, whatsapp, menu, cerrar).
 *   ctx.conIdioma(idioma)                       un ctx igual en otro idioma (para bloques bilingües: privacidad, 404).
 *
 * Marcadores que reemplaza t(): {frontdesk} {businessos} {gadget} {gadgetModelo} {growth} {lab} {usTelTxt}
 * {whatsappTxt} {año} {min}, más los que lleguen en `vars`. Los que no conoce ({tel}, {seg}, {empresa}…) quedan
 * tal cual: los llena el navegador.
 */
import { readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as sitio from '../../content/v17/sitio.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const CONTENIDO = join(ROOT, 'content/v17')

/** Escapa para texto y atributos. */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

/** Todos los módulos de contenido (salvo sitio.mjs, que son constantes). Con `fresco`, sin caché de módulos. */
export async function cargarContenido({ fresco = false } = {}) {
  const out = {}
  const sello = fresco ? `?t=${Date.now()}` : ''
  for (const f of readdirSync(CONTENIDO).filter((f) => f.endsWith('.mjs') && f !== 'sitio.mjs').sort()) {
    const mod = await import(pathToFileURL(join(CONTENIDO, f)).href + sello)
    out[f.slice(0, -4)] = mod.default
  }
  return out
}

/** Valores fijos de los marcadores. */
function marcadores() {
  const { PRODUCTO, CONTACTO, AGENDA } = sitio
  return {
    ...PRODUCTO,
    usTelTxt: CONTACTO.usTelTxt,
    whatsappTxt: CONTACTO.whatsappTxt,
    año: String(new Date().getFullYear()),
    min: AGENDA.minutos == null ? '{min}' : String(AGENDA.minutos),
  }
}

function reemplazar(texto, vars) {
  const m = { ...marcadores(), ...(vars ?? {}) }
  // dos pasadas: un nombre de producto puede venir dentro de otro marcador ({lab} dentro de un título)
  let out = String(texto)
  for (let i = 0; i < 2; i++) out = out.replace(/\{([\wñ]+)\}/g, (all, k) => (k in m ? String(m[k]) : all))
  return out
}

/** Texto → HTML: marcadores, escape y acento. */
export function fmt(texto, vars) {
  return esc(reemplazar(texto, vars)).replace(/\*([^*]+)\*/g, '<em class="ac">$1</em>')
}

/** Texto → atributo o texto plano: marcadores, escape, sin acento. */
export function fmtPlano(texto, vars) {
  return esc(reemplazar(texto, vars).replace(/\*([^*]+)\*/g, '$1'))
}

function buscar(obj, ruta) {
  let v = obj
  for (const k of ruta.split('.')) {
    if (v == null || typeof v !== 'object' || !(k in v)) return undefined
    v = v[k]
  }
  return v
}

/** Ruta de una página en un idioma. */
export function enlace(pagina, idioma) {
  const r = sitio.RUTAS[pagina]
  if (!r) throw new Error(`[v17] página sin ruta: ${pagina}`)
  return r[idioma]
}

export function crearCtx({ idioma, pagina, vivo = false, contenido }) {
  if (!sitio.IDIOMAS.includes(idioma)) throw new Error(`[v17] idioma desconocido: ${idioma}`)
  const otro = idioma === 'es' ? 'en' : 'es'
  const base = (process.env.SITE_URL || sitio.SITE_URL).replace(/\/$/, '')
  const ruta = pagina === '404' ? null : enlace(pagina, idioma)
  let alterna
  if (pagina === '404') alterna = enlace('home', otro)
  else if (pagina === 'privacidad') alterna = idioma === 'es' ? '/privacidad#en' : '/privacidad'
  else alterna = enlace(pagina, otro)

  /** Busca una clave; aplica la regla de las variantes «…Min». */
  const valor = (modulo, clave) => {
    const mod = contenido[modulo]
    if (!mod) throw new Error(`[v17] módulo de contenido inexistente: ${modulo}`)
    const dic = mod[idioma]
    if (!dic) throw new Error(`[v17] ${modulo}.mjs no tiene idioma ${idioma}`)
    let k = clave
    if (sitio.AGENDA.minutos != null && !k.endsWith('Min') && buscar(dic, k + 'Min') !== undefined) k += 'Min'
    if (sitio.AGENDA.minutos == null && k.endsWith('Min')) k = k.slice(0, -3)
    const v = buscar(dic, k)
    if (v === undefined) throw new Error(`[v17] falta la clave ${modulo}.${idioma}.${k}`)
    return v
  }

  const ctx = {
    idioma,
    otro,
    pagina,
    ruta,
    alterna,
    sitio,
    vivo,
    base,
    esc,
    fmt,
    fmtPlano,
    t: (modulo, clave, vars) => fmt(valor(modulo, clave), vars),
    plano: (modulo, clave, vars) => fmtPlano(valor(modulo, clave), vars),
    raw: (modulo, clave) => valor(modulo, clave),
    enlace: (p, i = idioma) => enlace(p, i),
    abs: (r) => base + (r === '/' ? '/' : r),
    icono: (nombre, clase = '') =>
      `<svg class="i i--${nombre}${clase ? ' ' + clase : ''}" aria-hidden="true" focusable="false"><use href="#i-${nombre}"/></svg>`,
    conIdioma: (i) => crearCtx({ idioma: i, pagina, vivo, contenido }),
  }
  return ctx
}
