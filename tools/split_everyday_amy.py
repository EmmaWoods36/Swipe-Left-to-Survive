#!/usr/bin/env python3
"""Everyday Amy with her head as a piece of its own, so another hairstyle can go on without touching her clothes.

    python3 tools/split_everyday_amy.py      (after replacing amy/model.glb or the dress-up base)

Regular Amy (model.glb) and the dress-up base share the same head, point for point, and the same skeleton. This writes
amy/amy_everyday_split.glb: the same points, paint and animations as model.glb, with the triangles of her head listed first
as their own primitive (named like the base's head, Amy_Body_1, which is what BALD_HEAD hides in data/closet3d.js).
"""
import json, os, struct, numpy as np
from scipy.spatial import cKDTree
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/3d/characters/amy/')
T = {5126: '<f4', 5125: '<u4', 5123: '<u2'}

def load(name):
    b = open(D + name, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), b[28 + n:28 + n + struct.unpack('<I', b[20 + n:24 + n])[0]]
def read(j, B, i, c):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; dt = np.dtype(T[a['componentType']])
    assert v.get('byteStride') in (None, dt.itemsize * c)
    return np.frombuffer(B, dt, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)

A, BA = load('model.glb'); S, BS = load('amy_dressup_v3.glb')
node = next(n for n in A['nodes'] if 'mesh' in n); snode = next(n for n in S['nodes'] if 'mesh' in n)
mesh = A['meshes'][node['mesh']]; prim = mesh['primitives'][0]; smesh = S['meshes'][snode['mesh']]
P = read(A, BA, prim['attributes']['POSITION'], 3); H = read(S, BS, smesh['primitives'][0]['attributes']['POSITION'], 3)
I = read(A, BA, prim['indices'], 1).reshape(-1, 3)
on = cKDTree(H).query(P)[0] < 1e-4; head = on[I].all(1)
print('triangles: head', head.sum(), 'body and clothes', (~head).sum())
B = bytearray(BA); views = []
for part in (I[head], I[~head]):
    while len(B) % 4: B.append(0)
    raw = part.astype('<u2' if len(P) < 65536 else '<u4').tobytes()
    A['bufferViews'].append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(raw), 'target': 34963}); B += raw
    A['accessors'].append({'bufferView': len(A['bufferViews']) - 1, 'componentType': 5123 if len(P) < 65536 else 5125, 'count': int(part.size), 'type': 'SCALAR'})
    views.append(len(A['accessors']) - 1)
mesh['primitives'] = [{**prim, 'indices': v} for v in views]
mesh['name'] = smesh.get('name'); node['name'] = snode['name']
while len(B) % 4: B.append(0)
A['buffers'][0]['byteLength'] = len(B); js = json.dumps(A, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
out = struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(B)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)
open(D + 'amy_everyday_split.glb', 'wb').write(out); print('written', len(out) // 1024, 'KB')
