/**
 * Las medidas de la foto de cada trabajo (public/v17/trabajo): 1200, 900 y 640 de ancho. La de 900 es la que pide la mayoría de los
 * teléfonos y las columnas medias del computador; sin ella bajaban la de 1200, casi el doble de peso.
 *   node tools/v19/clips/foto.mjs                    → la de 900 de todos los trabajos publicados, desde la de 1200
 *   node tools/v19/clips/foto.mjs arango cuadro.jpg  → las tres medidas de uno, desde una captura de 1440 × 900 o más
 */
import sharp from 'sharp'
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const dir = resolve(ROOT, 'public/v17/trabajo')
const hacer = (de, id, w) => sharp(de).resize(w, Math.round(w * 0.625), { fit: 'cover', position: 'top', kernel: 'lanczos3' }).webp({ quality: w > 900 ? 82 : 80, effort: 6, smartSubsample: true }).toFile(resolve(dir, `${id}${w === 1200 ? '' : `-${w}`}.webp`))
const [, , id, foto] = process.argv
if (id && foto) for (const w of [1200, 900, 640]) console.log(id, w, (await hacer(foto, id, w)).size)
else
  for (const o of JSON.parse(readFileSync(resolve(ROOT, 'content/v17/obras.json'), 'utf8')).islas.filter((o) => o.aprobado === 'si' && o.img)) {
    const grande = resolve(dir, `${o.img}.webp`)
    if (existsSync(grande)) console.log(o.img, 900, (await hacer(readFileSync(grande), o.img, 900)).size)
  }
