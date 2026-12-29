import sys;sys.path.insert(0,'/home/claude/w');sys.path.insert(0,'/home/claude/w/fc');from fl import *
import json
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as ccs
A=json.load(open(W+'ang.json'))
def comps(P,T):
    _,w=np.unique(np.round(P*2e4).astype(np.int64),axis=0,return_inverse=True);w=w.ravel()[T]
    _,l=ccs(coo_matrix((np.ones(2*len(w)),(np.r_[w[:,0],w[:,1]],np.r_[w[:,1],w[:,2]])),(w.max()+1,)*2),directed=False);l=l[w[:,0]];return l,np.bincount(l)
class F:
    def __init__(s,i):
        s.i=i;s.g,s.b,D,s.jn=load(i);d=s.d=D[0];s.P,s.UV,s.T=d['P'],d['UV'],d['T'];s.V=view(s.P,np.array(A[i][1:]),(A[i][0],0,0));s.tx=tex(s.g,s.b,d['m']);s.keep=np.ones(len(s.T),bool);s.l,s.n=comps(s.P,s.T)
    def flat(s):
        q=s.V[s.T];ar=(q[:,1,0]-q[:,0,0])*(q[:,2,1]-q[:,0,1])-(q[:,1,1]-q[:,0,1])*(q[:,2,0]-q[:,0,0]);vis=s.keep if s.d['m'].get('doubleSided') else s.keep&(ar<0)
        s.id,s.bc,s.z=raster(s.V,s.T,vis);o=sample(s.tx,interp(s.UV,s.T,s.id,s.bc));o[s.id<0]=(200,180,185);return o
def pmask(p,soft=2.):
    m=np.zeros((SZ,SZ),np.uint8);cv2.fillPoly(m,[np.int32(p)],255,cv2.LINE_AA);m=m.astype(np.float32)/255;return cv2.GaussianBlur(m,(0,0),soft) if soft else m
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
G=lambda im,s:cv2.GaussianBlur(im.astype(np.float32),(0,0),s)
def fill(im,m,ref=None,s=18,grain=1.):
    """skin over mask m, spread from the clean skin around it (ref: where skin may be taken from)"""
    im=im.astype(np.float32);o=im.astype(int);sk=((o[...,2]>95)&(o[...,2]-o[...,0]>30)&(o[...,2]>o[...,1]*1.12)).astype(np.float32)
    ok=cv2.erode(sk*(cv2.dilate(m,np.ones((9,9)))<.05),np.ones((5,5)));ok=ok*(1 if ref is None else ref)
    num=0;den=0
    for q,w in ((s*.5,1.),(s,.06),(s*2.2,.003),(s*5,.0001)):num=num+w*G(im*ok[...,None],q);den=den+w*G(ok,q)
    b=num/np.maximum(den,1e-9)[...,None];return im*(1-m[...,None])+b*m[...,None]
def curve(p,n=60):
    p=np.array(p,float);t=np.linspace(0,1,n);k=np.linspace(0,1,len(p))
    from scipy.interpolate import CubicSpline
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];d/=d[-1];return np.stack([CubicSpline(d,p[:,0])(t),CubicSpline(d,p[:,1])(t)],1)
def ribbon(c,w):
    """a stroke along curve c, width w (list, spread along it)"""
    t=np.linspace(0,1,len(c));w=np.interp(t,np.linspace(0,1,len(w)),w)/2;d=np.gradient(c,axis=0);n=np.stack([-d[:,1],d[:,0]],1)/np.maximum(np.linalg.norm(d,axis=1),1e-6)[:,None];return np.r_[c+n*w[:,None],(c-n*w[:,None])[::-1]]
def mask(p,soft=.8):
    m=np.zeros((SZ,SZ),np.uint8);cv2.fillPoly(m,[np.round(np.array(p)*16).astype(np.int32)],255,cv2.LINE_AA,4);return G(m,soft)/255
def over(im,m,c): return im*(1-m[...,None])+np.array(c,np.float32)*m[...,None]
def mult(im,m,k): return im*(1-m[...,None]*(1-np.array(k,np.float32)))
def eye(im,up,lo,iris,r,col,white=(196,205,214),lash=7,dark=(22,22,30),skin=(.62,.70,.80),crease=None,low=3.2,gaze=(0,0)):
    """up, lo: lid lines from corner to corner; iris: centre; r: radius; col: iris colour (BGR)"""
    U,Lw=curve(up),curve(lo);op=mask(np.r_[U,Lw[::-1]],.9);yy,xx=np.mgrid[0:SZ,0:SZ].astype(np.float32)
    im=mult(im,G(cv2.dilate(op,np.ones((9,9))),9)*.5,skin)                       # the lids' own soft shade
    wh=np.ones_like(im)*np.array(white,np.float32);cx,cy=iris;dx=np.abs(xx-U[:,0].mean())/(np.ptp(U[:,0])/2);wh=wh*(1-.32*np.clip(dx,0,1)**3)[...,None]
    d=np.hypot(xx-cx,yy-cy)/r;c=np.array(col,np.float32);lit=.78+.50*np.clip((yy-cy)/r,-1,1);I=c*np.clip(lit,.35,2.)[...,None]*(1-.62*sm(.72,1.,d))[...,None];I=I*(1-sm(.60,.46,d))[...,None]+np.array([8,7,9])*sm(.60,.46,d)[...,None]
    a=sm(1.04,.94,d)[...,None];E=wh*(1-a)+I*a
    ud=np.interp(xx[0],U[:,0],U[:,1]) if U[0,0]<U[-1,0] else np.interp(xx[0],U[::-1,0],U[::-1,1]);E=E*(1-.55*np.exp(-np.maximum(yy-ud[None],0)/(r*.42)))[...,None]
    hl=np.exp(-(np.hypot((xx-(cx-r*.32)),(yy-(cy-r*.22)))/(r*.17))**4);E=E*(1-hl[...,None])+248*hl[...,None]
    im=im*(1-op[...,None])+E*op[...,None]
    im=over(im,mask(ribbon(Lw,[1,low,low,1.5]),1.2)*.55,(np.array(dark)+[28,38,70]))
    im=over(im,mask(ribbon(U+[0,-lash*.25],[lash*.5,lash,lash*1.05,lash*.45] if not isinstance(lash,(list,tuple)) else lash),.9)*.95,dark)
    if crease is not None: im=mult(im,mask(ribbon(curve(crease),[1,4,4.5,1]),1.8)*.8,(.5,.57,.68))
    return im
def toon(im,up,lo,iris,r,col,white=(196,214,232),lash=13,dark=(8,10,20),skin=(.66,.72,.82),crease=None,flick=1.,squash=1.08,glow=1.95):
    """a drawn, animated eye like the ones in her art: big iris tucked under the lid, warm light pooling at the bottom, black lash line, bright catch-light"""
    U,Lw=curve(up),curve(lo);op=mask(np.r_[U,Lw[::-1]],.9);yy,xx=np.mgrid[0:SZ,0:SZ].astype(np.float32);cx,cy=iris;w=np.linalg.norm(U[-1]-U[0])
    im=mult(im,G(cv2.dilate(op,np.ones((9,9))),9)*.5,skin)
    dx=np.abs(xx-U[:,0].mean())/(np.ptp(U[:,0])/2);wh=np.ones_like(im)*np.array(white,np.float32)*(1-.30*np.clip(dx,0,1)**3)[...,None]
    d=np.hypot(xx-cx,(yy-cy)/squash)/r;v=(yy-cy)/r;c=np.array(col,np.float32)
    I=c*(.50+(glow-.50)*sm(-.25,.95,v))[...,None];I=I*(1-.80*sm(.80,.97,d))[...,None]                                  # dark on top, glowing below, dark ring
    p=sm(.57,.49,d);I=I*(1-p[...,None])+np.array([6,6,10])*p[...,None]
    a=sm(1.03,.96,d)[...,None];E=wh*(1-a)+I*a
    ud=np.interp(xx[0],U[:,0],U[:,1]) if U[0,0]<U[-1,0] else np.interp(xx[0],U[::-1,0],U[::-1,1]);E=E*(1-.62*np.exp(-np.maximum(yy-ud[None]-lash*.35,0)/(r*.30)))[...,None]
    for ox,oy,q,k in((-.36,-.26,.25,1.),(.34,.42,.12,.8)):
        h=np.exp(-(np.hypot(xx-(cx+r*ox),(yy-(cy+r*oy))/1.15)/(r*q))**6)*k;E=E*(1-h[...,None])+254*h[...,None]
    im=im*(1-op[...,None])+E*op[...,None]
    im=over(im,mask(ribbon(Lw,[1,2,4,5,2]),1.1)*.75,np.array(dark)+[14,20,44])
    e=U[-1]-U[0];tip=U[-1]+e/w*w*.09*flick+np.array([0,-w*.045*flick]);P=np.r_[U[::8],U[-1:]][:, :];n=len(P);W=np.interp(np.linspace(0,1,n),[0,.2,.5,.8,1],[lash*.45,lash*.85,lash,lash*1.1,lash*.95])
    im=over(im,mask(ribbon(np.r_[P+[0,-lash*.30]],list(W)),.9),dark);im=over(im,mask(ribbon(curve([tuple(U[int(len(U)*.86)]+[0,-lash*.3]),tuple(U[-1]+[0,-lash*.25]),tuple(tip)]),[lash*.9,lash*.8,1]),.9),dark)
    if crease is not None: im=mult(im,mask(ribbon(curve(crease),[1,4.5,5.5,1.5]),1.6)*.9,(.42,.48,.60))
    return im
def behind(f,m):
    vis=np.zeros(len(f.T),bool);vis[np.unique(f.id[(f.id>=0)&(m>.003)])]=True
    c=f.V[f.T].mean(1);x=np.clip(c[:,0].astype(int),0,SZ-1);y=np.clip(c[:,1].astype(int),0,SZ-1);h=np.where(f.id>=0,f.z,-1e9);lo=cv2.erode(h.astype(np.float32),np.ones((9,9)));hi=cv2.dilate(h.astype(np.float32),np.ones((9,9)))
    a=m[y,x];zz=f.z[y,x];ok=f.id[y,x]>=0
    near=(a>.25)&(c[:,2]>lo[y,x]-14)&(c[:,2]<hi[y,x]+2)&(hi[y,x]-lo[y,x]<120);deep=(a>.6)&(np.abs(c[:,2]-zz)<getattr(f,'deepz',130))          # deep: layers hidden just under the face that peek out when the head turns
    q=f.V[f.T];nn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);nz=np.abs(nn[:,2])/np.maximum(np.linalg.norm(nn,axis=1),1e-9)          # pieces seen edge-on keep their own paint (the front picture would smear along them)
    return (vis|((near|deep)&ok))&f.keep&(nz>getattr(f,'edge',.2))
def bake(f,new,m,up=2):
    """the edited picture goes back into the face's own texture, only where m says; patches it does not own are never touched"""
    if up>1: f.tx=cv2.resize(f.tx,None,fx=up,fy=up,interpolation=cv2.INTER_CUBIC)
    h1=cv2.erode((f.id>=0).astype(np.float32),np.ones((3,3)));nb=G(new*h1[...,None],4)/np.maximum(G(h1,4),1e-3)[...,None];new=np.where((h1<.5)[...,None],nb,new);m=np.where((h1<.5)&(G(h1,4)<.05),0,m)          # never the empty backdrop
    h,w=f.tx.shape[:2];vis=behind(f,m)
    X=np.stack([f.UV[:,0]*w-.5,f.UV[:,1]*h-.5,np.zeros(len(f.UV))],1);A3=X[f.T];ar=(A3[:,1,0]-A3[:,0,0])*(A3[:,2,1]-A3[:,0,1])-(A3[:,1,1]-A3[:,0,1])*(A3[:,2,0]-A3[:,0,0]);T=f.T.copy();T[ar<0]=T[ar<0][:,::-1]
    own=np.zeros((h,w),bool);k=np.where(f.keep)[0];own=raster(X,T,(~vis).astype(np.uint8),w,h)[0]>=0
    out=f.tx.astype(np.float32);done=np.zeros((h,w),bool)
    for g in (0,3.,7.):
        t=np.where(vis)[0];q=X[T[t]].copy()
        if g: c=q.mean(1,keepdims=True);e=q-c;q=c+e*(1+g/np.maximum(np.linalg.norm(e[...,:2],axis=2).min(1),1.)[:,None,None]);q[...,2]=0
        vx=f.V[T[t]]
        if g: # positions follow outward
            r_=(1+g/np.maximum(np.linalg.norm((X[T[t]]-X[T[t]].mean(1,keepdims=True))[...,:2],axis=2).min(1),1.))[:,None,None];c2=vx.mean(1,keepdims=True);vx=c2+(vx-c2)*r_
        q=q.reshape(-1,3);tt=np.arange(len(q)).reshape(-1,3);id,bc,_=raster(q,tt,None,w,h);hit=(id>=0)&~done
        if g: hit&=~own
        S=(vx.reshape(-1,3)[tt[np.maximum(id,0)]]*bc[...,None]).sum(2);a_=cv2.remap(m.astype(np.float32),f32(S[...,0]),f32(S[...,1]),1)*hit;c_=cv2.remap(new.astype(np.float32),f32(S[...,0]),f32(S[...,1]),1)
        out=out*(1-a_[...,None])+c_*a_[...,None];done|=hit
    f.tx=np.clip(out,0,255).round().astype(np.uint8);f.own=(own,vis,T);return f
def gutter(f,r=14):
    """the empty space between patches takes the colour of the nearest patch, so no thin light lines show along the seams"""
    h,w=f.tx.shape[:2];X=np.stack([f.UV[:,0]*w-.5,f.UV[:,1]*h-.5,np.zeros(len(f.UV))],1);T=f.T;A3=X[T];ar=(A3[:,1,0]-A3[:,0,0])*(A3[:,2,1]-A3[:,0,1])-(A3[:,1,1]-A3[:,0,1])*(A3[:,2,0]-A3[:,0,0]);T=T.copy();T[ar<0]=T[ar<0][:,::-1]
    full=raster(X,T,None,w,h)[0]>=0;m=cv2.erode(full.astype(np.uint8),np.ones((3,3)))>0 if getattr(f,'crisp',0) else full;d,l=cv2.distanceTransformWithLabels((~m).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.nonzero(m);n=np.zeros(l.max()+1,int);n[l[ys,xs]]=np.arange(len(ys));t=((~full)&(d<r))|((~m)&(d<3.2)&bool(getattr(f,'crisp',0)));k=n[l[t]];f.tx[t]=f.tx[ys[k],xs[k]];return f
def plain(f,m,rough=.92,metal=0.):
    """old bumps and shine taken out of the side pictures wherever m says"""
    f.side=getattr(f,'side',{})
    for kind,c in(('normalTexture',(255,128,128)),('metallicRoughnessTexture',(metal*255,rough*255,255))):
        t=f.side.get(kind);t=tex(f.g,f.b,f.d['m'],kind) if t is None else t
        if t is None: continue
        h,w=t.shape[:2];X=np.stack([f.UV[:,0]*w-.5,f.UV[:,1]*h-.5,np.zeros(len(f.UV))],1);vis=np.where(behind(f,m))[0];T=f.T[vis];A3=X[T];ar=(A3[:,1,0]-A3[:,0,0])*(A3[:,2,1]-A3[:,0,1])-(A3[:,1,1]-A3[:,0,1])*(A3[:,2,0]-A3[:,0,0]);T=T.copy();T[ar<0]=T[ar<0][:,::-1]
        id,bc,_=raster(X,T,None,w,h);S=interp(f.V,T,id,bc);a=cv2.remap(m.astype(np.float32),f32(S[...,0]),f32(S[...,1]),1)*(id>=0);a=np.maximum(a,cv2.dilate(a,np.ones((3,3)))*(id<0));f.side[kind]=np.clip(t*(1-a[...,None])+np.array(c,np.float32)*a[...,None],0,255).round().astype(np.uint8)
    return f
def calm(f,p,s=9,soft=6,depth=70):
    """the stepped, blocky surface inside outline p becomes one gentle surface"""
    m=pmask(p,soft);hit=(f.id>=0).astype(np.float32);z=np.where(f.id>=0,f.z,0);S=G(z*hit,s)/np.maximum(G(hit,s),1e-3)
    vis=np.zeros(len(f.V),bool);vis[f.T[np.unique(f.id[(m>.02)&(f.id>=0)])]]=True
    x=np.clip(f.V[:,0].round().astype(int),0,SZ-1);y=np.clip(f.V[:,1].round().astype(int),0,SZ-1);_,w=np.unique(np.round(f.P*2e4).astype(np.int64),axis=0,return_inverse=True);w=w.ravel();vw=np.zeros(w.max()+1,bool);vw[w[vis]]=True
    k=m[y,x]*vw[w]*(np.abs(S[y,x]-f.V[:,2])<depth);dz=(S[y,x]-f.V[:,2])*k;R=rot(A[f.i][0]);f.V[:,2]+=dz;f.P=f.P+np.outer(dz/PX,np.array([0,0,1.])@R)
    gx=cv2.Sobel(S,cv2.CV_32F,1,0)/8;gy=cv2.Sobel(S,cv2.CV_32F,0,1)/8;n=np.stack([-gx[y,x],gy[y,x],np.ones(len(x))],1);n/=np.linalg.norm(n,axis=1)[:,None];n=n@R;N=f.d['N'];N=N*(1-k[:,None])+n*k[:,None];f.d['N']=N/np.maximum(np.linalg.norm(N,axis=1),1e-6)[:,None];f.moved=True;return f
def firm(f,p,y0=760,y1=850):
    """every bit of the face inside outline p rides on the head alone, so slivers tied to the neck or shoulders cannot slide out of place when he moves"""
    h=[n for n,j in enumerate(f.jn) if j.lower().split(':')[-1].strip('_') in('head',)];h=h[0]
    m=pmask(p,10);z=np.where(f.id>=0,f.z,-1e9);x=np.clip(f.V[:,0].round().astype(int),0,SZ-1);y=np.clip(f.V[:,1].round().astype(int),0,SZ-1)
    k=m[y,x]*(1-sm(y0,y1,f.V[:,1]))*(np.abs(f.V[:,2]-z[y,x])<170);J=f.d['J'].copy();Wt=f.d['W']/np.maximum(f.d['W'].sum(1,keepdims=True),1e-9);n=np.arange(len(k));off=1-np.where(J==h,Wt,0).sum(1);c=int(((off>.02)&(k>.3)).sum())
    has=(J==h)&(Wt>0);slot=np.where(has.any(1),has.argmax(1),Wt.argmin(1));Wt=Wt*(1-k[:,None]);new=~has.any(1)&(k>0);Wt[new,slot[new]]=0;J[new,slot[new]]=h;Wt[n,slot]+=k;f.d['J']=J;f.d['W']=Wt/Wt.sum(1,keepdims=True);f.firmed=True;print(f.i,'re-tied to the head:',c);return f
def press(f,p,s=16,reach=48,soft=6,loose=None):
    """little raised boxes, pits and steps inside outline p are pressed flat onto the skin around them (every point, hidden ones too). loose: points inside this outline whose piece floats free of the face are taken away"""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as ccs
    if loose is not None:
        _,wv=np.unique(np.round(f.P*2e4).astype(int),axis=0,return_inverse=True);wv=wv.ravel();q=wv[f.T];_,lb=ccs(coo_matrix((np.ones(2*len(q)),(np.r_[q[:,0],q[:,1]],np.r_[q[:,1],q[:,2]])),(wv.max()+1,)*2),False);lt=lb[q[:,0]];sz=np.bincount(lt,minlength=lb.max()+1)
        c=f.V[f.T].mean(1);x,y=[np.clip(c[:,k].astype(int),0,SZ-1) for k in(0,1)];h=(pmask(loose,0)[y,x]>.5)&(c[:,2]>200)&(sz[lt]<90)
        for q_ in np.unique(lt[h]):
            if (h&(lt==q_)).sum()>.6*sz[q_]:f.keep&=lt!=q_;print(f.i,'loose piece taken away,',sz[q_],'triangles')
    f.flat();z=np.where(f.id>=0,f.z,0).astype(np.float32);hit=(f.id>=0).astype(np.float32);med=cv2.medianBlur(z,5);S=G(med*hit,s)/np.maximum(G(hit,s),1e-3);m=pmask(p,soft)
    x,y=[np.clip(f.V[:,k].round().astype(int),0,SZ-1) for k in(0,1)];used=np.zeros(len(f.V),bool);used[f.T[f.keep]]=True;dz=S[y,x]-f.V[:,2];k=m[y,x]*(np.abs(dz)<reach)*used;d=dz*k;R=rot(A[f.i][0]);f.V[:,2]+=d;f.P=f.P+np.outer(d/PX,np.array([0,0,1.])@R)
    gx=cv2.Sobel(S,cv2.CV_32F,1,0)/8;gy=cv2.Sobel(S,cv2.CV_32F,0,1)/8;n=np.stack([-gx[y,x],gy[y,x],np.ones(len(x))],1);n/=np.linalg.norm(n,axis=1)[:,None];N=f.d['N']*(1-k[:,None])+(n@R)*k[:,None];f.d['N']=N/np.maximum(np.linalg.norm(N,axis=1),1e-6)[:,None];f.moved=True;q=f.V[f.T];ar=np.abs((q[:,1,0]-q[:,0,0])*(q[:,2,1]-q[:,0,1])-(q[:,1,1]-q[:,0,1])*(q[:,2,0]-q[:,0,0]));f.keep&=~((k[f.T].min(1)>.5)&(ar<20));f.flat();print(f.i,'pressed',int((np.abs(d)>2).sum()),'points');return f
def light(f,m):
    """small bits of the face that were turned away from the light (inside out, or with a stray surface direction) are turned back, so they shade like the skin beside them"""
    vis=behind(f,m);c=f.V[f.T].mean(1);x=np.clip(c[:,0].astype(int),0,SZ-1);y=np.clip(c[:,1].astype(int),0,SZ-1);q=f.V[f.T];nn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);nz=np.abs(nn[:,2])/np.maximum(np.linalg.norm(nn,axis=1),1e-9);t=vis&(m[y,x]>.35)&(np.abs(c[:,2]-f.z[y,x])<60)&(nz>.42)
    ar=(q[:,1,0]-q[:,0,0])*(q[:,2,1]-q[:,0,1])-(q[:,1,1]-q[:,0,1])*(q[:,2,0]-q[:,0,0]);b=t&(ar>0);f.T[b]=f.T[b][:,::-1];f.turned=True
    hit=((f.id>=0)&(m>.35)).astype(np.float32);z=np.where(f.id>=0,f.z,0);S=G(z*hit,9)/np.maximum(G(hit,9),1e-3);R=rot(A[f.i][0]);v=np.unique(f.T[t]);X=np.clip(f.V[v,0].round().astype(int),0,SZ-1);Y=np.clip(f.V[v,1].round().astype(int),0,SZ-1)
    gx=cv2.Sobel(S,cv2.CV_32F,1,0)/8;gy=cv2.Sobel(S,cv2.CV_32F,0,1)/8;n=np.stack([-gx[Y,X],gy[Y,X],np.ones(len(v))],1);n/=np.linalg.norm(n,axis=1)[:,None];n=n@R;N=f.d['N'][v];d=(N*n).sum(1);k=(m[Y,X]*(1-sm(.70,.88,d)))[:,None];N=N*(1-k)+n*k;f.d['N'][v]=N/np.maximum(np.linalg.norm(N,axis=1),1e-6)[:,None];f.moved=True
    print(f.i,'turned',int(b.sum()),'relit',int((k>.3).sum()));return f
import struct
def save(f,out):
    g,b,d=f.g,bytearray(f.b),f.d
    def bv(x):
        while len(b)%4:b.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(x)));b.extend(x);return len(g['bufferViews'])-1
    if not f.keep.all() or getattr(f,'turned',0):
        x=np.ascontiguousarray(f.T[f.keep].reshape(-1),'<u4');g['accessors'].append(dict(bufferView=bv(x.tobytes()),componentType=5125,count=len(x),type='SCALAR'));d['p']['indices']=len(g['accessors'])-1
    if getattr(f,'moved',0):
        at=d['p']['attributes']=dict(d['p']['attributes']);nd=[n for n in g['nodes'] if 'mesh' in n and any(p is d['p'] for p in g['meshes'][n['mesh']]['primitives'])][0]
        for k,v in(('POSITION',(f.P-np.array(nd.get('translation',[0,0,0])))/np.array(nd.get('scale',[1,1,1]))),('NORMAL',d['N'])):
            v=np.ascontiguousarray(v,'<f4');g['accessors'].append(dict(bufferView=bv(v.tobytes()),componentType=5126,count=len(v),type='VEC3',min=v.min(0).tolist(),max=v.max(0).tolist()));at[k]=len(g['accessors'])-1
    if getattr(f,'firmed',0):
        at=d['p']['attributes']=dict(d['p']['attributes'])
        for k,v,ct in(('JOINTS_0',d['J'],'<u2'),('WEIGHTS_0',d['W'],'<f4')):
            v=np.ascontiguousarray(v,ct);g['accessors'].append(dict(bufferView=bv(v.tobytes()),componentType=5123 if ct=='<u2' else 5126,count=len(v),type='VEC4'));at[k]=len(g['accessors'])-1
    bt=g['textures'][d['m']['pbrMetallicRoughness']['baseColorTexture']['index']];bt.pop('extensions',None);g['images'].append(dict(bufferView=bv(cv2.imencode('.jpg',f.tx,[1,95])[1].tobytes()),mimeType='image/jpeg'));bt['source']=len(g['images'])-1
    for kind,t in getattr(f,'side',{}).items():
        r=d['m'].get(kind) or d['m']['pbrMetallicRoughness'].get(kind);q=dict(g['textures'][r['index']]);q.pop('extensions',None);g['images'].append(dict(bufferView=bv(cv2.imencode('.jpg',t,[1,95])[1].tobytes()),mimeType='image/jpeg'));q['source']=len(g['images'])-1;g['textures'].append(q);r['index']=len(g['textures'])-1
    while len(b)%4:b.append(0)
    g['buffers'][0]={'byteLength':len(b)};js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b));f.b=bytes(b)
class Work(F):
    """one face being cleaned: start from the picture as it is, change only what is asked"""
    def __init__(s,i):
        super().__init__(i);s.old=s.flat();s.M=np.zeros((SZ,SZ),np.float32);s.pl=np.zeros((SZ,SZ),np.float32);s.im=None;s.face=None;s.un=[];s.feat=np.zeros((SZ,SZ),np.float32)
    def drop(s,p,thr=6,n=3):
        """loose scraps inside outline p: only what stands clearly in front of the face around it is lifted off"""
        m=pmask(p,0)>.5;ring=(cv2.dilate(m.astype(np.uint8),np.ones((41,41)))>0)&~m&(s.id>=0);o=s.old.astype(int);ring&=(o[...,2]-o[...,0]>30)&(o[...,2]>95);y,x=np.where(ring);z=s.z[ring];tot=0
        A_=np.c_[np.ones(len(x)),(x-600)/100,(y-600)/100,((x-600)/100)**2,((y-600)/100)**2,(x-600)*(y-600)/1e4];w=np.ones(len(x))
        for _ in range(8): q=np.linalg.lstsq(A_*w[:,None],z*w,rcond=None)[0];e=z-A_@q;w=np.sqrt(1/(1+(np.maximum(e,0)/4)**2+(np.minimum(e,0)/12)**2))
        for _ in range(n):
            v=np.unique(s.id[m&(s.id>=0)]);c=s.V[s.T[v]].mean(1);X,Y=(c[:,0]-600)/100,(c[:,1]-600)/100;b=np.c_[np.ones(len(X)),X,Y,X*X,Y*Y,X*Y]@q;k=(c[:,2]-b>thr)&(m[np.clip(c[:,1].astype(int),0,SZ-1),np.clip(c[:,0].astype(int),0,SZ-1)])
            if not k.any():break
            s.keep[v[k]]=False;tot+=k.sum();s.flat()
        print(s.i,'lifted',tot);return tot
    def go(s):
        for p in getattr(s,'cp0',[]): calm(s,p,s=10)
        s.flat();s.cp=[];s.im=s.flat().astype(np.float32);s.o0=s.im.copy()
    def sk(s,p,q=16,soft=4,ref=None): m=pmask(p,soft)*(s.id>=0);s.im=fill(s.im,m,ref=ref,s=q);s.M=np.maximum(s.M,sm(0,.12,m))
    def spot(s,p,thr=11,soft=4,q=14,grow=7,light=True):
        """only what is not skin inside p"""
        m=pmask(p,soft)*(s.id>=0);b=fill(s.im,pmask(p,0),s=q);d=(b-s.im)@np.array([.15,.5,.35]);d=np.maximum(d,-d*.8 if light else 0)
        k=G(cv2.dilate((d>thr).astype(np.float32),cv2.getStructuringElement(2,(grow,grow))),2)*m;k=np.clip(k*1.3,0,1);s.im=s.im*(1-k[...,None])+fill(s.im,np.maximum(k,(d>thr)*m),s=q)*k[...,None];s.M=np.maximum(s.M,sm(0,.1,k));s.pl=np.maximum(s.pl,m)
    def lines(s,p,skip=()):
        """hairline cracks and orange flecks where pieces of the old picture met"""
        m=pmask(p,10)*(s.id>=0)
        for x in skip:m=m*(1-pmask(x,5))
        u=s.im.clip(0,255).astype(np.uint8);md=G(np.stack([cv2.medianBlur(u[...,k],19) for k in range(3)],-1),2);d=np.abs(s.im-md).max(-1);skn=(md[...,2]-md[...,0]>25)
        k=((d>4)&(d<38)&skn).astype(np.float32);k=np.clip(G(cv2.dilate(k,np.ones((3,3))),1.2)*1.4,0,1)*m;s.im=s.im*(1-k[...,None])+md*k[...,None];s.M=np.maximum(s.M,sm(0,.15,k))
    def ey(s,a,b,up,dn,ix,iy,r,col,female=False,clear=None,crease=14,peak=.48,big=None,**kw):
        """a, b: inner and outer corner; up, dn: how far the lids open; ix, iy: iris centre"""
        if big: up,dn=up*big[0],dn*big[1];r=np.linalg.norm(np.array(b)-a)*big[2]
        a,b=np.array(a,float),np.array(b,float);P=lambda t,h:tuple(a+(b-a)*t+np.array([0,h]));L_=lambda k,d:[tuple(a),P(.22,-k*.70+d),P(peak,-k+d),P(.78,-k*.72+d),tuple(b)]
        U,D=L_(up,0),[tuple(a),P(.28,dn*.8),P(.58,dn),P(.84,dn*.62),tuple(b)];w=np.linalg.norm(b-a);c=(a+b)/2
        pc=clear or [tuple(c+np.array([np.cos(t)*w*.62,np.sin(t)*(up+crease*.9 if np.sin(t)<0 else dn+24)])) for t in np.linspace(0,2*np.pi,24)[:-1]]
        s.sk(pc,q=14,soft=4);o=dict(white=(132,160,190),lash=11 if female else 10,dark=(6,10,24) if female else (6,12,28),skin=(.68,.75,.84),low=4.);o.update(kw)
        cr=[P(.10,-up*.55-crease*.75),P(.32,-up*.92-crease),P(.62,-up*.95-crease),P(.95,-up*.3-crease*.8)]
        if big:
            t=(ix-a[0])/(b[0]-a[0]);bot=(a+(b-a)*t)[1]+dn*np.interp(t,[0,.28,.58,.84,1],[0,.8,1,.62,0]);kk={k:v for k,v in kw.items()}
            s.im=toon(s.im,U,D,(ix,bot-r*1.08*.90),r,col,crease=cr if crease else None,**kk)
        else: s.im=eye(s.im,U,D,(ix,iy),r,col,crease=cr if crease else None,**o)
        if female:
            v=(b-a)/w;tip=b+v*w*.13+np.array([0,-w*.10]);s.im=over(s.im,mask(ribbon(curve([P(.80,-up*.66),tuple(b+np.array([0,-2.])),tuple(tip)]),[4,8,1]),1.)*.95,o['dark'])
        m=pmask(pc,6);g=pmask([tuple(c+np.array([np.cos(t)*w*.80,np.sin(t)*(up+crease+16)])) for t in np.linspace(0,2*np.pi,24)[:-1]],4);s.M=np.maximum(s.M,np.maximum(m,g));s.pl=np.maximum(s.pl,m);s.cp.append(pc)
    def lipline(s,p,w=(2,4,4,2),col=(52,58,104),a=.8,low=None,lowk=(.80,.80,.92)):
        s.im=over(s.im,mask(ribbon(curve(p),list(w)),1.1)*a,col)
        if low is not None:s.im=mult(s.im,mask(ribbon(curve(low),[2,12,12,2]),4)*.7,lowk)
        q=np.array(p+(low or []));x0,y0=q.min(0)-14;x1,y1=q.max(0)+14;s.M=np.maximum(s.M,pmask([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],5));s.pl=np.maximum(s.pl,pmask([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],6));s.cp.append([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
    def done(s,up=None):
        if s.face is not None:
            # the whole face front: one flat coat, so slivers hidden between pieces take the skin seen beside them
            o=G(s.im,2);sk=((o[...,2]>90)&(o[...,2]-o[...,0]>28)).astype(np.float32);sk=cv2.erode(sk,np.ones((7,7)));z=np.where(s.id>=0,s.z,-1e9).astype(np.float32);flat=(cv2.dilate(z,np.ones((9,9)))-cv2.erode(z,np.ones((9,9)))<26).astype(np.float32)
            fm=pmask(s.face,10);s.M=np.maximum(s.M,G(sk*flat,2)*fm*(s.id>=0));s.pl=np.maximum(s.pl,G(sk,3)*fm)
        s.M=s.M*(s.id>=0);new=s.im.clip(0,255);s.new=s.o0*(1-s.M[...,None])+new*s.M[...,None]
        s.pl=np.maximum(s.pl,np.clip(G(cv2.dilate((s.M>.25).astype(np.float32),np.ones((15,15))),5),0,1)*(s.id>=0));plain(s,s.pl)
        bake(s,new,s.M,up or (2 if s.tx.shape[0]<=2048 else 1));gutter(s);s.after=s.flat()
        for p in s.un:                                                             # skin under loose strands of hair, seen from the side
            k0=s.keep.copy();s.drop(p,thr=10,n=5);o=s.flat().astype(np.float32);m=pmask(p,3)*(s.id>=0);sk=((o[...,2]>120)&(o[...,2]-o[...,0]>50)).astype(np.float32)
            n=fill(o,m,ref=G(sk,1)*(1-pmask(p,0)*(sk<.5)),s=22);bake(s,n,m,1);plain(s,m);light(s,m);s.keep=k0;s.flat()
        light(s,s.M);firm(s,s.face or [(400,240),(780,240),(850,420),(850,620),(760,820),(600,900),(440,820),(350,620),(350,420)]);save(s,'/home/claude/w/ch/%s.clean.glb'%s.i);return s
if __name__=='__main__':
    i=sys.argv[1];f=F(i);o=f.flat();c=f.V[f.T].mean(1);r=[]
    for k in np.unique(f.l):
        m=f.l==k;q=c[m].mean(0)
        if f.n[k]<400 and 250<q[0]<950 and 220<q[1]<900:
            vis=np.isin(f.id,np.where(m)[0]).sum()
            if vis>60:r.append((int(k),int(f.n[k]),q.round().astype(int).tolist(),int(vis)))
    r.sort(key=lambda x:-x[3]);print(len(r));[print(x) for x in r[:40]]
    im=o.copy();rng=np.random.RandomState(3)
    for k,n,q,v in r:
        m=np.isin(f.id,np.where(f.l==k)[0]);im[m]=(im[m]*.35+rng.randint(60,255,3)*.65)
    for k,n,q,v in r[:40]:cv2.putText(im,str(k),(q[0]-10,q[1]),0,.45,(0,0,0),3);cv2.putText(im,str(k),(q[0]-10,q[1]),0,.45,(255,255,255),1)
    cv2.imwrite(f'fc/cp_{i}.png',im[200:950,250:950])

def veil(i,path,pic,polys,lift=2.2,skip=None,under=None):
    """a smooth thin piece of skin laid over a torn or stepped spot, carrying the finished picture; its rim fades out into the face so no edge shows"""
    shutil_=__import__('shutil');shutil_.copy(path,f'ch/zv{i}.raw.glb');A['zv'+i]=A[i];g,b,D,jn=load('zv'+i);b=bytearray(b);d=D[0];f=F('zv'+i);f.flat();R=rot(A[i][0]);cc=np.array(A[i][1:]);hd=[n for n,j in enumerate(jn) if j.lower().split(':')[-1].strip('_')=='head'][0]
    z=np.where(f.id>=0,f.z,0).astype(np.float32);hit=(f.id>=0).astype(np.float32)
    if skip is not None:                                                       # hair lying over the face is left out: the skin carries on underneath it
        hz_=hit*(1-np.where(np.arange(SZ)[None]<600,cv2.dilate(skip.astype(np.float32),np.ones((19,19))),skip));hit=hit*(1-skip);w_=G(np.dstack([pic]*1).astype(np.float32)*hit[...,None],10)/np.maximum(G(hit,10),1e-3)[...,None];w2=G(pic.astype(np.float32)*hit[...,None],40)/np.maximum(G(hit,40),1e-3)[...,None];k=np.clip(G(hit,10)/.15,0,1)[...,None];fillp=w_*k+w2*(1-k) if under is None else under;sk_=G(cv2.dilate(skip.astype(np.float32),np.ones((5,5))),1.5)[...,None];pic=pic*(1-sk_)+fillp*sk_
        hit=hz_;z=z*hit                                                       # depth is read well clear of the hair, so the piece never climbs onto it
    S=G(z*hit,5)/np.maximum(G(hit,5),1e-3);wide=G(z*hit,28)/np.maximum(G(hit,28),1e-3);kk=np.clip(G(hit,5)/.3,0,1);S=S*kk+wide*(1-kk);z=np.where(hit>0,z,S).astype(np.float32);Vs=[];Ns=[];Us=[];Ts=[];As=[];o=0;big=skip is not None;deep=np.ones((SZ,SZ),np.float32)
    if big:deep=1-sm(6,26,cv2.distanceTransform((skip>.5).astype(np.uint8),2,5))   # only a little way in under the hair
    bx=(240,200,960,1000);tw=1440
    for p in polys:
        p=np.array(p,float);x0,y0=p.min(0)-14;x1,y1=p.max(0)+14;gx,gy=np.meshgrid(np.arange(x0,x1+4,4.),np.arange(y0,y1+4,4.));m=pmask([tuple(q) for q in p],11 if big else 5)*deep;at=lambda I:cv2.remap(I.astype(np.float32),f32(gx),f32(gy),1)
        top=cv2.dilate(z,np.ones((7,7)));sm_=G(np.minimum(np.maximum(S,top),S+7),4);zz=at(S)*(1-at(m))+at(sm_)*at(m)+lift*(np.maximum(at(m),.55) if big else at(m))-(6*(1-sm(0,.12,at(m))) if big else 9*(1-sm(.25,.75,at(m))));gX=cv2.Sobel(G(S,6),cv2.CV_32F,1,0)/8;gY=cv2.Sobel(G(S,6),cv2.CV_32F,0,1)/8;n=np.stack([-at(gX),at(gY),np.ones_like(gx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
        h,w=gx.shape;I=np.arange(h*w).reshape(h,w);a_,b_,c_,e_=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,:-1].ravel(),I[1:,1:].ravel();t=np.concatenate([np.c_[a_,c_,b_],np.c_[b_,c_,e_]]);t=t[(at(m).ravel()[t]>.05).any(1)]
        Vs.append(np.stack([gx,gy,zz],-1).reshape(-1,3));Ns.append(n.reshape(-1,3));Us.append(np.stack([(gx-bx[0])/(bx[2]-bx[0]),(gy-bx[1])/(bx[3]-bx[1])],-1).reshape(-1,2));Ts.append(t+o);As.append(sm(.1,.85,at(m)).ravel());o+=h*w
    V=np.concatenate(Vs);N=np.concatenate(Ns);U=np.concatenate(Us);T=np.concatenate(Ts);u=np.unique(T);mp=np.full(len(V),-1);mp[u]=np.arange(len(u));T=mp[T];V,N,U=V[u],N[u],U[u];AL=np.concatenate(As)[u];nd=d['node'];P=(np.c_[(V[:,0]-SZ/2)/PX,(SZ/2-V[:,1])/PX,V[:,2]/PX]@R+cc-np.array(nd.get('translation',[0,0,0])))/np.array(nd.get('scale',[1,1,1]))
    def bv(q):
        while len(b)%4:b.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(q)));b.extend(q);return len(g['bufferViews'])-1
    def acc(q,ct,ty,mm=False):
        q=np.ascontiguousarray(q,ct);e=dict(bufferView=bv(q.tobytes()),componentType={'<f4':5126,'<u2':5123,'<u4':5125}[ct],count=len(q),type=ty)
        if mm:e['min'],e['max']=q.min(0).tolist(),q.max(0).tolist()
        g['accessors'].append(e);return len(g['accessors'])-1
    if big:                                                                    # the old broken skin draws back a little under it, so no bit of it pokes through when the face moves
        mm=np.max([pmask([tuple(q) for q in p],11) for p in polys],0)*(1-cv2.dilate(skip.astype(np.float32),np.ones((9,9))));x_,y_=[np.clip(f.V[:,k].round().astype(int),0,SZ-1) for k in(0,1)];dz=f.V[:,2]-S[y_,x_];k_=sm(.80,.99,mm[y_,x_])*(np.abs(dz)<40);dn=-(13+np.maximum(dz,0)*.6)*k_;Pn=f.P+np.outer(dn/PX,np.array([0,0,1.])@R)
        d['p']['attributes']=dict(d['p']['attributes'],POSITION=acc((Pn-np.array(nd.get('translation',[0,0,0])))/np.array(nd.get('scale',[1,1,1])),'<f4','VEC3',True))
    im=cv2.resize(pic[bx[1]:bx[3],bx[0]:bx[2]].clip(0,255).astype(np.uint8),(tw,tw*(bx[3]-bx[1])//(bx[2]-bx[0])),interpolation=cv2.INTER_CUBIC);g['images'].append(dict(bufferView=bv(cv2.imencode('.jpg',im,[1,94])[1].tobytes()),mimeType='image/jpeg'))
    bt=dict(g['textures'][d['m']['pbrMetallicRoughness']['baseColorTexture']['index']]);bt.pop('extensions',None);bt['source']=len(g['images'])-1;g['textures'].append(bt);g['materials'].append(dict(name='Face_Smooth',pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(g['textures'])-1),metallicFactor=0,roughnessFactor=.92),**(dict(alphaMode='BLEND') if big else {})))
    J=np.zeros((len(V),4),int);J[:,0]=hd;W=np.zeros((len(V),4));W[:,0]=1
    g['meshes'][nd['mesh']]['primitives'].append(dict(attributes=dict(POSITION=acc(P,'<f4','VEC3',True),NORMAL=acc(N@R,'<f4','VEC3'),TEXCOORD_0=acc(U,'<f4','VEC2'),JOINTS_0=acc(J,'<u2','VEC4'),WEIGHTS_0=acc(W,'<f4','VEC4'),**(dict(COLOR_0=acc(np.c_[np.ones((len(V),3)),AL],'<f4','VEC4')) if big else {})),indices=acc(T.reshape(-1),'<u4','SCALAR'),material=len(g['materials'])-1))
    while len(b)%4:b.append(0)
    g['buffers'][0]={'byteLength':len(b)};js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b));print(i,'smooth piece laid,',len(T),'triangles')
