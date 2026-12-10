/**
 * El permiso de movimiento (PLAN §7). Dueño: P0.
 * - `html.no-motion` lo pone el script de arranque (antes del primer cuadro) si el sistema pide menos movimiento o si el
 *   visitante pausó (`localStorage['ocean-motion-paused'] = '1'`). Aquí se mantiene al día en vivo.
 * - El botón «Pausar el movimiento» del pie ([data-pausa]) pausa y reanuda; sus etiquetas vienen del HTML
 *   (data-pausar / data-reanudar, de content/v17/comun.mjs).
 * - Cada cambio emite `movimiento { permitido }` en el bus: la vista previa de la señal y el abismo lo escuchan.
 */
import { emitir } from '../contratos'

const CLAVE = 'ocean-motion-paused'
const mq = window.matchMedia('(prefers-reduced-motion: reduce)')

function pausadoGuardado(): boolean {
  try {
    return localStorage.getItem(CLAVE) === '1'
  } catch {
    return false
  }
}

function guardar(pausado: boolean): void {
  try {
    if (pausado) localStorage.setItem(CLAVE, '1')
    else localStorage.removeItem(CLAVE)
  } catch {
    /* sin almacenamiento: la pausa dura lo que la página */
  }
}

let pausado = pausadoGuardado()

/** ¿Se puede mover algo? (ni el sistema pide menos movimiento ni el visitante pausó) */
export function movimientoPermitido(): boolean {
  return !mq.matches && !pausado
}

function pintarBotones(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-pausa]').forEach((b) => {
    b.setAttribute('aria-pressed', String(pausado))
    const txt = pausado ? b.dataset.reanudar : b.dataset.pausar
    if (txt) b.textContent = txt
  })
}

function aplicar(): void {
  const permitido = movimientoPermitido()
  document.documentElement.classList.toggle('no-motion', !permitido)
  pintarBotones()
  emitir('movimiento', { permitido })
}

export function iniciarMovimiento(): void {
  pintarBotones()
  document.documentElement.classList.toggle('no-motion', !movimientoPermitido())
  mq.addEventListener('change', aplicar)
  document.addEventListener('click', (ev) => {
    const b = (ev.target as Element | null)?.closest?.('[data-pausa]')
    if (!b) return
    pausado = !pausado
    guardar(pausado)
    aplicar()
  })
}
