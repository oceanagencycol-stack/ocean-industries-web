/**
 * Profundidad (C · Blanco, 10-dic-2026, pedido de Juan Diego: «la web está muy plana»).
 *
 * 1. Ventanas al mar (`[data-ventana]`): bandas a sangre con tomas de la película de la intro (la superficie, el agua).
 *    Con el scroll la ventana se abre desde una tarjeta redondeada hasta el borde de la pantalla y la toma tiene su
 *    propio paralaje (va más lenta que la página: está detrás del papel). El video solo corre en vista; sin movimiento
 *    o con ahorro de datos queda el póster.
 * 2. Piezas con cuerpo (`.piece__frame`; las herramientas del LAB no: se usan y no deben moverse bajo el clic): con puntero fino se inclinan en 3D hacia el puntero y un
 *    reflejo de luz cruza el vidrio; al soltar vuelven a posarse.
 * 3. Capas (`[data-depth]`): elementos que se desplazan a otra velocidad (factor en el atributo, p. ej. `0.12`).
 */
import { ponPelicula } from '../../v19/peli'
import { calm, clamp, onScroll, reduced, saveData } from '../comun/scroll'

export function mountDepth(): void {
  const vh = () => innerHeight
  // ---- 1 · ventanas ----
  const vents = [...document.querySelectorAll<HTMLElement>('[data-ventana]')]
  const still = reduced || saveData
  for (const v of vents) {
    const vid = v.querySelector<HTMLVideoElement>('video')
    if (!vid) continue
    if (still) {
      vid.remove()
      continue
    }
    let corre: (() => Promise<void>) | undefined
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          corre ??= ponPelicula(vid, vid.dataset.src!.replace(/\.mp4$/, ''))
          corre().catch(() => {})
        } else vid.pause()
      },
      { rootMargin: '30% 0px' },
    )
    io.observe(v)
  }
  // ---- 3 · capas ----
  const layers = [...document.querySelectorAll<HTMLElement>('[data-depth]')]

  if (!reduced) {
    const frame = () => {
      const H = vh()
      for (const v of vents) {
        const r = v.getBoundingClientRect()
        if (r.bottom < -H || r.top > 2 * H) continue
        // 0 cuando el borde de arriba entra por abajo, 1 cuando la ventana llena el centro
        const open = clamp((H - r.top) / (H * 0.9), 0, 1)
        const k = 1 - Math.pow(1 - open, 3)
        v.style.setProperty('--open', k.toFixed(4))
        // paralaje de la toma: centrada cuando la ventana está al centro
        const mid = (r.top + r.height / 2 - H / 2) / H
        v.style.setProperty('--par', (mid * -14).toFixed(2))
      }
      for (const l of layers) {
        const r = l.getBoundingClientRect()
        if (r.bottom < -H || r.top > 2 * H) continue
        const f = parseFloat(l.dataset.depth || '0.1')
        const mid = r.top + r.height / 2 - H / 2
        l.style.translate = `0 ${(mid * f).toFixed(1)}px`
      }
    }
    onScroll(frame)
    addEventListener('resize', frame)
    frame()
  }

  // ---- 2 · piezas con cuerpo ----
  if (reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const pieces = [...document.querySelectorAll<HTMLElement>('.piece__frame')]
  for (const p of pieces) {
    p.classList.add('has-tilt')
    const glare = document.createElement('span')
    glare.className = 'tilt-glare'
    glare.setAttribute('aria-hidden', 'true')
    p.append(glare)
    let raf = 0
    let tx = 0, ty = 0, x = 0, y = 0
    const step = () => {
      x += (tx - x) * 0.14
      y += (ty - y) * 0.14
      p.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`)
      p.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`)
      p.style.setProperty('--gx', `${((x + 1) * 50).toFixed(1)}%`)
      p.style.setProperty('--gy', `${((y + 1) * 50).toFixed(1)}%`)
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.002) raf = requestAnimationFrame(step)
      else raf = 0
    }
    const kick = () => !raf && (raf = requestAnimationFrame(step))
    p.addEventListener('pointerenter', () => {
      p.classList.add('is-tilt')
      kick()
    })
    p.addEventListener('pointermove', (e) => {
      const r = p.getBoundingClientRect()
      tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1)
      ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1)
      kick()
    })
    p.addEventListener('pointerleave', () => {
      tx = ty = 0
      p.classList.remove('is-tilt')
      kick()
    })
  }
}

/* Pops de color (pop.css): marca las cursivas clave y enciende cada pop cuando entra en vista. */
export function mountPop(): void {
  document.querySelectorAll<HTMLElement>('.hero__title em, .prods__h em, .arch__h em, .close__h em').forEach((em) => {
    em.dataset.pop = 'mark'
  })
  const targets = document.querySelectorAll<HTMLElement>('[data-pop], .prod__word, .close')
  if (calm || !('IntersectionObserver' in window)) {
    targets.forEach((t) => t.classList.add('is-lit'))
  } else {
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (!e.isIntersecting) continue
          e.target.classList.add('is-lit')
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -18% 0px', threshold: 0.2 },
    )
    targets.forEach((t) => io.observe(t))
  }
  // el amanecer del cierre sigue al puntero con suavidad
  const close = document.querySelector<HTMLElement>('.close')
  if (!close || reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
  let raf = 0
  close.addEventListener('pointermove', (e) => {
    if (raf) return
    raf = requestAnimationFrame(() => {
      raf = 0
      const r = close.getBoundingClientRect()
      close.style.setProperty('--gx', `${(((e.clientX - r.left) / r.width) * 2 - 1) * 6}%`)
      close.style.setProperty('--gy', `${(((e.clientY - r.top) / r.height) * 2 - 1) * 5}%`)
    })
  })
}

/* La barra: marca la sección en la que está el visitante (aria-current), para saber siempre dónde está. */
export function mountNavLinks(): void {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav__links a')]
  if (!links.length || !('IntersectionObserver' in window)) return
  const map = new Map<Element, HTMLAnchorElement>()
  for (const a of links) {
    const id = a.getAttribute('href')!.slice(1)
    const sec = id === 'contacto' ? document.getElementById('cierre') : document.getElementById(id)
    if (sec) map.set(sec, a)
  }
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        const a = map.get(e.target)
        if (!a) continue
        if (e.isIntersecting) {
          links.forEach((l) => l.removeAttribute('aria-current'))
          a.setAttribute('aria-current', 'true')
        } else if (a.getAttribute('aria-current')) a.removeAttribute('aria-current')
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  )
  map.forEach((_, s) => io.observe(s))
}
