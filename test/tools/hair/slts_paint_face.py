"""Repaint her face (Dec 21): skin with no edge at the join, no leftover afro shadow at her temples, whole eyebrows.
Run in a folder holding amy_head_bald.raw.glb (the head from c644048, unpacked): python3 slts_paint_face.py  ->  head2.glb, then pack it"""
from slts_head_flat import *
import scipy.sparse as sp, scipy.sparse.linalg as sla
g,b,B=raw('amy_head_bald.raw.glb');TX=[lin(cv2.imdecode(np.frombuffer(L.image_bytes(g,b,k)[0],np.uint8),1)) for k in (0,1)];im,who=flat(B[:2],TX)
th=np.degrees((np.arange(W_)+.5)/(RAD*PP)-TH)[None]*np.ones((H_,1));y=(Y1-(np.arange(H_)+.5)/PP)[:,None]*np.ones((1,W_))
MID=-1.5;off=np.abs(th-MID)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
lo=np.interp(off,[0,8,13,20,34,40,46,50,54],[.852,.850,.8475,.8478,.8478,.8485,.8495,.845,.790])
inner=np.interp(y,[.79,.805,.822,.832,.850],[44,43,42,49,51.5])
M=((y>lo)&(y<.868)&(off<88))|((off>inner)&(off<88)&(y>.7985)&(y<.868))
bl=im[...,0]/np.maximum(im[...,2],1e-3); cool=(cv2.GaussianBlur(bl,(0,0),6)>.42)&(y>.80)&(off>50)&(off<150); M|=cv2.dilate(cool.astype(np.uint8),np.ones((41,41)))>0
M|=(who<0)
s=6;h,w=H_//s,W_//s;m=cv2.resize(M.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA)>.01
LU=im@np.array([.07,.72,.21]);ref=cv2.GaussianBlur(LU,(0,0),60);drk=cv2.dilate(((LU<ref*.55)&(off<60)&(y>.815)).astype(np.uint8),np.ones((9,9)))>0;lm=(LU>ref*1.7)&(off<60)&(y>.815);OK=~(M|drk|lm)
soft=cv2.GaussianBlur(im*OK[...,None],(0,0),11)/np.maximum(cv2.GaussianBlur(OK.astype(np.float32),(0,0),11),1e-4)[...,None]
low=cv2.resize(soft,(w,h),interpolation=cv2.INTER_AREA)
idx=-np.ones((h,w),int);idx[m]=np.arange(m.sum());I,J,V=[],[],[];rhs=np.zeros((m.sum(),3));ys,xs=np.nonzero(m)
for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
    yy=np.clip(ys+dy,0,h-1);xx=(xs+dx)%w;k=idx[yy,xx];n=np.arange(len(ys));u=k>=0;I+=[n[u],n];J+=[k[u],n];V+=[-np.ones(u.sum()),np.ones(len(n))];rhs[n[~u]]+=low[yy[~u],xx[~u]]
A=sp.csr_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J)))).tocsc();lu=sla.splu(A+1e-9*sp.eye(A.shape[0],format='csc'));fill=low.copy()
fill[m]=lu.solve(rhs);fill=cv2.resize(cv2.GaussianBlur(fill,(0,0),1.2),(W_,H_),interpolation=cv2.INTER_CUBIC)
fea=cv2.GaussianBlur(cv2.dilate(M.astype(np.float32),np.ones((7,7))),(0,0),7);fea=np.where(M,np.maximum(fea,.0),fea);a=np.clip(fea*1.6-.3,0,1)[...,None]
new=im*(1-a)+fill*a
# her brows, whole again: same inner start as painted, arched and tapering out
key=np.array([[9.5,.8478,.0024],[12.5,.8500,.0044],[17,.8530,.0050],[23,.8562,.0050],[30,.8583,.0043],[37,.8578,.0032],[43,.8550,.0020],[48.5,.8512,.0006]])
t=np.linspace(0,len(key)-1,300);from scipy.interpolate import CubicSpline;C=CubicSpline(np.arange(len(key)),key)(t);C[:,2]=np.maximum(C[:,2],.0002)
SS=2;br=np.zeros((H_*SS,W_*SS),np.uint8);rng=np.random.default_rng(4)
px=lambda o,yy,sg:np.stack([(np.radians(MID+sg*o)+TH)*RAD*PP*SS,(Y1-yy)*PP*SS],-1)
for sg in(-1,1):
    c=px(C[:,0],C[:,1],sg);d=np.gradient(c,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True);n=np.stack([-d[:,1],d[:,0]],1)*(1 if sg>0 else -1);hw=C[:,2:]*PP*SS/2
    cv2.fillPoly(br,[np.round(np.concatenate([c+n*hw*.8,(c-n*hw*.8)[::-1]])).astype(np.int32)],235,cv2.LINE_AA)
    for k in range(260):
        i=rng.integers(0,290);u=rng.uniform(-1,.9);p=c[i]+n[i]*hw[i]*u;Ln=rng.uniform(16,34)*(.55+.45*hw[i,0]/33);up=-n[i] if (-n[i])[1]<0 else n[i];v=d[i]+up*rng.uniform(.1,.55)*(1-i/300);q=p+v/np.linalg.norm(v)*Ln
        cv2.line(br,tuple(np.round(p).astype(int)),tuple(np.round(q).astype(int)),int(rng.uniform(215,255)),2,cv2.LINE_AA)
br=cv2.GaussianBlur(cv2.resize(br,(W_,H_),interpolation=cv2.INTER_AREA),(0,0),1.8).astype(np.float32)/255
new=new*(1-br[...,None]*.97)+lin(np.array([11,13,22]))*br[...,None]*.97
ch=np.maximum(a[...,0],br)
x0=W_//2-700;cv2.imwrite('fl2.jpg',srgb(new[:,x0:x0+1400]).astype(np.uint8))
out=[]
for k in (0,1):
    n=TX[k].shape[0]
    if k==0:n=4096;tx=cv2.resize(TX[0],(n,n),interpolation=cv2.INTER_CUBIC)
    else:n=2048;tx=cv2.resize(TX[1],(n,n),interpolation=cv2.INTER_CUBIC)
    pos,nor,col,fl=texels(B[k],n);c=cyl(pos).astype(np.float32);S=cv2.remap(new.astype(np.float32),c[...,0],c[...,1],cv2.INTER_LINEAR);al=cv2.remap(ch.astype(np.float32),c[...,0],c[...,1],cv2.INTER_LINEAR)*fl
    # only the outer skin (not under the chin, inside the ears ...)
    hv=nor.copy();hv[...,1]=0;rad=pos-AX;rad[...,1]=0;face=(hv*rad).sum(-1)/np.maximum(np.linalg.norm(rad,axis=-1),1e-6);al*=np.clip(face/.25,0,1)*(np.abs(rad[...,0])<.0615)
    S=S/np.maximum(col[...,::-1],.05);r=tx*(1-al[...,None])+S*al[...,None];r=srgb(r).astype(np.uint8)
    e=cv2.dilate(fl.astype(np.uint8),np.ones((9,9)))&~fl.astype(np.uint8)
    for _ in range(4):
        f=fl.astype(np.float32);q=cv2.blur(r*f[...,None],(3,3));u=cv2.blur(f,(3,3));gr=(~fl)&(u>0);r[gr]=(q[gr]/u[gr][:,None]).astype(np.uint8);fl=fl|gr
    if k==0:r=cv2.resize(r,(3072,3072),interpolation=cv2.INTER_AREA)
    ok,j=cv2.imencode('.jpg',r,[1,92]);out.append(j.tobytes());print(k,len(j))
names=L.base_skeleton()[2];jn=[g['nodes'][j]['name'] for j in g['skins'][0]['joints']];re=np.array([names.index(x) for x in jn]);pr=[]
for k,x in enumerate(B):
    m=x['m'];q=m['pbrMetallicRoughness'];pr.append(dict(P=x['P'],N=x['N'],UV=x.get('UV'),T=x['T'],J=re[x['J'].astype(int)],W=x['W'],C=x.get('C'),name=m['name'],rough=q['roughnessFactor'],double=m.get('doubleSided',False),color=q.get('baseColorFactor'),jpg=out[k] if k<2 else None))
L.write_part('head2.glb',pr,'Amy_Head_Bald')
