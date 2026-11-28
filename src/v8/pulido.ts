/**
 * v8 · Pulido (estilos en src/styles/v8-pulido.css). Lo que le faltaba a la capa premium de la v6/v7:
 *
 *  - Barra: después de la película toma fondo (velo abisal con línea y avance del epílogo), se esconde al bajar y
 *    vuelve al subir; un indicador de luz se desliza bajo el enlace que señala el puntero o la sección visible.
 *  - Botones: un anillo de luz recorre el borde al pasar; la flecha sale y vuelve a entrar.
 *  - Casos: la captura se inclina hacia el puntero con un reflejo, se mueve con el scroll (paralaje dentro del marco)
 *    y el cursor dice «Visitar»; el estado lleva un punto vivo.
 *  - Sectores: el número se decodifica al entrar (como una lectura del visor) y su trazo se dibuja.
 *  - Moneda: la píldora se desliza entre COP y USD.
 *  - Agenda: marco de cabina sobre el calendario (oscuro, como todo en la v6).
 *  - Pie: el logotipo de metal se inclina hacia el puntero.
 *
 * Solo transform/opacity/clip; nada corre en reposo. Movimiento reducido: solo los estilos quietos.
 */

const EASE = 'cubic-bezier(.16,1,.3,1)'

export function initPulido(reduced: boolean): void {
  const html = document.documentElement
  ringButtons()
  bookChrome()
  liveStates()
  currency(reduced)
  navBar(reduced)
  if (reduced || !('animate' in Element.prototype)) return
  html.classList.add('v8')
  sectors()
  parallaxCases()
  lamp()
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
  if (!fine) return
  navIndicator()
  arrows()
  tiltCases()
  tiltBrand()
}

/* ---------------------------------------------------------------- barra */
function navBar(reduced: boolean): void {
  const html = document.documentElement
  const nav = document.querySelector<HTMLElement>('.nav')
  if (!nav) return
  const bar = document.createElement('span')
  bar.className = 'nav__prog'
  bar.setAttribute('aria-hidden', 'true')
  nav.append(bar)
  const epi = document.querySelector<HTMLElement>('.epi--fondo') || document.querySelector<HTMLElement>('.epi')
  let last = scrollY
  let raf = 0
  const tick = () => {
    raf = 0
    const y = scrollY
    const past = html.classList.contains('film-past')
    html.classList.toggle('nav-veil', past)
    if (epi) {
      const top = epi.getBoundingClientRect().top + y
      const p = Math.min(1, Math.max(0, (y - top + innerHeight * 0.2) / Math.max(1, epi.offsetHeight - innerHeight)))
      bar.style.transform = `scaleX(${p.toFixed(4)})`
    }
    if (!reduced) {
      const open = html.classList.contains('is-menu-open') || nav.contains(document.activeElement)
      const down = y > last + 4
      const up = y < last - 4
      if (!past || open || up) html.classList.remove('nav-away')
      else if (down && y > 200) html.classList.add('nav-away')
    }
    last = y
  }
  addEventListener('scroll', () => (raf ||= requestAnimationFrame(tick)), { passive: true })
  // la barra vuelve cuando el puntero sube al borde de arriba
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse' && e.clientY < 90) html.classList.remove('nav-away')
    },
    { passive: true },
  )
  nav.addEventListener('focusin', () => html.classList.remove('nav-away'))
  tick()
}

/** Una línea de luz que se desliza bajo el enlace señalado (o bajo la sección visible). */
function navIndicator(): void {
  const links = document.querySelector<HTMLElement>('.nav__links')
  if (!links) return
  const ind = document.createElement('span')
  ind.className = 'nav__ind'
  ind.setAttribute('aria-hidden', 'true')
  links.append(ind)
  const as = [...links.querySelectorAll<HTMLAnchorElement>('a')]
  let active: HTMLAnchorElement | null = null
  const place = (a: HTMLAnchorElement | null) => {
    if (!a) {
      ind.classList.remove('is-on')
      return
    }
    const r = a.getBoundingClientRect()
    const p = links.getBoundingClientRect()
    ind.style.width = `${r.width}px`
    ind.style.transform = `translate3d(${(r.left - p.left).toFixed(1)}px,0,0)`
    ind.classList.add('is-on')
  }
  as.forEach((a) => a.addEventListener('pointerenter', () => place(a)))
  links.addEventListener('pointerleave', () => place(active))
  // la sección visible, por los anclajes que existan
  const targets = as
    .map((a) => {
      const id = a.getAttribute('href')
      return id?.startsWith('#') ? ([a, document.querySelector<HTMLElement>(id)] as const) : null
    })
    .filter((x): x is readonly [HTMLAnchorElement, HTMLElement] => !!x && !!x[1])
  if (!targets.length || !('IntersectionObserver' in window)) return
  const seen = new Map<Element, boolean>()
  const io = new IntersectionObserver(
    (es) => {
      es.forEach((e) => seen.set(e.target, e.isIntersecting))
      const hit = targets.find(([, el]) => seen.get(el))
      active = hit ? hit[0] : null
      if (!links.matches(':hover')) place(active)
    },
    { rootMargin: '-45% 0px -50% 0px' },
  )
  targets.forEach(([, el]) => io.observe(el))
}

/* ---------------------------------------------------------------- botones */
/** Un anillo de luz en el borde (lo enciende el CSS al pasar). */
function ringButtons(): void {
  document.querySelectorAll<HTMLElement>('.btn').forEach((b) => {
    if (b.querySelector('.btn__ring')) return
    const r = document.createElement('span')
    r.className = 'btn__ring'
    r.setAttribute('aria-hidden', 'true')
    b.append(r)
  })
}

/** La flecha sale por la derecha y vuelve a entrar por la izquierda. */
function arrows(): void {
  document.querySelectorAll<SVGElement>('.btn .ico:last-child:not(:first-child), .case__link .ico, .svcx__more a .ico').forEach((ico) => {
    const host = ico.closest('a, button') as HTMLElement | null
    if (!host || ico.classList.contains('ico--down')) return
    const use = ico.querySelector('use')?.getAttribute('href')
    if (use !== '#i-arrow' && use !== '#i-out') return
    const out = use === '#i-out'
    host.addEventListener('pointerenter', () => {
      ico.getAnimations().forEach((a) => a.cancel())
      const dx = out ? 10 : 14
      const dy = out ? -10 : 0
      ico.animate(
        [
          { transform: 'translate3d(0,0,0)', opacity: 1, offset: 0 },
          { transform: `translate3d(${dx}px,${dy}px,0)`, opacity: 0, offset: 0.42 },
          { transform: `translate3d(${-dx}px,${-dy}px,0)`, opacity: 0, offset: 0.43 },
          { transform: 'translate3d(0,0,0)', opacity: 1, offset: 1 },
        ],
        { duration: 620, easing: EASE },
      )
    })
  })
}

/* ---------------------------------------------------------------- casos */
function liveStates(): void {
  document.querySelectorAll<HTMLElement>('.case__state dt').forEach((dt) => {
    if (dt.querySelector('.live7')) return
    const d = document.createElement('i')
    d.className = 'live7'
    d.setAttribute('aria-hidden', 'true')
    dt.prepend(d)
  })
}

/** La captura se mueve dentro de su marco con el scroll (solo las que están a la vista). */
function parallaxCases(): void {
  const media = [...document.querySelectorAll<HTMLElement>('.epi .case__media')]
  if (!media.length || !('IntersectionObserver' in window)) return
  const live = new Set<HTMLElement>()
  let raf = 0
  const tick = () => {
    raf = 0
    const vh = innerHeight
    live.forEach((m) => {
      const r = m.getBoundingClientRect()
      const k = (r.top + r.height / 2 - vh / 2) / vh // −1 … 1
      m.style.setProperty('--py', `${(Math.max(-1, Math.min(1, k)) * -14).toFixed(1)}px`)
    })
  }
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? live.add(e.target as HTMLElement) : live.delete(e.target as HTMLElement)))
    raf ||= requestAnimationFrame(tick)
  })
  media.forEach((m) => io.observe(m))
  addEventListener('scroll', () => live.size && (raf ||= requestAnimationFrame(tick)), { passive: true })
}

/** Inclinación hacia el puntero con reflejo; el cursor dice «Visitar» y un clic abre el sitio. */
function tiltCases(): void {
  const ring = () => document.querySelector<HTMLElement>('.cursor')
  const words: Record<string, string> = { es: 'Visitar', en: 'Visit', pt: 'Visitar' }
  document.querySelectorAll<HTMLElement>('.epi .case').forEach((c) => {
    const m = c.querySelector<HTMLElement>('.case__media')
    const link = c.querySelector<HTMLAnchorElement>('.case__link')
    if (!m) return
    const glare = document.createElement('span')
    glare.className = 'case__glare'
    glare.setAttribute('aria-hidden', 'true')
    m.append(glare)
    let raf = 0, rx = 0, ry = 0, gx = 50, gy = 50
    const apply = () => {
      raf = 0
      m.style.setProperty('--rx', `${rx.toFixed(2)}deg`)
      m.style.setProperty('--ry', `${ry.toFixed(2)}deg`)
      m.style.setProperty('--gx', `${gx.toFixed(1)}%`)
      m.style.setProperty('--gy', `${gy.toFixed(1)}%`)
    }
    m.addEventListener('pointermove', (e) => {
      const r = m.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      ry = (x - 0.5) * 6
      rx = (0.5 - y) * 5
      gx = x * 100
      gy = y * 100
      m.classList.add('is-tilt')
      raf ||= requestAnimationFrame(apply)
    })
    m.addEventListener('pointerenter', () => {
      const r = ring()
      if (!r || !link) return
      r.dataset.label = words[document.documentElement.lang?.slice(0, 2)] || words.es
      r.classList.add('is-view')
    })
    m.addEventListener('pointerleave', () => {
      rx = ry = 0
      m.classList.remove('is-tilt')
      raf ||= requestAnimationFrame(apply)
      ring()?.classList.remove('is-view')
    })
    if (link) {
      m.style.cursor = 'pointer'
      m.addEventListener('click', () => link.click())
    }
  })
}

/* ---------------------------------------------------------------- sectores */
/** «Sector 0X» se decodifica al entrar, como una lectura del visor; el trazo de la izquierda se dibuja. */
function sectors(): void {
  const els = [...document.querySelectorAll<HTMLElement>('.sector7')]
  if (!els.length || !('IntersectionObserver' in window)) return
  const glyphs = '0123456789ABCDEF/#:·'
  const io = new IntersectionObserver(
    (es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return
        io.unobserve(e.target)
        const s = e.target as HTMLElement
        s.classList.add('is-lit')
        const n = s.querySelector<HTMLElement>('.sector7__n')
        if (!n) return
        const final = n.textContent || ''
        const t0 = performance.now()
        const dur = 760
        const step = (t: number) => {
          const k = Math.min(1, (t - t0) / dur)
          const fixed = Math.floor(final.length * k)
          let out = ''
          for (let i = 0; i < final.length; i++)
            out += i < fixed || final[i] === ' ' ? final[i] : glyphs[(Math.random() * glyphs.length) | 0]
          n.textContent = out
          if (k < 1) requestAnimationFrame(step)
          else n.textContent = final
        }
        requestAnimationFrame(step)
      })
    },
    { rootMargin: '0px 0px -12% 0px' },
  )
  els.forEach((s) => io.observe(s))
}

/* ---------------------------------------------------------------- moneda */
function currency(reduced: boolean): void {
  document.querySelectorAll<HTMLElement>('.cur').forEach((cur) => {
    if (cur.querySelector('.cur__thumb')) return
    const thumb = document.createElement('span')
    thumb.className = 'cur__thumb'
    thumb.setAttribute('aria-hidden', 'true')
    cur.prepend(thumb)
    cur.classList.add('has-thumb')
    const place = () => {
      const on = cur.querySelector<HTMLElement>('[aria-checked="true"]')
      if (!on) return
      thumb.style.width = `${on.offsetWidth}px`
      thumb.style.transform = `translate3d(${on.offsetLeft}px,0,0)`
    }
    new MutationObserver(place).observe(cur, { subtree: true, attributes: true, attributeFilter: ['aria-checked'] })
    addEventListener('resize', place, { passive: true })
    if (reduced) thumb.style.transition = 'none'
    requestAnimationFrame(place)
    document.fonts?.ready.then(place)
  })
}

/* ---------------------------------------------------------------- agenda */
function bookChrome(): void {
  const frame = document.getElementById('calFrame')
  if (!frame || frame.previousElementSibling?.classList.contains('book__chrome')) return
  const bar = document.createElement('div')
  bar.className = 'book__chrome'
  bar.setAttribute('aria-hidden', 'true')
  bar.innerHTML =
    '<span class="book__chrome-l"><i class="live7"></i>CAL.COM</span>' +
    '<span class="book__chrome-c">45 MIN · GOOGLE MEET</span>' +
    '<span class="book__chrome-r">UTC−5 · CALI</span>'
  frame.before(bar)
}

/* ---------------------------------------------------------------- pie */
function tiltBrand(): void {
  const brand = document.querySelector<HTMLElement>('.footer__brand')
  const logo = brand?.querySelector<SVGElement | HTMLElement>('svg, img')
  if (!brand || !logo) return
  let raf = 0, rx = 0, ry = 0
  const apply = () => {
    raf = 0
    logo.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
  }
  brand.addEventListener('pointermove', (e) => {
    const r = logo.getBoundingClientRect()
    ry = ((e.clientX - r.left) / r.width - 0.5) * 10
    rx = (0.5 - (e.clientY - r.top) / r.height) * 8
    raf ||= requestAnimationFrame(apply)
  })
  brand.addEventListener('pointerleave', () => {
    rx = ry = 0
    raf ||= requestAnimationFrame(apply)
  })
}

/* ---------------------------------------------------------------- linterna */
/** La luz de la nave sobre el fondo del epílogo: sigue al puntero (o se mece con el scroll en el teléfono). */
function lamp(): void {
  const epi = document.querySelector<HTMLElement>('.epi--fondo')
  if (!epi || epi.querySelector('.lamp8')) return
  const l = document.createElement('span')
  l.className = 'lamp8'
  l.setAttribute('aria-hidden', 'true')
  epi.prepend(l)
  let raf = 0, x = 70, y = 30, cx = 70, cy = 30
  const tick = () => {
    cx += (x - cx) * 0.08
    cy += (y - cy) * 0.08
    l.style.setProperty('--lx', `${cx.toFixed(2)}%`)
    l.style.setProperty('--ly', `${cy.toFixed(2)}%`)
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.05 ? requestAnimationFrame(tick) : 0
  }
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
  if (fine)
    addEventListener(
      'pointermove',
      (e) => {
        x = (e.clientX / innerWidth) * 100
        y = (e.clientY / innerHeight) * 100
        raf ||= requestAnimationFrame(tick)
      },
      { passive: true },
    )
  else
    addEventListener(
      'scroll',
      () => {
        x = 50 + Math.sin(scrollY / 900) * 30
        y = 28 + Math.cos(scrollY / 1300) * 10
        raf ||= requestAnimationFrame(tick)
      },
      { passive: true },
    )
}
