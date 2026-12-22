"""The bald head unrolled flat (angle round her head, height), for painting across the join of face and skull."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slts_hair_seat import raw
import slts_hair_lib as L,cv2,numpy as np
AX=np.array([.002,0,.012]);PP=9000.;RAD=.055;TH=np.pi;Y0,Y1=.765,.92
W_,H_=int(2*TH*RAD*PP),int((Y1-Y0)*PP)
def cyl(P): th=np.arctan2(P[...,0]-AX[0],P[...,2]-AX[2]);return np.stack([(th+TH)*RAD*PP,(Y1-P[...,1])*PP],-1)
def texels(d,n):
    """per texel of the picture: position, vertex colour, filled"""
    pos=np.zeros((n,n,3),np.float32);col=np.ones((n,n,3),np.float32);nor=np.zeros((n,n,3),np.float32);fl=np.zeros((n,n),bool);uv=d['UV']*n
    for t in d['T']:
        q=uv[t];lo=np.maximum(np.floor(q.min(0)-2).astype(int),0);hi=np.minimum(np.ceil(q.max(0)+2).astype(int),n-1)
        if (hi-lo).max()>400: continue
        xs,ys=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1));p=np.stack([xs+.5,ys+.5],-1)-q[0];a,b=q[1]-q[0],q[2]-q[0];den=a[0]*b[1]-b[0]*a[1]
        if abs(den)<1e-9: continue
        u=(p[...,0]*b[1]-b[0]*p[...,1])/den;v=(a[0]*p[...,1]-p[...,0]*a[1])/den;w=1-u-v
        e=1.5/np.sqrt(max(abs(den),1e-6));e=min(e,.6);strict=(u>=-1e-3)&(v>=-1e-3)&(w>=-1e-3);ok=(u>=-e)&(v>=-e)&(w>=-e)&(strict|~fl[ys,xs])
        if not ok.any(): continue
        B=np.stack([w,u,v],-1)[ok];Y,X=ys[ok],xs[ok];pos[Y,X]=B@d['P'][t];nor[Y,X]=B@d['N'][t]
        if 'C' in d: col[Y,X]=B@d['C'][t][:,:3]
        fl[Y,X]=True
    return pos,nor,col,fl
def lin(c):c=np.asarray(c,np.float32)/255;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(c):c=np.clip(c,0,1);return 255*np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def flat(prims,colors):
    """drawn onto the cylinder, outermost surface wins"""
    im=np.zeros((H_,W_,3),np.float32);dep=np.full((H_,W_),-1.,np.float32);who=np.full((H_,W_),-1)
    for k,d in enumerate(prims):
        P=d['P'];c=cyl(P);r=np.hypot(P[:,0]-AX[0],P[:,2]-AX[2]);tx=colors[k];n=tx.shape[0]
        for t in d['T']:
            q=c[t]
            if np.ptp(q[:,0])>W_/2: continue
            lo=np.maximum(np.floor(q.min(0)).astype(int),0);hi=np.minimum(np.ceil(q.max(0)).astype(int),[W_-1,H_-1])
            if (hi<lo).any(): continue
            xs,ys=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1));p=np.stack([xs+.5,ys+.5],-1)-q[0];a,b=q[1]-q[0],q[2]-q[0];den=a[0]*b[1]-b[0]*a[1]
            if abs(den)<1e-6: continue
            u=(p[...,0]*b[1]-b[0]*p[...,1])/den;v=(a[0]*p[...,1]-p[...,0]*a[1])/den;w=1-u-v;ok=(u>=-.01)&(v>=-.01)&(w>=-.01)
            if not ok.any(): continue
            B=np.stack([w,u,v],-1)[ok];Y,X=ys[ok],xs[ok];rr=B@r[t];z=rr>dep[Y,X];B,Y,X,rr=B[z],Y[z],X[z],rr[z];uv=B@d['UV'][t]*n
            dep[Y,X]=rr;who[Y,X]=k;im[Y,X]=tx[np.clip(uv[:,1].astype(int),0,n-1),np.clip(uv[:,0].astype(int),0,n-1)]*((B@d['C'][t][:,:3])[:,::-1] if 'C' in d else 1)
    return im,who
