/** La llamada de ejemplo: un botón grande, el avance que se puede mover y el guion que se enciende con la voz. */
import { track } from './medir'

const lang = document.documentElement.lang.startsWith('en') ? 'en' : 'es'
const TX = { es: { oir: 'Escuchar la llamada', pausa: 'Pausar la llamada', de: 'de' }, en: { oir: 'Hear the call', pausa: 'Pause the call', de: 'of' } }[lang]
const min = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function initLlamada(tel: HTMLElement): void {
  const q = <T extends Element>(s: string) => tel.querySelector<T>(s)!
  const audio = q<HTMLAudioElement>('[data-audio]')
  const boton = q<HTMLButtonElement>('[data-oir]')
  const nombre = q<HTMLSpanElement>('[data-oir] .sr')
  const avance = q<HTMLInputElement>('[data-avance]')
  const tiempo = q<HTMLElement>('[data-tiempo]')
  const guion = document.querySelector<HTMLElement>('[data-guion]')
  const lineas = [...(guion?.querySelectorAll<HTMLElement>('li') ?? [])].map((el) => ({ el, t: Number(el.dataset.t) }))
  const total = Number(avance.max)
  let contada = false, cuadro = 0

  const pintar = () => {
    const t = audio.currentTime
    avance.value = String(t)
    avance.style.setProperty('--av', `${(t / total) * 100}%`)
    avance.setAttribute('aria-valuetext', `${min(t)} ${TX.de} ${min(total)}`)
    tiempo.textContent = `${min(t)} / ${min(total)}`
    const i = lineas.filter((x) => t >= x.t - 0.1).length - 1
    lineas.forEach((x, n) => x.el.classList.toggle('is-on', n === i))
  }
  const seguir = () => {
    pintar()
    if (!audio.paused) cuadro = requestAnimationFrame(seguir)
  }
  const estado = (suena: boolean) => {
    tel.classList.toggle('is-on', suena)
    guion?.classList.toggle('is-sonando', suena)
    nombre.textContent = suena ? TX.pausa : TX.oir
    cancelAnimationFrame(cuadro)
    if (suena) seguir()
  }
  // si el navegador no puede con el nuestro, vuelven los controles de siempre
  const respaldo = () => {
    audio.controls = true
    audio.hidden = false
    for (const el of [boton, avance, tiempo]) el.hidden = true
    estado(false)
  }

  audio.controls = false
  audio.hidden = true
  for (const el of [boton, avance, tiempo]) el.hidden = false
  pintar()
  boton.addEventListener('click', () => {
    if (!audio.paused) return audio.pause()
    void audio.play().catch(respaldo)
    if (!contada) {
      contada = true
      track('demo_play', { demo: 'llamada' })
    }
  })
  audio.addEventListener('play', () => estado(true))
  audio.addEventListener('pause', () => estado(false))
  audio.addEventListener('error', respaldo)
  audio.addEventListener('ended', () => {
    audio.currentTime = 0
    estado(false)
    pintar()
  })
  avance.addEventListener('input', () => {
    audio.currentTime = Number(avance.value)
    pintar()
  })
}
