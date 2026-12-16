"""First placement of a hair-only model on Amy: try many sizes and heights, let each settle on her scalp (the fitter's own
auto= rule: every scalp point pulls the nearest hair to sit 2.5 mm above it; size and position only), keep the start that
ends closest. Prints the fitter's s= top= cx= cz=.   usage: slts_hair_settle.py <working copy .glb> [...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.spatial import cKDTree
from slts_hair_lib import load, acc
d = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '_work', 'head_geometry.npz'))      # written by slts_build_amy_head.py; Pk, Tk = d['Pk'].astype(float), d['Tk']
fn = np.cross(Pk[Tk[:, 1]] - Pk[Tk[:, 0]], Pk[Tk[:, 2]] - Pk[Tk[:, 0]]); Nk = np.zeros_like(Pk)
for k in range(3): np.add.at(Nk, Tk[:, k], fn)
Nk /= np.maximum(np.linalg.norm(Nk, axis=1, keepdims=True), 1e-12)
scalp = ((Pk[:, 1] > 0.885) | ((Pk[:, 2] < 0.0) & (Pk[:, 1] > 0.835))) & (np.abs(Pk[:, 0] - 0.002) < 0.0535); tgt = Pk[scalp] + Nk[scalp] * 0.0025
def settle(path, verbose=True):
    g, b = load(path); pr = g['meshes'][0]['primitives'][0]; P = acc(g, b, pr['attributes']['POSITION']).astype(float); T = acc(g, b, pr['indices']).reshape(-1, 3).astype(int); P = P[np.unique(T)]
    mn, mx = P.min(0), P.max(0); anchor = np.array([(mn[0] + mx[0]) / 2, mx[1], (mn[2] + mx[2]) / 2]); Q0 = P[np.random.default_rng(1).choice(len(P), min(len(P), 30000), replace=False)]; best = []
    for s0 in (0.14, 0.18, 0.23, 0.30, 0.38, 0.48):
        for f in (0.0, 0.08, 0.16, 0.26, 0.38, 0.5):
            for zf in (0.0, 0.12):
                A = np.array([anchor[0], mx[1] - f, anchor[2] + zf]); Q = (Q0 - A) * s0 + np.array([0.002, 0.914, 0.014]); s_tot = s0; t_tot = np.array([0.002, 0.914, 0.014]) - A * s0
                for it in range(30):
                    dist, k = cKDTree(Q).query(tgt); keep = dist <= np.percentile(dist, 80); q, p = Q[k[keep]], tgt[keep]; qm, pm = q.mean(0), p.mean(0)
                    sc = float(np.clip(((q - qm) * (p - pm)).sum() / max(((q - qm) ** 2).sum(), 1e-12), 0.94, 1.06)); t = pm - sc * qm; Q = Q * sc + t; s_tot *= sc; t_tot = t_tot * sc + t
                dist, _ = cKDTree(Q).query(tgt)
                # hair inside her head is a bad fit even if the scalp is touched: count hair points well inside the skull
                dq, kq = cKDTree(Pk).query(Q); inside = float((((Q - Pk[kq]) * Nk[kq]).sum(1) < -0.006)[dq < 0.03].mean()) if (dq < 0.03).any() else 0.0
                best.append((np.median(dist) * 1000 + np.percentile(dist, 80) * 500 + inside * 40, np.median(dist) * 1000, np.percentile(dist, 80) * 1000, inside, s_tot, t_tot))
    best.sort(key=lambda r: r[0]); out = []
    for sc_, med, p80, ins, s_, t_ in best[:1]:
        place = anchor * s_ + t_; out = (s_, place, med, p80, ins)
        if verbose: print('%-20s s=%.3f top=%.3f cx=%.3f cz=%.3f | scalp to hair: median %.1f mm, 80%% within %.1f mm, hair inside her head %.0f%% | next best s %.3f / %.3f' % (path.split('/')[-1][:-8], s_, place[1], place[0], place[2], med, p80, 100 * ins, best[1][4], best[2][4]))
    return out
if __name__ == '__main__':
    for path in sys.argv[1:]: settle(path)

def scan(path):
    """The settled fit hugs her crown and the back of her head and does not look at her forehead: with long hair all round, a
    cap can settle too small and end up centimetres inside her forehead (Fulani braids and locs: 29 mm). This looks at
    bigger sizes from the settled one, each slid into place (position only), and reports how deep the hair goes into
    her head and how far it stands off her scalp, to pick the smallest size that is not buried."""
    s0, place0, med0, p80, ins = settle(path, verbose=False); g, b = load(path); pr = g['meshes'][0]['primitives'][0]; P = acc(g, b, pr['attributes']['POSITION']).astype(float); T = acc(g, b, pr['indices']).reshape(-1, 3).astype(int); P = P[np.unique(T)]
    mn, mx = P.min(0), P.max(0); anchor = np.array([(mn[0] + mx[0]) / 2, mx[1], (mn[2] + mx[2]) / 2]); Q0 = P[np.random.default_rng(1).choice(len(P), min(len(P), 40000), replace=False)]; c = np.array([0.002, 0.86, 0.014]); kt = cKDTree(Pk)
    print('%s: settled s %.3f' % (path.split('/')[-1][:-8], s0))
    for k in (1.0, 1.08, 1.16, 1.24, 1.32, 1.42, 1.52):
        s = s0 * k; t = (place0 - anchor * s0 - c) * k + c; Q = Q0 * s + t
        for it in range(12):
            dist, kk = cKDTree(Q).query(tgt); keep = dist <= np.percentile(dist, 80); sh = (tgt[keep] - Q[kk[keep]]).mean(0); Q = Q + sh; t = t + sh
        dq, kq = kt.query(Q); sd = ((Q - Pk[kq]) * Nk[kq]).sum(1); near = dq < 0.035; top = near & (Q[:, 1] > 0.84); dist, _ = cKDTree(Q).query(tgt); pl = anchor * s + t
        print('   x%.2f s=%.3f top=%.3f cx=%.3f cz=%.3f | deepest inside her head %.1f mm, 1%% deeper than %.1f mm, %.1f%% deeper than 6 mm | scalp to hair median %.1f mm' % (k, s, pl[1], pl[0], pl[2], -sd[top].min() * 1000, -np.percentile(sd[top], 1) * 1000, 100 * (sd[top] < -0.006).mean(), np.median(dist) * 1000))
