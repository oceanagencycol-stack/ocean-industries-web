/**
 * Los trabajos en movimiento: el propio sitio filmado (tools/v19/clips), menos de cinco segundos y sin sonido. Cada clip
 * corre una vez cuando su tarjeta llega a la pantalla, de a uno, y otra vez cuando el puntero entra. Termina y vuelve a la
 * foto: nada queda moviéndose. Con movimiento reducido, ahorro de datos o red lenta no se pide ningún video.
 */
const TARJETA = '.isle, .ln-caso, .og__escenas li'

export function iniciarClips(): void {
  const clips = [...document.querySelectorAll<HTMLVideoElement>('video[data-clip]')]
  const red = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (!clips.length || !('IntersectionObserver' in window)) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || red?.saveData || /^(slow-2g|2g|3g)$/.test(red?.effectiveType || '')) return

  const aLaVista = new Set<HTMLVideoElement>()
  const vistos = new Set<HTMLVideoElement>()
  let turno: HTMLVideoElement | null = null

  const parar = (v: HTMLVideoElement) => {
    v.classList.remove('is-viva')
    v.pause()
    if (turno === v) turno = null
  }
  const correr = (v: HTMLVideoElement) => {
    vistos.add(v)
    turno = v
    if (!v.firstChild)
      for (const tipo of ['webm', 'mp4']) {
        const s = document.createElement('source')
        s.src = `${v.dataset.clip}.${tipo}${v.dataset.sello ? `?v=${v.dataset.sello}` : ''}`
        s.type = `video/${tipo}`
        // si el navegador no entiende el primero, prueba con el segundo: solo se rinde cuando fallan los dos
        if (tipo === 'mp4') s.addEventListener('error', () => parar(v))
        v.append(s)
      }
    if (v.readyState) v.currentTime = 0
    v.play().catch(() => parar(v))
  }
  /** el siguiente de los que están a la vista y aún no se han visto, en el orden de la página */
  const seguir = () => {
    if (turno || document.hidden) return
    const v = clips.find((x) => aLaVista.has(x) && !vistos.has(x) && !x.closest('[inert]'))
    if (v) correr(v)
  }

  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        const v = e.target as HTMLVideoElement
        if (e.isIntersecting && e.intersectionRatio >= 0.6) aLaVista.add(v)
        else {
          aLaVista.delete(v)
          if (!e.isIntersecting && !v.paused) parar(v)
        }
      }
      seguir()
    },
    { threshold: [0, 0.6] },
  )
  for (const v of clips) {
    v.addEventListener('playing', () => v.classList.add('is-viva'))
    v.addEventListener('ended', () => {
      parar(v)
      seguir()
    })
    v.addEventListener('error', () => parar(v))
    v.closest(TARJETA)?.addEventListener('pointerenter', (e) => {
      if ((e as PointerEvent).pointerType === 'mouse' && v.paused) correr(v)
    })
    io.observe(v)
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? turno && parar(turno) : seguir()))
}
