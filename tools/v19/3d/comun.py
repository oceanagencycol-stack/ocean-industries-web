"""Piezas comunes de las dos escenas en 3D (geometría, materiales, luces, agua y cámara)."""
import bpy, math, numpy as np
from mathutils import Vector
def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def rr(w,h,r,n=24):
    pts=[]
    for cx,cy,a0 in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1):
            a=math.radians(a0+90*i/n); pts.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return pts
def obj(name,verts,faces,mat=None,smooth=False,uv=None):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    if uv is not None:
        l=me.uv_layers.new(name='UV')
        for p in me.polygons:
            for li in p.loop_indices: l.data[li].uv=uv[me.loops[li].vertex_index]
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o
def losa(name,w,h,r,t,mat,bisel=.01,seg=5):
    # losa en el plano XZ, grosor en Y
    pts=rr(w,h,r); n=len(pts)
    v=[(x,-t/2,z) for x,z in pts]+[(x,t/2,z) for x,z in pts]
    f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    o=obj(name,v,f,mat)
    b=o.modifiers.new('b','BEVEL'); b.width=bisel; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(50)
    for p in o.data.polygons: p.use_smooth=True
    e=o.modifiers.new('n','WEIGHTED_NORMAL'); e.keep_sharp=True
    return o
def cara(name,w,h,r,y,mat):
    pts=rr(w,h,r); 
    v=[(x,y,z) for x,z in pts]; uv=[(x/w+.5,z/h+.5) for x,z in pts]
    return obj(name,v,[tuple(range(len(pts)))],mat,uv=uv)
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def mat(name,color='#808080',metal=0,rough=.4,ior=1.45,coat=0,emis=None,fuerza=1,trans=0,spec=.5):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(color); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough; b.inputs['IOR'].default_value=ior
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Transmission Weight'].default_value=trans; b.inputs['Specular IOR Level'].default_value=spec
    if emis: b.inputs['Emission Color'].default_value=lin(emis); b.inputs['Emission Strength'].default_value=fuerza
    return m
def pantalla(name,img,fuerza=1.0,rough=.06,spec=.5):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img); t.interpolation='Cubic'; t.extension='EXTEND'
    b.inputs['Base Color'].default_value=(0.004,0.005,0.008,1); b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec
    nt.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=fuerza
    return m
def area(name,loc,mira,tam,pot,color='#ffffff',tam_y=None,camara=False):
    d=bpy.data.lights.new(name,'AREA'); d.energy=pot; d.color=lin(color)[:3]; d.size=tam
    if tam_y: d.shape='RECTANGLE'; d.size_y=tam_y
    o=bpy.data.objects.new(name,d); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(mira)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    o.visible_camera=camara
    return o
def camara(loc,mira,lente,shift=(0,0)):
    c=bpy.data.cameras.new('cam'); c.lens=lente; c.shift_x,c.shift_y=shift; c.clip_end=500
    o=bpy.data.objects.new('cam',c); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(mira)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o
    return o
def mundo(rampa,fuerza=1):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; nt=w.node_tree
    bg=nt.nodes['Background']; tc=nt.nodes.new('ShaderNodeTexCoord'); s=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'],s.inputs[0]); nt.links.new(s.outputs['Z'],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs['Color']); bg.inputs['Strength'].default_value=fuerza
    el=r.color_ramp.elements
    while len(el)>1: el.remove(el[0])
    el[0].position,el[0].color=rampa[0][0],lin(rampa[0][1])
    for p,c in rampa[1:]:
        e=el.new(p); e.color=lin(c)
    return w
def ajustes(w,h,mues,out,transp=False,hilos=2,expo=0):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=mues; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'
    s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.02; s.cycles.max_bounces=8; s.cycles.glossy_bounces=5; s.cycles.transmission_bounces=8; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.render.film_transparent=transp
    s.view_settings.view_transform='Standard'; s.view_settings.look='None'; s.view_settings.exposure=expo
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if transp else 'RGB'; s.render.image_settings.color_depth='16' if not transp else '8'
    s.render.filepath=out; s.render.threads_mode='FIXED'; s.render.threads=hilos
def malla_agua(lx,ly,nx,ny,f,m,oy=0):
    # malla con más detalle cerca de la cámara; f(x,y)->altura
    xs=np.linspace(-1,1,nx); xs=np.sign(xs)*np.abs(xs)**1.5*lx
    ys=np.linspace(0,1,ny)**1.9*(2*ly)-ly*0+oy
    X,Y=np.meshgrid(xs,ys); Z=f(X,Y)
    v=np.stack([X,Y,Z],-1).reshape(-1,3)
    i=np.arange((nx-1)*(ny-1)); a=i+i//(nx-1); fa=np.stack([a,a+1,a+nx+1,a+nx],-1)
    me=bpy.data.meshes.new('agua'); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype(np.float32).ravel())
    me.loops.add(fa.size); me.loops.foreach_set('vertex_index',fa.ravel().astype(np.int32)); me.polygons.add(len(fa)); me.polygons.foreach_set('loop_start',(np.arange(len(fa))*4).astype(np.int32)); 
    me.polygons.foreach_set('use_smooth',np.ones(len(fa),dtype=bool)); me.update(calc_edges=True)
    me.materials.append(m); o=bpy.data.objects.new('agua',me); bpy.context.collection.objects.link(o); return o
