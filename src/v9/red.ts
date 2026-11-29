/** v9 · La red: monta el globo (src/v9/globo.ts) solo cuando la sección se acerca y hay WebGL. */
const CITIES = [
  { id: 'cali', lat: 3.4516, lon: -76.532, base: true },
  { id: 'bogota', lat: 4.711, lon: -74.0721 },
  { id: 'miami', lat: 25.7617, lon: -80.1918 },
  { id: 'dc', lat: 38.9072, lon: -77.0369 },
]
const LINKS: [string, string][] = [
  ['cali', 'miami'],
  ['cali', 'dc'],
  ['bogota', 'miami'],
  ['cali', 'bogota'],
]

export function initRed(reduced: boolean): void {
  const section = document.querySelector<HTMLElement>('.red9')
  const stage = section?.querySelector<HTMLElement>('.red9__stage')
  if (!section || !stage) return
  const probe = document.createElement('canvas')
  if (!probe.getContext('webgl2') && !probe.getContext('webgl')) {
    section.classList.add('no-gl')
    return
  }
  let started = false
  new IntersectionObserver(
    ([en], io) => {
      if (!en.isIntersecting || started) return
      started = true
      io.disconnect()
      void import('./globo')
        .then((m) => m.mountGlobo(stage, section, { reduced, cities: CITIES, links: LINKS }))
        .catch(() => section.classList.add('no-gl'))
    },
    { rootMargin: '700px 0px' },
  ).observe(section)
}
