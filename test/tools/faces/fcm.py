from fl import *
import json,mia as M
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as ccs
def facemask(show=False):
    g,b,D,jn=load('mia');d=D[0];P,T=d['P'],d['T'];A=json.load(open(W+'ang.json'))['mia'];V=view(P,np.array(A[1:]),(A[0],0,0));tx=tex(g,b,d['m']);tc=V[T].mean(1);hd=[k for k,x in enumerate(jn) if x.endswith('Head')][0];hw=(d['W']*(d['J']==hd)).sum(1)[T].mean(1)
    w4=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]]);cs=sample(tx,np.einsum('kc,tcd->tkd',w4,d['UV'][T]))[...,::-1].astype(int);skin=((cs[...,0]>135)&(cs[...,0]-cs[...,2]>25)&(cs[...,0]>cs[...,1]*1.12)).mean(1)
    u,y,z=tc[:,0]-M.MX,tc[:,1],tc[:,2];fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);fn[:,1:]*=-1;fn[:,0]*=-1;fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-9)
    if np.median(fn[(skin>.7)&(np.abs(u)<100)&(y>640)&(y<760)&(z>450)][:,2])<0: fn=-fn
    dz=z-M.surf(np.clip(u,-M.WD(y)*.95,M.WD(y)*.95),np.clip(y,260,930),0)
    _,wv=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True);q=wv.ravel()[T];nf=len(T);E=np.sort(np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,0]]]),1);F=np.tile(np.arange(nf),3);o=np.lexsort((E[:,1],E[:,0]));E,F=E[o],F[o];s=(E[1:]==E[:-1]).all(1);I,J=F[:-1][s],F[1:][s]
    zone=(hw>.5)&(np.abs(u)<285)&(y>245)&(y<935)&(z>230)&(np.abs(dz)<70);ok=zone[I]&zone[J]&((fn[I]*fn[J]).sum(1)>.72);_,l=ccs(coo_matrix((np.ones(ok.sum()),(I[ok],J[ok])),(nf,nf)),False)
    seed=zone&(skin>.6)&(np.abs(u)<200)&(y>400)&(fn[:,2]>.5);cnt=np.bincount(l[seed],minlength=l.max()+1);tot=np.bincount(l,minlength=l.max()+1);fc=zone&(cnt[l]>=1)&(cnt[l]/tot[l]>.15)&(tot[l]>=4);print('face pieces',fc.sum(),'groups',sorted([(int(tot[k]),int(cnt[k])) for k in np.unique(l[fc])])[::-1][:12])
    if show:
        id,bc,_=raster(V,T);c=np.where(fc[np.maximum(id,0)][...,None],[90,220,90],[90,90,90])*np.clip(np.abs(fn[np.maximum(id,0)][...,2:]),.3,1);c[id<0]=(184,160,184);id2,bc2,_=raster(V,T,fc);c2=np.repeat((np.clip(fn[np.maximum(id2,0)]@np.array([.4,.3,.85]),.1,1)*230)[...,None],3,2);c2[id2<0]=(184,160,184);t2=sample(tx,interp(d['UV'],T,id2,bc2));t2[id2<0]=(184,160,184);cv2.imwrite('fcm.jpg',np.hstack([x[260:980,240:960] for x in(c.astype(np.uint8),c2.astype(np.uint8),t2)]))
    return fc,V,T
if __name__=='__main__': facemask(True)
