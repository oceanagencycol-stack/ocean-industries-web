/**
 * La entidad OCEAN para buscadores y asistentes de IA, desde content/v17/entidad.json.
 * La usan vite.config.ts (<!--ENTIDAD--> en la portada de cada idioma) y tools/v17/ld.mjs (las páginas internas).
 * Una sola organización con el mismo @id en todo el sitio; sin direcciones inventadas (la base es Cali; las demás ciudades
 * son areaServed). La portada y /sobre-ocean llevan la ficha completa; las demás páginas, la corta.
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
export const E = JSON.parse(readFileSync(resolve(ROOT, 'content/v17/entidad.json'), 'utf8'))
export const ORG_ID = `${E.site}/#org`
export const WEB_ID = `${E.site}/#web`
export const FUNDADOR_ID = `${E.site}/#juan-cuero`
export const LANG_NAME = { es: 'es', en: 'en', zh: 'zh-Hans' }
const inicio = (lang) => `${E.site}${lang === 'es' ? '/' : '/' + lang}`

/** @param {boolean} [corta] la ficha corta: identifica a la empresa sin repetir el catálogo entero en cada página */
export function orgNode(lang = 'es', corta = false) {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: E.name,
    alternateName: E.alias,
    legalName: E.legalName,
    foundingDate: E.founded,
    url: `${E.site}/`,
    logo: { '@type': 'ImageObject', url: `${E.site}/icon-512.png`, width: 512, height: 512 },
    disambiguatingDescription: E.disambiguation[lang],
    founder: { '@type': 'Person', '@id': FUNDADOR_ID, name: E.founder, alternateName: 'Juan Cuero', jobTitle: { es: 'Fundador y CEO', en: 'Founder and CEO', zh: '创始人兼首席执行官' }[lang], url: `${inicio(lang)}#founder-credentials-h` },
    address: { '@type': 'PostalAddress', addressLocality: E.base.city, addressRegion: E.base.region, addressCountry: E.base.country },
    telephone: E.phoneUS,
    email: E.email,
    sameAs: E.sameAs,
    ...(corta
      ? {}
      : {
          brand: { '@type': 'Brand', name: E.name },
          image: `${E.site}/og.jpg`,
          description: E.def[lang],
          knowsLanguage: E.idiomas,
          areaServed: E.areaServed,
          knowsAbout: E.knowsAbout,
          contactPoint: [
            { '@type': 'ContactPoint', contactType: 'sales', telephone: E.phoneUS, areaServed: 'US', availableLanguage: ['en', 'es'] },
            { '@type': 'ContactPoint', contactType: 'customer service', telephone: E.whatsapp, url: E.whatsappHref, areaServed: ['CO', 'US'], availableLanguage: ['es', 'en'] },
            { '@type': 'ContactPoint', contactType: 'sales', email: E.email, areaServed: ['US', 'CO', 'CN'], availableLanguage: ['es', 'en', 'zh'] },
          ],
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: { es: 'Servicios de OCEAN', en: 'OCEAN services', zh: 'OCEAN 服务' }[lang],
            itemListElement: E.services[lang].map(([name, description]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, description, provider: { '@id': ORG_ID } } })),
          },
        }),
  }
}

/** el sitio: `name` es el nombre que Google muestra sobre cada resultado (el mismo de og:site_name y de los títulos) */
export const webNode = () => ({
  '@type': 'WebSite',
  '@id': WEB_ID,
  url: `${E.site}/`,
  name: E.sitio,
  alternateName: [E.name, 'oceanindustries.com.co'],
  publisher: { '@id': ORG_ID },
  inLanguage: ['es', 'en', 'zh-Hans'],
})

/**
 * El grafo de una página: la organización, el sitio, la página y lo que se agregue (preguntas, servicio, ruta…).
 * `mas` son propiedades de la propia página: datePublished, primaryImageOfPage, mainEntity, breadcrumb…
 */
export function grafo({ lang = 'es', path = '/', title, description, extra = [], type = 'WebPage', corta = false, mas = {} }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      orgNode(lang, corta),
      webNode(),
      { '@type': type, '@id': `${E.site}${path}#page`, url: `${E.site}${path}`, name: title, description, inLanguage: LANG_NAME[lang], isPartOf: { '@id': WEB_ID }, about: { '@id': ORG_ID }, ...mas },
      ...extra,
    ],
  }
}

export const ldScript = (g) => `<script type="application/ld+json">${JSON.stringify(g).replace(/</g, '\\u003c')}</script>`
