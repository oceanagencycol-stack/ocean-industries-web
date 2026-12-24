/**
 * Faro contesta: tres llamadas de ejemplo. Se elige una, suena, y el mar de la pantalla se mueve con la voz: la ola de
 * adelante es Faro y la de atrás, quien llama. Debajo se van encendiendo los pasos que Faro completó.
 * Nada suena ni se mueve hasta que la persona lo pide.
 */
import { $, $$, lim } from './base'
import { quieto } from './quieto'
import { track } from '../v18/medir'

interface Tiempos {
  envelope: { fps: number; data: number[] }
}
const TIEMPOS = import.meta.glob<Tiempos>('../../content/v17/tiempos/*.json', { import: 'default' })
const min = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
/** las capas del mar, de atrás hacia adelante: altura, olas [alto, largo, fase, velocidad], color, y a quién siguen */
const CAPAS: { y: number; o: [number, number, number, number][]; c: string; a: number; quien: 'ai' | 'caller' | 'los dos' }[] = [
  { y: 0.585, o: [[0.018, 0.64, 0.4, 0.5], [0.007, 0.28, 1.9, -0.8]], c: '#8cc4fb', a: 0.8, quien: 'caller' },
  { y: 0.625, o: [[0.02, 0.58, 2.3, -0.42], [0.008, 0.25, 0.2, 0.9]], c: '#3781fc', a: 0.92, quien: 'los dos' },
  { y: 0.67, o: [[0.019, 0.7, 4.1, 0.6], [0.009, 0.31, 2.6, -0.7]], c: '#1951fc', a: 1, quien: 'ai' },
  { y: 0.725, o: [[0.017, 0.6, 0.9, -0.5], [0.006, 0.26, 3.3, 0.8]], c: '', a: 1, quien: 'ai' },
]

export function iniciarFaro(): void {
  const raiz = document.querySelector<HTMLElement>('[data-faro]')
  if (!raiz) return
  const lista = $$('[data-llam]', raiz)
  const lienzo = $<HTMLCanvasElement>('[data-mar]', raiz)
  const g = lienzo.getContext('2d')!
  const dice = $('[data-o-l]', raiz), nombre = $('[data-o-n]', raiz), donde = $('[data-o-d]', raiz), aviso = $('[data-o-e]', raiz)
  const boton = $<HTMLButtonElement>('[data-o-b]', raiz), rotulo = $('[data-o-t]', raiz)
  const avance = $<HTMLInputElement>('[data-o-r]', raiz), tiempo = $('[data-o-s]', raiz)
  const audio = new Audio()
  audio.preload = 'none'
  let li = lista[0]
  let voz: Tiempos | null = null
  let W = 0, H = 0, d = 1, t = 0, antes = 0, raf = 0
  let ia = 0, otra = 0
  const contadas = new Set<string>()
  const dur = () => Number(li.dataset.dur)

  // ───────── el mar ─────────
  const dibujar = () => {
    if (!W) return
    g.setTransform(d, 0, 0, d, 0, 0)
    g.clearRect(0, 0, W, H)
    for (const c of CAPAS) {
      const v = c.quien === 'ai' ? ia : c.quien === 'caller' ? otra : Math.max(ia, otra) * 0.7
      g.beginPath()
      for (let x = 0; x <= W + 6; x += 6) {
        const u = x / W
        let y = c.y * H
        for (const [a, l, f, s] of c.o) y += Math.sin((u / l) * 6.283 + f + t * s * 2.1) * a * H * (1 + v * 1.5)
        // la voz levanta una ola en el centro
        y -= v * H * 0.12 * Math.exp(-(((u - 0.5) / 0.2) ** 2)) * (0.62 + 0.38 * Math.sin(u * 34 + t * 9))
        x ? g.lineTo(x, y) : g.moveTo(x, y)
      }
      g.lineTo(W + 6, H)
      g.lineTo(0, H)
      g.closePath()
      g.globalAlpha = c.a
      if (c.c) g.fillStyle = c.c
      else {
        const l = g.createLinearGradient(0, H * 0.7, 0, H)
        l.addColorStop(0, '#0b2cb1')
        l.addColorStop(1, '#03195b')
        g.fillStyle = l
      }
      g.fill()
    }
    g.globalAlpha = 1
  }
  new ResizeObserver(() => {
    W = lienzo.clientWidth
    H = lienzo.clientHeight
    d = Math.min(devicePixelRatio || 1, 2)
    lienzo.width = Math.round(W * d)
    lienzo.height = Math.round(H * d)
    dibujar()
  }).observe(lienzo)

  // ───────── la llamada ─────────
  const lineas = () => $$('.guion li', li)
  const pasos = () => $$('.pasos li', li)
  const pintar = () => {
    const s = audio.currentTime, D = dur()
    avance.value = String(s)
    avance.style.setProperty('--av', `${lim(s / D) * 100}%`)
    avance.setAttribute('aria-valuetext', `${min(s)} ${raiz.dataset.de} ${min(D)}`)
    tiempo.textContent = `${min(s)} / ${min(D)}`
    let quien = ''
    for (const l of lineas()) {
      const ya = s >= Number(l.dataset.t) - 0.08, sigue = ya && s <= Number(l.dataset.f) + 0.5
      l.classList.toggle('ahora', sigue)
      if (sigue) {
        quien = l.dataset.quien!
        const p = $('p', l)
        if (dice.textContent !== p.textContent) {
          dice.textContent = p.textContent
          dice.lang = p.lang
        }
      }
    }
    pasos().forEach((p) => p.classList.toggle('ya', s >= Number(p.dataset.t)))
    return quien
  }
  const cuadro = (ahora: number) => {
    raf = 0
    const dt = Math.min(0.05, (ahora - antes) / 1000)
    antes = ahora
    const suena = !audio.paused
    const quien = suena ? pintar() : ''
    let e = 0
    if (voz && quien) {
      const f = audio.currentTime * voz.envelope.fps, i = Math.floor(f), x = voz.envelope.data
      e = i >= 0 && i < x.length - 1 ? (x[i] + (x[i + 1] - x[i]) * (f - i)) / 100 : 0
    }
    const va = (de: number, a: number) => de + (a - de) * (1 - Math.exp(-(a > de ? 20 : 6) * dt))
    ia = va(ia, quien === 'ai' ? e : 0)
    otra = va(otra, quien === 'caller' ? e : 0)
    if (!quieto) t += dt * (suena ? 1 : Math.max(ia, otra) * 4)
    dibujar()
    if (suena || (!quieto && (ia > 0.004 || otra > 0.004))) raf = requestAnimationFrame(cuadro)
  }
  const correr = () => {
    if (raf) return
    antes = performance.now()
    raf = requestAnimationFrame(cuadro)
  }
  const estado = (suena: boolean) => {
    raiz.classList.toggle('suena', suena)
    rotulo.textContent = suena ? raiz.dataset.pausa! : raiz.dataset.oir!
    if (suena) correr()
  }
  function elegir(x: HTMLElement) {
    if (x === li) return
    audio.pause()
    lista.forEach((l) => {
      l.classList.toggle('es', l === x)
      $('.llam__b', l).setAttribute('aria-pressed', String(l === x))
    })
    li = x
    voz = null
    audio.removeAttribute('src')
    raiz!.classList.remove('oida')
    nombre.textContent = li.dataset.n!
    donde.textContent = li.dataset.d!
    dice.textContent = ''
    avance.max = li.dataset.dur!
    avance.value = '0'
    avance.style.setProperty('--av', '0%')
    tiempo.textContent = `0:00 / ${min(dur())}`
  }
  async function sonar() {
    aviso.textContent = ''
    if (!audio.src) audio.src = li.dataset.audio!
    if (!voz) void TIEMPOS[`../../content/v17/tiempos/${li.dataset.llam}.json`]?.().then((v) => (voz = v))
    raiz!.classList.add('oida')
    try {
      await audio.play()
      const id = li.dataset.llam!
      if (!contadas.has(id)) {
        contadas.add(id)
        track('demo_play', { demo: id })
      }
    } catch (e) {
      if ((e as DOMException).name !== 'AbortError') aviso.textContent = raiz!.dataset.error!
    }
  }
  boton.addEventListener('click', () => (audio.paused ? void sonar() : audio.pause()))
  lista.forEach((l) =>
    $('.llam__b', l).addEventListener('click', () => {
      const misma = l === li
      elegir(l)
      if (misma && !audio.paused) audio.pause()
      else void sonar()
    }),
  )
  audio.addEventListener('play', () => estado(true))
  audio.addEventListener('pause', () => estado(false))
  audio.addEventListener('ended', () => {
    audio.currentTime = 0
    estado(false)
    dice.textContent = ''
    avance.value = '0'
    avance.style.setProperty('--av', '0%')
    tiempo.textContent = `0:00 / ${min(dur())}`
  })
  avance.addEventListener('input', () => {
    if (!audio.src) audio.src = li.dataset.audio!
    const v = Number(avance.value)
    const poner = () => {
      audio.currentTime = v
      raiz!.classList.add('oida')
      pintar()
      dibujar()
    }
    if (audio.readyState) poner()
    else {
      audio.preload = 'metadata'
      audio.addEventListener('loadedmetadata', poner, { once: true })
      audio.load()
    }
  })
  // «Escuchar una llamada» desde la portada: baja y suena
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest('a[data-play]')
    if (a && audio.paused) void sonar()
  })
  // si la persona se va de la sección, la voz no la persigue
  new IntersectionObserver(([e]) => !e.isIntersecting && e.boundingClientRect.top < 0 && audio.pause()).observe(raiz)
  addEventListener('pagehide', () => audio.pause())
}
