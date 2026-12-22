"""Seat a fitted hair piece on Amy's head: python3 slts_hair_seat.py <hair.raw.glb> <out.glb> <head.raw.glb> [option=value ...]
Inputs are unpacked first: npx gltfpack -i <piece>.glb -o <piece>.raw.glb -noq -kn -km -ke -si 1   (see README, "Seating the cap")"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, slts_hair_lib as L
from scipy.spatial import cKDTree
def raw(path):
    g,b=L.load(path); nd=[n for n in g['nodes'] if 'mesh' in n][0]; s=np.array(nd.get('scale',[1,1,1]));t=np.array(nd.get('translation',[0,0,0])); out=[]
    for p in g['meshes'][nd['mesh']]['primitives']:
        a=p['attributes']; d={k:L.acc(g,b,a[v]).astype(float) for k,v in dict(P='POSITION',N='NORMAL',J='JOINTS_0',W='WEIGHTS_0',UV='TEXCOORD_0',C='COLOR_0').items() if v in a}
        d['P']=d['P']*s+t; d['T']=L.acc(g,b,p['indices'])[:,0].astype(int).reshape(-1,3); d['m']=g['materials'][p['material']]; out.append(d)
    return g,b,out
def main():
    def arg(k,d): return next((type(d)(a.split('=')[1]) for a in sys.argv[4:] if a.startswith(k+'=')), d)
    C=np.array([0.002,0.855,0.012])
    g,b,H=raw(sys.argv[1]); B=raw(sys.argv[3])[2]
    def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
    n=6000; i=np.arange(n)+.5; ph=np.arccos(1-2*i/n); th=np.pi*(1+5**.5)*i
    D=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1); tree=cKDTree(D)
    def samp(ds):   # points spread over the triangles
        out=[]
        for d in ds:
            P=d['P'][d['T']]
            for a in ((1,0,0),(0,1,0),(0,0,1),(.33,.33,.34),(.5,.5,0),(0,.5,.5),(.5,0,.5)): out.append(np.einsum('k,nkj->nj',np.array(a),P))
        return np.concatenate(out)
    def polar(P): v=P-C; r=np.linalg.norm(v,axis=1); return r,v/np.maximum(r,1e-9)[:,None]
    def field(P,deg,q):
        r,u=polar(P); ok=r<.16; r,u=r[ok],u[ok]; t=cKDTree(u); o=np.full(n,np.nan)
        for k,l in enumerate(t.query_ball_point(D,2*np.sin(np.radians(deg)/2))):
            if l: o[k]=np.percentile(r[l],q)
        return o
    def smooth(f,deg,w=None):
        ok=~np.isnan(f); w=ok*1. if w is None else ok*w; f0=np.where(ok,f,0); dd=2-2*D@D.T; s=np.radians(deg); K=np.exp(-dd/(2*s*s)); return (K@(f0*w))/np.maximum(K@w,1e-9)
    def at(f,u):
        d,j=tree.query(u,k=6); w=1/(d+.01)**2; return (f[j]*w).sum(1)/w.sum(1)
    skin=samp(B[:2]); Rs=smooth(field(skin,4,92),3)
    Rin=smooth(field(samp(H[:1]),arg('cone',6.),arg('q',4.)),arg('blur',7.))
    gap=arg('gap',.002); thick=arg('thick',.8); drop=np.radians(arg('drop',0.))
    d=H[0]; P=d['P'].copy(); r,u=polar(P)
    rs,ri=at(Rs,u),at(Rin,u); ri=np.maximum(ri,rs)
    w=sm(arg('y0',.80),arg('y1',.875),P[:,1])
    r2=rs+gap+(r-ri)*thick; r2=np.maximum(r2,rs+gap*.5)
    rn=np.where(r>ri-.02,r*(1-w)+r2*w,r)
    # front: turned down her forehead, so the hairline sits where the roots' edge is
    if drop:
        f=w*sm(arg('fz0',-.5),arg('fz1',.6),u[:,2])*sm(-.2,.25,u[:,1])*(1-sm(.75,.98,u[:,1])); a=drop*f; y,z=u[:,1].copy(),u[:,2].copy(); u=np.stack([u[:,0],y*np.cos(a)-z*np.sin(a),z*np.cos(a)+y*np.sin(a)],1)
        rs2=at(Rs,u); rn=np.where(f>0,rn-rs*w+rs2*w,rn)
    Q=C+u*rn[:,None]
    print('moved mm: median %.1f max %.1f'%(np.median(np.linalg.norm(Q-P,axis=1))*1000,np.linalg.norm(Q-P,axis=1).max()*1000),'top',P[:,1].max(),Q[:,1].max())
    # spike=<y>: one lock hangs down the middle of her forehead; what is below this height keeps a quarter of its length
    sp=arg('spike',0.)
    if sp:
        k=(np.abs(Q[:,0]-C[0])<.013)&(Q[:,2]>.05)&(Q[:,1]<sp)&(P[:,1]>.86); q=Q[k]; q[:,1]=sp-(sp-q[:,1])*.25; r_,u_=polar(q); q=C+u_*np.maximum(r_,at(Rs,u_)+.003)[:,None]; Q[k]=q
    # armpit=<y>: hair in front of her shoulders below this height is only scraps that come out under her arms
    ap=arg('armpit',0.)
    if ap:
        t=P[d['T']]; cen=t.mean(1); line=ap+arg('rag',0.)*np.sin(cen[:,0]*420+cen[:,2]*260)
        bad=(cen[:,1]<line)&((cen[:,2]>arg('armz',-.02))|((np.abs(cen[:,0]-C[0])>arg('armx',9.))&(cen[:,2]>-.095)))
        # what the cut leaves hanging in the air: small loose pieces near it
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        T_=d['T'][~bad]; _,iv=np.unique(np.round(P,5),axis=0,return_inverse=True); iv=iv.reshape(-1); E=iv[T_]; m_=iv.max()+1
        _,lab=connected_components(coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,2]])),shape=(m_,m_)),False); cnt=np.bincount(lab[E[:,0]],minlength=lab.max()+1)
        lo=np.zeros(len(bad),bool); lo[~bad]=cnt[lab[E[:,0]]]<arg('loose',60); bad|=lo&(cen[:,1]<ap+.03)&((cen[:,2]>-.06)|(np.abs(cen[:,0])>.06))
        print('scraps cut:',bad.sum(),'triangles'); d['T']=d['T'][~bad]
    # normals: weld by position for smooth shading across texture seams
    _,inv=np.unique(np.round(P,6),axis=0,return_inverse=True); inv=inv.reshape(-1)
    def norms(X):
        fn=np.cross(X[d['T'][:,1]]-X[d['T'][:,0]],X[d['T'][:,2]]-X[d['T'][:,0]]); N=np.zeros((inv.max()+1,3))
        for k in range(3): np.add.at(N,inv[d['T'][:,k]],fn)
        N=N[inv]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
    N=norms(Q); s=np.sign((norms(P)*d['N']).sum(1)); N*=np.where(s==0,1,s)[:,None]
    still=np.linalg.norm(Q-P,axis=1)<1e-5; N[still]=d['N'][still]
    names=L.base_skeleton()[2]; jn=[g['nodes'][j]['name'] for j in g['skins'][0]['joints']]; assert set(jn)<=set(names)
    re=np.array([names.index(x) for x in jn]); prims=[]
    # lining=<y>: the lining (her scalp in the hair's colour) ends here; lower down it showed as a pale haze on her cardigan
    if arg('lining',0.) and len(H)>1: x=H[1]; x['T']=x['T'][x['P'][x['T']][...,1].min(1)>arg('lining',0.)]
    for k,x in enumerate(H):
        m=x['m']; p=dict(P=Q if k==0 else x['P'],N=N if k==0 else x['N'],UV=x.get('UV'),T=x['T'],J=re[x['J'].astype(int)],W=x['W'],C=x.get('C'),name=m['name'],rough=m['pbrMetallicRoughness']['roughnessFactor'],double=m.get('doubleSided',False),blend=m.get('alphaMode')=='BLEND')
        if 'baseColorTexture' in m['pbrMetallicRoughness']: p['jpg']=L.image_bytes(g,b,m['pbrMetallicRoughness']['baseColorTexture']['index'])[0]
        prims.append(p)
    L.write_part(sys.argv[2],prims,H[0]['m']['name'])

if __name__ == '__main__': main()
