// Las páginas de producto de 2027 (clínicas, hoteles e inmobiliarias): cada botón dice de qué sector viene la persona, la demo se pide o
// se abre según esté publicada, y el formulario lleva sector, producto y palabra. Corre en cada build.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DEMOS, EMBUDO, IDENTIDAD } from '../content/paginas/demos.mjs'
import { PAGINAS } from '../content/paginas/index.mjs'
import { pagina } from '../tools/v18/pagina.mjs'
import { enlacesDe } from '../tools/v21/enlaces.mjs'

const read = (p) => readFileSync(p, 'utf8')
const DE_PRODUCTO = PAGINAS.filter((p) => IDENTIDAD[p.market])
const PRUEBA = { clinicas: 'https://demo.example/agenda', hoteles: 'https://demo.example/huesped?sala=web', inmobiliarias: 'https://demo.example/comprador' }
const VER = { clinicas: ['Ver demo de agenda', 'See the calendar demo'], hoteles: ['Probar la reserva', 'Try the booking'], inmobiliarias: ['Explorar el proyecto', 'Explore the project'] }
const limpio = (h) => h.replace(/&amp;/g, '&')
/** todos los enlaces de una página: [href, atributos, texto] */
const enlaces = (h) => [...h.matchAll(/<a\b([^>]*?)\shref="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => [limpio(m[2]), m[1] + m[3], m[4].replace(/<svg[\s\S]*?<\/svg>|<[^>]+>/g, '').trim()])
/** la página armada como la arma tools/v17/seo.mjs, con las direcciones que se le den */
const armar = (p, demos) => pagina(p, { obra: () => null, productos: [], ruta: [['/', 'Inicio'], [`/${p.slug}`, p.name]], ld: {}, alternates: '', langNav: '', topics: [], nombre: (s) => s, actualizado: '2026-12-29', demos })

test('La lista de demos tiene un lugar por sector, con una dirección segura o nada', () => {
  assert.deepEqual(Object.keys(DEMOS), Object.keys(IDENTIDAD))
  for (const [k, u] of Object.entries(DEMOS)) assert.ok(u === null || new URL(u).protocol === 'https:', k)
  assert.deepEqual(Object.values(IDENTIDAD).map((x) => x.origen), ['AGENDA', 'HOTEL', 'PROYECTO'])
})

test('Sin demo publicada, el botón la pide por WhatsApp con la palabra adelante; publicada, la abre con origen e idioma', () => {
  for (const [m, yo] of Object.entries(IDENTIDAD))
    for (const [i, l] of ['es', 'en'].entries()) {
      const no = enlacesDe(m, l, {}), si = enlacesDe(m, l, PRUEBA)
      assert.equal(no.demo.texto, ['Pedir la demostración', 'Request the demo'][i])
      assert.ok(new URL(no.demo.href).searchParams.get('text').startsWith(`${yo.origen}. H`), `${m} ${l}`)
      const u = new URL(si.demo.href), antes = new URL(PRUEBA[m])
      assert.equal(si.demo.texto, VER[m][i])
      assert.equal(u.origin + u.pathname, antes.origin + antes.pathname)
      assert.deepEqual([u.searchParams.get('origen'), u.searchParams.get('idioma')], [yo.origen, l])
      for (const [k, v] of antes.searchParams) assert.equal(u.searchParams.get(k), v, 'conserva lo que ya traía la dirección')
      assert.notEqual(no.demo.href, no.hablar.href, 'pedir la demo y hablar son dos mensajes distintos')
    }
  assert.throws(() => enlacesDe('hoteles', 'es', { hoteles: 'http://demo.example' }), /https/)
  assert.equal(enlacesDe('contratistas', 'es'), null)
})

test('En la página, cada WhatsApp, cada agenda y cada correo empieza por la palabra de su sector', () => {
  assert.ok(DE_PRODUCTO.length >= 2)
  for (const p of DE_PRODUCTO) {
    const h = read(`${p.slug}.html`), yo = IDENTIDAD[p.market]
    assert.match(h, new RegExp(`<html lang="${p.lang}" data-pagina="sector" data-sector="${yo.sector}" data-producto="${yo.producto}" data-origen="${yo.origen}">`), p.slug)
    let n = 0
    for (const [href, , texto] of enlaces(h)) {
      const q = href.startsWith('https://wa.me/') ? 'text' : href.startsWith('https://cal.com/') ? 'notes' : href.startsWith('mailto:') ? 'subject' : ''
      if (!q) continue
      n++
      assert.match(new URL(href).searchParams.get(q) || '', new RegExp(`^${yo.origen}[.:] `), `${p.slug}: «${texto}» → ${href}`)
    }
    assert.ok(n >= 8, `${p.slug}: solo ${n} enlaces de contacto`)
    // el formulario: la persona escribe lo suyo y la página pone de dónde viene, también si no hay JavaScript
    assert.match(h, new RegExp(`<form class="ln-form"[^>]*>\\s*<input type="hidden" name="notes" value="${yo.origen}\\. `), p.slug)
  }
})

test('El botón principal de cada página cambia solo al poner la dirección, y la demo no se confunde con un contacto', () => {
  for (const p of DE_PRODUCTO) {
    const i = p.lang === 'es' ? 0 : 1, yo = IDENTIDAD[p.market]
    const botones = (h) => enlaces(h).filter(([, a]) => /class="btn btn--llana"/.test(a))
    const sin = botones(armar(p, {})), con = botones(armar(p, PRUEBA))
    assert.ok(sin.length >= 1 && sin.length === con.length, p.slug)
    for (const [href, a, t] of sin) {
      assert.equal(t, ['Pedir la demostración', 'Request the demo'][i], p.slug)
      assert.ok(href.startsWith('https://wa.me/') && /data-motivo="demo"/.test(a) && !/data-demo/.test(a), p.slug)
    }
    for (const [href, a, t] of con) {
      assert.equal(t, VER[p.market][i], p.slug)
      assert.ok(href.startsWith(PRUEBA[p.market].split('?')[0]) && href.includes(`origen=${yo.origen}`) && href.includes(`idioma=${p.lang}`), href)
      assert.match(a, /target="_blank" rel="noopener nofollow" data-demo$/, p.slug)
    }
    const hablar = enlaces(armar(p, PRUEBA)).find(([, , t]) => t === ['Hablar con OCEAN', 'Talk to OCEAN'][i])
    assert.ok(hablar && !hablar[0].includes('demo.example'), `${p.slug}: quien cotiza no va a la demo`)
  }
})

test('Los cinco pasos que se miden son distintos y ninguno de la demo cuenta como solicitud', () => {
  const v = Object.values(EMBUDO)
  assert.equal(new Set(v).size, 5)
  const medir = read('src/v18/medir.ts'), enviar = read('src/v18/enviar.ts'), interna = read('src/v18/interna.ts')
  assert.ok(medir.includes(`track('${EMBUDO.visita}'`) && medir.includes(`track('${EMBUDO.demo}'`) && enviar.includes(`track('${EMBUDO.solicitud}'`))
  // los otros dos no salen de la web: los manda la demo y el calendario o el CRM
  for (const k of ['completada', 'reunion']) for (const f of [medir, enviar, interna]) assert.ok(!f.includes(`'${EMBUDO[k]}'`), k)
})
