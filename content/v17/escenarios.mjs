/**
 * Los guiones de la señal: tres llamadas de prueba (con audio) y dos escenas de Business OS (sin audio).
 * Dueño: P1. Medios (voces, dirección, archivos): docs/v17/MEDIOS.md.
 *
 * Honestidad (PLAN §9): todo es ficticio y la interfaz lo dice. Los negocios de las llamadas (Hotel Casa Marea en
 * Cartagena, Bayline Air en Miami) y las personas son inventados; se buscaron en la web el 9-dic y no apareció un
 * negocio con ese nombre en esa ciudad. Las escenas no nombran empresa («distribuidora de materiales»): los nombres
 * comunes en español ya existen como razón social de empresas reales en la región. El asistente siempre se presenta como asistente virtual. No diagnostica ni inventa
 * precios: toma datos, prioriza, agenda y avisa.
 *
 * CONGELADO (9-dic): el audio de las tres llamadas ya se generó con estas líneas tal cual (MEDIOS §2). Cambiar una línea
 * obliga a regenerar su toma y a remontar la llamada con tools/v17/llamada.py.
 *
 * Tiempos: `pausa` es el silencio antes de la línea (ms). Los inicios y finales reales (t0, t1) los escribe
 * tools/v17/llamada.py en content/v17/tiempos/<id>.json (lines[], cues[], ring, envelope); mientras no exista, el build los
 * estima (2,6 palabras por segundo en español, 2,8 en inglés) para que la vista previa sin sonido funcione igual.
 * Cada `paso` se enciende cuando termina la línea `tras` (o en `t`, en segundos, en las escenas).
 * Las citas de la home (home.mjs → soluciones.frontdesk.cita) son textuales de la línea p1: cambian juntas.
 */
export default {
  'cartagena-hotel': {
    tipo: 'llamada',
    idioma: 'es',
    mercado: 'cartagena',
    etiqueta: { es: 'Cartagena · hotel', en: 'Cartagena · hotel' },
    encabezado: 'Hotel Casa Marea · Cartagena',
    timbre: 'co', // tono de llamada de Colombia: 425 Hz, un timbre corto
    roles: { ia: 'Asistente', persona: 'Huésped' },
    voces: { ia: 'ia-es', persona: 'laura' }, // ver MEDIOS.md §2
    duracionObjetivo: 44,
    lineas: [
      { id: 'i1', quien: 'ia', pausa: 0, texto: 'Hotel Casa Marea, buenas noches, le habla la asistente virtual. ¿En qué le ayudo?' },
      { id: 'p1', quien: 'persona', pausa: 350, texto: 'Hola, buenas noches. Tengo una reserva para mañana, pero mi vuelo llega tarde. ¿Me pueden recoger en el aeropuerto?' },
      { id: 'i2', quien: 'ia', pausa: 400, texto: 'Claro que sí. ¿Me confirma su nombre?' },
      { id: 'p2', quien: 'persona', pausa: 300, texto: 'Laura Méndez.' },
      { id: 'i3', quien: 'ia', pausa: 450, texto: 'Gracias, Laura. Ya encontré su reserva: habitación doble, dos noches, desde mañana. ¿A qué hora aterriza?' },
      { id: 'p3', quien: 'persona', pausa: 350, texto: 'A las nueve y cuarto de la noche, desde Bogotá.' },
      { id: 'i4', quien: 'ia', pausa: 450, texto: 'Perfecto. Le agendo el traslado a las nueve y cuarenta, en llegadas nacionales. El conductor la espera con su nombre.' },
      { id: 'p4', quien: 'persona', pausa: 300, texto: '¡Excelente, muchas gracias!' },
      { id: 'i5', quien: 'ia', pausa: 350, texto: 'Con gusto. Le envío la confirmación por WhatsApp y dejo avisada a la recepción. Feliz viaje, Laura.' },
    ],
    pasos: [
      { id: 'clasificacion', tras: 'p1', valor: 'Reserva existente · traslado desde el aeropuerto + llegada tarde' },
      { id: 'registro', tras: 'i3', valor: 'Laura Méndez · reserva 4471 · nota: aterriza 9:15 p. m. desde Bogotá' },
      { id: 'agenda', tras: 'i4', valor: 'Traslado · mañana 9:40 p. m. · llegadas nacionales' },
      { id: 'seguimiento', tras: 'i5', valor: 'Confirmación por WhatsApp a la huésped · aviso a recepción: llegada tarde' },
    ],
  },

  'miami-hvac-en': {
    tipo: 'llamada',
    idioma: 'en',
    mercado: 'miami',
    etiqueta: { es: 'Miami · aire acondicionado (inglés)', en: 'Miami · HVAC' },
    encabezado: 'Bayline Air · Miami',
    timbre: 'us', // tono de llamada de EE. UU.: 440 + 480 Hz, un timbre corto
    roles: { ia: 'AI assistant', persona: 'Caller' },
    voces: { ia: 'ia-en', persona: 'mike' },
    duracionObjetivo: 43,
    lineas: [
      { id: 'i1', quien: 'ia', pausa: 0, texto: 'Thanks for calling Bayline Air, this is the virtual assistant. How can I help?' },
      { id: 'p1', quien: 'persona', pausa: 350, texto: 'Hi, this is Mike. My AC stopped cooling, and it’s ninety degrees in here.' },
      { id: 'i2', quien: 'ia', pausa: 400, texto: 'Sorry to hear that, Mike. Is anyone at home who’s elderly, an infant, or has a medical condition?' },
      { id: 'p2', quien: 'persona', pausa: 300, texto: 'My mom’s here. She’s seventy-eight.' },
      { id: 'i3', quien: 'ia', pausa: 450, texto: 'Thank you. I’m marking this high priority. What’s your ZIP code?' },
      { id: 'p3', quien: 'persona', pausa: 350, texto: 'Three, three, one, seven, six. We’re in Kendall.' },
      { id: 'i4', quien: 'ia', pausa: 450, texto: 'Got it. The earliest technician can be there tomorrow between eight and ten a.m. Does that work?' },
      { id: 'p4', quien: 'persona', pausa: 300, texto: 'Yes, that works.' },
      { id: 'i5', quien: 'ia', pausa: 350, texto: 'You’re booked. I’m texting you a confirmation now, and the technician will call when they’re on the way. Stay cool, Mike.' },
    ],
    pasos: [
      { id: 'clasificacion', tras: 'i3', valor: 'Repair · AC not cooling · high priority (elderly person at home)' },
      { id: 'registro', tras: 'p3', valor: 'New customer · Mike R. · Kendall, FL 33176 · AC not cooling' },
      { id: 'agenda', tras: 'p4', valor: 'Technician visit · tomorrow 8–10 a.m.' },
      { id: 'seguimiento', tras: 'i5', valor: 'Text confirmation sent · dispatcher note: elderly person at home' },
    ],
  },

  'miami-hvac-es': {
    tipo: 'llamada',
    idioma: 'es',
    mercado: 'miami',
    etiqueta: { es: 'Miami · aire acondicionado', en: 'Miami · HVAC (Spanish)' },
    encabezado: 'Bayline Air · Miami',
    timbre: 'us',
    roles: { ia: 'Asistente', persona: 'Cliente' },
    voces: { ia: 'ia-es', persona: 'rafael' },
    duracionObjetivo: 45,
    lineas: [
      { id: 'i1', quien: 'ia', pausa: 0, texto: 'Bayline Air, buenas tardes, le habla la asistente virtual. ¿En qué le ayudo?' },
      { id: 'p1', quien: 'persona', pausa: 350, texto: 'Hola, habla Rafael. El aire acondicionado dejó de enfriar y aquí adentro hace un calor tremendo.' },
      { id: 'i2', quien: 'ia', pausa: 400, texto: 'Lo siento, Rafael. ¿Hay en la casa alguna persona mayor, un bebé o alguien con una condición médica?' },
      { id: 'p2', quien: 'persona', pausa: 300, texto: 'Sí, mi mamá. Tiene ochenta años.' },
      { id: 'i3', quien: 'ia', pausa: 450, texto: 'Entendido, lo marco como prioridad alta. ¿Me da su código postal?' },
      { id: 'p3', quien: 'persona', pausa: 350, texto: 'Tres, tres, cero, uno, dos. Estamos en Hialeah.' },
      { id: 'i4', quien: 'ia', pausa: 450, texto: 'Perfecto. El técnico más cercano puede ir mañana entre ocho y diez de la mañana. ¿Le sirve?' },
      { id: 'p4', quien: 'persona', pausa: 300, texto: 'Sí, perfecto.' },
      { id: 'i5', quien: 'ia', pausa: 350, texto: 'Listo, quedó agendado. Le mando la confirmación por mensaje de texto, y el técnico lo llama antes de llegar.' },
    ],
    pasos: [
      { id: 'clasificacion', tras: 'i3', valor: 'Reparación · el aire no enfría · prioridad alta (persona mayor en casa)' },
      { id: 'registro', tras: 'p3', valor: 'Cliente nuevo · Rafael · Hialeah, FL 33012 · el aire no enfría' },
      { id: 'agenda', tras: 'p4', valor: 'Visita técnica · mañana de 8 a 10 a. m.' },
      { id: 'seguimiento', tras: 'i5', valor: 'Confirmación por SMS · nota al despachador: persona mayor en casa' },
    ],
  },

  'bos-cartagena': {
    tipo: 'escena',
    idioma: 'es',
    mercado: 'cartagena',
    etiqueta: { es: 'Cartagena · distribuidora', en: 'Cartagena · distributor' },
    encabezado: 'WhatsApp de obra · distribuidora de materiales · Cartagena',
    roles: { sistema: '{businessos}', obra: 'Obra', gerencia: 'Gerencia' },
    duracion: 20, // segundos de la escena (reloj propio, sin audio)
    lineas: [
      { id: 'm1', quien: 'obra', t: 0, texto: 'Buenos días. Para la obra de Manga necesito 40 bultos de cemento mañana a primera hora.' },
      { id: 's1', quien: 'sistema', t: 3, texto: 'Recibido. Reviso el inventario.' },
      { id: 's2', quien: 'sistema', t: 7, texto: 'Hay 26 en bodega. Para los 14 que faltan preparé una orden de compra al proveedor de siempre.' },
      { id: 'm2', quien: 'gerencia', t: 12, texto: 'Aprobada.' },
      { id: 's3', quien: 'sistema', t: 14, texto: 'Listo: 26 salen hoy de bodega y 14 llegan mañana a las 6:30 a la obra. Inventario actualizado.' },
    ],
    pasos: [
      { id: 'solicitud', t: 3.5, valor: 'Obra Manga · 40 bultos de cemento gris de 50 kg · mañana 6:30 a. m.' },
      { id: 'inventario', t: 5.5, valor: 'Bodega Mamonal · disponibles: 26 · faltan: 14' },
      { id: 'compra', t: 9, valor: 'OC-0391 · 14 bultos · pendiente de aprobación' },
      { id: 'aprobacion', t: 12.5, valor: 'OC-0391 aprobada por gerencia · 7:46 a. m.' },
      { id: 'despacho', t: 16, valor: 'Despacho programado · mañana 6:30 a. m. · obra Manga' },
    ],
  },

  'bos-miami': {
    tipo: 'escena',
    idioma: 'en',
    mercado: 'miami',
    etiqueta: { es: 'Miami · distribuidora', en: 'Miami · supplier' },
    encabezado: 'Job-site WhatsApp · building-supply distributor · Miami',
    roles: { sistema: '{businessos}', obra: 'Job site', gerencia: 'Manager' },
    duracion: 20,
    lineas: [
      { id: 'm1', quien: 'obra', t: 0, texto: 'Morning. For the Doral job site I need 40 bags of concrete mix first thing tomorrow.' },
      { id: 's1', quien: 'sistema', t: 3, texto: 'Got it. Checking inventory.' },
      { id: 's2', quien: 'sistema', t: 7, texto: '26 are in the warehouse. For the other 14 I drafted a purchase order to your usual supplier.' },
      { id: 'm2', quien: 'gerencia', t: 12, texto: 'Approved.' },
      { id: 's3', quien: 'sistema', t: 14, texto: 'Done: 26 leave the warehouse today and 14 reach the job site tomorrow at 6:30. Inventory updated.' },
    ],
    pasos: [
      { id: 'solicitud', t: 3.5, valor: 'Doral job site · 40 bags of concrete mix, 80 lb · tomorrow 6:30 a.m.' },
      { id: 'inventario', t: 5.5, valor: 'Medley warehouse · in stock: 26 · short: 14' },
      { id: 'compra', t: 9, valor: 'PO-0391 · 14 bags · waiting for approval' },
      { id: 'aprobacion', t: 12.5, valor: 'PO-0391 approved by the manager · 7:46 a.m.' },
      { id: 'despacho', t: 16, valor: 'Delivery scheduled · tomorrow 6:30 a.m. · Doral job site' },
    ],
  },
}
