# El Ocean Gadget en el motor real de Safari (WebKitGTK), presentándose como un iPhone con iOS 27: escribirle, llevar la cita al
# calendario, bajar el PDF y caer en el micrófono del teclado cuando el navegador no puede oír. Completa a gadget-telefono.cjs, que
# imita los equipos en Chromium. No reemplaza un iPhone de verdad: este motor no trae reconocimiento de voz ni menú de compartir.
#
# Hace falta: apt install webkit2gtk-driver xvfb · pip install selenium
# Uso, con la vista previa arriba: xvfb-run -a -s "-screen 0 1400x1200x24" python3 qa/gadget-safari.py http://localhost:4175/ [carpeta]
# Termina en «el gadget en Safari, en verde».
# Si el motor se cierra solo («Session terminated without a reply»), es la tarjeta gráfica imitada: anteponer GALLIUM_DRIVER=softpipe.
import sys
import time

from selenium import webdriver
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.webkitgtk.options import Options
from selenium.webdriver.webkitgtk.service import Service

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4175/').rstrip('/') + '/'
FOTOS = sys.argv[2].rstrip('/') if len(sys.argv) > 2 else ''
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1'
mal = 0


def ok(nombre, si, x=''):
    global mal
    mal += not si
    print(f"  {'✓' if si else '✗'} {nombre}" + ('' if si else f'  → {x}'), flush=True)


o = Options()
o.binary_location = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'
o.add_argument('--automation')
o.add_argument('--user-agent=' + UA)
d = webdriver.WebKitGTK(options=o, service=Service('/usr/bin/WebKitWebDriver'))
js = d.execute_script
try:
    d.set_window_size(430, 932)
    d.get(BASE + '?lang=es&nointro=1')
    time.sleep(1)
    # errores, archivos y enlaces quedan anotados; lo que saldría a otra web no se abre
    js('''window.__err=[];window.__marca=1;window.__blobs=[];window.__toques=[]
      addEventListener('error',e=>__err.push(e.message+' '+e.filename+':'+e.lineno));addEventListener('unhandledrejection',e=>__err.push('promesa '+e.reason))
      const c=URL.createObjectURL;URL.createObjectURL=b=>(__blobs.push([b.type,b.size]),c.call(URL,b))
      const k=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){__toques.push([this.href.slice(0,60),this.target,this.download]);if(!/wa\\.me|calendar\\.google|mailto/.test(this.href))k.call(this)}
      const r=document.querySelector('[data-og-caja]').getBoundingClientRect();scrollTo({top:r.top+scrollY-60,behavior:'instant'})''')
    t0 = time.time()
    while time.time() - t0 < 70 and js('const c=document.querySelector(".og__pantalla");return !document.querySelector(".og__tu")||!c||!(parseFloat(c.style.opacity)>.9)'):
        time.sleep(1)
    ok('la pantalla enciende', js('return parseFloat(document.querySelector(".og__pantalla").style.opacity)>.9'))

    def estado():
        return js('return {dice:document.querySelector(".og__dice").textContent,botones:[...document.querySelectorAll(".og__acc button")].map(b=>b.dataset.id),foco:document.activeElement.className}')

    def di(frase):
        d.find_element('css selector', '.og__campo').send_keys(frase + Keys.ENTER)
        time.sleep(1.8)
        r = estado()
        print(f"    {frase} → {r['dice']} {r['botones']}", flush=True)
        return r

    def toca(donde, foto):
        js('window.__toques=[];window.__blobs=[]')
        b = d.find_element('css selector', donde)
        js('arguments[0].scrollIntoView({block:"center"})', b)
        time.sleep(0.4)
        b.click()
        time.sleep(2.2)
        if FOTOS:
            d.save_screenshot(f'{FOTOS}/safari-{foto}.png')
        return js('return {sigue:window.__marca===1,toques:window.__toques,blobs:window.__blobs}')

    di('cita con Laura el martes a las 3')
    ok('la cita aprobada ofrece el calendario y, si falla, Google Calendar', {'ics', 'google'} <= set(di('sí')['botones']))
    x = toca('.og__acc [data-id="ics"]', 'cita')
    # abierta y sin `download`: es lo que el iPhone reconoce como un evento. Un enlace data: lo bloquea sin avisar
    ok('la cita se abre como evento y la web sigue ahí', x['sigue'] and any(u.startswith('blob:') and t == '_self' and not b for u, t, b in x['toques']) and any(t.startswith('text/calendar') for t, _ in x['blobs']), x)
    di('cotiza 20 camisetas a 18.500')
    di('sí')
    x = toca('.og__acc [data-id="pdf"]', 'pdf')
    ok('el PDF se entrega y la web sigue ahí', x['sigue'] and any(t == 'application/pdf' and n > 2000 for t, n in x['blobs']), x)
    toca('.og__mic', 'microfono')
    r = estado()
    ok('sin reconocimiento de voz, el toque abre el campo para dictar con el teclado', r['foco'] == 'og__campo' and 'teclado' in r['dice'], r)
    e = js('return window.__err')
    ok('sin errores', not e, e)
    ok('nada se sale de la pantalla', js('return document.documentElement.scrollWidth<=innerWidth'))
finally:
    d.quit()
print('el gadget en Safari, en verde' if not mal else f'{mal} fallas')
sys.exit(bool(mal))
