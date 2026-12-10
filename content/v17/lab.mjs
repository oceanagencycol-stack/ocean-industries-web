/**
 * OCEAN LAB (/lab, /en/lab): «10 empresas, 10 diagnósticos». Dueño: P2. Formato: ver content/v17/sitio.mjs.
 * Honestidad: no se dice que el diagnóstico es gratis hasta que Juan lo confirme (PLAN §13); no hay cupos que
 * «se acaban» ni contador: son diez y punto.
 */
export default {
  es: {
    portada: {
      h1: '10 empresas, *10 diagnósticos.*',
      lede: 'Abrimos {lab} a diez empresas con un proceso que hoy se hace a mano. Hacemos diez diagnósticos y elegimos dos oportunidades para pilotos pagos de alcance limitado.',
      cta: 'Postula tu empresa',
      puntosAria: 'Diez diagnósticos; dos pasan a piloto.',
    },
    como: {
      h2: 'Cómo *funciona.*',
      pasos: [
        { t: 'Postulas', d: 'Cuatro respuestas sobre tu empresa y lo que quieres resolver.' },
        { t: 'Diagnóstico', d: 'Una reunión con tu equipo para entender el proceso y dónde se pierde tiempo, dinero o información.' },
        { t: 'Dos pilotos', d: 'De los diez diagnósticos elegimos dos oportunidades para pilotos pagos de alcance limitado.' },
        { t: 'Lo documentamos', d: 'Lo que aprendamos se publica solo con la autorización de cada empresa.' },
      ],
    },
    quien: {
      h2: 'Quién puede *postular.*',
      texto: 'Empresas en Cartagena o en Miami con un proceso operativo que hoy depende de llamadas, WhatsApp, hojas de cálculo o papel: reservas, solicitudes de servicio, inventario, pedidos o seguimiento de clientes.',
    },
    noEs: {
      h2: 'Lo que *no* es.',
      texto: 'No regalamos implementaciones completas. Los pilotos son pagos y de alcance limitado, con hitos de aceptación por escrito.',
    },
    faq: {
      h2: 'Preguntas sobre *{lab}.*',
      items: [
        { q: '¿Cuántas empresas entran?', a: 'Diez diagnósticos. De ahí salen dos pilotos.' },
        { q: '¿Qué pasa si mi empresa no queda entre los dos pilotos?', a: 'Puedes seguir con una propuesta normal, sin compromiso.' },
        { q: '¿Van a publicar lo que hagamos?', a: 'Solo con tu autorización por escrito, y solo lo que autorices.' },
        { q: '¿Tiene que ser en Cartagena o en Miami?', a: 'Son los dos mercados donde trabajamos. Si estás en otra ciudad, postula igual y lo hablamos.' },
      ],
    },
  },
  en: {
    portada: {
      h1: '10 companies, *10 diagnostics.*',
      lede: '{lab} is open to ten companies with a process that still runs by hand. We run ten diagnostics and pick two of them for paid pilots with a limited scope.',
      cta: 'Apply with your company',
      puntosAria: 'Ten diagnostics; two become pilots.',
    },
    como: {
      h2: 'How it *works.*',
      pasos: [
        { t: 'You apply', d: 'Four answers about your company and what you want to fix.' },
        { t: 'Diagnosis', d: 'A meeting with your team to understand the process and where time, money or information slip away.' },
        { t: 'Two pilots', d: 'Out of the ten diagnostics we pick two for paid pilots with a limited scope.' },
        { t: 'We document it', d: 'What we learn is published only with each company’s permission.' },
      ],
    },
    quien: {
      h2: 'Who can *apply.*',
      texto: 'Companies in Miami or Cartagena with an operational process that still depends on calls, texts, spreadsheets or paper: bookings, service requests, inventory, orders or customer follow-up.',
    },
    noEs: {
      h2: 'What it *isn’t.*',
      texto: 'We don’t give away full implementations. The pilots are paid and limited in scope, with written acceptance milestones.',
    },
    faq: {
      h2: 'Questions about *{lab}.*',
      items: [
        { q: 'How many companies get in?', a: 'Ten diagnostics. Two of them become pilots.' },
        { q: 'What if my company isn’t one of the two pilots?', a: 'You can still move forward with a regular proposal, no strings attached.' },
        { q: 'Will you publish what we do?', a: 'Only with your written permission, and only what you approve.' },
        { q: 'Does it have to be in Miami or Cartagena?', a: 'Those are the two markets we work in. If you’re somewhere else, apply anyway and we’ll talk.' },
      ],
    },
  },
}
