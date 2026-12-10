# Agentes de la demo en vivo (v17)

Dos agentes conversacionales de ElevenLabs atienden como la recepción de un negocio **ficticio** mientras la web
enciende la clasificación, el registro en el CRM, la cita y el seguimiento con herramientas de cliente.

- Dueño en el repo: P6 (`docs/v17/paquetes/P6-en-vivo.md`).
- Quien los crea y prueba en ElevenLabs: el despacho.
- Primero se cambia aquí y después se pega tal cual.
- Cada cambio se hace en una rama del agente y se fusiona solo con las pruebas en verde. Un fallo visto en una
  conversación real se vuelve prueba.

| | A1 · Hotel Casa Marea | A2 · Bayline Air |
|---|---|---|
| Escenarios de la web | `cartagena-hotel` | `miami-hvac-en` (inglés, base) y `miami-hvac-es` (preset `es`) |
| Prompt | `prompt-hotel-es.md` | `prompt-hvac-en.md` (trae su bloque en español) |
| Primer mensaje | «Hotel Casa Marea, le habla la asistente virtual. ¿En qué le puedo ayudar?» | EN: «Thanks for calling Bayline Air, this is the virtual assistant. How can I help?» · ES: «Bayline Air, le habla la asistente virtual. ¿En qué le puedo ayudar?» |
| Voz | la misma `ia-es` de la llamada grabada (MEDIOS §2) | `ia-en`; en el preset `es`, `ia-es` |
| Idiomas | español | inglés y español; la web pide `es` por override en `/recepcionista-ia?demo=miami` |
| Oído (ASR) | el de tiempo real que ofrezca la cuenta (p. ej. `scribe_realtime`) | igual |

**Configuración común:**
- **Modelo:** el más rápido que pase las pruebas, con razonamiento bajo y temperatura 0 (p. ej. `gemini-3.8-flash`).
  Se elige corriendo `pruebas.json` dos veces con cada candidato; si un modelo repite preguntas o no cierra, se
  descarta aunque sea más barato.
- **Duración máxima:** 150 s. Si la persona calla 12 s, una repregunta; a los 20 s, se despide y cuelga (`end_call`
  activado).
- **Herramientas de cliente:** las de `herramientas.json`. Esperan respuesta y responden en ≤ 3 s; la web contesta
  `Shown on screen.`. El agente no depende de la respuesta para seguir.
- **Autenticación:** agente **privado**; la web pide un token de conversación a `GET /api/voz-token`. Para una prueba
  en una vista previa sin la llave, se puede usar una copia del agente con lista de dominios (≤ 10 hosts; `localhost`
  solo durante la QA). Nunca las dos cosas en el mismo agente.
- **Límites de la cuenta:** concurrencia 3 y tope diario de 40 conversaciones en vista previa. En producción, lo que
  apruebe Juan.
- **Datos:** retención de conversaciones al mínimo que permita la cuenta. Nada de lo que se diga va al CRM de OCEAN.
- **Costo:** se cobra por minuto de conversación. Hay que verificar la tarifa en la consola antes de encender
  Production y anotar el gasto de las pruebas en `docs/elevenlabs.tsv`.

Al crear los agentes, el despacho:
1. Pone los `agent_id` en `DEMO_EN_VIVO.navegador.agentes` de `content/v17/sitio.mjs`.
2. Crea los ID de herramienta.
3. Corre `pruebas.json`.
4. Anota los resultados aquí, con fecha.
