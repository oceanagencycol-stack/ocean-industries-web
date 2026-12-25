"""La película del Ocean Gadget, cuadro por cuadro.
Orden completo (pide `bpy`, cairocffi, opencv, pillow y ffmpeg; unos 35 minutos en dos núcleos):
    node pantalla.cjs <texturas> · python3 pcb.py <texturas>                       la pantalla en reposo y la placa
    python3 pelicula.py --t <texturas> --o <cuadros> --m 8                         los 124 cuadros a 1280 × 800
    python3 pelicula.py --t <texturas> --o <grandes> --m 8 --w 2400 --h 1500 --cuadros 42,75,103   las tres fotos
    python3 empacar.py <cuadros> <grandes>                                         → public/v17/gadget y datos.ts
0-15 acercamiento: el anillo se enciende · 16-45 el aparato y la pantalla despierta · 46-79 se abre por capas ·
80-103 se cierra y queda la pantalla de frente · 104-123 vuelta de ±28° para girarlo con el dedo."""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from escena import *
from scipy.interpolate import PchipInterpolator
from scipy.spatial import ConvexHull
from bpy_extras.object_utils import world_to_camera_view as wcv
N,VUELTA=104,20
sua=lambda x:(lambda t:t*t*t*(t*(6*t-15)+10))(min(1,max(0,x)))
def sup(az,z): a=math.radians(az); return (R*math.sin(a),-R*math.cos(a),z)
#        cuadro az    el   dist  mira               apertura
CLAVES=[(0,   -47,  6.0, 12.4, sup(-36,1.86),     1.5),
        (15,  -13,  8.5, 14.2, sup(-3.5,1.98),    1.7),
        (27,  -13,  14.5,22.5, (-.1,-2.0,1.6),    3.2),
        (40,  -14,  20,  33,   (0,0,1.45),        7),
        (46,  -10,  21.5,34,   (0,0,1.7),         9),
        (58,  6,    24.5,54,   (0,0,4.55),        16),
        (68,  18,   25.5,65,   (0,0,6.05),        22),
        (80,  30,   25,  65,   (0,0,6.05),        22),
        (88,  22,   31,  63.5, (0,0,5.7),         20),
        (103, 0,    63,  42.5, (0,-.3,1.35),      14)]
F=[k[0] for k in CLAVES]; P=lambda g:PchipInterpolator(F,[g(k) for k in CLAVES])
C_az,C_el,C_d,C_x,C_y,C_z,C_f=P(lambda k:k[1]),P(lambda k:k[2]),P(lambda k:math.log(k[3])),P(lambda k:k[4][0]),P(lambda k:k[4][1]),P(lambda k:k[4][2]),P(lambda k:math.log(k[5]))
CAPAS=('vidrio','pantalla','aro','placa','parlante','cuerpo'); ALTO=dict(vidrio=9.7,pantalla=7.75,aro=5.95,placa=4.25,parlante=2.15,cuerpo=0)
def estado(f):
    g=min(f,N-1); q=dict(az=float(C_az(g)),el=float(C_el(g)),dist=math.exp(float(C_d(g))),obj=(float(C_x(g)),float(C_y(g)),float(C_z(g))),f=math.exp(float(C_f(g))))
    if f>=N:
        i=f-N; q['az']=-28*(1-i/(VUELTA/2)) if i<VUELTA/2 else 28*(i-VUELTA/2+1)/(VUELTA/2)
    # cada capa sale un poco después de la de arriba y entra en el orden contrario
    z={}
    for i,n in enumerate(CAPAS):
        a=sua((g-46-i*1.5)/21); c=1-sua((g-80-(5-i)*1.0)/15); z[n]=ALTO[n]*min(a,c)
    ab=max(z.values())/9.7
    q.update(z=z,abierto=ab,frente=sua((g-86)/15),aro=sua((g-1)/11),base=sua((g-5)/11),pant=sua((g-21)/12)*(1-sua((g-95)/8)))
    return q
def main():
    a=argparse.ArgumentParser(); a.add_argument('--w',type=int,default=1280); a.add_argument('--h',type=int,default=800); a.add_argument('--m',type=int,default=16); a.add_argument('--o',required=True); a.add_argument('--cuadros',default=''); a.add_argument('--paso',type=int,default=1); a.add_argument('--t',required=True,help='carpeta con ui.png y pcb.png'); a.add_argument('--logo',default=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../marca/v3/logo-sin-r.svg')); a.add_argument('--soldatos',action='store_true'); A=a.parse_args()
    os.makedirs(A.o,exist_ok=True); limpiar(); g,capas,M=aparato(A.logo,ui=os.path.abspath(f'{A.t}/ui.png'),pcb=os.path.abspath(f'{A.t}/pcb.png'))
    for im in bpy.data.images:
        if 'pcb' in im.filepath: im.alpha_mode='CHANNEL_PACKED'
    piso(); L=luces(); cam=camara(); em=lambda m:M[m].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; E0={k:em(k).default_value for k in('aro','linea','pant','led')}
    fs=[int(x) for x in A.cuadros.split(',')] if A.cuadros else list(range(0,N+VUELTA,A.paso)); datos={}
    for f in fs:
        out=f'{A.o}/f{f:03d}.png'; q=estado(f); ab=q['abierto']
        for n in CAPAS: capas[n].location=(0,0,q['z'][n])
        mirar(cam,q['az'],q['el'],q['dist'],q['obj'],f=q['f'],foco=q['dist'] if f<20 else q['dist']-(1-ab)*2.6*math.cos(math.radians(q['el'])))
        em('aro').default_value=E0['aro']*q['aro']; em('linea').default_value=E0['linea']*q['base']; em('pant').default_value=E0['pant']*q['pant']; em('led').default_value=E0['led']*(.05+.95*ab)*q['aro']
        fr=q['frente']; L['cielo']['techo'].default_value=1.25*(1-.72*ab)*(1-.62*fr); L['cielo']['azul'].default_value=1.5*(1-.35*ab); L['cielo']['lejos'].default_value=.85*(1-ab)*(1-fr); L['relleno'].data.energy=2600+27500*ab+7000*fr
        for o in bpy.data.objects:
            if o.name.startswith('led') and o.type=='MESH' and 'pcb' not in o.name: o.hide_render=ab<.02
        ajustes(A.w,A.h,A.m,out,umbral=.04); bpy.context.view_layer.update(); sc=bpy.context.scene
        p2=lambda v:(lambda w:(round(w.x,5),round(1-w.y,5)))(wcv(sc,cam,Vector(v)))
        zp=2.795+q['z']['pantalla']; r=3.80; d={'q':[p2(v) for v in((-r,r,zp),(r,r,zp),(r,-r,zp),(-r,-r,zp))]}
        az=math.radians(q['az']); ux,uy=math.cos(az),math.sin(az)
        d['c']={n:[p2((s*rr*ux,s*rr*uy,zz+q['z'][n])) for s in(-1,1)] for n,rr,zz in(('vidrio',4.56,2.83),('pantalla',4.04,2.67),('aro',4.80,2.72),('placa',4.02,2.24),('parlante',4.1,1.7),('cuerpo',4.8,1.5))}
        # la silueta de cada capa (radio y altura): separa el aparato de la mesa al fundir los bordes
        d['s']=[]
        for n,rr,z0,z1 in(('vidrio',4.56,2.74,2.91),('pantalla',4.04,2.6,2.74),('aro',4.8,2.6,2.905),('placa',4.04,2.1,2.75),('parlante',4.3,.42,2.1),('cuerpo',4.8,0,2.66)):
            pt=np.array([p2((rr*math.cos(TAU*k/72),rr*math.sin(TAU*k/72),z+q['z'][n])) for z in(z0,z1) for k in range(72)]); d['s'].append([[round(float(c),4) for c in v] for v in pt[ConvexHull(pt).vertices]])
        datos[f]=d
        if A.soldatos or (os.path.exists(out) and not A.cuadros): continue
        t=time.time(); tmp=out.replace('.png','.tmp.png'); sc.render.filepath=tmp; bpy.ops.render.render(write_still=True); os.replace(tmp,out); print('CUADRO',f,round(time.time()-t,1),flush=True)
    ruta=f'{A.o}/datos.json'; prev=json.load(open(ruta)) if os.path.exists(ruta) else {}; prev.update({str(k):v for k,v in datos.items()}); json.dump(prev,open(ruta,'w'))
if __name__=='__main__': main()
