"""joints for hair that is part of the body: python3 hairb.py <id> <in.face.glb> <out.glb>"""
from slts_body_hair_lib import *;import json,struct,subprocess,os
from scipy.sparse import coo_matrix,csr_matrix
from scipy.sparse.csgraph import connected_components as cc
from scipy.spatial import cKDTree
sys.argv=[sys.argv[0]]+sys.argv[1:]
import slts_hair_rig as HR
sm=HR.sm
# hair: colour test (r,g,b 0..255); y0: nothing below; n sections; root: height the loose hair starts from; face: half width of the part round her face that stays put
def lum(c): return c@np.array([.21,.72,.07])
CFG=dict(
jade=dict(c=lambda r,g,b:(np.maximum(np.maximum(r,g),b)<112)&(np.abs(r-b)<40),y0=.56,n=16,root=.875),
chloe=dict(c=lambda r,g,b:(g>.60*r)&(b<.62*r)&(r>70)&(r-b>40),y0=.775,n=12,root=.95,tail=1),
mia=dict(c=lambda r,g,b:(r<118)&(g<92)&(b<92)&(r-b<48),y0=.66,n=14,root=.93,tail=1),
ivy_mercer=dict(c=lambda r,g,b:(np.maximum(np.maximum(r,g),b)<125)&(np.abs(r-b)<45),y0=.735,n=13,root=.875),
camila_reyes=dict(c=lambda r,g,b:(g<.52*r)&(b<.72*r)&(r<190)&(g<70),y0=.55,n=20,root=.88),
christy=dict(c=lambda r,g,b:(r<172)&(g<.80*r)&(b<.66*r+8)&(lum(np.stack([r,g,b],-1))<112),y0=.80,n=12,root=.885))
def hairmask(i,g,b,d,HX):
    c=CFG[i];P,T=d['P'],d['T'];tx=cv2.GaussianBlur(tex(g,b,d['m']),(0,0),2);bc=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]]);uv=np.einsum('kc,tcd->tkd',bc,d['UV'][T]);col=sample(tx,uv)[...,::-1].astype(float);ok=c['c'](col[...,0],col[...,1],col[...,2]).mean(1)>.5
    tc=P[T].mean(1);x_,y_,z_=tc[:,0]-HX[0],tc[:,1],tc[:,2]-HX[2]
    if i=='chloe': ok|=((z_<-.034)&(y_>.785))|((np.abs(x_)>.066)&(y_>.80)&(col.mean(1)[:,0]>60))
    if i=='ivy_mercer': ok&=~((y_<.822)&(np.abs(x_)>.080)&(z_>-.03));ok&=~((y_<.80)&((z_>.035)&(np.abs(x_)<.075)|(np.abs(x_)>.095)))
    if i=='camila_reyes': ok&=~((y_<.77)&(z_>-.080)&(np.abs(x_)>.05))&~((y_<.70)&(z_>-.085))
    gate=ok.copy();ok&=tc[:,1]>c['y0'];_,w=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True);w=w.ravel();q=w[T];nf=len(T)
    E=np.sort(np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,0]]]),1);F=np.tile(np.arange(nf),3);o=np.lexsort((E[:,1],E[:,0]));E,F=E[o],F[o];s=(E[1:]==E[:-1]).all(1);A=coo_matrix((np.ones(s.sum()),(F[:-1][s],F[1:][s])),(nf,nf)).tocsr();A=A+A.T;A.data[:]=1
    for _ in range(4): v=(A@ok.astype(float));n=np.asarray(A.sum(1)).ravel();ok=np.where(v>=np.minimum(2,n),True,np.where(v<=np.maximum(n-2,0),False,ok))&(tc[:,1]>c['y0']-.01)
    if i in('ivy_mercer','camila_reyes'): ok&=gate|(y_>.80)
    # only what hangs together with the hair on her head
    I,J=A.nonzero();k=ok[I]&ok[J];_,l=cc(coo_matrix((np.ones(k.sum()),(I[k],J[k])),(nf,nf)),False);sz=np.bincount(l[ok],minlength=l.max()+1);top=ok&(tc[:,1]>HX[1]+.045);main=np.bincount(l[top],minlength=l.max()+1);keep=(main>30)|((sz>25)&(np.bincount(l[ok],weights=tc[ok][:,1],minlength=l.max()+1)/np.maximum(sz,1)>HX[1]-.10));hm=ok&keep[l]
    # crumbs left over on the other side of the cut go with the hair
    k=~hm[I]&~hm[J];_,l2=cc(coo_matrix((np.ones(k.sum()),(I[k],J[k])),(nf,nf)),False);s2=np.bincount(l2);near=np.asarray(A@hm.astype(float)).ravel()>0;tch=np.bincount(l2,near,minlength=len(s2));hm|=(~hm)&(s2[l2]<60)&(tch[l2]>0)&(y_>c['y0']-.01)&~((z_>.02)&(np.abs(x_)<.055))
    # shaded skin on her neck and throat is not hair, whatever its colour
    if i in('christy','jade'): hm&=~((np.hypot(x_/.056,(z_+.006)/.062)<1)&(y_<HX[1]-.045)&(z_>-.045))
    return hm,tc,w
def build(i,src,out,show=None):
    c=CFG[i];g,b=L.load(src);b=bytearray(b);node=[n for n in g['nodes'] if 'mesh' in n and any(g['materials'][p['material']]['name'].endswith('_Skin') for p in g['meshes'][n['mesh']]['primitives'])][0];me=g['meshes'][node['mesh']];pr=[p for p in me['primitives'] if g['materials'][p['material']]['name'].endswith('_Skin')][0];A=pr['attributes'];rd=lambda k:L.acc(g,b,k)
    d=dict(P=rd(A['POSITION']).astype(float),N=rd(A['NORMAL']).astype(float),UV=rd(A['TEXCOORD_0']).astype(float),J=rd(A['JOINTS_0']).astype(int),W=rd(A['WEIGHTS_0']).astype(float),T=rd(pr['indices'])[:,0].astype(int).reshape(-1,3),m=g['materials'][pr['material']]);sk=g['skins'][node['skin']];jn=[g['nodes'][j]['name'] for j in sk['joints']];hj=[k for k,x in enumerate(jn) if x.endswith('Head')][0];ibm=rd(sk['inverseBindMatrices']).astype(float).reshape(-1,4,4).transpose(0,2,1);Mh=np.linalg.inv(ibm[hj]);H0=Mh[:3,3];HX=np.array([H0[0],H0[1]+.045,H0[2]])
    hm,tc,w=hairmask(i,g,b,d,HX);P,T=d['P'],d['T'];print(i,'head joint',H0.round(3),'hair triangles',hm.sum(),'y %.2f-%.2f'%(tc[hm][:,1].min(),tc[hm][:,1].max()))
    if show is not None: return d,hm,HX
    hv=np.unique(T[hm]);mp=np.full(len(P),-1);mp[hv]=np.arange(len(hv));X=P[hv];TT=mp[T[hm]];iv=np.unique(np.round(X*2e4).astype(int),axis=0,return_inverse=True)[1].ravel()
    # how loose each point is: not at all on her skull, wholly once it hangs clear of it
    ys=c['root'];C=np.array([HX[0],H0[1]+.052,H0[2]+.004]);e=np.linalg.norm((X-C)/np.array([.066,.082,.075]),axis=1)
    if c.get('tail'): back=X[:,2]<C[2]-.03;free=np.maximum(sm(1.12,1.55,e)*(X[:,2]<C[2]+.02),sm(H0[1]+.02,H0[1]-.03,X[:,1]))
    else: free=np.maximum(sm(1.12,1.5,e)*sm(ys+.03,ys-.03,X[:,1]),sm(H0[1]+.035,H0[1]-.02,X[:,1]))
    front=sm(.022,.045,X[:,2]-H0[2])*sm(H0[1]-.02,H0[1]+.02,X[:,1]);free*=1-front
    ac=np.zeros(iv.max()+1);cn=np.bincount(iv);ac=np.bincount(iv,free)/cn;free=ac[iv]
    # smooth it over the strands
    E=np.concatenate([iv[TT][:,[0,1]],iv[TT][:,[1,2]],iv[TT][:,[2,0]]]);M=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(len(cn),)*2).tocsr();M.data[:]=1;dg=np.asarray(M.sum(1)).ravel();f=ac.copy()
    for _ in range(6): f=.5*f+.5*(M@f)/np.maximum(dg,1)
    # where the hair is joined to her body it does not move, and it loosens over the next few points: nothing can tear open there
    bw=cKDTree(np.unique(np.round(P[T[~hm]].reshape(-1,3)*2e4),axis=0));pin=np.zeros(len(cn));pin[iv]=(bw.query(np.round(X*2e4))[0]<1.5)&((i!='christy')|((np.hypot(X[:,0]-H0[0],X[:,2]-H0[2])<.085)&(X[:,1]<H0[1]+.02))|(X[:,1]<H0[1]-.055));rp=1-pin
    for r_ in(.35,.7): nb_=np.asarray(M@(rp<r_-.01).astype(float)).ravel()>0;rp=np.where(nb_,np.minimum(rp,r_),rp)
    if i in('christy','jade'): f*=rp
    free=np.clip(f,0,1)[iv];free[free<.03]=0
    m=np.nonzero(free>.45)[0];Y=X[m][:,[0,2]].copy();rng=np.random.default_rng(3);K=c['n'];cen=Y[[rng.integers(len(Y))]]
    while len(cen)<K: dd=((Y[:,None]-cen[None])**2).sum(-1).min(1);cen=np.concatenate([cen,Y[[dd.argmax()]]])
    for _ in range(14): l=((Y[:,None]-cen[None])**2).sum(-1).argmin(1);cen=np.array([Y[l==k].mean(0) if (l==k).any() else cen[k] for k in range(K)])
    chains=[]
    for k in range(K):
        v=X[m[l==k]]
        if len(v)<25: continue
        t0=min(np.percentile(v[:,1],99),ys if not c.get('tail') else 9);bot=np.percentile(v[:,1],1)
        if t0-bot<.03: continue
        ln=HR.centre_line(v,np.ones(len(v)),t0,bot);top=max(ys,t0) if c.get('tail') else ys
        r=np.array([C[0],top,C[2]-(.045 if c.get('tail') else 0)]);o=ln[0]-r;fl=np.array([o[0],0,o[2]]);n_=np.linalg.norm(fl);start=r+fl/max(n_,1e-6)*min(n_,.03 if c.get('tail') else .06);start[1]=max(top,ln[0,1]+.004)
        if np.linalg.norm(start-ln[0])>.012: s=np.linspace(0,1,5)[:-1,None];ln=np.concatenate([start*(1-s)+ln[0]*s,ln])
        chains.append(HR.resample(ln,.045))
    nb=len(jn);off=nb+np.r_[0,np.cumsum([len(x)-1 for x in chains])];D=np.array([HR.along(ch,X)[1] for ch in chains]).T;tt=np.array([HR.along(ch,X)[0] for ch in chains]).T;fr=np.array([ch[len(ch)//2:,2].mean()>H0[2]+.004 for ch in chains]);o=np.argsort(D,1);side=fr[o[:,0]]
    if fr.any() and (~fr).any(): D=D+np.where(fr[None]!=side[:,None],.03,0)
    o=np.argsort(D,1);n_=len(chains);k3=min(4,n_);dk=np.take_along_axis(D,o[:,:k3],1);far=np.minimum(dk[:,-1:],.09);wk=np.maximum(1-dk/np.maximum(far,1e-6),0)**1.5+1e-6*(np.arange(k3)==0);wk/=wk.sum(1,keepdims=True);dense=np.zeros((len(X),off[-1]))
    for z_ in range(4): np.add.at(dense,(np.arange(len(X)),d['J'][hv,z_]),d['W'][hv,z_]*(1-free))      # what does not move stays exactly as it was made
    for q in range(k3):
        for k in range(n_):
            s=np.nonzero((o[:,q]==k)&(free>0)&(wk[:,q]>0))[0]
            if not len(s): continue
            i_,w1,j,w2=HR.seg_weights(tt[s,k],len(chains[k])-1);np.add.at(dense,(s,off[k]+i_),free[s]*wk[s,q]*w1);np.add.at(dense,(s,np.where(j<0,hj,off[k]+j)),free[s]*wk[s,q]*w2)
    
    J,Wt=L.top4(dense);first=np.zeros(iv.max()+1,int);first[iv[::-1]]=np.arange(len(iv))[::-1];J,Wt=J[first[iv]],Wt[first[iv]]
    print('   sections',n_,'joints',off[-1]-nb,'longest %.2f'%max(np.linalg.norm(np.diff(x,axis=0),axis=1).sum() for x in chains),'moving points %.0f%%'%(100*(free>.3).mean()))
    # little loose bits ride whole with the strand beside them
    _,lb=cc(coo_matrix((np.ones(2*len(TT)),(np.r_[iv[TT][:,0],iv[TT][:,1]],np.r_[iv[TT][:,1],iv[TT][:,2]])),(iv.max()+1,)*2),False);lv=lb[iv];sz=np.bincount(lb[iv[TT][:,0]],minlength=lb.max()+1);big=sz[lv]>160;kd=cKDTree(X[big]);bi=np.nonzero(big)[0]
    for q in np.unique(lv[~big]):
        s=np.nonzero(lv==q)[0]
        if i in('christy','jade') and pin[iv[s]].any(): continue
        dd,k=kd.query(X[s]);k=bi[k[dd.argmin()]];J[s]=J[k];Wt[s]=Wt[k]
    # what the hair used to cover: the maker left holes in the back of her clothes there. A lining, just inside, in the colour of the cloth beside it
    body=~hm;arm=(d['W']*np.isin(d['J'],[k for k,x in enumerate(jn) if 'Arm' in x or 'Hand' in x])).sum(1);ys0,ys1=c['y0']-.03,H0[1]-(.075 if i=='mia' else .012);cx,cz=H0[0],H0[2]-.018;tb=T[body];q=P[tb];rng=np.random.default_rng(1);w_=rng.dirichlet([1,1,1],(len(tb),24));S_=np.einsum('tkc,tcd->tkd',w_,q).reshape(-1,3);aw=np.einsum('tkc,tc->tk',w_,arm[tb]).reshape(-1);sv=np.repeat(tb[:,0],24)
    m_=(aw<.6)&(S_[:,1]>ys0)&(S_[:,1]<ys1)&(np.abs(S_[:,0]-cx)<.125);S_,sv=S_[m_],sv[m_];na,ny=72,int((ys1-ys0)/.006);an=np.arctan2(S_[:,0]-cx,-(S_[:,2]-cz));rr=np.hypot(S_[:,0]-cx,S_[:,2]-cz);ok=np.abs(an)<1.75;S_,sv,an,rr=S_[ok],sv[ok],an[ok],rr[ok];ai=((an+1.75)/3.5*(na-1)).round().astype(int);yi=((S_[:,1]-ys0)/(ys1-ys0)*(ny-1)).round().astype(int);R2=np.zeros((ny,na));np.maximum.at(R2,(yi,ai),rr)
    inner=np.where(R2>0,R2,0);med_=np.array([np.median(x[x>0]) if (x>0).any() else np.nan for x in inner]);med_=np.interp(np.arange(ny),np.nonzero(~np.isnan(med_))[0],med_[~np.isnan(med_)]);good=(R2>0)&(R2>.72*med_[:,None]);
    from scipy.ndimage import distance_transform_edt,gaussian_filter,binary_dilation,binary_opening
    hole=binary_opening(~good,np.ones((2,2)));A_=np.where(good,R2,0.);wt_=good.astype(float);fill=gaussian_filter(A_,3)/np.maximum(gaussian_filter(wt_,3),1e-6);wide_=gaussian_filter(A_,9)/np.maximum(gaussian_filter(wt_,9),1e-9);k=np.clip(gaussian_filter(wt_,3)/.2,0,1);fill=fill*k+wide_*(1-k);use=binary_dilation(hole,iterations=2);print('    holes under the hair',int(hole.sum()),'of',ny*na)
    LP=LN=LU=LJ=LW=None
    if hole.sum()>12 and i in('jade','mia','ivy_mercer'):
        aa=np.linspace(-1.75,1.75,na);yy=np.linspace(ys0,ys1,ny);RR=fill-(.0125 if i=='jade' else .006);V=np.stack([cx+np.sin(aa)[None]*RR,np.repeat(yy[:,None],na,1),cz-np.cos(aa)[None]*RR],-1);quad=[(a,b_) for a in range(ny-1) for b_ in range(na-1) if use[a:a+2,b_:b_+2].any()];tr=np.array([t for a,b_ in quad for t in (((a,b_),(a,b_+1),(a+1,b_)),((a,b_+1),(a+1,b_+1),(a+1,b_)))]);LP=V[tr[...,0],tr[...,1]].reshape(-1,3);fn=np.cross(LP[1::3]-LP[::3],LP[2::3]-LP[::3]);oc=LP.reshape(-1,3,3).mean(1)-np.array([cx,0,cz]);oc[:,1]=0;fl=(fn*oc).sum(1)<0
        Q=LP.reshape(-1,3,3);Q[fl]=Q[fl][:,::-1];LP=Q.reshape(-1,3);LN=LP-np.array([cx,0,cz]);LN[:,1]=0;LN/=np.linalg.norm(LN,axis=1,keepdims=True);edge=S_;kdt=cKDTree(edge);ct_=Q.mean(1);_,k5=kdt.query(ct_,k=5);tx_=tex(g,b,d['m']);uvc=d['UV'][sv];cl=sample(tx_,uvc[None])[0].astype(float);pick=k5[np.arange(len(k5)),((cl[k5]-np.median(cl[k5],1)[:,None])**2).sum(-1).argmin(1)];LU=np.repeat(uvc[pick],3,0);kv=cKDTree(P[np.unique(tb)[arm[np.unique(tb)]<.5]]);vv=np.unique(tb)[arm[np.unique(tb)]<.5];_,k8=kv.query(LP,k=8);dn=np.zeros((len(LP),len(jn)))
        for e_ in range(8):
            for z_ in range(4): np.add.at(dn,(np.arange(len(LP)),d['J'][vv[k8[:,e_]],z_]),d['W'][vv[k8[:,e_]],z_]/8)
        LJ,LW=L.top4(dn)
    # only what moves becomes hair; her face and the hair that lies on her skull are left in the body, untouched
    mv=(free[TT]>0).any(1);ix_=np.nonzero(hm)[0];hm=hm.copy();hm[ix_[~mv]]=False;TT=TT[mv];u_=np.unique(TT);m2=np.full(len(X),-1);m2[u_]=np.arange(len(u_));TT=m2[TT];X=X[u_];hv=hv[u_];J=J[u_];Wt=Wt[u_]
    # ---- write: the hair as a piece of its own with its own points, same picture
    def view(data,target=None):
        while len(b)%4: b.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(data),**({'target':target} if target else {})));b.extend(data);return len(g['bufferViews'])-1
    def add(a,ct,ty,t=None,mm=False):
        q=dict(bufferView=view(a.tobytes(),t),componentType=ct,count=len(a),type=ty)
        if mm: q['min'],q['max']=a.min(0).tolist(),a.max(0).tolist()
        g['accessors'].append(q);return len(g['accessors'])-1
    joints=list(sk['joints']);hn=joints[hj];extra=[]
    for k,pts in enumerate(chains):
        loc=(pts-Mh[:3,3])@np.linalg.inv(Mh[:3,:3]).T;prev=hn;at=np.zeros(3)
        for q in range(len(loc)):
            tip=q==len(loc)-1;g['nodes'].append({'name':'SM_LocTip_%02d'%(k+1) if tip else 'SM_Hair_TrueLoc_%02d_%02d'%(k+1,q+1),'translation':(loc[q]-at).tolist()});n=len(g['nodes'])-1;g['nodes'][prev].setdefault('children',[]).append(n);at=loc[q];prev=n
            if not tip: M_=Mh.copy();M_[:3,3]=pts[q];extra.append(np.linalg.inv(M_));joints.append(n)
    sk['joints']=joints;sk['inverseBindMatrices']=add(np.concatenate([ibm,np.array(extra)]).transpose(0,2,1).reshape(-1,16).astype('<f4'),5126,'MAT4')
    f4=lambda a:np.ascontiguousarray(a,'<f4');at_=dict(POSITION=add(f4(X),5126,'VEC3',34962,True),NORMAL=add(f4(d['N'][hv]),5126,'VEC3',34962),TEXCOORD_0=add(f4(d['UV'][hv]),5126,'VEC2',34962),JOINTS_0=add(np.ascontiguousarray(J,'<u2'),5123,'VEC4',34962),WEIGHTS_0=add(f4(Wt/Wt.sum(1,keepdims=True)),5126,'VEC4',34962))
    hm_=dict(json.loads(json.dumps(d['m'])),name=d['m']['name'].replace('_Skin','_Hair'));g['materials'].append(hm_);pr['indices']=add(np.ascontiguousarray(T[~hm].reshape(-1),'<u4'),5125,'SCALAR',34963);me['primitives'].append(dict(attributes=at_,indices=add(np.ascontiguousarray(TT.reshape(-1),'<u4'),5125,'SCALAR',34963),material=len(g['materials'])-1))
    if LP is not None:
        lm=dict(name=d['m']['name'].replace('_Skin','_Lining'),doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(d['m']['pbrMetallicRoughness']['baseColorTexture']),metallicFactor=0,roughnessFactor=.85));g['materials'].append(lm);me['primitives'].append(dict(attributes=dict(POSITION=add(f4(LP),5126,'VEC3',34962,True),NORMAL=add(f4(LN),5126,'VEC3',34962),TEXCOORD_0=add(f4(LU),5126,'VEC2',34962),JOINTS_0=add(np.ascontiguousarray(LJ,'<u2'),5123,'VEC4',34962),WEIGHTS_0=add(f4(LW/LW.sum(1,keepdims=True)),5126,'VEC4',34962)),indices=add(np.arange(len(LP)).astype('<u4'),5125,'SCALAR',34963),material=len(g['materials'])-1))
    while len(b)%4: b.append(0)
    g['buffers'][0]={'byteLength':len(b)};js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4);t=out+'.raw.glb';open(t,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b));subprocess.run(['npx','gltfpack','-i',t,'-o',out,'-cc','-kn','-km','-vtf','-ke'],check=True,capture_output=True);os.remove(t);print('   ',os.path.getsize(out)//1024,'KB')
if __name__=='__main__':
    if sys.argv[1]=='show':
        R_=[]
        for i in CFG:
            d,hm,HX=build(i,W+'ch/%s.face.glb'%i,None,1);P,T=d['P'],d['T'];r=[]
            for a in(0,180,90):
                q=P@rot(a).T;V=np.stack([q[:,0]*520+170,(1-q[:,1])*520+10,q[:,2]*520],1);id,bc,z=raster(V,T,None,340,400);n=interp(d['N']@rot(a).T,T,id,bc);sh=np.clip(n@np.array([.3,.4,.85]),.15,1);c_=np.where(hm[np.maximum(id,0)][...,None],np.array([60,60,255]),np.array([200,200,200]))*sh[...,None];c_[id<0]=(120,90,120);r.append(c_.astype(np.uint8))
            r=np.hstack(r);cv2.putText(r,i,(6,20),2,.6,(255,255,255),1,16);R_.append(r)
        cv2.imwrite('hs.jpg',np.vstack([np.hstack(R_[k:k+2]) for k in(0,2,4)]))
    else: build(sys.argv[1],sys.argv[2],sys.argv[3])
