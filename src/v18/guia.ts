/**
 * La guía de pruebas: cuenta las que pasan, recuerda lo marcado en este navegador y copia lo que falta, listo para pegar en
 * un mensaje al equipo o al proveedor. Nada de lo que se marca sale del navegador.
 */
import { track } from './medir'

const CLAVE = 'ocean-guia-agente'

export function initGuia(guia: HTMLElement): void {
  const q = <T extends Element>(s: string) => guia.querySelector<T>(s)!
  const casillas = [...guia.querySelectorAll<HTMLInputElement>('[data-prueba]')]
  const n = q<HTMLElement>('[data-guia-n]')
  const linea = q<HTMLElement>('[data-guia-l]')
  const copiar = q<HTMLButtonElement>('[data-guia-copiar]')
  const limpiar = q<HTMLButtonElement>('[data-guia-limpiar]')
  const contadas = new Set<number>()

  const leer = (): string[] => {
    try {
      return JSON.parse(localStorage.getItem(CLAVE) || '[]') as string[]
    } catch {
      return []
    }
  }
  const pintar = () => {
    const si = casillas.filter((c) => c.checked)
    n.textContent = String(si.length)
    linea.style.setProperty('--av', String(si.length / casillas.length))
    limpiar.hidden = !si.length
    try {
      localStorage.setItem(CLAVE, JSON.stringify(si.map((c) => c.id)))
    } catch {
      /* sin almacenamiento: las casillas siguen funcionando */
    }
    if ([1, 12, 24].includes(si.length) && !contadas.has(si.length)) {
      contadas.add(si.length)
      track('guide_progress', { pasan: si.length })
    }
  }
  const marcadas = new Set(leer())
  for (const c of casillas) c.checked = marcadas.has(c.id)
  if (marcadas.size) contadas.add(marcadas.size)
  q<HTMLElement>('[data-guia-barra]').hidden = false
  pintar()
  guia.addEventListener('change', pintar)

  limpiar.addEventListener('click', () => {
    for (const c of casillas) c.checked = false
    pintar()
    casillas[0].focus({ preventScroll: true })
  })
  const texto = copiar.textContent!
  copiar.addEventListener('click', async () => {
    const faltan = casillas.filter((c) => !c.checked).map((c) => {
      const li = c.closest('li')!
      const de = (s: string) => li.querySelector(s)!.lastChild!.textContent!.trim()
      return `${c.id.slice(2)}. ${de('.ln-grupo__haz')} → ${de('.ln-grupo__debe')}`
    })
    try {
      await navigator.clipboard.writeText(faltan.length ? `${guia.dataset.faltan}\n\n${faltan.join('\n')}\n\n${location.origin}${location.pathname}` : guia.dataset.todas!)
      copiar.textContent = guia.dataset.copiado!
      track('guide_copy', { faltan: faltan.length })
      setTimeout(() => (copiar.textContent = texto), 2200)
    } catch {
      copiar.hidden = true
    }
  })
}
