"""Landmarks on the older bald head (v1) and on Amy's current face (v2), and the placement of v1's head under v2's face."""
import os as _os
REPO = _os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', '..'))   # the game's folder
WORK = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '_work', '')      # scratch files shared by the head and hair builders
_os.makedirs(WORK, exist_ok=True)
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, cv2
from slts_hair_lib import load, acc, image_bytes, node_world
from slts_amy_head import head, classify, sample
V1 = REPO + '/assets/3d/characters/amy/amy_base_v1.glb'
def v1head():
    g, blob = load(V1); pr = g['meshes'][0]['primitives'][0]; A = pr['attributes']
    P = acc(g, blob, A['POSITION']).astype(np.float64); N = acc(g, blob, A['NORMAL']).astype(np.float64); UV = acc(g, blob, A['TEXCOORD_0']).astype(np.float64)
    T = acc(g, blob, pr['indices'])[:, 0].astype(np.int64).reshape(-1, 3)
    b, _ = image_bytes(g, blob, g['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture']['index']); tex = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)
    return dict(g=g, blob=blob, P=P, N=N, UV=UV, T=T, tex=tex)
def tri_samples(P, UV, T, sel, n=10):
    ps, uvs = [], []
    for a in np.linspace(0.03, .94, n):
        for b in np.linspace(0.03, .97 - a, max(2, int(n * (1 - a)))):
            c = 1 - a - b; ps.append(P[T[sel, 0]] * a + P[T[sel, 1]] * b + P[T[sel, 2]] * c); uvs.append(UV[T[sel, 0]] * a + UV[T[sel, 1]] * b + UV[T[sel, 2]] * c)
    return np.concatenate(ps), np.concatenate(uvs)
def eyes(P, UV, T, tex, sel):
    """centres of the two eye whites (bright, unsaturated texels on front-facing surface)"""
    p, uv = tri_samples(P, UV, T, sel); c = sample(tex, uv).astype(np.uint8); hsv = cv2.cvtColor(c[None], cv2.COLOR_BGR2HSV)[0]
    w = (hsv[:, 2] > 185) & (hsv[:, 1] < 70) & (p[:, 2] > np.percentile(p[:, 2], 55)); q = p[w]
    L, R = q[q[:, 0] < 0], q[q[:, 0] > 0]; return np.median(L, 0), np.median(R, 0), len(L), len(R)
if __name__ == '__main__':
    A = v1head(); H = head(); cls, _ = classify(H)
    s1 = A['P'][A['T']].mean(1)[:, 1] > 0.80
    e1 = eyes(A['P'], A['UV'], A['T'], A['tex'], s1); e2 = eyes(H['P'], H['UV'], H['T'], H['tex'], cls != 0)
    print('v1 eye whites', e1[0].round(4), e1[1].round(4), e1[2:]); print('v2 eye whites', e2[0].round(4), e2[1].round(4), e2[2:])
    d1 = np.linalg.norm(e1[1] - e1[0]); d2 = np.linalg.norm(e2[1] - e2[0]); print('eye spacing v1 %.4f v2 %.4f ratio %.3f' % (d1, d2, d2 / d1))
