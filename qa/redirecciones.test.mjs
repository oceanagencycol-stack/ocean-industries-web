// Las direcciones que el sitio publicó alguna vez (Google todavía muestra varias) llegan, en un solo salto, a su página
// equivalente. Corre en cada build (package.json → prebuild). Si se retira una página publicada, se agrega aquí.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { grafo } from '../tools/v17/entidad.mjs'

const read = (p) => readFileSync(p, 'utf8')
const SITE = 'https://www.oceanindustries.com.co'
const TODAS = JSON.parse(read('vercel.json')).redirects
/** las que dependen de la dirección; la del dominio técnico (has: host) va aparte */
const redirects = TODAS.filter((r) => !r.has)
const sitemap = read('public/sitemap.xml')
/** la primera regla que calza, en orden, como en Vercel */
const ir = (path) => redirects.find((r) => new RegExp('^' + r.source.replace(/\/:\w+\*$/, '(?:/.*)?').replace(/:\w+/g, '[^/]+') + '$').test(path))
const archivo = (path) => (path === '/' ? 'index.html' : path.slice(1) + '.html')

const ANTIGUAS = {
  '/servicios/agentes-de-ia': '/agentes-ia',
  '/servicios/desarrollo-de-software-a-la-medida': '/software-empresarial',
  '/servicios/automatizacion-de-procesos': '/software-empresarial',
  '/servicios/desarrollo-web': '/desarrollo-web',
  '/servicios/contenido-y-pauta': '/marketing-crecimiento',
  '/servicios': '/soluciones',
  '/servicios/cualquiera': '/soluciones',
  '/trabajo': '/proyectos',
  '/portafolio': '/proyectos',
  '/portfolio': '/projects',
  '/services': '/solutions',
}

test('Cada página antigua redirige con 301 a su equivalente', () => {
  for (const [vieja, nueva] of Object.entries(ANTIGUAS)) {
    const r = ir(vieja)
    assert.ok(r, `${vieja} no redirige`)
    assert.equal(r.destination, nueva, vieja)
    assert.equal(r.statusCode, 301, vieja)
  }
})

test('/estetica es el enlace corto de /clinicas-esteticas: 308, en un salto, y no compite en el buscador', () => {
  const r = ir('/estetica')
  assert.equal(r.destination, '/clinicas-esteticas')
  assert.equal(r.permanent, true, 'permanent es un 308 en Vercel')
  assert.equal(r.statusCode, undefined)
  assert.ok(!existsSync('estetica.html') && !sitemap.includes(`${SITE}/estetica<`))
})

test('El dominio técnico de Vercel lleva al oficial con la misma ruta, y solo ese dominio', () => {
  const [r, ...otras] = TODAS.filter((x) => x.has)
  assert.equal(otras.length, 0)
  assert.deepEqual(r.has, [{ type: 'host', value: 'ocean-industries-web.vercel.app' }])
  assert.equal(r.destination, SITE + '/:path*')
  assert.equal(TODAS[0], r)
})

test('Los destinos existen, son indexables, están en el sitemap y no encadenan otra redirección', () => {
  for (const { source, destination } of redirects) {
    const [path, id] = destination.split('#')
    assert.ok(existsSync(archivo(path)), `${source} → ${destination}: no existe`)
    assert.equal(ir(path), undefined, `${source} → ${destination}: cadena de redirecciones`)
    const html = read(archivo(path))
    assert.doesNotMatch(html, /name="robots" content="noindex/, destination)
    assert.ok(sitemap.includes(`<loc>${SITE}${path}</loc>`), `${destination}: fuera del sitemap`)
    if (id) for (const f of ['index.html', 'en.html', 'zh.html']) assert.equal(read(f).split(`id="${id}"`).length, 2, `${f}: #${id}`)
  }
})

test('Ninguna URL del sitemap redirige y la regla general de /servicios va de última', () => {
  for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) assert.equal(ir(loc.replace(SITE, '') || '/'), undefined, loc)
  const orden = redirects.map((r) => r.source).filter((s) => s.startsWith('/servicios'))
  assert.equal(orden.at(-1), '/servicios/:slug*')
})

test('Desarrollo web: par en español e inglés, enlazado desde la home y con trabajos aprobados', () => {
  const aprobados = JSON.parse(read('content/v17/obras.json')).islas.filter((o) => o.aprobado === 'si').map((o) => o.url)
  for (const [slug, home] of [['desarrollo-web', 'index.html'], ['web-development', 'en.html']]) {
    const h = read(slug + '.html')
    assert.equal((h.match(/<h1>/g) || []).length, 1)
    for (const par of ['desarrollo-web', 'web-development']) assert.ok(h.includes(`href="${SITE}/${par}"`), `${slug}: hreflang ${par}`)
    assert.ok(read(home).includes(`href="/${slug}"`), `${home} → /${slug}`)
    const obras = [...h.matchAll(/<li class="ln-work">.*?<a href="([^"]+)"/g)].map((m) => m[1])
    assert.equal(obras.length, 3)
    for (const u of obras) assert.ok(aprobados.includes(u), `${u} sin aprobar`)
    assert.doesNotMatch(h, /48 horas|48 hours/)
  }
})

test('Año de fundación 2020: en los datos de todas las páginas, en los archivos para IA y a la vista', () => {
  for (const lang of ['es', 'en', 'zh']) assert.equal(grafo({ lang })['@graph'][0].foundingDate, '2020')
  for (const slug of ['cartagena', 'cartagena-en', 'miami', 'miami-es', 'agentes-ia', 'ai-agents', 'software-empresarial', 'business-software', 'desarrollo-web', 'web-development', 'marketing-crecimiento', 'growth-marketing']) {
    const h = read(slug + '.html')
    const org = JSON.parse(h.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'].find((x) => x['@type'] === 'Organization')
    assert.equal(org.foundingDate, '2020', slug)
    assert.match(h, /(Fundada en|Founded in) 2020/, slug)
  }
  assert.match(read('index.html'), /Fundada en 2020/)
  assert.match(read('en.html'), /Founded in 2020/)
  assert.match(read('zh.html'), /创立于 2020 年/)
  for (const f of ['public/llms.txt', 'public/llms-full.txt']) assert.match(read(f), /Founded: 2020/)
})
