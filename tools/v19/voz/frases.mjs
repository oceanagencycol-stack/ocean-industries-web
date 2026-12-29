/**
 * Qué frases del Ocean Gadget van grabadas: `node tools/v19/voz/frases.mjs [es|en|zh] [--faltan]` las escribe en JSON.
 *
 * Son las que no llevan datos de la persona (todas las de `voz` y `otras`, y las respuestas de siempre) más lo que contesta a las
 * frases de ejemplo que la página ofrece, que son las que casi todo el mundo prueba. Lo demás lo dice la voz en vivo si está
 * encendida; si no, la frase general de `voz`. Cómo se graban: `docs/v19/NOTAS.md`, «Séptima parte».
 */
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { huella, paraLeer } from '../../../src/v19/gadget/leer.ts'
import { crearSistema } from '../../../src/v19/gadget/sistema.ts'
import { TEXTOS } from '../../../src/v19/gadget/textos.ts'

const HORA = new Date(2026, 11, 29, 10, 5).getTime()
/** con la fecha o la hora adentro cambian cada día: no sirve grabarlas */
/** …y lo que falta de un temporizador cambia cada segundo */
const CON_FECHA = /^Faltan|left\.$|^还剩|\d:\d\d|enero|diciembre|january|december|月|星期|lunes|martes|miércoles|jueves|viernes|sábado|domingo|(?:mon|tues|wednes|thurs|fri|satur|sun)day/i

export function frases(lang) {
  const T = TEXTOS[lang], salen = new Map()
  const mete = (texto, voz = '') => {
    const dicho = paraLeer(texto, lang)
    if (dicho && dicho.length < 220 && !salen.has(huella(dicho))) salen.set(huella(dicho), { id: huella(dicho), voz, dicho })
  }
  for (const [k, t] of Object.entries(T.voz)) mete(t, k)
  for (const [k, xs] of Object.entries(T.otras)) for (const t of xs) mete(t, k)
  // las que no están en `voz` pero siempre son iguales
  for (const t of [T.yaEn, T.sinReloj, T.precioUno, T.aQueHora, T.notaP(''), T.pasadas(1), T.pasadas(2), T.dictaP]) mete(t)
  for (const c of Object.values(T.clases)) mete(T.borroTodas(c)), mete(T.borreTodas(c))
  for (const s of [60, 120, 180, 300, 600, 900, 1200, 1500, 1800, 2700, 3600]) mete(T.va(T.lapso(s)))
  for (const s of [60, 120, 300, 600]) mete(T.sume(T.lapso(s)))
  for (const n of [1, 2, 3]) for (const f of [T.nTar, T.nCit, T.nCot]) mete(T.tienes(f(n)))
  // lo que se ofrece para probar, y lo que contesta a cada cosa
  const charla = (...dice) => {
    for (const enCasa of [true, false]) {
      const S = crearSistema({ lang, ahora: () => HORA, oye: () => true, enCasa })
      for (const d of dice) {
        const r = d[0] === '>' ? S.tocar(d.slice(1)) : S.decir(d)
        if (r?.texto && !r.calla && !CON_FECHA.test(r.texto)) mete(r.texto, r.voz)
      }
    }
  }
  const g = T.sugiere
  charla(g.inicio[0], '>si')
  for (const x of g.cotizacion) charla(g.inicio[0], x, '>si')
  charla(g.inicio[0], ...g.cotizacion, '>si')
  charla(g.renglones[1], '>si')
  charla(g.lista[0], g.inicio[3])
  charla(g.inicio[2], ...g.tiempo)
  for (const x of g.cuanto) charla(g.inicio[2], x)
  return [...salen.values()]
}
export const donde = (lang, id) => fileURLToPath(new URL(`../../../public/v19/voz/${lang}/${id}.mp3`, import.meta.url))

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cuales = process.argv.slice(2).filter((x) => /^(?:es|en|zh)$/.test(x))
  const faltan = process.argv.includes('--faltan')
  const sale = Object.fromEntries((cuales.length ? cuales : ['es', 'en', 'zh']).map((l) => [l, frases(l).filter((f) => !faltan || !existsSync(donde(l, f.id)))]))
  console.log(JSON.stringify(sale, null, 1))
}
