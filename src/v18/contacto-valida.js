/**
 * Un solo criterio para el campo «WhatsApp o correo»: lo usan el formulario (navegador) y /api/lead (servidor), así nunca
 * uno acepta lo que el otro rechaza. Sin dependencias.
 *  - con «@» es un correo;
 *  - con 7 a 15 dígitos es un teléfono: además de lo que escribió la persona, se intenta el formato internacional (E.164)
 *    para que el CRM pueda escribirle por WhatsApp sin arreglarlo a mano;
 *  - en chino se acepta también un usuario de WeChat (5 caracteres o más).
 */
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:.]{2,}$/
export const CONTACT_MAX = 160

/** @returns el número en E.164 o null si no se puede saber de qué país es */
export function aE164(valor, lang = 'es', pais = '') {
  const v = String(valor || '').trim()
  let d = v.replace(/\D/g, '')
  if (/^\s*\+/.test(v)) return d.length >= 8 && d.length <= 15 ? `+${d}` : null
  if (d.startsWith('00') && d.length >= 10) {
    d = d.slice(2)
    return d.length <= 15 ? `+${d}` : null
  }
  // Colombia: celular (3XX) o fijo nacional (60X), de diez dígitos; con o sin el 57
  const co = /^(?:57)?((?:3\d{2}|60\d)\d{7})$/.exec(d)
  // Estados Unidos y Canadá: diez dígitos (el indicativo de área no empieza por 0 ni por 1); con o sin el 1
  const us = /^1?([2-9]\d{2}[2-9]\d{6})$/.exec(d)
  const usa = pais === 'US' || pais === 'CA' || (!pais && lang === 'en')
  if (d.length === 12 && co) return `+${d}`
  if (d.length === 11 && us) return `+${d}`
  if (d.length !== 10) return null
  if (usa && us) return `+1${us[1]}`
  if (co) return `+57${co[1]}`
  if (us && lang === 'en') return `+1${us[1]}`
  return null
}

export function leerContacto(valor, lang = 'es', pais = '') {
  const v = String(valor ?? '').replace(/\s+/g, ' ').trim()
  const no = { ok: false, tipo: null, correo: null, telefono: null }
  if (!v || v.length > CONTACT_MAX) return no
  if (v.includes('@')) return EMAIL.test(v) ? { ok: true, tipo: 'correo', correo: v.toLowerCase(), telefono: null } : no
  const digitos = v.replace(/\D/g, '').length
  if (digitos >= 7 && digitos <= 15) return { ok: true, tipo: 'telefono', correo: null, telefono: aE164(v, lang, pais) }
  if (lang === 'zh' && v.length >= 5) return { ok: true, tipo: 'wechat', correo: null, telefono: null }
  return no
}
