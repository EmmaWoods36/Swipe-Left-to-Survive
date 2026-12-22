"""Cut the scraps of a fitted hair piece that come out in front of her body: python3 slts_hair_trim.py <piece.raw.glb> <out.glb> <y> <z> [loose]
Triangles lower than y and further forward than z go, and so do loose pieces of fewer than `loose` triangles below her chin.
Unpack first: npx gltfpack -i <piece>.glb -o <piece>.raw.glb -noq -kn -km -ke -si 1"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, slts_hair_lib as L
from slts_hair_seat import raw
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
if __name__ == '__main__':
    g, b, H = raw(sys.argv[1]); y, z = float(sys.argv[3]), float(sys.argv[4]); loose = int(sys.argv[5]) if len(sys.argv) > 5 else 150
    d = H[0]; T = d['T']; c = d['P'][T].mean(1); T = T[~((c[:, 1] < y) & (c[:, 2] > z))]; n0 = len(d['T'])
    _, iv = np.unique(np.round(d['P'], 5), axis=0, return_inverse=True); iv = iv.reshape(-1); E = iv[T]; m = iv.max() + 1
    _, lab = connected_components(coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 2]])), shape=(m, m)), False); cnt = np.bincount(lab[E[:, 0]], minlength=lab.max() + 1)
    c = d['P'][T].mean(1); T = T[~((cnt[lab[E[:, 0]]] < loose) & (c[:, 1] < y + .04) & (c[:, 2] > z - .03))]; d['T'] = T; print('cut', n0 - len(T), 'of', n0)
    names = L.base_skeleton()[2]; re = np.array([names.index(g['nodes'][j]['name']) for j in g['skins'][0]['joints']]); out = []
    for x in H:
        q = x['m']['pbrMetallicRoughness']; p = dict(P=x['P'], N=x['N'], UV=x.get('UV'), T=x['T'], J=re[x['J'].astype(int)], W=x['W'], C=x.get('C'), name=x['m']['name'], rough=q['roughnessFactor'], double=x['m'].get('doubleSided', False), blend=x['m'].get('alphaMode') == 'BLEND')
        if 'baseColorTexture' in q: p['jpg'] = L.image_bytes(g, b, q['baseColorTexture']['index'])[0]
        out.append(p)
    L.write_part(sys.argv[2], out, H[0]['m']['name'])
