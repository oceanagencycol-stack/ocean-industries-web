/**
 * importar(fn): envuelve los import() perezosos. Si un trozo no llega porque hubo un deploy con la página abierta (los
 * nombres llevan hash y el build nuevo ya no los tiene), pregunta a `/` qué build sirve (<meta name="ocean-build">) y, si
 * cambió, recarga una vez (se recuerda en sessionStorage: sin bucles). Un corte de red no recarga. Gotcha 19 del kit.
 * Dueño: P0.
 */
const CLAVE = 'ocean-recarga-build'

function buildActual(): string | null {
  return document.querySelector<HTMLMetaElement>('meta[name="ocean-build"]')?.content ?? null
}

async function buildServido(): Promise<string | null> {
  try {
    const r = await fetch('/', { cache: 'no-store', credentials: 'same-origin' })
    if (!r.ok) return null
    return (await r.text()).match(/<meta name="ocean-build" content="([^"]+)"/)?.[1] ?? null
  } catch {
    return null // sin red: no se recarga
  }
}

let revisando: Promise<boolean> | null = null

/** Recarga una sola vez si el servidor ya sirve otro build. Devuelve true si va a recargar. */
export function recargarSiCambio(): Promise<boolean> {
  revisando ??= (async () => {
    const actual = buildActual()
    const servido = await buildServido()
    if (!actual || !servido || servido === actual) return false
    try {
      if (sessionStorage.getItem(CLAVE) === servido) return false
      sessionStorage.setItem(CLAVE, servido)
    } catch {
      return false // sin sessionStorage no hay cómo evitar un bucle
    }
    location.reload()
    return true
  })()
  return revisando
}

/** Importa un trozo perezoso; si falla, revisa el build (y recarga una vez si cambió). Devuelve null si no cargó. */
export async function importar<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn()
  } catch {
    await recargarSiCambio()
    return null
  }
}

/** Vite avisa con `vite:preloadError` cuando falla la precarga de un trozo: se maneja igual. */
export function vigilarPrecargas(): void {
  window.addEventListener('vite:preloadError', (ev) => {
    ev.preventDefault()
    void recargarSiCambio()
  })
}
