/**
 * llms.txt y llms-full.txt: el mismo contenido público del sitio, en texto plano. No reemplazan nada (Google no los usa):
 * sirven a los asistentes y a las herramientas que sí los leen, y a cualquiera que quiera el sitio completo en un archivo.
 * Salen de los mismos datos que las páginas, así nunca dicen otra cosa.
 */
import { llamadaDe } from '../v18/bloques.mjs'
import { E } from './entidad.mjs'

const S = E.site
const limpio = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const canales = `- WhatsApp: ${E.whatsappHref}\n- US phone (call or text): ${E.phoneUSText}\n- Email: ${E.email}\n- Booking: ${E.booking}`
const abs = (href) => (href.startsWith('/') ? S + href.replace('?lang=es', '') : href)

/** @param {any[]} paginas @param {any[]} obras */
export function resumen(paginas, obras) {
  const P = paginas.filter((p) => !p.noindex)
  const lista = (l, f) => P.filter((p) => p.lang === l && f(p)).map((p) => `- [${p.title.replace(/ \| Ocean Industries$/, '')}](${S}/${p.slug}): ${p.description}`).join('\n')
  const sol = (p) => p.topic && !p.about && !p.proyectos && !p.guia_, sector = (p) => !!p.sector, ciudad = (p) => !p.topic && !p.sector && !p.proceso, otra = (p) => p.about || p.proyectos || p.guia_ || p.proceso
  return `# ${E.name} (${E.legalName})

> ${E.def.en}

> ${E.def.es}

## Company facts
- Brand: ${E.name} · Legal name: ${E.legalName} · Also listed as: ${E.alias.filter((x) => x !== E.legalName).join(', ')}
- Founded: ${E.founded} · Fundada en ${E.founded}
- Base: ${E.base.city}, Colombia. No office is claimed in any other city.
- Languages: Spanish and English
- Disambiguation: ${E.disambiguation.en}
- Para no confundirla: ${E.disambiguation.es}

## Solutions (English)
${lista('en', sol)}

## Soluciones (español)
${lista('es', sol)}

## By type of business · Por tipo de negocio
${lista('en', sector)}
${lista('es', sector)}

## Cities · Ciudades
${lista('en', ciudad)}
${lista('es', ciudad)}

## Company, projects and guides · Empresa, proyectos y guías
${lista('en', otra)}
${lista('es', otra)}

## Products and services
${E.services.en.map(([n, d]) => '- ' + n + ': ' + d).join('\n')}

## Live projects
${obras.map((o) => `- [${o.nombre}](${o.url}): ${o.tipo}. ${o.linea}`).join('\n')}

## Founder and leadership
- ${E.founder} (Juan Cuero), founder and CEO. [Executive profile in English](${S}/en#founder-credentials-h) · [Trayectoria en español](${S}/#founder-credentials-h) · [中文](${S}/zh#founder-credentials-h).

## Demonstrations
- [Faro voice demo](${S}/en#llamada) — fictional business and sample data.
- [Ocean LAB](${S}/en#lab) — five tools you can use with sample data: WhatsApp agent, CRM, quoter, documents and automation.
- [Ocean Gadget](${S}/en#innovacion) — prototype of a desk device, not for sale yet. The page runs a working version in the browser: ask it by voice or text, in Spanish, English or Chinese, for a quote (PDF, or ready to send from your own WhatsApp), a calendar appointment, a timer, a task or meeting notes. What you save stays in your browser.

## Contact
${canales}
- [Consultation and quote request](${S}/en#contacto) — tell us what you want to solve and get a written proposal. Pricing is not automatically quoted.

## Optional
- [Full text of every page](${S}/llms-full.txt)
`
}

/** una página completa en texto */
function texto(p, actualizado, obra) {
  const es = p.lang === 'es', t = []
  const h = (x) => t.push('', `### ${limpio(x)}`)
  const items = (xs) => xs.forEach(([a, b]) => t.push(`- ${a}: ${b}`))
  t.push(`## ${limpio(p.h1)}`, `${S}/${p.slug} · ${es ? 'actualizada el' : 'updated'} ${actualizado}`, '', p.lede)
  if (p.datos) (t.push(''), items(p.datos))
  if (p.problema) (h(p.problema.h), t.push(p.problema.p), items(p.problema.filas))
  if (p.recorrido) (h(p.recorrido.h), t.push(p.recorrido.p), p.recorrido.pasos.forEach(([a, b], i) => t.push(`${i + 1}. ${a}: ${b}`)))
  if (p.demo) (h(p.demo.h), t.push(p.demo.p, ...p.demo.probar.map((x) => `- ${x}`)))
  if (p.elegir) (h(p.elegirH), p.elegir.forEach(([a, b, href]) => t.push(`- ${a} → ${b} ${abs(href)}`)))
  if (p.sectores) (h(p.sectoresH), p.sectores.forEach(([href, a, b]) => t.push(`- ${a}: ${b} ${abs(href)}`)))
  if (p.tarjetas) (h(p.tarjetasH), p.tarjetas.forEach(([slug, d]) => t.push(`- ${S}/${slug}: ${d}`)))
  if (p.casos)
    for (const c of p.casos) {
      const o = obra(c.id, p.lang)
      h(`${o.nombre} (${o.tipo})`)
      t.push(o.url, c.reto, ...c.hecho.map((x) => `- ${x}`), c.comprobar, ...(c.nota ? [c.nota] : []))
    }
  if (p.grupos) for (const [g, xs] of p.grupos) (h(g), xs.forEach(([haz, debe]) => t.push(`- ${haz} → ${debe}`)))
  if (p.services) (h(p.servicesH), items(p.services))
  if (p.limites) (h(p.limitesH), items(p.limites))
  if (p.fundador) (h(`${p.fundador.nombre}, ${p.fundador.cargo}`), t.push(...p.fundador.p), items(p.fundador.hechos))
  if (p.uses) (h(p.usesH), items(p.uses))
  if (p.ejemplo) {
    h(p.ejemplo.h)
    t.push(p.ejemplo.p, ...llamadaDe(p.ejemplo.audio).lines.map((x) => `- ${x.who === 'ai' ? 'Faro' : p.ejemplo.persona}: ${x.text}`))
  }
  if (p.steps) (h(p.stepsH || p.pasosH), p.steps.forEach(([a, b], i) => t.push(`${i + 1}. ${a}: ${b}`)))
  if (p.tabla) {
    h(p.tabla.h)
    t.push(p.tabla.p, '', `| | ${p.tabla.cols.join(' | ')} |`, `|${' --- |'.repeat(p.tabla.cols.length + 1)}`, ...p.tabla.rows.map((r) => `| ${r.join(' | ')} |`))
  }
  if (p.precio) (h(p.precioH), items(p.precio))
  if (p.saber) {
    h(p.saberH)
    p.saber.forEach(([a, b, [n, u]]) => t.push(`- ${a}. ${b} (${n}: ${u})`))
    t.push(p.nota)
  }
  h(es ? 'Preguntas' : 'Questions')
  p.faq.forEach(([q, a]) => t.push('', `**${q}**`, a))
  return t.join('\n')
}

/** @param {any[]} paginas @param {any[]} obras */
export function completo(paginas, obras, fechas, obra) {
  return `${resumen(paginas, obras)}
---

# ${E.name}: full text · texto completo

${paginas.filter((p) => !p.noindex).map((p) => texto(p, fechas[p.slug].actualizado, obra)).join('\n\n---\n\n')}

---

## Published portfolio
${obras.map((o) => `- [${o.nombre}](${o.url}): ${o.tipo}. ${o.linea} ${o.ficha}`).join('\n')}

These are approved project descriptions, not independently verified commercial outcomes.

## Scope
OCEAN is based in Cali and claims no physical office in Miami or Cartagena. Prices and integration availability are confirmed in writing. Demos use fictional businesses: they are not client testimonials or measured outcomes.
`
}
