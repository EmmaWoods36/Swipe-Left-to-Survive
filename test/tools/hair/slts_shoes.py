"""Hide the skin inside closed shoes, where it came through (Dec 22): python3 slts_shoes.py <pair.raw.glb> <new mask.json> <how far below the shoe's top edge>"""
import sys, os, json, base64; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, slts_hair_lib as L
from slts_uv_mend import raw
H = raw(sys.argv[1])[2]; P = np.concatenate([d['P'] for d in H]); y = float(np.percentile(P[:, 1], 97)) - float(sys.argv[3]); g, b = L.load(L.BASE_GLB); nb = [n for n in g['nodes'] if n.get('name') == 'Amy_Body'][0]; res = {'v': 1, 'body': 'assets/3d/characters/amy/amy_dressup_v2.glb', 'reach': 0, 'prims': []}
for p in g['meshes'][nb['mesh']]['primitives']:
    X = L.acc(g, b, p['attributes']['POSITION']).astype(float); I = L.acc(g, b, p['indices']).reshape(-1, 3).astype(int); h = X[I][..., 1].max(1) < y; pad = np.zeros((len(I) + 7) // 8 * 8, np.uint8); pad[:len(I)] = h; res['prims'].append({'verts': len(X), 'tris': len(I), 'hidden': int(h.sum()), 'hide': base64.b64encode(np.packbits(pad, bitorder='little').tobytes()).decode()})
json.dump(res, open(sys.argv[2], 'w'), separators=(',', ':')); print('skin hidden below', round(y, 3))
