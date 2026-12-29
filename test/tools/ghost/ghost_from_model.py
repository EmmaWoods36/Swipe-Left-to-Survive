"""Amber's own ghost (Dec 29) for the game: python3 ghost_from_model.py her_model.glb out.glb
Tucks the lining a little further inside the sheet (so no speck of it shows through once the model is slimmed), keeps the
hem exactly as she made it, then slims the model for phones with gltfpack."""
import sys,json,struct,subprocess,os,tempfile
import numpy as np
src,out=sys.argv[1:3];b=open(src,'rb').read();n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n]);BIN=bytearray(b[28+n:])
def arr(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];return np.frombuffer(BIN,'<f4',a['count']*3,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3),v.get('byteOffset',0)+a.get('byteOffset',0),a
for m in g['meshes']:
    for p in m['primitives']:
        if g['materials'][p['material']]['name']!='Periwinkle lining': continue
        P,o,a=arr(p['attributes']['POSITION']);N,_,_=arr(p['attributes']['NORMAL']);P=P.copy()
        c=np.array([0,1.1,-.02]);inw=np.where(((c-P)*N).sum(1,keepdims=True)>0,N,-N)       # toward the hollow inside
        k=np.clip((P[:,1:2]-.55)/.35,0,1);k=k*k*(3-2*k);P+=inw*k*.02
        BIN[o:o+P.nbytes]=P.astype('<f4').tobytes();a['min'],a['max']=[[float(x) for x in f(0)] for f in(P.min,P.max)]
for m in g['materials']:                                                            # the fight lights are strong: a slightly deeper white keeps her folds visible
    if m['name']=='Moon white': m['doubleSided']=False      # slimming folds a few tiny triangles over at the crown; drawn from the outside only, they never show as dark dots
    if m['name']=='Moon white': m['pbrMetallicRoughness']['baseColorFactor']=[.60,.61,.72,1]
    if m['name']=='Periwinkle lining': m['pbrMetallicRoughness']['baseColorFactor']=[.36,.42,.66,1]
j=json.dumps(g).encode();j+=b' '*(-len(j)%4);t=tempfile.mktemp(suffix='.glb')
open(t,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(BIN))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(BIN),0x4E4942)+bytes(BIN))
subprocess.run(['npx','--no-install','gltfpack','-i',t,'-o',out,'-cc','-si','0.12','-vp','16','-vn','10'],check=True);os.remove(t);print(out,os.path.getsize(out))
