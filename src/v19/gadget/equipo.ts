/**
 * Con qué equipo entró la persona, en lo que le importa al gadget: cómo puede oír y cómo puede entregar un archivo. Se mira el
 * nombre del navegador solo donde no hay otra manera de saberlo; lo demás se pregunta de frente (`canShare`, `available`).
 */
const UA = navigator.userAgent
export const android = /Android/i.test(UA)
/** iPhone y iPad: por dentro, todos sus navegadores son el mismo (Safari) */
export const iphone = /iPhone|iPad|iPod/i.test(UA) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(UA))
export const movil = android || iphone || /Mobile/i.test(UA)
export const cromo = /Chrome\/|Chromium\/|Edg\//.test(UA)
export const zorro = /Firefox\//.test(UA) && !movil
const version = Number(UA.match(/Version\/(\d+)/)?.[1] ?? 0)
/** donde cortar una escucha puede dejar sordas a las que siguen: todo iPhone que no se sepa que es anterior a iOS 27 */
export const iphoneDelicado = iphone && !(version && version < 27)
/** las versiones de Safari donde ya se sabe que solo la primera escucha de cada pestaña recibe sonido */
export const iphoneSordo = iphone && /Version\/27\.[0-3]\b/.test(UA)
/** Safari de verdad, no otro navegador ni una aplicación por encima */
export const safari = iphone && /Version\/[\d.]+.*Safari\//.test(UA) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|YaBrowser/.test(UA)
/** el navegador que una aplicación abre por dentro: no deja oír, y en Android tampoco descargar */
export const enApp = /Instagram|FBAN\/|FBAV\/|FB_IAB\/|musical_ly|trill_|BytedanceWebview|LinkedInApp|Snapchat|Barcelona|Twitter|Pinterest|; ?wv\)/.test(UA) || (iphone && /GSA\//.test(UA))
