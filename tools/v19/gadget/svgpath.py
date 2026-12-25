import re, math
def arco(c,x0,y0,rx,ry,fi,fa,fs,x,y):
    if rx==0 or ry==0 or (x0==x and y0==y): c.line_to(x,y); return
    dx,dy=(x0-x)/2,(y0-y)/2; l=dx*dx/rx/rx+dy*dy/ry/ry
    if l>1: rx*=math.sqrt(l); ry*=math.sqrt(l)
    n=max(0,rx*rx*ry*ry-rx*rx*dy*dy-ry*ry*dx*dx); q=math.sqrt(n/(rx*rx*dy*dy+ry*ry*dx*dx)) if (dx or dy) else 0
    if fa==fs: q=-q
    cxp,cyp=q*rx*dy/ry,-q*ry*dx/rx; cx,cy=cxp+(x0+x)/2,cyp+(y0+y)/2
    t1=math.atan2((dy-cyp)/ry,(dx-cxp)/rx); t2=math.atan2((-dy-cyp)/ry,(-dx-cxp)/rx); d=t2-t1
    if fs and d<0: d+=math.tau
    if not fs and d>0: d-=math.tau
    n=max(2,int(abs(d)/.05))
    for i in range(1,n+1): a=t1+d*i/n; c.line_to(cx+rx*math.cos(a),cy+ry*math.sin(a))
def trazar(c,d):
    tk=re.findall(r'[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?',d); i=0; cmd=''; x=y=sx=sy=0
    def num():
        nonlocal i; v=float(tk[i]); i+=1; return v
    while i<len(tk):
        if re.match('[A-Za-z]',tk[i]): cmd=tk[i]; i+=1
        if cmd=='M': x,y=num(),num(); sx,sy=x,y; c.move_to(x,y); cmd='L'
        elif cmd=='L': x,y=num(),num(); c.line_to(x,y)
        elif cmd=='H': x=num(); c.line_to(x,y)
        elif cmd=='V': y=num(); c.line_to(x,y)
        elif cmd=='C': a=[num() for _ in range(6)]; c.curve_to(*a); x,y=a[4],a[5]
        elif cmd=='A': rx,ry,fi,fa,fs,nx,ny=[num() for _ in range(7)]; arco(c,x,y,rx,ry,fi,fa,fs,nx,ny); x,y=nx,ny
        elif cmd in 'Zz': c.close_path(); x,y=sx,sy
        else: raise ValueError(cmd)
