/** ¿Qué pidió la persona y qué aguanta su equipo? Una sola respuesta para toda la portada. */
type Red = { saveData?: boolean; effectiveType?: string }
const red = (navigator as Navigator & { connection?: Red }).connection
const memoria = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
export const ahorro = Boolean(red?.saveData)
/** movimiento reducido o ahorro de datos: nada se anima */
export const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || ahorro
export const reduced = quieto
/** teléfonos, redes lentas y equipos cortos: lo pesado (el gadget en 3D) solo se carga si la persona lo pide */
export const lite = matchMedia('(pointer: coarse)').matches || innerWidth <= 760 || ahorro || /^(slow-2g|2g|3g)$/.test(red?.effectiveType || '') || (memoria !== undefined && memoria <= 2)
