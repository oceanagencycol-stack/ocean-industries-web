/**
 * La demo EN VIVO dentro de la señal (paquete P6; agentes en docs/v17/AGENTE.md). Dueño: P6.
 * Solo aparece si DEMO_EN_VIVO.navegador tiene agente para el escenario y el build trae OCEAN_DEMO_VIVO=1.
 * Honestidad: se dice antes de empezar que es un negocio ficticio, que la voz la procesa ElevenLabs y cuánto dura.
 * Formato: ver content/v17/sitio.mjs. {seg} = segundos que quedan; {max} = duración máxima en minutos y segundos.
 */
export default {
  es: {
    abrir: 'Hablar en vivo',
    abrirAria: 'Hablar en vivo con el asistente de un negocio de ejemplo',
    rotulo: 'Demo en vivo · negocio y datos ficticios',
    consentimiento:
      'Vas a hablar con el asistente de un negocio de ejemplo. Tu voz se procesa con ElevenLabs para que te responda. No digas datos personales reales. Dura hasta {max}.',
    empezar: 'Empezar con el micrófono',
    cancelar: 'Mejor escucho la grabada',
    conectando: 'Conectando…',
    escuchando: 'Te escucho',
    hablando: 'Hablando',
    colgar: 'Colgar',
    restante: 'Quedan {seg} s',
    sinMicrofono: 'No pudimos usar el micrófono. Puedes escuchar la llamada grabada.',
    error: 'La demo en vivo no está disponible ahora. Escucha la llamada grabada o agenda una demostración.',
    limite: 'Ya usaste las demos en vivo de hoy. Agenda una demostración y la hacemos con tu negocio.',
    fin: {
      titulo: 'Así quedó la llamada.',
      texto: 'Lo que ves a la derecha lo escribió el asistente mientras hablaban. En la demostración lo hacemos con los datos de tu negocio.',
      cta: 'Agenda una demostración',
      otra: 'Hablar de nuevo',
    },
    herramientaOk: 'Mostrado en pantalla.',
  },
  en: {
    abrir: 'Talk to it live',
    abrirAria: 'Talk live with the assistant of a sample business',
    rotulo: 'Live demo · fictitious business and data',
    consentimiento:
      'You’re about to talk with the assistant of a sample business. Your voice is processed by ElevenLabs so it can answer you. Don’t share real personal details. It lasts up to {max}.',
    empezar: 'Start with my microphone',
    cancelar: 'I’ll play the recording instead',
    conectando: 'Connecting…',
    escuchando: 'Listening',
    hablando: 'Speaking',
    colgar: 'Hang up',
    restante: '{seg} s left',
    sinMicrofono: 'We couldn’t use your microphone. You can play the recorded call instead.',
    error: 'The live demo isn’t available right now. Play the recorded call or book a demo.',
    limite: 'You’ve used today’s live demos. Book a demo and we’ll run it with your business.',
    fin: {
      titulo: 'Here’s how the call ended up.',
      texto: 'What you see on the right was written by the assistant while you talked. In the demo we do it with your business’s data.',
      cta: 'Book a demo',
      otra: 'Talk again',
    },
    herramientaOk: 'Shown on screen.',
  },
}
