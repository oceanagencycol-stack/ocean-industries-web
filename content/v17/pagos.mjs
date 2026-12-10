/**
 * Pagos en línea (/pagos, /en/payments): para clientes con un servicio acordado. Dueño: P3.
 * La lógica es la de src/ui/pay.ts (Wompi; la tarjeta nunca toca a OCEAN; la firma sale de /api/pago-wompi; el
 * regreso no confirma nada: lo confirma Wompi). Los textos que pay.ts escribe en el navegador (monto mínimo, estados)
 * siguen en pay.ts; aquí va el texto de la página. Formato: ver content/v17/sitio.mjs.
 */
export default {
  es: {
    h1: 'Paga o abona *tu servicio.*',
    lede: 'Para clientes con un servicio acordado con OCEAN. Pago seguro con tarjeta, PSE, Nequi o Bancolombia a través de Wompi. Escribe el monto y te mostramos el total con la comisión incluida.',
    moneda: 'Moneda',
    nombre: { label: 'Tu nombre', ph: 'Nombre completo' },
    correo: { label: 'Correo', ph: 'correo@ejemplo.com' },
    concepto: { label: 'Concepto', ph: 'Ej.: abono del proyecto' },
    monto: { label: 'Monto a pagar (COP)', ph: '$ 0' },
    usdNota: 'Se cobra en pesos colombianos a la tasa del día.',
    resumen: 'Resumen del pago',
    base: 'Monto base',
    comision: 'Comisión de Wompi (2,95 % + COP 700)',
    iva: 'IVA (19 % sobre la comisión)',
    total: 'Total a pagar',
    pagar: 'Pagar con Wompi',
    seguro: 'Pago cifrado: tus datos de tarjeta van directo a Wompi y nunca pasan por OCEAN.',
    dudas: '¿Dudas sobre un pago? Escríbenos por WhatsApp.',
  },
  en: {
    h1: 'Pay an invoice *or a deposit.*',
    lede: 'For clients with a service agreed with OCEAN. Secure payment by card, PSE, Nequi or Bancolombia through Wompi. Enter the amount and we’ll show the total with the fee included.',
    moneda: 'Currency',
    nombre: { label: 'Your name', ph: 'Full name' },
    correo: { label: 'Email', ph: 'email@example.com' },
    concepto: { label: 'What it’s for', ph: 'E.g., project deposit' },
    monto: { label: 'Amount (COP)', ph: '$ 0' },
    usdNota: 'Charged in Colombian pesos at today’s rate.',
    resumen: 'Payment summary',
    base: 'Base amount',
    comision: 'Wompi fee (2.95% + COP 700)',
    iva: 'VAT (19% on the fee)',
    total: 'Total',
    pagar: 'Pay with Wompi',
    seguro: 'Encrypted payment: your card details go straight to Wompi and never pass through OCEAN.',
    dudas: 'Questions about a payment? Message us on WhatsApp.',
  },
}
