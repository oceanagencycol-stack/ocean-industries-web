/**
 * La home (ES en «/», EN en «/en»). Dueño: P2 (secciones). Formato: ver content/v17/sitio.mjs.
 * Orden de las secciones y tipo de bloque: docs/v17/PLAN.md §4.
 * La señal (la llamada) y el formulario tienen su propio texto: demo.mjs, escenarios.mjs y form.mjs.
 */
export default {
  es: {
    portada: {
      h1: 'Software e IA que se demuestran, *no se prometen.*',
      lede:
        'Construimos asistentes de voz que atienden, clasifican y agendan, y software operativo a la medida para empresas en Colombia y Estados Unidos. Escucha una llamada de prueba, de principio a fin.',
      escuchar: 'Escuchar la llamada de prueba',
      mercados: 'Miami · Cartagena',
    },
    soluciones: {
      h2: 'Hoy vendemos dos cosas. *Las dos se pueden ver funcionar.*',
      paraQuien: 'Para quién',
      frontdesk: {
        estado: 'Se vende ahora · Miami y Cartagena',
        nombre: '{frontdesk}',
        def: 'Asistentes de voz y recepción inteligente: atienden la llamada, clasifican la solicitud, agendan y hacen el seguimiento.',
        // cita textual de la llamada de prueba cartagena-hotel (línea p1 de escenarios.mjs): si cambia el guion, cambia aquí
        cita: 'Tengo una reserva para mañana, pero mi vuelo llega tarde. ¿Me pueden recoger en el aeropuerto?',
        citaPie: 'De la llamada de prueba: el traslado quedó agendado y el hotel recibió el resumen sin que nadie levantara el teléfono.',
        miami: 'Servicios de propiedades, HVAC y contratistas, de 5 a 75 personas.',
        cartagena: 'Hoteles y operadores turísticos con equipo administrativo.',
        enlace: 'Ver {frontdesk}',
      },
      businessos: {
        estado: 'Por diagnóstico y propuesta',
        nombre: '{businessos}',
        def: 'Software operativo a la medida: inventario, proyectos, CRM, documentación, automatizaciones e IA empresarial.',
        escenaNota: 'Escena de ejemplo: un pedido de obra dentro de un sistema hecho a la medida.',
        miami: 'Construcción, distribución y servicios con varias sedes.',
        cartagena: 'Distribuidoras, constructoras y empresas con inventario.',
        enlace: 'Ver {businessos}',
      },
    },
    proceso: {
      h2: 'Primero lo ves funcionar. *Después hablamos de alcance.*',
      pasos: [
        { t: 'Demostración', d: 'Una tarea completa, de principio a fin, en pantalla.', dMin: '{min} minutos: una tarea completa, de principio a fin, en pantalla.' },
        { t: 'Diagnóstico', d: 'Vemos cómo trabaja tu equipo hoy y dónde se pierden llamadas, tiempo o datos.' },
        { t: 'Propuesta', d: 'Alcance, etapas y precio, por escrito.' },
        { t: 'Contrato', d: 'Hitos de aceptación claros: sabes qué recibes y cuándo.' },
        { t: 'Implementación', d: 'Lo conectamos a tus sistemas, lo probamos con uso real y lo ajustamos.' },
      ],
      nota: 'Trabajamos de forma remota con empresas en Colombia y Estados Unidos, con acompañamiento presencial cuando el proyecto lo requiere.',
    },
    oceanlab: {
      h2: '10 empresas, *10 diagnósticos.*',
      texto: 'Abrimos {lab} a diez empresas. Hacemos diez diagnósticos y elegimos dos oportunidades para pilotos pagos de alcance limitado.',
      detalle: 'Lo que aprendamos se documenta solo con la autorización de cada empresa.',
      puntosAria: 'Diez diagnósticos; dos pasan a piloto.',
      cta: 'Postula tu empresa',
    },
    juan: {
      saludo: '*Hola, soy Juan.*',
      cuerpo: [
        'Soy fundador de OCEAN. Construimos software empresarial, inteligencia artificial y dispositivos inteligentes para conectar personas, información y operaciones.',
        'No te pido que nos creas. Te pido una demostración corta para mostrarte una tarea completa hecha por nuestra tecnología, de principio a fin.',
        'Trabajamos de forma remota con empresas en Colombia y Estados Unidos, y vamos en persona cuando el proyecto lo requiere.',
      ],
      // variante del segundo párrafo cuando AGENDA.minutos tiene valor
      cuerpo2Min: 'No te pido que nos creas. Te pido {min} minutos para mostrarte una tarea completa hecha por nuestra tecnología, de principio a fin.',
      cta: 'Agenda la demostración',
    },
    laboratorio: {
      h2: 'Lo que estamos construyendo, *con su estado real.*',
      gadget: {
        nombre: '{gadget} · {gadgetModelo}',
        texto: 'Un dispositivo de IA para el trabajo fuera del escritorio: le hablas, consulta tus herramientas y te pide aprobación antes de actuar.',
        imgAlt: 'Pantalla del prototipo OG-001: el agente OCEAN explica que busca clientes en el CRM, prepara cotizaciones, redacta correos y crea tareas, y que pide aprobación para las acciones sensibles.',
        pie: 'Interfaz real del prototipo (firmware v0.0.3), capturada de su simulador de escritorio, que corre el mismo código de la pantalla.',
        enlace: 'Ver los avances en Instagram',
      },
      growth: {
        nombre: '{growth}',
        texto: 'Software para que tu empresa maneje su propio marketing. Todavía no está terminado.',
        enlace: 'Entrar a la lista de interesados',
        whatsapp: 'Hola OCEAN. Quiero entrar a la lista de interesados de {growth}.',
      },
      metiq: {
        nombre: 'METIQ',
        texto: 'Inteligencia de precios de metales preciosos. Software propio, en línea.',
        enlace: 'metiq.co',
      },
    },
    faq: {
      h2: 'Lo que nos preguntan *antes de la demostración.*',
      items: [
        { q: '¿Qué es {frontdesk}?', a: 'Un asistente de voz con IA que contesta las llamadas de tu negocio, entiende qué necesita quien llama, lo registra en tu CRM, agenda y deja el seguimiento listo para tu equipo.' },
        { q: '¿Reemplaza a mi equipo?', a: 'No. Atiende lo repetitivo y las llamadas que hoy se pierden. Lo que necesita criterio humano pasa a una persona, con el resumen de la llamada.' },
        { q: '¿Se presenta como inteligencia artificial?', a: 'Sí. Se presenta como el asistente virtual de tu negocio.' },
        { q: '¿En qué idiomas atiende?', a: 'En español y en inglés.' },
        { q: '¿Qué es {businessos}?', a: 'Software operativo hecho a la medida de tu empresa: inventario, proyectos, CRM, documentos y automatizaciones en un solo sistema. Se vende por diagnóstico y propuesta.' },
        { q: '¿Cuánto cuesta?', a: 'Depende del alcance. Después del diagnóstico te enviamos por escrito el alcance, las etapas y el precio.' },
        { q: '¿Dónde están?', a: 'Operamos de forma remota desde Colombia, con clientes en Colombia y Estados Unidos, y vamos en persona cuando el proyecto lo requiere.' },
        { q: '¿{gadget} está a la venta?', a: 'Todavía no. {gadgetModelo} es un prototipo que desarrollamos y probamos dentro de OCEAN.' },
      ],
    },
    cierre: {
      h2: 'Mira el sistema *funcionar.*',
      lede: 'Cuatro respuestas y eliges un horario. Si prefieres, escríbenos por WhatsApp.',
    },
  },

  en: {
    portada: {
      h1: 'Watch the system work. *Then decide.*',
      lede:
        'We build AI front desks that answer, sort and book your calls, plus custom software that runs your operations, for companies in the U.S. and Colombia. Here’s a test call, start to finish.',
      escuchar: 'Play the test call',
      mercados: 'Miami · Cartagena',
    },
    soluciones: {
      h2: 'Two products today. *You can watch both work.*',
      paraQuien: 'Who it’s for',
      frontdesk: {
        estado: 'Available now · Miami and Cartagena',
        nombre: '{frontdesk}',
        def: 'Voice assistants and smart reception: they answer the call, sort the request, book the appointment and follow up.',
        // verbatim from the miami-hvac-en test call (line p1 in escenarios.mjs): change both together
        cita: 'My AC stopped cooling, and it’s ninety degrees in here.',
        citaPie: 'From the test call: a high-priority visit, booked and confirmed by text, without anyone on the team picking up the phone.',
        miami: 'Property services, HVAC and contractors with 5 to 75 people.',
        cartagena: 'Hotels and tour operators with an admin team.',
        enlace: 'See {frontdesk}',
      },
      businessos: {
        estado: 'Sold after a diagnosis and proposal',
        nombre: '{businessos}',
        def: 'Custom operations software: inventory, projects, CRM, documents, automations and business AI.',
        escenaNota: 'Sample scene: a job-site order inside custom-built software.',
        miami: 'Construction, distribution and multi-location services.',
        cartagena: 'Distributors, builders and companies with inventory.',
        enlace: 'See {businessos}',
      },
    },
    proceso: {
      h2: 'First you watch it work. *Then we talk scope.*',
      pasos: [
        { t: 'Demo', d: 'A complete task, start to finish, on screen.', dMin: '{min} minutes: a complete task, start to finish, on screen.' },
        { t: 'Diagnosis', d: 'We look at how your team works today and where calls, time or data slip through.' },
        { t: 'Proposal', d: 'Scope, phases and price, in writing.' },
        { t: 'Contract', d: 'Clear acceptance milestones: you know what you get and when.' },
        { t: 'Implementation', d: 'We connect it to your systems, test it with real use and tune it.' },
      ],
      nota: 'We work remotely with companies in the U.S. and Colombia, and on site when the project calls for it.',
    },
    oceanlab: {
      h2: '10 companies, *10 diagnostics.*',
      texto: '{lab} is open to ten companies. We run ten diagnostics and pick two of them for paid pilots with a limited scope.',
      detalle: 'What we learn is documented only with each company’s permission.',
      puntosAria: 'Ten diagnostics; two become pilots.',
      cta: 'Apply with your company',
    },
    juan: {
      saludo: '*Hi, I’m Juan.*',
      cuerpo: [
        'I founded OCEAN. We build business software, artificial intelligence and intelligent devices that connect people, information and operations.',
        'I won’t ask you to take our word for it. I’ll ask for a short demo where you watch our technology complete a business task, start to finish.',
        'We work remotely with companies in the U.S. and Colombia, and we come on site when the project needs it.',
      ],
      cuerpo2Min: 'I won’t ask you to take our word for it. I’ll ask for {min} minutes to show you our technology completing a business task, start to finish.',
      cta: 'Book the demo',
    },
    laboratorio: {
      h2: 'What we’re building, *and where it really stands.*',
      gadget: {
        nombre: '{gadget} · {gadgetModelo}',
        texto: 'An AI device for work away from the desk: you talk to it, it checks your tools and asks for approval before it acts.',
        imgAlt: 'Screen of the OG-001 prototype: the OCEAN agent explains, in Spanish, that it can look up clients in the CRM, prepare quotes, draft emails and create tasks, and that it asks for approval on sensitive actions.',
        pie: 'Real prototype interface (firmware v0.0.3, in Spanish), captured from its desktop simulator, which runs the same screen code.',
        enlace: 'Follow the progress on Instagram',
      },
      growth: {
        nombre: '{growth}',
        texto: 'Software for companies to run their own marketing. It isn’t finished yet.',
        enlace: 'Join the waitlist',
        whatsapp: 'Hi OCEAN. Please add me to the {growth} waitlist.',
      },
      metiq: {
        nombre: 'METIQ',
        texto: 'Precious-metals price intelligence. Our own software, live.',
        enlace: 'metiq.co',
      },
    },
    faq: {
      h2: 'What people ask *before the demo.*',
      items: [
        { q: 'What is {frontdesk}?', a: 'An AI voice assistant that answers your business calls, understands what the caller needs, logs it in your CRM, books the appointment and leaves the follow-up ready for your team.' },
        { q: 'Does it replace my team?', a: 'No. It handles the repetitive calls and the ones you miss today. Anything that needs human judgment goes to a person, with the call summary.' },
        { q: 'Does it say it’s AI?', a: 'Yes. It introduces itself as your business’s virtual assistant.' },
        { q: 'Which languages does it speak?', a: 'English and Spanish.' },
        { q: 'What is {businessos}?', a: 'Operations software built around your company: inventory, projects, CRM, documents and automations in one system. It’s sold after a diagnosis and a written proposal.' },
        { q: 'How much does it cost?', a: 'It depends on scope. After the diagnosis we send you the scope, phases and price in writing.' },
        { q: 'Where are you based?', a: 'We operate remotely from Colombia, with clients in the U.S. and Colombia, and we come on site when the project calls for it.' },
        { q: 'Can I buy {gadget}?', a: 'Not yet. {gadgetModelo} is a prototype we build and test inside OCEAN.' },
      ],
    },
    cierre: {
      h2: 'See it *for yourself.*',
      lede: 'Four quick answers, then pick a time. Or message us on WhatsApp.',
    },
  },
}
