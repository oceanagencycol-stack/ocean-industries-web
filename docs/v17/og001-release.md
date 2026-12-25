# OG-001 en la web
La sección actual (25-dic-2026) está explicada en `docs/v19/NOTAS.md` → «Ocean Gadget». Lo que sigue vigente de la versión anterior:

- `api/gadget-demo.js` y `lib/gadget-public.js` entregan los dos PDF de ejemplo (cotización y acta) en los tres idiomas. Los datos son ficticios.
- Las acciones reales (correo y llamada) están apagadas: `GADGET_DEMO_ENABLED` no existe en producción y la página ya no las ofrece. Si algún día se
  activan, van con proveedores aparte (nunca el número asignado al aparato), con verificación de quien recibe y con pruebas a un destino propio.
- El chino de los PDF usa la fuente CID estándar: revisar en el visor de destino si cambia.
