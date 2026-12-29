/**
 * ¿Este sitio se arma con la voz en vivo? Sí, cuando hay con qué: la clave de ElevenLabs puesta en Vercel, o el puente de n8n, que
 * usa la credencial que ya tiene (`api/voz.js`). De esto dependen tres cosas que no pueden decir cosas distintas: cómo oye y habla
 * el gadget (`__VOZ_EN_VIVO__`), la nota de privacidad que va debajo de él y la política de privacidad. La clave nunca se lee: solo
 * si existe. `VOZ_APAGADA=1` la apaga sin tocar el código.
 */

/** se pone en `true` cuando el flujo «OCEAN · Voz del gadget (web)» esté publicado y probado. Con una clave propia no hace falta */
export const PUENTE = false

export const VIVA = process.env.VOZ_APAGADA !== '1' && Boolean(process.env.ELEVENLABS_API_KEY || (PUENTE && process.env.BAJA_WEBHOOK_URL))
