"""Shape keys for a fighter's face: python3 fc/expr.py <id> <in.glb> <out.glb>
Neutral is the face at rest. Keys: Happy, Excited, Hurt, Defeated, Shocked, Triumphant.
The skin, brows and lids slide over the head; an open mouth and a clenched-teeth mouth are tucked shut in the middle of the lips and grow when a key needs them."""
import sys;sys.path.insert(0,'/home/claude/w/fc')
from clean import *
import shutil
KEYS=['Happy','Excited','Hurt','Defeated','Shocked','Triumphant']
# u, l: how far the upper and lower lid close (minus = open wider), [right eye, left eye]; brow: inner, middle, outer (minus = up), per side
# corner: mouth corners (out, up); sq: the painted mouth pressed thin; wx: its width; jaw: chin drop; mouth: (which, width, height, curve, shape)
E0=dict(
 Happy=dict(u=[.12,.12],l=[.34,.34],brow=[[-.30,-.42,-.25]]*2,corner=(.10,.42),sq=1.,wx=1.,jaw=.25,mouth=('open',1.02,.34,.20,'smile')),
 Excited=dict(u=[-.26,-.26],l=[-.06,-.06],brow=[[-.55,-.80,-.55]]*2,corner=(.10,.40),sq=1.,wx=1.,jaw=.75,mouth=('open',1.05,.58,.18,'smile')),
 Hurt=dict(u=[.62,.36],l=[.36,.26],brow=[[.42,.10,-.12],[.34,.02,-.20]],corner=(.02,-.28),sq=.7,wx=.95,jaw=.10,mouth=('teeth',.92,.27,-.10,'box')),
 Defeated=dict(u=[.46,.46],l=[.02,.02],brow=[[-.62,-.10,.42]]*2,corner=(-.12,-.62),sq=.30,wx=.86,jaw=-.05,mouth=None),
 Shocked=dict(u=[-.42,-.42],l=[-.22,-.22],brow=[[-.80,-1.0,-.75]]*2,corner=(-.3,0.),sq=.45,wx=.66,jaw=1.0,mouth=('open',.52,.60,0.,'oval')),
 Triumphant=dict(u=[.26,.10],l=[.24,.18],brow=[[.16,.06,-.05],[-.45,-.95,-.65]],corner=(.12,.52),sq=1.,wx=1.,jaw=.10,mouth=('teeth',1.04,.27,.24,'smile')))
# small differences: Ethan's painted grin has to come down further; Malik's and Evan's eyes open a little less
import copy
MINE={'coworker':dict(Defeated=dict(corner=(-.12,-1.75),sq=.18,wx=.80),Shocked=dict(corner=(-.5,-1.3),sq=.25,wx=.55,mouth=('open',.62,.62,0.,'oval')))}
MINE['mia']=dict(Excited=dict(jaw=0.),Shocked=dict(jaw=0.),Happy=dict(jaw=0.),Defeated=dict(corner=(-.06,-.36),sq=.55))
for w_ in('camila_reyes','ivy_mercer'): MINE[w_]=dict(Defeated=dict(corner=(-.06,-.34),sq=.62,wx=.92))
for w_ in('amy','amy_dressup','amy_everyday'): MINE[w_]=dict(Happy=dict(u=[.0,.0],l=[.30,.30],brow=[[-.55,-.50,-.25]]*2),Triumphant=dict(u=[.12,-.02],l=[.22,.16],brow=[[-.05,-.05,-.05],[-.60,-.95,-.60]]),Defeated=dict(u=[.36,.36]))
for w_ in('malik','normal_fake'): MINE[w_]=dict(Shocked=dict(u=[-.24,-.24],l=[-.12,-.12]),Excited=dict(u=[-.16,-.16],l=[-.04,-.04]))
def marks(i):
    if i=='mia':
        X=595.;e=lambda s:dict(a=(X+s*82,612),b=(X+s*250,564),t=(X+s*158,553),lo=(X+s*170,633),br=[(X+s*76,480),(X+s*150,456),(X+s*226,470)])
        return dict(eyes=[e(-1),e(1)],m=[(X-70,789),(X+70,789)],mc=(X,803),lip=(774,839),chin=(X,925))
    L=np.array(json.load(open('fc/marks.json'))[i]);p=lambda k:tuple(L[k])
    if 'amy' in i:                                                        # her eyes are bigger than the finder believes
        if i=='goddess_amy':ey=[dict(a=(512,776),b=(330,700),t=(425,700),lo=(415,790),br=[(534,652),(437,593),(346,636)]),dict(a=(694,776),b=(854,700),t=(756,700),lo=(766,790),br=[(672,652),(769,593),(860,636)])]
        else:ey=[dict(a=(512,792),b=(320,730),t=(405,690),lo=(400,802),br=[(512,626),(424,574),(336,587)]),dict(a=(694,782),b=(880,724),t=(782,688),lo=(792,802),br=[(672,613),(766,554),(887,603)])]
        return dict(eyes=ey,m=[p(61),p(291)],mc=tuple((L[13]+L[14])/2),lip=(L[0][1],L[17][1]),chin=p(152))
    ey=[dict(a=p(133),b=p(33),t=p(159),lo=p(145),br=[p(107),p(105),p(70)]),dict(a=p(362),b=p(263),t=p(386),lo=p(374),br=[p(336),p(334),p(300)])]
    if i=='body_bag':ey[0]=dict(ey[1],**{k:(1236-ey[1][k][0],ey[1][k][1]-6) for k in('a','b','t','lo')},br=[(1236-x,y-4) for x,y in ey[1]['br']])
    return dict(eyes=ey,m=[p(61),p(291)],mc=tuple((L[13]+L[14])/2),lip=(L[0][1],L[17][1]),chin=p(152))
def mouthpic(lip):
    """left: open mouth, right: clenched teeth. rows run from the upper lip to the lower lip"""
    n=256;yy,xx=np.mgrid[0:n,0:n].astype(np.float32)/n;o=lambda im,m,c:im*(1-m[...,None])+np.array(c,np.float32)*m[...,None];lip=np.array(lip,np.float32);line=lip*.28+np.array([6,6,14])
    a=np.ones((n,n,3),np.float32)*np.array([26,18,58],np.float32);a=o(a,1-sm(.30,.33,yy+.05*(2*xx-1)**2),(196,212,226));a=o(a,(1-sm(.04,.22,yy))*.55,(110,112,146))
    a=o(a,sm(.66,.74,yy+.16*np.abs(2*xx-1)**2*-1),(92,84,196));a=o(a,sm(.80,.92,yy)*.35,(150,140,235))
    b=np.ones((n,n,3),np.float32)*np.array([198,213,226],np.float32);b=o(b,np.exp(-((yy-.52)/.022)**2)*.75,(92,92,122))
    for k in np.linspace(.12,.88,8):b=o(b,np.exp(-((xx-k)/.007)**2)*.38,(140,146,170))
    b=o(b,sm(.32,.5,np.abs(xx-.5))*.55,(70,62,96));r=[]
    for q in(a,b):
        q=o(q,1-sm(.075,.105,yy),line);q=o(q,sm(.855,.88,yy),line);q=o(q,sm(.895,.915,yy),lip);q=o(q,sm(.975,.995,yy)*.6,line);q=o(q,1-sm(.015,.04,np.minimum(xx,1-xx)),line);r.append(q)
    return np.hstack(r).clip(0,255).astype(np.uint8)
def run(i,src,out,gain=1.):
    shutil.copy(src,f'ch/zx{i}.raw.glb');g,b,D,jn=load('zx'+i);b=bytearray(b);R=rot(A[i][0]);cc=np.array(A[i][1:]);hd=[n for n,j in enumerate(jn) if j.lower().split(':')[-1].strip('_')=='head'][0]
    E=copy.deepcopy(E0)
    for k_,v_ in MINE.get(i,{}).items():E[k_].update(v_)
    M=marks(i);W_=abs(M['eyes'][0]['b'][0]-M['eyes'][1]['b'][0]);q_=.1*W_
    V=[view(d['P'],cc,(A[i][0],0,0)) for d in D];hw=[(d['W']*(d['J']==hd)).sum(1)/np.maximum(d['W'].sum(1),1e-9) for d in D]
    # the face's own surface: everything on the head, hair standing in front of it set aside
    off=np.cumsum([0]+[len(v) for v in V]);AV=np.concatenate(V);AT=np.concatenate([d['T']+o for d,o in zip(D,off)]);id_,_,z=raster(AV,AT);z=np.where(id_>=0,z,-1e9).astype(np.float32);low=cv2.erode(np.where(id_>=0,z,1e6).astype(np.float32),np.ones((61,61)));lowb=G(np.clip(low,-400,1200),16)
    h=((id_>=0)&(z<lowb+70)).astype(np.float32);S=G(z*h,7)/np.maximum(G(h,7),1e-3);S2=G(np.where(h>0,z,0),24)/np.maximum(G(h,24),1e-3);kk=np.clip(G(h,7)/.4,0,1);S=(S*kk+S2*(1-kk)).astype(np.float32)
    at=lambda I,x,y:cv2.remap(I,f32(x)[None],f32(y)[None],1,borderMode=cv2.BORDER_REPLICATE)[0]
    mx,my=(M['m'][0][0]+M['m'][1][0])/2,M['mc'][1];mw=np.hypot(*(np.array(M['m'][1])-M['m'][0]));tl=(M['m'][1][1]-M['m'][0][1])/max(M['m'][1][0]-M['m'][0][0],1);tl=np.clip(tl,-.3,.3)
    def field(e,x,y):
        dx,dy=np.zeros_like(x),np.zeros_like(x)
        for s,ey in enumerate(M['eyes']):
            a,bb,t,lo=[np.array(ey[k],float) for k in('a','b','t','lo')];w=np.linalg.norm(bb-a);sl=(bb[1]-a[1])/(bb[0]-a[0]);yc=a[1]+sl*(x-a[0]);r=y-yc;cx=(a[0]+bb[0])/2;wx=np.exp(-(np.abs(x-cx)/(w*.70))**4)
            top=min(t[1]-(a[1]+sl*(t[0]-a[0])),-.10*w)-.05*w;bot=max(lo[1]-(a[1]+sl*(lo[0]-a[0])),.08*w)+.03*w;H=bot-top
            br=np.array(ey['br'],float);o=np.argsort(br[:,0]);by=np.interp(x,br[o,0],br[o,1]);bg=e['brow'][s];bd=np.interp(x,br[o,0],np.array(bg)[o])*q_;gap=max(np.mean(yc_ if False else (a[1]+sl*(br[1,0]-a[0])+top)-br[1,1]),.22*w)
            u,l=e['u'][s],e['l'][s];up=-u if False else u
            sh=np.interp(r,[top-gap*.9,top,bot,bot+H*1.5],[0,up*H,-l*H,0]);dy+=sh*wx
            bx=np.exp(-(np.maximum(np.maximum(br[:,0].min()-x,x-br[:,0].max()),0)/(.16*w))**2);dy+=bd*bx*np.exp(-(np.maximum(np.abs(y-by)-.10*w,0)/(gap*.42))**2)
            if e['u'][s]<0: dx+=(x-cx)*.10*wx*np.exp(-(r/(H*.9))**2)
        # mouth
        X,Y=x-mx,y-(my+tl*(x-mx));c_=e['corner'];ax=np.abs(X)/(mw/2);win=np.exp(-(np.maximum(ax-1,0)/.55)**2)*np.exp(-(np.abs(Y)/(mw*.42))**4)
        dy+=Y*(e['sq']-1)*np.exp(-(np.maximum(ax-1,0)/.4)**2)*np.exp(-(Y/(mw*.24))**4)
        dx+=X*(e['wx']-1)*win;dx+=np.sign(X)*c_[0]*q_*np.clip(ax,0,1)**1.5*win;dy-=c_[1]*q_*np.clip(ax,0,1.15)**2*win
        ch=M['chin'][1];dy+=e['jaw']*q_*.55*sm(my,my+(ch-my)*.7,y)*(1-sm(ch+15,ch+95,y))*np.exp(-(np.abs(x-M['chin'][0])/(W_*.52))**4)
        return dx*gain,dy*gain
    def bv(x):
        while len(b)%4:b.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(x)));b.extend(x);return len(g['bufferViews'])-1
    def acc(x,ct,ty,mm=False):
        x=np.ascontiguousarray(x,ct);e=dict(bufferView=bv(x.tobytes()),componentType={'<f4':5126,'<u2':5123,'<u4':5125}[ct],count=len(x),type=ty)
        if mm:e['min'],e['max']=x.min(0).tolist(),x.max(0).tolist()
        g['accessors'].append(e);return len(g['accessors'])-1
    def tgt(x):
        if 'amy' not in i: return acc(x,'<f4','VEC3',True)
        k=np.where(np.abs(x).max(1)>1e-7)[0]                             # Amy's files are not packed: only the points that move are written down
        if not len(k):k=np.array([0])
        v=np.ascontiguousarray(x,'<f4');g['accessors'].append(dict(componentType=5126,count=len(v),type='VEC3',min=v.min(0).tolist(),max=v.max(0).tolist(),sparse=dict(count=len(k),indices=dict(bufferView=bv(np.ascontiguousarray(k,'<u4').tobytes()),componentType=5125),values=dict(bufferView=bv(v[k].tobytes())))));return len(g['accessors'])-1
    back=lambda dv,d:(np.c_[dv[:,0]/PX,-dv[:,1]/PX,dv[:,2]/PX]@R)/np.array(d['node'].get('scale',[1,1,1]))
    big=0
    for d,v,w in zip(D,V,hw):
        x,y=v[:,0],v[:,1];inb=(x>5)&(x<SZ-5)&(y>5)&(y<SZ-5);sx=at(S,x,y);k=sm(.5,.9,w)*inb*(1-sm(34,60,v[:,2]-sx))*sm(-95,-60,v[:,2]-sx);T=[]
        for n in KEYS:
            dx,dy=field(E[n],x,y);dz=np.clip(at(S,x+dx,y+dy)-sx,-14,14);dv=np.c_[dx,dy,dz]*k[:,None];dv[np.abs(dv).max(1)<.15]=0;big=max(big,np.abs(dv).max());T.append(dict(POSITION=tgt(back(dv,d))))
        d['p']['targets']=T
    # the two mouths
    pic=cv2.imread(f'fc/fl_{i}.png').astype(np.float32);ly=int(np.clip(my+.55*(M['lip'][1]-my),0,SZ-1));lip=np.median(pic[ly-3:ly+4,int(mx)-10:int(mx)+11].reshape(-1,3),0)
    if lip.max()<70 and i!='ivy_mercer' or lip[1]>170: lip=np.array([70,72,140.])
    if i=='mia':lip=np.array([74,88,218.])
    nu,nv=25,11;s=np.linspace(-1,1,nu);t=np.linspace(0,1,nv);SS,TT=np.meshgrid(s,t);d0=D[0];Q0=[];U=[];F_=[];dl={n:[] for n in KEYS}
    ax_=np.abs(SS)
    for kind,(n0,ofs) in enumerate((('open',0.),('teeth',.5))):
        bx,by=mx+SS*mw*.02,my+(TT-.5)*mw*.004;bz=at(S,bx.ravel(),by.ravel())-3;base=np.c_[bx.ravel(),by.ravel(),bz];Q0.append(base);U.append(np.c_[(ofs+(.004+.992*(SS+1)/2)*.5).ravel(),TT.ravel()])
        I=np.arange(nu*nv).reshape(nv,nu)+kind*nu*nv;a,bq,c,dd=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,:-1].ravel(),I[1:,1:].ravel();F_.append(np.r_[np.c_[a,c,bq],np.c_[bq,c,dd]])
        for n in KEYS:
            m=E[n]['mouth']
            if m is None or m[0]!=n0: dl[n].append(np.zeros((nu*nv,3)));continue
            _,wd,ht,cu,sh=m;hw_=wd*mw/2*(1+.05*(n!='Shocked'));hh=ht*mw
            if sh=='smile':yu=-cu*mw*ax_**1.8*.55-.10*hh;yl=yu+hh*(1-ax_**2.4)**.8+.0
            elif sh=='oval':r=np.sqrt(np.clip(1-SS**2,0,1));yu=-.24*hh*r;yl=.76*hh*r
            else:r=np.clip(1-ax_**7,0,1);yu=-.5*hh*r-cu*mw*ax_**2*.6;yl=.5*hh*r-cu*mw*ax_**2*.6
            x=mx+SS*hw_;y=my+tl*(x-mx)+yu+(yl-yu)*TT;fx=x.ravel();fy=y.ravel();fz=at(S,fx,fy)+9+3*(1-ax_.ravel()**2);dl[n].append(np.c_[fx,fy,fz]-base)
    Q0=np.concatenate(Q0);U=np.concatenate(U);F_=np.concatenate(F_);nd=d0['node'];P=(np.c_[(Q0[:,0]-SZ/2)/PX,(SZ/2-Q0[:,1])/PX,Q0[:,2]/PX]@R+cc-np.array(nd.get('translation',[0,0,0])))/np.array(nd.get('scale',[1,1,1]));N=np.tile(np.array([0,.05,1.])@R,(len(P),1));J=np.zeros((len(P),4),int);J[:,0]=hd;Wt=np.zeros((len(P),4));Wt[:,0]=1
    g['images'].append(dict(bufferView=bv(cv2.imencode('.jpg',mouthpic(lip),[1,93])[1].tobytes()),mimeType='image/jpeg'));bt=dict(g['textures'][d0['m']['pbrMetallicRoughness']['baseColorTexture']['index']]);bt.pop('extensions',None);bt['source']=len(g['images'])-1;g['textures'].append(bt)
    g['materials'].append(dict(name='Expression_Mouth',doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(g['textures'])-1),metallicFactor=0,roughnessFactor=.85)))
    new=dict(attributes=dict(POSITION=acc(P,'<f4','VEC3',True),NORMAL=acc(N,'<f4','VEC3'),TEXCOORD_0=acc(U,'<f4','VEC2'),JOINTS_0=acc(J,'<u2','VEC4'),WEIGHTS_0=acc(Wt,'<f4','VEC4')),indices=acc(F_.reshape(-1),'<u4','SCALAR'),material=len(g['materials'])-1,targets=[dict(POSITION=acc(back(np.concatenate(dl[n]),d0),'<f4','VEC3',True)) for n in KEYS])
    if 'amy' in i:                                                        # a mesh of its own, so her body keeps the name and order the closet knows
        g['meshes'].append(dict(name='Expression_Mouth',primitives=[new]));k=[q for q in range(len(g['nodes'])) if g['nodes'][q] is nd][0];q=dict(nd,name='Expression_Mouth',mesh=len(g['meshes'])-1);q.pop('children',None);g['nodes'].append(q);up=[x for x in g['nodes'] if k in x.get('children',[])];(up[0]['children'] if up else g['scenes'][g.get('scene',0)]['nodes']).append(len(g['nodes'])-1)
    else: g['meshes'][nd['mesh']]['primitives'].append(new)
    for m in g['meshes']:
        if any('targets' in p for p in m['primitives']): m['extras']=dict(m.get('extras') or {},targetNames=KEYS);m['weights']=[0.]*len(KEYS)
    while len(b)%4:b.append(0)
    g['buffers'][0]={'byteLength':len(b)};js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b));print(i,'keys done; furthest move',round(float(big)),'px of',round(W_));import os;os.remove(f'ch/zx{i}.raw.glb')
if __name__=='__main__': run(*sys.argv[1:4])
