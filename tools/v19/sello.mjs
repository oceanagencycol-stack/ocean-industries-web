/**
 * El sello de una imagen o un clip: ocho letras de su contenido al final de la dirección (`?v=…`). Lo de /v17 se guarda una semana
 * en el navegador de cada quien; sin sello, quien ya visitó la web seguiría viendo la captura vieja de un trabajo o de una
 * demostración que cambió. Con él, cada versión tiene su propia dirección y lo que no cambia sigue guardado.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const PUBLICO = resolve(dirname(fileURLToPath(import.meta.url)), '../../public')
const memoria = new Map()
/** el sello solo; falla si el archivo no existe (así una captura que falta se nota al construir, no en la web) */
export function selloDe(ruta) {
  if (!memoria.has(ruta)) memoria.set(ruta, createHash('sha256').update(readFileSync(resolve(PUBLICO, `.${ruta}`))).digest('hex').slice(0, 8))
  return memoria.get(ruta)
}
/** la dirección con su sello */
export const sello = (ruta) => `${ruta}?v=${selloDe(ruta)}`
