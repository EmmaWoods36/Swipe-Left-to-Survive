import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)));sys.path.insert(0,'/home/claude/swipe-left-to-survive/test/tools/hair')
import numpy as np,cv2,ctypes,slts_hair_lib as L
W=__import__('os').environ.get('SLTS_FACE_WORK','/home/claude/w/');_l=ctypes.CDLL(W+'ras.so');f32=lambda a:np.ascontiguousarray(a,np.float32)
IDS='malik min jade chloe mia xavier james andrew christy two_am preference house_date broke_dreamer millionaire coworker body_bag dark_humor old_young lucien_reservation_mirage nico_boundary_pusher blake_disruptor julian_softboi_savior love_bomber normal_fake ivy_mercer simone_brooks camila_reyes'.split()
def load(i):
    g,b=L.load(W+'ch/%s.raw.glb'%i);out=[]
    for n in g['nodes']:
        if 'mesh' not in n: continue
        s,t=np.array(n.get('scale',[1,1,1])),np.array(n.get('translation',[0,0,0]))
        for p in g['meshes'][n['mesh']]['primitives']:
            A=p['attributes']
            if 'JOINTS_0' not in A: continue
            d={k:L.acc(g,b,A[v]).astype(float) for k,v in dict(P='POSITION',N='NORMAL',UV='TEXCOORD_0',J='JOINTS_0',W='WEIGHTS_0').items() if v in A};d['P']=d['P']*s+t;d['T']=L.acc(g,b,p['indices'])[:,0].astype(int).reshape(-1,3);d['p']=p;d['node']=n;d['m']=g['materials'][p['material']];out.append(d)
    jn=[g['nodes'][j]['name'] for j in g['skins'][0]['joints']]
    return g,b,out,jn
def rot(yaw=0,pitch=0,roll=0):
    a,p,r=np.radians([yaw,pitch,roll]);Y=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);X=np.array([[1,0,0],[0,np.cos(p),-np.sin(p)],[0,np.sin(p),np.cos(p)]]);Z=np.array([[np.cos(r),-np.sin(r),0],[np.sin(r),np.cos(r),0],[0,0,1]]);return Z@X@Y
PX=8000.;SZ=1200
def view(P,c,ang=(0,0,0)):
    q=(P-c)@rot(*ang).T;return np.stack([q[:,0]*PX+SZ/2,SZ/2-q[:,1]*PX,q[:,2]*PX],1)
def raster(V,T,keep=None,w=SZ,h=SZ):
    k=np.ones(len(T),np.uint8) if keep is None else np.ascontiguousarray(keep,np.uint8);id=np.full((h,w),-1,np.int32);bc=np.zeros((h,w,3),np.float32);z=np.full((h,w),-1e9,np.float32);v=f32(V);t=np.ascontiguousarray(T,np.int32);P=lambda a:a.ctypes.data_as(ctypes.c_void_p)
    _l.raster(P(v),P(t),len(T),P(k),w,h,P(id),P(bc),P(z));return id,bc,z
def interp(A,T,id,bc): return (A[T[np.maximum(id,0)]]*bc[...,None]).sum(2)*(id>=0)[...,None]
def tex(g,b,m,kind='baseColorTexture'):
    r=m['pbrMetallicRoughness'].get(kind) if kind!='normalTexture' else m.get(kind)
    return None if r is None else cv2.imdecode(np.frombuffer(L.image_bytes(g,b,r['index'])[0],np.uint8),1)
def sample(im,uv): h,w=im.shape[:2];return cv2.remap(im,f32(uv[...,0]*w-.5),f32(uv[...,1]*h-.5),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
