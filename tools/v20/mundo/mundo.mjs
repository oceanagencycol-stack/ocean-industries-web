import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { geoOrthographic, geoPath, geoInterpolate } from 'd3-geo'
import { feature } from 'topojson-client'
const require = createRequire(import.meta.url)
const cities = require('all-the-cities')
const land = JSON.parse(readFileSync('node_modules/world-atlas/land-50m.json','utf8'))
const L = feature(land, land.objects.land)
const [,, W, H, R, CX, CY, LAT, LON, out] = process.argv.map((v,i)=>i>1&&i<9?+v:v)
const P = geoOrthographic().scale(R).translate([CX, CY]).rotate([-LON, -LAT]).clipAngle(90).precision(.2)
const path = geoPath(P).digits(1)
const D = Math.PI/180
const vis = (lon,lat)=>{const c=Math.sin(LAT*D)*Math.sin(lat*D)+Math.cos(LAT*D)*Math.cos(lat*D)*Math.cos((lon-LON)*D);return c}
const pts=[]
for(const c of cities){const [lon,lat]=c.loc.coordinates;const z=vis(lon,lat);if(z<=.02)continue;const [x,y]=P([lon,lat]);if(x<-20||y<-20||x>W+20||y>H+20)continue;pts.push([+x.toFixed(1),+y.toFixed(1),c.population||500,+z.toFixed(2)])}
pts.sort((a,b)=>a[2]-b[2])
const ciu={cali:[-76.532,3.4516],cartagena:[-75.514,10.391],miami:[-80.1918,25.7617]}
const C=Object.fromEntries(Object.entries(ciu).map(([k,v])=>[k,P(v)]))
// arcos: se levantan sobre la superficie
const arco=(a,b,alto)=>{const f=geoInterpolate(a,b);const o=[];for(let i=0;i<=60;i++){const t=i/60,[lon,lat]=f(t);const p=P([lon,lat]);const h=1+alto*Math.sin(Math.PI*t);o.push([CX+(p[0]-CX)*h,CY+(p[1]-CY)*h - Math.sin(Math.PI*t)*alto*R*.12])}return o}
writeFileSync(out,JSON.stringify({W,H,R,CX,CY,d:path(L),pts,C,arcos:[]}))
console.log(pts.length,C,Object.fromEntries(Object.entries(C).map(([k,[x,y]])=>[k,[(x/W*100).toFixed(1)+'%',(y/H*100).toFixed(1)+'%']])))
