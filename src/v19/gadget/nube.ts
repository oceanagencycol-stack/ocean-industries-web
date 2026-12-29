/**
 * La voz en vivo: lo que va y viene de `/api/voz`. Está encendida cuando el sitio se armó con ella (`tools/v19/voz/viva.mjs`); si no, el gadget
 * habla con sus grabaciones y oye con el navegador, y nada de esto se llega a pedir.
 *
 * Si falla estando encendida, no se insiste: a la segunda se deja quieta un rato, y si se acabó el cupo, por el resto de la visita.
 */
import type { Idioma } from './numeros.ts'

declare const __VOZ_EN_VIVO__: boolean
/** en la máquina de quien prueba no hay servicio: está apagada, y con `?viva` se enciende para que la prueba lo imite */
const AQUI = typeof location !== 'undefined' && location.hostname === 'localhost'
const PUESTA = AQUI ? new URLSearchParams(location.search).has('viva') : typeof __VOZ_EN_VIVO__ !== 'undefined' && __VOZ_EN_VIVO__
const DESCANSO = 120_000

let fallas = 0
let hasta = 0
export const nube = {
  /** ¿se puede contar con ella ahora? */
  get si(): boolean {
    return PUESTA && performance.now() >= hasta && navigator.onLine !== false
  },
  /** ya no vuelve en esta visita */
  get apagada(): boolean {
    return !PUESTA || hasta === Infinity
  },
  /** el sitio la tiene, aunque en este momento no responda: es lo que dice la nota de privacidad */
  puesta: PUESTA,
  bien() {
    fallas = 0
  },
  mal(estado = 0) {
    fallas++
    // 429: se acabó el cupo de esta persona o del día · 503: está apagada
    if (estado === 429 || estado === 503) hasta = Infinity
    else if (fallas > 1) hasta = performance.now() + DESCANSO
  },
}

async function pide(cuerpo: Record<string, unknown>, señal: AbortSignal): Promise<Response | null> {
  try {
    const r = await fetch('/api/voz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: señal })
    if (r.ok) return nube.bien(), r
    nube.mal(r.status)
  } catch {
    // si la persona siguió con otra cosa no es una falla del servicio
    if (señal.reason !== 'otra cosa') nube.mal()
  }
  return null
}

/** el audio de una frase, mientras se va generando. `null` si no se pudo */
export const pideVoz = (texto: string, lang: Idioma, señal: AbortSignal) => pide({ que: 'di', lang, texto }, señal)

/** permiso de un solo uso para mandar la voz a que la pasen a texto */
export async function pideFicha(lang: Idioma, largo: boolean): Promise<{ ficha: string; modelo: string } | null> {
  const r = await pide({ que: 'oye', lang, ...(largo ? { largo } : {}) }, AbortSignal.timeout(6000))
  const d = await r?.json().catch(() => null)
  return typeof d?.ficha === 'string' && typeof d?.modelo === 'string' ? d : null
}
