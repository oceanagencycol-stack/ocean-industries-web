/**
 * ¿Este sitio se arma con la voz en vivo? Sí, cuando la clave de ElevenLabs está puesta en Vercel y no se ha apagado. De esto dependen
 * tres cosas que no pueden decir cosas distintas: cómo oye y habla el gadget (`__VOZ_EN_VIVO__`), la nota de privacidad que va debajo
 * de él y la política de privacidad. La clave nunca se lee: solo si existe.
 */
export const VIVA = Boolean(process.env.ELEVENLABS_API_KEY) && process.env.VOZ_APAGADA !== '1'
