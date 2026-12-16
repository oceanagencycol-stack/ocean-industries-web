// Las páginas de solución y la de la empresa: contenido propio, trabajos aprobados y la entidad sin ambigüedad.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { EXTRA, EMPRESA } from '../content/v17/soluciones.mjs'

const read = (p) => readFileSync(p, 'utf8')
const SITE = 'https://www.oceanindustries.com.co'
const texto = (h) => h.match(/<main[\s\S]*<\/main>/)[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const grafoDe = (h) => JSON.parse(h.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph']
const PAGINAS = [...Object.keys(EXTRA), ...EMPRESA.map((r) => r.slug)]

test('Cada solución explica cómo se trabaja, con cuerpo suficiente y las preguntas visibles iguales a las del FAQPage', () => {
  for (const slug of PAGINAS) {
    const h = read(slug + '.html')
    assert.equal((h.match(/<h1>/g) || []).length, 1, slug)
    if (EXTRA[slug]) assert.equal((h.match(/<ol class="ln-grid ln-steps">[\s\S]*?<\/ol>/)[0].match(/<li>/g) || []).length, 4, slug)
    if (EXTRA[slug]) assert.ok(texto(h).split(' ').length > 380, `${slug}: ${texto(h).split(' ').length} palabras`)
    const faq = grafoDe(h).find((x) => x['@type'] === 'FAQPage').mainEntity.map((q) => q.name)
    assert.equal(new Set(faq).size, faq.length, `${slug}: preguntas repetidas`)
    assert.equal((h.match(/<summary>/g) || []).length, faq.length, slug)
  }
})

test('Solo trabajos aprobados y en línea; sin precios, plazos ni resultados prometidos', () => {
  const aprobados = JSON.parse(read('content/v17/obras.json')).islas.filter((o) => o.aprobado === 'si' && o.vivo).map((o) => o.url)
  for (const slug of PAGINAS) {
    const h = read(slug + '.html')
    for (const [, u] of h.matchAll(/<li class="ln-work">(?:(?!<\/li>).)*<a href="(https:[^"]+)"/g)) assert.ok(aprobados.includes(u), `${slug}: ${u}`)
    assert.doesNotMatch(texto(h), /48 horas|48 hours|USD|COP|\$\s?\d|\d+\s?%/, slug)
  }
})

test('La empresa: par ES/EN como AboutPage, enlazada desde las tres portadas y cada solución', () => {
  for (const r of EMPRESA) {
    const h = read(r.slug + '.html'), g = grafoDe(h)
    assert.ok(g.some((x) => x['@type'] === 'AboutPage') && !g.some((x) => x['@type'] === 'Service'), r.slug)
    for (const o of EMPRESA) assert.ok(h.includes(`hreflang="${o.lang}" href="${SITE}/${o.slug}"`), r.slug)
    assert.ok(read('public/sitemap.xml').includes(`<loc>${SITE}/${r.slug}</loc>`))
  }
  for (const [f, a] of [['index.html', 'sobre-ocean'], ['en.html', 'about-ocean'], ['zh.html', 'about-ocean']]) assert.ok(read(f).includes(`href="/${a}"`), f)
  for (const slug of Object.keys(EXTRA)) assert.match(read(slug + '.html'), /href="\/(sobre-ocean|about-ocean)"/, slug)
})

test('La entidad se distingue de otras empresas de nombre parecido en datos y archivos para IA', () => {
  for (const slug of PAGINAS) assert.match(grafoDe(read(slug + '.html'))[0].disambiguatingDescription, /Cali/, slug)
  assert.match(read('public/llms.txt'), /Disambiguation: Software and artificial/)
})

test('Un trabajo retirado no queda en ninguna página ni en los archivos para IA', () => {
  // ETHNOS salió de la web el 16-dic-2026 por decisión de Juan
  for (const f of [...PAGINAS.map((s) => s + '.html'), 'index.html', 'en.html', 'zh.html', 'public/llms.txt', 'public/llms-full.txt', 'public/sitemap.xml']) assert.doesNotMatch(read(f), /ethnos/i, f)
})
