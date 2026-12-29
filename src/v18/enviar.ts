/**
 * El envío del formulario a /api/lead, compartido por la portada y las páginas internas.
 * Devuelve `ok` solo cuando el registro llegó de verdad al sistema comercial (`queued: true`); si la web lo recibió pero no
 * pudo entregarlo, es `false` y la persona ve otra forma de escribirnos: nunca se promete lo que no pasó.
 */
import { track } from './medir'

export interface Lead {
  empresa: string
  problema: string
  contacto: string
  cargo?: string
  tamano?: string
  horizonte?: string
  intencion: 'demo' | 'quote'
  servicio: string
  sitio: string
}
export interface Recibo {
  ok: boolean
  referencia: string
}
const UUID = /^[a-f0-9-]{36}$/i

/**
 * De dónde llegó la visita (solo las etiquetas de campaña, el sitio de origen y la primera página), para saber qué trae clientes.
 * Se anota al entrar y dura lo que dure la pestaña: quien llega por un correo a la página de contratistas y escribe tres páginas
 * después sigue contando para ese correo.
 */
const LLAVE = 'ocean-origen'
function origen(): Record<string, string> {
  const ahora = leeOrigen()
  try {
    const antes = JSON.parse(sessionStorage.getItem(LLAVE) ?? 'null') as Record<string, string> | null
    // otra campaña en la misma visita reemplaza a la anterior
    if (antes && !ahora.utm_source) return antes
    const o = { ...ahora, entrada: location.pathname.slice(0, 80) }
    sessionStorage.setItem(LLAVE, JSON.stringify(o))
    return o
  } catch {
    return ahora
  }
}
function leeOrigen(): Record<string, string> {
  const q = new URLSearchParams(location.search)
  const out: Record<string, string> = {}
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign']) {
    const v = q.get(k)
    if (v) out[k] = v.slice(0, 80)
  }
  try {
    const r = document.referrer && new URL(document.referrer).host
    if (r && r !== location.host) out.referente = r.slice(0, 80)
  } catch {}
  return out
}

origen()

/** en las páginas de clínicas, hoteles e inmobiliarias la solicitud dice de cuál viene; `palabra` es la misma con que empieza el WhatsApp */
function deQueProducto(): Record<string, string | undefined> {
  const { sector, producto, origen: palabra } = document.documentElement.dataset
  return sector ? { sector, producto, palabra } : {}
}

export async function enviarLead(lead: Lead): Promise<Recibo> {
  const no: Recibo = { ok: false, referencia: '' }
  try {
    const r = await fetch('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...lead, ...origen(), ...deQueProducto(), lang: document.documentElement.lang.slice(0, 2), pagina: location.pathname }),
      keepalive: true,
      credentials: 'same-origin',
    })
    if (!r.ok) throw new Error(String(r.status))
    const result = (await r.json()) as { ok?: boolean; queued?: boolean; referencia?: string }
    // 202 también puede ser solo un registro en el log: la confirmación exige la entrega real al CRM
    const ok = result.ok === true && result.queued === true
    if (ok) track('generate_lead', { intencion: lead.intencion, servicio: lead.servicio, resultado: 'entregada' })
    else track('form_error', { motivo: 'sin_entrega' })
    return { ok, referencia: ok && typeof result.referencia === 'string' && UUID.test(result.referencia) ? result.referencia : '' }
  } catch (e) {
    track('form_error', { motivo: `red_${(e as Error).message}`.slice(0, 40) })
    return no
  }
}
