"""La textura de la placa: antisoldante azul noche, pistas, vías, cobre dorado y serigrafía. RGB = color; alfa = metal.
    python3 pcb.py <carpeta de texturas>      → pcb.png"""
import cairocffi as cairo, math, numpy as np, os, re, sys
AQUI=os.path.dirname(os.path.abspath(__file__)); SAL=sys.argv[1] if len(sys.argv)>1 else '.'
from PIL import Image
N=3072; C=8.04; K=N/C
def ctx():
    s=cairo.ImageSurface(cairo.FORMAT_RGB24,N,N); c=cairo.Context(s); c.translate(N/2,N/2); c.scale(K,-K); return s,c
def arr(s): return np.frombuffer(s.get_data(),np.uint8).reshape(N,N,4)[...,2::-1].copy()
col,c=ctx(); met,m=ctx()
def rgb(h): return [int(h[i:i+2],16)/255 for i in(1,3,5)]
c.set_source_rgb(*rgb('#0a111d')); c.paint(); m.set_source_rgb(0,0,0); m.paint()
rng=np.random.default_rng(11)
# plano de masa: zonas algo más claras con bordes a 45 grados
c.set_source_rgb(*rgb('#0d1626'))
for _ in range(26):
    x,y=rng.uniform(-3.8,3.8,2); w,h=rng.uniform(.5,1.8,2); k=.14
    c.move_to(x+k,y)
    for px,py in((x+w-k,y),(x+w,y+k),(x+w,y+h-k),(x+w-k,y+h),(x+k,y+h),(x,y+h-k),(x,y+k)): c.line_to(px,py)
    c.close_path(); c.fill()
# haces de pistas
def pista(pts,w,h='#1b2b46'):
    c.set_line_width(w); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source_rgb(*rgb(h)); c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.stroke()
def via(x,y,r=.034):
    for k,q in((c,rgb('#c79f55')),(m,(1,1,1))): k.set_source_rgb(*q); k.arc(x,y,r,0,7); k.fill()
    for k,q in((c,rgb('#05070b')),(m,(0,0,0))): k.set_source_rgb(*q); k.arc(x,y,r*.48,0,7); k.fill()
fin=[]
for (x,y,dx,dy) in((-1.35,-.4,.3,-1),(-.45,.7,1,.2),(1.35,1.1,.2,-1),(1.55,-.8,-.2,-1),(-.15,-1.4,.6,1),(2.4,.95,-1,.3),(-2.3,1.2,-.4,-1),(1.0,-.1,-1,.5),(-.6,2.5,.5,-1),(2.2,-.3,.6,-1),(-2.75,-1.3,.7,-1),(.35,.1,.3,-1),(1.35,1.95,.4,1),(-2.0,-.4,-.7,-1)):
    n=rng.integers(5,11); g=.062; horiz=abs(dx)>abs(dy); L1=rng.uniform(.35,.9); L2=rng.uniform(.25,.7); L3=rng.uniform(.3,1.0); sx,sy=np.sign(dx) or 1,np.sign(dy) or 1
    for k in range(n):
        o=(k-(n-1)/2)*g
        if horiz: p=[(x,y+o),(x+sx*(L1+o*sy*-.41),y+o)]; q=p[-1]; p+=[(q[0]+sx*L2,q[1]+sy*L2)]; q=p[-1]; p+=[(q[0]+sx*L3,q[1])]
        else: p=[(x+o,y),(x+o,y+sy*(L1+o*sx*-.41))]; q=p[-1]; p+=[(q[0]+sx*L2,q[1]+sy*L2)]; q=p[-1]; p+=[(q[0],q[1]+sy*L3)]
        if math.hypot(*p[-1])<3.75: pista(p,.026); via(*p[-1]); fin.append(p[-1])
for _ in range(190):
    a,r=rng.uniform(0,7),3.75*math.sqrt(rng.uniform(.02,1)); via(r*math.cos(a),r*math.sin(a),rng.choice([.026,.032]))
# corona de cobre al borde y puntos de prueba
for k,q in((c,rgb('#c79f55')),(m,(1,1,1))):
    k.set_source_rgb(*q); k.set_line_width(.055); k.arc(0,0,3.93,0,7); k.stroke()
    for i in range(4):
        a=math.tau*i/4+math.tau/8; k.arc(3.62*math.cos(a),3.62*math.sin(a),.25,0,7); k.fill()
    for i in range(9): k.arc(-2.95+.0*i,-.2+.17*i-.2,.055,0,7); k.fill()
    for i in range(7): k.arc(.35+.19*i,-3.02,.055,0,7); k.fill()
# serigrafía: contornos, referencias y el logotipo oficial
c.set_source_rgb(*rgb('#c9d1da')); c.set_line_width(.014)
for x,y,w,h in((1.35,1.55,.92,.92),(-.15,-1.75,.74,.74),(2.65,.95,.62,.62),(-2.75,-.95,.82,.66),(-1.6,-2.5,1.08,.56),(.9,-2.45,.74,.62),(2.6,-1.75,.52,.52),(2.05,-2.25,.52,.52)):
    c.rectangle(x-w/2,y-h/2,w,h); c.stroke(); c.arc(x-w/2-.06,y+h/2,.025,0,7); c.fill()
c.save(); c.scale(1,-1); c.select_font_face('DejaVu Sans',0,1)
def txt(s,x,y,t):
    c.set_font_size(t); c.move_to(x,-y); c.show_text(s)
for s,x,y in(('U1',-.35,2.08),('U2',1.9,1.98),('U3',2.28,.42),('U4',.26,-1.42),('U5',3.0,1.34),('U6',-3.25,-.52),('J1',-2.2,-2.12),('J2',.62,2.5),('L1',2.94,-1.45),('L2',1.62,-2.62),('X1',.7,1.22),('MK1',-2.05,-2.95),('MK2',2.2,2.55)): txt(s,x,y,.13)
txt('OG-001',-1.02,-3.13,.2)
c.restore()
P=re.findall(r' d="(M[^"]+)"',open(os.path.join(AQUI,'../../../marca/v3/logo-sin-r.svg')).read())
from svgpath import trazar
c.save(); c.translate(-1.02,-2.62+.02); k=1.45/590.42; c.scale(k,-k); c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
c.translate(0,0)
for p in P: trazar(c,p); c.fill()
c.restore()
a=arr(col); al=arr(met)[...,0]
Image.fromarray(np.dstack([a,al]),'RGBA').save(os.path.join(SAL,'pcb.png'),compress_level=3)
