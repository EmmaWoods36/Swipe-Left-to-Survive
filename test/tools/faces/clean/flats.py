"""finds eyes, brows, mouth and chin on every fighter's flat face -> fc/marks.json"""
import sys,shutil,json;sys.path.insert(0,'/home/claude/w/fc')
from clean import *
print('flats')

ids=[i for i in A if not i.startswith('zz')];out={};S=[]
for i in ids:
    src=f'ch/{i}.clean.glb' if __import__('os').path.exists(f'ch/{i}.clean.glb') else f'ch/{i}.raw.glb'
    shutil.copy(src,f'ch/zz{i}.raw.glb');A['zz'+i]=A[i]
    g,b,D,jn=load('zz'+i)
    f=F('zz'+i);o=f.flat()
    cv2.imwrite(f'fc/fl_{i}.png',o)
