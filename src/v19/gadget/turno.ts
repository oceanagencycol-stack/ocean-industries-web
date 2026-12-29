/**
 * ¿Ya terminó de hablar? Es lo que más se nota en una conversación: si se corta antes, la persona se queda con la frase a medias; si
 * se espera de más, parece que no oyó. Se decide con lo que hay: cuánto lleva callada, si lo que dijo ya es una orden completa
 * (`pausa`, en sistema.ts) y qué tan probable ve el servicio que haya terminado.
 *
 * No toca el micrófono ni la red: recibe tiempos y textos, y por eso se prueba sola.
 */
export type Paso = 'sigue' | 'fin' | 'nada'
export interface Oigo {
  /** ahora, en milisegundos */
  t: number
  /** desde cuándo está abierto */
  abrio: number
  texto: string
  /** cuándo llegaron las últimas palabras nuevas, y la primera */
  palabras: number
  primera: number
  /** cuándo se oyó por última vez una voz en el micrófono, y cuánto ha sonado en total */
  voz: number
  sono: number
  /** cuánto silencio pide esa frase */
  pausa: number
  /** de 0 a 1, qué tan terminado lo ve el servicio (si lo dice) */
  seguro?: number
}
/** sin oír nada, lo que se espera: un poco más si algo está sonando y todavía no llegan las palabras */
const CALLADA = 7000
const SUENA = 10_000
/** desde la primera palabra, lo más que dura una orden: con ruido de fondo podría no acabar nunca */
const LARGA = 40_000

export function turno(o: Oigo): Paso {
  if (!o.texto) {
    const suena = o.sono > 500 && o.t - o.voz < 2500
    return o.t - o.abrio > (suena ? SUENA : CALLADA) ? 'nada' : 'sigue'
  }
  if (o.t - o.primera > LARGA) return 'fin'
  // el servicio está casi seguro y la frase tiene sentido: no se le hace esperar
  const espera = o.seguro !== undefined && o.seguro > 0.85 && o.pausa < 1500 ? Math.min(o.pausa, 420) : o.pausa
  // El micrófono sabe antes que el texto cuándo se calló: las palabras llegan medio segundo tarde. Con la orden completa y una voz que
  // se oye bien, se cuenta ese silencio y basta con que las palabras hayan dejado de cambiar. Si no, manda lo último que pasó
  const seOye = o.pausa < 1500 && o.sono > 400 && o.palabras - o.voz < 900
  if (seOye ? o.t - o.voz >= espera * 0.75 && o.t - o.palabras >= Math.min(espera, 380) : o.t - Math.max(o.palabras, o.voz) >= espera) return 'fin'
  // con ruido parejo (un ventilador, la calle) parece que siguiera hablando, pero ya no llegan palabras
  return o.t - o.palabras >= Math.max(1700, o.pausa + 900) ? 'fin' : 'sigue'
}
