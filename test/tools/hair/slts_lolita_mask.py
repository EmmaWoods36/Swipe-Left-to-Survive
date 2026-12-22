"""The skin hidden under the lolita dress was worked out for its old torn sleeves (Dec 22): show her arms from the new cuff down and her legs
below the hips again.  python3 slts_lolita_mask.py"""
import sys, os, json, base64; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, slts_hair_lib as L
src = L.REPO + '/assets/3d/characters/amy/parts/amy3d_dress_lolita_bw.mask.json'; out = L.REPO + '/test/assets/3d/characters/amy/parts/amy3d_dress_lolita_bw.mask.json'
j = json.load(open(src)); g, b = L.load(L.BASE_GLB); node = [n for n in g['nodes'] if n.get('name') == 'Amy_Body'][0]; names = [g['nodes'][k].get('name', '') for k in g['skins'][node['skin']]['joints']]; limb = np.array([any(k in x for k in ('Arm', 'Hand')) for x in names]); _, _, jn, jp = L.base_skeleton()
for m, p in zip(j['prims'], g['meshes'][node['mesh']]['primitives']):
    P = L.acc(g, b, p['attributes']['POSITION']).astype(float); F = L.acc(g, b, p['indices']).reshape(-1, 3).astype(int); assert (len(P), len(F)) == (m['verts'], m['tris'])
    J = L.acc(g, b, p['attributes']['JOINTS_0']).astype(int); W = L.acc(g, b, p['attributes']['WEIGHTS_0']).astype(float); arm = ((limb[J] * W).sum(1) / W.sum(1).clip(1e-6))[F].mean(1); c = P[F].mean(1); show = (c[:, 1] < .45) & (arm < .3)
    for sd in ('Left', 'Right'):
        a, e = [jp[[i for i, x in enumerate(jn) if x.endswith(sd + k)][0]] for k in ('Arm', 'ForeArm')]; s = (c - a) @ (e - a) / ((e - a) @ (e - a)); show |= (arm > .5) & (np.sign(c[:, 0]) == np.sign(a[0])) & (s > .36)
    h = np.unpackbits(np.frombuffer(base64.b64decode(m['hide']), np.uint8), bitorder='little'); before = int(h.sum()); h = h.copy(); h[:len(F)][show] = 0; m['hide'] = base64.b64encode(np.packbits(h, bitorder='little').tobytes()).decode(); m['hidden'] = int(h.sum()); print('hidden', before, '->', m['hidden'])
json.dump(j, open(out, 'w'), separators=(',', ':'))
