"""El portátil de Business OS sobre el agua, de día.
Se corre con Blender como módulo de Python (pip install bpy) y tarda unos cuatro minutos en dos núcleos:
    python tools/v19/3d/portatil.py --w 2000 --h 1500 --m 112 --o <carpeta>/portatil.png
Escribe la imagen y un .json con las cuatro esquinas de la pantalla; `armar.py` pega ahí la interfaz nítida en cada idioma.
"""
import os, sys; AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
from comun import *
import argparse, time
a=argparse.ArgumentParser(); a.add_argument('--w',type=int,default=640); a.add_argument('--h',type=int,default=400); a.add_argument('--m',type=int,default=48); a.add_argument('--o',required=True); a.add_argument('--ui',default='',help='captura de la interfaz para los reflejos (opcional)')
A=a.parse_args()
import json
from bpy_extras.object_utils import world_to_camera_view as wcv
def esquinas(o,w,h,y,ruta):
    bpy.context.view_layer.update(); sc=bpy.context.scene; W_,H_=sc.render.resolution_x,sc.render.resolution_y
    q=[]
    for x,z in ((-w/2,h/2),(w/2,h/2),(w/2,-h/2),(-w/2,-h/2)):
        v=wcv(sc,sc.camera,o.matrix_world@Vector((x,y,z))); q.append((v.x*W_,(1-v.y)*H_))
    json.dump({'w':W_,'h':H_,'q':q},open(ruta,'w'))

limpiar()
SW,SH=2.90,2.90/1.6; B=.052; LW,LH,LT=SW+2*B,SH+2*B+.03,.046; BD,BT=2.06,.085; R=.10
alu=mat('alu','#aebdd2',metal=1,rough=.30); negro=mat('negro','#030406',rough=.12,spec=.25); tecla=mat('tecla','#11151d',rough=.42); hueco=mat('hueco','#8595ad',metal=1,rough=.38)
port=bpy.data.objects.new('port',None); bpy.context.collection.objects.link(port)
tapa=bpy.data.objects.new('tapa',None); bpy.context.collection.objects.link(tapa); tapa.parent=port
def en(o,p): o.parent=p; return o
L=en(losa('lid',LW,LH,R,LT,alu,bisel=.010,seg=5),tapa); L.location=(0,0,LH/2)
g=en(cara('vid',LW-.016,LH-.016,R-.008,-LT/2-.0006,negro),tapa); g.location=(0,0,LH/2)
p=en(cara('pan',SW,SH,.028,-LT/2-.0014,pantalla('pant',A.ui or os.path.join(AQUI,'../pantallas/portatil-es.png'),fuerza=.98,rough=.5,spec=.0)),tapa); p.location=(0,0,LH/2+.012)
tapa.location=(0,BD/2-.03,BT); tapa.rotation_euler=(math.radians(-13),0,0)
# base: losa acostada
b0=losa('base',LW,BD,R,BT,alu,bisel=.018,seg=5); b0.rotation_euler=(math.radians(-90),0,0); b0.location=(0,0,BT/2); b0.parent=port
def placa(x,y,w,h,r,z,m,t=.012,bis=.004):
    o=losa('pl',w,h,r,t,m,bisel=bis,seg=3); o.rotation_euler=(math.radians(-90),0,0); o.location=(x,y,z); o.parent=port; return o
placa(0,.33,2.52,.98,.03,BT-.003,hueco,t=.008,bis=.002)
fil=[(14,.147),(14,.147),(13,.147),(12,.147),(11,.147)]
y=.70
for i,(n,k) in enumerate(fil):
    anchos=[1]*n
    if i==1: anchos=[1]*13+[1.5]
    if i==2: anchos=[1.75]+[1]*11+[1.75]
    if i==3: anchos=[2.2]+[1]*10+[2.3]
    if i==4: anchos=[1,1,1,1.25,5.2,1.25,1,1,1,1,1][:11]
    tot=sum(anchos); u=(2.46-.026*(len(anchos)-1))/tot; x=-1.23
    for an in anchos:
        w=u*an; placa(x+w/2,y,w,.155,.022,BT+.004,tecla,t=.012,bis=.004); x+=w+.026
    y-=.183
placa(0,-.60,1.12,.66,.035,BT+.0006,alu,t=.003,bis=.001)
port.location=(0,0,.0); port.rotation_euler=(0,0,math.radians(-13))
rng=np.random.default_rng(9)
ondas=[(a_,2*np.pi/l,t,p_) for a_,l,t,p_ in zip(rng.uniform(.0016,.0055,9),rng.uniform(.9,3.8,9),rng.uniform(-.8,.8,9),rng.uniform(0,6.28,9))]
def f(X,Y):
    c,s=math.cos(math.radians(-13)),math.sin(math.radians(-13)); x=X*c+Y*s; yy=-X*s+Y*c
    d=np.hypot(np.maximum(np.abs(x)-LW/2+.05,0),np.maximum(np.abs(yy)-BD/2+.05,0))
    z=-.02+.014*np.sin(2*np.pi*d/.42-1.0)*np.exp(-d/2.4)*np.clip(d/.12,0,1)
    for a_,k,t,p_ in ondas: z=z+a_*np.sin(k*(X*math.sin(t)+Y*math.cos(t))+p_)
    return z
agua=mat('agua','#8cc4fb',rough=.03,ior=1.33,spec=.6)
malla_agua(60,45,1000,900,f,agua,oy=-10)
mundo([(0,'#ffffff'),(.03,'#f3f9ff'),(.14,'#d6ecfd'),(.38,'#a9d6fb'),(.8,'#7fbef7')],1.0)
area('clave',(-5,-5.5,6),(0,0,.8),3.2,420,'#ffffff',tam_y=3.2)
area('lado',(5.5,-1,3),(0,0,.8),2,150,'#cfe6ff',tam_y=3)
camara((0,-11.6,1.12),(0,0,1.12),104,shift=(0,-.03))
ajustes(A.w,A.h,A.m,A.o)
esquinas(p,SW,SH,-LT/2-.0014,A.o.replace('.png','.json'))
t=time.time(); bpy.ops.render.render(write_still=True); print('seg',round(time.time()-t,1))
