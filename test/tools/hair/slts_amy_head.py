"""Amy's dress-up head (prim 0 of amy_dressup_v2.glb): split the baked afro from face / ears / earrings by texture colour.
Returns arrays in bind space. Used by the hair fitter and by the mask writer."""
import os as _os
REPO = _os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', '..'))   # the game's folder
WORK = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '_work', '')      # scratch files shared by the head and hair builders
_os.makedirs(WORK, exist_ok=True)
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, cv2
from slts_hair_lib import load, acc, image_bytes
BASE = REPO + '/assets/3d/characters/amy/amy_dressup_v2.glb'
def head():
    g, blob = load(BASE); pr = g['meshes'][0]['primitives'][0]; A = pr['attributes']
    P = acc(g, blob, A['POSITION']).astype(np.float64); N = acc(g, blob, A['NORMAL']).astype(np.float64); UV = acc(g, blob, A['TEXCOORD_1']).astype(np.float64)
    T = acc(g, blob, pr['indices'])[:, 0].astype(np.int64).reshape(-1, 3)
    b, _ = image_bytes(g, blob, g['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture']['index'])
    tex = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)
    return dict(g=g, blob=blob, pr=pr, P=P, N=N, UV=UV, T=T, tex=tex)
def sample(tex, uv):
    h, w = tex.shape[:2]; x = np.clip((uv[:, 0] % 1.0) * w, 0, w - 1).astype(int); y = np.clip((uv[:, 1] % 1.0) * h, 0, h - 1).astype(int); return tex[y, x].astype(np.float64)
def classify(H):
    """per triangle: 0 hair, 1 skin, 2 gold (earrings), 3 other (eyes, brows, lips). Sampled at 7 points per triangle."""
    P, UV, T, tex = H['P'], H['UV'], H['T'], H['tex']
    w = np.array([[1/3, 1/3, 1/3], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6], [.8, .1, .1], [.1, .8, .1], [.1, .1, .8]])
    votes = np.zeros((len(T), 4), int)
    for ww in w:
        uv = UV[T[:, 0]] * ww[0] + UV[T[:, 1]] * ww[1] + UV[T[:, 2]] * ww[2]; c = sample(tex, uv)   # BGR
        hsv = cv2.cvtColor(c.astype(np.uint8)[None], cv2.COLOR_BGR2HSV)[0].astype(float); hue, sat, val = hsv[:, 0], hsv[:, 1], hsv[:, 2]
        gold = (hue > 14) & (hue < 32) & (sat > 110) & (val > 120)
        skin = (~gold) & (hue < 16) & (sat > 105) & (val > 75)
        hair = (~gold) & (~skin) & (val < 95) & (sat < 110)
        cls = np.where(hair, 0, np.where(skin, 1, np.where(gold, 2, 3))); votes[np.arange(len(T)), cls] += 1
    return votes.argmax(1), votes
if __name__ == '__main__':
    H = head(); cls, votes = classify(H); P, T = H['P'], H['T']
    print('triangles', len(T), 'hair', int((cls == 0).sum()), 'skin', int((cls == 1).sum()), 'gold', int((cls == 2).sum()), 'other', int((cls == 3).sum()))
    for k, n in enumerate(('hair', 'skin', 'gold', 'other')):
        v = np.unique(T[cls == k]); print(f'  {n}: y {P[v, 1].min():.3f}..{P[v, 1].max():.3f}, x {P[v, 0].min():+.3f}..{P[v, 0].max():+.3f}, z {P[v, 2].min():+.3f}..{P[v, 2].max():+.3f}')
    np.save(WORK + 'amy_head_cls.npy', cls)
