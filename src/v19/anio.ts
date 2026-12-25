/** El año del pie lo pone el navegador: así no se queda viejo entre una publicación y la siguiente. */
export function ponerAnio() {
  const a = new Date().getFullYear()
  document.querySelectorAll('[data-anio]').forEach((e) => {
    if (a > Number(e.textContent)) e.textContent = String(a)
  })
}
