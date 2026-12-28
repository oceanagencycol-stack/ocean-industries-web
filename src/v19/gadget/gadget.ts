/**
 * Ocean Gadget en la portada: el disco en 3D (cuadros calculados con Blender, tools/v19/gadget) y su pantalla viva encima.
 *
 * - En computador (`og--cine`) la escena se queda fija mientras la cámara avanza con el scroll: de cerca, entero, abierto
 *   por capas y de frente, con la pantalla lista para tocarla.
 * - En teléfono, tableta o ventana angosta no se retiene el scroll: corre una vez un video corto y termina igual.
 * - Con movimiento reducido o ahorro de datos no hay película: la foto de frente con la misma pantalla.
 *
 * La pantalla es un lienzo aparte que se deforma a las cuatro esquinas del vidrio (proyectar.ts) y se suma a la foto, así
 * conserva los reflejos y el texto queda nítido en cualquier idioma. Aquí está la escena; lo que el gadget entiende y hace
 * está en vivo.ts (y de ahí en sistema.ts, entiende.ts, pantalla.ts y voz.ts).
 */
import { calm, clamp, damp, loop, onTick, scrollToY, smooth, stickyProgress } from '../../pilotos/comun/scroll'
import { LANG } from '../../pilotos/c/i18n'
import { Cuadros } from './cuadros'
import { CAPAS, PANTALLA, VERSION } from './datos'
import { LADO } from './pantalla'
import { css3d, deVuelta, llevar, proyeccion, type M3, type Punto } from './proyectar'
import { TEXTOS } from './textos'
import { encender } from './vivo'

const medio = (f: string) => `/v17/gadget/${f}?${VERSION}`
const FIN = 103
/** grados entre dos cuadros de la vuelta */
const PASO = 2.8
const BASE = 540
/** el anillo de luz va por fuera de la pantalla: su lienzo mide 1,47 veces el de ella (5,6 y 3,8 cm de radio) */
const ARO = 640
const [LEJOS, CERCA] = [LADO / 2 + (LADO / 2) * (5.6 / 3.8), LADO / 2 - (LADO / 2) * (5.6 / 3.8)]
/** en qué parte del recorrido va cada cuadro: se detiene con el disco entero, abierto y de frente */
const LUGAR = [0, 0.19, 0.3, 0.52, 0.7, 0.93]
const CUADRO = [0, 40, 46, 70, 80, FIN]
/** adónde lleva cada botón de la escena */
const ACTOS = [0.24, 0.6, 0.97]

const cuadroEn = (p: number) => {
  for (let i = 1; i < LUGAR.length; i++) if (p <= LUGAR[i]) return CUADRO[i - 1] + ((CUADRO[i] - CUADRO[i - 1]) * (p - LUGAR[i - 1])) / (LUGAR[i] - LUGAR[i - 1])
  return FIN
}
/** el cuadro de la vuelta que corresponde a un giro en grados (0 es de frente) */
const cuadroGiro = (g: number) => {
  const k = clamp(Math.round(g / PASO), -10, 10)
  return k ? 113 + k + (k < 0 ? 1 : 0) : FIN
}
const crear = <K extends keyof HTMLElementTagNameMap>(t: K, clase: string, texto = '') => Object.assign(document.createElement(t), { className: clase, textContent: texto })

export function montarGadget(og: HTMLElement): void {
  const escena = og.querySelector<HTMLElement>('[data-og-escena]')!
  const caja = og.querySelector<HTMLElement>('[data-og-caja]')!
  const prueba = og.querySelector<HTMLElement>('[data-og-prueba]')!
  const modos = [...og.querySelectorAll<HTMLButtonElement>('[data-mode]')]
  const actos = [...og.querySelectorAll<HTMLButtonElement>('[data-acto-ir]')]
  const partes = [...og.querySelectorAll<HTMLElement>('[data-capa]')]
  const ancho = matchMedia('(min-width: 1000px) and (min-height: 540px) and (hover: hover) and (pointer: fine)')
  let sinCine = calm || !('createImageBitmap' in window)

  // ---- las piezas que pone el JS: los cuadros, la foto nítida del final y la pantalla ----
  const film = crear('canvas', 'og__film')
  const quieta = crear('img', 'og__quieta')
  const pantalla = crear('canvas', 'og__pantalla')
  const aro = crear('div', 'og__aro')
  aro.append(crear('i', ''))
  quieta.alt = ''
  quieta.decoding = 'async'
  pantalla.setAttribute('role', 'img')
  pantalla.setAttribute('aria-label', TEXTOS[LANG].pantalla)
  pantalla.width = pantalla.height = Math.round(BASE * clamp(devicePixelRatio || 1, 1.4, 2))
  caja.append(film, quieta, aro, pantalla)
  const cf = film.getContext('2d', { alpha: true })!

  // ---- lo que entiende y hace ----
  const vivo = encender({ og, caja, prueba, modos, lienzo: pantalla, aro, despierta: () => loop.wake(500), fija: () => og.classList.contains('og--cine') })

  // ---- la pantalla: se dibuja solo cuando se ve ----
  let matriz: M3 | null = null
  let aVista = 0 // cuánto se ve la pantalla (0 a 1)
  let ultimo = -1
  function ubicar(n: number, x: number, y: number, k: number, w: number, h: number, ver: number) {
    const m = PANTALLA[n]
    if (!m || ver <= 0.001) {
      if (aVista) pantalla.style.opacity = aro.style.opacity = '0'
      aVista = 0
      matriz = null
      return
    }
    const puntos: Punto[] = [0, 2, 4, 6].map((j) => [x + m[j] * w * k, y + m[j + 1] * h * k])
    matriz = proyeccion(puntos, LADO)
    if (!aVista) vivo.pinta(1)
    aVista = ver
    vivo.mide(Math.hypot(puntos[1][0] - puntos[0][0], puntos[1][1] - puntos[0][1]))
    pantalla.style.transform = css3d(proyeccion(puntos, BASE))
    const m3 = matriz
    aro.style.transform = css3d(proyeccion([[CERCA, CERCA], [LEJOS, CERCA], [LEJOS, LEJOS], [CERCA, LEJOS]].map((p) => llevar(m3, p as [number, number])), ARO))
    pantalla.style.opacity = aro.style.opacity = ver.toFixed(3)
  }

  // ---- girarlo y tocarlo ----
  let giro = 0
  let meta = 0
  let dedo: { id: number; x: number; y: number; g: number; mueve: boolean } | null = null
  const listo = () => aVista > 0.9
  const donde = (e: PointerEvent): Punto => {
    const r = caja.getBoundingClientRect()
    return matriz ? deVuelta(matriz, e.clientX - r.left, e.clientY - r.top) : [-1, -1]
  }
  caja.addEventListener('pointerdown', (e) => {
    if (!listo() || dedo || e.button) return
    dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, g: giro, mueve: false }
    vivo.baja(...donde(e), e.pointerType !== 'mouse')
    despierta()
  })
  caja.addEventListener('pointermove', (e) => {
    if (!dedo) {
      if (e.pointerType === 'mouse') caja.style.cursor = !listo() ? '' : vivo.pasa(...donde(e)) ? 'pointer' : 'grab'
      return
    }
    if (e.pointerId !== dedo.id) return
    const dx = e.clientX - dedo.x
    if (!dedo.mueve && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(e.clientY - dedo.y)) {
      dedo.mueve = true
      vivo.cancela()
      caja.setPointerCapture(e.pointerId)
      caja.style.cursor = 'grabbing'
      pideGiro()
    }
    if (dedo.mueve) meta = clamp(dedo.g - (dx / caja.clientWidth) * (cine() ? 150 : 90), -28, 28)
    despierta()
  })
  const suelta = (e: PointerEvent) => {
    if (!dedo || e.pointerId !== dedo.id) return
    const d = dedo
    dedo = null
    meta = 0
    caja.style.cursor = ''
    if (d.mueve || e.type !== 'pointerup') vivo.cancela()
    else vivo.sube(...donde(e))
    despierta()
  }
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) caja.addEventListener(ev, suelta)
  caja.addEventListener('pointerleave', () => !dedo && vivo.pasa(-1, -1))
  // con el dedo quieto encima, el teléfono ofrecería guardar la foto
  caja.addEventListener('contextmenu', (e) => e.preventDefault())

  // ---- los medios, cada uno cuando hace falta ----
  let cuadros: Cuadros | null = null
  let vuelta: Cuadros | null = null
  let video: HTMLVideoElement | null = null
  let visto = false // ya terminó (o se saltó) el video del teléfono
  const cine = () => og.classList.contains('og--cine')
  function pideFoto(veces = 2) {
    if (quieta.src && veces === 2) return
    quieta.onload = () => (og.classList.add('is-nitida'), despierta())
    // si la foto no baja, se pide otra vez; y si tampoco, la pantalla llega igual: con ella se puede hacer todo
    quieta.onerror = () => {
      if (veces) setTimeout(() => (quieta.removeAttribute('srcset'), quieta.removeAttribute('src'), pideFoto(veces - 1)), 1500)
      else og.classList.add('is-nitida'), despierta()
    }
    quieta.sizes = cine() ? '1500px' : '130vw'
    if (veces) quieta.srcset = `${medio('frente-1200.webp')} 1200w, ${medio('frente-2400.webp')} 2400w`
    quieta.src = medio('frente-1200.webp')
  }
  function pideCine() {
    if (cuadros || sinCine) return
    cuadros = new Cuadros(medio('cine.bin'), () => ((ultimo = -1), despierta()), 18, FIN)
    const trae = (veces: number): Promise<void> =>
      cuadros!.cargar().then(() => pideFoto(), (e: Error) => {
        // con el primer tramo del archivo ya está todo el recorrido, aunque avance a saltos
        if (cuadros!.tiene(FIN)) return pideFoto()
        // si esperó y no llegó nada, no se hace esperar otra vez
        if (veces && !(e.name === 'AbortError' && cuadros!.vacio)) return new Promise<void>((ok) => setTimeout(ok, 1200)).then(() => trae(veces - 1))
        // sin la película (red o formato) queda la versión quieta, que funciona igual
        sinCine = true
        enSuSitio(acomoda)
      })
    void trae(1)
  }
  function pideGiro() {
    if (cine() || vuelta) return
    vuelta = new Cuadros(medio('giro.bin'), () => ((ultimo = -1), despierta()), 21)
    vuelta.cargar().catch(() => {})
  }
  function correVideo() {
    if (video || visto) return
    pideFoto()
    const acaba = () => {
      if (visto) return
      visto = true
      og.classList.add('is-listo')
      despierta()
      setTimeout(() => video?.remove(), 900)
    }
    if (calm) return acaba()
    const v = (video = crear('video', 'og__video'))
    v.muted = v.playsInline = true
    v.disablePictureInPicture = true
    v.tabIndex = -1
    v.setAttribute('aria-hidden', 'true')
    const tipos = ['webm', 'mp4']
    for (const t of tipos) v.append(Object.assign(document.createElement('source'), { src: medio(`disco.${t}`), type: `video/${t}` }))
    v.lastElementChild!.addEventListener('error', acaba)
    v.addEventListener('playing', () => og.classList.add('is-video'))
    v.addEventListener('ended', acaba)
    caja.insertBefore(v, quieta)
    v.play().catch(acaba)
    // si la red no alcanza a empezarlo, no se espera
    setTimeout(() => !og.classList.contains('is-video') && acaba(), 4500)
  }

  // ---- cómo se acomoda el aparato en la escena, según el cuadro ----
  type Plano = [k: number, cx: number, cy: number, X: number, Y: number]
  function plano(f: number, w: number, h: number): Plano {
    const A = escena.clientWidth, H = escena.clientHeight
    // la parte del cuadro que ocupa el aparato (cx, cy, an, al) dentro de una caja de la escena (X, Y, AN, AL)
    const pon = (cx: number, cy: number, an: number, al: number, X: number, Y: number, AN: number, AL: number): Plano => [Math.min((A * AN) / (an * w), (H * AL) / (al * h)), cx, cy, A * X, H * Y]
    const cerca: Plano = [Math.max(A / w, H / h) * 1.12, 0.5, 0.5, A / 2, H / 2]
    const entero = pon(0.5, 0.53, 0.69, 0.68, 0.705, 0.54, 0.53, 0.68)
    // en ventanas angostas se corre a la izquierda: a la derecha van los nombres de las capas
    const abierto = pon(0.5, 0.5, 0.36, 0.93, A < 1140 ? 0.52 : 0.56, 0.5, 0.34, 0.8)
    const frente = pon(0.5, 0.48, 0.55, 0.86, 0.71, 0.52, 0.48, 0.77)
    const mezcla = (a: Plano, b: Plano, t: number) => a.map((v, i) => (i ? v + (b[i] - v) * t : v * (b[0] / v) ** t)) as Plano
    if (f < 40) return mezcla(cerca, entero, smooth(12, 40, f))
    if (f < 70) return mezcla(entero, abierto, smooth(45, 69, f))
    return mezcla(abierto, frente, smooth(79, FIN, f))
  }

  // ---- cada cuadro ----
  let f = -1
  let dentro = false
  /** el aparato está en la mitad de la ventana */
  let enMira = false
  let acto = -1
  /** el próximo cuadro, cuando lo único que cambia es la pantalla */
  let cita = 0
  let antes = 0
  const vars = new Map<string, string>()
  const pon = (n: string, v: number, d = 3) => {
    const s = v.toFixed(d)
    if (vars.get(n) !== s) (vars.set(n, s), escena.style.setProperty(n, s))
  }
  const despierta = () => loop.wake(500)

  /** los dos dicen si la escena todavía se está moviendo */
  function pasoCine(dt: number): boolean {
    const p = stickyProgress(og)
    const r = og.getBoundingClientRect()
    pon('--m', smooth(0, 1, Math.max(clamp(r.top / innerHeight), clamp(1 - r.bottom / innerHeight))))
    const obj = cuadroEn(p)
    f = f < 0 || calm ? obj : damp(f, obj, 13, dt)
    if (Math.abs(f - obj) < 0.03) f = obj
    giro = Math.abs(giro - meta) < 0.05 ? meta : damp(giro, meta, 9, dt)
    pon('--a', 1 - smooth(0.27, 0.34, p))
    pon('--b', smooth(0.355, 0.43, p) * (1 - smooth(0.73, 0.785, p)))
    pon('--c', smooth(0.795, 0.875, p))
    const n = p < 0.34 ? 0 : p < 0.8 ? 1 : 2
    if (n !== acto) {
      acto = n
      escena.dataset.acto = String(n)
      actos.forEach((b, i) => (i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')))
    }
    const pide = f > FIN - 0.5 && (giro || meta) ? cuadroGiro(giro) : Math.round(f)
    const c = cuadros?.dame(pide)
    if (c) {
      const { w, h } = cuadros!
      const [k, cx, cy, X, Y] = plano(Math.min(f, FIN), w, h)
      const d = Math.min(devicePixelRatio || 1, 1.5)
      const A = Math.round(escena.clientWidth * d), H = Math.round(escena.clientHeight * d)
      const x = X - cx * w * k, y = Y - cy * h * k
      const clave = c.n * 1e6 + Math.round(k * 1e4) + x * 7 + y * 3 + A + H
      if (clave !== ultimo) {
        ultimo = clave
        if (film.width !== A || film.height !== H) (film.width = A), (film.height = H)
        else cf.clearRect(0, 0, A, H)
        cf.imageSmoothingQuality = 'high'
        cf.drawImage(c.img, x * d, y * d, w * k * d, h * k * d)
        og.classList.add('is-film')
        quieta.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${((w * k) / 1200).toFixed(5)})`
        ubicar(c.n, x, y, k, w, h, smooth(96, 102, Math.min(c.n, FIN)))
        // los nombres de las capas siguen a su pieza
        const capas = CAPAS[c.n]
        if (capas) {
          const col = x + 0.76 * w * k
          pon('--col', Math.min(236, escena.clientWidth - col - 22), 0)
          partes.forEach((li, i) => {
            const de = x + capas[i][0] * w * k
            li.style.transform = `translate(${col.toFixed(1)}px,${(y + capas[i][1] * h * k).toFixed(1)}px)`
            li.style.setProperty('--w', `${(col - de - 22).toFixed(1)}px`)
          })
        }
      }
      pon('--q', c.n === FIN && f > FIN - 0.02 && og.classList.contains('is-nitida') ? 1 : 0)
    }
    return f !== obj || giro !== meta || Boolean(dedo)
  }

  function pasoQuieto(dt: number): boolean {
    giro = Math.abs(giro - meta) < 0.05 ? meta : damp(giro, meta, 9, dt)
    const w = 1280, h = 800
    const k = caja.clientWidth / (0.5625 * w)
    const x = caja.clientWidth / 2 - 0.5 * w * k, y = caja.clientHeight / 2 - 0.485 * h * k
    quieta.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${((w * k) / 1200).toFixed(5)})`
    const listoYa = visto && og.classList.contains('is-nitida')
    const n = cuadroGiro(giro)
    const c = n === FIN ? null : vuelta?.dame(n)
    const girado = Boolean(c && listoYa)
    film.style.opacity = girado ? '1' : '0'
    if (girado && c!.n !== ultimo) {
      ultimo = c!.n
      if (film.width !== vuelta!.w) (film.width = vuelta!.w), (film.height = vuelta!.h)
      cf.drawImage(c!.img, 0, 0, film.width, film.height)
    }
    const ver = listoYa ? Math.min(1, aVista + dt * 2.2 + (calm ? 1 : 0)) : 0
    ubicar(girado ? c!.n : FIN, x, y, k, w, h, ver)
    return listoYa && (ver < 1 || giro !== meta || Boolean(dedo))
  }

  onTick((_, dt) => {
    if (!dentro) return
    const mueve = cine() ? pasoCine(dt) : pasoQuieto(dt)
    // el botón de contacto se aclara mientras tiene la escena oscura debajo
    const r = og.getBoundingClientRect()
    document.documentElement.classList.toggle('og-oscuro', r.top < innerHeight - 90 && r.bottom > innerHeight - 30)
    // el micrófono y la voz se apagan cuando la escena se va
    vivo.visible(aVista > 0.3 && r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2)
    // con la escena quieta, el próximo cuadro se pide cuando la pantalla lo necesite, no 60 veces por segundo
    const v = cine() ? r : caja.getBoundingClientRect(), ya = performance.now()
    enMira = v.top < innerHeight * 0.6 && v.bottom > innerHeight * 0.4
    const falta = aVista > 0 && v.bottom > 0 && v.top < innerHeight ? vivo.pinta(Math.min(0.3, antes ? (ya - antes) / 1000 : dt)) : Infinity
    antes = ya
    clearTimeout(cita)
    loop.hold('gadget', !document.hidden && (mueve || !falta))
    if (!mueve && falta && falta < Infinity && !document.hidden) cita = window.setTimeout(() => loop.wake(0), falta)
  })

  // ---- los botones que llevan a cada parte y el teclado ----
  const irA = (p: number, ya = false) => scrollToY(og.getBoundingClientRect().top + scrollY + p * (og.offsetHeight - innerHeight), ya)
  actos.forEach((b, i) => b.addEventListener('click', () => irA(ACTOS[i])))
  prueba.addEventListener('focusin', (e) => {
    if (cine() && stickyProgress(og) < 0.9 && (e.target as HTMLElement).matches(':focus-visible')) irA(ACTOS[2], true)
  })
  // la consola se ve un poco antes que la pantalla: al usarla, la escena termina de llegar
  prueba.addEventListener('click', () => cine() && stickyProgress(og) < 0.93 && irA(ACTOS[2]))

  function acomoda() {
    const si_ = ancho.matches && !sinCine
    og.classList.toggle('og--cine', si_)
    og.classList.add('og--viva')
    ultimo = f = -1
    vars.clear()
    if (!si_) {
      escena.removeAttribute('style')
      partes.forEach((li) => li.removeAttribute('style'))
      escena.dataset.acto = '2'
      // si se pasó a la versión quieta con la sección ya a la vista, el video y la prueba arrancan igual
      if (!visto) io.unobserve(caja), io.observe(caja)
    } else acto = -1
    if (dentro) arranca()
    despierta()
  }
  /** al pasar de una versión a la otra la sección cambia de alto: quien iba por ahí, o más abajo, sigue mirando lo mismo */
  function enSuSitio(cambia: () => void) {
    const r = og.getBoundingClientRect(), medio = innerHeight / 2
    cambia()
    if (r.top < medio && r.bottom > medio) return scrollToY(caja.getBoundingClientRect().top + scrollY - 72, true)
    if (r.bottom > medio) return
    // hay navegadores que ya lo corrigen solos: se mira después y se corrige lo que falte
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const falta = og.getBoundingClientRect().bottom - r.bottom
        if (Math.abs(falta) > 4) scrollToY(scrollY + falta, true)
      }),
    )
  }
  const arranca = () => (cine() ? pideCine() : undefined)
  ancho.addEventListener('change', () => enSuSitio(acomoda))
  let ancho0 = innerWidth
  addEventListener('resize', () => {
    ultimo = -1
    despierta()
    const giro_ = Math.abs(innerWidth - ancho0) > 80, seguia = enMira
    ancho0 = innerWidth
    if (!giro_ || !seguia || cine()) return
    // al girar el teléfono la página cambia de alto y Safari no guarda el sitio: quien lo estaba usando lo sigue viendo
    setTimeout(() => {
      const k = caja.getBoundingClientRect()
      if (k.bottom < innerHeight * 0.4 || k.top > innerHeight * 0.6) scrollToY(k.top + scrollY - Math.max(12, (innerHeight - k.height) / 2), true)
    }, 150)
  })
  document.addEventListener('visibilitychange', () => document.hidden && loop.hold('gadget', false))

  // de lejos se piden los cuadros; al verse, corre
  new IntersectionObserver(
    ([e]) => {
      dentro = e.isIntersecting
      if (dentro) arranca(), despierta()
      else {
        loop.hold('gadget', false)
        document.documentElement.classList.remove('og-oscuro')
        vivo.visible(false)
        cuadros?.soltar()
        ultimo = -1
      }
    },
    { rootMargin: '110% 0px' },
  ).observe(og)
  const io = new IntersectionObserver(
    ([e]) => {
      // en un celular acostado el aparato puede no caber entero: basta con que ocupe casi toda la ventana
      if (cine() || !(e.intersectionRatio >= 0.55 || e.intersectionRect.height > innerHeight * 0.7)) return
      io.disconnect()
      correVideo()
    },
    { threshold: [0.2, 0.3, 0.4, 0.55] },
  )

  acomoda()
}
