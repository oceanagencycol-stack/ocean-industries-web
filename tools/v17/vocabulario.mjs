#!/usr/bin/env node
/**
 * Recorta el vocabulario oficial de schema.org a los tipos que usa la web, para que `qa/schema.test.mjs` pueda revisar los
 * datos estructurados sin internet. Solo se corre al sumar un tipo o al subir de versión:
 *   curl -o /tmp/s.jsonld https://raw.githubusercontent.com/schemaorg/schemaorg/main/data/releases/30.0/schemaorg-current-https.jsonld
 *   node tools/v17/vocabulario.mjs /tmp/s.jsonld 30.0
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const [, , origen, version] = process.argv
const TIPOS = ['Organization', 'Person', 'Brand', 'WebSite', 'WebPage', 'AboutPage', 'CollectionPage', 'FAQPage', 'Question', 'Answer', 'BreadcrumbList', 'ListItem', 'ItemList', 'Service', 'Offer', 'OfferCatalog', 'ServiceChannel', 'ContactPoint', 'PostalAddress', 'BusinessAudience', 'City', 'State', 'Country', 'ImageObject', 'AudioObject', 'Article', 'CreativeWork']
const G = JSON.parse(readFileSync(origen, 'utf8'))['@graph']
const corto = (x) => (typeof x === 'string' ? x : x['@id']).replace('schema:', '')
const lista = (x) => (x === undefined ? [] : [x].flat().map(corto))
const por = new Map(G.map((n) => [corto(n), n]))
const madres = (t, v = new Set()) => {
  for (const m of lista(por.get(t)?.['rdfs:subClassOf'])) if (!v.has(m)) v.add(m), madres(m, v)
  return v
}
const tipos = {}
for (const t of TIPOS) {
  if (!por.has(t)) throw new Error(`schema.org ${version} no tiene ${t}`)
  tipos[t] = [...madres(t)].filter((x) => por.has(x))
}
const usados = new Set([...TIPOS, ...Object.values(tipos).flat()])
const props = {}
for (const n of G) {
  if (![n['@type']].flat().includes('rdf:Property') || n['schema:supersededBy']) continue
  const en = lista(n['schema:domainIncludes']).filter((x) => usados.has(x))
  if (en.length) props[corto(n)] = [en, lista(n['schema:rangeIncludes'])]
}
const out = resolve(dirname(fileURLToPath(import.meta.url)), '../../qa/schema-org.json')
writeFileSync(out, JSON.stringify({ version, tipos, props }) + '\n')
console.log(`${Object.keys(tipos).length} tipos, ${Object.keys(props).length} propiedades → ${out}`)
