"""Mia's own face (Dec 24, Amber: "150% cuter"): one smooth new face in place of the broken one, painted from mia_scene_30/16/07, with her heart earrings.
python3 mia.py -> ch/mia.face.glb (then hairb.py for the moving hair)"""
import json,struct
from fl import *
from scipy.spatial import cKDTree
MX=595.;S_=3;X0,X1,Y0,Y1=265,925,190,940;PW,PH=(X1-X0)*S_,(Y1-Y0)*S_
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));G=lambda m,s:cv2.GaussianBlur(m,(0,0),s*S_)
yy,xx=np.mgrid[0:PH,0:PW].astype(np.float32);yy=yy/S_+Y0;xx=xx/S_+X0;U=xx-MX
rgb=lambda *c:np.array(c[::-1],np.float32)
# ---------------------------------------------------------------- drawing
def curve(p,n=80):
    from scipy.interpolate import CubicSpline
    p=np.array(p,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))**1.];return CubicSpline(t/t[-1],p)(np.linspace(0,1,n))
def poly(p,blur=0):
    m=np.zeros((PH,PW),np.uint8);q=(np.array(p)-[X0-MX,Y0])*S_;cv2.fillPoly(m,[np.round(q*16).astype(np.int32)],255,cv2.LINE_AA,4);m=m.astype(np.float32)/255;return G(m,blur) if blur else m
def stroke(L,w,n=80,blur=0):
    L=np.asarray(L,float);L=curve(L,n) if len(L)<30 else L;w=np.interp(np.linspace(0,1,len(L)),np.linspace(0,1,len(w)),w)[:,None]/2;d=np.gradient(L,axis=0);nn=np.stack([-d[:,1],d[:,0]],1);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-6);return poly(np.vstack([L+nn*w,(L-nn*w)[::-1]]),blur)
ell=lambda cx,cy,rx,ry,soft=.03:sm(1+soft,1-soft,np.hypot((U-cx)/rx,(yy-cy)/ry)).astype(np.float32)
SKIN=rgb(229,141,101)
def paint():
    im=np.ones((PH,PW,3),np.float32)*SKIN
    def put(m,c,a=1.):
        nonlocal im;m=(m*a)[...,None];im=im*(1-m)+(c if isinstance(c,np.ndarray) and c.ndim==3 else np.asarray(c,np.float32))*m
    mul=lambda m,c:put(m,im*np.asarray(c,np.float32))
    # light and warmth of the skin
    mul(sm(150,262,np.abs(U))*.9,rgb(.93,.88,.86));mul(sm(800,925,yy)*.8,rgb(.95,.90,.87));put(np.exp(-((U-34)/75)**2-((yy-425)/52)**2),rgb(250,184,144),.55);put(np.exp(-(U/60)**2-((yy-862)/26)**2),rgb(246,170,130),.45)
    for s in(1,-1):
        put(np.exp(-((U-s*158)/82)**2-((yy-690)/47)**2),rgb(244,98,74),.60);put(np.exp(-((U-s*128)/70)**2-((yy-588)/62)**2),rgb(232,112,78),.34)       # blush, warmth round the eyes
        for k in range(5): put(stroke([(s*(140+k*13)+5,676),(s*(140+k*13)-5,702)],(0.4,1.8,.4)),rgb(214,74,58),.42)                                       # the little blush lines of her art
    put(np.exp(-(U/40)**2-((yy-700)/24)**2),rgb(242,110,82),.34)
    INK=rgb(34,18,20)
    for s in(1,-1):
        P=lambda L:[(s*a,b) for a,b in L]
        up=curve([(58,622),(68,592),(92,563),(128,549),(165,554),(192,570),(204,583)]);lo=curve([(204,583),(194,609),(170,629),(136,638),(100,637),(76,631),(58,622)]);eye=poly(P(np.vstack([up,lo[1:]])))
        # soft shade above the lid, and its fold
        put(poly(P(np.vstack([up+[0,-2],(up+[4,-24])[::-1]])),5),rgb(176,78,56),.42);put(stroke(P([(70,570),(92,544),(128,529),(166,533),(198,549)]),(1,3.2,3.8,3.2,1)),rgb(120,52,40),.85)
        # white, with the lid's shade on it
        wh=np.ones((PH,PW,3),np.float32)*rgb(250,240,236);tm=np.cumsum(eye>.5,0)/S_;sh=sm(26,8,tm)[...,None]*.42;wh=wh*(1-sh)+rgb(170,140,160)*sh;ed=sm(48,76,np.abs(U-s*132))[...,None]*.25;wh=wh*(1-ed)+rgb(214,150,140)*ed
        # iris: dark on top, amber glow below
        cx,cy,rx,ry=s*130-1,592,43.,49.;rx_,ry_=(U-cx)/rx,(yy-cy)/ry;rd=np.hypot(rx_,ry_);t=sm(-.55,.85,ry_)[...,None];ir=rgb(74,32,24)*(1-t)+rgb(176,84,40)*t;gl=np.exp(-(rx_/.55)**2-((ry_-.58)/.30)**2)[...,None];ir=ir*(1-gl*.75)+rgb(226,140,72)*gl*.75
        an=np.arctan2(ry_,rx_);ir=ir*(1+.09*np.sin(an*26)*sm(.4,.65,rd)*sm(-.3,.3,ry_))[...,None];rim=sm(.80,.96,rd)[...,None];ir=ir*(1-rim*.80)+rgb(40,16,16)*rim*.80;pu=sm(1.06,.90,np.hypot(rx_/.40,(ry_+.04)/.42))[...,None];ir=ir*(1-pu)+rgb(24,10,12)*pu
        im_=sm(1.02,.975,rd)[...,None];ball=wh*(1-im_)+ir*im_
        for hx,hy,a,b,o in((-13,-17,10.5,12,1.),(14,17,5,6,.85),(-20,14,2.6,3.2,.7)): h=ell(cx+hx,cy+hy,a,b,.12)[...,None]*o;ball=ball*(1-h)+rgb(255,252,248)*h
        put(eye,ball)
        # lashes: a full upper line with a wing, spikes, a fine lower line
        ln=np.vstack([up,[(212,577),(225,561)]]);w=np.interp(np.linspace(0,1,120),[0,.12,.4,.7,.88,1],[2.5,8,13,16,13,.6]);L=curve(ln[::9].tolist()+[(225,560)],120);put(stroke(P(L+[0,-3]),w),INK)
        for a,b,l,k in((.16,-1.95,17,4),(.27,-1.80,20,4.5),(.39,-1.62,21,5),(.52,-1.42,22,5),(.64,-1.18,24,5.5),(.76,-.98,27,6),(.86,-.72,28,6.5)):
            q=L[int(a*119)]+[0,-5];e=q+l*np.array([np.cos(b),np.sin(b)]);m_=(q+e)/2+[-2.5*np.sin(b)*-1,2.2];put(stroke(P([q,m_,e]),(k,k*.7,.3)),INK)
        put(stroke(P(curve([(207,583),(197,610),(172,631),(136,640),(100,639),(78,632)])),(6,4.4,3,2.6,2,.8)),rgb(92,36,32),.95)
        for a,b,x_,y_ in((194,614,8,8),(182,625,7,9),(167,633,5,9),(150,638.5,2.5,9),(132,640,0,7)): put(stroke(P([(a,b),(a+x_*.6,b+y_*.5),(a+x_,b+y_)]),(3.2,2,.4)),INK,.9)
        put(stroke(P([(58,622),(53,627),(50,633)]),(3,2.4,.5)),rgb(150,56,46),.8);put(ell(s*203+0,646,3.0,3.4,.3),rgb(255,236,214),.9)       # the tiny sparkle on her cheek
        # brow: soft hairs at the start, one clean arch
        c=curve([(57,507),(88,494),(124,486),(161,489),(197,507)]);put(stroke(P(c),(3.5,12.5,14.5,10.5,1.4)),rgb(52,30,28),.94)
        for k in range(9): q=c[2+k*2]+[0,5-k*1.25];put(stroke(P([q+[-5,3.5],q+[4,-2],q+[13,-6]]),(.4,2.4,.6)),rgb(52,30,28),.8)
    # nose: a hint, as she is drawn
    mul(ell(13,712,15,11,.8)*.55,rgb(.84,.70,.66));put(stroke([(-17,717),(-12,722),(-6,720)],(.6,3,.6)),rgb(150,62,48),.75);put(stroke([(17,717),(12,722),(6,720)],(.6,3,.6)),rgb(150,62,48),.75);put(ell(-3,697,4.6,6,.5),rgb(255,214,186),.85)
    # mouth: a small open smile
    top=curve([(-45,775),(-30,782),(-12,787),(0,788),(12,787),(30,782),(45,775)]);bot=curve([(45,775),(32,791),(16,799),(0,801.5),(-16,799),(-32,791),(-45,775)]);mo=poly(np.vstack([top,bot[1:]]))
    ul=np.vstack([curve([(-38,777),(-22,778),(-9,775),(0,777.5),(9,775),(22,778),(38,777)]),top[::-1]]);put(poly(ul,1.2),rgb(214,98,82),.75);put(poly(np.vstack([bot[::-1],curve([(33,793),(19,811),(0,816),(-19,811),(-33,793)])]),.6),rgb(236,112,94),.95);put(ell(-6,809,11,3,.7),rgb(255,190,170),.8)
    put(mo,rgb(122,30,36));put(mo*sm(796,792.5,yy)*sm(38,31,np.abs(U)),rgb(255,248,242));put(stroke(top,(1.6,2.6,2.8,2.8,2.8,2.6,1.6)),rgb(96,34,32),.95);put(stroke(bot,(3,1.8,1.6,1.8,3)),rgb(110,34,34),.8)
    for s in(1,-1): put(stroke([(s*43,776.5),(s*48,772.5),(s*51,768.5)],(2.4,2,.5)),rgb(120,46,38),.85);put(ell(s*57,770,7,9,.9),rgb(206,96,74),.35)
    put(ell(0,827,20,5,.9),rgb(196,100,74),.45)
    # hairline
    hl=322+52*sm(60,215,np.abs(U))**1.6-14*np.exp(-(U/20)**2);put(G(sm(hl+30,hl+2,yy).astype(np.float32),3),rgb(196,102,72),.55);put(sm(hl+4,hl-4,yy),rgb(45,28,27));rng=np.random.default_rng(5)
    for u in np.linspace(-215,215,70):
        h=np.interp(u,U[0],hl[0]);l=rng.uniform(8,24);put(stroke([(u,h-6),(u*1.01+rng.uniform(-2,2),h+l*.5),(u*1.03,h+l)],(4.5,2.6,.3)),rgb(45,28,27),.92)
    for u in np.linspace(-260,260,230): put(stroke([(u*.62,192),(u*.88,262),(u*1.02,np.interp(u,U[0],hl[0])-6)],(1,rng.uniform(1.5,4),.6)),rgb(*(np.array([70,46,42]) if rng.random()<.5 else np.array([28,17,18]))),.5)
    return im.clip(0,255)
# ---------------------------------------------------------------- her face as a surface
prof=np.array([[192,500,150,150],[225,540,178,160],[258,556,204,190],[296,566,220,225],[330,572,236,255],[380,586,250,290],[450,596,264,310],[530,598,271,320],[610,596,274,325],[680,594,268,325],[735,592,252,320],[785,590,226,310],[825,588,194,295],[858,584,158,275],[884,573,118,245],[902,552,82,210],[913,520,66,170],[921,430,90,130],[932,235,120,110]])
ZC,WD,DP=[lambda y,k=k:np.interp(y,prof[:,0],G1[:,k]) for k in(1,2,3)]
from scipy.ndimage import gaussian_filter1d as g1
_y=np.arange(194,933.);_f=np.stack([_y]+[g1(np.interp(_y,prof[:,0],prof[:,k]),9,mode='nearest') for k in(1,2,3)],1);G1=_f;prof=_f
def surf(u,y,nose=1.):
    w,D=WD(y),DP(y);t=np.clip(np.abs(u)/w,0,1);z=ZC(y)-D*(1-(1-t**2.35)**(1/2.35));z=z+nose*30*np.exp(-(np.abs(u)/(13+.10*np.maximum(y-600,0)))**2)*sm(590,708,y)**1.4*sm(741,716,y)+5*np.exp(-(u/52)**2-((y-795)/26)**2)-5*np.exp(-((np.abs(u)-128)/52)**2-((y-590)/42)**2);return z
def mesh(nc=61,nr=108):
    y=np.r_[np.linspace(195,890,nr-18),np.linspace(893,932,18)];ph=np.linspace(-1,1,nc);t=np.sin(ph*np.pi/2*.985);Y=np.repeat(y[:,None],nc,1);Us=t[None]*WD(y)[:,None];Z=surf(Us,Y);Zs=surf(Us,Y,.45)
    def nrm(Z): V=np.stack([Us,-Y,Z],-1);n=np.cross(np.gradient(V,axis=1),np.gradient(V,axis=0));n*=-1;n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-9);return n*np.sign((n*np.stack([Us*.3,-(Y-640)*.3,np.full_like(Us,200)],-1)).sum(-1,keepdims=True))
    n=nrm(Zs);n=n*.62+np.array([0,.04,1])*.38;n/=np.linalg.norm(n,axis=-1,keepdims=True);I=np.arange(Y.size).reshape(Y.shape);a,b,c,d=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,:-1].ravel(),I[1:,1:].ravel();uv=np.stack([(Us+MX-X0)/(X1-X0),(Y-Y0)/(Y1-Y0)],-1)
    return np.stack([Us+MX,Y,Z],-1).reshape(-1,3),n.reshape(-1,3),uv.reshape(-1,2),np.concatenate([np.c_[a,c,b],np.c_[b,c,d]])
def heart(cx,cy,cz,r,yaw):
    """a puffy heart with a raised rim, and its little ring"""
    t=np.linspace(0,2*np.pi,49)[:-1];hx=16*np.sin(t)**3/17;hy=-(13*np.cos(t)-5*np.cos(2*t)-2*np.cos(3*t)-np.cos(4*t))/17;V,C,T=[],[],[];rings=((1.0,0,0),(1.0,6,0),(.90,10,0),(.74,8,0),(.68,5,1),(.40,9,1),(0.02,11,1));n=len(t)
    for f in(1,-1):
        o=sum(map(len,V))
        for k,z,ci in rings: V.append(np.stack([hx*r*k,hy*r*k+.02*r,np.full(n,z*f*r/40)],1));C+= [ci]*n
        for k in range(len(rings)-1):
            for i in range(n): a,b,c,d=o+k*n+i,o+k*n+(i+1)%n,o+(k+1)*n+i,o+(k+1)*n+(i+1)%n;T+=[(a,c,b),(b,c,d)] if f>0 else [(a,b,c),(b,d,c)]
    o=sum(map(len,V));m=14
    for rr,oy,R_ in((3.2,-r*.98,8),):
        A=np.linspace(0,2*np.pi,m+1)[:-1];B=np.linspace(0,2*np.pi,7)[:-1];V.append(np.array([[(R_+rr*np.cos(b))*np.cos(a),oy+(R_+rr*np.cos(b))*np.sin(a),rr*np.sin(b)] for a in A for b in B]));C+=[2]*(m*6)
        for i in range(m):
            for j in range(6): a,b,c,d=o+i*6+j,o+i*6+(j+1)%6,o+(i+1)%m*6+j,o+(i+1)%m*6+(j+1)%6;T+=[(a,b,c),(b,d,c)]
    V=np.concatenate(V);T=np.array(T);a=np.radians(yaw);W_=V.copy();W_[:,0]=V[:,0]*np.cos(a)+V[:,2]*np.sin(a)+cx;W_[:,2]=-V[:,0]*np.sin(a)+V[:,2]*np.cos(a)+cz;W_[:,1]+=cy;return W_,T,np.array(C)
if __name__=='__main__':
    im=paint();cv2.imwrite('mia_face.png',im.astype(np.uint8))
    if len(sys.argv)>1: sys.exit()
    A=json.load(open(W+'ang.json'))['mia'];g,b,D,jn=load('mia');b=bytearray(b);d=D[0];P,T=d['P'],d['T'];cc=np.array(A[1:]);V=view(P,cc);back=lambda q:np.stack([(q[:,0]-SZ/2)/PX,(SZ/2-q[:,1])/PX,q[:,2]/PX],1)+cc;tx=tex(g,b,d['m']);tc=V[T].mean(1);hd=[k for k,x in enumerate(jn) if x.endswith('Head')][0];hw=(d['W']*(d['J']==hd)).sum(1)[T].mean(1)
    w4=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]]);cs=sample(tx,np.einsum('kc,tcd->tkd',w4,d['UV'][T]))[...,::-1].astype(int);skin=((cs[...,0]>135)&(cs[...,0]-cs[...,2]>25)&(cs[...,0]>cs[...,1]*1.12)).mean(1);dark=(cs.max(-1)<110).mean(1)
    u,y,z=tc[:,0]-MX,tc[:,1],tc[:,2];w=WD(y);inn=(np.abs(u)<w*.97)&(y>300)&(y<925);zn=np.where(inn,surf(np.clip(u,-w*.97,w*.97),y,0),-1e9);dz=z-zn
    old=inn&(hw>.5)&(((dz<8)&(z>330))|((skin>=.5)&(dz<60)&(z>330)&(y>560)));old|=(hw>.4)&(skin>=.15)&(np.abs(u)<185)&(y>225)&(y<560)&(z>380)&(z<surf(np.clip(u,-w*.97,w*.97),np.maximum(y,260),0)+70);old|=(hw>.4)&(skin>=.4)&(((y>838)&(y<965)&(z>(240-60*(np.abs(u)>60)))&(hw>.45))|((y>690)&(np.abs(u)<w+40)&(z>330)&(np.abs(u)>w*.8)))                        # the old face, whatever was painted on it
    # little scraps left standing in front of her face
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as ccs
    _,wv=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True);wv=wv.ravel();q=wv[T[~old]];_,lb=ccs(coo_matrix((np.ones(2*len(q)),(np.r_[q[:,0],q[:,1]],np.r_[q[:,1],q[:,2]])),(wv.max()+1,)*2),False);sz=np.bincount(lb[q[:,0]],minlength=lb.max()+1);c_=np.zeros(len(T),bool);c_[np.where(~old)[0]]=sz[lb[q[:,0]]]<40;old|=c_&inn&(dz<70)
    drop=(hw>.3)&(cs[...,0].mean(1)>120)&(cs[...,2].mean(1)>cs[...,1].mean(1)+12)&(y>660)&(y<850)&(np.abs(u)>280)&(z<420);drop|=(np.abs(u)>325)&(np.abs(u)<440)&(y>738)&(y<880)&(z>120)&(z<330);print('old face',old.sum(),'old earring',drop.sum())
    # hair with skin or pink smeared on it
    h=tx.shape[0];hair=~old&~drop&(hw>.3)&(z>300)&(np.abs(u)<350)&(y>200)&(y<1000)&((dark>.2)|(np.abs(u)>215)&(z>380)&(y>560)|(skin>=.3)&(y<560)&(z>450))&~((skin>=.2)&(np.abs(u)>205)&(z<470));q=np.c_[d['UV']*h,np.zeros(len(P))];a,_,_=raster(q,T,hair,h,h);m=cv2.dilate((a>=0).astype(np.uint8),np.ones((3,3)))>0;f=tx.astype(np.float32);bad=m&(f[...,2]>84)&~((f[...,2]<130)&(f[...,2]-f[...,0]<26));k=cv2.GaussianBlur(cv2.dilate(bad.astype(np.float32),np.ones((5,5))),(0,0),1.3)[...,None]*m[...,None];f=f*(1-k)+(rgb(58,36,34)*(.8+.35*np.clip(f.mean(-1,keepdims=True)/170,0,1)))*k;tx2=f.clip(0,255).astype(np.uint8)
    q3,n3,uv,t3=mesh();cr=cv2.resize(im.astype(np.uint8),(1536,1536),interpolation=cv2.INTER_AREA)
    he=[heart(MX+s*374,812,225,54,s*18) for s in(1,-1)]
    def view_(x,t=None):
        while len(b)%4: b.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(x),**({'target':t} if t else {})));b.extend(x);return len(g['bufferViews'])-1
    def add(x,ct,ty,t=None,mm=False):
        e=dict(bufferView=view_(x.tobytes(),t),componentType=ct,count=len(x),type=ty)
        if mm: e['min'],e['max']=x.min(0).tolist(),x.max(0).tolist()
        g['accessors'].append(e);return len(g['accessors'])-1
    f4=lambda x:np.ascontiguousarray(x,'<f4');me=g['meshes'][d['node']['mesh']];d['p']['indices']=add(np.ascontiguousarray(T[~old&~drop].reshape(-1),'<u4'),5125,'SCALAR',34963)
    def prim(Q,N,uv,t,mat):
        J=np.zeros((len(Q),4),'<u2');J[:,0]=hd;Wt=np.zeros((len(Q),4),'<f4');Wt[:,0]=1;at=dict(POSITION=add(f4(back(Q)),5126,'VEC3',34962,True),NORMAL=add(f4(N),5126,'VEC3',34962),JOINTS_0=add(J,5123,'VEC4',34962),WEIGHTS_0=add(Wt,5126,'VEC4',34962))
        if uv is not None: at['TEXCOORD_0']=add(f4(uv),5126,'VEC2',34962)
        g['materials'].append(mat);me['primitives'].append(dict(attributes=at,indices=add(np.ascontiguousarray(t.reshape(-1),'<u4'),5125,'SCALAR',34963),material=len(g['materials'])-1))
    img=lambda x:(g['images'].append(dict(bufferView=view_(cv2.imencode('.jpg',x,[1,94])[1].tobytes()),mimeType='image/jpeg')),len(g['images'])-1)[1];bt=g['textures'][d['m']['pbrMetallicRoughness']['baseColorTexture']['index']];g['textures'].append(dict(bt,source=img(cr)));bt['source']=img(tx2)
    prim(q3,n3,uv,t3,dict(name='Mia_Face',doubleSided=False,pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(g['textures'])-1),metallicFactor=0,roughnessFactor=.78)))
    for ci,(nm,c,ro,mt) in enumerate((('Mia_Earring',(.72,.07,.20,1),.25,.1),('Mia_Earring_Heart',(1,.30,.42,1),.18,0),('Mia_Earring_Ring',(.83,.60,.28,1),.3,.7))):
        Q=np.concatenate([x[0] for x in he]);t=np.concatenate([he[0][1],he[1][1]+len(he[0][0])]);C=np.concatenate([x[2] for x in he]);t=t[(C[t].min(1)==ci)|((ci==0)&(C[t].min(1)==0))];o3=back(Q);fn=np.cross(o3[t[:,1]]-o3[t[:,0]],o3[t[:,2]]-o3[t[:,0]]);N=np.zeros_like(o3);[np.add.at(N,t[:,k],fn) for k in range(3)];us=np.unique(t);mp=np.full(len(Q),-1);mp[us]=np.arange(len(us));N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12);prim(Q[us],N[us],None,mp[t],dict(name=nm,doubleSided=True,pbrMetallicRoughness=dict(baseColorFactor=list(c),metallicFactor=mt,roughnessFactor=ro)))
    while len(b)%4: b.append(0)
    g['buffers'][0]={'byteLength':len(b)};js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(W+'ch/mia.new.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b))
