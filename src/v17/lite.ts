/** v17 · páginas ligeras: la letra y el estilo; el idioma elegido a mano se recuerda (el middleware no vuelve a redirigir). */
import './lite.css'
document.querySelectorAll<HTMLAnchorElement>('[data-lang]').forEach((a) =>
  a.addEventListener('click', () => (document.cookie = `ocean-lang=${a.dataset.lang}; path=/; max-age=31536000; samesite=lax`)),
)
