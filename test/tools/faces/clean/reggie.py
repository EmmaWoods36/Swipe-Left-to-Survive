from people import *
class RG(Work):
    def __init__(s):
        s.i='body_bag';g,b,D,jn=load('body_bag');s.f=[]
        for d in D:
            f=F.__new__(F);f.i=s.i;f.edge=.01;f.jn=jn;f.g=g;f.b=b;f.d=d;f.P,f.UV,f.T=d['P'],d['UV'],d['T'];f.V=view(f.P,np.array(A[s.i][1:]),(A[s.i][0],0,0));f.tx=tex(g,b,d['m']);f.keep=np.ones(len(f.T),bool);s.f.append(f)
        s.old=s.flat();s.M=np.zeros((SZ,SZ),np.float32);s.pl=s.M.copy();s.im=None
    def flat(s):
        z=np.full((SZ,SZ),-1e9,np.float32);o=np.full((SZ,SZ,3),(200,180,185),np.uint8);s.id=np.full((SZ,SZ),-1)
        for f in s.f:
            q=f.flat();k=(f.id>=0)&(f.z>z);o[k]=q[k];z=np.where(k,f.z,z);f.k=k
        z0=np.full((SZ,SZ),-1,int)
        for n,f in enumerate(s.f):
            top=(f.id>=0)&(f.z>=z-1e-3);z0[top]=n;f.id=np.where(top,f.id,-1)
        s.id=z0;s.z=z;return o
def nose(w):
    """one clear nose in place of the lump that had grown together with the strand of hair above it"""
    yy,xx=np.mgrid[0:SZ,0:SZ].astype(np.float32);cx=618.
    ys=[440,475,520,560,585,600,612,624,660];H=np.interp(yy,ys,[8,14,34,58,76,78,58,10,0]);wd=np.interp(yy,ys,[15,16,19,24,29,31,32,30,30])
    wing=np.interp(yy,[570,590,604,616,626],[0,22,28,20,0])*(np.exp(-((xx-cx+34)/13)**2)+np.exp(-((xx-cx-34)/13)**2))
    base=np.interp(yy,[440,500,600,660],[596,600,614,619])-((xx-cx)/100)**2*26;T=G(base+H*np.exp(-np.abs((xx-cx)/wd)**2.3)+wing,3)
    k2=pmask([(566,478),(690,452),(742,452),(742,520),(706,560),(696,630),(540,630),(545,560),(560,520)],7)
    gx=cv2.Sobel(T,cv2.CV_32F,1,0)/8;gy=cv2.Sobel(T,cv2.CV_32F,0,1)/8;R=rot(A[w.i][0])
    for f in w.f:
        x=np.clip(f.V[:,0].round().astype(int),0,SZ-1);y=np.clip(f.V[:,1].round().astype(int),0,SZ-1);k=k2[y,x]*(np.abs(f.V[:,2]-w.z[y,x])<140);dz=(T[y,x]-f.V[:,2])*k
        f.V[:,2]+=dz;f.P=f.P+np.outer(dz/PX,np.array([0,0,1.])@R);n=np.stack([-gx[y,x],gy[y,x],np.ones(len(x))],1);n/=np.linalg.norm(n,axis=1)[:,None];N=f.d['N']*(1-k[:,None])+(n@R)*k[:,None];f.d['N']=N/np.maximum(np.linalg.norm(N,axis=1),1e-6)[:,None];f.moved=True
    w.old=w.flat()
w=RG();cp=[]
nose(w)
f0=w.f[0];m=pmask([(640,425),(705,425),(705,535),(625,540)],0)>.5
c=f0.V[f0.T].mean(1);b=np.median(w.z[570:600,650:700]);v=np.unique(f0.id[m&(f0.id>=0)]);print('nose bridge depth',b,[(int(k),c[k].round().astype(int).tolist()) for k in v][:30])
w.im=w.old.astype(np.float32);w.o0=w.im.copy();w.cp=cp
cv2.imwrite('/tmp/rg0.jpg',grid(np.ascontiguousarray(w.old[230:930,240:960]),240,230,1) if 'grid' in globals() else w.old[230:930,240:960])
w.spot([(775,480),(860,470),(850,575),(770,570)],grow=9);w.spot([(395,500),(470,545),(480,600),(400,600)],grow=9,thr=9);w.sk([(625,436),(690,432),(700,470),(700,525),(640,560),(615,520)],q=16)
w.sk([(520,560),(570,500),(610,484),(640,500),(690,570),(690,665),(600,685),(515,665)],q=20,soft=8);w.sk([(560,470),(588,478),(588,520),(556,520)],q=12)
w.ey((566,474),(438,456),19,14,500,464,20,(14,30,68));w.ey((676,476),(806,446),22,14,736,458,20,(14,30,68))
w.spot([(612,470),(700,455),(712,500),(690,540),(600,540),(596,500)],thr=6,grow=11);w.sk(B(530,618,700,672),q=16,soft=6)
# nose: a soft underside, two nostrils, a light on the tip
w.im=mult(w.im,mask(ribbon(curve([(572,606),(594,618),(618,622),(642,618),(664,606)]),[3,10,11,10,3]),4)*.6,(.60,.64,.76))
for x,y,d in((597,611,1),(639,611,-1)):w.im=mult(w.im,mask(ribbon(curve([(x-11,y+2*d),(x,y-3),(x+11,y-2*d)]),[2,7,2]),1.6)*.85,(.36,.38,.52))
yy,xx=np.mgrid[0:SZ,0:SZ];w.im=w.im+(np.exp(-(((xx-618)/15)**2+((yy-584)/16)**2))*20+np.exp(-(((xx-619)/8)**2+((yy-535)/36)**2))*9)[...,None]
w.im=mult(w.im,mask(ribbon(curve([(592,500),(588,550),(574,596)]),[4,9,10]),6)*.32,(.70,.74,.84))
w.M=np.maximum(w.M,pmask([(520,520),(700,520),(700,690),(515,690)],8));w.pl=np.maximum(w.pl,pmask([(520,540),(690,540),(690,680),(520,680)],10))
w.lines(FACE,[B(480,680,720,740),B(640,360,800,430)])
w.M*=(w.id>=0);new=w.im.clip(0,255)
f0,f1,f2=w.f;w.pl=np.maximum(w.pl,np.maximum(pmask([(400,470),(800,470),(830,600),(740,690),(480,690),(390,600)],10),np.clip(G(cv2.dilate((w.M>.25).astype(np.float32),np.ones((15,15))),5),0,1)));plain(f0,w.pl);bake(f0,new,w.M,2);bake(f1,new,w.M,2);f2.tx=f1.tx;bake(f2,new,w.M,1)
same=f1.d['m'] is f2.d['m'];print('shared material',same)
f1.tx=f2.tx
if same: plain(f1,w.pl);f2.side=f1.side;plain(f2,w.pl);f1.side=f2.side
else: plain(f1,w.pl);plain(f2,w.pl)
for f in w.f: light(f,w.M);firm(f,FACE)
save(f0,'/tmp/x.glb');f1.b=f0.b
if same: f1.side={}
save(f1,'/tmp/x.glb');f2.b=f1.b;save(f2,'/home/claude/w/ch/body_bag.clean.glb')
f1.tx=f2.tx;a=w.flat();cv2.imwrite('/tmp/rg.jpg',np.hstack([w.old[230:930,240:960],a[230:930,240:960]]))
