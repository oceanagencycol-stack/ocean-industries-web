/**
 * Qué frases están grabadas en cada idioma (`public/v17/gadget/voz/<idioma>/<clave>.mp3`). Las que no estén las dice la voz del
 * equipo de la persona. Hoy no hay ninguna grabada; cada una se anota aquí después de oírla.
 */
import type { Idioma } from './numeros.ts'
import type { Voz } from './textos.ts'

export const VOCES_GRABADAS: Partial<Record<Idioma, readonly Voz[]>> = {}
