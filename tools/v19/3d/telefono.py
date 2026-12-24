"""El teléfono de Faro a media agua, de noche.
Se corre con Blender como módulo de Python (pip install bpy) y tarda unos cuatro minutos en dos núcleos:
    python tools/v19/3d/telefono.py --w 2000 --h 1500 --m 112 --o <carpeta>/telefono.png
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
W,H,G,R=.71,1.512,.082,.112
titanio=mat('titanio','#3b475c',metal=1,rough=.24); negro=mat('negro','#010205',rough=.05,spec=.6); boton=mat('boton','#465469',metal=1,rough=.22)
tel=bpy.data.objects.new('tel',None); bpy.context.collection.objects.link(tel)
piezas=[losa('cuerpo',W,H,R,G,titanio,bisel=.016,seg=6), cara('vidrio',W-.022,H-.022,R-.011,-G/2-.0008,negro),
        cara('pantalla',W-.05,H-.05,R-.025,-G/2-.0016,pantalla('pant',A.ui or os.path.join(AQUI,'../pantallas/telefono-es.png'),fuerza=1.0,rough=.05,spec=.35))]
for z,l in ((.34,.16),(.13,.09),(-.0,.09)):
    b=losa('bt',.012,l,.005,.03,boton,bisel=.003,seg=3); b.location=((-W/2-.004) if z!=.34 else (W/2+.004),0,z+.12); piezas.append(b)
for o in piezas: o.parent=tel
tel.location=(0,0,H/2-.10); tel.rotation_euler=(math.radians(-2.2),math.radians(0),math.radians(-15))
rng=np.random.default_rng(4)
ondas=[(a,2*np.pi/l,t,p) for a,l,t,p in zip(rng.uniform(.0012,.0042,9),rng.uniform(.55,2.6,9),rng.uniform(-.75,.75,9),rng.uniform(0,6.28,9))]
def f(X,Y):
    c,s=math.cos(math.radians(-15)),math.sin(math.radians(-15)); x=X*c+Y*s; y=-X*s+Y*c
    d=np.hypot(np.maximum(np.abs(x)-W/2+.03,0),y)
    z=.0125*np.sin(2*np.pi*d/.30-1.1)*np.exp(-d/2.6)*np.clip(d/.10,0,1)
    for a_,k,t,p in ondas: z=z+a_*np.sin(k*(X*math.sin(t)+Y*math.cos(t))+p)
    return z
agua=mat('agua','#010718',rough=.018,ior=1.33,spec=.55)
nt=agua.node_tree; b=nt.nodes['Principled BSDF']; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5.5,2.2,1); no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.7; no.inputs['Detail'].default_value=3; bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.05; bu.inputs['Distance'].default_value=.05
nt.links.new(tc.outputs['Object'],mp.inputs['Vector']); nt.links.new(mp.outputs[0],no.inputs['Vector']); nt.links.new(no.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
malla_agua(46,38,1100,1000,f,agua,oy=-7.4)
mundo([(0,'#0c2f9e'),(.010,'#09216f'),(.055,'#050f3c'),(.16,'#030920'),(.6,'#02040c')],1.0)
# halo detrás del teléfono: la luz que lo recorta
hm=bpy.data.materials.new('halo'); hm.use_nodes=True; n2=hm.node_tree; n2.nodes.clear(); out=n2.nodes.new('ShaderNodeOutputMaterial'); em=n2.nodes.new('ShaderNodeEmission'); tr=n2.nodes.new('ShaderNodeBsdfTransparent'); mx=n2.nodes.new('ShaderNodeMixShader'); g=n2.nodes.new('ShaderNodeTexGradient'); g.gradient_type='SPHERICAL'; t2=n2.nodes.new('ShaderNodeTexCoord'); pw=n2.nodes.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=2.0; ml=n2.nodes.new('ShaderNodeMath'); ml.operation='MULTIPLY'; ml.inputs[1].default_value=.62
em.inputs['Color'].default_value=lin('#1951FC'); em.inputs['Strength'].default_value=1.0
n2.links.new(t2.outputs['Object'],g.inputs[0]); n2.links.new(g.outputs[1],pw.inputs[0]); n2.links.new(pw.outputs[0],ml.inputs[0]); n2.links.new(ml.outputs[0],mx.inputs[0]); n2.links.new(tr.outputs[0],mx.inputs[1]); n2.links.new(em.outputs[0],mx.inputs[2]); n2.links.new(mx.outputs[0],out.inputs[0])
ho=obj('halo',[(-1,0,-1),(1,0,-1),(1,0,1),(-1,0,1)],[(0,1,2,3)],hm); ho.scale=(4.4,1,3.4); ho.location=(.2,14,2.0)
area('filoI',(-2.6,1.5,1.7),(-.2,0,.7),1.0,360,'#2f8bff',tam_y=3)
area('filoD',(2.7,1.1,1.4),(.2,0,.7),.9,330,'#00B4F0',tam_y=3)
t1=area('tira1',(0,8,3.4),(0,-1,0),12,46,'#8fcaff',tam_y=.5)
t2=area('tira2',(-3.5,7,1.9),(0,-1,0),5,16,'#00B4F0',tam_y=.4)
for q in (t1,t2): q.visible_diffuse=False
area('frente',(-1.7,-4.2,3.2),(0,0,.8),1.4,34,'#dbeaff',tam_y=2.4)
area('luzpant',(0,-.16,.75),(0,-2,.05),.6,5.5,'#bfe0ff',tam_y=1.2)
camara((0,-7.6,.62),(0,0,.62),112,shift=(-.055,.026))
ajustes(A.w,A.h,A.m,A.o)
esquinas(piezas[2],W-.05,H-.05,-G/2-.0016,A.o.replace('.png','.json'))
t=time.time(); bpy.ops.render.render(write_still=True); print('seg',round(time.time()-t,1))
