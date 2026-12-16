"""Build Amy's bald head for the closet: her current face (clean edge) + the older bald base's skull, ears and nape fitted
under it + clean gold hoops.

Why: the Dec 12 dress-up base has no head under its baked afro (a face, earrings and the afro, nothing else), so no other
hairstyle has anything to sit on. This piece stands in for the head part of the base while a different hairstyle is worn.

  python3 slts_build_amy_head.py <out.glb> [scale=0.90] [debug=1]
"""
import os as _os
REPO = _os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', '..'))   # the game's folder
WORK = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '_work', '')      # scratch files shared by the head and hair builders
_os.makedirs(WORK, exist_ok=True)
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, cv2, json
from scipy.spatial import cKDTree
from slts_hair_lib import load, acc, image_bytes, node_world, base_skeleton, write_part, BASE_GLB
from slts_amy_head import sample
from slts_amy_face import clean_face, weld, boundary_edges, tri_components
from slts_head_align import v1head, eyes
OUT = sys.argv[1]; opt = dict(a.split('=') for a in sys.argv[2:]); SCALE = float(opt.get('scale', 0.90)); DEBUG = opt.get('debug') == '1'
DBG = WORK
AX = np.array([0.002, 0.0, 0.012]); RAD = 0.06; PPM = 4000.0; U0, V0 = -0.20, 0.74          # the (angle, height) map of the head used to clean the face's edge
RING_Y = 0.774; LOW_Y = 0.797; TOP_Y = 0.8588
def to_map(P):
    th = np.arctan2(P[:, 0] - AX[0], P[:, 2] - AX[2]); return np.stack([(th * RAD - U0) * PPM, (P[:, 1] - V0) * PPM], 1)
def dense_weights(J, W, nj):
    D = np.zeros((len(J), nj)); np.add.at(D, (np.repeat(np.arange(len(J)), J.shape[1]), J.reshape(-1)), W.reshape(-1)); return D
def top4(D):
    J = np.argsort(-D, 1)[:, :4]; W = np.take_along_axis(D, J, 1); W = W / np.maximum(W.sum(1, keepdims=True), 1e-12); return J, W
def subdivide(A, T):
    mid = {}; add = {k: [] for k in A}; n = len(A['P']); out = []
    def m(a, b):
        key = (min(a, b), max(a, b))
        if key not in mid:
            mid[key] = n + len(add['P'])
            for k in A: add[k].append((A[k][a] + A[k][b]) / 2)
        return mid[key]
    for a, b, c in T:
        ab, bc, ca = m(a, b), m(b, c), m(c, a); out += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
    return {k: np.concatenate([A[k], np.array(add[k])]) for k in A}, np.array(out)
def clip_keep(A, T, gv):
    """keep the part of every triangle where gv >= 0 (gv per point), cutting triangles that straddle the line"""
    add = {k: [] for k in A}; n = len(A['P']); cache = {}; out = []
    def cut(a, b):
        key = (a, b) if a < b else (b, a)
        if key not in cache:
            t = gv[a] / (gv[a] - gv[b]); cache[key] = n + len(add['P'])
            for k in A: add[k].append(A[k][a] * (1 - t) + A[k][b] * t)
        return cache[key]
    for tri in T:
        inside = [gv[v] >= 0 for v in tri]; k = sum(inside)
        if k == 3: out.append(tuple(tri)); continue
        if k == 0: continue
        i = inside.index(True) if k == 1 else inside.index(False); a, b, c = tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]
        if k == 1: out.append((a, cut(a, b), cut(a, c)))
        else: ab, ac = cut(a, b), cut(a, c); out += [(ab, b, c), (ab, c, ac)]
    A2 = {k: (np.concatenate([A[k], np.array(add[k])]) if add[k] else A[k]) for k in A}; return A2, np.array(out)
def compact(A, T):
    used = np.unique(T); re = -np.ones(len(A['P']), int); re[used] = np.arange(len(used)); return {k: v[used] for k, v in A.items()}, re[T]
def tri_points(P, T, step=0.001):
    """points spread over every triangle about `step` apart, with the triangle each came from and its barycentric weights"""
    pts, ids, bar = [], [], []
    L = np.maximum.reduce([np.linalg.norm(P[T[:, 0]] - P[T[:, 1]], axis=1), np.linalg.norm(P[T[:, 1]] - P[T[:, 2]], axis=1), np.linalg.norm(P[T[:, 2]] - P[T[:, 0]], axis=1)])
    nn = np.clip(np.ceil(L / step).astype(int), 1, 14)
    for n in np.unique(nn):
        sel = np.nonzero(nn == n)[0]
        for i in range(n + 1):
            for j in range(n + 1 - i):
                a, b = i / n, j / n; c = 1 - a - b
                pts.append(P[T[sel, 0]] * a + P[T[sel, 1]] * b + P[T[sel, 2]] * c); ids.append(sel); bar.append(np.tile([a, b, c], (len(sel), 1)))
    return np.concatenate(pts), np.concatenate(ids), np.concatenate(bar)
def edge_samples(P, edges, step=0.0015):
    out, src = [], []
    for a, b in edges:
        n = max(1, int(np.ceil(np.linalg.norm(P[a] - P[b]) / step)))
        for k in range(n + 1): t = k / n; out.append(P[a] * (1 - t) + P[b] * t); src.append((a, b, t))
    return np.array(out), src
def lab(bgr): return cv2.cvtColor(np.clip(bgr, 0, 255).astype(np.uint8).reshape(1, -1, 3), cv2.COLOR_BGR2LAB)[0].astype(np.float64)
ell = lambda px: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * px + 1, 2 * px + 1))

# ---------------------------------------------------------------- 1. her face, with a clean edge
F = clean_face(verbose=True); H = F['H']; g2, blob2, pr0 = H['g'], H['blob'], H['pr']; nj = len(g2['skins'][0]['joints'])
J0 = acc(g2, blob2, pr0['attributes']['JOINTS_0']).astype(int); W0 = acc(g2, blob2, pr0['attributes']['WEIGHTS_0']).astype(float)
A = dict(P=H['P'], N=H['N'], UV=H['UV'], D=dense_weights(J0, W0, nj))
gold_on_face = F['face'] & (F['cls'] == 2); Af, Tf = compact(A, H['T'][F['face'] & ~gold_on_face]); Ae, Te = compact(A, H['T'][F['ear'] | gold_on_face])
for _ in range(2): Af, Tf = subdivide(Af, Tf)
S = (int(0.40 * PPM), int(0.27 * PPM)); mask = np.zeros((S[1], S[0]), np.uint8); allm = np.zeros_like(mask)
# only clean skin counts as face: the dark curl ends and afro shadow painted along its edge are left out. Eyes, brows,
# lashes, nose and mouth are dark too, so the middle of the face is taken whole. Nothing above the brows: that is where
# the afro's curls started, in paint and in shape.
Am, Tm = dict(P=Af['P'], UV=Af['UV']), Tf
for _ in range(2): Am, Tm = subdivide(Am, Tm)          # finer than the paint detail (about 0.4 mm), only for this map
Mm = to_map(Am['P']); cenf = Am['P'][Tm].mean(1); colf_ = sample(H['tex'], Am['UV'][Tm].mean(1)).astype(np.uint8); hsvf = cv2.cvtColor(colf_[None], cv2.COLOR_BGR2HSV)[0].astype(int)
darkf = ((hsvf[:, 2] < 105) & (hsvf[:, 1] < 130)) | (hsvf[:, 2] < 82); goldf = (hsvf[:, 0] > 14) & (hsvf[:, 0] < 32) & (hsvf[:, 1] > 110) & (hsvf[:, 2] > 120)
middle = (np.abs(cenf[:, 0] - AX[0]) < 0.046) & (cenf[:, 1] > 0.79) & (cenf[:, 1] < np.where(np.abs(cenf[:, 0] - AX[0]) < 0.011, 0.851, 0.8575)) & (cenf[:, 2] > 0.03)
lowfront = (cenf[:, 1] < 0.80) & (cenf[:, 2] > 0.0)
# dark paint is kept only in the middle of the face (eyes, lashes, brows, nostrils, mouth); between the brows the kept zone
# stops lower, so a curl tip painted there goes with the afro
face_ok = (~darkf & ~goldf) | middle | lowfront
for t, ok_ in zip(Tm, face_ok & (cenf[:, 1] < TOP_Y)):
    q = np.round(Mm[t]).astype(np.int32); cv2.fillConvexPoly(allm, q, 255)
    if ok_: cv2.fillConvexPoly(mask, q, 255)
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, ell(1)) & cv2.morphologyEx(allm, cv2.MORPH_CLOSE, ell(4))
row = lambda y: int(round((y - V0) * PPM))
# as if the neck went on down into the body, so cleaning the edge never nibbles the join
ext = mask.copy(); cols = mask[row(RING_Y):row(RING_Y + 0.005)].any(0); ext[:row(RING_Y + 0.003), cols] = 255
# the solid core of the face seen from its middle: along every direction, how far the skin goes before the first gap;
# the shortest reach among neighbouring directions, smoothed. Curl-end spikes and notches fall outside it.
c0 = to_map(np.array([[AX[0], 0.826, 0.09]]))[0]; NA = 720; reach = np.zeros(NA); ang = np.arange(NA) * 2 * np.pi / NA
for i, a in enumerate(ang):
    d = np.array([np.sin(a), np.cos(a)]); k = np.arange(0, 1400); q = np.round(c0 + k[:, None] * d * 0.5).astype(int)
    ok = (q[:, 0] >= 0) & (q[:, 0] < S[0]) & (q[:, 1] >= 0) & (q[:, 1] < S[1]); val = np.zeros(len(k), bool); val[ok] = ext[q[ok, 1], q[ok, 0]] > 0
    reach[i] = (np.argmin(val) if not val.all() else len(k)) * 0.5
win = 7; rmin = np.array([np.roll(reach, -j) for j in range(-win, win + 1)]).min(0)
ker = np.exp(-0.5 * (np.arange(-18, 19) / 6.0) ** 2); ker /= ker.sum(); rs = np.convolve(np.concatenate([rmin[-18:], rmin, rmin[:18]]), ker, 'valid'); rs = np.minimum(rs, rmin + 6) - 0.0008 * PPM
poly = np.round(c0 + rs[:, None] * np.stack([np.sin(ang), np.cos(ang)], 1)).astype(np.int32); core = np.zeros_like(mask); cv2.fillPoly(core, [poly], 255); core &= ext
# under the chin and down the front of the neck the face keeps its own (tidied) outline
low = cv2.morphologyEx(ext, cv2.MORPH_OPEN, ell(int(0.003 * PPM))); low[row(LOW_Y):] = 0
region = cv2.morphologyEx(cv2.morphologyEx(core | low, cv2.MORPH_CLOSE, ell(2)), cv2.MORPH_OPEN, ell(int(0.002 * PPM)))
num, lab_, stats, _ = cv2.connectedComponentsWithStats(region); region = np.where(lab_ == 1 + stats[1:, cv2.CC_STAT_AREA].argmax(), 255, 0).astype(np.uint8)
sd = (cv2.distanceTransform(region, cv2.DIST_L2, 5) - cv2.distanceTransform(255 - region, cv2.DIST_L2, 5)) / PPM
def inside_face(P):
    """+ inside her face piece (metres on the head map), - outside"""
    m = to_map(P).astype(np.float32); return cv2.remap(sd, m[:, 0:1], m[:, 1:2], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[:, 0]
gv = inside_face(Af['P']) + 0.0004; gv[Af['P'][:, 1] < RING_Y + 0.0025] = np.maximum(gv[Af['P'][:, 1] < RING_Y + 0.0025], 0.001)
Af, Tf = clip_keep(Af, Tf, gv); Af, Tf = compact(Af, Tf)
lab1 = tri_components(weld(Af['P'])[Tf], np.ones(len(Tf), bool)); Tf = Tf[lab1 == np.bincount(lab1).argmax()]; Af, Tf = compact(Af, Tf)
print('face piece: %d triangles after cleaning the edge' % len(Tf))
if DEBUG: cv2.imwrite(DBG + 'face_map.png', np.hstack([mask, region])[::-1])

# ---------------------------------------------------------------- 2. the open edge the skull has to meet
wf = weld(Af['P']); rep = {}
for i, k in enumerate(wf): rep.setdefault(k, i)
fe = [(rep[a], rep[b]) for a, b in boundary_edges(wf[Tf], np.ones(len(Tf), bool))]
fe = [e for e in fe if not (Af['P'][e[0], 1] < RING_Y + 0.004 and Af['P'][e[1], 1] < RING_Y + 0.004)]     # its bottom edge is joined to the body already
pr1 = g2['meshes'][0]['primitives'][1]; Pb = acc(g2, blob2, pr1['attributes']['POSITION']).astype(float); Tb = acc(g2, blob2, pr1['indices'])[:, 0].astype(int).reshape(-1, 3)
UVb = acc(g2, blob2, pr1['attributes']['TEXCOORD_1']).astype(float); Jb = acc(g2, blob2, pr1['attributes']['JOINTS_0']).astype(int); Wb = acc(g2, blob2, pr1['attributes']['WEIGHTS_0']).astype(float); Db = dense_weights(Jb, Wb, nj)
bimg, _ = image_bytes(g2, blob2, g2['materials'][pr1['material']]['pbrMetallicRoughness']['baseColorTexture']['index']); texb = cv2.imdecode(np.frombuffer(bimg, np.uint8), cv2.IMREAD_COLOR)
wb = weld(Pb); repb = {}
for i, k in enumerate(wb): repb.setdefault(k, i)
be = [(repb[a], repb[b]) for a, b in boundary_edges(wb[Tb], np.ones(len(Tb), bool))]; be = [e for e in be if Pb[e[0], 1] > 0.75 and Pb[e[1], 1] > 0.75]
ring = np.unique(np.array(be).reshape(-1)); ringP = Pb[ring]; ncx, ncz = ringP[:, 0].mean(), ringP[:, 2].mean()
print('neck ring on the body: %d points at height %.3f, centre x %.3f z %.3f, radius %.3f..%.3f' % (len(ring), ringP[:, 1].mean(), ncx, ncz, np.hypot(ringP[:, 0] - ncx, ringP[:, 2] - ncz).min(), np.hypot(ringP[:, 0] - ncx, ringP[:, 2] - ncz).max()))
Lf, srcf = edge_samples(Af['P'], fe); Lb, srcb = edge_samples(Pb, be)
colb = np.array([sample(texb, (UVb[a] * (1 - t) + UVb[b] * t)[None])[0] for a, b, t in srcb])
Df = np.array([Af['D'][a] * (1 - t) + Af['D'][b] * t for a, b, t in srcf]); Dbs = np.array([Db[a] * (1 - t) + Db[b] * t for a, b, t in srcb])
Nf = np.array([Af['N'][a] * (1 - t) + Af['N'][b] * t for a, b, t in srcf])
openb = cKDTree(Af['P']).query(Lb)[0] > 0.004          # the ring's front lies under her own neck front: only its sides and back are open
Lb, colb, Dbs = Lb[openb], colb[openb], Dbs[openb]
LOOP = np.concatenate([Lf, Lb]); LD = np.concatenate([Df, Dbs]); is_face = np.arange(len(LOOP)) < len(Lf)
print('open edge: %d samples on the face, %d on the neck ring' % (len(Lf), len(Lb)))

# ---------------------------------------------------------------- 3. the older bald head, placed by the eyes
V = v1head(); cls2 = F['cls']
e1 = eyes(V['P'], V['UV'], V['T'], V['tex'], V['P'][V['T']].mean(1)[:, 1] > 0.80); e2 = eyes(H['P'], H['UV'], H['T'], H['tex'], cls2 != 0)
m1 = (e1[0] + e1[1]) / 2; m2 = (e2[0] + e2[1]) / 2; m2[0] = AX[0]; m1[0] = 0.0
sel = V['P'][V['T']].mean(1)[:, 1] > 0.79; Av, Tv = compact(dict(P=V['P'], UV=V['UV']), V['T'][sel]); Av['P'] = (Av['P'] - m1) * SCALE + m2
print('bald head placed: scale %.2f, crown at %.3f, width %.3f..%.3f, back %.3f' % (SCALE, Av['P'][:, 1].max(), Av['P'][:, 0].min(), Av['P'][:, 0].max(), Av['P'][:, 2].min()))
wv = weld(Av['P'], 1e-4); Twv = wv[Tv]; nw = wv.max() + 1
def welded(vals):
    a = np.zeros((nw,) + vals.shape[1:]); c = np.zeros(nw); np.add.at(a, wv, vals); np.add.at(c, wv, 1); return (a / c.reshape((-1,) + (1,) * (vals.ndim - 1)))[wv]
def welded_normals(P):
    fn = np.cross(P[Tv[:, 1]] - P[Tv[:, 0]], P[Tv[:, 2]] - P[Tv[:, 0]]); Nw = np.zeros((nw, 3))
    for k in range(3): np.add.at(Nw, Twv[:, k], fn)
    Nw /= np.maximum(np.linalg.norm(Nw, axis=1, keepdims=True), 1e-12); return Nw[wv]
# 3b. its neck, brought to the size and place of the neck ring on her body
P = Av['P']; ph_r = np.arctan2(ringP[:, 0] - ncx, ringP[:, 2] - ncz); rr = np.hypot(ringP[:, 0] - ncx, ringP[:, 2] - ncz); o = np.argsort(ph_r)
ring_r = lambda ph: np.interp(ph, np.concatenate([ph_r[o] - 2 * np.pi, ph_r[o], ph_r[o] + 2 * np.pi]), np.tile(rr[o], 3))
band = np.abs(P[:, 1] - RING_Y) < 0.006; phb = np.arctan2(P[band, 0] - ncx, P[band, 2] - ncz); rb = np.hypot(P[band, 0] - ncx, P[band, 2] - ncz)
bins = np.linspace(-np.pi, np.pi, 25); bc = (bins[:-1] + bins[1:]) / 2; med = np.array([np.median(rb[(phb >= bins[i]) & (phb < bins[i + 1])]) if ((phb >= bins[i]) & (phb < bins[i + 1])).any() else np.nan for i in range(24)])
okb = ~np.isnan(med); old_r = lambda ph: np.interp(ph, np.concatenate([bc[okb] - 2 * np.pi, bc[okb], bc[okb] + 2 * np.pi]), np.tile(med[okb], 3))
lowv = P[:, 1] < RING_Y + 0.034; ph = np.arctan2(P[lowv, 0] - ncx, P[lowv, 2] - ncz); r = np.hypot(P[lowv, 0] - ncx, P[lowv, 2] - ncz)
f = np.clip(ring_r(ph) / old_r(ph), 0.7, 1.5); w = np.clip((RING_Y + 0.034 - P[lowv, 1]) / 0.034, 0, 1); w = w * w * (3 - 2 * w); k_ = 1 + (f - 1) * w
P[lowv, 0] = ncx + (P[lowv, 0] - ncx) * k_; P[lowv, 2] = ncz + (P[lowv, 2] - ncz) * k_; Av['P'] = welded(P)
print('neck fitted to the ring: width change at ring level %.2f..%.2f' % (f.min(), f.max()))

# ---------------------------------------------------------------- 4. bend it so it runs just under the open edge
centre = np.array([AX[0], 0.855, 0.005])
for rnd in range(4):
    pts, ids, bar = tri_points(Av['P'], Tv); tree = cKDTree(pts); d, k = tree.query(LOOP); c = pts[k]
    inward = centre - LOOP; inward /= np.linalg.norm(inward, axis=1, keepdims=True); target = LOOP + inward * np.where(is_face, 0.0008, 0.0)[:, None]
    disp = target - c; sig = 0.010 if rnd < 2 else 0.006; lt = cKDTree(c); out = np.zeros_like(Av['P'])
    for i, p in enumerate(Av['P']):
        nb = lt.query_ball_point(p, 3 * sig)
        if not nb: continue
        w = np.exp(-((c[nb] - p) ** 2).sum(1) / (2 * sig * sig)); out[i] = (w[:, None] * disp[nb]).sum(0) / (w.sum() + 0.3)
    Av['P'] = Av['P'] + welded(out)
    print('  bend round %d: edge to skull distance, median %.1f mm, worst %.1f mm' % (rnd, np.median(d) * 1000, d.max() * 1000))
pts, ids, bar = tri_points(Av['P'], Tv); tree = cKDTree(pts); d, k = tree.query(LOOP); print('  after bending: median %.1f mm, 95%% within %.1f mm, worst %.1f mm' % (np.median(d) * 1000, np.percentile(d, 95) * 1000, d.max() * 1000))

# ---------------------------------------------------------------- 5. keep the part outside the edge: skull, ears, nape
fp, fi, fb = tri_points(Af['P'], Tf, 0.001); fn_ = Af['N'][Tf[fi, 0]] * fb[:, 0:1] + Af['N'][Tf[fi, 1]] * fb[:, 1:2] + Af['N'][Tf[fi, 2]] * fb[:, 2:3]; fn_ /= np.maximum(np.linalg.norm(fn_, axis=1, keepdims=True), 1e-9)
face_tree = cKDTree(fp); edge_tree = cKDTree(Lf)
def under_her_face(P, margin):
    """true where a point is covered by her face piece: its nearest face point is not on the open edge"""
    ds, k = face_tree.query(P); de, _ = edge_tree.query(P); return (de - ds > margin) & (ds < 0.02), k
cen = Av['P'][Tv].mean(1); under_face, _ = under_her_face(cen, 0.0015); below_ring = cen[:, 1] < RING_Y - 0.006
keep = ~under_face & ~below_ring
lab2_ = tri_components(wv[Tv], keep); crown = int(np.argmax(np.where(keep, cen[:, 1], -9))); keep = lab2_ == lab2_[crown]      # one piece: no loose crumbs
print('skull piece: %d of %d triangles kept (under her face %d, below the neck ring %d)' % (int(keep.sum()), len(Tv), int(under_face.sum()), int((below_ring & ~under_face).sum())))
# points that end up under her face or inside the top of her neck sit a little inside, so nothing shows through
sink, ks = under_her_face(Av['P'], 0.0003); Av['P'][sink] -= fn_[ks[sink]] * 0.0025
lowp = Av['P'][:, 1] < RING_Y - 0.0005; ax2 = Av['P'][lowp] - np.array([ncx, 0, ncz]); ax2[:, 1] = 0; ax2 /= np.maximum(np.linalg.norm(ax2, axis=1, keepdims=True), 1e-9); Av['P'][lowp] -= ax2 * 0.0025
Av['P'] = welded(Av['P']); Nv = welded_normals(Av['P']); Tk = Tv[keep]

# ---------------------------------------------------------------- 6. colour: the old head's paint, brought to her skin tone and matched along the edge
c_all = cKDTree(LOOP)
ptsK, idsK, barK = tri_points(Av['P'], Tk, 0.002); uvK = (Av['UV'][Tk[idsK, 0]] * barK[:, 0:1] + Av['UV'][Tk[idsK, 1]] * barK[:, 1:2] + Av['UV'][Tk[idsK, 2]] * barK[:, 2:3]); colK = sample(V['tex'], uvK)
fs_p, fs_i, fs_b = tri_points(Af['P'], Tf, 0.002); fs_uv = Af['UV'][Tf[fs_i, 0]] * fs_b[:, 0:1] + Af['UV'][Tf[fs_i, 1]] * fs_b[:, 1:2] + Af['UV'][Tf[fs_i, 2]] * fs_b[:, 2:3]; fs_c = sample(H['tex'], fs_uv)
hsv = cv2.cvtColor(fs_c.astype(np.uint8)[None], cv2.COLOR_BGR2HSV)[0]; skin_like = (hsv[:, 0] < 16) & (hsv[:, 1] > 105) & (hsv[:, 2] > 110)
labK = lab(colK); m1_ = np.median(labK, 0); s1 = labK.std(0); labF = lab(fs_c[skin_like]); m2_ = np.median(labF, 0); s2 = labF.std(0)
kk = np.array([min(s2[0] / s1[0], 0.75), min(s2[1] / s1[1], 1.0), min(s2[2] / s1[2], 1.0)]); transfer = lambda x: (x - m1_) * kk + m2_
print('skin tone (Lab): old head %s -> her face %s, contrast kept %s' % (m1_.round(0), m2_.round(0), kk.round(2)))
# her colour at each edge sample: clean skin within 9 mm of it on the face; the body's own paint along the neck ring
# (clean skin used to mean value > 70: the soft edges of her brows counted, and the skull got a dark smear above each brow)
shaded = (hsv[:, 0] < 16) & (hsv[:, 1] > 105) & (hsv[:, 2] > float(opt.get('skin_v', 100))); st = cKDTree(fs_p[shaded]); labS = lab(fs_c[shaded]); sa = cKDTree(fs_p); labA = lab(fs_c)
LLAB = np.zeros((len(LOOP), 3)); LLAB[~is_face] = lab(colb)
for i in np.nonzero(is_face)[0]:
    if LOOP[i, 1] < LOW_Y: nb = sa.query_ball_point(LOOP[i], 0.005); LLAB[i] = np.median(labA[nb], 0) if len(nb) >= 4 else m2_
    else: nb = st.query_ball_point(LOOP[i], 0.005); LLAB[i] = np.median(labS[nb], 0) if len(nb) >= 4 else np.nan
dK, kK = cKDTree(ptsK).query(LOOP); off_loop = LLAB - transfer(labK[kK]); okL = ~np.isnan(off_loop[:, 0]); print('edge samples with no clean skin beside them (under a brow): %d of %d; they take their neighbours\' tone' % (int((~okL).sum()), len(okL)))
cok = cKDTree(LOOP[okL]); offok = off_loop[okL]
for i in np.nonzero(~okL)[0]: d_, k_ = cok.query(LOOP[i], k=6); off_loop[i] = offok[k_].mean(0)
nbrs = c_all.query_ball_point(LOOP, 0.008); off_loop = np.array([np.median(off_loop[nb], 0) for nb in nbrs])
def offset_at(P, sig=0.012, lam=0.5):
    out = np.zeros((len(P), 3))
    for i, p in enumerate(P):
        nb = c_all.query_ball_point(p, 3 * sig)
        if nb:
            w = np.exp(-((LOOP[nb] - p) ** 2).sum(1) / (2 * sig * sig)); out[i] = (w[:, None] * off_loop[nb]).sum(0) / (w.sum() + lam)
    return out
Ak, Tk2 = compact(dict(P=Av['P'], N=Nv, UV=Av['UV'], R=offset_at(Av['P'])), Tk)
# The forehead is painted as plain smooth skin (Dec 16; part of what Amber circled as "skin consistency issue"). The old
# head's own paint there has its eyebrows (a little higher than hers, so they were left as a dark smear above each of her
# brows) and steps in tone where its texture islands meet. Skin has no detail to lose on a forehead, so across the front of
# the skull every texel takes the skin tone of the old paint around it: the lighter 60% of it within 1.6 cm, averaged.
# S is that tone at each point (Lab, after the transfer to her skin tone), F how far the point is 'forehead' (0..1).
_sm = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
Fk = _sm(Ak['P'][:, 2], 0.018, 0.038) * (1 - _sm(np.abs(Ak['P'][:, 0] - AX[0]), 0.050, 0.060)) * _sm(Ak['P'][:, 1], 0.832, 0.842); Sk = np.zeros((len(Fk), 3)); ktree = cKDTree(ptsK); labT = transfer(labK); SIGF = float(opt.get('forehead_sigma', 0.008))
for i in np.nonzero(Fk > 0)[0]:
    nb = ktree.query_ball_point(Ak['P'][i], 2 * SIGF)
    if len(nb) < 6: Fk[i] = 0; continue
    v_ = labT[nb]; keep_ = v_[:, 0] >= np.percentile(v_[:, 0], 40); w_ = np.exp(-((ptsK[nb] - Ak['P'][i]) ** 2).sum(1) / (2 * SIGF * SIGF)) * keep_; Sk[i] = (v_ * w_[:, None]).sum(0) / w_.sum()
Ak['F'] = Fk; Ak['S'] = Sk; print('forehead repainted as smooth skin over %d skull points' % int((Fk > 0.5).sum()))
# the old texture with its islands grown outward a little, so no black background bleeds in along UV seams
SRC = V['tex'].shape[0]; used = np.zeros((SRC, SRC), np.uint8)
for t in Tk2: cv2.fillConvexPoly(used, np.round(Ak['UV'][t] * SRC).astype(np.int32), 255)
used = cv2.erode(used, np.ones((3, 3), np.uint8)); grow = cv2.dilate(used, np.ones((17, 17), np.uint8)) & ~used; src_tex = cv2.inpaint(V['tex'], grow, 5, cv2.INPAINT_TELEA)
# new, compact layout: the islands still in use, packed into one square
uvw = weld(Ak['UV'], 1e-6); isl = tri_components(uvw[Tk2], np.ones(len(Tk2), bool)); TEXN = 1024; boxes = []
for k in range(isl.max() + 1):
    vv = np.unique(Tk2[isl == k]); uv = Ak['UV'][vv] * SRC; lo = np.floor(uv.min(0)) - 4; hi = np.ceil(uv.max(0)) + 4; boxes.append((k, vv, lo, hi - lo))
def pack(scale):
    order = sorted(boxes, key=lambda b: -b[3][1]); x = y = rowh = 0; place = {}
    for k, vv, lo, sz in order:
        w, h = np.ceil(sz * scale).astype(int)
        if x + w > TEXN: x = 0; y += rowh; rowh = 0
        if y + h > TEXN: return None
        place[k] = (x, y); x += w; rowh = max(rowh, h)
    return place
scale = 1.0
while pack(scale) is None: scale *= 0.94
place = pack(scale); print('skull texture: %d islands packed into %d px at %.0f%% of the old texel size' % (len(boxes), TEXN, scale * 100))
newUV = np.zeros_like(Ak['UV'])
for k, vv, lo, sz in boxes: newUV[vv] = ((Ak['UV'][vv] * SRC - lo) * scale + np.array(place[k])) / TEXN
mapx = np.full((TEXN, TEXN), -1, np.float32); mapy = np.full((TEXN, TEXN), -1, np.float32); offs = np.zeros((TEXN, TEXN, 3), np.float32); smo = np.zeros((TEXN, TEXN, 3), np.float32); fwt = np.zeros((TEXN, TEXN), np.float32); strict_px = np.zeros((TEXN, TEXN), bool)
for t in Tk2:
    q = newUV[t] * TEXN; lo = np.maximum(np.floor(q.min(0) - 2).astype(int), 0); hi = np.minimum(np.ceil(q.max(0) + 2).astype(int), TEXN - 1)
    xs, ys = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); px = np.stack([xs + .5, ys + .5], -1).reshape(-1, 2)
    v0, v1, v2 = q[1] - q[0], q[2] - q[0], px - q[0]; den = v0[0] * v1[1] - v1[0] * v0[1]
    if abs(den) < 1e-9: continue
    b1 = (v2[:, 0] * v1[1] - v1[0] * v2[:, 1]) / den; b2 = (v0[0] * v2[:, 1] - v2[:, 0] * v0[1]) / den; b0 = 1 - b1 - b2; X, Y = xs.reshape(-1), ys.reshape(-1)
    mm = (b0 >= -0.02) & (b1 >= -0.02) & (b2 >= -0.02)
    if not mm.any(): continue
    bb = np.clip(np.stack([b0[mm], b1[mm], b2[mm]], 1), 0, 1); bb /= bb.sum(1, keepdims=True); src = bb @ (Ak['UV'][t] * SRC); mapx[Y[mm], X[mm]] = src[:, 0] - .5; mapy[Y[mm], X[mm]] = src[:, 1] - .5; offs[Y[mm], X[mm]] = bb @ Ak['R'][t]; smo[Y[mm], X[mm]] = bb @ Ak['S'][t]; fwt[Y[mm], X[mm]] = bb @ Ak['F'][t]
filled = mapx >= 0
src_lab = cv2.cvtColor(cv2.remap(src_tex, np.maximum(mapx, 0), np.maximum(mapy, 0), cv2.INTER_LINEAR), cv2.COLOR_BGR2LAB).astype(np.float32)
own_lab = (src_lab - m1_.astype(np.float32)) * kk.astype(np.float32) + m2_.astype(np.float32); own_lab = own_lab * (1 - fwt[:, :, None]) + smo * fwt[:, :, None]
tex = cv2.cvtColor(np.clip(own_lab + offs, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
fm = filled.astype(np.uint8) * 255; band_ = cv2.dilate(fm, np.ones((15, 15), np.uint8)) & ~fm; tex = cv2.inpaint(tex, band_, 5, cv2.INPAINT_TELEA)
tex[(fm == 0) & (band_ == 0)] = cv2.cvtColor(m2_.astype(np.uint8).reshape(1, 1, 3), cv2.COLOR_LAB2BGR)[0, 0]
# stray black texels (slivers whose old UVs pointed at the empty background) take their neighbours' colour
blackpx = cv2.dilate(((cv2.cvtColor(tex, cv2.COLOR_BGR2GRAY) < 34) & filled).astype(np.uint8) * 255, np.ones((3, 3), np.uint8)); tex = cv2.inpaint(tex, blackpx, 4, cv2.INPAINT_TELEA); print('black texels repaired: %d' % int((blackpx > 0).sum()))
ok, jpg = cv2.imencode('.jpg', tex, [cv2.IMWRITE_JPEG_QUALITY, 90])
if DEBUG: cv2.imwrite(DBG + 'skull_tex.jpg', tex)

# ---------------------------------------------------------------- 7. weights and normals: follow the head, and agree with her face and neck along the edge
names = [g2['nodes'][j]['name'] for j in g2['skins'][0]['joints']]; hi_ = [i for i, x in enumerate(names) if x.endswith('Head')][0]
Dk = np.zeros((len(Ak['P']), nj)); Dk[:, hi_] = 1; dl, kl = c_all.query(Ak['P']); w = np.clip(1 - dl / 0.02, 0, 1); w = w * w * (3 - 2 * w); Dk = Dk * (1 - w[:, None]) + LD[kl] * w[:, None]
Jk, Wk = top4(Dk)
badn = np.linalg.norm(Ak['N'], axis=1) < 0.5
if badn.any(): radial = Ak['P'] - centre; Ak['N'][badn] = radial[badn] / np.linalg.norm(radial[badn], axis=1, keepdims=True); print('normals repaired on %d points' % int(badn.sum()))
ft = cKDTree(Lf); dn, kn = ft.query(Ak['P']); wn = np.clip(1 - dn / 0.006, 0, 1)[:, None]; Nk = Ak['N'] * (1 - wn) + Nf[kn] * wn; Nk /= np.maximum(np.linalg.norm(Nk, axis=1, keepdims=True), 1e-12)
Jf, Wf = top4(Af['D'])
face_jpg, _ = image_bytes(g2, blob2, g2['materials'][pr0['material']]['pbrMetallicRoughness']['baseColorTexture']['index'])
# ---------------------------------------------------------------- 7b. one skin across the join (Dec 16)
# Amber circled her forehead on every style: "skin consistency issue". Measured, three things made the join show:
#   1. a ledge: her face's top edge stood 0.7 to 1.6 mm in front of the skull piece just above it, so the cut edge of her
#      face caught the light as a jagged line with a "tooth" between her brows;
#   2. tone: her face is painted darker for a centimetre below the join (it was painted under an afro) than the skull
#      piece above it (R about 120 against 155);
#   3. the face picture's texels just outside the kept part are afro paint, and bleed in along the cut.
# So: (1) the skull is raised to meet her face along the join, easing back to its own shape over two centimetres (only
# in what is drawn: head_geometry.npz, which the hair is fitted to, keeps the old shape); (2) the two tones meet in
# between: her face's paint is lifted over its top 8 mm and the skull is shaded down over 2 cm (a colour per point, on a
# finer copy of the skull so the shading is smooth); (3) skin is spread over the texels outside the kept part.
from slts_hair_lib import subdivide
_lin = lambda c: (np.clip(np.asarray(c, float), 0, 255) / 255.0) ** 2.2
SK = dict(P=Ak['P'].astype(float), N=Nk.astype(float), UV=newUV.astype(float), D=Dk.astype(float), F=Ak['F'].astype(float)); TS = Tk2
for _ in range(int(opt.get('skin_div', 2))): SK, TS = subdivide(SK, TS)
dS, kS = ft.query(SK['P']); ownS = sample(tex, SK['UV']).astype(float)
# which skull points lie under her face (the skull tucks in behind its edge) and which are out in the open
fvt = cKDTree(Af['P']); dFv, kFv = fvt.query(SK['P']); dFe, _ke = ft.query(Af['P']); under = (dFv < 0.0028) & (dFe[kFv] > 0.0010); uS = np.where(under, -dFe[kFv], dS)
def along_edge(val, ok, r):
    """average a per-edge-sample value along the edge, using only the samples that have one; nan where none within r"""
    if not ok.any(): return np.full_like(val, np.nan)
    tr_ = cKDTree(Lf[ok]); v_ = val[ok]; return np.array([v_[i].mean(0) if len(i) else np.full(val.shape[1:], np.nan) for i in tr_.query_ball_point(Lf, r)])
# tone on each side of the join, in linear light, skin only (brows and lashes are not skin tone)
hsvj = cv2.cvtColor(fs_c.astype(np.uint8)[None], cv2.COLOR_BGR2HSV)[0]; skinj = (hsvj[:, 0] < 16) & (hsvj[:, 1] > 105) & (hsvj[:, 2] > float(opt.get('skin_v', 100)))
fsk = cKDTree(fs_p[skinj]); flin = _lin(fs_c[skinj]); face_e = np.array([flin[i].mean(0) if len(i) else np.full(3, np.nan) for i in fsk.query_ball_point(Lf, 0.004)])
openS = (~under) & (dS > 0.0015) & (dS < 0.009); skt = cKDTree(SK['P'][openS]); slin = _lin(ownS[openS]); skull_e = np.array([slin[i].mean(0) if len(i) else np.full(3, np.nan) for i in skt.query_ball_point(Lf, 0.008)])
face_e = along_edge(face_e, ~np.isnan(face_e[:, 0]), 0.012); skull_e = along_edge(skull_e, ~np.isnan(skull_e[:, 0]), 0.012); both = ~np.isnan(face_e[:, 0]) & ~np.isnan(skull_e[:, 0])
MEET = float(opt.get('skin_meet', 0.6)); join_e = np.where(both[:, None], np.minimum(skull_e ** MEET * face_e ** (1 - MEET), skull_e), np.nan)      # where the two tones meet: nearer the skull's
gF = np.where(both[:, None], np.clip(join_e / np.maximum(face_e, 1e-4), 0.85, 2.2), 1.0); gS = np.where(both[:, None], np.clip(join_e / np.maximum(skull_e, 1e-4), 0.35, 1.0), 1.0)
print('join tone (linear, BGR): her face %s, skull %s, they meet at %s; her face x%s, skull x%s' % (np.nanmedian(face_e, 0).round(3), np.nanmedian(skull_e, 0).round(3), np.nanmedian(join_e, 0).round(3), np.median(gF[both], 0).round(2), np.median(gS[both], 0).round(2)))
# (2a) her face's paint, lifted towards the join
fimg = cv2.imdecode(np.frombuffer(bytes(face_jpg), np.uint8), cv2.IMREAD_COLOR); fh_, fw_ = fimg.shape[:2]; cov = np.zeros((fh_, fw_), np.uint8)
FB = float(opt.get('face_band', 0.008)); _dv, kv = ft.query(Af['P']); wv = np.clip(1 - _dv / FB, 0, 1); wv = wv * wv * (3 - 2 * wv); gV = 1 + (gF[kv] - 1) * wv[:, None]
uvt_ = Af['UV'][Tf]; uvt_ = uvt_ - np.floor(uvt_.mean(1, keepdims=True))      # her UVs run outside 0..1 and wrap
gsum = np.zeros((fh_, fw_, 3), np.float32)
for tri_, g_ in zip(np.round(uvt_ * np.array([fw_, fh_])).astype(np.int32), gV[Tf].mean(1)):
    cv2.fillConvexPoly(cov, tri_, 255); cv2.fillConvexPoly(gsum, tri_, tuple(float(v) for v in g_))
cov = cv2.morphologyEx(cov, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))      # hairline gaps between rasterised triangles are not 'outside'
has = (gsum[:, :, 0] > 0).astype(np.float32); gimg = cv2.GaussianBlur(gsum, (0, 0), 5) / np.maximum(cv2.GaussianBlur(has, (0, 0), 5), 1e-4)[:, :, None]; gimg[cov == 0] = 1.0
fimg = np.clip(255.0 * ((fimg.astype(np.float32) / 255.0) ** 2.2 * gimg) ** (1 / 2.2), 0, 255).astype(np.uint8)
# (2c) between her brows the afro had a curl tip painted on her skin; the kept part stops below most of it, but its dark
# tip is left as a speck in the middle of her forehead. In that small patch (between the brows, top 6 mm of her face),
# texels clearly darker than the skin round them are filled in from that skin.
speck = None; cenT = Af['P'][Tf].mean(1); spot = (np.abs(cenT[:, 0] - AX[0]) < float(opt.get('speck_x', 0.011))) & (cenT[:, 1] > float(opt.get('speck_y', 0.8515))) & (cenT[:, 2] > 0.06); smask = np.zeros((fh_, fw_), np.uint8)
for tri_ in np.round(uvt_[spot] * np.array([fw_, fh_])).astype(np.int32): cv2.fillConvexPoly(smask, tri_, 255)
if smask.any():
    Lf_ = cv2.cvtColor(fimg, cv2.COLOR_BGR2LAB)[:, :, 0].astype(np.float32); ins = smask > 0; medS = float(np.median(Lf_[ins])); speck = (ins & (Lf_ < medS - float(opt.get('speck_dark', 9.0)))).astype(np.uint8) * 255
    speck = cv2.dilate(speck, np.ones((7, 7), np.uint8)) & cv2.dilate(smask, np.ones((5, 5), np.uint8)); print('curl-tip speck between her brows: %d dark texels filled with skin' % int((speck > 0).sum()))
# (3) skin spread over the texels outside the kept part
cov = cv2.erode(cov, np.ones((3, 3), np.uint8)); ring_ = cv2.dilate(cov, np.ones((49, 49), np.uint8)) & ~cov
if smask.any(): ring_ = ring_ | speck      # filled in the same pass, so the speck takes skin and not the afro paint just above it
fimg = cv2.inpaint(fimg, ring_, 7, cv2.INPAINT_TELEA); face_jpg = cv2.imencode('.jpg', fimg, [cv2.IMWRITE_JPEG_QUALITY, 93])[1].tobytes(); print('face picture %dx%d: paint lifted near the join; skin spread over %d texels outside the kept part' % (fw_, fh_, int((ring_ > 0).sum())))
# (2b) the skull, shaded down to the join
BAND = float(opt.get('skin_band', 0.02)); wS = np.clip(1 - np.maximum(uS, 0) / BAND, 0, 1); wS = wS * wS * (3 - 2 * wS); CSk = np.concatenate([1 + (gS[kS] - 1) * wS[:, None], np.ones((len(wS), 1))], 1)[:, [2, 1, 0, 3]]
# (1) the skull raised to meet her face: how far her face's edge stands in front of the skull just above it, per edge sample
NS = SK['N'] / np.maximum(np.linalg.norm(SK['N'], axis=1, keepdims=True), 1e-12); nearS = (~under) & (dS > 0.0004) & (dS < 0.003); gap_e = np.full(len(Lf), np.nan)
ntr = cKDTree(SK['P'][nearS]); qP, qN = SK['P'][nearS], NS[nearS]
for j, idx in enumerate(ntr.query_ball_point(Lf, 0.0035)):
    if len(idx): gap_e[j] = ((Lf[j] - qP[idx]) * qN[idx]).sum(1).mean()
okG = ~np.isnan(gap_e); gtr = cKDTree(Lf[okG]); gv_ = gap_e[okG]; gap_e = np.array([np.percentile(gv_[i], 30) if len(i) else np.nan for i in gtr.query_ball_point(Lf, 0.003)])      # towards the smaller steps nearby, so the skull does not come out in front of her face
gap_e = along_edge(gap_e[:, None], ~np.isnan(gap_e), 0.006)[:, 0]; gap_e = np.clip(np.nan_to_num(gap_e, nan=0.0) - float(opt.get('flush_back', 0.00015)), -0.0025, 0.0025)      # ...and it stops a hair's breadth behind
FLUSH = float(opt.get('flush_band', 0.022)); ramp = np.clip((uS + 0.0003) / 0.0010, 0, 1); ramp = ramp * ramp * (3 - 2 * ramp); fall = np.clip(1 - np.maximum(uS, 0) / FLUSH, 0, 1); fall = fall * fall * (3 - 2 * fall)
CSk[:, :3] = np.array([0.25, 1.0, 0.25]) if opt.get('green') else CSk[:, :3]
liftS = gap_e[kS] * ramp * fall; SK['P'] = SK['P'] + NS * liftS[:, None]
# ...and nowhere does it come out through her face: any skull point that lies under her face is kept a quarter of a
# millimetre behind it (the "tooth" between her brows was a corner of the skull poking through)
fd_p, fd_i, fd_b = tri_points(Af['P'], Tf, 0.0006); fdn = Af['N'][Tf[fd_i, 0]] * fd_b[:, 0:1] + Af['N'][Tf[fd_i, 1]] * fd_b[:, 1:2] + Af['N'][Tf[fd_i, 2]] * fd_b[:, 2:3]; fdn /= np.maximum(np.linalg.norm(fdn, axis=1, keepdims=True), 1e-12)
dq, kq = cKDTree(fd_p).query(SK['P']); sq = ((SK['P'] - fd_p[kq]) * fdn[kq]).sum(1); lat = np.sqrt(np.maximum(dq * dq - sq * sq, 0)); TUCK = float(opt.get('tuck', 0.00025))
poke = (dq < 0.004) & (lat < 0.0005) & (sq > -TUCK); SK['P'][poke] -= fdn[kq[poke]] * (sq[poke] + TUCK)[:, None]; print('skull points that were level with or in front of her face where it covers them: %d, tucked behind' % int(poke.sum()))
JS_, WS_ = top4(SK['D'])
print('skull raised to meet her face: the step along the join was %.2f mm on average (most %.2f); %d points moved, the most by %.2f mm' % (np.abs(gap_e).mean() * 1000, np.abs(gap_e).max() * 1000, int((np.abs(liftS) > 1e-5).sum()), np.abs(liftS).max() * 1000))
# (5) one smooth shine. The old skull is a coarse mesh with a crease where its brow ridge was: under the game's light that
# showed as pale blocky bars just above her brows. Across her forehead the shading normals are now a smooth field: each
# point takes the average of the normals within a centimetre of it, her face's along the join included, so the light
# rolls over the join the same way on both sides.
SIGN = float(opt.get('normal_sigma', 0.004)); nearF = dFe < 0.008; NfU = Af['N'] / np.maximum(np.linalg.norm(Af['N'], axis=1, keepdims=True), 1e-12)
tgtS = np.nonzero((SK['F'] > 0.02) | (dS < 0.010))[0]; poolP = np.concatenate([SK['P'][tgtS], Af['P'][nearF]]); poolN = np.concatenate([NS[tgtS], NfU[nearF]]); ptr = cKDTree(poolP)
def smooth_n(Pq):
    out = np.zeros((len(Pq), 3))
    for i_, nb_ in enumerate(ptr.query_ball_point(Pq, 2.5 * SIGN)):
        w_ = np.exp(-((poolP[nb_] - Pq[i_]) ** 2).sum(1) / (2 * SIGN * SIGN)); out[i_] = (poolN[nb_] * w_[:, None]).sum(0)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)
wNs = np.maximum(SK['F'][tgtS], np.clip(1 - dS[tgtS] / 0.010, 0, 1))[:, None]; NS[tgtS] = NS[tgtS] * (1 - wNs) + smooth_n(SK['P'][tgtS]) * wNs; NS /= np.maximum(np.linalg.norm(NS, axis=1, keepdims=True), 1e-12)
fi_ = np.nonzero(dFe < 0.004)[0]; wNf = np.clip(1 - dFe[fi_] / 0.004, 0, 1)[:, None]; NfS = NfU.copy(); NfS[fi_] = NfU[fi_] * (1 - wNf) + smooth_n(Af['P'][fi_]) * wNf; NfS /= np.maximum(np.linalg.norm(NfS, axis=1, keepdims=True), 1e-12); Af['N'] = NfS
print('shading smoothed across her forehead: %d skull points, %d points along her face\'s edge' % (len(tgtS), len(fi_)))
# (4) no see-through cracks: here and there the skull's edge did not reach in under her face's edge (a hole 1 to 2 mm
# across between her brows showed as a pale "tooth"). A flap now runs on from her face's whole upper edge: 2.5 mm outward
# and sloping 3 mm inward (steeply, so it is behind the skull at once and never shows in front of it). It has the colour of the edge it grows from (the picture has
# skin spread beyond the kept part), so wherever there is a crack, skin shows through it and not the inside of her head.
from collections import defaultdict as _dd
_cnt = _dd(int); _opp = {}; _w = weld(Af['P'])      # (points are doubled along the picture's seams: an edge is open only if no other triangle shares its place)
for t_ in Tf:
    for a_, b_, c_ in ((t_[0], t_[1], t_[2]), (t_[1], t_[2], t_[0]), (t_[2], t_[0], t_[1])): _cnt[(min(_w[a_], _w[b_]), max(_w[a_], _w[b_]))] += 1; _opp[(a_, b_)] = c_
fl_edges = [(a_, b_) for (a_, b_), c_ in _opp.items() if _cnt[(min(_w[a_], _w[b_]), max(_w[a_], _w[b_]))] == 1 and Af['P'][a_, 1] > float(opt.get('flap_low', 0.80)) and Af['P'][b_, 1] > float(opt.get('flap_low', 0.80))]
outv = np.zeros((len(Af['P']), 3))
for a_, b_ in fl_edges:
    pa, pb, pc = Af['P'][a_], Af['P'][b_], Af['P'][_opp[(a_, b_)]]; e_ = (pb - pa) / max(np.linalg.norm(pb - pa), 1e-12); o_ = (pc - pa) - e_ * ((pc - pa) @ e_); o_ = -o_ / max(np.linalg.norm(o_), 1e-12); outv[a_] += o_; outv[b_] += o_
flv = np.nonzero(np.linalg.norm(outv, axis=1) > 0)[0]; outv[flv] /= np.linalg.norm(outv[flv], axis=1, keepdims=True); nfl = Af['N'][flv] / np.maximum(np.linalg.norm(Af['N'][flv], axis=1, keepdims=True), 1e-12)
newi = -np.ones(len(Af['P']), int); newi[flv] = len(Af['P']) + np.arange(len(flv)); FLW, FLIN = float(opt.get('flap', 0.0025)), float(opt.get('flap_in', 0.003))
PfF = np.concatenate([Af['P'], Af['P'][flv] + outv[flv] * FLW - nfl * FLIN]); NfF = np.concatenate([Af['N'], Af['N'][flv]]); UVfF = np.concatenate([Af['UV'], Af['UV'][flv]]); JfF = np.concatenate([Jf, Jf[flv]]); WfF = np.concatenate([Wf, Wf[flv]])
TfF = np.concatenate([Tf, np.array([[b_, a_, newi[a_]] for a_, b_ in fl_edges] + [[b_, newi[a_], newi[b_]] for a_, b_ in fl_edges])]); print('flap behind the join: %d edges, %d triangles' % (len(fl_edges), 2 * len(fl_edges)))
prims = [dict(P=PfF, N=NfF, UV=UVfF, T=TfF, J=JfF, W=WfF, name='Amy_Face', jpg=bytes(face_jpg), rough=0.5, double=True),
         dict(P=SK['P'], N=NS, UV=SK['UV'], T=TS, J=JS_, W=WS_, C=CSk, name='Amy_Scalp', jpg=jpg.tobytes(), rough=0.5, double=True)]

# ---------------------------------------------------------------- 8. her gold hoops, rebuilt clean where the old ones hung
# (the old ones were fused into the afro: with it gone they are open shards with the afro's shadow painted on them)
Pe = Ae['P']; hoopP, hoopN, hoopT = [], [], []; base = 0
for side in (-1, 1):
    q = Pe[np.sign(Pe[:, 0] - AX[0]) == side]
    if len(q) < 10: continue
    c = (q.min(0) + q.max(0)) / 2; ext_ = q.max(0) - q.min(0); R = float(np.clip(max(ext_[1], ext_[2]) / 2 - 0.004, 0.012, 0.02)); tube = 0.0036
    # hang from the ear lobe: the lowest point of the ear on that side of the fitted skull
    earv = Ak['P'][(np.sign(Ak['P'][:, 0] - AX[0]) == side) & (np.abs(Ak['P'][:, 0] - AX[0]) > 0.046) & (Ak['P'][:, 1] > 0.80) & (Ak['P'][:, 1] < 0.85) & (Ak['P'][:, 2] < 0.03)]
    lobe = earv[earv[:, 1].argmin()] if len(earv) else np.array([c[0], c[1] + R, c[2]])
    centre_h = np.array([lobe[0] + side * 0.002, lobe[1] + 0.004 - R, lobe[2] + 0.002])
    # ring in a plane turned a little outward at the front, like the old ones
    yaw = side * np.radians(18); u = np.array([np.sin(yaw), 0, np.cos(yaw)]); v = np.array([0, 1, 0]); n = np.cross(u, v)
    NU, NV = 28, 10
    for i in range(NU):
        a = 2 * np.pi * i / NU; ring_c = centre_h + R * (np.cos(a) * u + np.sin(a) * v); out_d = np.cos(a) * u + np.sin(a) * v
        for j in range(NV):
            b = 2 * np.pi * j / NV; nn = np.cos(b) * out_d + np.sin(b) * n; hoopP.append(ring_c + tube * nn); hoopN.append(nn)
    for i in range(NU):
        for j in range(NV):
            a0 = base + i * NV + j; a1 = base + ((i + 1) % NU) * NV + j; b0 = base + i * NV + (j + 1) % NV; b1 = base + ((i + 1) % NU) * NV + (j + 1) % NV; hoopT += [(a0, a1, b1), (a0, b1, b0)]
    base = len(hoopP); print('hoop %s: centre %s, radius %.1f mm, hangs from the lobe at %s' % ('left' if side < 0 else 'right', centre_h.round(3), R * 1000, lobe.round(3)))
if hoopP:
    hoopP = np.array(hoopP); Jh = np.zeros((len(hoopP), 4), int); Wh = np.zeros((len(hoopP), 4)); Jh[:, 0] = hi_; Wh[:, 0] = 1
    gold = np.median(sample(H['tex'], Ae['UV'])[(lambda h: (h[:, 0] > 14) & (h[:, 0] < 32) & (h[:, 1] > 110) & (h[:, 2] > 150))(cv2.cvtColor(sample(H['tex'], Ae['UV']).astype(np.uint8)[None], cv2.COLOR_BGR2HSV)[0])], 0)
    lin = lambda c: ((c / 255.0 + 0.055) / 1.055) ** 2.4
    prims.append(dict(P=hoopP, N=np.array(hoopN), UV=None, T=np.array(hoopT), J=Jh, W=Wh, name='Amy_Hoops', jpg=None, color=(lin(gold[2]), lin(gold[1]), lin(gold[0]), 1), rough=0.38, double=False))
write_part(OUT, prims, 'Amy_Head_Bald')
np.savez(DBG + 'head_geometry.npz', Pf=Af['P'], Tf=Tf, Pk=Ak['P'], Tk=Tk2, loop=LOOP, UVk=newUV, Nk=Nk, Jk=Jk, Wk=Wk); cv2.imwrite(DBG + 'skull_tex.png', tex)
print('wrote', OUT, '| face %d, skull %d, hoops %d triangles' % (len(Tf), len(Tk2), len(hoopT)))
