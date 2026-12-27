// Lo que se sumó para buscadores y asistentes de IA (24-dic-2026): el índice de soluciones, los proyectos, la guía, Cali,
// las fechas por contenido, el mapa del sitio y el aviso a los buscadores.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GUIA, PAGINAS, porSlug, PROYECTOS, SECTORES, SOLUCIONES, validar, variantes } from '../content/paginas/index.mjs'
import { cambios, leerMapa } from '../tools/indexnow.mjs'
import { huella } from '../tools/v17/fechas.mjs'

const read = (p) => readFileSync(p, 'utf8')
const SITE = 'https://www.oceanindustries.com.co'
const mapa = read('public/sitemap.xml')
const publicas = PAGINAS.filter((p) => !p.noindex)

test('El contenido cumple sus reglas y ninguna descripción se repite', () => {
  assert.doesNotThrow(() => validar())
  for (const k of ['title', 'description', 'h1', 'lede']) assert.equal(new Set(PAGINAS.map((p) => p[k])).size, PAGINAS.length, k)
  // la primera frase responde: dice quién lo hace o de qué se trata
  for (const p of publicas) assert.match(p.lede, /OCEAN|agente de IA|AI agent/, p.slug)
})

test('El índice lleva a las cuatro soluciones y a cada ciudad de su idioma', () => {
  for (const p of SOLUCIONES) {
    const h = read(p.slug + '.html')
    for (const x of publicas.filter((x) => x.lang === p.lang && !x.about && !x.proyectos && !x.guia_ && !x.indice)) assert.ok(h.includes(`href="/${x.slug}"`), `${p.slug} → ${x.slug}`)
  }
})

test('Los proyectos: solo aprobados, cada uno con lo que se puede comprobar', () => {
  const si = JSON.parse(read('content/v17/obras.json')).islas.filter((o) => o.aprobado === 'si' && o.vivo)
  for (const p of PROYECTOS) {
    assert.deepEqual(p.casos.map((c) => c.id).sort(), si.map((o) => o.id).sort(), `${p.slug}: están todos los aprobados y ninguno más`)
    const h = read(p.slug + '.html')
    for (const o of si) assert.ok(h.includes(`href="${o.url}"`) && h.includes(`id="${o.id}"`), `${p.slug}: ${o.id}`)
    for (const c of p.casos) assert.ok(c.hecho.length >= 3 && c.comprobar, `${p.slug}: ${c.id}`)
  }
})

test('Por tipo de negocio: cada página habla de un solo público, se llega desde la portada y el pie, y el mensaje trae su palabra', () => {
  // la palabra con que el equipo y Valeria reconocen el caso (oferta 2027)
  const palabra = { 'clinicas-esteticas': 'AGENDA', contratistas: 'LOCAL', 'seguimiento-cotizaciones': 'SEGUIMIENTO', 'software-empresarial': 'PROCESO', empresas: 'PROCESO' }
  for (const [slug, k] of Object.entries(palabra)) assert.match(read(slug + '.html'), new RegExp(`wa\\.me/\\d+\\?text=${k}\\.`), slug)
  assert.equal(SECTORES.length, 8)
  for (const p of SECTORES) {
    const h = read(p.slug + '.html'), ld = JSON.parse(h.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph']
    assert.equal(ld.find((x) => x['@type'] === 'Service').audience.audienceType, p.publico, p.slug)
    assert.equal(variantes(p).length, 2, `${p.slug}: español e inglés`)
    assert.ok(p.saber.length >= 3 && p.faq.length >= 7, p.slug)
    // las pantallas de ejemplo dicen que lo son
    for (const [, alt] of h.matchAll(/<img src="\/v17\/sectores\/[^>]*alt="([^"]+)"/g)) assert.match(alt, /ejemplo|[Ss]ample/, p.slug)
    const portada = read(p.lang === 'es' ? 'index.html' : 'en.html')
    assert.ok(portada.split(`href="/${p.slug}"`).length >= 3, `${p.slug}: en la portada y en su pie`)
    const otras = publicas.filter((x) => x.lang === p.lang && x !== p).map((x) => read(x.slug + '.html'))
    for (const [i, x] of otras.entries()) assert.ok(x.includes(`href="/${p.slug}"`), `${i} → ${p.slug}`)
    // y dentro del texto de las páginas que hablan de lo mismo, no solo en el pie
    assert.ok([portada, ...otras].filter((x) => x.match(/<main[\s\S]*<\/main>/)[0].includes(`href="/${p.slug}"`)).length >= 3, `${p.slug}: poco enlazada`)
  }
})

test('En el pie, el canal y su número no salen pegados: el enlace es flexible y se come el espacio', () => {
  for (const [f, sel] of [['src/v18/pulido.css', '.pc .foot .foot__col a {'], ['src/v18/interna.css', '.ln-foot__cols a {']]) {
    const regla = read(f).split(sel)[1].split('}')[0]
    assert.match(regla, /display: inline-flex/); assert.match(regla, /flex-wrap: wrap/); assert.match(regla, /gap: 0 0\.35em/, f)
  }
})

test('La guía: 24 pruebas en los dos idiomas, cada una con su casilla y su etiqueta', () => {
  for (const p of GUIA) {
    const h = read(p.slug + '.html')
    for (let n = 1; n <= 24; n++) assert.ok(h.includes(`id="p-${n}"`) && h.includes(`for="p-${n}"`), `${p.slug}: ${n}`)
    assert.ok(!h.includes('id="p-25"'), p.slug)
  }
  assert.deepEqual(GUIA[0].grupos.map(([, x]) => x.length), GUIA[1].grupos.map(([, x]) => x.length))
})

test('Las fechas salen del contenido: la huella coincide y el mapa del sitio dice la misma', () => {
  const F = JSON.parse(read('content/paginas/fechas.json'))
  const enMapa = leerMapa(mapa)
  for (const p of PAGINAS) {
    if (!process.env.VERCEL) assert.equal(F[p.slug]?.huella, huella(p), `${p.slug}: corre «npm run paginas» y sube fechas.json`)
    if (!p.noindex && !process.env.VERCEL) assert.equal(enMapa.get(`${SITE}/${p.slug}`), F[p.slug].actualizado, p.slug)
  }
  assert.equal(enMapa.size, publicas.length + 5)
})

test('Los idiomas: los pares se señalan con x-default en inglés; Cali existe solo en español y no se ofrece en inglés', () => {
  for (const p of publicas) {
    const h = read(p.slug + '.html'), v = variantes(p)
    if (v.length === 2) {
      assert.ok(h.includes(`hreflang="x-default" href="${SITE}/${v.find((x) => x.lang === 'en').slug}"`), p.slug)
      for (const x of v) assert.ok(h.includes(`hreflang="${x.lang}" href="${SITE}/${x.slug}"`), p.slug)
    } else assert.doesNotMatch(h, /<link rel="alternate"/, p.slug)
  }
  assert.equal(variantes(porSlug('cali')).length, 1)
  assert.match(read('index.html'), /href="\/cali"/)
  for (const f of ['en.html', 'zh.html', ...PAGINAS.filter((p) => p.lang === 'en').map((p) => p.slug + '.html')]) assert.doesNotMatch(read(f), /href="\/cali"/, f)
  // quien lee en chino o en inglés llega a las páginas en inglés, no a las de español
  for (const f of ['en.html', 'zh.html']) for (const p of PAGINAS.filter((x) => x.lang === 'es')) assert.ok(!read(f).includes(`href="/${p.slug}"`), `${f} → ${p.slug}`)
})

test('Los archivos en texto traen todas las páginas públicas y ninguna más', () => {
  const corto = read('public/llms.txt'), largo = read('public/llms-full.txt')
  for (const p of publicas) {
    assert.ok(corto.includes(`(${SITE}/${p.slug})`), p.slug)
    assert.ok(largo.includes(p.lede) && largo.includes(p.faq[0][1]), p.slug)
  }
  for (const f of [corto, largo]) assert.doesNotMatch(f, /washington-dc|<em>|undefined|\[object/)
})

test('El aviso a los buscadores manda lo nuevo, lo cambiado y lo retirado, no todo', () => {
  const hoy = Date.parse('2027-02-10T12:00:00Z')
  const antes = new Map([['a', '2027-01-01'], ['b', '2027-01-01'], ['c', '2027-01-01']])
  const ahora = new Map([['a', '2027-01-01'], ['b', '2027-01-20'], ['d', '2027-01-20'], ['e', '2027-02-10']])
  assert.deepEqual(cambios(ahora, antes, hoy), ['b', 'd', 'e', 'c'])
  assert.deepEqual(cambios(antes, antes, hoy), [])
})
