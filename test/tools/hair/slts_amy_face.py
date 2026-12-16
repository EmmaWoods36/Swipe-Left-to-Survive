"""Amy's current face without the baked afro: the clean set of head triangles to keep, and the open edge left where the afro was."""
import os as _os
REPO = _os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', '..'))   # the game's folder
WORK = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '_work', '')      # scratch files shared by the head and hair builders
_os.makedirs(WORK, exist_ok=True)
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np
from collections import defaultdict
from slts_hair_lib import load, acc
from slts_amy_head import head, classify
def weld(P, tol=1e-5):
    key = np.round(P / tol).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); return inv.reshape(-1)
def tri_components(Tw, mask):
    """connected groups (sharing a welded point) among the triangles where mask is true; returns label per triangle (-1 outside)"""
    idx = np.nonzero(mask)[0]; parent = {}
    def find(a):
        while parent.setdefault(a, a) != a: parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for t in idx:
        a, b, c = Tw[t]; ra = find(a); parent[find(b)] = ra; parent[find(c)] = ra
    lab = -np.ones(len(Tw), int); roots = {}
    for t in idx: lab[t] = roots.setdefault(find(Tw[t][0]), len(roots))
    return lab
def boundary_edges(Tw, mask):
    cnt = defaultdict(int)
    for t in np.nonzero(mask)[0]:
        a, b, c = Tw[t]
        for e in ((a, b), (b, c), (c, a)): cnt[(min(e), max(e))] += 1
    return [e for e, n in cnt.items() if n == 1]
def clean_face(H=None, verbose=False):
    H = H or head(); cls, votes = classify(H); P, T = H['P'], H['T']; w = weld(P); Tw = w[T]; cen = P[T].mean(1)
    keep = cls != 0
    # 1. hair-coloured patches fully enclosed by the face (lash and brow shadows) stay with the face
    lab = tri_components(Tw, ~keep); sizes = np.bincount(lab[lab >= 0]); afro = sizes.argmax(); inner = (lab >= 0) & (lab != afro) & (sizes[np.maximum(lab, 0)] < 40) & (cen[:, 2] > 0.02) & (cen[:, 1] < 0.875)
    keep |= inner
    # 2. the face is the piece holding the nose tip; the earrings are the pieces that are mostly gold
    lab = tri_components(Tw, keep); mid = np.nonzero(keep & (cls == 1) & (np.abs(cen[:, 0]) < .01) & (cen[:, 1] > 0.80) & (cen[:, 1] < 0.828))[0]; nose = mid[cen[mid, 2].argmax()]; face_lab = lab[nose]
    comp_gold = np.bincount(lab[(lab >= 0) & (cls == 2)], minlength=lab.max() + 1); comp_n = np.bincount(lab[lab >= 0], minlength=lab.max() + 1)
    ear_labs = [k for k in range(len(comp_n)) if k != face_lab and comp_gold[k] >= 6]
    face = lab == face_lab; ear = np.isin(lab, ear_labs)
    # 3. peel dark, hair-coloured triangles off the open edge (the ragged curl ends at the hairline and the shadowed nape),
    #    never the eyes, brows, nose or mouth in the middle of the face
    eye_y = 0.833; protect = (np.abs(cen[:, 0]) < 0.043) & (cen[:, 1] < eye_y + 0.027) & (cen[:, 1] > 0.79) & (cen[:, 2] > 0.035)
    protect |= (cen[:, 1] < 0.80) & (cen[:, 2] > 0.0)   # her own under-chin and the front of the neck stay: they join the body
    dark = (votes[:, 0] >= 2) | ((cls == 3) & (votes[:, 1] <= 2))
    gold = cls == 2
    for it in range(60):
        on_edge = np.zeros(w.max() + 1, bool)
        for a, b in boundary_edges(Tw, face): on_edge[a] = on_edge[b] = True
        peel = face & dark & ~protect & ~gold & on_edge[Tw].any(1)
        if not peel.any(): break
        face &= ~peel
    # drop crumbs the peeling cut loose
    lab = tri_components(Tw, face); assert face[nose], 'the nose was peeled'; face = lab == lab[nose]
    if verbose: print('face triangles', int(face.sum()), 'earring triangles', int(ear.sum()), 'peel rounds', it)
    return dict(H=H, cls=cls, votes=votes, w=w, Tw=Tw, face=face, ear=ear, keep=face | ear)
if __name__ == '__main__':
    import struct
    from slts_hair_lib import CT
    from slts_amy_head import BASE
    F = clean_face(verbose=True); H = F['H']; g, pr = H['g'], H['pr']
    raw = open(BASE, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; bin0 = 20 + n + 8
    a = g['accessors'][pr['indices']]; bv = g['bufferViews'][a['bufferView']]; off = bin0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0); dt = np.dtype(CT[a['componentType']])
    idx = np.frombuffer(raw, dt, a['count'], off).copy().reshape(-1, 3); idx[~F['keep']] = 0
    out = bytearray(raw); out[off:off + idx.nbytes] = idx.tobytes(); open(WORK + 'amy_base_face.glb', 'wb').write(out)
    np.save(WORK + 'amy_face_keep.npy', F['keep'])
