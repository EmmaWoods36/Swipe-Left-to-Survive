"""Mia's chin and jaw: the cracked old pieces around the edge of her face are smoothed so they meet the clean face. python3 fc/miachin.py -> ch/mia.clean.glb"""
import sys;sys.path.insert(0,'/home/claude/w/fc')
from clean import *
import shutil
shutil.copy('ch/mia.painted.glb','ch/zzmia.raw.glb');A['zzmia']=A['mia'];f=F('zzmia');f.flat()
p=[(352,770),(420,800),(600,838),(780,800),(842,770),(800,840),(745,880),(655,932),(545,932),(465,880),(400,840)]
for _ in range(2): calm(f,p,s=13,soft=5);f.flat()
o=f.flat().astype(np.float32);m=pmask(p,3)*(f.id>=0)*(f.z>430)
sk=((o[...,2]-o[...,0]>50)&(o[...,2]>150)).astype(np.float32);b=G(o*(sk*(m>.02))[...,None],16)/np.maximum(G(sk*(m>.02),16),1e-3)[...,None]           # her own tone there, without flecks and cracks
k=np.clip(G(m,2),0,1)*(m>0);n=o*(1-k[...,None])+b*k[...,None];bake(f,n,m*.999,1);plain(f,np.clip(m*1.5,0,1),rough=.7);light(f,m);save(f,'ch/mia.clean.glb')
