"""Her outline with the smoothed waist of amy_dressup_v3.glb, for slts_rebuild.py: python3 slts_body_v3.py <v2.raw.glb> <v3.raw.glb>   (after slts_lining.py has run once)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, slts_hair_lib as L
from scipy.spatial import cKDTree
from slts_hair_seat import raw
a, b = [[d for d in raw(f)[2] if d['P'][:, 1].min() < .1][0]['P'] for f in sys.argv[1:3]]; v = np.load(L.WORK + 'body_wrap_78.npz')['v'].copy(); d, i = cKDTree(a).query(v, k=4); w = 1 / (d + 1e-4); np.save(L.WORK + 'body_v3.npy', v + ((b - a)[i] * w[..., None]).sum(1) / w.sum(1)[:, None])
