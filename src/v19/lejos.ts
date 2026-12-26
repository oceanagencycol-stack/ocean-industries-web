/**
 * Los adornos que laten, giran u ondean se detienen mientras no se ven.
 *
 * Una animación CSS que se repite obliga al navegador a rehacer el cuadro 60 veces por segundo aunque esté a diez pantallas de
 * distancia: en un teléfono eso es batería, calor y tirones en lo que sí se está mirando. Aquí no se anota ninguna a mano:
 * se miran las que haya andando y las que vayan arrancando. De paso, la que suena o late unas pocas veces espera a que lleguen.
 */
export function iniciarLejos(): void {
  if (!('IntersectionObserver' in window) || !('getAnimations' in document)) return
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-lejos', !e.isIntersecting)), { rootMargin: '80px' })
  const mira = (a: Animation) => {
    const e = a.effect as KeyframeEffect | null
    if ('animationName' in a && e?.target && (e.getTiming().iterations ?? 1) > 1) io.observe(e.target)
  }
  document.getAnimations().forEach(mira)
  document.addEventListener('animationstart', (ev) => (ev.target as Element).getAnimations?.({ subtree: true }).forEach(mira))
}
