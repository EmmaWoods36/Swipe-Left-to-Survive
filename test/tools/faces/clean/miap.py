"""Mia keeps the shape of her own face; her skin is cleaned and her eyes are bigger (Dec 24). A thin sheet follows the old face and fades out at its edges.
python3 miat.py -> ch/mia.painted.glb (then hairb.py)"""
import json,struct,paintf
paintf.TONE.pop('mia',None)
from paintf import *
import mia as M
from fcm import facemask
from mia import curve,poly,stroke,ell,rgb
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as ccs
S_=M.S_;sm=M.sm;G3=M.G;yy,xx,U=M.yy,M.xx,M.U
def paint(base):
    im=base.copy();al=np.zeros(im.shape[:2],np.float32)
    def put(m,c,a=1.,cover=True):
        nonlocal im,al;m=np.clip(m*a,0,1);im=im*(1-m[...,None])+(c if getattr(c,'ndim',1)==3 else np.asarray(c,np.float32))*m[...,None]
        if cover: al=np.maximum(al,m)
    INK=rgb(42,22,22)
    for s in(1,-1):
        P=lambda L:[(s*a,b) for a,b in L]
        up=curve([(82,612),(96,586),(122,564),(158,553),(196,552),(226,559),(250,564)]);lo=curve([(250,564),(238,594),(211,619),(172,633),(131,632),(101,624),(82,612)]);eye=poly(P(np.vstack([up,lo[1:]])),.5)
        al=np.maximum(al,sm(1.2,.96,np.hypot((U-s*152)/106,(yy-586)/74))*sm(240,216,np.abs(U)).astype(np.float32))                      # clean skin under it, fading out
        put(poly(P(np.vstack([up+[0,-2],(up+[3,-22])[::-1]])),6),rgb(140,62,52),.62);put(np.exp(-((U-s*172)/60)**2-((yy-652)/13)**2),rgb(222,120,96),.30)
        put(stroke(P([(99,564),(122,538),(158,525),(199,529),(233,550)]),(1,4,5.5,5,1.5),blur=1.4),rgb(96,46,40),.85)
        wh=np.ones(im.shape,np.float32)*rgb(236,216,206);tm=np.cumsum(eye>.5,0)/S_;sh=sm(40,8,tm)[...,None]*.62;wh=wh*(1-sh)+rgb(150,112,116)*sh;ed=sm(48,78,np.abs(U-s*160))[...,None]*.4;wh=wh*(1-ed)+rgb(206,146,130)*ed
        cx,cy,rx,ry=s*160,590,47.,51.;a_,b_=(U-cx)/rx,(yy-cy)/ry;rd=np.hypot(a_,b_);t=sm(-.5,.9,b_)[...,None];ir=rgb(74,30,22)*(1-t)+rgb(178,92,46)*t;gl=(np.exp(-(a_/.60)**2-((b_-.60)/.30)**2))[...,None]*.8;ir=ir*(1-gl)+rgb(240,160,88)*gl
        rim=sm(.74,.98,rd)[...,None]*.75;ir=ir*(1-rim)+rgb(38,18,20)*rim;pu=sm(1.15,.75,np.hypot(a_/.42,(b_+.02)/.44))[...,None];ir=ir*(1-pu)+rgb(24,12,14)*pu;ir=ir*(1-(sm(34,6,tm)*.45)[...,None]);m=sm(1.04,.95,rd)[...,None];ball=wh*(1-m)+ir*m
        for hx,hy,a,b,o in((-15,-15,9,10,.95),(17,18,5,6,.55)): h=ell(cx+hx,cy+hy,a,b,.22)[...,None]*o;ball=ball*(1-h)+rgb(255,248,242)*h
        put(eye,ball)
        L=curve(np.vstack([up[::13],[(258,556),(278,536)]]).tolist(),140);put(stroke(P(L+[0,-2]),(4,13,20,24,26,25,20,.8),blur=.6),INK,.96)
        for a,b,l,k in((.40,-1.35,15,8),(.54,-1.15,20,10),(.67,-.98,25,11),(.79,-.78,29,12)): q=L[int(a*139)]+[0,-4];e=q+l*np.array([np.cos(b),np.sin(b)]);put(stroke(P([q,(q+e)/2+[2.5,1.5],e]),(k,k*.65,.4),blur=.4),INK,.93)
        put(stroke(P(curve([(243,579),(232,606),(207,627),(169,638),(131,636)])),(9,7,4.5,3,1),blur=1.),rgb(70,32,32),.90)
    im=cv2.GaussianBlur(im,(0,0),1.6);return im.clip(0,255),cv2.GaussianBlur(al,(0,0),2)
def face(base,flat):
    im=base.copy()
    def put(m,c,a=1.):
        nonlocal im;m=np.clip(m*a,0,1)[...,None];im=im*(1-m)+np.asarray(c,np.float32)*m
    def mul(m,c): nonlocal im;im=im*(1-m[...,None]*(1-np.asarray(c,np.float32)))
    au=np.abs(U);mul((sm(120,250,au)*sm(520,700,yy)*.62).astype(np.float32),rgb(.80,.62,.56));mul((sm(560,400,yy)*.06).astype(np.float32),rgb(.84,.68,.62));mul((np.exp(-(((au-84)/40)**2)-((yy-560)/46)**2)*.40).astype(np.float32),rgb(.80,.62,.56));mul((sm(850,915,yy)*.55).astype(np.float32),rgb(.80,.62,.55))
    put(np.exp(-(U/58)**2-((yy-470)/62)**2),rgb(250,186,140),.34);put(np.exp(-(U/40)**2-((yy-868)/20)**2),rgb(250,184,140),.40)
    for s in(1,-1): put(np.exp(-((U-s*128)/46)**2-((yy-662)/17)**2),rgb(255,196,152),.34)
    put(np.exp(-(U/60)**2-((yy-690)/22)**2),rgb(232,104,76),.26)
    # her own nose, softened: the light and dark of the old picture without its dirt
    sh=np.clip(G3(flat.mean(-1),5)/np.maximum(G3(flat.mean(-1),42),1),.80,1.12);k=np.exp(-(U/48)**4)*sm(600,650,yy)*sm(756,740,yy);im=im*(1+(sh-1)*k*1.05)[...,None]
    mul(np.exp(-((U-0)/26)**2-((yy-727)/8)**2)*.8,rgb(.86,.74,.70));put(np.exp(-((U+1)/9)**2-((yy-700)/11)**2),rgb(252,204,170),.60)
    mul((np.exp(-((U-17)/13)**2)*sm(640,690,yy)*sm(738,718,yy)*.55).astype(np.float32),rgb(.84,.70,.66));mul((np.exp(-(U/30)**2-((yy-734)/9)**2)*.7).astype(np.float32),rgb(.78,.62,.58))
    for s in(1,-1):
        put(np.exp(-((U-s*160)/78)**2-((yy-690)/38)**2),rgb(230,86,62),.62)
        c=curve([(s*72,482),(s*108,467),(s*152,454),(s*196,454),(s*230,472)]);put(stroke(c,(9,21,22,15,1.5),blur=1.8),rgb(58,30,26),.95)
        for q in range(12): p=c[2+q*3];put(stroke([p+[-s*5,5],p+[s*3,-1],p+[s*12,-7]],(.5,2.6,.6),blur=.5),rgb(80,46,36),.5)
    mul((np.exp(-((np.abs(U)-19-.03*(yy-640))/11)**2)*sm(655,712,yy)*sm(734,718,yy)*.60).astype(np.float32),rgb(.86,.71,.66));put(np.exp(-(U/8)**2)*sm(640,690,yy)*sm(712,695,yy),rgb(252,204,168),.28);put(np.exp(-((U+1)/10)**2-((yy-703)/8)**2),rgb(255,226,200),.60);mul((np.exp(-(U/25)**2-((yy-732)/6)**2)*.55).astype(np.float32),rgb(.78,.62,.58))
    for s in(1,-1): put(stroke([(s*8,725),(s*14,722),(s*20,725)],(1.5,5.5,1.5),blur=1.3),rgb(118,56,44),.82);put(stroke([(s*25,707),(s*30,714),(s*28,723),(s*22,726)],(.8,2.6,2.8,.8),blur=1.4),rgb(158,86,66),.62)
    # her small full mouth
    ln=curve([(-70,789),(-42,801),(-14,801),(0,805),(14,801),(42,801),(70,789)]);ut=curve([(70,789),(36,783),(12,774),(0,779),(-12,774),(-36,783),(-70,789)]);lo=curve([(58,797),(38,823),(15,837),(0,839),(-15,837),(-38,823),(-58,797)])
    put(poly(np.vstack([ln,ut]),2.4),rgb(178,62,56),.88);put(poly(np.vstack([ln,lo]),3.),rgb(218,88,74),.90);put(np.exp(-((U+3)/20)**2-((yy-817)/5)**2),rgb(255,212,194),.5);put(stroke(ln,(3,4.5,5,4.4,5,4.5,3),blur=1.),rgb(92,30,30),.95)
    mul(np.exp(-(U/28)**2-((yy-845)/7)**2)*.8,rgb(.84,.72,.68))
    return im
if __name__=='__main__':
    r=run('mia');H,W3=yy.shape;mp=lambda a:cv2.remap(a.astype(np.float32),f32(xx-.5),f32(yy-.5),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    # skin: the colour of her own face, evened out, a little of the warmth of her neck
    base=mp(G(r.base.astype(np.float32),34));tone=rgb(233,155,114);base=base*.28+tone*.72;base=base*(1-.10*sm(170,260,np.abs(U))[...,None]*rgb(.7,1,1.1))*(1-.08*sm(840,910,yy)[...,None]);flat=mp(np.where(r.hit[...,None],r.flat,r.base));im,_=paint(face(base,flat))
    # exactly her own outline and depth, from the pieces that make up her face
    FC,V0,T0=facemask();fi,_,fz=raster(V0,T0,FC);h0=(fi>=0).astype(np.uint8);pad=lambda a,f:f(cv2.copyMakeBorder(a,80,80,80,80,cv2.BORDER_CONSTANT))[80:-80,80:-80]
    sil=pad(h0,lambda a:cv2.morphologyEx(a,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(61,61))));sil=pad(sil,lambda a:cv2.morphologyEx(a,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(41,41))));core=cv2.erode(sil,cv2.getStructuringElement(2,(15,15)));al=mp(cv2.GaussianBlur(core.astype(np.float32),(0,0),3.5));al=(al*sm(328,358,yy)).clip(0,1).astype(np.float32)
    zz=np.where(h0>0,fz,0).astype(np.float32);hf=h0.astype(np.float32);eye_=np.hypot((np.abs(r.xx-M.MX)-160)/100,(r.yy-587)/76)<1;mth=np.hypot((r.xx-600)/66,(r.yy-803)/52)<1;hs=hf*(~eye_)*(~mth);fine=nblur(zz,hs,7);wide=nblur(zz,hs,26);k=np.clip(G(hs,7)/.35,0,1);S=(fine*k+wide*(1-k));ez=G((eye_|mth).astype(np.float32),7);S=(S*(1-ez)+np.where(eye_,np.maximum(r.S,S),S)*ez).astype(np.float32);S=G(S,3);hit=hs;r.fz=zz
    g,b,D,jn=load('mia');b=bytearray(b);d=D[0];hd=r.hd;x0,x1,y0,y1=M.X0,M.X1,325,925;gx,gy=np.meshgrid(np.arange(x0,x1+1,5.),np.arange(y0,y1+1,5.));z=cv2.remap(S,f32(gx),f32(gy),1,borderMode=cv2.BORDER_REPLICATE)
    # lie just over whatever skin is there, so nothing of the old eye shows through
    top=np.where(hit>0,r.fz,-1e9).astype(np.float32);top=cv2.dilate(top,np.ones((13,13)));tz=cv2.remap(top,f32(gx),f32(gy),cv2.INTER_NEAREST);z=np.maximum(z,np.where((tz>z)&(tz<z+9),tz,z));z=cv2.GaussianBlur(z,(0,0),1.5)+6+13*np.exp(-((gx-602)/46)**2-((gy-844)/26)**2)+7*np.exp(-((np.abs(gx-M.MX)-205)/34)**2-((gy-556)/26)**2)
    nu,nv=gx-(M.MX+1),gy;zb=z.copy();br=sm(585,714,nv)**2.2*sm(738,716,nv);z=z+25*br*np.exp(-(np.abs(nu)/(13+.085*np.maximum(nv-580,0)))**2)+9*np.exp(-(nu/17)**2-((nv-707)/15)**2)+9*np.exp(-((np.abs(nu)-22)/9)**2-((nv-716)/10)**2)
    n=np.stack([-(np.gradient(cv2.GaussianBlur(zb,(0,0),3),5.,axis=1)+.36*np.gradient(cv2.GaussianBlur(z-zb,(0,0),1.4),5.,axis=1)),(np.gradient(cv2.GaussianBlur(zb,(0,0),3),5.,axis=0)+.36*np.gradient(cv2.GaussianBlur(z-zb,(0,0),1.4),5.,axis=0)),np.ones_like(z)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);Q=np.stack([(gx-SZ/2)/PX,(SZ/2-gy)/PX,z/PX],-1).reshape(-1,3)@r.R+r.cc;N=n.reshape(-1,3)@r.R
    h,w=gx.shape;I=np.arange(h*w).reshape(h,w);a_,b_,c_,d_=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,:-1].ravel(),I[1:,1:].ravel();t=np.concatenate([np.c_[a_,c_,b_],np.c_[b_,c_,d_]]);ag=cv2.remap(cv2.dilate(al,np.ones((37,37))),f32((gx-x0)*S_),f32((gy-M.Y0)*S_),1).ravel();t=t[(ag[t]>.01).any(1)]
    uv=np.stack([(gx-x0)/(x1-x0),(gy-y0)/(y1-y0)],-1).reshape(-1,2);cr=slice(int((y0-M.Y0)*S_),int((y1-M.Y0)*S_));tx4=cv2.resize(np.dstack([im[cr],al[cr]*255]).clip(0,255).astype(np.uint8),(1408,1280),interpolation=cv2.INTER_AREA);cv2.imwrite('mia_eyes_p.png',tx4)
    # which old pieces are face and which are hair, for cleaning the picture underneath
    P,T=d['P'],d['T'];V=r.V;tx=tex(g,b,d['m']);tc=V[T].mean(1);hw=(d['W']*(d['J']==hd)).sum(1)[T].mean(1);w4=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]]);cs=sample(tx,np.einsum('kc,tcd->tkd',w4,d['UV'][T]))[...,::-1].astype(int);skin=((cs[...,0]>135)&(cs[...,0]-cs[...,2]>25)&(cs[...,0]>cs[...,1]*1.12)).mean(1);dark=(cs.max(-1)<110).mean(1)
    u,y,z_=tc[:,0]-M.MX,tc[:,1],tc[:,2];wd=M.WD(y);zp=cv2.remap(S,f32(V[:,0])[None],f32(V[:,1])[None],1,borderMode=cv2.BORDER_REPLICATE)[0];dzt=(V[:,2]-zp)[T].mean(1);inn=(np.abs(u)<wd+6)&(y>325)&(y<925);_,wv=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True);wv=wv.ravel()
    ins=sil[np.clip(y.astype(int),0,SZ-1),np.clip(tc[:,0].astype(int),0,SZ-1)]>0;fc=FC|(ins&(hw>.5)&(np.abs(dzt)<13)&(z_>250)&(y>372))|((hw>.4)&(skin<.9)&(np.abs(u)<wd+10)&(y>640)&(y<900)&(np.abs(dzt)<16)&(z_>250));q=wv[T[~fc]];_,lb=ccs(coo_matrix((np.ones(2*len(q)),(np.r_[q[:,0],q[:,1]],np.r_[q[:,1],q[:,2]])),(wv.max()+1,)*2),False);sz=np.bincount(lb[q[:,0]],minlength=lb.max()+1);sc=np.zeros(len(T),bool);sc[np.where(~fc)[0]]=sz[lb[q[:,0]]]<40;lb0=np.zeros(len(T),int);lb0[np.where(~fc)[0]]=lb[q[:,0]];mo2=np.hypot((tc[:,0]-600)/60,(y-805)/46)<1;eye2=np.hypot((np.abs(u)-158)/92,(y-585)/62)<1;crumb=sc&inn&(hw>.5)&(dzt<45)&(np.abs(u)<235)&(z_>300)
    aw=(cv2.remap(cv2.erode(al,np.ones((9,9))),f32((V[:,0]-M.X0)*S_)[None],f32((V[:,1]-M.Y0)*S_)[None],1,borderMode=cv2.BORDER_CONSTANT)[0]>.97)[T].all(1);kill=aw&((crumb&(dzt>-60))|(~FC&(hw>.5)&(dzt>-60)&(dzt<13))|((FC|(sz[lb0]<60))&(eye2|mo2)&(dzt>-25)&(dzt<60))|(ins&~FC&(sz[lb0]<60)&(dzt>2)&(dzt<45)));print('face',fc.sum(),'splinters taken away',kill.sum())
    avx=cv2.remap(al,f32((V[:,0]-M.X0)*S_)[None],f32((V[:,1]-M.Y0)*S_)[None],1,borderMode=cv2.BORDER_CONSTANT)[0];kill|=(sz[lb0]<60)&~fc&(avx[T].max(1)>.4)&(hw>.5)&(dzt>-40)&(dzt<45)&(z_>300);mv_=(np.hypot((V[:,0]-600)/70,(V[:,1]-822)/64)<1)[T].any(1);kill|=mv_&aw&(hw>.5)&(z_>300)
    # what is left of the old face under the sheet steps back a hair, so no old edge shows through
    ave=cv2.remap(cv2.erode(al,np.ones((75,75))),f32((V[:,0]-M.X0)*S_)[None],f32((V[:,1]-M.Y0)*S_)[None],1,borderMode=cv2.BORDER_CONSTANT)[0];own=np.zeros(len(P),bool);own[T[(FC|fc)&~kill]]=True;oth=np.zeros(len(P),bool);oth[T[~(FC|fc)]]=True;sink=own&~oth&(ave>.95);P2=P.copy();P2-=(sink*16/PX)[:,None]*(np.array([0,0,1.])@r.R);nd=d['node'];d['p']['attributes']=dict(d['p']['attributes']);newpos=((P2-np.array(nd.get('translation',[0,0,0])))/np.array(nd.get('scale',[1,1,1])));print('set back',sink.sum())
    h=tx.shape[0];uvp=np.c_[d['UV']*h,np.zeros(len(P))];ua,ub,_=raster(uvp,T,fc&~kill,h,h);pos=interp(V,T,ua,ub);cl=cv2.remap(im.astype(np.float32),f32((np.clip(pos[...,0],M.X0+30,M.X1-30)-M.X0)*S_),f32((np.clip(pos[...,1],M.Y0+150,M.Y1-50)-M.Y0)*S_),1);m=(ua>=0);keep=sm(358,330,pos[...,1])*m;lab=cv2.distanceTransformWithLabels((~m).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);near=lab[0]<2.5;ys,xs=np.nonzero(m);nr=np.zeros(lab[1].max()+1,int);nr[lab[1][ys,xs]]=np.arange(len(ys));kk=nr[lab[1]];cl=cl[ys[kk],xs[kk]];kp=keep[ys[kk],xs[kk]];others=raster(uvp,T,~fc,h,h)[0]>=0;w_=(near&~(others&~m)).astype(np.float32)[...,None]*(1-kp[...,None]);t2=tx.astype(np.float32)*(1-w_)+cl*w_
    hair=~fc&~crumb&(hw>.3)&(z_>300)&(np.abs(u)<350)&(y>200)&(y<1000)&((dark>.2)|(np.abs(u)>215)&(z_>380)&(y>560)|(y<560)&(z_>450))&~((skin>=.2)&(np.abs(u)>205)&(z_<470));a0=raster(uvp,T,hair,h,h)[0]>=0;m=cv2.dilate(a0.astype(np.uint8),np.ones((3,3)))>0;m&=~(ua>=0);bad=m&(t2[...,2]>84)&~((t2[...,2]<130)&(t2[...,2]-t2[...,0]<26));k=cv2.GaussianBlur(cv2.dilate(bad.astype(np.float32),np.ones((5,5))),(0,0),1.3)[...,None]*m[...,None];t2=t2*(1-k)+rgb(58,36,34)*(.8+.35*np.clip(t2.mean(-1,keepdims=True)/170,0,1))*k;tx2=t2.clip(0,255).astype(np.uint8)
    def view_(x,t=None):
        while len(b)%4: b.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(x),**({'target':t} if t else {})));b.extend(x);return len(g['bufferViews'])-1
    def add(x,ct,ty,t=None,mm=False):
        e=dict(bufferView=view_(x.tobytes(),t),componentType=ct,count=len(x),type=ty)
        if mm: e['min'],e['max']=x.min(0).tolist(),x.max(0).tolist()
        g['accessors'].append(e);return len(g['accessors'])-1
    f4=lambda x:np.ascontiguousarray(x,'<f4');J=np.zeros((len(Q),4),'<u2');J[:,0]=hd;Wt=np.zeros((len(Q),4),'<f4');Wt[:,0]=1;us=np.unique(t);mp_=np.full(len(Q),-1);mp_[us]=np.arange(len(us));t=mp_[t]
    at=dict(POSITION=add(f4(Q[us]),5126,'VEC3',34962,True),NORMAL=add(f4(N[us]),5126,'VEC3',34962),TEXCOORD_0=add(f4(uv[us]),5126,'VEC2',34962),JOINTS_0=add(J[us],5123,'VEC4',34962),WEIGHTS_0=add(Wt[us],5126,'VEC4',34962))
    d['p']['attributes']['POSITION']=add(f4(newpos),5126,'VEC3',34962,True)
    d['p']['indices']=add(np.ascontiguousarray(d['T'][~kill].reshape(-1),'<u4'),5125,'SCALAR',34963);bt=g['textures'][d['m']['pbrMetallicRoughness']['baseColorTexture']['index']];g['images'].append(dict(bufferView=view_(cv2.imencode('.jpg',tx2,[1,94])[1].tobytes()),mimeType='image/jpeg'));bt['source']=len(g['images'])-1;g['images'].append(dict(bufferView=view_(cv2.imencode('.png',tx4)[1].tobytes()),mimeType='image/png'));g['textures'].append(dict(bt,source=len(g['images'])-1))
    g['materials'].append(dict(name='Mia_Face',alphaMode='BLEND',doubleSided=False,pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(g['textures'])-1),metallicFactor=0,roughnessFactor=.7)));g['meshes'][d['node']['mesh']]['primitives'].append(dict(attributes=at,indices=add(np.ascontiguousarray(t.reshape(-1),'<u4'),5125,'SCALAR',34963),material=len(g['materials'])-1))
    while len(b)%4: b.append(0)
    g['buffers'][0]={'byteLength':len(b)};js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(W+'ch/mia.painted.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b))
