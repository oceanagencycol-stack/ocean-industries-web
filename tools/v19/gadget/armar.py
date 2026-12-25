"""Arma el aparato completo: devuelve las capas (de arriba abajo) para poder abrirlo."""
from gadget import *
AQUI=os.path.dirname(os.path.abspath(__file__))
def aparato(logo_svg,ui=None,pcb=None,fuerza_ui=3.4,aro=1.0,base=1.0):
    M={}
    M['cuerpo']=grano(mat('cuerpo','#7e838b',metal=1,rough=.44),520,.16,.0012)
    M['hueco']=mat('hueco','#9a9fa8',metal=1,rough=.34)
    M['tela']=mat('tela','#050607',rough=.95,spec=.1)
    M['pulido']=mat('pulido','#a9aeb6',metal=1,rough=.15)
    M['negro']=mat('negro','#040506',rough=.45,spec=.3)
    M['goma']=grano(mat('goma','#0b0c0e',rough=.75,spec=.25),300,.15,.001)
    M['marca']=mat('marca','#dfe3e8',rough=.6,spec=.3)
    M['vidrio']=mat('vidrio','#ffffff',rough=.0,ior=1.5,trans=1)
    M['tinta']=mat('tinta','#010102',rough=.5,spec=.2)
    M['aro']=mat('aro','#dfe8f2',rough=.4,emis='#dcecff',fuerza=5.2*aro)
    M['linea']=mat('linea','#dfe8f2',rough=.4,emis='#cfe4ff',fuerza=4.2*base)
    M['pant']=mat('pant','#010102',rough=.35,spec=.15)
    if ui:
        nt=M['pant'].node_tree; b=nt.nodes['Principled BSDF']; t=nodo(nt,'ShaderNodeTexImage'); t.image=bpy.data.images.load(ui); t.interpolation='Cubic'
        nt.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=fuerza_ui
    todo=vacio('gadget'); capas={}
    for n in ('vidrio','pantalla','aro','placa','parlante','cuerpo'): capas[n]=vacio('capa_'+n); capas[n].parent=todo
    # 1 vidrio con el borde impreso en negro
    c=capas['vidrio']
    torno('vidrio',perfil([(0,2.75),(4.56,2.75),(4.56,2.91),(0,2.91)],.055,8),M['vidrio'],256,c)
    arandela('tinta',3.86,4.53,2.744,2.7485,M['tinta'],0,c)
    # 2 pantalla
    c=capas['pantalla']
    torno('modulo',perfil([(0,2.60),(4.04,2.60),(4.04,2.735),(3.84,2.735),(3.84,2.739),(0,2.739)],.02,3),M['negro'],192,c)
    v=[(3.80*math.cos(TAU*k/160),3.80*math.sin(TAU*k/160),2.7415) for k in range(160)]
    o=malla('activa',v,[tuple(range(160))],M['pant'],False,c); uv=o.data.uv_layers.new(name='UV')
    for l in o.data.loops: p=o.data.vertices[l.vertex_index].co; uv.data[l.index].uv=(p.x/7.6+.5,p.y/7.6+.5)
    # 3 aro: borde pulido, difusor que alumbra y la placa de los led
    c=capas['aro']
    torno('borde',perfil([(4.60,2.90),(4.60,2.72),(4.72,2.72),(4.72,2.745),(4.80,2.745),(4.80,2.83),(4.735,2.905),(4.60,2.905)],.012,4),M['pulido'],288,c)
    arandela('difusor',4.60,4.772,2.655,2.742,M['aro'],.012,c,288)
    arandela('led_pcb',4.10,4.62,2.60,2.65,M['negro'],.008,c)
    led=M['led']=mat('led','#f6efdb',rough=.35,emis='#eaf3ff',fuerza=5*aro)
    for k in range(36):
        a=TAU*k/36; o=caja('led',.13,.11,.05,4.47*math.cos(a),4.47*math.sin(a),2.65,led,.01,c,a)
    # 4 la placa
    placa(capas['placa'],pcb,M)
    # 5 el parlante
    parlante(capas['parlante'],M)
    # 6 cuerpo
    c=capas['cuerpo']
    banda_perforada(c,M['cuerpo'],M['hueco'])
    torno('cuello',perfil([(4.8,Z_HIGH),(4.8,2.652),(4.60,2.652),(4.60,2.46)],.022,5),M['cuerpo'],288,c)
    torno('falda',perfil([(4.8,Z_LOW),(4.8,.36),(4.36,.255),(4.10,.255)],.22,10),M['cuerpo'],288,c)
    torno('tela',[(4.68,.42),(4.68,2.40)],M['tela'],192,c)
    torno('interior',[(4.60,2.46),(4.60,.40),(0,.40)],M['negro'],192,c)
    for k in range(4):
        a=TAU*k/4+TAU/8; cil('poste',.20,1.55,4.22*math.cos(a),4.22*math.sin(a),.40,M['negro'],.02,c,32); cil('inserto',.10,.02,4.22*math.cos(a),4.22*math.sin(a),1.95,M['laton'],.004,c,24)
    arandela('luz_base',4.22,4.335,.205,.25,M['linea'],.01,c,288)
    torno('pie',perfil([(0,0),(4.16,0),(4.22,.20),(0,.20)],.05,5),M['goma'],192,c)
    logotipo(logo_svg,.215,M['marca'],c,R+.003,2.335)
    return todo,capas,M

def placa(c,tex,M):
    Z=2.18
    pcb=mat('pcb','#0c1422',rough=.42,spec=.45,coat=.35,coat_r=.12)
    if tex:
        nt=pcb.node_tree; b=nt.nodes['Principled BSDF']; t=nodo(nt,'ShaderNodeTexImage'); t.image=bpy.data.images.load(tex); t.interpolation='Cubic'; nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
        # el canal alfa marca lo metalizado (cobre dorado)
        nt.links.new(t.outputs['Alpha'],b.inputs['Metallic'])
    fibra=mat('fibra','#2a3524',rough=.6); chapa=mat('chapa','#b9bcc0',metal=1,rough=.24,aniso=.4); M['laton']=mat('laton','#c9a45c',metal=1,rough=.25)
    chip=grano(mat('chip','#0d0e10',rough=.55,spec=.35),160,.1,.001); cer=mat('cer','#8b7357',rough=.5); est=mat('est','#cfd2d6',metal=1,rough=.2); blanco=mat('blanco','#e8e6df',rough=.5); ind=mat('ind','#26282c',rough=.6)
    torno('pcb_canto',perfil([(4.02,Z),(4.02,Z+.13)],0),fibra,192,c); torno('pcb_abajo',[(0,Z),(4.02,Z)],fibra,96,c)
    v=[(4.02*math.cos(TAU*k/160),4.02*math.sin(TAU*k/160),Z+.13) for k in range(160)]
    o=malla('pcb',v,[tuple(range(160))],pcb,False,c); uv=o.data.uv_layers.new(name='UV')
    for l in o.data.loops: p=o.data.vertices[l.vertex_index].co; uv.data[l.index].uv=(p.x/8.04+.5,p.y/8.04+.5)
    T=Z+.13
    # módulo de radio (el del prototipo es un ESP32-S3): placa propia, blindaje y antena impresa
    caja('modulo',1.80,2.55,.08,-1.35,.95,T,mat('modpcb','#101722',rough=.45,coat=.3),.006,c)
    caja('blindaje',1.58,1.76,.24,-1.35,.66,T+.08,chapa,.035,c,0,3)
    for k in range(6): caja('ant',.055,.34,.012,-2.02+.27*k,1.95,T+.08,M['laton'],0,c)
    for k in range(6): caja('ant2',.27,.05,.012,-1.885+.27*k,2.10 if k%2 else 1.80,T+.08,M['laton'],0,c) if k<5 else None
    # integrados
    for x,y,w,d,h,r in((1.35,1.55,.70,.70,.09,0),(1.55,-.10,.90,.90,.10,math.pi/4),(-.15,-1.75,.50,.50,.08,0),(2.65,.95,.42,.42,.07,0),(.35,.35,.36,.36,.07,0),(-2.75,-.95,.60,.44,.09,0),(.9,-2.45,.52,.40,.08,0)):
        caja('ic',w,d,h,x,y,T,chip,.012,c,r); n=8 if w>.5 else 5
        for s_ in(-1,1):
            for k in range(n):
                for eje in(0,1):
                    u=(k-(n-1)/2)*w/(n+1); q=(u,s_*(d/2+.018)) if eje else (s_*(w/2+.018),u); ca,sa=math.cos(r),math.sin(r)
                    caja('pata',.028 if eje else .05,.05 if eje else .028,.02,x+q[0]*ca-q[1]*sa,y+q[0]*sa+q[1]*ca,T,est,0,c,r)
    rng=np.random.default_rng(7); puestos=[]
    def libre(x,y,d=.2):
        if math.hypot(x,y)>3.62: return False
        for (a,b,w,h) in((-1.35,.95,2.1,2.9),(1.35,1.55,.95,.95),(1.55,-.10,1.45,1.45),(-.15,-1.75,.8,.8),(2.65,.95,.65,.65),(.35,.35,.6,.6),(-2.75,-.95,.85,.7),(.9,-2.45,.8,.65),(-1.6,-2.5,1.1,.6),(0,-3.45,1.3,1.0),(2.6,-1.75,.9,.9),(-.2,2.75,1.7,.7)):
            if abs(x-a)<w/2+.06 and abs(y-b)<h/2+.06: return False
        return all(math.hypot(x-a,y-b)>d for a,b in puestos)
    n=0
    while n<150:
        x,y=rng.uniform(-3.7,3.7,2); x=round(x/.13)*.13; y=round(y/.13)*.13
        if not libre(x,y): continue
        puestos.append((x,y)); n+=1; r=0 if rng.random()<.6 else math.pi/2; g=rng.random()<.22; L,A,H_=(.17,.10,.075) if g else (.105,.055,.05)
        caja('cap',L*.62,A,H_,x,y,T,cer if rng.random()<.7 else chip,0,c,r)
        for s_ in(-1,1): caja('t',L*.2,A,H_*1.02,x+s_*L*.41*math.cos(r),y+s_*L*.41*math.sin(r),T,est,0,c,r)
    for x,y in((2.6,-1.75),(2.05,-2.25)): caja('bobina',.42,.42,.24,x,y,T,ind,.05,c); cil('bobina2',.13,.02,x,y,T+.24,est,.004,c)
    caja('cristal',.36,.26,.09,.45,1.0,T,est,.03,c); caja('conector',.95,.42,.30,-1.6,-2.5,T,blanco,.02,c); caja('conector2',.78,.24,.02,-1.6,-2.46,T+.30,mat('hond','#15171a',rough=.7),0,c)
    # conector de la pantalla (cinta) y USB-C hacia atrás... el frente es -Y
    caja('fpc',1.45,.40,.12,-.2,2.75,T,chip,.015,c); caja('fpc2',1.35,.12,.05,-.2,2.92,T+.12,blanco,.01,c)
    caja('usb',.92,.76,.32,0,3.50,T-.02,est,.09,c,0,4)
    for a in(-.62,.62,math.pi-.62,math.pi+.62): 
        x,y=2.9*math.cos(a-math.pi/2),2.9*math.sin(a-math.pi/2)*1.0
        cil('mic',.15,.10,x*1.18,y*1.18,T,est,.02,c,32); cil('mic2',.035,.004,x*1.18,y*1.18,T+.1,M['tela'],0,c,16)
    for k in range(4):
        a=TAU*k/4+TAU/8; x,y=3.62*math.cos(a),3.62*math.sin(a); cil('tornillo',.17,.075,x,y,T,est,.03,c,40); caja('ranura',.17,.035,.004,x,y,T+.0745,M['tela'],0,c,.5+k); caja('ranura',.17,.035,.004,x,y,T+.0746,M['tela'],0,c,.5+k+math.pi/2)

def parlante(c,M):
    plast=grano(mat('plast','#121316',rough=.5,spec=.4),260,.12,.001); cono=mat('cono','#16181b',rough=.62,spec=.35); surround=mat('surround','#08090a',rough=.32,spec=.5); aluc=mat('aluc','#a8adb4',metal=1,rough=.2)
    Z=.95
    torno('caja_p',perfil([(3.06,Z+1.02),(3.12,Z+1.10),(4.05,Z+1.10),(4.10,Z+1.02),(4.10,Z),(0,Z)],.05,4),plast,224,c)
    # suspensión, cono y tapa
    s=[(3.05,Z+1.09)]+[(2.78+.27*math.cos(q),Z+1.03+.17*math.sin(q)) for q in np.linspace(0,math.pi,18)]+[(2.50,Z+1.02)]
    torno('suspension',s,surround,224,c)
    torno('cono',[(2.50,Z+1.02)]+[(2.50-1.35*k/14,Z+1.02-.62*(k/14)**.82) for k in range(1,15)],cono,224,c,suave=60)
    torno('tapa',[(1.16,Z+.42)]+[(1.12*math.cos(q),Z+.42+.42*math.sin(q)) for q in np.linspace(0,math.pi/2,14)],aluc,192,c,suave=60)
    torno('aro_p',perfil([(3.02,Z+1.095),(3.02,Z+1.15),(3.26,Z+1.15),(3.26,Z+1.095)],.018,3),aluc,224,c)
    for k in range(6):
        a=TAU*k/6; x,y=3.62*math.cos(a),3.62*math.sin(a); cil('t',.15,.06,x,y,Z+1.10,aluc,.025,c,36); caja('r',.16,.035,.004,x,y,Z+1.1595,M['tela'],0,c,k); caja('r',.16,.035,.004,x,y,Z+1.1596,M['tela'],0,c,k+math.pi/2)
