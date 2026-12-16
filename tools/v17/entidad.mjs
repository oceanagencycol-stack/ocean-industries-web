/**
 * La entidad OCEAN para buscadores y asistentes de IA (v17 fase 3), desde content/v17/entidad.json.
 * La usan vite.config.ts (<!--ENTIDAD--> en la home de cada idioma) y tools/v17/seo.mjs (páginas por región, llms).
 * Organization + ProfessionalService con contactPoint, areaServed, knowsAbout y hasOfferCatalog; sin direcciones
 * inventadas (la base es Cali; las regiones son areaServed).
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
export const E = JSON.parse(readFileSync(resolve(ROOT, 'content/v17/entidad.json'), 'utf8'))
export const ORG_ID = `${E.site}/#org`
const LANG_NAME = { es: 'es', en: 'en', zh: 'zh-Hans' }

export function orgNode(lang = 'es') {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: E.name,
    alternateName: 'OCEAN Industries',
    legalName: E.legalName,
    foundingDate: E.founded,
    brand: { '@type': 'Brand', name: E.name },
    url: `${E.site}/`,
    logo: `${E.site}/icon-512.png`,
    image: `${E.site}/og.jpg`,
    description: E.def[lang],
    disambiguatingDescription: E.disambiguation[lang],
    founder: { '@type': 'Person', '@id': `${E.site}/#juan-cuero`, name: E.founder, alternateName: 'Juan Cuero', jobTitle: { es: 'Fundador y CEO', en: 'Founder and CEO', zh: '创始人兼首席执行官' }[lang], url: `${E.site}${lang === 'es' ? '/' : '/' + lang}#founder-credentials-h` },
    address: { '@type': 'PostalAddress', addressLocality: E.base.city, addressRegion: E.base.region, addressCountry: E.base.country },
    telephone: E.phoneUS,
    email: E.email,
    sameAs: E.sameAs,
    areaServed: E.areaServed,
    knowsAbout: E.knowsAbout,
    contactPoint: [
      { '@type': 'ContactPoint', contactType: 'sales', telephone: E.phoneUS, areaServed: 'US', availableLanguage: ['en', 'es'] },
      { '@type': 'ContactPoint', contactType: 'customer service', telephone: E.whatsapp, url: E.whatsappHref, areaServed: ['CO', 'US'], availableLanguage: ['es', 'en'] },
      { '@type': 'ContactPoint', contactType: 'sales', email: E.email, areaServed: ['US', 'CO', 'CN'], availableLanguage: ['es', 'en', 'zh'] },
    ].map((c) => JSON.parse(JSON.stringify(c))),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: { es: 'Servicios de OCEAN', en: 'OCEAN services', zh: 'OCEAN 服务' }[lang],
      itemListElement: E.services[lang].map(([name, description]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, description, provider: { '@id': ORG_ID } } })),
    },
  }
}

/** el grafo de una página: la organización, el sitio y la página (y lo que se agregue: FAQPage, Service, migas) */
export function grafo({ lang = 'es', path = '/', title, description, extra = [], type = 'WebPage' }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      orgNode(lang),
      { '@type': 'WebSite', '@id': `${E.site}/#web`, url: `${E.site}/`, name: E.name, publisher: { '@id': ORG_ID }, inLanguage: ['es', 'en', 'zh-Hans'] },
      { '@type': type, '@id': `${E.site}${path}#page`, url: `${E.site}${path}`, name: title, description, inLanguage: LANG_NAME[lang], isPartOf: { '@id': `${E.site}/#web` }, about: { '@id': ORG_ID }, dateModified: E.updated },
      ...extra,
    ],
  }
}

export const ldScript = (g) => `<script type="application/ld+json">${JSON.stringify(g).replace(/</g, '\\u003c')}</script>`
