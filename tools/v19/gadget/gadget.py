"""Ocean Gadget (concepto de carcasa del 30-nov): el disco, por fuera y por dentro.
Unidades: 1 = 1 cm. El disco mide 9,6 cm de ancho y 2,9 cm de alto."""
import sys, os, math, json, argparse, time
import bpy, numpy as np
from mathutils import Vector, Matrix
TAU=math.tau

def limpiar(): bpy.ops.wm.read_factory_settings(use_empty=True)
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def malla(name,v,f,mat=None,smooth=True,padre=None):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if smooth: me.shade_smooth()
    if padre: o.parent=padre
    return o
def vacio(name):
    o=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(o); return o
def perfil(pts,r=.03,n=6):
    """redondea las esquinas de un perfil (r,z): cada punto puede traer su propio radio"""
    out=[]; m=len(pts)
    for i,p in enumerate(pts):
        x,z=p[:2]; rr=p[2] if len(p)>2 else r
        if i in (0,m-1) or rr<=0: out.append((x,z)); continue
        a=Vector(pts[i-1][:2])-Vector((x,z)); b=Vector(pts[i+1][:2])-Vector((x,z)); la,lb=a.length,b.length
        if la<1e-6 or lb<1e-6: out.append((x,z)); continue
        a/=la; b/=lb; ang=a.angle(b)
        if ang>math.pi-.02: out.append((x,z)); continue
        t=min(rr/math.tan(ang/2),la*.49,lb*.49); rr=t*math.tan(ang/2)
        c=Vector((x,z))+(a+b).normalized()*(rr/math.sin(ang/2)); p0=Vector((x,z))+a*t-c; p1=Vector((x,z))+b*t-c
        a0=math.atan2(p0.y,p0.x); a1=math.atan2(p1.y,p1.x); d=(a1-a0+math.pi)%TAU-math.pi
        for k in range(n+1):
            q=a0+d*k/n; out.append((c.x+rr*math.cos(q),c.y+rr*math.sin(q)))
    return out
def torno(name,pts,mat,seg=256,padre=None,cerrado=False,smooth=True,suave=30):
    """superficie de revolución del perfil (r,z)"""
    v=[];f=[];anillos=[]
    for x,z in pts:
        if x<1e-6: anillos.append([len(v)]); v.append((0,0,z))
        else:
            anillos.append(list(range(len(v),len(v)+seg)))
            v+=[(x*math.cos(TAU*k/seg),x*math.sin(TAU*k/seg),z) for k in range(seg)]
    pares=list(zip(anillos[:-1],anillos[1:]))+([(anillos[-1],anillos[0])] if cerrado else [])
    for a,b in pares:
        for k in range(seg):
            k2=(k+1)%seg
            if len(a)==1 and len(b)==1: break
            if len(a)==1: f.append((a[0],b[k2],b[k]))
            elif len(b)==1: f.append((a[k],a[k2],b[0]))
            else: f.append((a[k],a[k2],b[k2],b[k]))
    o=malla(name,v,f,mat,False,padre)
    bpy.context.view_layer.objects.active=o
    if smooth: o.data.shade_auto_smooth(angle=math.radians(suave)) if hasattr(o.data,'shade_auto_smooth') else suavizar(o,suave)
    return o
def suavizar(o,ang):
    with bpy.context.temp_override(object=o,active_object=o,selected_objects=[o],selected_editable_objects=[o]):
        bpy.ops.object.shade_auto_smooth(angle=math.radians(ang))

# ---------- materiales ----------
def nodo(nt,t,**k):
    n=nt.nodes.new(t)
    for a,b in k.items(): setattr(n,a,b)
    return n
def mat(name,color='#808080',metal=0,rough=.4,ior=1.45,coat=0,coat_r=.03,emis=None,fuerza=1,trans=0,spec=.5,sheen=0,aniso=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; i=b.inputs
    i['Base Color'].default_value=lin(color); i['Metallic'].default_value=metal; i['Roughness'].default_value=rough; i['IOR'].default_value=ior
    i['Coat Weight'].default_value=coat; i['Coat Roughness'].default_value=coat_r; i['Transmission Weight'].default_value=trans; i['Specular IOR Level'].default_value=spec
    i['Anisotropic'].default_value=aniso
    if emis: i['Emission Color'].default_value=lin(emis); i['Emission Strength'].default_value=fuerza
    return m
def grano(m,escala=900,fuerza=.06,dist=.0006,var=0):
    """microtextura: granallado fino del aluminio o poro de la piedra"""
    nt=m.node_tree; b=nt.nodes['Principled BSDF']
    tc=nodo(nt,'ShaderNodeTexCoord'); no=nodo(nt,'ShaderNodeTexNoise'); no.inputs['Scale'].default_value=escala; no.inputs['Detail'].default_value=2
    bu=nodo(nt,'ShaderNodeBump'); bu.inputs['Strength'].default_value=fuerza; bu.inputs['Distance'].default_value=dist
    nt.links.new(tc.outputs['Object'],no.inputs['Vector']); nt.links.new(no.outputs['Fac'],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
    if var:
        r0=b.inputs['Roughness'].default_value; mr=nodo(nt,'ShaderNodeMapRange'); mr.inputs['To Min'].default_value=r0-var; mr.inputs['To Max'].default_value=r0+var
        n2=nodo(nt,'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=escala/60; n2.inputs['Detail'].default_value=5
        nt.links.new(tc.outputs['Object'],n2.inputs['Vector']); nt.links.new(n2.outputs['Fac'],mr.inputs['Value']); nt.links.new(mr.outputs[0],b.inputs['Roughness'])
    return m

# ---------- medidas ----------
R=4.8; Z_LOW,Z_HIGH=.62,2.02; COLS,ROWS=172,11; HOLE=.052
def banda_perforada(padre,m_pared,m_hueco,r=R,z0=Z_LOW,z1=Z_HIGH,cols=COLS,rows=ROWS,hr=HOLE,prof=.09,cha=.009,n=16):
    """malla con los huecos de verdad del parlante, al tresbolillo"""
    da=TAU/cols; dz=(z1-z0)/rows
    # contorno de la celda recorrido con los mismos ángulos que el hueco
    A=np.arange(n)*TAU/n+TAU/n/2; hw,hh=da*r/2,dz/2
    c,s=np.cos(A),np.sin(A); k=np.minimum(hw/np.maximum(np.abs(c),1e-9),hh/np.maximum(np.abs(s),1e-9))
    borde=np.stack([c*k,s*k],-1)
    # las cuatro esquinas quedan exactas
    for sx in(-1,1):
        for sy in(-1,1):
            i=np.argmin((borde[:,0]-sx*hw)**2+(borde[:,1]-sy*hh)**2); borde[i]=(sx*hw,sy*hh)
    afuera=np.stack([c*(hr+cha),s*(hr+cha)],-1); aro=np.stack([c*hr,s*hr],-1)
    def curva(p,rad,a0,zc):
        a=a0+p[:,0]/r; return np.stack([rad*np.cos(a),rad*np.sin(a),zc+p[:,1]],-1)
    V1=[];F1=[];V2=[];F2=[]; b1=b2=0
    for j in range(rows):
        zc=z0+dz*(j+.5)
        for i in range(cols):
            a0=da*(i+(.5 if j%2 else 0))
            V1+=[curva(borde,r,a0,zc),curva(afuera,r,a0,zc)]
            V2+=[curva(afuera,r,a0,zc),curva(aro,r-cha,a0,zc),curva(aro,r-prof,a0,zc)]
            for q in range(n):
                q2=(q+1)%n
                F1.append((b1+q,b1+q2,b1+n+q2,b1+n+q))
                F2.append((b2+q,b2+q2,b2+n+q2,b2+n+q)); F2.append((b2+n+q,b2+n+q2,b2+2*n+q2,b2+2*n+q))
            b1+=2*n; b2+=3*n
    V1=np.concatenate(V1); V2=np.concatenate(V2)
    o1=malla('banda',V1.tolist(),F1,m_pared,True,padre); nor=V1.copy(); nor[:,2]=0; nor/=np.linalg.norm(nor,axis=1)[:,None]
    o1.data.normals_split_custom_set_from_vertices(nor.tolist())
    o2=malla('huecos',V2.tolist(),F2,m_hueco,True,padre); suavizar(o2,50)
    return o1,o2
def caja(name,w,d,h,x,y,z,mat,bev=.012,padre=None,rot=0,seg=2):
    v=[(sx*w/2,sy*d/2,sz*h) for sz in(0,1) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]
    f=[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
    o=malla(name,v,f,mat,False,padre); o.location=(x,y,z); o.rotation_euler=(0,0,rot)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'
    return o
def cil(name,r,h,x,y,z,mat,bev=.01,padre=None,seg=48,r2=None):
    r2=r if r2 is None else r2
    o=torno(name,perfil([(0,0),(r,0),(r2,h),(0,h)],bev,3),mat,seg,padre); o.location=(x,y,z); return o
def arandela(name,r0,r1,z0,z1,mat,bev=.02,padre=None,seg=256):
    p=perfil([(r0,z0),(r1,z0),(r1,z1),(r0,z1),(r0,z0)],bev,4); return torno(name,p,mat,seg,padre)

def logotipo(ruta,alto,mat,padre,rad,zc,grosor=.012,ang=-math.pi/2):
    """el logotipo oficial (marca/v3) curvado sobre el cuerpo"""
    antes=set(bpy.data.objects); bpy.ops.import_curve.svg(filepath=ruta); cs=[o for o in bpy.data.objects if o not in antes]
    for o in cs:
        o.data.dimensions='2D'; o.data.fill_mode='BOTH'; o.data.resolution_u=24
    dg=bpy.context.evaluated_depsgraph_get(); V=[];F=[]
    for o in cs:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); w=o.matrix_world; b=len(V)
        V+=[tuple(w@v.co) for v in me.vertices]; F+=[tuple(b+i for i in p.vertices) for p in me.polygons]
    for o in cs: bpy.data.objects.remove(o)
    P=np.array(V); mn,mx=P.min(0),P.max(0); k=alto/(mx[1]-mn[1]); P=(P-(mn+mx)/2)*k
    # se subdivide a lo ancho para que siga la curva
    import bmesh
    bm=bmesh.new(); vs=[bm.verts.new((p[0],p[1],0)) for p in P]
    for f in F:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=alto*1e-4)
    for x in np.linspace(P[:,0].min(),P[:,0].max(),60)[1:-1]:
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(x,0,0),plane_no=(1,0,0),dist=1e-6)
    for v in bm.verts:
        a=ang+v.co.x/rad; z=zc+v.co.y; v.co=(rad*math.cos(a),rad*math.sin(a),z)
    me=bpy.data.meshes.new('logo'); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('logo',me); bpy.context.collection.objects.link(o); me.materials.append(mat); o.parent=padre
    s=o.modifiers.new('s','SOLIDIFY'); s.thickness=grosor; s.offset=0
    return o
