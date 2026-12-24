/**
 * La portada (v20): tres escenas y la línea de agua. El scroll sube el agua: por debajo de la línea ya se ve la escena que
 * sigue. Las flechas y los tres verbos hacen lo mismo sin scroll. La entrada de la página es el mismo gesto: el símbolo se
 * cierra sobre un fondo claro y el agua lo cubre. Con movimiento reducido no hay agua ni recorrido: las escenas cambian.
 */
import { $, $$, espera, irA, LANG, lim, mezcla, raiz } from './base'
import { crearAgua } from './agua'
import { quieto } from './quieto'
import type { Tonos } from './cabecera'

const FASES = [
  [0.1, 0.43],
  [0.57, 0.9],
] // tramo de scroll en que sube el agua
const PARADAS = [0, 0.5, 0.95] // dónde descansa cada escena
const COLOR = ['#1951fc', '#0b2cb1', '#8cc4fb'] // el agua de cada escena
const DE = { es: 'de', en: 'of', zh: '/' }[LANG]

export function iniciarPortada(tonos: (t: Tonos) => void) {
  const sec = $('.portada')
  const esc = $('.escena', sec)
  const pases = $$('.pase', esc)
  const looks = pases.map((p) => p.firstElementChild as HTMLElement)
  const vivo = $('#look-vivo')
  const cubierta = $('.cubierta', esc)
  const lienzo = $<HTMLCanvasElement>('.agua', esc)
  const agua = quieto ? null : crearAgua(lienzo)
  let W = 0, H = 0, y0 = 0, y1 = 0, alto = 0, arriba = 0
  let obj = 0, cur = 0, t = 0, antes = 0, raf = 0, actual = -1, visible = true, rapidez = 0
  let intro: { p: number; avanzar(ahora: number): void } | null = null

  // ───────── las escenas como imagen, para que el agua las pueda doblar ─────────
  const trazos = $$<SVGPathElement>('.marca path', looks[0]).map((p) => new Path2D(p.getAttribute('d')!))
  const vb = $<SVGSVGElement>('.marca svg', looks[0]).viewBox.baseVal
  const mitades = $$<SVGPathElement>('.cubierta path', esc).map((p) => new Path2D(p.getAttribute('d')!))
  const vbS = $<SVGSVGElement>('.cubierta svg', esc).viewBox.baseVal
  const nuevo = () => {
    const c = document.createElement('canvas')
    const d = Math.min(devicePixelRatio || 1, 1.5, 2600 / Math.max(W, H))
    c.width = Math.round(W * d)
    c.height = Math.round(H * d)
    const g = c.getContext('2d', { alpha: false })!
    g.scale(c.width / W, c.height / H)
    return [c, g] as const
  }
  /** la caja de un elemento dentro de la escena, sin transformaciones del pase */
  const caja = (el: Element) => {
    const r = el.getBoundingClientRect()
    const b = el.closest('.look, .cubierta')!.getBoundingClientRect()
    return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height }
  }
  /** un `linear-gradient(...)` de CSS, de arriba abajo, en el lienzo */
  const piso = (g: CanvasRenderingContext2D, el: Element) => {
    const css = getComputedStyle(el).backgroundImage
    const pasos = [...css.matchAll(/(rgba?\([^)]+\))\s*([\d.]+)%/g)]
    if (!pasos.length) return
    const l = g.createLinearGradient(0, 0, 0, H)
    pasos.forEach(([, c, p]) => l.addColorStop(lim(+p / 100), c))
    g.fillStyle = l
    g.fillRect(0, 0, W, H)
  }
  const radial = (g: CanvasRenderingContext2D, el: Element) => {
    const css = getComputedStyle(el).backgroundImage
    const m = css.match(/radial-gradient\(([\d.]+)% ([\d.]+)% at ([\d.]+)% ([\d.]+)%/)
    const pasos = [...css.matchAll(/(rgba?\([^)]+\))\s*([\d.]+)%/g)]
    if (!m || !pasos.length) {
      g.fillStyle = getComputedStyle(el).backgroundColor
      g.fillRect(0, 0, W, H)
      return
    }
    const [rx, ry, cx, cy] = m.slice(1).map((v) => +v / 100)
    g.save()
    g.translate(cx * W, cy * H)
    g.scale(rx * W, ry * H)
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    pasos.forEach(([, c, p]) => r.addColorStop(lim(+p / 100), c))
    g.fillStyle = r
    g.fillRect(-20, -20, 40, 40)
    g.restore()
  }
  const imagen = (g: CanvasRenderingContext2D, im: HTMLImageElement) => {
    const r = caja(im)
    const k = Math.max(r.w / im.naturalWidth, r.h / im.naturalHeight)
    const w = im.naturalWidth * k, h = im.naturalHeight * k
    g.save()
    g.beginPath()
    g.rect(r.x, r.y, r.w, r.h)
    g.clip()
    g.drawImage(im, r.x + (r.w - w) / 2, r.y + (r.h - h) / 2, w, h)
    g.restore()
  }
  const componer = (i: number) => {
    const l = looks[i], im = $<HTMLImageElement>('img', l)
    if (!agua || !im.complete || !im.naturalWidth || !W) return
    const [c, g] = nuevo()
    radial(g, l)
    imagen(g, im)
    piso(g, $('.piso', l))
    const m = caja($('.marca svg', l))
    g.translate(m.x, m.y)
    g.scale(m.w / vb.width, m.h / vb.height)
    g.translate(-vb.x, -vb.y)
    g.fillStyle = getComputedStyle(l).color
    trazos.forEach((p) => g.fill(p, 'evenodd'))
    agua.textura('e' + i, c)
  }
  const componerCubierta = () => {
    if (!agua || !W) return
    const [c, g] = nuevo()
    g.fillStyle = getComputedStyle(cubierta).backgroundColor
    g.fillRect(0, 0, W, H)
    const m = caja($('svg', cubierta))
    g.translate(m.x, m.y)
    g.scale(m.w / vbS.width, m.h / vbS.height)
    g.translate(-vbS.x, -vbS.y)
    g.fillStyle = getComputedStyle(cubierta).color
    mitades.forEach((p) => g.fill(p))
    agua.textura('tapa', c)
  }
  let armar = 0
  const luego = (window as Window & { requestIdleCallback?: (f: () => void, o?: object) => number }).requestIdleCallback
  const rehacer = (ms: number) => {
    clearTimeout(armar)
    armar = window.setTimeout(() => {
      const uno = (i: number) => {
        if (i > 2) return despertar()
        componer(i)
        luego ? luego(() => uno(i + 1), { timeout: 400 }) : setTimeout(() => uno(i + 1), 30)
      }
      uno(0)
    }, ms)
  }
  looks.forEach((l) => $<HTMLImageElement>('img', l).addEventListener('load', () => rehacer(60)))

  // ───────── el recorrido ─────────
  function poner(i: number, p: number): number | null {
    const w = pases[i]
    w.classList.toggle('cerrado', p <= 0)
    w.classList.toggle('abierto', p >= 1)
    if (p <= 0 || p >= 1) {
      w.style.transform = looks[i].style.transform = ''
      return null
    }
    const y = mezcla(y0, y1, p)
    const corte = Math.max(0, y)
    w.style.transform = `translate3d(0,${corte.toFixed(2)}px,0)`
    looks[i].style.transform = `translate3d(0,${(-corte).toFixed(2)}px,0)`
    return y
  }
  function pintar(dt: number): boolean {
    const p = intro ? [intro.p, 0, 0] : [1, ...FASES.map(([a, b]) => lim((cur - a) / (b - a)))]
    let y: number | null = null
    let alta = 0
    p.forEach((v, i) => {
      const q = poner(i, v)
      if (q != null) y = q
      if (v > 0) alta = i
    })
    pases.forEach((w, i) => w.classList.toggle('tapado', i < alta && (p[alta] >= 1 || i < alta - 1)))
    if (agua) {
      const a = intro ? 'tapa' : 'e' + (alta - 1), b = 'e' + alta
      const hay = y != null && agua.tiene(a) && agua.tiene(b)
      agua.ver(hay)
      if (hay) {
        const fuerza = lim(0.32 + rapidez * 0.9 + 0.38 * Math.sin(Math.PI * p[alta]))
        // la cara de Juan nunca se dobla: de la barbilla para arriba, el agua solo la cubre
        const cara = H * (W / H < 0.75 ? 0.46 : 0.5)
        agua.pintar({ a, b, y: y!, t: t + p[alta] * 2.4 + alta * 3, fuerza, color: COLOR[alta], luz: alta === 2 ? 0.7 : 1, cuida: [alta === 1 ? cara : -999, alta === 0 ? cara : -999], dt })
      }
    }
    const tono = (i: number) => looks[i].dataset.tono!
    tonos(y == null ? { arriba: tono(alta), abajo: tono(alta), y: -1 } : { arriba: alta ? tono(alta - 1) : 'claro', abajo: tono(alta), y })
    marcar(cur < 0.28 ? 0 : cur < 0.74 ? 1 : 2)
    return y != null
  }
  function marcar(k: number) {
    if (k === actual) return
    const primera = actual < 0
    actual = k
    looks.forEach((l, i) => {
      l.inert = i !== k
      if (i !== k) l.setAttribute('aria-hidden', 'true')
      else l.removeAttribute('aria-hidden')
    })
    if (!primera) vivo.textContent = `${looks[k].getAttribute('aria-label')}, ${k + 1} ${DE} 3`
  }
  function cuadro(ahora: number) {
    raf = 0
    const dt = lim((ahora - antes) / 1000, 0, 0.05)
    antes = ahora
    t += dt
    intro?.avanzar(ahora)
    const previo = cur
    cur += (obj - cur) * (1 - Math.exp(-dt * 10))
    if (Math.abs(obj - cur) < 0.0004) cur = obj
    if (dt) rapidez += (lim((Math.abs(cur - previo) / dt) * 1.1) - rapidez) * (1 - Math.exp(-dt * 6))
    const activa = pintar(dt)
    if (visible && !document.hidden && (intro || activa || cur !== obj)) raf = requestAnimationFrame(cuadro)
  }
  function despertar() {
    if (raf) return
    antes = performance.now()
    raf = requestAnimationFrame(cuadro)
  }
  const leerScroll = () => {
    obj = alto > 0 ? lim((scrollY - arriba) / alto) : 0
    if (visible || Math.abs(obj - cur) > 0.001) despertar()
  }
  function medir() {
    const w = esc.clientWidth, h = esc.clientHeight
    arriba = sec.offsetTop
    alto = quieto ? 0 : sec.offsetHeight - h
    if (w !== W || h !== H) {
      const primera = !W
      W = w
      H = h
      agua?.medir(W, H)
      y0 = H + (agua ? agua.arriba : 0)
      y1 = agua ? -agua.abajo : 0
      if (intro) componerCubierta()
      rehacer(primera ? 0 : 220)
    }
    leerScroll()
  }

  // ───────── flechas y verbos ─────────
  const paso = (k: number) => (Math.abs(k - actual) > 1 ? 2300 : 1450)
  const ir = (k: number) => {
    k = lim(k, 0, 2)
    if (quieto) {
      cur = obj = PARADAS[k]
      pases.forEach((_, i) => poner(i, i <= k ? 1 : 0))
      pases.forEach((w, i) => w.classList.toggle('tapado', i < k))
      marcar(k)
      tonos({ arriba: looks[k].dataset.tono!, abajo: looks[k].dataset.tono!, y: -1 })
      return
    }
    // El tramo en que nada se mueve se salta: el agua responde en cuanto se toca
    const a = alto > 0 ? lim((scrollY - arriba) / alto) : 0
    const hoy = Math.max(0, actual)
    const y = (v: number) => arriba + alto * v
    if (hoy === k) return irA(y(PARADAS[k]), 500)
    const ida = k > hoy
    const desde = ida ? Math.max(a, FASES[hoy][0]) : Math.min(a, FASES[hoy - 1][1])
    const hasta = ida ? FASES[k - 1][1] + 0.004 : FASES[k][0] - 0.004
    irA(y(hasta), paso(k), y(desde), y(PARADAS[k]))
  }
  sec.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-ir],[data-mover]')
    if (!b) return
    const k = b.dataset.ir != null ? +b.dataset.ir : actual + +b.dataset.mover!
    const ms = paso(k) + 60
    ir(k)
    // Con teclado, el foco pasa al control equivalente de la escena que llega
    if ((e as MouseEvent).detail === 0)
      void espera(quieto ? 30 : ms).then(() => {
        const l = looks[lim(k, 0, 2)]
        const igual = b.dataset.mover ? l.querySelector<HTMLElement>(`[data-mover="${b.dataset.mover}"]:not(:disabled)`) : null
        ;(igual || $<HTMLElement>('.accion', l)).focus({ preventScroll: true })
      })
  })

  // ───────── la entrada ─────────
  if (raiz.classList.contains('intro') && agua) {
    const t0 = performance.now(), dur = 1500, foto = $<HTMLImageElement>('img', looks[0])
    let ini = 0, prisa = false, lista = false
    const evs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
    const saltar = () => {
      prisa = true
      despertar()
    }
    const fin = () => {
      intro = null
      raiz.classList.remove('intro', 'pasando')
      try {
        sessionStorage.setItem('oc-intro', '1')
      } catch {
        /* sin almacenamiento: la próxima vez se vuelve a ver, no pasa nada */
      }
      evs.forEach((n) => removeEventListener(n, saltar))
      despertar()
    }
    evs.forEach((n) => addEventListener(n, saltar, { passive: true }))
    void Promise.all([espera(Math.max(0, 1150 - t0)), Promise.race([foto.decode().catch(() => {}), espera(2600)])]).then(() => {
      componerCubierta()
      componer(0)
      lista = true
      despertar()
    })
    intro = {
      p: 0,
      avanzar(ahora) {
        if (prisa) return fin()
        if (!lista) return
        if (!ini) {
          ini = ahora
          raiz.classList.add('pasando')
        }
        const k = lim((ahora - ini) / dur)
        this.p = lim(k < 0.5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2, 0.0001, 1)
        if (k >= 1) fin()
      },
    }
  } else raiz.classList.remove('intro')

  new ResizeObserver(medir).observe(esc)
  addEventListener('resize', medir, { passive: true })
  addEventListener('scroll', leerScroll, { passive: true })
  document.addEventListener('visibilitychange', () => !document.hidden && despertar())
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) despertar()
  }).observe(sec)
  medir()
  cur = obj
  pintar(0)
  despertar()
  return {
    refrescar: () => {
      pintar(0)
      despertar()
    },
    dentro: () => scrollY < sec.offsetTop + sec.offsetHeight - 60,
  }
}
