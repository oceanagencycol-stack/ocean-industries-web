/**
 * La barra: estado `is-scrolled` y el menú del teléfono (botón + nav; Esc cierra y el foco vuelve al botón). Dueño: P0.
 * Sin JS el botón del menú no se muestra (CSS: solo con html.js) y el pie lleva todos los enlaces.
 */
export function iniciarBarra(): void {
  const barra = document.querySelector<HTMLElement>('[data-barra]')
  if (!barra) return

  // is-scrolled: la barra pasa a fondo opaco en cuanto la página se mueve
  let ultimo = false
  let pedido = 0
  const medir = () => {
    pedido = 0
    const ahora = window.scrollY > 8
    if (ahora !== ultimo) {
      ultimo = ahora
      barra.classList.toggle('is-scrolled', ahora)
    }
  }
  medir()
  window.addEventListener(
    'scroll',
    () => {
      if (!pedido) pedido = window.requestAnimationFrame(medir)
    },
    { passive: true },
  )

  const boton = barra.querySelector<HTMLButtonElement>('[data-menu-boton]')
  const menu = barra.querySelector<HTMLElement>('[data-menu]')
  if (!boton || !menu) return
  const fuera = () => Array.from(document.querySelectorAll<HTMLElement>('main, footer'))
  const html = document.documentElement

  const abrir = () => {
    menu.hidden = false
    boton.setAttribute('aria-expanded', 'true')
    if (boton.dataset.cerrar) boton.setAttribute('aria-label', boton.dataset.cerrar)
    html.classList.add('menu-abierto')
    fuera().forEach((el) => el.setAttribute('inert', ''))
    menu.querySelector<HTMLElement>('a')?.focus()
  }
  const cerrar = (devolverFoco = true) => {
    if (menu.hidden) return
    menu.hidden = true
    boton.setAttribute('aria-expanded', 'false')
    if (boton.dataset.abrir) boton.setAttribute('aria-label', boton.dataset.abrir)
    html.classList.remove('menu-abierto')
    fuera().forEach((el) => el.removeAttribute('inert'))
    if (devolverFoco) boton.focus()
  }

  boton.addEventListener('click', () => (menu.hidden ? abrir() : cerrar()))
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !menu.hidden) cerrar()
  })
  menu.addEventListener('click', (ev) => {
    if ((ev.target as Element).closest('a')) cerrar(false)
  })
  // si la ventana crece hasta la barra de escritorio, el menú se cierra solo
  window.matchMedia('(min-width: 861px)').addEventListener('change', (e) => {
    if (e.matches) cerrar(false)
  })
}
