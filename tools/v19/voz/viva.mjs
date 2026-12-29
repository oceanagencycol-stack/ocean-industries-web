/**
 * ¿Este sitio se arma con la voz en vivo? Sí, cuando hay con qué: el puente de n8n, que usa la credencial de ElevenLabs que ya tiene,
 * o una clave propia puesta en Vercel (`api/voz.js`). De esto dependen tres cosas que no pueden decir cosas distintas: cómo oye y
 * habla el gadget (`__VOZ_EN_VIVO__`), la nota de privacidad que va debajo de él y la política de privacidad. La clave nunca se lee:
 * solo si existe. `VOZ_APAGADA=1` en Vercel la apaga sin tocar el código.
 */

/** el flujo «OCEAN · Voz del gadget (web)» está publicado (29-dic-2026, con el visto bueno de Juan Diego). Si se apaga, `false` */
export const PUENTE = true

export const VIVA = process.env.VOZ_APAGADA !== '1' && (PUENTE || Boolean(process.env.ELEVENLABS_API_KEY))
