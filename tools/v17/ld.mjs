/**
 * Los datos estructurados de las páginas internas (schema.org). Solo dicen lo que la página muestra: la misma ruta, las
 * mismas preguntas, la transcripción que se lee, los trabajos que se ven. `qa/schema.test.mjs` revisa que cada tipo y cada
 * propiedad existan en el vocabulario de schema.org.
 */
import { REVISADO } from '../../content/paginas/comun.mjs'
import { llamadaDe } from '../v18/bloques.mjs'
import { E, FUNDADOR_ID, grafo, LANG_NAME, ORG_ID } from './entidad.mjs'

const url = (p) => E.site + p
const limpio = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const servicio = (name, description) => ({ '@type': 'Service', name, description })
/** dónde se presta cada servicio: una ciudad dice la suya; una solución, todas */
const LUGARES = { miami: ['Miami', 'Florida'], cartagena: ['Cartagena', 'Colombia'], cali: ['Cali', 'Colombia'], contratistas: ['Miami', 'Florida'] }

/**
 * @param {any} p una página de content/paginas
 * @param {{ ruta: [string, string][], fecha: { publicado: string, actualizado: string }, obra: (id: string) => any, nombre: (slug: string) => string, linea: (slug: string) => string }} ctx
 */
export function datosDe(p, ctx) {
  const path = `/${p.slug}`, yo = url(path), l = p.lang, es = l === 'es'
  const og = { '@type': 'ImageObject', '@id': `${yo}#imagen`, url: url(`/og/${p.slug}.jpg`), width: 1200, height: 630 }
  const ruta = {
    '@type': 'BreadcrumbList',
    '@id': `${yo}#ruta`,
    itemListElement: ctx.ruta.map(([href, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: url(href.replace('?lang=es', '')) })),
  }
  if (p.noindex) return grafo({ lang: l, path, title: p.title, description: p.description, corta: true, mas: { breadcrumb: { '@id': ruta['@id'] } }, extra: [ruta] })

  const preguntas = { '@type': 'FAQPage', '@id': `${yo}#faq`, inLanguage: LANG_NAME[l], isPartOf: { '@id': `${yo}#page` }, mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  const extra = [og, ruta]
  let type = 'WebPage', principal = null

  if (p.about) {
    type = 'AboutPage'
    principal = { '@id': ORG_ID }
    extra.push({
      '@type': 'Person',
      '@id': FUNDADOR_ID,
      name: E.founder,
      alternateName: 'Juan Cuero',
      jobTitle: p.fundador.cargo,
      worksFor: { '@id': ORG_ID },
      image: url('/v17/equipo/juan-cuero-orbe-720.webp'),
      description: p.fundador.p.join(' '),
      url: url(`${es ? '/' : '/en'}#founder-credentials-h`),
    })
  } else if (p.indice) {
    type = 'CollectionPage'
    principal = { '@id': `${yo}#lista` }
    extra.push({ '@type': 'ItemList', '@id': `${yo}#lista`, name: limpio(p.tarjetasH), numberOfItems: p.tarjetas.length, itemListElement: p.tarjetas.map(([slug, linea], i) => ({ '@type': 'ListItem', position: i + 1, item: { ...servicio(ctx.nombre(slug), linea), '@id': url(`/${slug}#service`), url: url(`/${slug}`), provider: { '@id': ORG_ID } } })) })
  } else if (p.proyectos) {
    type = 'CollectionPage'
    principal = { '@id': `${yo}#lista` }
    extra.push({
      '@type': 'ItemList',
      '@id': `${yo}#lista`,
      name: limpio(p.h1),
      numberOfItems: p.casos.length,
      itemListElement: p.casos.map((c, i) => {
        const o = ctx.obra(c.id)
        return { '@type': 'ListItem', position: i + 1, item: { '@type': 'WebSite', '@id': `${yo}#${c.id}`, name: o.nombre, url: o.url, description: [c.reto, ...c.hecho, c.nota].filter(Boolean).join(' '), genre: o.tipo, image: url(`/v17/trabajo/${o.img}.webp`), creator: { '@id': ORG_ID } } }
      }),
    })
  } else if (p.proceso) {
    // habla de la empresa, no de un servicio
    principal = { '@id': ORG_ID }
  } else if (p.guia_) {
    principal = { '@id': `${yo}#articulo` }
    extra.push({
      '@type': 'Article',
      '@id': `${yo}#articulo`,
      headline: limpio(p.h1),
      description: p.description,
      image: { '@id': og['@id'] },
      datePublished: ctx.fecha.publicado,
      dateModified: ctx.fecha.actualizado,
      author: { '@id': ORG_ID },
      publisher: { '@id': ORG_ID },
      inLanguage: LANG_NAME[l],
      isAccessibleForFree: true,
      articleSection: p.grupos.map(([h]) => h),
      mainEntityOfPage: { '@id': `${yo}#page` },
    })
  } else {
    principal = { '@id': `${yo}#service` }
    const lugares = LUGARES[p.market]
    extra.push({
      ...servicio(limpio(p.h1).replace(/\.$/, ''), p.description),
      '@id': `${yo}#service`,
      // en una página por tipo de negocio, `name` es el público; el servicio va aparte
      serviceType: p.servicio || p.name,
      url: yo,
      image: { '@id': og['@id'] },
      provider: { '@id': ORG_ID },
      areaServed: lugares ? E.areaServed.filter((x) => lugares.includes(x.name)) : E.areaServed,
      audience: { '@type': 'BusinessAudience', audienceType: p.publico || (es ? 'Empresas' : 'Businesses') },
      availableChannel: { '@type': 'ServiceChannel', serviceUrl: E.booking, servicePhone: { '@type': 'ContactPoint', telephone: es ? E.whatsapp : E.phoneUS, contactType: 'sales' }, availableLanguage: E.idiomas },
      hasOfferCatalog: { '@type': 'OfferCatalog', name: limpio(p.servicesH).replace(/\.$/, ''), itemListElement: p.services.map(([n, d]) => ({ '@type': 'Offer', itemOffered: servicio(n, d) })) },
    })
  }
  if (p.ejemplo) {
    const c = llamadaDe(p.ejemplo.audio)
    extra.push({
      '@type': 'AudioObject',
      '@id': `${yo}#llamada`,
      name: `${limpio(p.ejemplo.h).replace(/\.$/, '')}: ${p.ejemplo.negocio}`,
      description: p.ejemplo.p,
      contentUrl: url(`/v17/demo/${c.audio}`),
      encodingFormat: 'audio/mp4',
      duration: `PT${Math.round(c.duration)}S`,
      inLanguage: c.lang,
      transcript: c.lines.map((x) => `${x.who === 'ai' ? 'Faro' : p.ejemplo.persona}: ${x.text}`).join('\n'),
      creator: { '@id': ORG_ID },
      isPartOf: { '@id': `${yo}#page` },
    })
  }
  extra.push(preguntas)
  const citas = (p.saber || []).map(([, , [name, u]]) => ({ '@type': 'CreativeWork', name, url: u }))
  return grafo({
    lang: l, path, title: p.title, description: p.description, type, corta: !p.about, extra,
    mas: {
      datePublished: ctx.fecha.publicado,
      dateModified: ctx.fecha.actualizado,
      ...(citas.length ? { lastReviewed: p.revisado || REVISADO, citation: citas } : {}),
      primaryImageOfPage: { '@id': og['@id'] },
      breadcrumb: { '@id': ruta['@id'] },
      mainEntity: principal,
      publisher: { '@id': ORG_ID },
    },
  })
}
