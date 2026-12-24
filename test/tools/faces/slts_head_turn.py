from slts_face_lib import *
import json
from scipy.optimize import minimize
CEN=dict(chloe=.862,mia=.85,jade=.88,christy=.888,camila_reyes=.885,ivy_mercer=.885)
def prep(i):
    g,b,D,jn=load(i);d=D[0];hd=[k for k,x in enumerate(jn) if x.endswith('Head')][0];w=(d['W']*(d['J']==hd)).sum(1);return g,b,D,jn,w
out={};T_=[]
for i in IDS:
    g,b,D,jn,w=prep(i);d=D[0];im=tex(g,b,d['m']);cy=CEN.get(i,.885);P=d['P']
    c0=np.array([0,cy,0.]);best=None
    # turn of the head: the lower face should mirror itself
    for yaw in range(-26,27,2):
        V=view(P,c0,(yaw,0,0));V[:,:2]=(V[:,:2]-SZ/2)*.25+150;id,bc,z=raster(V,d['T'],None,300,300);uv=interp(d['UV'],d['T'],id,bc);o=sample(im,uv).astype(int);sk=(id>=0)&(o[...,2]-o[...,0]>35)&(o[...,2]>95)
        r=slice(150,235);zz=z[r]/PX*2000;k=sk[r]
        for cx in range(130,171,2):
            h=48;A=zz[:,cx-h:cx];B=zz[:,cx:cx+h][:,::-1];m=k[:,cx-h:cx]&k[:,cx:cx+h][:,::-1]
            if m.sum()<900: continue
            dd=np.abs(A-B)[m];e=np.mean(np.minimum(dd,30))+400/m.sum()
            if best is None or e<best[0]: best=(e,yaw,cx)
    yaw=best[1];cx=(best[2]-150)*4/PX;R_=rot(yaw);c=c0+R_.T@np.array([cx,0,0]);out[i]=[yaw,*c.round(5).tolist()];print(i,yaw,round(best[0],2))
    V=view(P,c,(yaw,0,0));id,bc,z=raster(V,d['T']);uv=interp(d['UV'],d['T'],id,bc);o=sample(im,uv);o[id<0]=(184,160,184);o=o[200:1000,200:1000].copy()
    for k in range(0,800,100): cv2.line(o,(k,0),(k,800),(255,255,0),1);cv2.line(o,(0,k),(800,k),(255,255,0),1);cv2.putText(o,str(k+200),(k+2,12),0,.45,(255,255,255),1,16);cv2.putText(o,str(k+200),(2,k+14),0,.45,(255,255,255),1,16)
    cv2.putText(o,'%s %d'%(i,yaw),(200,785),2,1,(255,255,255),2,16);T_.append(o)
json.dump(out,open('ang.json','w'))
T_.append(np.zeros_like(T_[0]))
for k in range(0,28,6):
    q=T_[k:k+6];q+=[np.zeros_like(T_[0])]*(6-len(q));cv2.imwrite('fg%d.jpg'%(k//6),np.vstack([np.hstack(q[:3]),np.hstack(q[3:])]))
