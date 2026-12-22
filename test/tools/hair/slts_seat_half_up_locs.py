"""Half-Up Long Locs on her head (Dec 21, second pass; replaces slts_hair_seat.py for this style): cap seated on her skull, ponytail
moved in one piece so it keeps its shape, locs added at her temples. Run in a folder holding amy_hair_026_half_up_locs.raw.glb and
amy_head_bald.raw.glb (both as in c644048, unpacked): python3 slts_seat_half_up_locs.py <out.glb>"""
from slts_head_flat import *
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
import sys
def arg(k,d):return next((float(a.split('=')[1]) for a in sys.argv[2:] if a.startswith(k+'=')),d)
C=np.array([.002,.855,.012]);sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
g,b,H=raw('amy_hair_026_half_up_locs.raw.glb');B=raw('amy_head_bald.raw.glb')[2]
n=6000;i=np.arange(n)+.5;ph=np.arccos(1-2*i/n);th_=np.pi*(1+5**.5)*i;D=np.stack([np.cos(th_)*np.sin(ph),np.cos(ph),np.sin(th_)*np.sin(ph)],1);tree=cKDTree(D)
def samp(ds):
    o=[]
    for d in ds:
        P=d['P'][d['T']]
        for a in((1,0,0),(0,1,0),(0,0,1),(.33,.33,.34),(.5,.5,0),(0,.5,.5),(.5,0,.5)):o.append(np.einsum('k,nkj->nj',np.array(a),P))
    return np.concatenate(o)
def polar(P):v=P-C;r=np.linalg.norm(v,axis=1);return r,v/np.maximum(r,1e-9)[:,None]
def field(P,deg,q):
    r,u=polar(P);k=r<.16;r,u=r[k],u[k];t=cKDTree(u);o=np.full(n,np.nan)
    for j,l in enumerate(t.query_ball_point(D,2*np.sin(np.radians(deg)/2))):
        if l:o[j]=np.percentile(r[l],q)
    return o
def smooth(f,deg):
    ok=~np.isnan(f);f0=np.where(ok,f,0);s=np.radians(deg);K=np.exp(-(2-2*D@D.T)/(2*s*s));return(K@f0)/np.maximum(K@(ok*1.),1e-9)
def at(f,u):d,j=tree.query(u,k=6);w=1/(d+.01)**2;return(f[j]*w).sum(1)/w.sum(1)
Rs=smooth(field(samp(B[:2]),4,92),3);Rin=smooth(field(samp(H[:1]),6,4),7)
d=H[0];P=d['P'].copy();T=d['T'].copy();gap=.002
def seat(P):
    r,u=polar(P);rs,ri=at(Rs,u),at(Rin,u);ri=np.maximum(ri,rs);w=sm(.80,.875,P[:,1]);r2=np.maximum(rs+gap+(r-ri)*.9,rs+.001);rn=np.where(r>ri-.02,r*(1-w)+r2*w,r)
    f=w*sm(-.5,.6,u[:,2])*sm(-.2,.25,u[:,1])*(1-sm(.75,.98,u[:,1]));a=np.radians(22)*f;y,z=u[:,1].copy(),u[:,2].copy();u2=np.stack([u[:,0],y*np.cos(a)-z*np.sin(a),z*np.cos(a)+y*np.sin(a)],1);rn=np.where(f>0,rn-rs*w+at(Rs,u2)*w,rn)
    return C+u2*rn[:,None],r-ri
TIE=np.array([.002,.962,-.006]);TIE2=seat(TIE[None])[0][0];TT=TIE2-TIE;print('tie',TIE,'->',TIE2)
Q,h=seat(P)
# the ponytail and the outer locs behind it keep their own shape: they move down in one piece, easing off along their length
back=sm(.012,-.014,P[:,2]);g1=sm(arg('h0',.010),arg('h1',.030),h)*back*sm(.80,.86,P[:,1]);top=sm(.963,.975,P[:,1]);g1=np.maximum(g1,top)
g1=np.maximum(g1,back*(1-sm(.80,.86,P[:,1])))                    # lengths
side=sm(-.05,-.02,P[:,2]);fade=(1-side)*(arg('tail',.25)+(1-arg('tail',.25))*sm(.64,.93,P[:,1]))+side*sm(.80,.93,P[:,1])
R=P+TT*fade[:,None]
pf=arg('puff',1.12);above=sm(-.004,.010,P[:,1]-TIE[1]+np.maximum(0,(TIE[2]-P[:,2]))*.55)*sm(.90,.95,P[:,1]);R=np.where(above[:,None]>0,TIE2+(R-TIE2)*(1+(pf-1)*above)[:,None],R)
Q=Q*(1-g1)[:,None]+R*g1[:,None]
# nothing under her skin
r,u=polar(Q);rs=at(Rs,u);k=(P[:,1]>.80)&(polar(P)[0]>at(Rs,polar(P)[1])-.002)&(r<rs+.0015);Q[k]=C+u[k]*(rs[k]+.0015)[:,None]
k=(np.abs(Q[:,0]-C[0])<.013)&(Q[:,2]>.05)&(Q[:,1]<.878)&(P[:,1]>.86);q=Q[k];q[:,1]=.878-(.878-q[:,1])*.25;r_,u_=polar(q);Q[k]=C+u_*np.maximum(r_,at(Rs,u_)+.003)[:,None]
# scraps
t=P[T];cen=t.mean(1);_,iv=np.unique(np.round(P,5),axis=0,return_inverse=True);iv=iv.reshape(-1)
def comp(T):
    E=iv[T];m=iv.max()+1;_,l=connected_components(coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,2]])),shape=(m,m)),False);c=np.bincount(l[E[:,0]],minlength=l.max()+1);return l[E[:,0]],c
bad=(cen[:,1]<.75)&(cen[:,2]>-.045);T=T[~bad];cen=cen[~bad];l,c=comp(T);lo=(c[l]<150)&(cen[:,1]<.78)&((cen[:,2]>-.06)|(np.abs(cen[:,0])>.06));T=T[~lo];cen=cen[~lo]
if arg('dbg',0):
    l,c=comp(T);ear=(np.abs(cen[:,0])>.04)&(cen[:,2]>-.035)&(cen[:,2]<.04)&(cen[:,1]>.775)&(cen[:,1]<.885)
    for j in np.unique(l[ear]):
        w=l==j;print(j,'tris',c[j],'in ear',(w&ear).sum(),cen[w].min(0).round(3),cen[w].max(0).round(3))
ex=arg('ear',0)
if ex:
    l,c=comp(T);tx=cv2.imdecode(np.frombuffer(L.image_bytes(g,b,0)[0],np.uint8),0);uv=d['UV'][T].mean(1);N=tx.shape[0];lum=tx[(uv[:,1]*N).astype(int)%N,(uv[:,0]*N).astype(int)%N].astype(float)
    ear=(np.abs(cen[:,0]-C[0])>.04)&(cen[:,2]>-.034)&(cen[:,2]<.04)&(cen[:,1]>.79)&(cen[:,1]<.882);cl=np.bincount(l,weights=lum)/np.maximum(np.bincount(l),1)
    rm=ear&((c[l]<400)|(lum<ex));print('dark scraps by her ears',rm.sum());T=T[~rm];cen=cen[~rm]
# more locs: the ones she already has at the front, turned round the tie to her temples, each starting at the hairline there
X=dict(P=Q,UV=d['UV'],J=d['J'],W=d['W'],C=d['C']);Tn=[T];off=len(P);add={k:[] for k in X}
tv=TIE2-C;tv/=np.linalg.norm(tv);e1=np.array([0,0,1.])-tv*tv[2];e1/=np.linalg.norm(e1);e2=np.cross(e1,tv)*1.
def pol(P):r,u=polar(P);a=np.arccos(np.clip(u@tv,-1,1));return a,np.arctan2(u@e2,u@e1),r-at(Rs,u)
def dirs(a,be):return np.cos(a)[:,None]*tv+np.sin(a)[:,None]*(np.cos(be)[:,None]*e1+np.sin(be)[:,None]*e2)
def hairline(be):
    A=np.linspace(.2,2.2,160);U=dirs(np.repeat(A[None],len(be),0).reshape(-1),np.repeat(be,160));S=C+U*at(Rs,U)[:,None];y=(S[:,1]-L.hairline_y(S)).reshape(len(be),160);j=np.argmax(y<0,1);return A[j]
a,be,hh=pol(Q);front=(P[:,2]>TIE[2]-.002)&(P[:,1]<.975)&(P[:,1]>.86)
print('e2.x',e2[0])
bs=np.degrees(be);tf=front[T].all(1);tb=bs[T].mean(1);ta=a[T].mean(1)
al_edge=np.array([np.percentile(ta[tf&(np.abs(tb-x)<5)],99) for x in range(-60,61,5)])
def edge(x):return np.interp(np.abs(x),np.arange(0,61,5),(al_edge[12:]+al_edge[12::-1])/2)
S0,S1=arg('s0',6),arg('s1',36)
for sg in(1,-1):
    for d0 in [arg('b0',44),arg('b1',74)]+([arg('b2',104)] if arg('b2',0) else []):
        w=tf&(tb*sg>S0)&(tb*sg<S1)&(ta>.05);vs=np.unique(T[w]);re=-np.ones(len(P),int);re[vs]=np.arange(len(vs))
        bn=np.radians(sg*(d0+(bs[vs]*sg-S0)));k=(hairline(bn)+arg('low',.02))/edge(bs[vs]);an=a[vs]*(1+(k-1)*sm(.1,.7,a[vs]));U=dirs(an,bn);H1=np.clip(hh[vs],0,.03)*arg('hk',.6)*(1-.25*sm(.5,1.1,an));NP=C+U*(at(Rs,U)+.0015+H1)[:,None]
        add['P'].append(NP)
        for kk in('UV','J','W','C'):add[kk].append(d[kk][vs])
        Tn.append(re[T[w]]+off);off+=len(vs)
X={k:np.concatenate([X[k]]+add[k]) for k in X};head=L.base_skeleton()[2]
names=head;jn=[g['nodes'][j]['name'] for j in g['skins'][0]['joints']];re=np.array([names.index(x) for x in jn]);hi=[k for k,x in enumerate(jn) if x.endswith('Head')][0]
X['J'][len(P):]=0;X['J'][len(P):,0]=hi;X['W'][len(P):]=0;X['W'][len(P):,0]=1;X['C'][len(P):,3]=0
T=np.concatenate(Tn);PP_=np.concatenate([P,X['P'][len(P):]]);
_,iv=np.unique(np.round(X['P'],6),axis=0,return_inverse=True);iv=iv.reshape(-1);fn=np.cross(X['P'][T[:,1]]-X['P'][T[:,0]],X['P'][T[:,2]]-X['P'][T[:,0]]);N=np.zeros((iv.max()+1,3))
for k in range(3):np.add.at(N,iv[T[:,k]],fn)
N=N[iv];N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
fo=np.cross(P[d['T'][:,1]]-P[d['T'][:,0]],P[d['T'][:,2]]-P[d['T'][:,0]]);print('winding agrees',((fo*d['N'][d['T'][:,0]]).sum(1)>0).mean())
used=np.unique(T);re2=-np.ones(len(X['P']),int);re2[used]=np.arange(len(used));T=re2[T];pr=[]
m=H[0]['m'];pr.append(dict(P=X['P'][used],N=N[used],UV=X['UV'][used],T=T,J=re[X['J'][used].astype(int)],W=X['W'][used],C=X['C'][used],name=m['name'],rough=.62,double=True,jpg=L.image_bytes(g,b,0)[0]))
x=H[1];tt=x['T'][x['P'][x['T']][...,1].min(1)>.785];pr.append(dict(P=x['P'],N=x['N'],T=tt,J=re[x['J'].astype(int)],W=x['W'],C=x['C'],name=x['m']['name'],rough=.7,double=False,blend=True))
L.write_part(sys.argv[1],pr,'Amy_Hair_Half_Up_Locs');print('triangles',len(T))
