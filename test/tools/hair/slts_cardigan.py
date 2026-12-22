"""Amy's cardigan, rebuilt (Dec 22): python3 slts_cardigan.py <cardigan.raw.glb> <base.raw.glb> <pink top.raw.glb> <out.glb>
The Dec 12 cardigan had torn front edges, a flat pale back panel hung partly on her arms (skin and top came through when she raised them)
and scraps of other colours inside. Kept: its sleeves, hearts and cuffs. New: the body, cut from her own shape a little outside her top
and moving exactly as she does; knit in the sleeves' purple; a ribbed band round the front, neck and hem; four buttons.
Unpack the inputs first: npx gltfpack -i <file> -o <file>.raw.glb -noq -kn -km -ke -si 1"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, slts_hair_lib as L
from slts_hair_seat import raw
from slts_hair_lib import subdivide, compact
from scipy.spatial import cKDTree
names = L.base_skeleton()[2]; NJ = len(names); short = lambda s: s.split(':')[-1].replace('mixamorig', ''); NM = {short(n): i for i, n in enumerate(names)}
def dense(g, d): re = np.array([NM[short(g['nodes'][j]['name'])] for j in g['skins'][0]['joints']]); return L.dense_weights(re[d['J'].astype(int)], d['W'], NJ)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def weld_mesh(A, T):
    _, first, iv = np.unique(np.round(A['P'], 5), axis=0, return_index=True, return_inverse=True); iv = iv.reshape(-1); T = iv[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]; return {k: v[first] for k, v in A.items()}, T
def clip(A, T, gv):
    """keep the part of the mesh where gv >= 0, cutting the triangles on the line"""
    add = {k: [] for k in A}; n = len(A['P']); memo = {}; out = []
    def cut(a, b):
        key = (a, b) if a < b else (b, a)
        if key not in memo:
            t = gv[a] / (gv[a] - gv[b]); memo[key] = n + len(add['P'])
            for k in A: add[k].append(A[k][a] * (1 - t) + A[k][b] * t)
        return memo[key]
    for tri in T:
        s = [gv[v] >= 0 for v in tri]; k = sum(s)
        if k == 3: out.append(tuple(tri)); continue
        if k == 0: continue
        i = s.index(True) if k == 1 else s.index(False); a, b, c = tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]
        if k == 1: out.append((a, cut(a, b), cut(a, c)))
        else: ab, ac = cut(a, b), cut(a, c); out += [(ab, b, c), (ab, c, ac)]
    return compact({k: np.concatenate([A[k], np.array(add[k])]) if add[k] else A[k] for k in A}, np.array(out))
def smooth(X, T, it, lam=.5, fixed=None):
    e = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); deg = np.maximum(np.bincount(e.reshape(-1), minlength=len(X)), 1)[:, None]
    for _ in range(it):
        S = np.zeros_like(X); np.add.at(S, e[:, 0], X[e[:, 1]]); np.add.at(S, e[:, 1], X[e[:, 0]]); Y = X + lam * (S / deg - X); X = Y if fixed is None else np.where(fixed[:, None], X, Y)
    return X
def loops(T):
    """the open edges of a mesh, joined up into lines"""
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); s = {}; [s.__setitem__((a, b), 1) for a, b in e]; nx = {a: b for a, b in e if (b, a) not in s}; out = []
    while nx:
        a = next(iter(nx)); l = [a]
        while l[-1] in nx: l.append(nx.pop(l[-1]))
        out.append(l)
    return out

g0, b0, CARD = raw(sys.argv[1]); g1, b1, BASE = raw(sys.argv[2]); g2, b2, TOP = raw(sys.argv[3])
nd_ = [n for n in g0['nodes'] if 'mesh' in n][0]; pr_ = g0['meshes'][nd_['mesh']]['primitives'][0]; CARD[0]['UV'] = L.acc(g0, b0, pr_['attributes']['TEXCOORD_%d' % CARD[0]['m']['pbrMetallicRoughness']['baseColorTexture'].get('texCoord', 0)]).astype(float)      # its picture uses the second set of coordinates
body = [d for d in BASE if d['P'][:, 1].min() < .1][0]; sleeves = CARD[0]
POS = L.base_skeleton()[3]
def on_arm(p):
    """how far along the nearer upper arm (from the shoulder joint) and how far from its middle"""
    best = None
    for s_ in ('Left', 'Right'):
        a, b = POS[NM[s_ + 'Arm']], POS[NM[s_ + 'ForeArm']]; u = (b - a) / np.linalg.norm(b - a); t = (p - a) @ u; r = np.linalg.norm(p - a - t[:, None] * u, axis=1); best = (t, r) if best is None else (np.where(r < best[1], t, best[0]), np.minimum(r, best[1]))
    return best
SEAM = .030                                                                    # the sleeve starts this far down her arm
CX = float(np.median(body['P'][(np.abs(body['P'][:, 1] - .65) < .02), 0]))

# ---------------------------------------------------------------- her torso, as cloth
# her body and top have hidden layers, so the cloth is not made from their triangles: everything within a few millimetres of them is
# filled in, hollows are bridged the way cloth bridges them (under the bust, small of the back), and the outside of that is the cloth
from scipy import ndimage as nd; from skimage.measure import marching_cubes
def spread(d, step=.0015):
    a, b_, c_ = (d['P'][d['T'][:, i]] for i in range(3)); L_ = np.maximum(np.linalg.norm(b_ - a, axis=1), np.linalg.norm(c_ - a, axis=1)); out = [d['P']]
    n = np.clip(np.ceil(L_ / step), 1, 30).astype(int)
    for m in np.unique(n):
        q_ = n == m; u_, v_ = np.meshgrid(np.arange(m + 1) / m, np.arange(m + 1) / m); o_ = (u_ + v_) <= 1 + 1e-9
        for uu, vv in zip(u_[o_], v_[o_]): out.append(a[q_] * (1 - uu - vv) + b_[q_] * uu + c_[q_] * vv)
    return np.concatenate(out)
VX = .002; lo_ = np.array([CX - .17, .56, -.10]); dim = (np.array([.34, .27, .24]) / VX).astype(int); occ = np.zeros(dim, bool)
for d in [body] + TOP:
    I = np.floor((spread(d) - lo_) / VX).astype(int); I = I[((I >= 0) & (I < dim)).all(1)]; occ[tuple(I.T)] = True
dist = nd.distance_transform_edt(~occ) * VX; solid = dist < .0085; solid[:, 0] = solid[:, 1]; pad = np.pad(solid, 1); pad[:, 0] = True      # closed below, so her inside counts as inside
out_ = nd.label(~pad)[0]; solid = (out_ != out_[0, -1, 0])[1:-1, 1:-1, 1:-1]
R_ = .024; big = nd.distance_transform_edt(~solid) * VX < R_; solid |= nd.distance_transform_edt(big) * VX > R_ + VX
f = nd.gaussian_filter(solid.astype(np.float32), 3.0); f = np.maximum(f, nd.gaussian_filter((dist < .0070).astype(np.float32), 1.2) * .999); f = nd.gaussian_filter(f, 1.0)
V_, F_, _, _ = marching_cubes(f, .5, step_size=2); P0 = V_ * VX + lo_ + VX / 2; P0 = smooth(P0, F_, 6); bt = cKDTree(body['P']); BD = dense(g1, body); d_, j_ = bt.query(P0, k=6); w_ = 1 / (d_ + .002) ** 2; w_ /= w_.sum(1, keepdims=True); DD = (BD[j_] * w_[..., None]).sum(1); DD = np.stack([DD[:, k] for k in range(NJ)], 1)
DD = smooth(DD, F_, 12); A = dict(P=P0, D=DD); T = F_.astype(int); nv = L.vertex_normals(P0, T)
if ((P0 - [CX, .68, 0]) * nv).sum() < 0: T = T[:, ::-1]
A, T = weld_mesh(A, T); X = A['P']; print('cloth round her:', len(X), 'points')
D_ = A['D']; arm = sum(D_[:, NM[s + b]] for s in ('Left', 'Right') for b in ('Arm', 'ForeArm', 'Hand')); A['arm'] = arm[:, None]

# ---------------------------------------------------------------- the pattern: hem, open front, neckline, armholes
x, y, z = X[:, 0] - CX, X[:, 1], X[:, 2]; HEM = .612
w = np.interp(y, [.60, .66, .70, .73, .755, .775, .79], [.036, .040, .046, .047, .043, .039, .037])      # half the opening
front = sm(-.012, .010, z); neck = np.hypot(x, (z + .012) * 1.05)
gv = np.minimum.reduce([y - HEM, (np.abs(x) - w) * front + (1 - front) * .05, (neck - .0375) * sm(.745, .765, y) + (1 - sm(.745, .765, y)) * .05, np.maximum(SEAM + .062 - on_arm(X)[0], (.45 - A['arm'][:, 0]) * .12)])
A['P'] = X = X - L.vertex_normals(X, T) * (.0050 * sm(SEAM - .006, SEAM + .008, on_arm(X)[0]) * sm(.3, .6, A['arm'][:, 0]))[:, None]      # tucked into the sleeve
A['g'] = gv[:, None]; A, T = clip(A, T, gv); lab = np.unique(L.top4(A['D'])[0][:, 0]); X = A['P']
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
lb = connected_components(coo_matrix((np.ones(2 * len(T)), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), shape=(len(X),) * 2), False)[1][T[:, 0]]; T = T[lb == np.bincount(lb).argmax()]; A, T = compact(A, T); A, T = weld_mesh(A, T)
print('cut out:', len(T), 'triangles')

# ---------------------------------------------------------------- sleeves of the old one: what hangs on her arms
S = dict(P=sleeves['P'].copy(), N=sleeves['N'], UV=sleeves['UV'], D=dense(g0, sleeves)); Ts = sleeves['T']; a_ = sum(S['D'][:, NM[s + b]] for s in ('Left', 'Right') for b in ('Arm', 'ForeArm', 'Hand'))
for _ in range(1): S['a'] = a_[:, None]; S, Ts = subdivide(S, Ts); a_ = S['a'][:, 0]
t_, r_ = on_arm(S['P']); print('sleeve radius', np.percentile(r_[(t_ > SEAM) & (t_ < SEAM + .03)], [5, 50, 95]).round(3)); cut_ = np.minimum.reduce([t_ - SEAM, .052 - r_ + sm(.10, .16, t_) * .05, (a_ - .40) * .12]); S, Ts = clip(S, Ts, cut_); lb = connected_components(coo_matrix((np.ones(2 * len(Ts)), (lambda I: (np.r_[I[Ts[:, 0]], I[Ts[:, 1]]], np.r_[I[Ts[:, 1]], I[Ts[:, 2]]]))(np.unique(np.round(S['P'], 5), axis=0, return_inverse=True)[1].reshape(-1)))), False)[1][np.unique(np.round(S['P'], 5), axis=0, return_inverse=True)[1].reshape(-1)[Ts[:, 0]]]
n_ = np.bincount(lb); Ts = Ts[n_[lb] > .2 * n_.max()]; S, Ts = compact(S, Ts); print('sleeves:', len(Ts), 'triangles, x from', np.abs(S['P'][:, 0] - CX).min().round(3))

# ---------------------------------------------------------------- the knit
tex = cv2.imdecode(np.frombuffer(L.image_bytes(g0, b0, sleeves['m']['pbrMetallicRoughness']['baseColorTexture']['index'])[0], np.uint8), 1); q = tex[(S['UV'][:, 1] * 2048).astype(int) % 2048, (S['UV'][:, 0] * 2048).astype(int) % 2048].astype(float); purple = q[(q[:, 0] > q[:, 2] * 1.25) & (q[:, 0] > 90)]; lo, mid, hi = np.percentile(purple, [12, 50, 88], axis=0); print('purple of the sleeves (BGR):', lo.round(), mid.round(), hi.round())
TN = 1024; rng = np.random.default_rng(5); u = np.arange(TN) / TN; RIBS = 36                                  # one picture = one turn round her body
def yarn(shape, s): n = cv2.GaussianBlur(rng.standard_normal(shape).astype(np.float32), (0, 0), s); return n / n.std()
rib = .5 + .5 * np.cos(2 * np.pi * RIBS * u); rib = np.clip(rib * 1.25 - .05, 0, 1)[None] ** .8; soft = yarn((TN, TN), 28) * .10 + yarn((TN, TN), 2.2) * .035; st = .05 * np.sin(2 * np.pi * (np.arange(TN)[:, None] / 9 + np.abs(((u[None] * RIBS) % 1) - .5) * 1.4)); v = np.clip(.20 + .62 * rib + soft + st * rib, 0, 1)[..., None]
knit = np.where(v < .5, lo + (mid - lo) * v * 2, mid + (hi - mid) * (v - .5) * 2)
band = np.clip(.10 + .55 * np.clip(.5 + .5 * np.cos(2 * np.pi * 32 * np.arange(256) / 256), 0, 1)[None] + yarn((128, 256), 2) * .04, 0, 1)[..., None]; band = lo * .82 + (mid - lo * .82) * band
sheet = np.zeros((TN + 128 + 64, TN, 3)); sheet[:TN] = knit; sheet[TN:TN + 128] = np.tile(band, (1, 4, 1)); gold = np.array([70., 140., 205.]); sheet[TN + 128:] = gold; H_ = sheet.shape[0]
hsv = cv2.cvtColor(tex, cv2.COLOR_BGR2HSV).astype(int); pale = ((hsv[..., 0] > 118) & (hsv[..., 0] < 152) & (hsv[..., 1] < 128) & (hsv[..., 2] > 105)).astype(np.float32); pale = cv2.GaussianBlur(cv2.morphologyEx(pale, cv2.MORPH_OPEN, np.ones((5, 5))), (0, 0), 2)[..., None]
gray = cv2.cvtColor(tex, cv2.COLOR_BGR2GRAY).astype(float)[..., None]; mean = (gray * pale).sum() / max(pale.sum(), 1); re_ = np.clip(mid * np.clip(gray / mean, .6, 1.3), 0, 255); tex2 = tex * (1 - pale) + re_ * pale; print('pale paint matched: %.1f%% of the picture' % (100 * (pale > .5).mean()))
sjpg = cv2.imencode('.jpg', np.clip(tex2, 0, 255).astype(np.uint8), [1, 92])[1].tobytes()
ok, jpg = cv2.imencode('.jpg', np.clip(sheet, 0, 255).astype(np.uint8), [1, 92])
th = np.arctan2(A['P'][:, 0] - CX, -(A['P'][:, 2] - .008)); UVb = np.stack([th / (2 * np.pi) + .5, (.80 - A['P'][:, 1]) / .22 * (TN - 8) / H_], 1)
Nb = L.vertex_normals(A['P'], T); parts = [dict(P=A['P'], N=Nb, UV=UVb, D=A['D'], T=T)]

# ---------------------------------------------------------------- the ribbed band along the open edges
tr = cKDTree(A['P'])
def ribbon(line, closed, wide, lift, start=0.):
    p = np.array(line, float); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; n = int(ln[-1] / .0035); s_ = np.linspace(0, ln[-1], n); p = np.stack([np.interp(s_, ln, p[:, k]) for k in range(3)], 1)
    for _ in range(14): r = p.copy(); r[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4; p = r
    d_, j = tr.query(p, k=6); nn = Nb[j].mean(1)
    for _ in range(6): nn[1:-1] = (nn[:-2] + nn[1:-1] * 2 + nn[2:]) / 4
    nn /= np.linalg.norm(nn, axis=1, keepdims=True); tg = np.gradient(p, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); inn = np.cross(nn, tg); far = tr.query(p + inn * .012)[0] > tr.query(p - inn * .012)[0]; inn *= -1 if far.mean() > .5 else 1
    prof = [(-.0030, -.0022), (-.0042, lift * .5), (-.0026, lift), (wide * .5, lift * 1.12), (wide - .0015, lift), (wide, -.0012)]; rows = [p + inn * a + nn * b for a, b in prof]; V = np.stack(rows, 1); m = len(prof)
    uv = np.stack([np.stack([s_ / .26, np.full(n, (TN + 6 + 116 * i / (m - 1)) / H_)], 1) for i in range(m)], 1); F = []
    for i in range(n - 1):
        for k in range(m - 1): a, b = i * m + k, i * m + k + 1; F += [(a, b, a + m), (b, b + m, a + m)]
    V = V.reshape(-1, 3); F = np.array(F); nv = L.vertex_normals(V, F)
    if (nv * np.repeat(nn, m, 0)).sum() < 0: F = F[:, ::-1]; nv = -nv
    wt = A['D'][np.repeat(tr.query(p + inn * .003, k=4)[1], m, 0)].mean(1); parts.append(dict(P=V, N=nv, UV=uv.reshape(-1, 2), D=wt, T=F)); return p, inn, nn, s_
edge = [];
for l in loops(T):
    if len(l) < 25: continue
    p = A['P'][l]; ar = A['arm'][l, 0]
    if ar.mean() > .5: continue                                   # an armhole: hidden in the sleeve
    edge.append(p); print('edge', len(l), 'closed' if l[0] == l[-1] else 'open', p.min(0).round(3), p.max(0).round(3))
rim = max(edge, key=len); hem = (rim[:, 1] < HEM + .0012)
roll = np.argmax(hem & ~np.roll(hem, 1)); rim2 = np.roll(rim[:-1], -roll, 0); hem2 = np.roll(hem[:-1], -roll); nh = np.argmin(hem2) if not hem2.all() else len(hem2); H1, F1 = rim2[:nh], np.concatenate([rim2[nh - 1:], rim2[:1]]); print('hem', len(H1), 'front and neck', len(F1))
ribbon(H1, False, .017, .0030); fp, fi, fn, fs = ribbon(F1, False, .0125, .0042)
# a ribbed ring over each sleeve seam, following the sleeve's own outline
st_ = cKDTree(S['P'])
for sd in ('Left', 'Right'):
    a0, b0_ = POS[NM[sd + 'Arm']], POS[NM[sd + 'ForeArm']]; u_ = (b0_ - a0) / np.linalg.norm(b0_ - a0); e1 = np.cross(u_, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(u_, e1); K_ = 72; an = np.arange(K_) * 2 * np.pi / K_
    pts = np.concatenate([S['P'], A['P'][A['arm'][:, 0] > .2]]); rel = pts - a0; tt = rel @ u_; q_ = (np.abs(tt - SEAM - .004) < .009); rel = rel[q_]; aa = np.arctan2(rel @ e2, rel @ e1); rr = np.hypot(rel @ e2, rel @ e1); ok_ = rr < .056; aa, rr = aa[ok_], rr[ok_]
    rad = np.array([np.percentile(rr[np.abs((aa - x + np.pi) % (2 * np.pi) - np.pi) < .2], 88) if (np.abs((aa - x + np.pi) % (2 * np.pi) - np.pi) < .2).sum() > 3 else np.nan for x in an]); g_ = np.isnan(rad); rad[g_] = np.interp(an[g_], an[~g_], rad[~g_], period=2 * np.pi)
    for _ in range(4): rad = (np.roll(rad, 1) + 2 * rad + np.roll(rad, -1)) / 4
    prof = [(-.0042, -.004), (-.0036, .0004), (0, .0012), (.0036, .0004), (.0042, -.004)]; V = np.stack([a0 + u_ * (SEAM + .002 + t_) + (np.cos(an)[:, None] * e1 + np.sin(an)[:, None] * e2) * (rad + h_)[:, None] for t_, h_ in prof], 1); m = len(prof); V = np.concatenate([V, V[:1]]); F = []
    for i in range(K_):
        for k in range(m - 1): a, b = i * m + k, i * m + k + 1; F += [(a, b, a + m), (b, b + m, a + m)]
    uv = np.stack([np.stack([np.full(K_ + 1, (10.27 + .06 * k) / RIBS), np.arange(K_ + 1) / K_ * .8 * TN / H_], 1) for k in range(m)], 1); V = V.reshape(-1, 3); F = np.array(F); nv = L.vertex_normals(V, F); out3 = V - a0 - ((V - a0) @ u_)[:, None] * u_
    if (nv * out3).sum() < 0: F = F[:, ::-1]; nv = -nv
    d1, j1 = tr.query(V, k=4); parts.append(dict(P=V, N=nv, UV=uv.reshape(-1, 2), D=A['D'][j1].mean(1), T=F))
left = np.nonzero((fp[:, 0] > CX) & (fp[:, 1] < .725) & (fp[:, 1] > .60))[0]                               # buttons on the side they were on
for yb in (.627, .655, .683, .711):
    i = left[np.argmin(np.abs(fp[left, 1] - yb))]; c = fp[i] + fi[i] * .0052 + fn[i] * .0050; t1 = np.cross(fn[i], [0, 1, 0]); t1 /= np.linalg.norm(t1); t2 = np.cross(fn[i], t1); a = np.arange(16) * 2 * np.pi / 16; ring = lambda r, h: c + (np.cos(a)[:, None] * t1 + np.sin(a)[:, None] * t2) * r + fn[i] * h
    V = np.concatenate([ring(.0050, -.001), ring(.0050, .0016), ring(.0040, .0024), ring(.0032, .0015), [c + fn[i] * .0015]]); F = []
    for r in range(3):
        for k in range(16): p0, p1 = r * 16 + k, r * 16 + (k + 1) % 16; F += [(p0, p1, p0 + 16), (p1, p1 + 16, p0 + 16)]
    F += [(48 + k, 48 + (k + 1) % 16, 64) for k in range(16)]; F = np.array(F); nv = L.vertex_normals(V, F)
    if (nv[64] @ fn[i]) < 0: F = F[:, ::-1]; nv = -nv
    parts.append(dict(P=V, N=nv, UV=np.tile([.5, (TN + 160) / H_], (len(V), 1)), D=np.tile(A['D'][tr.query(c, k=4)[1]].mean(0), (len(V), 1)), T=F))
off = np.r_[0, np.cumsum([len(p['P']) for p in parts])]; M = {k: np.concatenate([p[k] for p in parts]) for k in ('P', 'N', 'UV', 'D')}; TT = np.concatenate([p['T'] + o for p, o in zip(parts, off)]); J, W = L.top4(M['D']); Js, Ws = L.top4(S['D'])
L.write_part(sys.argv[4], [dict(P=S['P'], N=S['N'], UV=S['UV'], T=Ts, J=Js, W=Ws, name='Amy_Cardigan_Sleeves', rough=.85, double=True, jpg=sjpg), dict(P=M['P'], N=M['N'], UV=M['UV'], T=TT, J=J, W=W, name='Amy_Cardigan_Knit', rough=.85, double=True, jpg=jpg.tobytes())], 'Amy_Cardigan')
print('written: %d triangles' % (len(Ts) + len(TT)))
