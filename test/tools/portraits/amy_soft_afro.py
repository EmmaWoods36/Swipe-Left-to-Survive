"""Amy's six conversation pictures: the paper-looking coils out, the soft afro from her prologue picture in. Faces kept."""
import cv2,numpy as np,sys,os
P='assets/portraits/talk/amy/'; SRC='assets/intro/sprites/amy_prologue_clean.png'; OUT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/w/pa/out/'
os.makedirs(OUT+'extended',exist_ok=True)
MOODS=['neutral','amused','skeptical','uncomfortable','angry','determined']
f32=np.float32
def poly(shape,pts,soft=0):
  m=np.zeros(shape[:2],'uint8');cv2.fillPoly(m,[np.int32(np.round(pts))],255)
  return cv2.GaussianBlur(m,(0,0),soft) if soft else m
def tp(T,p): return (np.array(p,f32)@T[:,:2].T+T[:,2])
def comp3(T,A): return (np.vstack([T,[0,0,1]])@np.vstack([A,[0,0,1]]))[:2]
def colored(i):   # skin, gold, clothes: clearly coloured; hair is not
  b,g,r=[i[:,:,k].astype(int) for k in range(3)]
  return ((r-b>48)&(r>78)|((np.maximum(r,b)-g>45)&(np.maximum(r,b)>90)))&(i[:,:,3]>60)
# ---- source hair
s=cv2.imread(SRC,-1); H,W=s.shape[:2]
face=[(377,232),(386,215),(400,205),(420,180),(432,170),(470,168),(486,180),(494,205),(500,226),(509,232),(508,262),(498,276),(495,296),(484,318),(468,336),(464,342),(466,352),(470,365),(412,365),(412,342),(395,325),(380,305),(362,300),(345,292),(334,272),(336,264),(352,266),(362,262),(362,240)]
# hair = visible, dark/neutral, not in the hand area
col=colored(s)
sk=cv2.morphologyEx(col.astype('uint8')*255,cv2.MORPH_OPEN,np.ones((2,2),'uint8'))
region=poly(s.shape,[(170,0),(620,0),(620,300),(560,318),(520,338),(480,342),(400,366),(250,372),(215,340),(150,300)])
E0=poly(s.shape,face)
hoops=np.zeros((H,W),'uint8');cv2.ellipse(hoops,(364,329),(24,33),3,0,360,255,9);cv2.ellipse(hoops,(503,300),(23,31),-10,0,360,255,9)
nohair=cv2.max(cv2.max(E0,hoops),0)
S=dict(s=s,region=region,nohair=nohair)
rgb=s[:,:,:3].copy(); a=s[:,:,3].copy(); a[region==0]=0
# back layer: hair everywhere, the face, ears and hoops filled in with the dark hair beside them
hole=cv2.dilate(nohair,np.ones((5,5),'uint8')); clean=((a>0)&(hole==0)&~col)
fill=rgb.copy(); dark=np.array([16,13,19]); 
base=cv2.inpaint(cv2.resize(rgb,None,fx=.5,fy=.5,interpolation=3),cv2.resize(((hole>0)|(col&(region>0))).astype('uint8')*255,(W//2,H//2),interpolation=0),4,cv2.INPAINT_TELEA)
base=cv2.resize(base,(W,H)); m=cv2.GaussianBlur(((hole>0)).astype(f32),(0,0),1.5)[...,None]
back=(rgb*(1-m)+(base*.35+dark*.65)*m); ba=a.astype(f32)
# keep only the hair itself (no phone, no hand), and close the hole only where hair is all around it
n_,lb,st,_c=cv2.connectedComponentsWithStats((((a>40)&(~col|(hole>0)))).astype('uint8'),connectivity=4)
a_=0;big=1+np.argmax(st[1:,4]); hm=cv2.morphologyEx((lb==big).astype('uint8')*255,cv2.MORPH_CLOSE,np.ones((5,5),'uint8')); ba*=cv2.GaussianBlur(cv2.dilate(hm,np.ones((3,3),'uint8')),(0,0),.7)/255.
# front layer: the curls that hang over her forehead (matte from how dark they are against the skin)
r=s[:,:,2].astype(f32); lum=cv2.GaussianBlur(r,(0,0),.5)
fa=np.clip((112-lum)/(112-72),0,1)
fz=poly(s.shape,[(150,0),(620,0),(620,232),(500,228),(494,200),(478,196),(470,203),(446,206),(436,200),(434,212),(426,227),(408,223),(380,214),(362,228),(362,240),(150,330)],.8).astype(f32)/255
nonface=cv2.GaussianBlur(((E0==0)&(hoops==0)).astype(f32),(0,0),.6)
fz*=cv2.GaussianBlur(cv2.dilate(hm,np.ones((9,9),'uint8')),(0,0),1)/255.
fa=np.where(E0>0,fa,np.maximum(fa,nonface))*fz*(a/255.)
A_src=f32([(398,262),(470,247),(445,292),(445,308),(452,338),(362,300),(500,272),(366,360),(505,329)])
A_dst=f32([(478,273),(560,258),(533,304),(533,327),(538,358),(433,308),(592,283),(437,378),(598,348)])
TS,_=cv2.estimateAffinePartial2D(A_src,A_dst,method=cv2.LMEDS); print('prologue->neutral',TS.round(3).tolist())
n=cv2.imread(P+'extended/neutral_long.webp',-1)
def gray(i): 
  al=i[:,:,3:]/255.;return cv2.cvtColor((i[:,:,:3]*al+120*(1-al)).astype('uint8'),6)
def align(b):
  mk=poly(n.shape,[(405,262),(440,262),(445,300),(480,345),(530,362),(560,352),(588,300),(590,255),(604,262),(622,310),(612,350),(560,352),(575,470),(470,470),(400,385),(410,310)])
  o=cv2.SIFT_create(6000,contrastThreshold=.01);ka,da=o.detectAndCompute(gray(n),mk);g=gray(b);g2=np.zeros_like(mk);g2[200:480,360:680]=255;kb,db=o.detectAndCompute(g,g2)
  mm=[p for p,q in cv2.BFMatcher().knnMatch(da,db,k=2) if p.distance<.8*q.distance]
  T,i=cv2.estimateAffinePartial2D(f32([ka[p.queryIdx].pt for p in mm]),f32([kb[p.trainIdx].pt for p in mm]),ransacReprojThreshold=2.5);return T,int(i.sum()),len(mm)
FACE=[(418,262),(448,245),(452,225),(475,205),(520,185),(545,168),(575,185),(592,215),(596,235),(604,258),(602,280),(592,290),(588,318),(560,352),(552,362),(556,385),(700,385),(700,480),(330,480),(330,392),(482,385),(484,352),(455,325),(445,322),(425,314),(408,290),(404,270)]
# just above her eyebrows: everything under this line stays exactly as drawn, the forehead over it is made new
LINE=dict(neutral=[(438,262),(441,246),(455,236),(480,235),(500,239),(512,250),(537,246),(541,230),(560,216),(575,211),(592,222),(594,240),(602,258)],
 amused=[(412,240),(420,228),(435,217),(455,215),(480,222),(492,231),(508,228),(512,215),(530,203),(547,196),(562,206),(564,225),(566,240)],
 skeptical=[(440,262),(447,246),(462,239),(490,243),(514,247),(532,243),(538,228),(555,212),(570,208),(586,222),(590,238),(594,250)],
 uncomfortable=[(412,243),(420,232),(445,225),(465,217),(475,215),(482,222),(498,219),(499,209),(515,212),(545,206),(560,214),(564,226),(568,238)],
 angry=[(440,262),(446,245),(455,238),(470,235),(490,245),(515,255),(533,253),(536,242),(555,227),(572,214),(590,218),(596,235),(602,250)],
 determined=[(440,262),(445,245),(460,235),(480,238),(500,246),(522,251),(538,250),(541,240),(560,226),(580,216),(594,224),(598,238),(604,250)])
def put(b,T,mood):
  h,w=b.shape[:2]; M=comp3(T,TS)
  # room above her hair: if it would touch the top of the picture, its top part is eased down a little
  M2=M.copy();M2[1,2]+=40; al=cv2.warpAffine(ba,M2,(w,h+40)); top0=int(np.where((al>40).any(1))[0][0])-40
  yv=np.arange(h,dtype=f32); y1_=float(tp(T,(520,165))[1]); t0=max(top0,4.) if top0>=4 else 5.
  src=np.where(yv<y1_,y1_-(y1_-yv)*(y1_-top0)/(y1_-t0),yv)+40
  mx=np.repeat(np.arange(w,dtype=f32)[None],h,0); my=np.repeat(src[:,None],w,1).astype(f32)
  def wp(x):
    q=cv2.warpAffine(x,M2,(w,h+40),flags=cv2.INTER_CUBIC if x.ndim==3 else cv2.INTER_LINEAR); return q if abs(t0-top0)<.5 and False else cv2.remap(q,mx,my,cv2.INTER_CUBIC if x.ndim==3 else cv2.INTER_LINEAR)
  B=wp(back.astype(f32));Ba=np.clip(wp(ba)/255,0,1);F=wp(rgb.astype(f32));Fa=np.clip(wp(fa.astype(f32)),0,1)
  k=np.hypot(T[0,0],T[1,0])
  neck=tp(T,(500,372))[1]
  # what stays from the old picture: coloured pixels joined to her face, plus everything inside the face outline
  c=colored(b).astype('uint8')*255
  top=poly(b.shape,tp(T,[(396,255),(700,235),(700,480),(330,480),(330,300)]))
  brow=poly(b.shape,tp(T,[(440,262),(445,242),(470,233),(505,236),(525,250),(537,240),(548,226),(575,212),(590,222),(600,250),(596,300),(550,360),(490,350),(440,310)]))
  keep=cv2.bitwise_and(c,cv2.bitwise_or(top,brow)); keep=cv2.bitwise_or(keep,cv2.erode(brow,np.ones((5,5),'uint8')) if False else 0*brow+keep)
  CORE=[[(405,272),(418,268),(440,275),(447,318),(425,314),(408,290)],[(482,340),(481,395),(560,395),(551,350),(520,350)],[(592,262),(601,262),(601,282),(592,284)]]
  core=np.zeros_like(c)
  for q in CORE: core=cv2.max(core,poly(b.shape,tp(T,q)))
  chin=tp(T,[(593,285),(584,316),(562,350),(548,357),(520,354),(485,340),(462,322),(449,300)])
  under=poly(b.shape,LINE[mood]+[tuple(x) for x in chin]); core=cv2.max(core,under)
  keep=cv2.max(keep,core)
  keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((3,3),'uint8'))
  cs,_=cv2.findContours(keep,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);k2=np.zeros_like(keep)
  for q in cs:
    if cv2.contourArea(q)>60: cv2.drawContours(k2,[q],-1,255,-1)
  # rings: the hair seen through each hoop is not hers to keep
  inner=np.zeros_like(k2)
  for ctr,ax,an in (((437,343),(17,29),3),((597,316),(18,28),-12)):
    q=cv2.ellipse2Poly(ctr,ax,an,0,360,6);cv2.fillPoly(inner,[np.int32(tp(T,q))],255)
  nz,lz,sz,_=cv2.connectedComponentsWithStats((c==0).astype('uint8'),connectivity=4); solid=(c>0)|np.isin(lz,np.where(sz[:,4]<45)[0])
  k2[(inner>0)&~solid]=0
  yy=np.arange(h)[:,None]; low=yy>=neck+8
  hairzone=(yy<neck+30)&~low
  k2=cv2.bitwise_and(k2,cv2.bitwise_not(cv2.bitwise_and(poly(b.shape,LINE[mood]+[(LINE[mood][-1][0]+30,LINE[mood][-1][1]),(LINE[mood][-1][0]+30,60),(LINE[mood][0][0]-60,60),(LINE[mood][0][0]-60,LINE[mood][0][1])]),cv2.bitwise_not(under))))
  k2=np.where(low,b[:,:,3],k2).astype('uint8')
  # clean forehead: everything that hangs from the old hairline is painted out, her brows stay
  R_=b[:,:,2].astype(int); skinpx=(R_-b[:,:,0]>80)&(R_>150)
  fore=cv2.warpAffine(poly(s.shape,[(372,250),(378,220),(400,196),(420,166),(432,160),(470,158),(486,168),(497,200),(503,222),(507,240),(440,262)]),M,(w,h))
  L=[tuple(q) for q in LINE[mood]]; above=poly(b.shape,L+[(L[-1][0]+60,L[-1][1]),(L[-1][0]+60,0),(L[0][0]-60,0),(L[0][0]-60,L[0][1])])
  rx,ry=L[-3]; fore=cv2.bitwise_and(fore,poly(b.shape,[(0,0),(rx-34,0),(rx-24,ry-58),(rx-12,ry-34),(rx-3,ry-14),(rx,ry),(rx+1,ry+30),(0,ry+80)]))
  fore=cv2.bitwise_and(fore,cv2.max(above,under)); mm=cv2.bitwise_and(above,cv2.bitwise_not(cv2.erode(under,np.ones((3,3),'uint8'))))
  x0,y0=np.maximum(np.int32(tp(T,(415,120))),0);x1,y1=np.int32(tp(T,(635,300)))
  sub=b[y0:y1,x0:x1,:3].astype(f32);m0=mm[y0:y1,x0:x1]
  good=cv2.erode(skinpx[y0:y1,x0:x1].astype('uint8'),np.ones((7,7),'uint8')).astype(f32)*(poly(b.shape,tp(T,[(452,262),(460,215),(500,195),(530,165),(560,180),(585,215),(588,232),(545,245),(520,275)]))[y0:y1,x0:x1]>0)
  num=np.zeros_like(sub);den=np.zeros(good.shape,f32)
  for sg,wt in ((5,1.),(12,.08),(25,.004),(60,.0001)): num+=wt*cv2.GaussianBlur(sub*good[...,None],(0,0),sg);den+=wt*cv2.GaussianBlur(good,(0,0),sg)
  sm=num/np.maximum(den,1e-9)[...,None]; mb=cv2.GaussianBlur(m0,(0,0),1.2)[...,None]/255.
  Z=b[:,:,:3].astype(f32)
  edge=1-cv2.GaussianBlur(cv2.max(fore,under),(0,0),4*k).astype(f32)/255; sm=sm*(1-.62*np.clip(edge*1.6,0,1)[y0:y1,x0:x1,None]*np.array([1.1,1.05,.9],f32))   # soft shade where the hair meets her skin
  Z[y0:y1,x0:x1]=sub*(1-mb)+sm*mb
  k3=cv2.max(k2,fore); K=cv2.GaussianBlur(k3,(0,0),.7).astype(f32)/255; K=np.where(low,b[:,:,3]/255.,np.minimum(K,b[:,:,3]/255.))
  # compose
  sh=cv2.GaussianBlur(Fa,(0,0),4*k);sh=cv2.warpAffine(sh,f32([[1,0,0],[0,1,5*k]]),(w,h))*(cv2.GaussianBlur(fore,(0,0),2)/255.); Z=Z*(1-.38*np.clip(sh,0,1)[...,None])
  Ca=K+Ba*(1-K); C=(Z*K[...,None]+B*(Ba*(1-K))[...,None])/np.maximum(Ca,1e-4)[...,None]
  Fa=np.where(low,0,Fa); Oa=Fa+Ca*(1-Fa); O=(F*Fa[...,None]+C*(Ca*(1-Fa))[...,None])/np.maximum(Oa,1e-4)[...,None]
  out=np.dstack([np.clip(O,0,255),np.clip(Oa*255,0,255)]).round().astype('uint8'); out[Oa<.004]=0
  return out
def on(i,bg=(150,130,140)):
  al=i[:,:,3:]/255.;return (i[:,:,:3]*al+np.array(bg)*(1-al)).astype('uint8')
sheet=[]
if __name__=='__main__':
  for m in MOODS:
    b=cv2.imread(P+f'extended/{m}_long.webp',-1)
    T,i,t=(np.eye(3)[:2],0,0) if m=='neutral' else align(b)
    if m=='uncomfortable': T=T+f32([[0,0,-10],[0,0,3]])   # her head sits a touch further left in this one
    print(m,T.round(3).tolist(),i,t)
    o=put(b,T,m); cv2.imwrite(OUT+f'extended/{m}_long.png',o); np.save(OUT+m+'_T.npy',T)
    x,y=np.int32(tp(T,(485,200)));x0=max(x-240,0);sheet.append(np.vstack([on(b)[0:450,x0:x0+480],on(o)[0:450,x0:x0+480]]))
  cv2.imwrite('/tmp/pa.jpg',np.vstack([np.hstack(sheet[:3]),np.hstack(sheet[3:])]))
  # the head-and-shoulders versions (health card, pick screen): the same new pictures in the old busts' frame
  for m in MOODS:
    l=cv2.imread(P+f'extended/{m}_long.webp',-1);b=cv2.imread(P+m+'.webp',-1);new=cv2.imread(OUT+f'extended/{m}_long.png',-1)
    o=cv2.SIFT_create(4000);ka,da=o.detectAndCompute(gray(l[:560]),None);kb,db=o.detectAndCompute(gray(b),None)
    mm=[p for p,q in cv2.BFMatcher().knnMatch(da,db,k=2) if p.distance<.75*q.distance];Tb,i=cv2.estimateAffinePartial2D(f32([ka[p.queryIdx].pt for p in mm]),f32([kb[p.trainIdx].pt for p in mm]),ransacReprojThreshold=2)
    A=new[:,:,3:]/255.;pm=np.dstack([new[:,:,:3]*A,new[:,:,3]]).astype(f32);w_=np.clip(cv2.warpAffine(pm,Tb,(b.shape[1],b.shape[0]),flags=cv2.INTER_CUBIC),0,255)
    c=w_[:,:,:3]/np.maximum(w_[:,:,3:]/255.,1e-3);cv2.imwrite(OUT+m+'.png',np.dstack([np.clip(c,0,255),w_[:,:,3]]).round().astype('uint8'));print('bust',m,Tb.round(2).tolist(),int(i.sum()),b.shape,int((w_[0,:,3]>40).sum()))
  for f in [f'extended/{m}_long' for m in MOODS]+MOODS:
    from PIL import Image
    Image.open(OUT+f+'.png').save(OUT+f+'.webp',quality=90,method=6)
