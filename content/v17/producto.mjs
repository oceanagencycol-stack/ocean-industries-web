/**
 * Las páginas de producto: AI FrontDesk (/recepcionista-ia, /en/ai-receptionist) y Business OS
 * (/software-a-la-medida, /en/custom-software). Dueño: P3. Formato: ver content/v17/sitio.mjs.
 * Son las páginas de captación de los correos (Miami) y de los anuncios (Cartagena): la señal arriba, el formulario
 * abajo, una llamada a la acción visible en cada pantalla.
 */
export default {
  es: {
    frontdesk: {
      portada: {
        estado: 'Se vende ahora · Miami y Cartagena',
        h1: 'Tu negocio contesta siempre. *Aunque nadie esté mirando el teléfono.*',
        lede: '{frontdesk} atiende las llamadas de tu negocio, entiende qué necesita quien llama, lo registra en tu CRM, agenda y deja el seguimiento listo para tu equipo.',
        escuchar: 'Escuchar la llamada de prueba',
      },
      queHace: {
        h2: 'Cuatro cosas en *cada llamada.*',
        items: [
          { t: 'Atiende', d: 'Contesta de día y de noche, en español o en inglés, y se presenta como el asistente virtual de tu negocio.' },
          { t: 'Clasifica', d: 'Distingue una reserva de una urgencia, una cotización o una consulta, y le pone prioridad.' },
          { t: 'Agenda', d: 'Ofrece horarios de tu agenda y deja la cita confirmada.' },
          { t: 'Hace seguimiento', d: 'Registra la llamada en tu CRM y envía la confirmación por WhatsApp o mensaje de texto, con un resumen para tu equipo.' },
        ],
      },
      foto: {
        // F1 (MEDIOS.md): recepción de hotel boutique en Cartagena, de noche
        alt: 'Recepción de un hotel boutique en Cartagena, de noche: la recepcionista atiende a una huésped en el mostrador.',
        frase: 'Mientras tu equipo atiende a quien tiene enfrente, *el asistente contesta el teléfono.*',
      },
      dato: {
        // Fuente verificada el 9-dic-2026. Solo se publica con la fuente y la fecha a la vista. El 34 % de HVAC está
        // en un gráfico del informe que no se pudo leer: no se usa hasta verificarlo.
        cifra: '52 %',
        texto: 'de las llamadas a negocios de servicios del hogar las atendió una persona. El resto no habló con nadie.',
        detalle: 'El mismo informe encontró que el 55 % de esos negocios no le pide a quien llama que agende, y llama a los agentes de IA disponibles a toda hora «la palanca más grande» para contestar más y más rápido.',
        fuente: 'Invoca, Home Services Lead Conversion Benchmarks Report 2026 (julio de 2026)',
        url: 'https://www.invoca.com/reports/the-invoca-home-services-lead-conversion-benchmarks-report-2026',
      },
      noHace: {
        h2: 'Lo que *no* hace.',
        items: [
          'No inventa precios ni disponibilidad: responde con la información que tu negocio le da.',
          'No diagnostica por teléfono: toma los datos y agenda a la persona indicada.',
          'No se queda con lo difícil: cuando la solicitud necesita criterio humano, pasa la llamada o deja la tarea con el resumen.',
        ],
      },
      conecta: {
        h2: 'Se conecta con *lo que ya usas.*',
        texto: 'Tu agenda, tu CRM, WhatsApp o mensajes de texto, y el correo. Si usas un sistema propio, revisamos la integración en el diagnóstico.',
      },
      paraQuien: {
        h2: 'Para quién es.',
        miami: 'Servicios de propiedades, HVAC y contratistas, de 5 a 75 personas. Inglés y español.',
        cartagena: 'Hoteles y operadores turísticos con equipo administrativo.',
      },
      faq: {
        h2: 'Preguntas sobre *{frontdesk}.*',
        items: [
          { q: '¿Suena como un robot?', a: 'Usa voces naturales y se presenta como asistente virtual. Escucha la llamada de prueba de arriba y decide tú.' },
          { q: '¿Qué pasa si no entiende la solicitud?', a: 'Lo dice, toma los datos de contacto y pasa la llamada a una persona o le deja la tarea con el resumen.' },
          { q: '¿Atiende en español y en inglés?', a: 'Sí. En Miami puede atender en los dos idiomas.' },
          { q: '¿Qué pasa con los datos de las llamadas?', a: 'Definimos contigo qué se guarda y por cuánto tiempo. Los datos de tu negocio son de tu negocio.' },
          { q: '¿Y si quiero grabar las llamadas?', a: 'Depende de dónde estés. En Florida, por ejemplo, la ley pide el consentimiento de todas las partes para grabar una llamada (Fla. Stat. 934.03), así que el asistente lo avisa al empezar. Lo revisamos en el diagnóstico; no es asesoría legal.' },
          { q: '¿En cuánto tiempo queda funcionando?', a: 'Depende de tus sistemas. La propuesta trae las etapas y las fechas por escrito.' },
          { q: '¿Cuánto cuesta?', a: 'Depende del alcance. Después del diagnóstico te enviamos por escrito el alcance, las etapas y el precio.' },
        ],
      },
    },
    businessos: {
      portada: {
        estado: 'Por diagnóstico y propuesta',
        h1: 'Tu operación en un solo sistema. *Hecho a la medida de cómo trabajas.*',
        lede: '{businessos} es software operativo a la medida: inventario, proyectos, CRM, documentación, automatizaciones e IA empresarial, conectados en un mismo lugar.',
        verEscena: 'Ver la escena de ejemplo',
      },
      queConstruimos: {
        h2: 'Lo que *construimos.*',
        items: [
          { t: 'Inventario y compras', d: 'Existencias por bodega, órdenes de compra y alertas cuando algo se acaba.' },
          { t: 'Proyectos y obras', d: 'Tareas, responsables, avances y materiales de cada proyecto.' },
          { t: 'Clientes (CRM)', d: 'Cada cliente con su historial, sus solicitudes y su seguimiento.' },
          { t: 'Documentos', d: 'Cotizaciones, órdenes y actas generadas con los datos del sistema.' },
          { t: 'Automatizaciones', d: 'Lo que hoy se copia y se pega entre WhatsApp, correo y hojas de cálculo, hecho solo.' },
          { t: 'IA empresarial', d: 'Preguntas en lenguaje natural sobre tus datos, con las respuestas que da tu propio sistema.' },
        ],
      },
      foto: {
        // F3 (MEDIOS.md): bodega de distribución en Cartagena
        alt: 'Bodega de materiales en la zona industrial de Cartagena: estanterías con bultos y un supervisor revisando un pedido.',
        frase: 'El inventario deja de vivir en tres hojas de cálculo: *vive en un sistema que responde.*',
      },
      comoSeVende: {
        h2: 'Cómo se *vende.*',
        texto: 'No es un software genérico. Primero entendemos tu operación en un diagnóstico; después te proponemos alcance, etapas y precio por escrito. Cada etapa termina en algo que tu equipo ya puede usar.',
      },
      paraQuien: {
        h2: 'Para quién es.',
        miami: 'Construcción, distribución y servicios con varias sedes.',
        cartagena: 'Distribuidoras, constructoras y empresas con inventario.',
      },
      faq: {
        h2: 'Preguntas sobre *{businessos}.*',
        items: [
          { q: '¿Es un software que ya existe y me instalan?', a: 'No. Se construye a la medida de tu operación, por etapas, a partir de un diagnóstico.' },
          { q: '¿Tengo que dejar lo que uso hoy?', a: 'No necesariamente. Según el diagnóstico, se integra con lo que ya tienes o lo reemplaza por etapas.' },
          { q: '¿Cuánto tarda?', a: 'Depende del alcance. La propuesta trae las etapas y las fechas por escrito.' },
          { q: '¿De quién son los datos?', a: 'De tu empresa. Definimos contigo dónde viven, quién accede y cómo se respaldan.' },
          { q: '¿Cuánto cuesta?', a: 'Depende del alcance. Después del diagnóstico te enviamos por escrito el alcance, las etapas y el precio.' },
        ],
      },
    },
  },

  en: {
    frontdesk: {
      portada: {
        estado: 'Available now · Miami and Cartagena',
        h1: 'Every call answered. *Even when no one’s at the desk.*',
        lede: '{frontdesk} answers your business calls, understands what the caller needs, logs it in your CRM, books the appointment and leaves the follow-up ready for your team.',
        escuchar: 'Play the test call',
      },
      queHace: {
        h2: 'Four things *on every call.*',
        items: [
          { t: 'Answers', d: 'Day or night, in English or Spanish, and it introduces itself as your business’s virtual assistant.' },
          { t: 'Sorts', d: 'Tells a booking from an emergency, a quote or a question, and sets the priority.' },
          { t: 'Books', d: 'Offers openings from your calendar and confirms the appointment.' },
          { t: 'Follows up', d: 'Logs the call in your CRM and sends the confirmation by text or WhatsApp, with a summary for your team.' },
        ],
      },
      foto: {
        // F2 (MEDIOS.md): van de servicio en una calle residencial de Miami, al atardecer
        alt: 'A service van parked on a residential street in Miami at dusk, side door open, a technician walking toward the house with a toolbox.',
        frase: 'While your techs are out on jobs, *the assistant answers the phone.*',
      },
      dato: {
        cifra: '52%',
        texto: 'of calls to home-services businesses reached a person. The rest talked to no one.',
        detalle: 'The same report found that 55% of those businesses don’t ask the caller to book, and calls 24/7 AI agents “the single biggest lever” for answering more calls, faster.',
        fuente: 'Invoca, Home Services Lead Conversion Benchmarks Report 2026 (July 2026)',
        url: 'https://www.invoca.com/reports/the-invoca-home-services-lead-conversion-benchmarks-report-2026',
      },
      noHace: {
        h2: 'What it *doesn’t* do.',
        items: [
          'It doesn’t make up prices or availability: it answers with the information your business gives it.',
          'It doesn’t diagnose over the phone: it takes the details and books the right person.',
          'It doesn’t keep the hard calls: when a request needs human judgment, it transfers the call or leaves a task with the summary.',
        ],
      },
      conecta: {
        h2: 'Works with *what you already use.*',
        texto: 'Your calendar, your CRM, text messages or WhatsApp, and email. If you run your own system, we review the integration during the diagnosis.',
      },
      paraQuien: {
        h2: 'Who it’s for.',
        miami: 'Property services, HVAC and contractors with 5 to 75 people. English and Spanish.',
        cartagena: 'Hotels and tour operators with an admin team.',
      },
      faq: {
        h2: 'Questions about *{frontdesk}.*',
        items: [
          { q: 'Does it sound like a robot?', a: 'It uses natural voices and introduces itself as a virtual assistant. Play the test call above and judge for yourself.' },
          { q: 'What if it doesn’t understand the request?', a: 'It says so, takes the contact details and transfers the call to a person or leaves them a task with the summary.' },
          { q: 'Does it handle English and Spanish?', a: 'Yes. In Miami it can answer in both.' },
          { q: 'What happens to the call data?', a: 'We agree with you on what is stored and for how long. Your business data belongs to your business.' },
          { q: 'Can calls be recorded?', a: 'It depends on where you are. Florida, for example, requires every party’s consent to record a call (Fla. Stat. 934.03), so the assistant says so at the start. We review it in the diagnosis; this isn’t legal advice.' },
          { q: 'How long until it’s running?', a: 'It depends on your systems. The proposal lists the phases and dates in writing.' },
          { q: 'How much does it cost?', a: 'It depends on scope. After the diagnosis we send you the scope, phases and price in writing.' },
        ],
      },
    },
    businessos: {
      portada: {
        estado: 'Sold after a diagnosis and proposal',
        h1: 'Your operation in one system. *Built around how you work.*',
        lede: '{businessos} is custom operations software: inventory, projects, CRM, documents, automations and business AI, connected in one place.',
        verEscena: 'See the sample scene',
      },
      queConstruimos: {
        h2: 'What we *build.*',
        items: [
          { t: 'Inventory and purchasing', d: 'Stock by warehouse, purchase orders and alerts when something runs low.' },
          { t: 'Projects and job sites', d: 'Tasks, owners, progress and materials for every project.' },
          { t: 'Customers (CRM)', d: 'Every customer with their history, requests and follow-up.' },
          { t: 'Documents', d: 'Quotes, orders and sign-offs generated from your system’s data.' },
          { t: 'Automations', d: 'What gets copied and pasted today between WhatsApp, email and spreadsheets, done on its own.' },
          { t: 'Business AI', d: 'Plain-language questions about your data, answered by your own system.' },
        ],
      },
      foto: {
        // F3 (MEDIOS.md): la misma bodega de la página en español; el texto no dice ciudad
        alt: 'A building-supply warehouse at dawn: pallets of cement bags, tall racks and a supervisor checking an order on a tablet.',
        frase: 'Inventory stops living in three spreadsheets: *it lives in a system that answers.*',
      },
      comoSeVende: {
        h2: 'How it’s *sold.*',
        texto: 'It isn’t off-the-shelf software. First we learn your operation in a diagnosis; then we propose scope, phases and price in writing. Every phase ends in something your team can already use.',
      },
      paraQuien: {
        h2: 'Who it’s for.',
        miami: 'Construction, distribution and multi-location services.',
        cartagena: 'Distributors, builders and companies with inventory.',
      },
      faq: {
        h2: 'Questions about *{businessos}.*',
        items: [
          { q: 'Is it existing software you install?', a: 'No. It’s built around your operation, in phases, starting from a diagnosis.' },
          { q: 'Do I have to drop what I use today?', a: 'Not necessarily. Depending on the diagnosis, it integrates with what you have or replaces it in phases.' },
          { q: 'How long does it take?', a: 'It depends on scope. The proposal lists the phases and dates in writing.' },
          { q: 'Who owns the data?', a: 'Your company. We agree with you on where it lives, who can access it and how it’s backed up.' },
          { q: 'How much does it cost?', a: 'It depends on scope. After the diagnosis we send you the scope, phases and price in writing.' },
        ],
      },
    },
  },
}
