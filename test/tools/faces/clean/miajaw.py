"""Mia's jaw (Dec 29): the old chin was a six-sided block. This gives her one smooth rounded jaw and chin, from the cheeks round and under to the neck.
python3 fc/miajaw.py : ch/mia.clean.glb -> ch/mia.jaw.glb (run fc/miachin.py first)"""
import sys;sys.path.insert(0,'/home/claude/w/fc')
from clean import *
import shutil
MX=597.;ZA=255.
def main(src='ch/mia.clean.glb',out='ch/mia.jaw.glb'):
    shutil.copy(src,'ch/zxmia.raw.glb');g,b,D,jn=load('zxmia');b=bytearray(b);R=rot(A['mia'][0]);cc=np.array(A['mia'][1:]);hd=[k for k,j in enumerate(jn) if j.lower().split(':')[-1].strip('_')=='head'][0]
    V=[view(d['P'],cc,(A['mia'][0],0,0)) for d in D];d0,d1=D[0],D[1];tx=tex(g,b,d0['m']);T=d0['T'];w4=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]]);cs=sample(tx,np.einsum('kc,tcd->tkd',w4,d0['UV'][T]))[...,::-1].astype(int);skin=((cs[...,0]>120)&(cs[...,0]-cs[...,2]>25)&(cs[...,0]>cs[...,1]*1.12)).mean(1)>.6
    hw=(d0['W']*(d0['J']==hd)).sum(1)/np.maximum(d0['W'].sum(1),1e-9);c=V[0][T].mean(1);pinkear=(cs[...,2].mean(1)>cs[...,1].mean(1)+8);ok=skin&(hw[T].mean(1)>.5)&~pinkear&(np.abs(c[:,0]-MX)<300)
    # her own surface, as distance from an upright line through her head: x is the angle round it, y the height
    AN=1200/(2*np.pi)
    def cyl(v): q=np.arctan2(v[:,0]-MX,v[:,2]-ZA);return np.c_[q*AN+600,v[:,1],np.hypot(v[:,0]-MX,v[:,2]-ZA)]
    ca,cb=cyl(V[0]),cyl(V[1]);ta=T[ok&(np.ptp(ca[T][:,:,0],axis=1)<400)];sh=d1['T'][(np.abs(V[1][d1['T']].mean(1)[:,0]-MX)<215)]
    ia,_,ra=raster(ca,ta);ib,_,rb=raster(cb,sh);rad=np.where(ib>=0,rb,np.where(ia>=0,ra,0)).astype(np.float32);hit=((ib>=0)|(ia>=0)).astype(np.float32)
    rad=G(rad*hit,9)/np.maximum(G(hit,9),1e-3)
    # the new shape: an egg whose tip is the chin. height: middle depth, front depth, half width, back depth
    K=np.array([[690,255,581,296,200],[740,255,584,288,200],[780,255,587,264,170],[815,264,590,222,136],[845,298,592,170,104],[870,340,591,125,80],[892,386,584,82,62],[908,424,571,52,44],[919,455,553,28,27],[926,478,534,13,12],[929,500,505,0,0]],float)
    from scipy.interpolate import PchipInterpolator as PI
    tt=np.r_[np.linspace(700,870,35),870+59*np.sin(np.linspace(0,np.pi/2,20))[1:]];zc,fr,wd,bk=[PI(K[:,0],K[:,k])(tt) for k in(1,2,3,4)]
    na=73;th=np.linspace(-np.pi,np.pi,na);Y=np.repeat(tt[:,None],na,1);TH=np.repeat(th[None],len(tt),0);s,co=np.sin(TH),np.cos(TH);p=2.05;rr=lambda a:np.sign(a)*np.abs(a)**(2/p)
    ex=wd[:,None]*rr(s);ez=zc[:,None]+np.where(co>0,(fr-zc)[:,None],bk[:,None])*rr(co)
    # superellipse angle -> where the old surface is looked up
    ang=np.arctan2(ex,ez-ZA);ro=cv2.remap(rad,f32(ang*AN+600),f32(Y),1,borderMode=cv2.BORDER_REPLICATE);ox,oz=ro*np.sin(ang),ZA+ro*np.cos(ang)
    print('old half width',[(int(y_),int(np.nanmax(np.abs(ox[j]))),int(wd[j])) for j,y_ in enumerate(tt) if j%3==0 and y_<860])
    k=sm(735,800,Y);x=ox*(1-k)+ex*k;z=oz*(1-k)+ez*k
    back=sm(1.85,2.12,np.abs(TH))*(1-sm(845,880,Y));m=1-.16*back-.007*(1-k);x=x*m;z=ZA+(z-ZA)*m                                         # by the ears it slips under her own skin
    x=x*(1-0)+MX;Q=np.stack([x,Y,z],-1)
    use=(np.abs(TH)<2.2)|(Y>845)
    I=np.arange(Y.size).reshape(Y.shape);a_,b_,c_,e_=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,:-1].ravel(),I[1:,1:].ravel();t=np.concatenate([np.c_[a_,c_,b_],np.c_[b_,c_,e_]]);t=t[use.ravel()[t].all(1)]
    W3=np.stack([x,-Y,z],-1);n=np.cross(np.gradient(W3,axis=1),np.gradient(W3,axis=0));n=-n;n[-1]=np.array([0,-1,.25]);n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-9);ctr=np.stack([x-MX,-(Y-800)*.6,z-np.maximum(zc[:,None],300)],-1);n*=np.where((n*ctr).sum(-1,keepdims=True)<0,-1,1)
    n=n*.8+np.array([0,.03,.22]);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    fv=np.cross(W3.reshape(-1,3)[t[:,1]]-W3.reshape(-1,3)[t[:,0]],W3.reshape(-1,3)[t[:,2]]-W3.reshape(-1,3)[t[:,0]]);fl=(fv*n.reshape(-1,3)[t].mean(1)).sum(1)<0;t[fl]=t[fl][:,::-1]
    # the old block draws back inside the new jaw
    for d,v in((d0,V[0]),):
        u,y,zz=v[:,0]-MX,v[:,1],v[:,2];sk=np.zeros(len(v),bool);sk[T[ok]]=True;zcv,frv,wdv=[np.interp(y,tt,q) for q in(zc,fr,wd)]
        an=np.abs(np.arctan2(u,zz-ZA));pull=sk*(sm(735,775,y)*(1-sm(1.75,2.0,an)))*(y<945)*(zz>ZA-60)
        sk2=np.zeros(len(v),bool);any_=((cs[...,0]-cs[...,2]>18)&(cs[...,0]>70)).mean(1)>.5;c2=np.abs(c[:,0]-MX)<230;sk2[T[any_&c2&~pinkear&(c[:,1]>800)&(c[:,1]<960)]]=True
        under=(sk|sk2)&(np.abs(u)<215)&(y>850)&(y<945)&(zz>335);v2=v.copy();v2[:,0]-=u*.20*pull;v2[:,2]-=(zz-ZA)*.14*pull;v2[under]=np.c_[MX+u[under]*.8,np.full(under.sum(),800.),np.full(under.sum(),285.)]
        print('old points drawn in',int((pull>.3).sum()),'under the chin',int(under.sum()))
        P=np.c_[(v2[:,0]-SZ/2)/PX,(SZ/2-v2[:,1])/PX,v2[:,2]/PX]@R+cc;mv=np.abs(v2-v).max(1)>.01;P=np.where(mv[:,None],P,d['P'])
        nd=d['node'];newP=(P-np.array(nd.get('translation',[0,0,0])))/np.array(nd.get('scale',[1,1,1]))
    def bv(q):
        while len(b)%4:b.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(q)));b.extend(q);return len(g['bufferViews'])-1
    def acc(q,ct,ty,mm=False):
        q=np.ascontiguousarray(q,ct);e=dict(bufferView=bv(q.tobytes()),componentType={'<f4':5126,'<u2':5123,'<u4':5125}[ct],count=len(q),type=ty)
        if mm:e['min'],e['max']=q.min(0).tolist(),q.max(0).tolist()
        g['accessors'].append(e);return len(g['accessors'])-1
    d0['p']['attributes']=dict(d0['p']['attributes'],POSITION=acc(newP,'<f4','VEC3',True))
    # her painted face carries on over the new jaw; the thin sheet above it fades out into it
    si=g['textures'][d1['m']['pbrMetallicRoughness']['baseColorTexture']['index']]['source'];v=g['bufferViews'][g['images'][si]['bufferView']];o=v.get('byteOffset',0);im=cv2.imdecode(np.frombuffer(bytes(b[o:o+v['byteLength']]),np.uint8),-1);H,W=im.shape[:2];x0,x1,y0,y1=265,925,325,925
    yy=np.linspace(y0,y1,H)[:,None];xx=np.linspace(x0,x1,W)[None];full=im[...,:3].astype(np.float32)
    im[...,3]=(im[...,3]*(1-sm(752,772,yy))).astype(np.uint8);g['images'][si]=dict(bufferView=bv(cv2.imencode('.png',im)[1].tobytes()),mimeType='image/png')
    # below the mouth: one even tone, a soft light on the chin, a little shade under the lip and toward the edge
    lo=sm(838,858,yy)*np.ones_like(xx);tone=np.median(full[int((760-y0)/(y1-y0)*H):int((770-y0)/(y1-y0)*H),int(.36*W):int(.40*W)].reshape(-1,3),0);sk_=np.ones_like(full)*tone;wy=np.maximum(PI(K[:,0],K[:,3])(np.clip(yy,690,929)),14);ed=(sm(.60,1.02,np.abs(xx-MX)/wy)*sm(770,850,yy))[...,None];sk_=sk_*(1-ed*np.array([.40,.34,.17]));gl=np.exp(-((xx-MX)/22)**2-((yy-886)/15)**2)[...,None]*.42;sk_=sk_*(1-gl)+np.array([158,204,255])*gl
    side=(sm(150,190,np.abs(xx-MX))*sm(745,775,yy));kk=np.maximum(lo,side)[...,None];full=full*(1-kk)+sk_*kk;g['images'].append(dict(bufferView=bv(cv2.imencode('.jpg',full.clip(0,255).astype(np.uint8),[1,94])[1].tobytes()),mimeType='image/jpeg'))
    bt=dict(g['textures'][d1['m']['pbrMetallicRoughness']['baseColorTexture']['index']],source=len(g['images'])-1);g['textures'].append(bt);g['materials'].append(dict(name='Mia_Jaw',pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(g['textures'])-1),metallicFactor=0,roughnessFactor=.7)))
    uv=np.stack([(Q[...,0]-x0)/(x1-x0),(np.minimum(Y,y1-3)-y0)/(y1-y0)],-1).reshape(-1,2).clip(.002,.998)
    dk=1-.30*sm(1.45,2.1,np.abs(TH))*sm(835,870,Y)-.10*sm(912,926,Y);col=np.stack([dk**.8,dk**1.25,dk**1.3,np.ones_like(dk)],-1).reshape(-1,4)
    us=np.unique(t);mp=np.full(Y.size,-1);mp[us]=np.arange(len(us));t=mp[t];Qf=Q.reshape(-1,3)[us];P=(np.c_[(Qf[:,0]-SZ/2)/PX,(SZ/2-Qf[:,1])/PX,Qf[:,2]/PX]@R+cc-np.array(nd.get('translation',[0,0,0])))/np.array(nd.get('scale',[1,1,1]));J=np.zeros((len(us),4),int);J[:,0]=hd;Wt=np.zeros((len(us),4));Wt[:,0]=1
    g['meshes'][nd['mesh']]['primitives'].append(dict(attributes=dict(POSITION=acc(P,'<f4','VEC3',True),NORMAL=acc(n.reshape(-1,3)[us]@R,'<f4','VEC3'),TEXCOORD_0=acc(uv[us],'<f4','VEC2'),COLOR_0=acc(col[us],'<f4','VEC4'),JOINTS_0=acc(J,'<u2','VEC4'),WEIGHTS_0=acc(Wt,'<f4','VEC4')),indices=acc(t.reshape(-1),'<u4','SCALAR'),material=len(g['materials'])-1))
    while len(b)%4:b.append(0)
    g['buffers'][0]={'byteLength':len(b)};js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b));print('jaw',len(us),'points',len(t),'triangles')
main()
