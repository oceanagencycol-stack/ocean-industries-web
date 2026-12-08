/**
 * El archipiélago de luces (/trabajo): los datos geográficos del mundo 3D.
 *
 *   node tools/america/datos.mjs
 *
 * Fuentes (dominio público / libres):
 *   - Luces nocturnas y relieve: NASA (Earth at Night / Blue Marble topografía), copias servidas por el repo
 *     github.com/vasturiano/three-globe (example/img). Se bajan a tools/america/fuentes/ si no están.
 *   - Costas: Natural Earth vía el paquete world-atlas (land-50m para el continente, land-10m para los detalles).
 *
 * Salida en public/america/ (todo en gris de un canal, WebP):
 *   luces.webp   luces de las ciudades, recorte de América (equirectangular, REGION)
 *   relieve.webp altura del terreno, mismo recorte, a la misma resolución
 *   tierra.webp  máscara tierra/agua (land-50m), mismo recorte, el doble de resolución
 *   det-<id>.webp máscara fina (land-10m) de cada zona de detalle (DETALLES)
 *   carta.json   contorno simplificado de América para el minimapa (land-110m, en la misma proyección)
 * y escribe src/trabajo/geo.ts con las cajas (REGION y DETALLES) para que el shader y la página usen las mismas.
 */
import { mkdir, readFile, writeFile, access } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { feature } from 'topojson-client'
import { geoEquirectangular, geoPath } from 'd3-geo'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const SRC = join(ROOT, 'tools', 'america', 'fuentes')
const OUT = join(ROOT, 'public', 'america')

/** El recorte de América: [oeste, sur, este, norte] en grados. Va hasta +20° para que el borde de África y Europa
 *  tenga luces cuando se ve desde la órbita. */
const REGION = [-170, -60, 20, 80]
/** Zonas de detalle (costa fina): el Pacífico colombiano y el sur de Florida. */
const DETALLES = [
  { id: 'pacifico', box: [-79.4, 1.4, -75.4, 5.2], px: 1024 },
  { id: 'miami', box: [-80.9, 25.15, -79.9, 26.15], px: 1024 },
]

const FUENTES = {
  'earth-night.jpg': 'https://raw.githubusercontent.com/vasturiano/three-globe/master/example/img/earth-night.jpg',
  'earth-topology.png': 'https://raw.githubusercontent.com/vasturiano/three-globe/master/example/img/earth-topology.png',
}

async function existe(p) {
  try {
    await access(p)
    return true
  } catch {
    return false
  }
}

async function fuente(nombre) {
  const p = join(SRC, nombre)
  if (!(await existe(p))) {
    const r = await fetch(FUENTES[nombre])
    if (!r.ok) throw new Error(`no se pudo bajar ${nombre}: ${r.status}`)
    await mkdir(SRC, { recursive: true })
    await writeFile(p, Buffer.from(await r.arrayBuffer()))
    console.log('bajado', nombre)
  }
  return p
}

/** Recorta un mapa equirectangular del mundo entero a la caja [w,s,e,n] y lo lleva a (ancho × alto). */
async function recorte(file, box, ancho, alto) {
  const meta = await sharp(file).metadata()
  const W = meta.width
  const H = meta.height
  const [w, s, e, n] = box
  const left = Math.round(((w + 180) / 360) * W)
  const right = Math.round(((e + 180) / 360) * W)
  const top = Math.round(((90 - n) / 180) * H)
  const bottom = Math.round(((90 - s) / 180) * H)
  return sharp(file)
    .extract({ left, top, width: right - left, height: bottom - top })
    .greyscale()
    .resize(ancho, alto, { kernel: 'lanczos3' })
}

/** Rasteriza tierra (blanco) sobre agua (negro) en la caja, con proyección equirectangular exacta. */
async function mascara(topoFile, box, ancho, alto, recortar = true) {
  const topo = JSON.parse(await readFile(topoFile, 'utf8'))
  const land = feature(topo, topo.objects.land)
  const [w, s, e, n] = box
  // equirectangular: x = lon, y = −lat (escala en grados → píxeles)
  const kx = ancho / (e - w)
  const ky = alto / (n - s)
  const proj = geoEquirectangular().scale(180 / Math.PI).translate([0, 0])
  if (recortar)
    proj.clipExtent([
      [w - 1, -n - 1],
      [e + 1, -s + 1],
    ])
  const path = geoPath(proj)
  let d
  if (recortar) d = path(land)
  else {
    // solo los polígonos que tocan la caja (librsvg se enreda con la Antártida a esta escala)
    const polys = (land.geometry?.coordinates ?? land.features.flatMap((f) => f.geometry.coordinates)).map((c) => ({
      type: 'Polygon',
      coordinates: c,
    }))
    d = polys
      .filter((g) => {
        const [[x0, y0], [x1, y1]] = path.bounds(g)
        return x1 > w - 0.5 && x0 < e + 0.5 && y1 > -n - 0.5 && y0 < -s + 0.5 && x1 - x0 < 300
      })
      .map((g) => path(g))
      .join('')
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">
<rect width="100%" height="100%" fill="#000"/>
<g transform="scale(${kx} ${ky}) translate(${-w} ${n})"><path d="${d}" fill="#fff"/></g></svg>`
  return sharp(Buffer.from(svg), { limitInputPixels: false }).greyscale()
}

/** Contorno de América para el minimapa: land-110m en la proyección de la región, simplificado a 0,1 px. */
async function carta(topoFile, box, ancho) {
  const topo = JSON.parse(await readFile(topoFile, 'utf8'))
  const land = feature(topo, topo.objects.land)
  const [w, s, e, n] = box
  const alto = Math.round((ancho * (n - s)) / (e - w))
  const proj = geoEquirectangular()
    .scale(((ancho / (e - w)) * 180) / Math.PI)
    .translate([(-w * ancho) / (e - w), (n * alto) / (n - s)])
    .clipExtent([
      [0, 0],
      [ancho, alto],
    ])
  const path = geoPath(proj).digits(1)
  return { w: ancho, h: alto, box, d: path(land) }
}

await mkdir(OUT, { recursive: true })
const night = await fuente('earth-night.jpg')
const topo = await fuente('earth-topology.png')
const atlas = join(ROOT, 'node_modules', 'world-atlas')

const [w, s, e, n] = REGION
// las luces mandan la resolución: 4096 px por 360°
const LW = Math.round(((e - w) / 360) * 4096)
const LH = Math.round(((n - s) / 180) * 2048)
{
  // la foto nocturna trae el terreno tenue de fondo (y el Sahara claro): se quita con un pasa-altos que solo promedia
  // tierra con tierra (desenfoque enmascarado), para que la costa no deje un halo; quedan las luces
  const raw = (img) => img.toColourspace('b-w').raw().toBuffer()
  const gris = (buf) => sharp(buf, { raw: { width: LW, height: LH, channels: 1 } })
  const base = await raw(await recorte(night, REGION, LW, LH))
  const m = await raw((await mascara(join(atlas, 'land-50m.json'), REGION, LW, LH)).resize(LW, LH))
  const vm = Buffer.alloc(LW * LH)
  for (let i = 0; i < vm.length; i++) vm[i] = (base[i] * m[i]) / 255
  const bv = await raw(gris(vm).blur(8))
  const bm = await raw(gris(m).blur(8))
  const out = Buffer.alloc(LW * LH)
  for (let i = 0; i < out.length; i++) {
    if (m[i] < 128) continue
    const fondo = bm[i] > 8 ? (bv[i] * 255) / bm[i] : base[i]
    out[i] = Math.max(0, Math.min(255, (base[i] - fondo - 4) * 3.4))
  }
  await gris(out).webp({ quality: 80 }).toFile(join(OUT, 'luces.webp'))
}
await (await recorte(topo, REGION, LW, LH)).blur(0.8).webp({ quality: 88 }).toFile(join(OUT, 'relieve.webp'))
await (await mascara(join(atlas, 'land-50m.json'), REGION, LW * 2, LH * 2)).webp({ quality: 82 }).toFile(join(OUT, 'tierra.webp'))
for (const z of DETALLES) {
  const [a, b, c, d] = z.box
  const alto = Math.round((z.px * (d - b)) / ((c - a) * Math.cos((((b + d) / 2) * Math.PI) / 180)))
  await (await mascara(join(atlas, 'land-10m.json'), z.box, z.px, alto, false)).webp({ quality: 85 }).toFile(join(OUT, `det-${z.id}.webp`))
}
const c = await carta(join(atlas, 'land-110m.json'), [-130, -58, -30, 62], 240)
await writeFile(join(OUT, 'carta.json'), JSON.stringify(c))

const ts = `/** Generado por tools/america/datos.mjs — no editar a mano. Cajas [oeste, sur, este, norte] en grados. */
export const REGION = ${JSON.stringify(REGION)} as const
export const DETALLES = ${JSON.stringify(DETALLES.map(({ id, box }) => ({ id, box })))} as const
/** el minimapa: contorno de América (land-110m) en su caja, equirectangular */
export const CARTA = { w: ${c.w}, h: ${c.h}, box: ${JSON.stringify(c.box)} } as const
`
await writeFile(join(ROOT, 'src', 'trabajo', 'geo.ts'), ts)
console.log('listo:', { luces: [LW, LH], tierra: [LW * 2, LH * 2] })
