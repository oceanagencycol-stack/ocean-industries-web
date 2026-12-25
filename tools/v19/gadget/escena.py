"""La escena: el disco sobre piedra negra, luces de estudio, y la cámara por cuadros."""
from armar import *
def panel(name,loc,mira,w,h,pot,color='#ffffff',borde=.55,camara=False):
    """caja de luz con el borde degradado, como un difusor de verdad"""
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    out=nodo(nt,'ShaderNodeOutputMaterial'); em=nodo(nt,'ShaderNodeEmission'); em.inputs['Color'].default_value=lin(color)
    tc=nodo(nt,'ShaderNodeTexCoord'); sx=nodo(nt,'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['UV'],sx.inputs[0])
    def rampa(s):
        # 1 en el centro y 0 en la orilla, con curva suave
        a=nodo(nt,'ShaderNodeMath',operation='SUBTRACT'); a.inputs[1].default_value=.5; nt.links.new(s,a.inputs[0])
        b=nodo(nt,'ShaderNodeMath',operation='ABSOLUTE'); nt.links.new(a.outputs[0],b.inputs[0])
        r=nodo(nt,'ShaderNodeMapRange'); r.interpolation_type='SMOOTHERSTEP'; r.inputs['From Min'].default_value=.5; r.inputs['From Max'].default_value=.5-borde/2; nt.links.new(b.outputs[0],r.inputs['Value']); return r.outputs[0]
    x=rampa(sx.outputs[0]); y=rampa(sx.outputs[1]); mu=nodo(nt,'ShaderNodeMath',operation='MULTIPLY'); nt.links.new(x,mu.inputs[0]); nt.links.new(y,mu.inputs[1])
    f=nodo(nt,'ShaderNodeMath',operation='MULTIPLY'); f.inputs[1].default_value=pot; nt.links.new(mu.outputs[0],f.inputs[0]); nt.links.new(f.outputs[0],em.inputs['Strength'])
    # solo alumbra por la cara de adelante
    ge=nodo(nt,'ShaderNodeNewGeometry'); tr=nodo(nt,'ShaderNodeBsdfTransparent'); mx=nodo(nt,'ShaderNodeMixShader'); nt.links.new(ge.outputs['Backfacing'],mx.inputs[0]); nt.links.new(em.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],out.inputs[0])
    me=bpy.data.meshes.new(name); me.from_pydata([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[],[(0,1,2,3)]); uv=me.uv_layers.new(name='UV')
    for i,q in enumerate(((0,0),(1,0),(1,1),(0,1))): uv.data[i].uv=q
    o=bpy.data.objects.new(name,me); me.materials.append(m); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(mira)-Vector(loc)).to_track_quat('Z','Y').to_euler(); o.visible_camera=camara; return o
def mundo(manchas,base='#0a1020',fb=.12):
    """el cielo del estudio: manchas de luz muy suaves (dirección, ancho en grados, potencia, color)"""
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
    tc=nodo(nt,'ShaderNodeTexCoord'); suma=nodo(nt,'ShaderNodeRGB'); suma.outputs[0].default_value=tuple(c*fb for c in lin(base)[:3])+(1,); s=suma.outputs[0]; N={}
    for n,(az,el,ancho,pot,col) in manchas.items():
        a,e_=math.radians(az),math.radians(el); d=(math.sin(a)*math.cos(e_),math.cos(a)*math.cos(e_),math.sin(e_))
        dp=nodo(nt,'ShaderNodeVectorMath',operation='DOT_PRODUCT'); dp.inputs[1].default_value=d; nt.links.new(tc.outputs['Generated'],dp.inputs[0])
        mx=nodo(nt,'ShaderNodeMath',operation='MAXIMUM'); mx.inputs[1].default_value=0; nt.links.new(dp.outputs['Value'],mx.inputs[0])
        pw=nodo(nt,'ShaderNodeMath',operation='POWER'); pw.inputs[1].default_value=1/math.radians(ancho)**2; nt.links.new(mx.outputs[0],pw.inputs[0])
        k=nodo(nt,'ShaderNodeMath',operation='MULTIPLY'); k.inputs[1].default_value=pot; nt.links.new(pw.outputs[0],k.inputs[0]); N[n]=k.inputs[1]
        vm=nodo(nt,'ShaderNodeVectorMath',operation='SCALE'); vm.inputs[0].default_value=lin(col)[:3]; nt.links.new(k.outputs[0],vm.inputs['Scale'])
        ad=nodo(nt,'ShaderNodeVectorMath',operation='ADD'); nt.links.new(s,ad.inputs[0]); nt.links.new(vm.outputs[0],ad.inputs[1]); s=ad.outputs[0]
    nt.links.new(s,bg.inputs['Color']); bg.inputs['Strength'].default_value=1; w.cycles.sampling_method='MANUAL'; w.cycles.sample_map_resolution=512
    return N
def piso():
    m=mat('piedra','#16191e',rough=.36,spec=.42)
    nt=m.node_tree; b=nt.nodes['Principled BSDF']; tc=nodo(nt,'ShaderNodeTexCoord')
    n1=nodo(nt,'ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=5.5; n1.inputs['Detail'].default_value=8; n1.inputs['Roughness'].default_value=.62
    n2=nodo(nt,'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=70; n2.inputs['Detail'].default_value=3
    bu=nodo(nt,'ShaderNodeBump'); bu.inputs['Strength'].default_value=.12; bu.inputs['Distance'].default_value=.02
    bu2=nodo(nt,'ShaderNodeBump'); bu2.inputs['Strength'].default_value=.10; bu2.inputs['Distance'].default_value=.06
    mr=nodo(nt,'ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.24; mr.inputs['To Max'].default_value=.50
    for n in (n1,n2): nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
    nt.links.new(n2.outputs['Fac'],bu.inputs['Height']); nt.links.new(n1.outputs['Fac'],bu2.inputs['Height']); nt.links.new(bu2.outputs[0],bu.inputs['Normal']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
    nt.links.new(n1.outputs['Fac'],mr.inputs['Value']); nt.links.new(mr.outputs[0],b.inputs['Roughness'])
    return malla('piso',[(-90,-90,0),(90,-90,0),(90,90,0),(-90,90,0)],[(0,1,2,3)],m,False)
def camara(lente=85):
    c=bpy.data.cameras.new('cam'); c.lens=lente; c.clip_end=600; o=bpy.data.objects.new('cam',c); bpy.context.collection.objects.link(o); bpy.context.scene.camera=o; return o
def mirar(o,az,el,dist,obj=(0,0,1.4),giro=0,lente=None,shift=(0,0),foco=None,f=None):
    a,e=math.radians(az),math.radians(el); d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    o.location=Vector(obj)+d*dist
    # arriba siempre es el fondo de la mesa, también mirando desde el cenit
    z=d.normalized(); up=Vector((-math.sin(a)*math.sin(e),math.cos(a)*math.sin(e),math.cos(e))); x=up.cross(z).normalized(); y=z.cross(x)
    m=Matrix((x,y,z)).transposed(); o.rotation_euler=(m@Matrix.Rotation(math.radians(giro),3,'Z')).to_euler()
    c=o.data
    if lente: c.lens=lente
    c.shift_x,c.shift_y=shift
    c.dof.use_dof=f is not None
    if f: c.dof.aperture_fstop=f; c.dof.focus_distance=foco if foco else dist
def ajustes(w,h,m,out,hilos=2,umbral=.03):
    s=bpy.context.scene; s.render.engine='CYCLES'; y=s.cycles; y.device='CPU'; y.samples=m; y.use_denoising=True; y.denoiser='OPENIMAGEDENOISE'; y.denoising_input_passes='RGB_ALBEDO_NORMAL'
    y.use_adaptive_sampling=False
    y.max_bounces=5; y.diffuse_bounces=1; y.glossy_bounces=3; y.transmission_bounces=5; y.use_light_tree=False; y.light_sampling_threshold=.05; y.transparent_max_bounces=8; y.caustics_reflective=False; y.caustics_refractive=False; y.sample_clamp_indirect=4; y.blur_glossy=.3
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=0
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGB'; s.render.image_settings.color_depth='16'; s.render.image_settings.compression=5; s.render.filepath=out; s.render.threads_mode='FIXED'; s.render.threads=hilos; s.render.use_persistent_data=True
def luces():
    L={}
    # az: 0 es el fondo de la mesa; negativo, a la izquierda
    L['cielo']=mundo({'techo':(-34,40,15,1.25,'#dde7ff'),'azul':(-62,7,11,1.5,'#1c50ff'),'lejos':(27,25,8.5,.85,'#cfdcff')})
    # la columna de luz que cae sobre la mesa
    d=bpy.data.lights.new('foco','SPOT'); d.energy=90000; d.color=lin('#dbe6ff')[:3]; d.spot_size=math.radians(39); d.spot_blend=1; d.shadow_soft_size=2.6
    o=bpy.data.objects.new('foco',d); bpy.context.collection.objects.link(o); o.location=(7,13,25); o.rotation_euler=(Vector((0,-1.2,0))-Vector(o.location)).to_track_quat('-Z','Y').to_euler(); L['foco']=o; o.visible_glossy=False; o.visible_transmission=False
    L['izq']=panel('izq',(-15,-4,5.5),(0,0,1.2),3.4,12,8,'#cfe0ff',.8)
    L['der']=panel('der',(15,1.5,5),(0,0,1.2),2.6,12,9,'#dfe9ff',.8)
    L['frente']=panel('frente',(-7,-15,9),(0,0,1.2),14,8,2.6,'#f2f5ff',1)
    # relleno: solo para lo mate (placa, chips, cono); no aparece reflejado en el vidrio
    d=bpy.data.lights.new('relleno','AREA'); d.energy=0; d.size=9; d.color=lin('#e8efff')[:3]; o=bpy.data.objects.new('relleno',d); bpy.context.collection.objects.link(o); o.location=(6,-13,17); o.rotation_euler=(Vector((0,0,6))-Vector(o.location)).to_track_quat('-Z','Y').to_euler(); o.visible_glossy=False; o.visible_transmission=False; o.visible_camera=False; L['relleno']=o
    return L
def fuerza(o,k):
    """multiplica la potencia de una caja de luz"""
    for n in o.data.materials[0].node_tree.nodes:
        if n.type=='MATH' and n.operation=='MULTIPLY' and not n.inputs[1].is_linked:
            if 'base' not in o: o['base']=n.inputs[1].default_value
            n.inputs[1].default_value=o['base']*k
def abrir(capas,e):
    """e: 0 cerrado, 1 abierto"""
    for n,z in (('vidrio',9.7),('pantalla',7.75),('aro',5.95),('placa',4.25),('parlante',2.15),('cuerpo',0)): capas[n].location=(0,0,z*e)
