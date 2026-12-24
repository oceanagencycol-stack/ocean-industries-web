import sys; sys.path.insert(0,'/tmp/bl')
from comun import *
import argparse, time
a=argparse.ArgumentParser(); a.add_argument('--w',type=int,default=400); a.add_argument('--h',type=int,default=500); a.add_argument('--m',type=int,default=64); a.add_argument('--o',default='/tmp/bl/horiz.png')
A=a.parse_args()
limpiar()
# las tres barras de la E, con las medidas del logotipo (largo 109,74 · radio 9,91 · paso 37,18)
K=1/36; R=9.91*K; LARGO=(109.74-2*9.91)*K; PASO=37.18*K
vid=bpy.data.materials.new('vidrio'); vid.use_nodes=True; nt=vid.node_tree; b=nt.nodes['Principled BSDF']; out=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]
b.inputs['Base Color'].default_value=(1,1,1,1); b.inputs['Roughness'].default_value=.0; b.inputs['IOR'].default_value=1.46; b.inputs['Transmission Weight'].default_value=1
va=nt.nodes.new('ShaderNodeVolumeAbsorption'); va.inputs['Color'].default_value=lin('#2aa2ff'); va.inputs['Density'].default_value=1.25; nt.links.new(va.outputs[0],out.inputs['Volume'])
gr=bpy.data.objects.new('E',None); bpy.context.collection.objects.link(gr)
for i in range(3):
    z=.02+ (2-i)*PASO*1.12
    # cápsula: esfera partida y estirada
    nu,nv=128,96; V=[];F=[]
    for j in range(nv+1):
        th=math.pi*j/nv; x=math.cos(th); s=math.sin(th); off=LARGO/2 if j<=nv/2 else -LARGO/2
        if j==nv//2: 
            for off2 in (LARGO/2,-LARGO/2):
                for k in range(nu): ph=2*math.pi*k/nu; V.append((off2,R*math.cos(ph),R*math.sin(ph)))
            continue
        for k in range(nu): ph=2*math.pi*k/nu; V.append((R*x+off,R*s*math.cos(ph),R*s*math.sin(ph)))
    n=len(V)//nu
    for j in range(n-1):
        for k in range(nu): F.append((j*nu+k,j*nu+(k+1)%nu,(j+1)*nu+(k+1)%nu,(j+1)*nu+k))
    o=obj('barra',V,F,vid,smooth=True); o.location=(0,0,z); o.parent=gr
    m=o.modifiers.new('w','WELD'); m.merge_threshold=1e-5
gr.rotation_euler=(0,0,math.radians(-31)); gr.location=(.55,0,0)
rng=np.random.default_rng(11)
ondas=[(a_,2*np.pi/l,t,p_) for a_,l,t,p_ in zip(rng.uniform(.0015,.0052,10),rng.uniform(.5,3.2,10),rng.uniform(-.8,.8,10),rng.uniform(0,6.28,10))]
def f(X,Y):
    z=0
    for a_,k,t,p_ in ondas: z=z+a_*np.sin(k*(X*math.sin(t)+Y*math.cos(t))+p_)
    return z
agua=mat('agua','#0a3bd0',rough=.02,ior=1.33,spec=.6)
malla_agua(50,40,900,900,f,agua,oy=-9)
mundo([(0,'#eaf6ff'),(.03,'#bfe1fe'),(.10,'#6db0ff'),(.20,'#2a6bff'),(.36,'#1143e0'),(.8,'#0b2cb1')],1.0)
area('clave',(-4.5,-4,5.5),(0,0,1.2),4.5,230,'#ffffff',tam_y=4.5)
area('contra',(5,4.5,3.4),(0,0,1.2),3.4,260,'#dff1ff',tam_y=5)
camara((0,-9.4,1.0),(0,0,1.0),88,shift=(0,.025))
ajustes(A.w,A.h,A.m,A.o); s=bpy.context.scene; s.cycles.max_bounces=14; s.cycles.transmission_bounces=14; s.cycles.caustics_refractive=True; s.cycles.caustics_reflective=True; s.cycles.blur_glossy=.5; s.cycles.sample_clamp_indirect=6
t=time.time(); bpy.ops.render.render(write_still=True); print('seg',round(time.time()-t,1))
