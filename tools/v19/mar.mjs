/**
 * El final de todas las páginas: el logotipo oficial a media agua («de lo más alto a lo más profundo»). Aquí sale el dibujo
 * quieto, que se ve completo sin JS. Donde hay WebGL y la persona no pidió quietud, src/v19/mar-agua.ts le pone agua de
 * verdad encima. El logotipo sale de marca/v3 tal cual, no se redibuja: OCEAN® en la portada (`<!--MAR:logo-->`) y las
 * mismas letras sin el ® en las páginas internas (`<!--MAR:logo-sin-r-->`), donde ese signo solo sumaba 1 KB por visita.
 */
import { readFileSync } from 'node:fs'

function marca(archivo) {
  const src = readFileSync(new URL(`../../marca/v3/${archivo}.svg`, import.meta.url), 'utf8').trim()
  const trazos = src.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<title>[^<]*<\/title>/, '').replace(/\n\s*/g, '').replaceAll(' fill="currentColor"', '')
  return [src.match(/viewBox="([^"]+)"/)[1], trazos]
}

/** la línea del agua: olas largas y desiguales, de borde a borde en cualquier pantalla (unidades del logotipo) */
const ola = 'M-240 50q38-5 76 0t70 0 84 0q30 6.4 64 0t74 0 66 0q40-6 82 0t70 0 62 0q36 5.6 78 0t70 0 72 0 80 0 84 0V520H-240z'

export function mar(archivo) {
  const [viewBox, trazos] = marca(archivo)
  return `<div class="mar" data-mar aria-hidden="true"><svg class="mar__svg" viewBox="${viewBox}" focusable="false"><defs>` +
  `<g id="mar-marca">${trazos}</g><path id="mar-ola" d="${ola}"/><clipPath id="mar-corte"><use href="#mar-ola"/></clipPath>` +
  '<linearGradient id="mar-luz" gradientUnits="userSpaceOnUse" x1="0" y1="44" x2="0" y2="124"><stop stop-color="#1951fc"/><stop offset="1" stop-color="#0b2cb1"/></linearGradient></defs>' +
  '<use href="#mar-marca" class="mar__aire"/><g class="mar__agua"><use href="#mar-ola" fill="url(#mar-luz)"/><use href="#mar-marca" class="mar__hondo" clip-path="url(#mar-corte)"/></g>' +
  '</svg><canvas></canvas></div>'
}
