"""Joints for Amy's hair (Dec 21, third pass), so that it moves the way the Calamity War locs do.

  python3 slts_hair_rig.py <piece.raw.glb> <head.raw.glb> <out.glb> locks|loose|rope [option=value ...]

locks   every loc / braid / twist is found in the fused model, cut free of its neighbours and given a chain of joints of its own
loose   hair that is not braided: soft sections; every point is shared by the two sections beside it, so nothing parts or clumps
rope    a few thick braids or a braided ponytail: as loose, with few sections
The crown is never given to a joint: everything above `root` (and, for loose hair, everything lying on her skull) stays on her head.
Unpack inputs first: npx gltfpack -i <piece>.glb -o <piece>.raw.glb -noq -kn -km -ke -si 1. Pack with -cc -kn -vtf -ke as usual."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, slts_hair_lib as L
from slts_hair_seat import raw
from scipy.spatial import cKDTree
C = np.array([.002, .855, .012]); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---------------------------------------------------------------- finding the locks
def weld(P): return np.unique(np.round(P, 5), axis=0, return_inverse=True)[1].reshape(-1)
def segment(P, T, k=60., mn=60):
    """a number for every triangle: which lock it belongs to. Neighbouring triangles are joined unless a crease that runs ALONG
    the strand lies between them (the groove between two locs); creases across it (the texture of a twist) do not count."""
    iv = weld(P); W = iv[T]; nf = len(T); E = np.sort(np.concatenate([W[:, [0, 1]], W[:, [1, 2]], W[:, [2, 0]]]), 1); F = np.tile(np.arange(nf), 3); o = np.lexsort((E[:, 1], E[:, 0])); E, F = E[o], F[o]
    s = (E[1:] == E[:-1]).all(1); a, b, ed = F[:-1][s], F[1:][s], E[:-1][s]; q = a != b; a, b, ed = a[q], b[q], ed[q]
    p = P[T]; n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); ar = np.linalg.norm(n, axis=1); n /= np.maximum(ar, 1e-12)[:, None]; c = p.mean(1)
    d, j = cKDTree(c).query(c, k=40, distance_upper_bound=.007); ok = np.isfinite(d); j = np.where(ok, j, 0); w = ok * ar[j] * ((n[j] * n[:, None]).sum(-1) > -.3)
    M = np.einsum('fk,fki,fkj->fij', w, n[j], n[j]); M /= np.maximum(np.trace(M, axis1=1, axis2=2), 1e-20)[:, None, None]; u = np.linalg.eigh(M)[1][:, :, 0]      # the way each bit of strand runs
    U = np.zeros((iv.max() + 1, 3)); U[iv] = P; ev = U[ed[:, 1]] - U[ed[:, 0]]; ev /= np.maximum(np.linalg.norm(ev, axis=1, keepdims=True), 1e-12)
    ang = np.degrees(np.arccos(np.clip((n[a] * n[b]).sum(1), -1, 1))); par = .5 * np.abs((ev * u[a]).sum(1)) + .5 * np.abs((ev * u[b]).sum(1)); cost = np.where(((c[b] - c[a]) * n[a]).sum(1) > 0, ang, 0) * par ** 2
    o = np.argsort(cost, kind='stable'); pa = np.arange(nf); it = np.zeros(nf); sz = np.ones(nf)
    def f(x):
        while pa[x] != x: pa[x] = pa[pa[x]]; x = pa[x]
        return x
    for i in o:
        x, y = f(a[i]), f(b[i])
        if x != y and cost[i] <= min(it[x] + k / sz[x], it[y] + k / sz[y]): pa[y] = x; sz[x] += sz[y]; it[x] = cost[i]
    for i in o:
        x, y = f(a[i]), f(b[i])
        if x != y and min(sz[x], sz[y]) < mn: pa[y] = x; sz[x] += sz[y]
    return np.unique([f(x) for x in range(nf)], return_inverse=True)[1], c, ar

def centre_line(p, w, y0, y1, step=.012):
    """the middle of a strand at evenly spaced heights from y0 down to y1"""
    ys = np.linspace(y0, y1, max(2, int(round((y0 - y1) / step)) + 1)); out = []; h = max(.6 * (ys[0] - ys[1]), .004)
    for y in ys: g = w * np.exp(-((p[:, 1] - y) / h) ** 2) + 1e-12; q = (g[:, None] * p).sum(0) / g.sum(); out.append([q[0], y, q[2]])
    out = np.array(out); s = out.copy()
    for _ in range(2): s[1:-1] = (s[:-2] + 2 * s[1:-1] + s[2:]) / 4
    return s
def resample(line, seg):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; n = int(np.clip(round(d[-1] / seg), 2, 7)); t = np.linspace(0, d[-1], n + 1); return np.stack([np.interp(t, d, line[:, k]) for k in range(3)], 1)
def along(chain, P):
    """for each point: how far along the chain (0 = root, n = tip) its nearest spot is, and how far away"""
    best = np.full(len(P), np.inf); t = np.zeros(len(P))
    for i in range(len(chain) - 1):
        a, ab = chain[i], chain[i + 1] - chain[i]; u = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); d = np.linalg.norm(P - (a + u[:, None] * ab), axis=1); k = d < best - 1e-9; best[k] = d[k]; t[k] = i + u[k]
    return t, best
def seg_weights(t, n):
    """two joints and their shares for a point t segments along: each joint owns its segment, blending over the bend"""
    i = np.clip(np.floor(t).astype(int), 0, n - 1); f = t - i; j = np.where(f > .5, np.minimum(i + 1, n - 1), i - 1); w = np.where(f > .5, sm(.5, 1.5, f), sm(.5, -.5, f)); return i, 1 - w, j, w      # j = -1: her head

def main():
    opt = dict(a.split('=') for a in sys.argv[5:]); O = lambda k, d: float(opt.get(k, d)); kind = sys.argv[4]
    g, b, H = raw(sys.argv[1]); B = raw(sys.argv[2])[2]; d = H[0]; P, T = d['P'], d['T']
    names = L.base_skeleton()[2]; nb = len(names); hj = [i for i, x in enumerate(names) if x.endswith('Head')][0]; chains = []; Ys, Yb = O('root', .86), O('root_back', O('root', .86)); seg = O('seg', .045)
    tp = P[T]; longest = np.max([np.linalg.norm(tp[:, i] - tp[:, (i + 1) % 3], axis=1) for i in range(3)], 0); deep = np.linalg.norm(np.cross(tp[:, 1] - tp[:, 0], tp[:, 2] - tp[:, 0]), axis=1) / longest
    bad = (deep > O('panel', .0085)) & (tp[..., 1].mean(1) < .80)      # the models close their gaps with large flat sheets. Strands have long thin triangles; only a sheet has wide ones
    T = T[~bad]; print('flat sheets cut: %d triangles' % bad.sum())
    iv0 = weld(P); from_ = iv0[T]; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    lab0 = connected_components(coo_matrix((np.ones(2 * len(T)), (np.r_[from_[:, 0], from_[:, 1]], np.r_[from_[:, 1], from_[:, 2]])), shape=(iv0.max() + 1,) * 2), False)[1][from_[:, 0]]; crumb = (np.bincount(lab0)[lab0] < O('crumb', 60)) & (P[T][..., 1].mean(1) < .80); T = T[~crumb]; print('crumbs', crumb.sum())
    yroot = lambda p: Ys + (Yb - Ys) * sm(-.02, -.06, p[..., 2])
    if kind == 'locks':
        lab, c, ar = segment(P, T, O('k', 60)); low = c[:, 1] < yroot(c) - .004; R = []
        for l in range(lab.max() + 1):
            f = np.nonzero((lab == l) & low)[0]
            if not len(f): continue
            v = P[T[f]].reshape(-1, 3); wt = np.repeat(ar[f], 3); R.append(dict(f=f, v=v, w=wt, top=np.percentile(v[:, 1], 99), bot=np.percentile(v[:, 1], .5), n=len(f), wide=np.sqrt(np.average((v[:, 0] - np.average(v[:, 0], weights=wt)) ** 2, weights=wt))))
        good = lambda r: r['n'] >= O('min', 260) and r['top'] - r['bot'] > O('long', .035); big = [r for r in R if good(r)]; rest = [r for r in R if not good(r)]; print('pieces %d, locks %d' % (len(R), len(big)))
        def join(r, s):
            for q in ('f', 'v', 'w'): s[q] = np.concatenate([s[q], r[q]])
            s['top'], s['bot'], s['n'] = max(s['top'], r['top']) if r['n'] > 200 else s['top'], min(s['bot'], r['bot']) if r['n'] > 200 else s['bot'], s['n'] + r['n']; s['tree'] = None
        def near(r, pool):
            m = r['v'][::max(1, len(r['v']) // 60)]; ds = [np.inf if s is r else np.mean(cKDTree(s['v'][::4]).query(m)[0] if s.get('tree') is None and not s.update(tree=cKDTree(s['v'][::4])) else s['tree'].query(m)[0]) for s in pool]; return int(np.argmin(ds))
        while len(big) > O('max', 84): i_ = min(range(len(big)), key=lambda q: big[q]['n']); r = big.pop(i_); join(r, big[near(r, big)])      # the slightest ones ride with the lock beside them
        home = [near(r, big) for r in rest]
        for r in big: r['line0'] = centre_line(r['v'], r['w'], r['top'], r['bot'])
        for r, h in zip(rest, home): join(r, big[h])
        for r in big:
            ln = r['line0']; y0 = float(yroot(ln[0])); r['line'] = ln
            if ln[0, 1] < y0 - .012:                                       # it comes out from under another lock: its joints start at the scalp all the same, along the lock above it
                best = None
                for s in big:
                    q = s['line0']
                    if s is r or q[0, 1] < min(y0 - .012, ln[0, 1] + .03) or q[-1, 1] > ln[0, 1]: continue
                    at = np.array([np.interp(ln[0, 1], q[::-1, 1], q[::-1, k]) for k in range(3)]); e = np.linalg.norm(at - ln[0])
                    if best is None or e < best[0]: best = (e, q, at)
                if best and best[0] < .05: q = best[1][best[1][:, 1] > ln[0, 1] + .006]; up = q + (ln[0] - best[2]) * np.clip(1 - (q[:, 1:2] - ln[0, 1]) / .12, .3, 1)
                else: ys = np.arange(y0, ln[0, 1] + .006, -.012); f_ = ((ys - ln[0, 1]) / max(y0 - ln[0, 1], 1e-6))[:, None]; tgt = C + (np.array([ln[0, 0], 0, ln[0, 2]]) - C) * .75; up = np.stack([ln[0, 0] + (tgt[0] - ln[0, 0]) * f_[:, 0], ys, ln[0, 2] + (tgt[2] - ln[0, 2]) * f_[:, 0]], 1)
                r['line'] = np.concatenate([up, ln])
            r['line'] = r['line'][r['line'][:, 1] <= y0 + .006] if (r['line'][:, 1] <= y0 + .006).sum() > 1 else r['line']
        own = np.full(len(T), -1)
        for k, r in enumerate(big): own[r['f']] = k; chains.append(resample(r['line'], seg))
        key = np.stack([T.reshape(-1), np.repeat(own, 3)], 1); uq, inv = np.unique(key, axis=0, return_inverse=True); vi, vo = uq[:, 0], uq[:, 1]; T2 = inv.reshape(-1, 3)      # each lock its own copy of the points it shares with its neighbours
        off = nb + np.r_[0, np.cumsum([len(x) - 1 for x in chains])]; J = np.zeros((len(vi), 4), int); W = np.zeros((len(vi), 4)); J[:, 0] = hj; W[:, 0] = 1
        for k, ch in enumerate(chains):
            m = np.nonzero(vo == k)[0]; t, _ = along(ch, P[vi[m]]); i, w1, j, w2 = seg_weights(t, len(ch) - 1); J[m, 0] = off[k] + i; W[m, 0] = w1; J[m, 1] = np.where(j < 0, hj, off[k] + j); W[m, 1] = w2
            up = sm(-.004, .012, P[vi[m], 1] - yroot(P[vi[m]])); J[m, 2] = hj; W[m, 2] = up; W[m, :2] *= (1 - up)[:, None]
    else:
        Rs = cKDTree(np.concatenate([x['P'] for x in B[:2]])); dist = Rs.query(P)[0]; free = sm(0, O('ease', .03), yroot(P) - P[:, 1]) * np.maximum(sm(O('skin0', .004), O('skin', .014), dist), sm(.80, .77, P[:, 1]))
        free *= 1 - sm(.035, .055, P[:, 2]) * sm(.80, .82, P[:, 1])       # fringe and the bits that frame her eyes stay put
        iv = weld(P); acc_ = np.zeros(iv.max() + 1); np.maximum.at(acc_, iv, free); free = acc_[iv]
        m = np.nonzero(free > .5)[0]; X = P[m][:, [0, 2]]; K = int(O('n', 16)); rng = np.random.default_rng(3); cen = X[[rng.integers(len(X))]]
        while len(cen) < K: dd = ((X[:, None] - cen[None]) ** 2).sum(-1).min(1); cen = np.concatenate([cen, X[[dd.argmax()]]])
        for _ in range(12): l = ((X[:, None] - cen[None]) ** 2).sum(-1).argmin(1); cen = np.array([X[l == k].mean(0) if (l == k).any() else cen[k] for k in range(K)])
        lines = []
        for k in range(K):
            v = P[m[l == k]]
            if len(v) < 40: continue
            top = float(yroot(v.mean(0))); bot = np.percentile(v[:, 1], 1)
            if top - bot < .025: continue
            ln = centre_line(v, np.ones(len(v)), min(top, np.percentile(v[:, 1], 99)), bot)
            if ln[0, 1] < top - .012:                                       # a section that starts lower down still hangs from the scalp
                ys = np.arange(top, ln[0, 1] + .006, -.012); f_ = (ys - ln[0, 1]) / (top - ln[0, 1]); s = np.array([C[0], C[2]]) + (ln[0, [0, 2]] - C[[0, 2]]) * O('pull', .8); up = np.stack([ln[0, 0] + (s[0] - ln[0, 0]) * f_, ys, ln[0, 2] + (s[1] - ln[0, 2]) * f_], 1); ln = np.concatenate([up, ln])
            lines.append(ln); chains.append(resample(ln, seg))
        off = nb + np.r_[0, np.cumsum([len(x) - 1 for x in chains])]; vi = np.arange(len(P)); T2 = T; D = np.array([along(ch, P)[1] for ch in chains]).T; tt = np.array([along(ch, P)[0] for ch in chains]).T
        # hair over her shoulders and hair down her back part at the shoulder: a section shares only with its own side
        fr = np.array([ch[len(ch) // 2:, 2].mean() > O('front', -.022) for ch in chains]); o = np.argsort(D, 1)
        if fr.any() and (~fr).any(): side = fr[o[:, 0]]; D = D + np.where(fr[None] != side[:, None], 9., 0)
        else: side = np.zeros(len(P), bool)
        cut = (side[T].min(1) != side[T].max(1)) & (free[T].min(1) > .55); T2 = T[~cut]; print('front sections %d, parted at the shoulders: %d triangles' % (fr.sum(), cut.sum()))
        J = np.zeros((len(P), 4), int); W = np.zeros((len(P), 4)); o = np.argsort(D, 1); n_ = len(chains); r_ = np.arange(len(P)); dense = np.zeros((len(P), off[-1])); dense[:, hj] = 1 - free
        k3 = min(4, n_); dk = np.take_along_axis(D, o[:, :k3], 1); far = dk[:, -1:] if n_ > k3 - 1 and n_ > 1 else dk[:, :1] + 1; far = np.minimum(far, .09); wk = np.maximum(1 - dk / np.maximum(far, 1e-6), 0) ** 1.5 if n_ > 1 else np.ones_like(dk); wk += 1e-6 * (np.arange(k3) == 0); wk /= wk.sum(1, keepdims=True)
        for q in range(k3):
            for k in range(n_):
                s = np.nonzero((o[:, q] == k) & (free > 0) & (wk[:, q] > 0))[0]
                if not len(s): continue
                i, w1, j, w2 = seg_weights(tt[s, k], len(chains[k]) - 1); np.add.at(dense, (s, off[k] + i), free[s] * wk[s, q] * w1); np.add.at(dense, (s, np.where(j < 0, hj, off[k] + j)), free[s] * wk[s, q] * w2)
        J, W = L.top4(dense)
        # points that share a place must share their joints, or a seam opens
        first = np.zeros(iv.max() + 1, int); first[iv[::-1]] = r_[::-1]; J, W = J[first[iv]], W[first[iv]]
    print(kind, 'chains', len(chains), 'joints', sum(len(x) - 1 for x in chains), 'points', len(P), '->', len(vi), 'length %.3f to %.3f' % (min(np.linalg.norm(np.diff(x, axis=0), axis=1).sum() for x in chains), max(np.linalg.norm(np.diff(x, axis=0), axis=1).sum() for x in chains)))
    out = []
    re = np.array([names.index(g['nodes'][j]['name']) for j in g['skins'][0]['joints']])
    for k, x in enumerate(H):
        q = x['m']['pbrMetallicRoughness']; e = dict(name=x['m']['name'], rough=q['roughnessFactor'], double=x['m'].get('doubleSided', False), blend=x['m'].get('alphaMode') == 'BLEND')
        if k == 0: e.update(P=P[vi], N=x['N'][vi], UV=x['UV'][vi], T=T2, J=J, W=W, C=None); e['jpg'] = L.image_bytes(g, b, q['baseColorTexture']['index'])[0]
        else: e.update(P=x['P'], N=x['N'], UV=x.get('UV'), T=x['T'], J=re[x['J'].astype(int)], W=x['W'], C=x.get('C'))
        out.append(e)
    L.write_part(sys.argv[3], out, H[0]['m']['name'], chains=chains)
if __name__ == '__main__': main()
