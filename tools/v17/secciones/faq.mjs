/**
 * Preguntas (C lectura, papel; <details> nativo). Dueño: P2. La usan la home, el LAB y las páginas de producto.
 * STUB de P0: P2 lo reemplaza conservando la firma.
 *
 *   faq(ctx, { h2, items, id = 'preguntas' }) → <section id={id}>
 *     h2: HTML ya procesado (ctx.t(...)); items: [{ q, a }] crudos (ctx.raw(...)), se procesan con ctx.fmt.
 */
export function faq(ctx, { h2, items, id = 'preguntas' }) {
  const { fmt } = ctx
  const lista = items.map((i) => `<details><summary>${fmt(i.q)}</summary><p>${fmt(i.a)}</p></details>`).join('')
  return (
    `<section id="${id}" class="sec sec--papel" aria-labelledby="h-${id}"><div class="ret">` +
    `<h2 id="h-${id}" class="t-h2">${h2}</h2>` +
    `<div class="stub-faq">${lista}</div>` +
    '</div></section>'
  )
}
