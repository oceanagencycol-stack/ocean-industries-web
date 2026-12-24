export const CONTACT_MAX: number
export function aE164(valor: string, lang?: string, pais?: string): string | null
export interface Contacto {
  ok: boolean
  tipo: 'correo' | 'telefono' | 'wechat' | null
  correo: string | null
  telefono: string | null
}
export function leerContacto(valor: string, lang?: string, pais?: string): Contacto
