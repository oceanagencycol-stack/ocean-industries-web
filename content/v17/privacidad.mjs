/**
 * Privacidad (/privacidad, una sola página con la versión en inglés abajo). Dueño: P4 (es quien sabe qué datos
 * recibe la web). Base: el texto vigente del 18-nov-2026, al día con la v17: sale el chat de la web y el portugués;
 * entra el formulario de cuatro respuestas, que llega al CRM de OCEAN por /api/lead.
 * Pendiente de Juan (PLAN §13): razón social completa, NIT, dirección y correo de contacto, si los quiere publicar.
 */
export default {
  es: {
    titulo: 'Privacidad | OCEAN',
    descripcion: 'Qué datos recibe OCEAN (Ocean Industries) cuando usas su web, para qué y cómo pedir que se borren.',
    h1: 'Tus datos, *en pocas palabras.*',
    fecha: 'Última actualización: 10 de diciembre de 2026',
    intro:
      'Esta web es de Ocean Industries, que opera la marca OCEAN. Aquí está todo lo que la web recibe cuando la usas, para qué lo usamos y cómo pedirnos que lo borremos. No vendemos datos ni los usamos para publicidad de terceros.',
    lleganTitulo: 'Lo que nos llega',
    llegan: [
      { t: 'El formulario de la demostración.', d: 'Si lo envías, recibimos el nombre de tu empresa, tu cargo, lo que quieres resolver y cuándo, junto con la página desde la que llegaste. Lo registramos en el CRM de OCEAN para preparar tu demostración y hacerte seguimiento.' },
      { t: 'Agenda.', d: 'Las demostraciones se reservan en Cal.com. Recibimos el nombre, el correo, el horario que elijas y las respuestas del formulario, y Google Meet crea el enlace de la reunión.' },
      { t: 'WhatsApp.', d: 'Los botones abren WhatsApp con un mensaje ya escrito. Si lo envías, recibimos tu número, tu nombre de perfil y lo que escribas, como en cualquier conversación de WhatsApp (el servicio es de Meta).' },
      { t: 'La llamada de prueba.', d: 'Es una grabación simulada con voces sintéticas. Escucharla no envía nada: el audio solo se descarga cuando tocas «Escuchar».' },
      { t: 'La demo en vivo.', d: 'Si eliges «Hablar en vivo», tu voz y lo que digas se procesan con ElevenLabs para que el asistente de un negocio ficticio te responda, y la web pide permiso para usar el micrófono. Es una demostración: no digas datos personales reales. Las respuestas que aparecen en pantalla no se guardan en el CRM de OCEAN.' },
      { t: 'Pagos.', d: 'Los procesa Wompi. Tus datos de tarjeta van directo a Wompi y nunca pasan por OCEAN; nosotros recibimos el nombre, el correo, el monto, el concepto y el estado del pago.' },
      { t: 'Medición.', d: 'En el dominio oficial usamos Google Analytics 4 con la dirección IP anonimizada, para saber qué secciones se leen y qué botones se usan. Las respuestas del formulario no se envían a Google Analytics.' },
      { t: 'Tu navegador.', d: 'La web guarda en tu propio navegador si pausaste el movimiento. No sale de tu equipo.' },
    ],
    paraQueTitulo: 'Para qué',
    paraQue:
      'Para responderte, preparar la demostración o el diagnóstico que pediste, cobrar un servicio acordado y mejorar la web. Guardamos tus datos mientras haya una conversación o un servicio activo, o el tiempo que la ley pida para los pagos.',
    derechosTitulo: 'Tus derechos',
    derechos:
      'Puedes pedirnos en cualquier momento conocer, corregir o borrar los datos que tengamos tuyos, o dejar de recibir mensajes. Escríbenos por WhatsApp al {whatsappTxt} y lo resolvemos.',
    volver: 'Volver a OCEAN',
  },
  en: {
    h2: 'In English',
    texto:
      'This site belongs to Ocean Industries (brand: OCEAN). We receive what you send us through the demo form (company, role, what you want to fix and when, logged in OCEAN’s CRM to prepare your demo), when you book on Cal.com, message us on WhatsApp or pay through Wompi (card details go straight to Wompi, never through us). The test call is a simulated recording with synthetic voices; the audio only downloads when you press Play. If you choose the live demo, your voice is processed by ElevenLabs so a fictitious business’s assistant can answer, and the site asks for microphone access; don’t share real personal details. Google Analytics 4 runs only on the official domain, with IP anonymization, and never receives your form answers. We don’t sell data. To see, correct or delete your data, message us on WhatsApp at {whatsappTxt}.',
  },
}
