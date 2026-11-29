// v9 · El globo: puntos de tierra sobre una esfera (Fibonacci) recortados con world-atlas 110m.
// Escribe public/v9/globo.bin: Float32 [lat, lon] por punto. Se corre una vez: node tools/globo/puntos.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { feature } from 'topojson-client'
import { geoContains } from 'd3-geo'
const topo = JSON.parse(readFileSync(new URL('../../node_modules/world-atlas/land-110m.json', import.meta.url)))
const land = feature(topo, topo.objects.land)
const N = 26000
const out = []
const g = Math.PI * (3 - Math.sqrt(5))
for (let i = 0; i < N; i++) {
  const y = 1 - (i / (N - 1)) * 2
  const r = Math.sqrt(1 - y * y)
  const th = g * i
  const lat = (Math.asin(y) * 180) / Math.PI
  const lon = ((Math.atan2(Math.sin(th) * r, Math.cos(th) * r) * 180) / Math.PI)
  if (geoContains(land, [lon, lat])) out.push(lat, lon)
}
mkdirSync(new URL('../../public/v9/', import.meta.url), { recursive: true })
writeFileSync(new URL('../../public/v9/globo.bin', import.meta.url), Buffer.from(new Float32Array(out).buffer))
console.log('puntos de tierra', out.length / 2, 'bytes', out.length * 4)
