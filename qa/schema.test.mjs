// Los datos estructurados de cada página contra el vocabulario oficial de schema.org (qa/schema-org.json): tipos que
// existen, propiedades que ese tipo admite y valores del tipo que toca. Y que digan lo mismo que se ve en la página.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PAGINAS } from '../content/paginas/index.mjs'

const V = JSON.parse(readFileSync('qa/schema-org.json', 'utf8'))
const PLANOS = new Set(['Text', 'URL', 'Date', 'DateTime', 'Number', 'Integer', 'Boolean', 'Duration', 'Language', 'CssSelectorType', 'XPathType', 'PronounceableText'])
// escritos así en las guías de Google: medidas de imagen como número y cada paso de la ruta como dirección
const COMO_GOOGLE = new Set(['ImageObject.width', 'ImageObject.height', 'ListItem.item'])
const leer = (slug) => readFileSync(`${slug}.html`, 'utf8')
const grafoDe = (h) => JSON.parse(h.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph']
const linaje = (t) => new Set([t, ...(V.tipos[t] || [])])

/** recorre un grafo y devuelve lo que no cuadra con el vocabulario */
export function errores(grafo) {
  const mal = []
  const porId = new Map()
  const juntar = (n) => {
    if (Array.isArray(n)) return n.forEach(juntar)
    if (!n || typeof n !== 'object') return
    if (n['@id'] && n['@type']) porId.set(n['@id'], n['@type'])
    Object.values(n).forEach(juntar)
  }
  juntar(grafo)
  const revisar = (n, donde) => {
    const t = n['@type']
    if (!V.tipos[t]) return mal.push(`${donde}: tipo ${t}`)
    const mios = linaje(t)
    for (const [k, v] of Object.entries(n)) {
      if (k.startsWith('@')) continue
      const p = V.props[k]
      if (!p) {
        mal.push(`${donde}: no existe ${t}.${k}`)
        continue
      }
      if (!p[0].some((d) => mios.has(d))) mal.push(`${donde}: ${t} no admite ${k}`)
      for (const x of [v].flat()) {
        if (x === undefined || x === null || x === '') mal.push(`${donde}: ${t}.${k} vacío`)
        else if (typeof x !== 'object') {
          if (!p[1].some((r) => PLANOS.has(r)) && !COMO_GOOGLE.has(`${t}.${k}`)) mal.push(`${donde}: ${t}.${k} no admite texto`)
        } else {
          const tipo = x['@type'] || porId.get(x['@id'])
          if (!tipo) mal.push(`${donde}: ${t}.${k} apunta a ${x['@id']}, que no está en la página`)
          else if (![...linaje(tipo)].some((d) => p[1].includes(d)) && !p[1].includes('Thing')) mal.push(`${donde}: ${t}.${k} no admite ${tipo}`)
          if (x['@type']) revisar(x, `${donde} › ${k}`)
        }
      }
    }
  }
  grafo.forEach((n, i) => revisar(n, n['@type'] || String(i)))
  return mal
}

test('Cada dato estructurado existe en schema.org y va donde corresponde', () => {
  for (const f of [...PAGINAS.map((p) => p.slug), 'privacidad', 'privacy']) assert.deepEqual(errores(grafoDe(leer(f))), [], f)
})

test('La revisión encuentra lo que está mal', () => {
  assert.equal(errores([{ '@type': 'Inventado' }]).length, 1)
  assert.equal(errores([{ '@type': 'Person', inventada: 'x' }]).length, 1)
  assert.equal(errores([{ '@type': 'Person', acceptedAnswer: 'x' }]).length, 2)
  assert.equal(errores([{ '@type': 'WebPage', mainEntity: { '@id': '#nadie' } }]).length, 1)
})

test('Los datos dicen lo que se ve: ruta, preguntas, llamada, fechas y una sola organización', () => {
  const fechas = JSON.parse(readFileSync('content/paginas/fechas.json', 'utf8'))
  const texto = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()
  for (const p of PAGINAS) {
    const h = leer(p.slug), g = grafoDe(h), de = (t) => g.filter((n) => n['@type'] === t)
    assert.equal(de('Organization').length, 1, p.slug)
    const ruta = de('BreadcrumbList')[0].itemListElement
    assert.deepEqual(ruta.map((x) => x.position), ruta.map((_, i) => i + 1), p.slug)
    const visible = [...h.match(/<nav class="ln-migas"[\s\S]*?<\/nav>/)[0].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => texto(m[1]))
    assert.deepEqual(ruta.map((x) => x.name), visible, `${p.slug}: la ruta`)
    if (p.noindex) continue
    assert.deepEqual(de('FAQPage')[0].mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), [...h.matchAll(/<details[^>]*><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].map((m) => [texto(m[1]), texto(m[2])]), `${p.slug}: las preguntas`)
    const pag = g.find((n) => n['@id'].endsWith('#page'))
    assert.equal(pag.dateModified, fechas[p.slug].actualizado, p.slug)
    assert.ok(pag.datePublished <= pag.dateModified, `${p.slug}: se publicó después de cambiar`)
    assert.ok(g.some((n) => n['@id'] === pag.mainEntity['@id']), `${p.slug}: de qué trata`)
    for (const a of de('AudioObject')) for (const l of a.transcript.split('\n')) assert.ok(texto(h).includes(l.slice(l.indexOf(': ') + 2)), `${p.slug}: la transcripción se lee`)
  }
})
