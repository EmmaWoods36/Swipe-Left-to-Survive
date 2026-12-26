"""pictures inside a model brought back to phone size: python3 slim.py in.glb out.glb [side]"""
import sys,json,struct,cv2,numpy as np
a,o=sys.argv[1:3];S=int(sys.argv[3]) if len(sys.argv)>3 else 2048
d=open(a,'rb').read();n=struct.unpack('<I',d[12:16])[0];g=json.loads(d[20:20+n]);b=bytearray(d[28+n:])
used={t.get('source') for t in g.get('textures',[])};norm=set()
for m in g['materials']:
    for k in('normalTexture',):
        if k in m:norm.add(g['textures'][m[k]['index']]['source'])
for i,im in enumerate(g['images']):
    v=g['bufferViews'][im['bufferView']];q=v.get('byteOffset',0);x=cv2.imdecode(np.frombuffer(b[q:q+v['byteLength']],np.uint8),-1)
    if i not in used:x=x[:4,:4]
    s=S if i not in norm else min(S,2048)
    if max(x.shape[:2])>s:x=cv2.resize(x,(x.shape[1]*s//max(x.shape[:2]),x.shape[0]*s//max(x.shape[:2])),interpolation=cv2.INTER_AREA)
    png=x.ndim==3 and x.shape[2]==4
    y=cv2.imencode('.png' if png else '.jpg',x,[] if png else [1,90])[1].tobytes();im['mimeType']='image/png' if png else 'image/jpeg'
    while len(b)%4:b.append(0)
    g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(y)));b+=y;im['bufferView']=len(g['bufferViews'])-1;print(i,i in used,x.shape,len(y)//1024,'KB')
while len(b)%4:b.append(0)
g['buffers'][0]={'byteLength':len(b)};j=json.dumps(g,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
open(o,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(b),0x004E4942)+bytes(b))
