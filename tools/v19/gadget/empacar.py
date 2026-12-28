"""Convierte los cuadros de la película (pelicula.py) en lo que usa la web:
    python3 empacar.py <carpeta de cuadros> <carpeta de fotos grandes>     → public/v17/gadget/
  cine.bin      los 124 cuadros en AVIF, en orden de urgencia (primero uno de cada ocho): la portada los pide al acercarse
  giro.bin      los 21 cuadros de girar, más chicos, para el teléfono
  disco.mp4/webm  la misma película, reencuadrada a lo alto, para el teléfono: corre una vez
  *-1600.webp…  las fotos quietas (el disco, por dentro, de frente)
  datos.ts      dónde queda la pantalla en cada cuadro y el borde de cada capa al abrirse
Pide opencv, pillow (con AVIF) y ffmpeg."""
import cv2, hashlib, json, os, struct, subprocess, sys, io, glob
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__)); SAL=os.path.join(AQUI,'../../../public/v17/gadget'); FONDO=np.array([13,9,8],np.float32)  # BGR de #08090d, el fondo de la escena: AVIF y WebP lo devuelven idéntico
N,VUELTA,W,H=104,20,1280,800
def lee(ruta):
    im=cv2.imread(ruta,-1); return im.astype(np.float32)/257 if im.dtype==np.uint16 else im.astype(np.float32)
SIL={}  # cuadro → silueta de cada capa (sale de datos.json)
curva=lambda t:(lambda t:t*t*t*(t*(6*t-15)+10))(np.clip(t,0,1))
def orilla(n,q): return curva(np.minimum(np.arange(n)+.5,n-np.arange(n)-.5)/(n/2)/q).astype(np.float32)
def mascara(w,h,f):
    """(cuánto queda de la foto, dónde está el aparato). De cerca el aparato llena el cuadro y solo se funde la orilla; después
    la luz de la mesa es una mancha redonda que se apaga antes del borde, y el aparato queda entero gracias a su silueta"""
    recto=orilla(w,.13)[None,:]*orilla(h,.15)[:,None]; t=float(curva((f-14)/16)); k=np.zeros((h,w),np.uint8)
    for p in SIL[f]: cv2.fillPoly(k,[np.round(np.array(p)*[w,h]*16).astype(np.int32)],255,cv2.LINE_AA,4)
    k=cv2.GaussianBlur(cv2.dilate(k,np.ones((3,3),np.uint8),iterations=max(1,round(w/640))),(0,0),w/900).astype(np.float32)/255
    if t<=0: return recto[...,None],k[...,None]
    y,x=np.mgrid[0:h,0:w].astype(np.float32); alto=float(curva((f-46)/20)); r=np.hypot((x/w-.5)/.5,(y/h-(.56+.08*alto))/(.46-.10*alto)); m=recto*(1-t)+curva(1.0-(r-.20)/.80)*t
    return np.maximum(m,k*orilla(w,.10)[None,:]*orilla(h,.08)[:,None])[...,None],k[...,None]
TINTA_MESA=np.array([1.16,1.0,.84],np.float32)  # la luz de la mesa va en un solo tono: sin saltos de color en lo oscuro
def acaba(im,f=0):
    """el resplandor de una cámara de verdad (lo muy claro se derrama) y los bordes que se funden con el fondo de la página"""
    h,w=im.shape[:2]; k=w/1280
    chico=cv2.resize(im,(w//4,h//4),interpolation=cv2.INTER_AREA); luz=chico.max(2,keepdims=True); alto=chico*np.clip((luz-150)/95,0,1)
    b=sum(cv2.GaussianBlur(alto,(0,0),s*k)*p for s,p in ((2.2,.20),(8,.17),(26,.13))); b=cv2.resize(b,(w,h),interpolation=cv2.INTER_LINEAR)*np.array([1.10,1.0,.93],np.float32)
    d=255-(255-im)*(255-np.clip(b,0,255))/255-FONDO; m,ap=mascara(w,h,f)
    mesa=(d@np.array([.114,.587,.299],np.float32))[...,None]*TINTA_MESA
    return FONDO+(d*ap+mesa*(1-ap))*m
def orden(n,fin=103):
    """primero uno de cada ocho y el último (con eso ya se puede recorrer y llegar a la pantalla), después los del medio, y al
    final los de girar, del más parecido a la vista de frente al más girado"""
    v=[]
    for paso,ini in ((8,0),(8,4),(4,2),(2,1)): v+=[i for i in range(ini,fin+1,paso) if i not in v]+([fin] if fin not in v else [])
    return v+sorted(range(fin+1,n),key=lambda i:abs(i-113.5))
def reordena():
    """python3 empacar.py --orden: cambia el orden de los cuadros de cine.bin sin volver a comprimirlos, y la versión en datos.ts"""
    r=f'{SAL}/cine.bin'; b=open(r,'rb').read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); p=4+n; F={}
    for i,t in zip(h['i'],h['t']): F[i]=b[p:p+t]; p+=t
    paquete(r,[(i,F[i]) for i in orden(len(F))],h['w'],h['h'])
    d=os.path.join(AQUI,'../../../src/v19/gadget/datos.ts'); s=open(d,encoding='utf8').read(); v=hashlib.sha1(open(r,'rb').read()).hexdigest()[:8]
    a=s.split("VERSION = '")[1][:8]; open(d,'w',encoding='utf8').write(s.replace(a,v,1)); print('versión',a,'→',v)
def avif(im,q): b=io.BytesIO(); Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGR2RGB)).save(b,'AVIF',quality=q,speed=4,subsampling='4:2:0'); return b.getvalue()
def webp(im,q): b=io.BytesIO(); Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGR2RGB)).save(b,'WEBP',quality=q,method=6); return b.getvalue()
def paquete(ruta,cuadros,w,h):
    """cuadros: [(número, bytes)] ya en el orden de descarga"""
    cab=json.dumps({'w':w,'h':h,'i':[n for n,_ in cuadros],'t':[len(b) for _,b in cuadros]},separators=(',',':')).encode()
    with open(ruta,'wb') as f:
        f.write(struct.pack('<I',len(cab))); f.write(cab); [f.write(b) for _,b in cuadros]
    print(os.path.basename(ruta),os.path.getsize(ruta)//1024,'KB,',len(cuadros),'cuadros')
sua=lambda t:(lambda t:t*t*t*(t*(6*t-15)+10))(min(1,max(0,t)))
# el encuadre del teléfono: [cuadro, centro x, centro y, ancho visible] en partes del cuadro
ALTO=[(0,.50,.50,.52),(15,.50,.47,.56),(27,.50,.50,.74),(40,.50,.52,.80),(46,.50,.52,.80),(68,.50,.52,.5625),(80,.50,.52,.5625),(103,.50,.485,.5625)]
def encuadre(f):
    for a,b in zip(ALTO[:-1],ALTO[1:]):
        if f<=b[0]: t=sua((f-a[0])/(b[0]-a[0])); return tuple(x+(y-x)*t for x,y in zip(a[1:],b[1:]))
    return ALTO[-1][1:]
def vertical(im,f,w,h):
    """recorta (o encoge sobre el fondo) el cuadro de 16:10 a una ventana de w×h"""
    H_,W_=im.shape[:2]; cx,cy,an=encuadre(f); k=w/(an*W_); M=np.array([[k,0,w/2-cx*W_*k],[0,k,h/2-cy*H_*k]],np.float32)
    return cv2.warpAffine(im,M,(w,h),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=[float(x) for x in FONDO])
def lista(im): return np.clip(im,0,255).astype(np.uint8)
def _cine(a):
    n,ruta=a; im=lista(acaba(lee(ruta),n)); alto=lista(vertical(im.astype(np.float32),min(n,103),720,800))
    if n<=103: cv2.imwrite(f'{TMP}/v{n:03d}.png',alto,[cv2.IMWRITE_PNG_COMPRESSION,1])
    return n,avif(im,62),(avif(alto,62) if n>=103 else None)
def fotos(ruta,n,nombre,anchos,cal,recorte=None,alto=None):
    im=lista(acaba(lee(ruta),n)); h,w=im.shape[:2]
    if recorte:  # cuadrada, con los lados fundidos en el fondo
        x=(w-h)//2; im=im[:,x:x+h].astype(np.float32); t=np.clip(np.minimum(np.arange(h)+.5,h-np.arange(h)-.5)/(h*.2),0,1).astype(np.float32); m=(t*t*(3-2*t))[None,:,None]; im=lista(FONDO+(im-FONDO)*m)
    if alto: im=lista(vertical(im.astype(np.float32),n,*alto))
    for a in anchos:
        q=cv2.resize(im,(a,round(im.shape[0]*a/im.shape[1])),interpolation=cv2.INTER_AREA); r=f'{SAL}/{nombre}-{a}.webp'; open(r,'wb').write(webp(q,cal)); print(os.path.basename(r),q.shape[1::-1],os.path.getsize(r)//1024,'KB')
def grano():
    """una tesela de puntos blancos casi invisibles (alfa de 0 a 5 sobre 255): rompe los escalones de los degradados oscuros"""
    r=np.random.default_rng(7); a=np.round(np.clip((r.random((128,128))+r.random((128,128)))*2.5,0,5)).astype(np.uint8); Image.fromarray(np.dstack([np.full_like(a,255),a]),'LA').save(f'{SAL}/grano.png',optimize=True); print('grano.png',os.path.getsize(f'{SAL}/grano.png')//1024,'KB')
def carga(ruta):
    D={int(k):v for k,v in json.load(open(ruta)).items()}; SIL.update({k:v['s'] for k,v in D.items()}); return D
def datos(D):
    """dónde está la pantalla en cada cuadro (cuando ya mira de frente) y el borde derecho de cada capa al abrirse. La versión
    va en la dirección de los medios: las medidas y los cuadros guardados en el navegador siempre son de la misma película"""
    v=hashlib.sha1(open(f'{SAL}/cine.bin','rb').read()).hexdigest()[:8]; n=lambda v,d:(f'{v:.{d}f}'.rstrip('0').rstrip('.') or '0').replace('0.','.',1)
    P=','.join(f"{f}:[{','.join(n(c,4) for p in D[f]['q'] for c in p)}]" for f in range(94,N+VUELTA)); nombres=('vidrio','pantalla','aro','placa','parlante','cuerpo')
    C=','.join(f"{f}:[{','.join('['+n(D[f]['c'][k][1][0],3)+','+n(D[f]['c'][k][1][1],3)+']' for k in nombres)}]" for f in range(60,91))
    open(os.path.join(AQUI,'../../../src/v19/gadget/datos.ts'),'w').write(f'''/**
 * Medidas de la película (las escribe tools/v19/gadget/empacar.py): dónde quedan en cada cuadro las cuatro esquinas de la
 * pantalla y el borde derecho de cada capa, en partes del cuadro.
 */
export const VERSION = '{v}'
export const PANTALLA: Record<number, number[]> = {{{P}}}
/** cristal, pantalla, anillo, placa, parlante y cuerpo: [x, y] */
export const CAPAS: Record<number, [number, number][]> = {{{C}}}
''')
if __name__=='__main__' and sys.argv[1:]==['--orden']: reordena()
elif __name__=='__main__':
    from multiprocessing import Pool
    from tempfile import mkdtemp
    CU,GR=sys.argv[1:3]; TMP=mkdtemp(prefix='disco-'); os.makedirs(SAL,exist_ok=True); grano(); D=carga(f'{CU}/datos.json')
    with Pool(2) as p: R={n:(a,g) for n,a,g in p.imap_unordered(_cine,[(n,f'{CU}/f{n:03d}.png') for n in range(N+VUELTA)],4)}
    paquete(f'{SAL}/cine.bin',[(n,R[n][0]) for n in orden(N+VUELTA)],W,H)
    paquete(f'{SAL}/giro.bin',[(n,R[n][1]) for n in sorted(range(103,N+VUELTA),key=lambda n:abs((113.5 if n==103 else n)-113.5))],720,800)
    for ext,ops in (('webm',['-c:v','libvpx-vp9','-crf','34','-b:v','0','-row-mt','1','-cpu-used','2','-g','104']),('mp4',['-c:v','libx264','-preset','veryfast','-crf','24','-movflags','+faststart'])):
        r=f'{SAL}/disco.{ext}'; subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','24','-i',f'{TMP}/v%03d.png','-an',*ops,'-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',r],check=True); print(os.path.basename(r),os.path.getsize(r)//1024,'KB')
    fotos(f'{GR}/f042.png',42,'disco',(900,1600),84); fotos(f'{GR}/f042.png',42,'disco-alto',(720,),84,alto=(1080,1200))
    fotos(f'{GR}/f075.png',75,'dentro',(800,1400),84,recorte=True); fotos(f'{GR}/f103.png',103,'frente',(1200,2400),82)
    datos(D); [os.remove(x) for x in glob.glob(f'{TMP}/*')]; os.rmdir(TMP)
