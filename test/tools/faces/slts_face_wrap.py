"""put the painted face back on the model: python3 wrapf.py id ..."""
import os,struct,subprocess
from slts_face_paint import *
CUT=json.load(open(W+'cut.json')) if os.path.exists(W+'cut.json') else {}
def grid(r,u0,u1,v0,v1,off=9.,step=7,S=None):
    us=np.arange(u0,u1+.1,step);vs=np.arange(v0,v1+.1,step);U_,V_=np.meshgrid(us,vs);X=r.mx+U_*r.cr+V_*r.sr;Y=r.ey-U_*r.sr+V_*r.cr;z=cv2.remap(S.astype(np.float32),f32(X),f32(Y),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    X2=r.mx-U_*r.cr+V_*r.sr;Y2=r.ey+U_*r.sr+V_*r.cr;z2=cv2.remap(S.astype(np.float32),f32(X2),f32(Y2),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);k2=sm(r.ea+50,r.ea+100,np.abs(U_));z=z*(1-k2)+np.minimum(z,z2+5)*k2
    e=np.minimum(np.minimum(U_-u0,u1-U_)/22,np.minimum(V_-v0,v1-V_)/22).clip(0,1);z=z+off*e-14*(1-e);q=np.stack([(X-SZ/2)/PX,(SZ/2-Y)/PX,z/PX],-1)
    gx=cv2.Sobel(r.Sn,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(r.Sn,cv2.CV_32F,0,1,ksize=3)/8;sx=cv2.remap(gx,f32(X),f32(Y),1,borderMode=cv2.BORDER_REPLICATE);sy=cv2.remap(gy,f32(X),f32(Y),1,borderMode=cv2.BORDER_REPLICATE);n=np.stack([-sx,sy,np.ones_like(sx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    ew=np.minimum(U_-u0,u1-U_)/75;ew=(ew*ew*(3-2*ew)).clip(0,1)*(ew>0) if 0 else sm(0,1,ew);fv0=np.unique(r.T[r.face&(r.nz>.05)]);qq=q.reshape(-1,3)@r.R+r.cc;kdt,ki=cKDTree(r.P[fv0]).query(qq,k=6);nn=(r.N[fv0]@r.R.T)[ki].mean(1).reshape(n.shape);nn/=np.maximum(np.linalg.norm(nn,axis=-1,keepdims=True),1e-6);n=n*ew[...,None]+nn*(1-ew[...,None]);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    cov=cv2.remap(r.cov,f32(X),f32(Y),cv2.INTER_LINEAR);q[...,2]-=np.clip(1-cov*1.6,0,1)*30/PX
    h,w=U_.shape;I=np.arange(h*w).reshape(h,w);a,b,c,d=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,:-1].ravel(),I[1:,1:].ravel();T=np.concatenate([np.c_[a,c,b],np.c_[b,c,d]]);T=T[(cov.ravel()[T]>.12).any(1)]
    return q.reshape(-1,3)@r.R+r.cc,n.reshape(-1,3)@r.R,np.stack([X,Y],-1).reshape(-1,2),T
def nrm(r,vi,k):
    gx=cv2.Sobel(r.Sn,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(r.Sn,cv2.CV_32F,0,1,ksize=3)/8;X,Y=f32(r.V[vi,0])[None],f32(r.V[vi,1])[None];n=np.stack([-cv2.remap(gx,X,Y,1)[0],cv2.remap(gy,X,Y,1)[0],np.ones(len(vi))],1);n/=np.linalg.norm(n,axis=1,keepdims=True);n=n@r.R;o=r.N[vi];nz_=(o@r.R.T)[:,2:];k=k*np.clip(nz_*2.2-.4,0,1);ns_=((np.abs(r.U_[vi])<100)&(r.V_[vi]>-20)&(r.V_[vi]<200))[:,None];k=np.where(ns_&(nz_<.25),.9,k);n=o*(1-k)+n*k;return n/np.linalg.norm(n,axis=1,keepdims=True)
DARKHAIR='min mia andrew two_am house_date body_bag blake_disruptor lucien_reservation_mirage millionaire jade dark_humor'.split()
def atlas(r,i,rest):
    '''bits of skin colour painted on dark locks; the washed-out lavender on the sides of a face'''
    h=r.tx.shape[0];w=(r.d['W']*(r.d['J']==r.hd)).sum(1);ht=(w[r.T]>.4).all(1)&(r.tc[:,1]<r.ey+380);med=r.med;t=r.tx.astype(np.float32);ch=False
    if i in DARKHAIR:
        k=ht&~r.face&(r.dz>8)&((r.tv<15)|(np.abs(r.tu)>r.eb-10))&(np.abs(r.tu)<r.eb+30)&r.oval[r.iy,r.ix];q=np.c_[r.UV*h,np.zeros(len(r.UV))];a,_,_=raster(q,r.T,k,h,h);m=(a>=0);sk_=m&(skinny(r.tx))&(t[...,2]>95)
        ha=t[m&(t.max(-1)<75)];hc=np.median(ha,0) if len(ha)>50 else np.array([26,22,28.]);b_=G(cv2.dilate(sk_.astype(np.float32),np.ones((5,5))),1.5)[...,None]*cv2.dilate(m.astype(np.float32),np.ones((3,3)))[...,None];t=t*(1-b_)+(hc*(.75+.5*np.clip(t.mean(-1,keepdims=True)/140,0,1)))*b_;ch=True
    if i=='malik':
        q=np.c_[r.UV*h,np.zeros(len(r.UV))];a,_,_=raster(q,r.T,ht&(r.tc[:,1]>240)&(np.abs(r.tu)<r.eb+140),h,h);m=cv2.dilate((a>=0).astype(np.float32),np.ones((5,5)));l_=t.mean(-1);rb=t[...,0]/np.maximum(t[...,2],1);k=(m*sm(.36,.46,rb)*sm(45,70,l_))[...,None];k=G(k,1.5)[...,None];c_=med/med.mean();t=t*(1-k)+np.minimum(l_,med.mean()*1.02)[...,None]*c_*k;ch=True
    if i in('malik','jade'):      # what was left of the old brows, out at the temples
        k=ht&r.peach&(np.abs(r.tu)>r.eb-20)&(np.abs(r.tu)<r.eb+(150 if i!='jade' else 75))&(r.tv<-5)&(r.tv>-(150 if i!='jade' else 240));q=np.c_[r.UV*h,np.zeros(len(r.UV))];a,_,_=raster(q,r.T,k,h,h);l_=t@np.array([.07,.72,.21]);lm=med@np.array([.07,.72,.21]);bk=(sm(.86,.7,l_/lm)*(a>=0)).astype(np.float32);bk=G(cv2.dilate(bk,np.ones((7,7))),2)[...,None];t=t*(1-bk)+med*.93*bk;ch=True
    if ch: r.tx=t.clip(0,255).astype(np.uint8)
    return ch
def wrap(i,out):
    r=run(i);c=CF[i];uv2=lambda a,b:((a-r.mx)*r.cr-(b-r.ey)*r.sr,(a-r.mx)*r.sr+(b-r.ey)*r.cr);tu,tv=uv2(r.tc[:,0],r.tc[:,1]);r.S=r.S.astype(np.float32);r.Sn=G(r.S,16);r.cov=G(cv2.erode(cv2.morphologyEx(cv2.copyMakeBorder((r.hit&r.oval).astype(np.uint8),100,100,100,100,cv2.BORDER_CONSTANT),cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(141,141)))[100:-100,100:-100],cv2.getStructuringElement(2,(17,17))).astype(np.float32),5);parts=[]
    if 'xb' in c:
        for (a0,a1,b0,b1) in c['xb']: r.cov=np.maximum(r.cov,((r.u>a0-5)&(r.u<a1+5)&(r.v>b0-5)&(r.v<b1+5)).astype(np.float32))
        if c.get('sym'): lim_=242-.42*np.maximum(r.v,0);r.cov=np.where(r.v>-130,sm(lim_+4,lim_-10,np.abs(r.u)),r.cov).astype(np.float32)
    kill=np.zeros(len(r.T),bool);U_,V_=uv2(r.V[:,0],r.V[:,1])
    r.U_,r.V_=U_,V_;boxes=[]
    if 'o' in c: boxes.append((-(r.eb+48),r.eb+48,c.get('vt',-126),c.get('bb',c.get('vb',62)+2)))
    for (a0,a1,b0,b1) in (c.get('xb',[]) if 'bb' not in c else []): boxes.append((a0,a1,b0,b1))
    if 'm' in c: x,y,hw=c['m'][:3];m=(x-r.mx)*r.cr;boxes.append((m-hw-42,m+hw+42,y-r.ey-46,y-r.ey+48))
    for (u0,u1,v0,v1) in boxes:
        parts.append(grid(r,u0,u1,v0,v1,S=r.S));ins=(U_>u0+20)&(U_<u1-20)&(V_>v0+20)&(V_<v1-20);ins&=(not c.get('sym'))|(np.abs(U_)<222-.42*np.maximum(V_,0));kill|=ins[r.T].all(1)&(r.face|((r.dz<(60 if v0>100 and 'm' in c else c.get('D',20)))&(r.dz>-90)))
    for (x0,y0,x1,y1,dm) in CUT.get(i,[]): q=(r.V[:,0]>x0)&(r.V[:,0]<x1)&(r.V[:,1]>y0)&(r.V[:,1]<y1);kill|=q[r.T].all(1)&(r.dz<dm)&(r.dz>-90)&(~(r.face&(np.abs(r.dz)<3))|(i=='body_bag'))
    r.dist3=np.sqrt((((r.col.astype(float)-r.med)/np.array([38,38,48]))**2).sum(-1))
    front=r.face&~kill&(r.nz>.12);rest=~front&~kill
    r.tu,r.tv=tu,tv;ch_=atlas(r,i,rest)
    # the picture
    m=r.hit.astype(np.float32);im=r.out.astype(np.float32);box=np.zeros((SZ,SZ),bool)
    for (u0,u1,v0,v1) in boxes: box|=(r.u>u0-8)&(r.u<u1+8)&(r.v>v0-8)&(r.v<v1+8)
    m=((r.hit)|box);
    if i=='malik': l_=im.mean(-1);k=G((sm(.36,.46,im[...,0]/np.maximum(im[...,2],1))*sm(45,70,l_)*sm(150,215,np.abs(r.u))).astype(np.float32),2)[...,None];im=im*(1-k)+np.minimum(l_,r.med.mean()*1.02)[...,None]*r.med/r.med.mean()*k
    lab=cv2.distanceTransformWithLabels((~m).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)[1];ys,xs=np.nonzero(m);nr=np.zeros(lab.max()+1,int);nr[lab[ys,xs]]=np.arange(len(ys));k=nr[lab];im=im[ys[k],xs[k]];im=im.clip(0,255).astype(np.uint8)
    x0,x1=max(r.mx-330,0),min(r.mx+330,SZ);fv=r.V[np.unique(r.T[front])];y0,y1=int(max(fv[:,1].min()-6,0)),int(min(fv[:,1].max()+6,SZ));x0,x1=int(max(min(x0,fv[:,0].min()-6),0)),int(min(max(x1,fv[:,0].max()+6),SZ));crop=im[y0:y1,x0:x1];tw=1024;crop=cv2.resize(crop,(tw,1024),interpolation=cv2.INTER_AREA);uvn=lambda q:np.stack([(q[:,0]-x0)/(x1-x0),(q[:,1]-y0)/(y1-y0)],1)
    jpg=cv2.imencode('.jpg',crop,[1,93])[1].tobytes()
    vi=np.unique(r.T[front]);mp=np.full(len(r.P),-1);mp[vi]=np.arange(len(vi));PP=[r.P[vi]];NN=[nrm(r,vi,c.get('nb',.25))];UU=[uvn(r.V[vi])];TT=[mp[r.T[front]]];src=[vi];n0=len(vi);fv_=np.unique(r.T[r.face]);kd=cKDTree(r.P[fv_])
    for p_,n_,q_,t_ in parts: PP.append(p_);NN.append(n_);UU.append(uvn(q_));TT.append(t_+n0);src.append(fv_[kd.query(p_)[1]]);n0+=len(p_)
    PP,NN,UU,TT,src=map(np.concatenate,(PP,NN,UU,TT,src));J=r.d['J'][src].astype(int);Wt=r.d['W'][src]
    # the parts of the sheets belong to the head alone, so eyes never slide on the skull
    k=np.arange(len(src))>=len(vi);J[k]=0;Wt[k]=0;J[k,0]=r.hd;Wt[k,0]=1
    # ---- write
    g,b=r.g,bytearray(r.b);node=r.d['node'];s_,t_=np.array(node.get('scale',[1,1,1])),np.array(node.get('translation',[0,0,0]))
    def add(data,comp,typ,n,target=None,mm=None):
        while len(b)%4: b.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(data),**({'target':target} if target else {})));b.extend(data);a=dict(bufferView=len(g['bufferViews'])-1,componentType=comp,count=n,type=typ)
        if mm: a['min'],a['max']=mm
        g['accessors'].append(a);return len(g['accessors'])-1
    def img(data):
        while len(b)%4: b.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(data)));b.extend(data);g['images'].append(dict(bufferView=len(g['bufferViews'])-1,mimeType='image/jpeg'));return len(g['images'])-1
    q=((PP-t_)/s_).astype(np.float32);A_=dict(POSITION=add(q.tobytes(),5126,'VEC3',len(q),34962,(q.min(0).tolist(),q.max(0).tolist())),NORMAL=add(NN.astype(np.float32).tobytes(),5126,'VEC3',len(q),34962),TEXCOORD_0=add(UU.astype(np.float32).tobytes(),5126,'VEC2',len(q),34962),JOINTS_0=add(J.astype(np.uint16).tobytes(),5123,'VEC4',len(q),34962),WEIGHTS_0=add((Wt/Wt.sum(1,keepdims=True)).astype(np.float32).tobytes(),5126,'VEC4',len(q),34962))
    old=r.d['p'];me=g['meshes'][node['mesh']]
    ix=add(r.T[rest].astype(np.uint32).tobytes(),5125,'SCALAR',int(rest.sum())*3,34963);old['indices']=ix
    bm=r.d['m'];smp=g['textures'][bm['pbrMetallicRoughness']['baseColorTexture']['index']].get('sampler');k_=img(jpg);g['textures'].append(dict(source=k_,**({'sampler':smp} if smp is not None else {})))
    ro=.72;mr=tex(g,r.b,bm,'metallicRoughnessTexture');
    if mr is not None: sv=sample(mr,interp(r.UV,r.T,r.fid,r.fbc));ro=float(np.clip(np.median(sv[r.good>.5][:,1])/255*bm['pbrMetallicRoughness'].get('roughnessFactor',1),.5,.95))
    nm=bm['name'].replace('_Skin','_Face');g['materials'].append(dict(name=nm,doubleSided=False,pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(g['textures'])-1),metallicFactor=0,roughnessFactor=ro)));fm=len(g['materials'])-1
    hw_=(r.d['W']*np.isin(r.d['J'],[k for k,x in enumerate(r.jn) if x.endswith('Head') or x.endswith('Neck')])).sum(1);side=rest&(hw_[r.T]>.35).all(1)&r.peach&(r.dist3<1.9)
    if side.sum()>8 and i not in('chloe',):
        old['indices']=add(r.T[rest&~side].astype(np.uint32).tobytes(),5125,'SCALAR',int((rest&~side).sum())*3,34963);g['materials'].append(dict(name=bm['name'].replace('_Skin','_Side'),doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(bm['pbrMetallicRoughness']['baseColorTexture']),metallicFactor=0,roughnessFactor=ro)));me['primitives'].append(dict(attributes=dict(old['attributes']),indices=add(r.T[side].astype(np.uint32).tobytes(),5125,'SCALAR',int(side.sum())*3,34963),material=len(g['materials'])-1))
    fi=add(TT.astype(np.uint32).tobytes(),5125,'SCALAR',len(TT)*3,34963);me['primitives'].append(dict(attributes=A_,indices=fi,material=fm))
    if i in TONE or ch_: o_=g['textures'][bm['pbrMetallicRoughness']['baseColorTexture']['index']];o_['source']=img(cv2.imencode('.jpg',r.tx,[1,93])[1].tobytes())
    if i=='body_bag':      # the old stand-in eye and its patch: he has a real one now
        for m_ in g['meshes']: m_['primitives']=[p for p in m_['primitives'] if 'orbital' not in g['materials'][p['material']]['name'] and 'optic' not in g['materials'][p['material']]['name']] or m_['primitives'][:0]
        bad=[k for k,m_ in enumerate(g['meshes']) if not m_['primitives']]
        for n in g['nodes']:
            if n.get('mesh') in bad: n.pop('mesh');n.pop('skin',None)
        keep=[k for k in range(len(g['meshes'])) if k not in bad];g['meshes']=[g['meshes'][k] for k in keep]
        for n in g['nodes']:
            if 'mesh' in n: n['mesh']=keep.index(n['mesh'])
    g['buffers'][0]={'byteLength':len(b)};js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    while len(b)%4: b.append(0)
    open(W+'ch/%s.face.glb'%i,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b))
    subprocess.run(['npx','gltfpack','-i',W+'ch/%s.face.glb'%i,'-o',out,'-cc','-kn','-km','-vtf','-ke'],check=True,capture_output=True);print(i,'front',int(front.sum()),'removed',int(kill.sum()),'rough %.2f'%ro,os.path.getsize(out)//1024,'KB',flush=True)
if __name__=='__main__':
    os.makedirs(W+'nf',exist_ok=True)
    for i in sys.argv[1:] or IDS: wrap(i,W+'nf/%s.glb'%i)
