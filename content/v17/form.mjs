/**
 * Captación: el formulario de cuatro campos del plan (empresa, cargo, problema, horizonte) y el paso 2 (la agenda,
 * WhatsApp y la línea de EE. UU.). Dueño: P4. Formato: ver content/v17/sitio.mjs.
 * Plantillas: {empresa} {cargo} {problema} {horizonte} {ref} {producto} se llenan en el navegador con las respuestas.
 */
export default {
  es: {
    titulo: {
      general: 'Cuéntanos qué quieres resolver',
      frontdesk: 'Cuéntanos qué llamadas quieres atender',
      businessos: 'Cuéntanos qué proceso quieres ordenar',
      lab: 'Postula tu empresa a {lab}',
    },
    pasoUno: 'Paso 1 de 2',
    pasoDos: 'Paso 2 de 2',
    campos: {
      empresa: { label: 'Empresa', ph: 'Nombre de tu empresa' },
      cargo: {
        label: 'Tu cargo',
        ph: 'Ej.: gerente de operaciones',
        sugerencias: ['Dueño o dueña', 'Gerente general', 'Gerente de operaciones', 'Director administrativo'],
      },
      problema: {
        label: '¿Qué quieres resolver?',
        ph: {
          general: 'Ej.: se nos pierden llamadas fuera de horario',
          frontdesk: 'Ej.: de noche nadie contesta las reservas',
          businessos: 'Ej.: el inventario vive en tres hojas de cálculo',
          lab: 'Ej.: las solicitudes de obra llegan por WhatsApp y se pierden',
        },
        ayuda: 'Una o dos frases bastan.',
      },
      horizonte: {
        label: '¿Cuándo te gustaría implementarlo?',
        opciones: [
          { v: 'este-mes', t: 'Este mes' },
          { v: '1-3-meses', t: 'En 1 a 3 meses' },
          { v: '3-6-meses', t: 'En 3 a 6 meses' },
          { v: 'explorando', t: 'Estoy explorando' },
        ],
      },
    },
    enviar: 'Continuar a la agenda',
    privacidad: 'Usamos estas respuestas para preparar tu demostración. Detalles en Privacidad.',
    errores: {
      requerido: 'Falta este dato.',
      corto: 'Cuéntanos un poco más (al menos 10 caracteres).',
      opcion: 'Elige una opción.',
      resumen: 'Revisa los campos marcados.',
    },
    paso2: {
      titulo: 'Elige un horario',
      texto: 'Ya tenemos tus respuestas. Elige el día y la hora; te llega la confirmación por correo.',
      cargando: 'Cargando la agenda…',
      fallo: 'La agenda no cargó aquí.',
      abrir: 'Abrir la agenda en Cal.com',
      otroCanal: '¿Prefieres otro canal?',
      whatsapp: 'Escríbenos por WhatsApp',
      llamar: 'Llama o escribe en EE. UU.: {usTelTxt}',
      editar: 'Cambiar mis respuestas',
      listo: {
        titulo: 'Listo, quedó agendado.',
        texto: 'Te llega la confirmación por correo con el enlace de la reunión. Nos vemos en la demostración.',
      },
    },
    plantillas: {
      whatsapp:
        'Hola OCEAN. Quiero una demostración.\nEmpresa: {empresa}\nCargo: {cargo}\nQuiero resolver: {problema}\nCuándo: {horizonte}\nRef.: {ref}',
      notasCal: 'Empresa: {empresa} · Cargo: {cargo} · Quiere resolver: {problema} · Cuándo: {horizonte} · Ref.: {ref}',
    },
    sinJs: 'Al continuar se abre la agenda de OCEAN en Cal.com con tus respuestas.',
  },
  en: {
    titulo: {
      general: 'Tell us what you want to fix',
      frontdesk: 'Tell us which calls you want answered',
      businessos: 'Tell us which process you want to organize',
      lab: 'Apply to {lab}',
    },
    pasoUno: 'Step 1 of 2',
    pasoDos: 'Step 2 of 2',
    campos: {
      empresa: { label: 'Company', ph: 'Your company’s name' },
      cargo: {
        label: 'Your role',
        ph: 'E.g., operations manager',
        sugerencias: ['Owner', 'General manager', 'Operations manager', 'Office manager'],
      },
      problema: {
        label: 'What do you want to fix?',
        ph: {
          general: 'E.g., we miss calls after hours',
          frontdesk: 'E.g., nobody picks up when the techs are on jobs',
          businessos: 'E.g., our inventory lives in three spreadsheets',
          lab: 'E.g., job-site requests come in by text and get lost',
        },
        ayuda: 'A sentence or two is enough.',
      },
      horizonte: {
        label: 'When would you like to have it running?',
        opciones: [
          { v: 'este-mes', t: 'This month' },
          { v: '1-3-meses', t: 'In 1 to 3 months' },
          { v: '3-6-meses', t: 'In 3 to 6 months' },
          { v: 'explorando', t: 'Just exploring' },
        ],
      },
    },
    enviar: 'Continue to scheduling',
    privacidad: 'We use these answers to prepare your demo. Details in Privacy.',
    errores: {
      requerido: 'This is required.',
      corto: 'Tell us a bit more (at least 10 characters).',
      opcion: 'Pick one option.',
      resumen: 'Please check the highlighted fields.',
    },
    paso2: {
      titulo: 'Pick a time',
      texto: 'We have your answers. Pick a day and time; you’ll get the confirmation by email.',
      cargando: 'Loading the calendar…',
      fallo: 'The calendar didn’t load here.',
      abrir: 'Open the calendar on Cal.com',
      otroCanal: 'Prefer another channel?',
      whatsapp: 'Message us on WhatsApp',
      llamar: 'Call or text {usTelTxt}',
      editar: 'Change my answers',
      listo: {
        titulo: 'You’re booked.',
        texto: 'The confirmation with the meeting link is on its way to your inbox. See you at the demo.',
      },
    },
    plantillas: {
      whatsapp:
        'Hi OCEAN. I’d like a demo.\nCompany: {empresa}\nRole: {cargo}\nWhat I want to fix: {problema}\nWhen: {horizonte}\nRef.: {ref}',
      notasCal: 'Company: {empresa} · Role: {cargo} · Wants to fix: {problema} · When: {horizonte} · Ref.: {ref}',
    },
    sinJs: 'Continuing opens OCEAN’s calendar on Cal.com with your answers.',
  },
}
