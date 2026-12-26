/**
 * El aviso de cada campo, debajo del campo: dice qué falta en palabras y queda unido a él para quien lo escucha
 * (`aria-describedby`). El texto visible va con `aria-hidden` para que no se repita dentro del nombre de la etiqueta.
 */
type Campo = HTMLInputElement | HTMLTextAreaElement
const idDe = (c: Campo) => `falta-${c.name}`

export function quitarAviso(c: Campo): void {
  c.removeAttribute('aria-invalid')
  if (c.getAttribute('aria-describedby') === idDe(c)) c.removeAttribute('aria-describedby')
  document.getElementById(idDe(c))?.remove()
}

export function avisar(c: Campo, texto: string): void {
  quitarAviso(c)
  const p = document.createElement('small')
  p.id = idDe(c)
  p.className = 'campo-falta'
  p.setAttribute('aria-hidden', 'true')
  p.textContent = texto
  c.after(p)
  c.setAttribute('aria-invalid', 'true')
  c.setAttribute('aria-describedby', p.id)
}
