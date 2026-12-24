# pega la interfaz (nítida) en la pantalla del render, con la perspectiva exacta de la cámara
import cv2, numpy as np, json, sys
def rr_mask(w,h,r,ss=1):
    m=np.zeros((h,w),np.uint8); r=int(r)
    cv2.rectangle(m,(r,0),(w-r-1,h-1),255,-1); cv2.rectangle(m,(0,r),(w-1,h-r-1),255,-1)
    for x,y in ((r,r),(w-r-1,r),(r,h-r-1),(w-r-1,h-r-1)): cv2.circle(m,(x,y),r,255,-1,cv2.LINE_AA)
    return m
def pegar(render,ui,radio_rel,out,agua=None,mezcla=1.0):
    im=cv2.imread(render+'.png',-1); im=(im.astype(np.float32)/257).clip(0,255) if im.dtype==np.uint16 else im.astype(np.float32)
    J=json.load(open(render+'.json')); q=np.array(J['q'],np.float32)
    u=cv2.imread(ui); H,W=u.shape[:2]
    # tamaño de pantalla en px del render: se reduce la interfaz con área antes de proyectar, para que el texto no se rompa
    lado=max(np.linalg.norm(q[0]-q[1]),np.linalg.norm(q[3]-q[2])); k=min(1,lado*2/W)
    if k<1: u=cv2.resize(u,(int(W*k),int(H*k)),interpolation=cv2.INTER_AREA); H,W=u.shape[:2]
    m=rr_mask(W,H,radio_rel*W)
    SS=2; h2,w2=im.shape[0]*SS,im.shape[1]*SS
    M=cv2.getPerspectiveTransform(np.array([[0,0],[W,0],[W,H],[0,H]],np.float32),q*SS)
    U=cv2.warpPerspective(u,M,(w2,h2),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); A=cv2.warpPerspective(m,M,(w2,h2),flags=cv2.INTER_LINEAR)
    U=cv2.resize(U,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_AREA).astype(np.float32); A=(cv2.resize(A,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_AREA)/255.).astype(np.float32)
    if agua is not None:  # la línea donde la pantalla se hunde: por debajo manda el render
        y=np.arange(im.shape[0],dtype=np.float32)[:,None]; A=A*np.clip((agua*im.shape[0]-y)/6+.5,0,1)
    A=(A*mezcla)[...,None]
    cv2.imwrite(out,(im*(1-A)+U*A).clip(0,255).astype(np.uint8))
if __name__=='__main__': pass
