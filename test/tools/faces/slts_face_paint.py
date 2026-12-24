import sys,json;from slts_face_lib import *
from slts_face_traces import T as CF
from slts_eye_art import art
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as ccs
from scipy.spatial import cKDTree
A=json.load(open(W+'ang.json'))
TONE=dict(mia=(1,.94,.89),lucien_reservation_mirage=(.72,.68,.63),nico_boundary_pusher=(.76,.70,.66),dark_humor=(.91,.88,.88),body_bag=(.90,.95,1.03),ivy_mercer=(.86,.85,.86),coworker=(1,.93,.85),broke_dreamer=(.92,.88,.86),camila_reyes=(.92,.89,.86),julian_softboi_savior=(.95,.92,.88),house_date=(.96,.91,.91))
G=lambda im,s:cv2.GaussianBlur(im,(0,0),s)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def skinny(o): o=o.astype(int);return (o[...,2]>62)&(o[...,2]-o[...,0]>22)&(o[...,2]>o[...,1]*1.1)&(o[...,1]>=o[...,0]-10)
def nblur(v,m,s): return G(v*(m[...,None] if v.ndim==3 else m),s)/np.maximum(G(m,s),1e-5)[(...,None) if v.ndim==3 else ...]
def poly(pts,h,w,k=8): m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[np.round(np.array(pts)*16).astype(np.int32)],255,cv2.LINE_AA,4);return m.astype(np.float32)/255
def smooth_poly(p,n=3):
    p=np.array(p,float)
    for _ in range(n): q=np.roll(p,-1,0);p=np.stack([.75*p+.25*q,.25*p+.75*q],1).reshape(-1,2)
    return p
class Face: pass
def run(i,dbg=True):
    c=CF[i];g,b,D,jn=load(i);d=D[0];P,N,UV,T=d['P'],d['N'],d['UV'],d['T'];yaw,cc=A[i][0],np.array(A[i][1:]);R=rot(yaw);V=view(P,cc,(yaw,0,0));tx=tex(g,b,d['m']);mx,ey,ea,eb,roll=c['e'];cr,sr=np.cos(np.radians(roll)),np.sin(np.radians(roll))
    hd=[k for k,x in enumerate(jn) if x.endswith('Head')][0]
    # ---------- skin tone, everywhere on the body
    if i in TONE:
        f=tx.astype(np.float32);ks=skinny(tx);id,bc,z=raster(V,T);o=sample(tx,interp(UV,T,id,bc));q=o[ey+60:ey+190,mx-150:mx+150];med=np.median(q[skinny(q)],0);cm=med/med.sum();ch=f/np.maximum(f.sum(-1,keepdims=True),1);near=np.exp(-(((ch-cm)/.055)**2).sum(-1))*sm(40,90,f[...,2]);near=G(near.astype(np.float32),1.2)[...,None];tx=np.clip(f*(1+(np.array(TONE[i][::-1])-1)*near),0,255).astype(np.uint8)
    # ---------- the face surface: a smooth sheet through the skin
    yy,xx=np.mgrid[0:SZ,0:SZ].astype(np.float32);nv=(N@R.T);id,bc,z=raster(V,T);o=sample(tx,interp(UV,T,id,bc));u=(xx-mx)*cr-(yy-ey)*sr;v=(xx-mx)*sr+(yy-ey)*cr      # u, v: the face's own axes (roll taken out)
    oval=((u/(eb+75))**2+(np.maximum(-(v+60),0)/260+np.maximum(v-60,0)/420)**2)<1
    sk=(skinny(o)&(id>=0)&oval).astype(np.float32);sk=cv2.erode(sk,np.ones((5,5)));z0=np.where(id>=0,z,0).astype(np.float32)
    S=nblur(z0,sk,30)
    for _ in range(3): w_=sk*np.exp(-(np.maximum(np.abs(z0-S)-10,0)/14)**2);S1=nblur(z0,w_,12);S2=nblur(z0,w_,40);k=np.clip(G(w_,12)/.3,0,1);S=S1*k+S2*(1-k)
    if c.get('sym'): k=sm(-20,-60,u);S=S*(1-k)+cv2.remap(S.astype(np.float32),f32(mx-u*cr+v*sr),f32(ey+u*sr+v*cr),1,borderMode=cv2.BORDER_REPLICATE)*k
    if c.get('nose'):                                                            # Reggie has only half a nose: a whole one
        nh,nt=c['nose'];hv=nh*(sm(-25,nt-8,v)**1.15)*(1-sm(nt+2,nt+24,v));wv_=15+.17*np.maximum(v+20,0);S0_=S.copy();flatn=G(S.astype(np.float32),26);wn=np.exp(-(u/70)**2)*sm(-40,-5,v)*sm(nt+45,nt+15,v);S=S*(1-wn)+(np.minimum(S,flatn)-8)*wn;S=(S+G((hv*np.exp(-(np.abs(u)/wv_)**2)+nh*.30*np.exp(-((np.abs(u)-25)/13)**2-((v-nt+4)/15)**2)).astype(np.float32),5)).astype(np.float32)
    tc=V[T].mean(1);ix=np.clip(tc[:,0].astype(int),0,SZ-1);iy=np.clip(tc[:,1].astype(int),0,SZ-1);dz=tc[:,2]-S[iy,ix];fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);fn[:,1]*=-1;fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-9);nz=nv[T].mean(1)[:,2]
    col=sample(tx,(UV[T]@np.array([.6,.2,.2]) if 0 else UV[T].mean(1))[None])[0];peach=skinny(col[None])[0]
    tu_=(tc[:,0]-mx)*cr-(tc[:,1]-ey)*sr;tv_=(tc[:,0]-mx)*sr+(tc[:,1]-ey)*cr
    face=oval[iy,ix]&(nz>.05)&((peach&(np.abs(dz)<np.where((np.abs(tu_)<110)&(tv_>0)&(tv_<230),95,c.get('pz',30))))|((dz<7)&(dz>-34)))
    if 'fw' in c: face&=(np.abs(tu_)<c['fw'])|(tv_>150)
    # crumbs: little loose pieces with face all round them (old brows, lashes, painted scraps) are laid down onto the face
    _,wv=np.unique(np.round(P*2e4).astype(np.int64),axis=0,return_inverse=True);wv=wv.ravel();nf=~face;TT_=wv[T[nf]];_,lb=ccs(coo_matrix((np.ones(2*len(TT_)),(np.r_[TT_[:,0],TT_[:,1]],np.r_[TT_[:,1],TT_[:,2]])),(wv.max()+1,)*2),directed=False);sz_=np.bincount(lb[TT_[:,0]],minlength=lb.max()+1);small=np.zeros(len(T),bool);small[np.where(nf)[0]]=sz_[lb[TT_[:,0]]]<c.get('cr',45)
    crumb=small&oval[iy,ix]&(np.abs(tu_)<eb+45)&((tv_<75)|((np.abs(tu_)>70)&(tv_<190)))&(tv_>-260)&(np.abs(dz)<70)&(i!='xavier')
    if crumb.any():
        vv_=np.unique(T[crumb]);V[vv_,2]=np.minimum(V[vv_,2],cv2.remap(S.astype(np.float32),f32(V[vv_,0])[None],f32(V[vv_,1])[None],1)[0]);P[vv_]=np.stack([(V[vv_,0]-SZ/2)/PX,(SZ/2-V[vv_,1])/PX,V[vv_,2]/PX],1)@R+cc
        flp=crumb&(((V[T[:,1],0]-V[T[:,0],0])*(V[T[:,2],1]-V[T[:,0],1])-(V[T[:,1],1]-V[T[:,0],1])*(V[T[:,2],0]-V[T[:,0],0]))>0);T[flp]=T[flp][:,::-1];face=face|crumb;nz=np.where(crumb,1.,nz);dz=np.where(crumb,0,dz)
    fid,fbc,fz=raster(V,T,face);flat=sample(tx,interp(UV,T,fid,fbc)).astype(np.float32);hit=(fid>=0)
    # ---------- clean skin
    good=(hit&skinny(flat)).astype(np.float32);msy=c.get('ms',(int(ey)+50,int(ey)+190));msx=c.get('mx_',(mx-160,mx+160));q=flat[msy[0]:msy[1],msx[0]:msx[1]];gq=good[msy[0]:msy[1],msx[0]:msx[1]]>0;med=np.median(q[gq],0);ref=med
    dist=np.sqrt((((flat-med)/np.array([38,38,48]))**2).sum(-1));inn=(np.abs(np.abs(u)-(ea+eb)/2)<(eb-ea)/2+28)&(v>-46)&(v<44);good=good*np.exp(-np.maximum(dist-.4,0)**2*1.6)*(~inn);good=cv2.erode(good,np.ones((7,7)))
    base=nblur(flat,good,26);wide=nblur(flat,good,70);k=np.clip(G(good,26)/.12,0,1)[...,None];base=base*k+(wide*.5+med*.5)*(1-k)
    # where: the band of eyes and brows, whole; forehead and cheeks, only what isn't skin
    x_=np.abs(u);top=c.get('top',300)
    band=sm(eb+66,eb+34,x_)*sm(-150,-118,v)*sm(c.get('vb',62)+20,c.get('vb',62)-10,v)*(1-sm(62,44,x_)*sm(8,34,v)*1.)      # not the bridge of the nose below the eyes
    band=band*(1-sm(eb+2,eb+38,x_)*sm(-62,-100,v))
    for (a0,a1,b0,b1) in c.get('xb',[]): band=np.maximum(band,sm(a0-8,a0+8,u)*sm(a1+8,a1-14,u)*sm(b0-8,b0+8,v)*sm(b1+8,b1-20,v))
    # thin cracks where pieces of the old picture met
    md_=np.stack([cv2.medianBlur(flat[...,k_].clip(0,255).astype(np.uint8),25) for k_ in range(3)],-1).astype(np.float32);crk=np.abs(flat-md_).max(-1)>5;crk&=np.abs(flat-md_).max(-1)<46;keep_=(sm(120,95,x_)*sm(70,95,v)>.5)|(~hit);crk=G(cv2.dilate((crk&~keep_).astype(np.float32),np.ones((5,5))),2)[...,None];crk=np.clip(crk*1.3,0,1)*(np.abs(v)<330)[...,None];flat=flat*(1-crk)+md_*crk
    lum=flat@np.array([.07,.72,.21]);lb=base@np.array([.07,.72,.21]);dark=sm(.10,.24,1-lum/np.maximum(lb,1))+sm(.12,.3,lum/np.maximum(lb,1)-1);nose=sm(105,80,x_)*sm(c.get('ns',35)-15,c.get('ns',35)+15,v);spot=np.clip(dark,0,1)*sm(0,30,yy-top-(15 if 'sx' in c else 120)*np.clip(x_/(eb+30),0,1.2)**4)*sm(eb+50+c.get('sx',0),eb+25+c.get('sx',0),x_)*sm(c.get('low',190),c.get('low',190)-40,v)*(1-nose)
    spot=np.clip(G(cv2.dilate(spot.astype(np.float32),np.ones((9,9))),3)*1.25,0,1);wt=np.maximum(band,spot)[...,None].astype(np.float32);fine=flat-nblur(flat,np.ones((SZ,SZ),np.float32),3)
    skin=flat*(1-wt)+base*wt
    # soft form: a little depth in the socket, warmth on the cheeks for the women
    soc=np.exp(-((x_-(ea-6))/46)**2-((v+34)/40)**2)*.09*(1-.0);skin=skin*(1-soc[...,None]*np.array([1.15,1.05,.8]))
    out=skin.copy();ink=np.zeros((SZ,SZ),np.float32)
    # ---------- their own drawn eyes
    if 'o' in c:
        im,(ax_,ay_)=art(i);h0,w0=200,260;cp=cv2.copyMakeBorder(im,200,200,200,200,cv2.BORDER_REPLICATE)[ay_+200:ay_+400,ax_+200:ax_+460].astype(np.float32);X4=4;cp=cv2.resize(cp,(w0*X4,h0*X4),interpolation=cv2.INTER_CUBIC);cp=np.clip(cp,0,255)
        O=smooth_poly(c['o'],2);flip=c.get('f',0);oi=np.array(c['o'][0]);oo=np.array(max(c['o'],key=lambda q:abs(q[0]-c['o'][0][0])));open_=poly(np.array(O)*X4,h0*X4,w0*X4);B=smooth_poly(c['b'],2);brow=poly(B*X4,h0*X4,w0*X4)
        up,dn,sd=c.get('up',25),c.get('dn',14),c.get('out',26);om=(open_>.5).astype(np.uint8);reg=np.zeros_like(om)
        gy,gx=np.mgrid[0:h0*X4,0:w0*X4];px=np.zeros_like(om)
        K=np.zeros(((up+dn)*X4+1,2*sd*X4+1),np.uint8);cv2.ellipse(K,(sd*X4,up*X4),(sd*X4,up*X4),0,180,360,1,-1);cv2.ellipse(K,(sd*X4,up*X4),(sd*X4,dn*X4),0,0,180,1,-1);reg=cv2.dilate(om,K[::-1,::-1],anchor=(sd*X4,dn*X4))
        reg=reg.astype(np.float32)*(1-cv2.dilate(brow,np.ones((5*X4,5*X4))))
        for (a0,b0,a1,b1) in c.get('no',[]): reg[int(b0*X4):int(b1*X4),int(a0*X4):int(a1*X4)]=0
        reg=G(reg,1.6*X4/2)
        cs=skinny(cp)&(open_<.1)&(brow<.1);cl=cp@np.array([.07,.72,.21]);rr=cs&(reg>.3);mS=np.percentile(cl[rr],62) if rr.sum()>99 else 100;cs=cs&(cl>mS*.72)&(cl<mS*1.35);As=np.median(cp[cs&(cv2.dilate(om,np.ones((60*X4+1,60*X4+1)))>0)],0);F=cp/As[None,None];Fl=cl/(As@np.array([.07,.72,.21]))
        dk=sm(.86,.55,Fl);IN=np.minimum(F,1)*1.;INK=1-(1-IN)*dk[...,None]                                          # lids, lashes, folds: how much darker than her skin the drawing is
        bk=cp[(brow>.9)&(Fl<.5)];bc_=np.median(bk,0) if len(bk) else np.array([20,16,18.]);btex=np.where((Fl<.6)[...,None],cp,bc_[None,None]);btex=btex*.6+bc_*.4
        # iris, read off the drawing ring by ring
        ixx,iyy,ir=c['i'];rad=np.hypot(gx/X4-ixx,gy/X4-iyy)/ir;low=(gy/X4>iyy+ir*.05)&(open_>.95)&(Fl<4);prof=[]
        for k in range(12):
            m=low&(rad>k/12)&(rad<=(k+1)/12);pv=cp[m];prof.append(np.median(pv,0) if len(pv)>15 else (prof[-1] if prof else np.array([20,20,30.])))
        prof=np.array(prof);bright=prof[np.argmax(prof[4:10].sum(1))+4]
        scl=np.array([226,232,240.])*.94
        slope=np.arctan2(oo[1]-oi[1],oo[0]-oi[0]) if not flip else np.arctan2(oo[1]-oi[1],oi[0]-oo[0]);wid=np.linalg.norm(oo-oi);sc=(eb-ea)/wid/np.cos(np.radians(5));tilt=np.radians(-(7 if c.get('w') else 4));vv=c.get('v',1.)
        BL=np.array(c['b']);rel=(BL-oi)*[(-1 if flip else 1),1];ca,sa=np.cos(-slope),np.sin(-slope);rot2=lambda q:np.stack([q[...,0]*ca-q[...,1]*sa,q[...,0]*sa+q[...,1]*ca],-1);rb=rot2(rel)*sc;x0,x1=rb[:,0].min(),rb[:,0].max();bin_,bout=ea-c.get('bi',26),eb+c.get('bo',22);brr=np.tan(np.radians(c.get('br',-8)))
        for sgn in(1,-1):
            # flat view -> drawing
            uu=u*sgn;p=uu-ea;q=v-(4 if c.get('w') else 2);ct,st=np.cos(-tilt),np.sin(-tilt);p1=p*ct-q*st;q1=(p*st+q*ct)
            ax=p1/sc;ay=q1/sc/vv;ic,is_=np.cos(slope),np.sin(slope);sx=(ax*ic-ay*is_)*(-1 if flip else 1)+oi[0];sy=ax*is_+ay*ic+oi[1];mpx,mpy=f32(sx*X4-.5),f32(sy*X4-.5);rm=lambda a,bv=0:cv2.remap(a.astype(np.float32),mpx,mpy,cv2.INTER_AREA if 0 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=bv)
            ok=(uu>8);op=rm(G(open_,1.5))*ok;rg=rm(reg)*ok*(1-op);inkm=np.stack([rm(G(INK[...,k].astype(np.float32),1.5),1.) for k in range(3)],-1)
            out=out*(1-(1-inkm)*rg[...,None]);ink=np.maximum(ink,rg)
            # the eyeball: white, shade under the lid, iris in the middle
            ocx=(ea+eb)/2*1.0;gz=c.get('gaze',-3);icx=(eb-ea)*np.cos(tilt)*.5+gz;icy=((iyy-oi[1])*ca+(ixx-oi[0])*(-1 if flip else 1)*sa)*sc*vv;irr=ir*sc*c.get('ir',1.)
            # keep the iris hanging from the upper lid, just touching the lower
            colx=int(np.clip(mx+(ea+icx*np.cos(tilt))*sgn*cr,0,SZ-1));ys_=np.where(op[:,max(colx-3,0):colx+4].mean(1)>.5)[0]
            if len(ys_)<4: print(i,'no eye opening found');continue
            t_,b_=ys_[0],ys_[-1];hgt=b_-t_;irr=min(irr,(eb-ea)*.27);irr=max(irr,hgt*.56);yc=b_-irr*.93 if hgt<irr*1.86 else (t_+b_)/2-irr*.05
            rx=(xx-colx)/irr;ry=(yy-yc)/irr;rd=np.hypot(rx,ry);dl=np.zeros((SZ,SZ),np.float32);tm=np.maximum.accumulate(op>.5,0);dl=np.cumsum(tm,0).astype(np.float32)
            ball=np.ones((SZ,SZ,3),np.float32)*scl;edge=sm(0,1,np.abs(uu-(ea+eb)/2)/((eb-ea)/2));ball*=(1-.22*edge**3)[...,None];ball*=(1-.38*sm(hgt*.42,hgt*.16,dl))[...,None]*np.array([1,.985,.98])
            pi=np.clip(rd*12-.5,0,11);lo=pi.astype(int);fr=(pi-lo)[...,None];iris=prof[lo]*(1-fr)+prof[np.minimum(lo+1,11)]*fr;gl=np.exp(-((rx)/.62)**2-((ry-.42)/.34)**2);iris=np.maximum(iris,bright*.55);iris=iris*(.8+.5*gl[...,None]);ang=np.arctan2(ry,rx);iris*=(1+.10*np.sin(ang*23)*sm(.3,.6,rd)*(ry>-.2))[...,None];iris*=(1-.55*sm(.05,-.75,ry))[...,None]
            iris=iris*(1-.72*sm(.80,.95,rd))[...,None];pu=sm(.42,.34,rd)[...,None];iris=iris*(1-pu)+np.array([14,9,10.])*pu;im_=sm(1.03,.97,rd)[...,None];ball=ball*(1-im_)+iris*im_
            h1=sm(1.15,.8,np.hypot((rx+.34)/.20,(ry+.36)/.20))[...,None];h2=sm(1.2,.7,np.hypot((rx-.36)/.10,(ry-.34)/.10))[...,None]*.75;ball=ball*(1-h1)+np.array([250,252,255.])*h1;ball=ball*(1-h2)+np.array([235,240,245.])*h2
            out=out*(1-op[...,None])+ball*op[...,None];ink=np.maximum(ink,op)
            # brow
            t=(uu-bin_)/(bout-bin_);bx=(x0+t*(x1-x0));by=(v-c.get('by',0 if c.get('w') else 10)-brr*(uu-(bin_+bout)/2)*1.)/vv**.5+0*uu;bxx=bx/sc;byy=(by+ (ea*0))/sc;sx=(bxx*ic-byy*is_)*(-1 if flip else 1)+oi[0];sy=bxx*is_+byy*ic+oi[1];mpx,mpy=f32(sx*X4-.5),f32(sy*X4-.5);bm=rm(G(brow,2.))*ok*c.get('ba',.96);bt=np.stack([rm(btex[...,k]) for k in range(3)],-1);out=out*(1-bm[...,None])+bt*bm[...,None];ink=np.maximum(ink,bm)
    if c.get('nose'):
        nt=c['nose'][1];sd=np.exp(-((np.abs(u)-30)/13)**2)*sm(10,nt-20,v)*sm(nt+26,nt+4,v)*.10+np.exp(-(u/30)**2-((v-nt-20)/11)**2)*.18;out=out*(1-sd[...,None]*np.array([1.15,1.05,.85]));no_=np.exp(-((np.abs(u)-15)/8)**2-((v-nt-10-.02*(np.abs(u)-15)**2)/4)**2)[...,None]*.75;out=out*(1-no_)+np.array([38,34,70.])*no_
    if 'm' in c:                                                                 # a mouth of its own: the old one was a few smeared squares
        qx,qy,hw,cu,w_=c['m'];X_=(xx-qx)/hw;ml=qy-cu*X_**2+(2.2 if not w_ else 3)*np.exp(-(X_/.22)**2);pt=sm(1.5,1.1,np.abs(X_))*sm(qy-46,qy-30,yy)*sm(qy+52,qy+34,yy);out=out*(1-pt[...,None])+nblur(flat,(good*(1-pt)).astype(np.float32),34)*pt[...,None]
        lip=np.array([.80,.72,.92]) if w_ else np.array([.80,.80,.92]);uh=(15 if w_ else 10)*np.maximum(1-X_**2,0)**.8*(1-.22*np.exp(-(X_/.16)**2));lh=(20 if w_ else 14)*np.maximum(1-(X_/.86)**2,0)**.7;ul=sm(-uh-1.5,-uh+1.5,yy-ml)*sm(1.5,-1.5,yy-ml)*(np.abs(X_)<1);ll=sm(-1.5,1.5,yy-ml)*sm(lh+2.5,lh-2.5,yy-ml)*(np.abs(X_)<.9)
        for a_,k_ in((ul,.86),(ll,1.)): a_=G(a_.astype(np.float32),1.2)[...,None]*(.95 if w_ else .6);out=out*(1-a_)+out*lip*k_*a_
        ln=sm(2.4*(1-.35*np.abs(X_))+1.2,.6,np.abs(yy-ml))*sm(1.04,.98,np.abs(X_));out=out*(1-ln[...,None]*.85)+np.array([34,30,70.])*ln[...,None]*.85;hl=np.exp(-(X_/.3)**2-((yy-ml-lh.max()*.5)/4)**2)*(26 if w_ else 10);out=out+hl[...,None]
    r=Face();r.__dict__.update({k:v_ for k,v_ in locals().items() if k!='r'});return r
if __name__=='__main__':
    ids=sys.argv[1:] or [x for x in IDS];L_=[]
    for i in ids:
        r=run(i);o=r.o.copy();o[r.id<0]=(184,160,184);n=r.out.clip(0,255).astype(np.uint8).copy();n[~r.hit]=(150,190,150)
        fr=o.copy();vis=(r.hit)&((r.id==r.fid)|(r.z-r.S<9));fr[vis]=r.out.clip(0,255).astype(np.uint8)[vis]
        y0=int(np.clip(r.ey-260,0,560));t=np.hstack([q[y0:y0+640,mx0:mx0+640] for mx0 in [int(np.clip(r.mx-320,0,560))] for q in(o,n,fr)]);t=cv2.resize(t,(990,330),interpolation=cv2.INTER_AREA);cv2.putText(t,i,(6,322),2,.7,(255,255,255),2,16);L_.append(t)
    if len(L_)%2:L_.append(np.zeros_like(L_[0]))
    for k in range(0,len(L_),10): cv2.imwrite('pp%d.jpg'%(k//10),np.vstack([np.hstack(L_[j:j+2]) for j in range(k,min(k+10,len(L_)),2)]))
