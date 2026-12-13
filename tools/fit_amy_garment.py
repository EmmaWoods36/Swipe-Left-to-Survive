# Fit a generated garment (Tripo etc.) onto Amy's dress-up base and bind it to her skeleton: no hand fitting.
# Headless Blender (`pip install bpy`).
#
#   python3 tools/fit_amy_garment.py <garment.glb> <out_prefix> [--names top,skirt] [--ease 0.012]
#                                   [--marks bust=0.86,waist=0.68,hip=0.60]   (heights on the garment, 0..1, from the preview)
#
# The garment should first be shrunk to a phone-sized mesh (Tripo exports are ~5M faces; see
# tools/garment_from_tripo.sh, which reads the FBX without Blender and simplifies it with gltfpack).
#
# What it does
#  1. split: the outfit is cut into pieces wherever there is a gap (knit top / skirt); buttons, buckles and
#     other small bits join the piece they sit on. Pieces are written as <out_prefix>_<name>.glb, top to bottom.
#  2. heights: bust, waist and hips are found on the garment (torso width profile, sleeves excluded) and on Amy,
#     and the garment is scaled/moved so they line up.
#  3. width: slice by slice the garment is fitted to her torso plus a little ease; below the hips a flared skirt
#     keeps its flare (it is not shrunk onto her legs).
#  4. sleeves: each sleeve is turned to her arm's angle about the shoulder and fitted round her arm.
#  5. skin: anything inside her skin (or closer than the ease) is pushed out along her surface, smoothed, checked.
#  6. bind: every vertex copies the skin weights of the nearest point on her body; skirt and dress hems below the
#     crotch blend hips and both legs so a skirt doesn't split down the middle like trousers.
# Output GLBs have Amy's skeleton (same import/export as her base, so the game re-binds them by bone name).
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', '3d', 'characters', 'amy', 'amy_dressup_v2.glb')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
src, prefix = args[0], args[1]
def opt(name, default=None): return args[args.index(name) + 1] if name in args else default
EASE = float(opt('--ease', 0.008))
NAMES = (opt('--names') or '').split(',') if opt('--names') else None
TEX = 2048

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=BASE)
rig = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
body = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
before = set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=src)
gar = next(o for o in bpy.context.scene.objects if o not in before and o.type == 'MESH')
for o in list(bpy.context.scene.objects):
    if o not in before and o is not gar and o.type == 'EMPTY': gar.parent = None

def bone(n):
    b = rig.data.bones.get('mixamorig:' + n) or rig.data.bones.get(n)
    return np.array(rig.matrix_world @ b.head_local)

# ------------------------------------------------------------------ Amy: surface, regions, profiles
dg = bpy.context.evaluated_depsgraph_get()
BV = np.array([body.matrix_world @ v.co for v in body.data.vertices])
gname = {g.index: g.name.replace('mixamorig:', '') for g in body.vertex_groups}
dom = []
for v in body.data.vertices:
    best = max(v.groups, key=lambda g: g.weight, default=None)
    dom.append(gname.get(best.group, '') if best else '')
dom = np.array(dom)
ARM = np.array([any(k in d for k in ('Arm', 'Hand')) for d in dom])           # LeftArm, LeftForeArm, LeftHand...
HEADN = np.array([d in ('Head', 'HeadTop_End') or 'Eye' in d for d in dom])
TORSO = ~ARM & ~HEADN                                                         # torso + legs (skirts wrap legs too)
bm = bmesh.new(); bm.from_mesh(body.data); bm.transform(body.matrix_world)
bvh = BVHTree.FromBMesh(bm)

def profile(P, mask, ys, band, contig=True):
    """half-width, half-depth and centre of the points in `mask` at each height (sleeves excluded by
    taking the contiguous run of occupied x-bins around the middle)."""
    out = []
    for y in ys:
        sel = mask & (np.abs(P[:, 2] - y) < band)
        Q = P[sel]
        if len(Q) < 8: out.append((np.nan,) * 4); continue
        cx = np.median(Q[:, 0])
        bins = np.floor((Q[:, 0] - cx) / 0.006).astype(int)
        occ = set(bins.tolist()); lo = hi = 0
        if contig and (0 in occ or 1 in occ or -1 in occ):
            while lo - 1 in occ or lo - 2 in occ: lo -= 1
            while hi + 1 in occ or hi + 2 in occ: hi += 1
            core = Q[(bins >= lo) & (bins <= hi)]
        else: core = Q          # nothing in the middle (between two legs): take the whole slice
        x0, x1 = core[:, 0].min(), core[:, 0].max(); y0, y1 = core[:, 1].min(), core[:, 1].max()
        out.append(((x1 - x0) / 2, (y1 - y0) / 2, (x0 + x1) / 2, (y0 + y1) / 2))
    return np.array(out)

hipsZ, chestZ = bone('Hips')[2], bone('Spine2')[2]
crotchZ = bone('LeftUpLeg')[2] - 0.03
zs_body = np.linspace(0.02, 0.8, 157)
BP = profile(BV, TORSO, zs_body, 0.004, contig=False)   # arms are already masked out
def body_at(z):
    i = np.clip(np.searchsorted(zs_body, z), 1, len(zs_body) - 1)
    return BP[i]
def fill(a):
    ok = ~np.isnan(a)
    return np.interp(np.arange(len(a)), np.nonzero(ok)[0], a[ok]) if ok.any() else np.ones_like(a)
def tags_ok(fb): return fb[0] in (B_HIP, B_WAIST)
def feature_heights(prof, zs, top_only=False):
    w = prof[:, 0]
    ok = ~np.isnan(w)
    return w, ok
# Amy's landmarks (bone based, measured once): waist = narrowest torso between hips and chest
bw = BP[:, 0]; band = (zs_body > hipsZ) & (zs_body < chestZ + 0.04)
B_WAIST = zs_body[band][np.nanargmin(bw[band])]
bb = (zs_body > B_WAIST + 0.02) & (zs_body < bone('Neck')[2] - 0.03)
B_BUST = zs_body[bb][np.nanargmax(np.where((BP[:, 1] > 0)[bb], BP[:, 1][bb], 0))]      # deepest point = bust
bh = (zs_body < B_WAIST - 0.02) & (zs_body > crotchZ + 0.005)
B_HIP = zs_body[bh][np.nanargmax(bw[bh])]
print('Amy: waist %.3f bust %.3f hip %.3f crotch %.3f' % (B_WAIST, B_BUST, B_HIP, crotchZ))

# ------------------------------------------------------------------ garment: pieces
me = gar.data
GV = np.array([gar.matrix_world @ v.co for v in me.vertices])
faces = np.array([p.vertices[:] for p in me.polygons if len(p.vertices) == 3])
import scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
n = len(GV)
e = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
# texture seams duplicate vertices, so join the ones at the same spot before asking what's connected
_, weld = np.unique(np.round(GV / 2e-4).astype(np.int64), axis=0, return_inverse=True)
weld = weld.reshape(-1)
ew = weld[e]
A = sp.coo_matrix((np.ones(len(ew)), (ew[:, 0], ew[:, 1])), shape=(weld.max() + 1,) * 2)
ncomp, lab = connected_components(A, directed=False); lab = lab[weld]
WF = weld[faces]                                    # faces on welded vertices (seams closed)
def slice_loops(X, z):
    """Cut the welded mesh at height z: returns the cross-section loops as point arrays (biggest first)."""
    Z = X[:, 2]
    WZ = np.zeros(weld.max() + 1); WZ[weld] = Z; WX = np.zeros((weld.max() + 1, 3)); WX[weld] = X
    fz = WZ[WF]; cross = (fz.min(1) < z) & (fz.max(1) > z)
    F = WF[cross]
    if not len(F): return []
    segs = []
    for a_, b_ in ((0, 1), (1, 2), (2, 0)):
        za, zb = WZ[F[:, a_]], WZ[F[:, b_]]
        ok = (np.minimum(za, zb) < z) & (np.maximum(za, zb) > z)
        segs.append((ok, F[:, a_], F[:, b_], za, zb))
    keys, pts = [], []
    for ok, ia, ib, za, zb in segs:
        tt = np.where(ok, (z - za) / np.where(ok, zb - za, 1), 0)
        pts.append(WX[ia] + (WX[ib] - WX[ia]) * tt[:, None])
        keys.append(np.where(ok, np.minimum(ia, ib) * (weld.max() + 1) + np.maximum(ia, ib), -1))
    K = np.stack(keys, 1); PT = np.stack(pts, 1)
    # each crossing triangle joins its two crossing edges; loops = connected edge keys
    pairs = [(r[r >= 0][0], r[r >= 0][1]) for r in K if (r >= 0).sum() == 2]
    if not pairs: return []
    uk, inv = np.unique(np.array(pairs).reshape(-1), return_inverse=True)
    inv = inv.reshape(-1, 2)
    G = sp.coo_matrix((np.ones(len(inv)), (inv[:, 0], inv[:, 1])), shape=(len(uk),) * 2)
    nl, ll = connected_components(G, directed=False)
    kp = {}
    for r, p_ in zip(K.reshape(-1), PT.reshape(-1, 3)):
        if r >= 0: kp[r] = p_
    allp = np.array([kp[k] for k in uk])
    loops = [allp[ll == i] for i in range(nl)]
    return sorted(loops, key=lambda L: -len(L) * np.ptp(L[:, 0]) - np.ptp(L[:, 1]))
XC = 0.0
TW = 0.09     # how near the middle a loop must reach to count as torso (garment units; scaled once fitted)
def torso_pts(X, z):
    """the torso's cross-section: every loop that reaches the middle (halter cups, a split cowl), not sleeves"""
    L = [l for l in slice_loops(X, z) if l[:, 0].min() < XC + TW and l[:, 0].max() > XC - TW]
    return np.concatenate(L) if L else None
def gprofile(X, ys):
    """torso half-width, half-depth, centre from the biggest cross-section loop (sleeves are their own loops)"""
    out = []
    for y in ys:
        c = torso_pts(X, y)
        if c is None: out.append((np.nan,) * 4); continue
        x0, x1 = c[:, 0].min(), c[:, 0].max(); y0, y1 = c[:, 1].min(), c[:, 1].max()
        out.append(((x1 - x0) / 2, (y1 - y0) / 2, (x0 + x1) / 2, (y0 + y1) / 2))
    return np.array(out)
sizes = np.bincount(lab, minlength=ncomp)
big = [c for c in range(ncomp) if sizes[c] > 0.04 * n]
# merge big components whose height ranges overlap a lot (a jacket over a corset stays one piece)
groups = []
for c in sorted(big, key=lambda c: -GV[lab == c][:, 2].max()):
    z0, z1 = GV[lab == c][:, 2].min(), GV[lab == c][:, 2].max()
    for g in groups:
        o = min(z1, g['z1']) - max(z0, g['z0'])
        if o > 0.5 * min(z1 - z0, g['z1'] - g['z0']): g['c'].append(c); g['z0'] = min(z0, g['z0']); g['z1'] = max(z1, g['z1']); break
    else: groups.append({'c': [c], 'z0': z0, 'z1': z1})
piece_of_comp = {}
for gi, g in enumerate(groups):
    for c in g['c']: piece_of_comp[c] = gi
# small bits join the piece whose vertices are nearest
from scipy.spatial import cKDTree
bigmask = np.isin(lab, big); tree = cKDTree(GV[bigmask]); bigidx = np.nonzero(bigmask)[0]
for c in range(ncomp):
    if c in piece_of_comp: continue
    pts = GV[lab == c]; _, j = tree.query(pts.mean(0))
    piece_of_comp[c] = piece_of_comp[lab[bigidx[j]]]
piece = np.array([piece_of_comp[c] for c in lab])
print('pieces', len(groups), [int((piece == i).sum()) for i in range(len(groups))])

# ------------------------------------------------------------------ 2. heights
H = GV[:, 2].max() - GV[:, 2].min()
zs_g = np.linspace(GV[:, 2].min() + 0.005, GV[:, 2].max() - 0.005, 200)
XC = float(np.median(GV[:, 0]))
GP = gprofile(GV, zs_g)
gw, gd = GP[:, 0], GP[:, 1]
# Landmarks from the girth (distance round the torso loop), ignoring slices that are only straps or a halter
# neck (their girth is a fraction of the body's): bust = fullest above the waist, waist = slimmest in the upper
# part of the torso (a top/skirt gap counts), hips = first fullness below the waist.
def girth(X, z):
    c = torso_pts(X, z)
    if c is None: return np.nan
    a_ = np.ptp(c[:, 0]) / 2; b_ = np.ptp(c[:, 1]) / 2
    return np.pi * (3 * (a_ + b_) - np.sqrt((3 * a_ + b_) * (a_ + 3 * b_)))
G = np.array([girth(GV, z) for z in zs_g])
gmax = np.nanmax(G)
if os.environ.get('FITDBG'):
    for z_, g_ in zip(zs_g[::5], G[::5]): print('G', round(z_, 3), None if np.isnan(g_) else round(g_, 3))
    sys.exit()
valid = ~np.isnan(G) & (G > 0.45 * gmax)
vz = zs_g[valid]
feats_g, feats_b = [], []
top_v, bot_v = vz.max(), vz.min(); rng_v = top_v - bot_v
gap = np.isnan(G) & (zs_g > bot_v) & (zs_g < top_v)
def argmax_in(m): return zs_g[m][np.argmax(G[m])] if m.sum() > 3 else None
def argmin_in(m): return zs_g[m][np.argmin(G[m])] if m.sum() > 3 else None
if gap.any():                       # a top and a skirt: the gap between them is the waist
    Gw = zs_g[gap].mean()
    Gb = argmax_in(valid & (zs_g > Gw + 0.02)) if top_v - Gw > 0.08 else None
    below = valid & (zs_g < Gw - 0.02) & (zs_g > Gw - 0.35)
    Gh = None
    if below.sum() > 5:
        zb, wb = zs_g[below][::-1], G[below][::-1]
        k = next((i_ for i_ in range(2, len(wb) - 2) if wb[i_] >= wb[i_ - 2] and wb[i_] >= wb[i_ + 2] and wb[i_] > wb[0] * 1.08), int(np.argmax(wb)))
        Gh = zb[k]
else:                               # one piece: bust = fullest up top, hips = fullest below it, waist between
    Gb = argmax_in(valid & (zs_g > bot_v + 0.5 * rng_v))
    Gh = argmax_in(valid & (zs_g < Gb - 0.1) & (zs_g > Gb - 0.45)) if Gb is not None else None
    if Gb is not None and Gh is not None: Gw = argmin_in(valid & (zs_g > Gh + 0.02) & (zs_g < Gb - 0.02))
    else: Gw = argmin_in(valid)
    if Gb is not None and Gb - bot_v < 0.25 * rng_v: Gb = None     # nothing above the waist: a skirt or trousers
MARKS = dict(kv.split('=') for kv in opt('--marks').split(',')) if opt('--marks') else {}
if MARKS:   # landmarks set by hand from the preview (garment heights, 0 = its lowest point, 1 = its top)
    lo_, hi_ = GV[:, 2].min(), GV[:, 2].max()
    at = lambda k: lo_ + float(MARKS[k]) * (hi_ - lo_) if k in MARKS else None
    Gh, Gw, Gb = at('hip'), at('waist'), at('bust')
for z_, b_ in ((Gh, B_HIP), (Gw, B_WAIST), (Gb, B_BUST)):
    if z_ is not None: feats_g.append(z_); feats_b.append(b_)
fg, fb = np.array(feats_g), np.array(feats_b)
o = np.argsort(fg); fg, fb = fg[o], fb[o]
if len(fg) >= 2: s = float(np.clip(np.polyfit(fg, fb, 1)[0], 0.3, 2.0))
else: s = 0.55
# Heights map piece by piece through the landmarks (bust, waist, hips line up with Amy's). Amy has a short torso
# and long legs next to Tripo's mannequin, so below the hips the garment is scaled to HER leg: a hem sits at the
# same point of the leg (knee, mid-calf, ankle) as on the mannequin. The mannequin's height is estimated from its
# bust-to-hip span (about 21% of an adult's height); its hips are at about half its height.
if len(fg) >= 2 and fg[-1] - fg[0] > 0.05:
    span = fg[-1] - fg[0]; frac = {('hip', 'bust'): 0.21, ('hip', 'waist'): 0.10, ('waist', 'bust'): 0.11}
    tags = {B_HIP: 'hip', B_WAIST: 'waist', B_BUST: 'bust'}
    Hm = span / frac.get((tags[fb[0]], tags[fb[-1]]), 0.21)
else: Hm = 1.0 / s
s_leg = (fb[0] - BV[:, 2].min()) / (0.5 * Hm) if tags_ok(fb) else s
s_top = (fb[-1] - fb[-2]) / (fg[-1] - fg[-2]) if len(fg) >= 2 else s
def zmap(z):
    out = np.interp(z, fg, fb)
    out = np.where(z < fg[0], fb[0] + (z - fg[0]) * s_leg, out)
    return np.where(z > fg[-1], fb[-1] + (z - fg[-1]) * s_top, out)
print('garment features', np.round(fg, 3), '-> amy', np.round(fb, 3), 'scale %.3f leg %.3f top %.3f' % (s, s_leg, s_top))
cxg = np.nanmedian(GP[:, 2]); cyg = np.nanmedian(GP[:, 3])
P = np.empty_like(GV)
P[:, 2] = zmap(GV[:, 2])
TW = 0.09 * s   # the garment is at Amy's size from here on
P[:, 0] = s * (GV[:, 0] - cxg); P[:, 1] = s * (GV[:, 1] - cyg) + np.nanmedian(BP[(zs_body > B_HIP) & (zs_body < B_BUST), 3])

# ------------------------------------------------------------------ 3. width: outline to outline, by angle
# Each height slice of the garment is reshaped so its outline follows Amy's outline (plus ease) all the way
# round: her cross-section is curvier than the mannequin's, and box-scaling left most of it inside her.
zs = np.linspace(P[:, 2].min() + .003, P[:, 2].max() - .003, 140)
NA = 48
ang_bins = np.linspace(-np.pi, np.pi, NA + 1)
def polar(pts, c):
    d = pts[:, :2] - c; a = np.arctan2(d[:, 1], d[:, 0]); r = np.hypot(d[:, 0], d[:, 1])
    k = np.clip(np.digitize(a, ang_bins) - 1, 0, NA - 1)
    R = np.full(NA, np.nan)
    for b in range(NA):
        m = k == b
        if m.any(): R[b] = r[m].max()
    ok = ~np.isnan(R)
    if ok.sum() < 6: return None
    x = np.arange(NA); return np.interp(x, x[ok], R[ok], period=NA)
centre_b = np.stack([np.interp(zs, zs_body, fill(BP[:, 2])), np.interp(zs, zs_body, fill(BP[:, 3]))], 1)
F = np.full((len(zs), NA), np.nan)
XC = float(np.median(P[:, 0]))
for i_, z in enumerate(zs):
    T_ = torso_pts(P, z)
    if T_ is None: continue
    c = centre_b[i_]
    Rg = polar(T_, c)
    sel = TORSO & (np.abs(BV[:, 2] - z) < 0.006)
    Rb = polar(BV[sel], c) if sel.sum() > 10 else None
    if Rg is None or Rb is None: continue
    F[i_] = (Rb + EASE) / Rg
# rows with no garment or body slice borrow from their neighbours
for b in range(NA): F[:, b] = fill(F[:, b])
# below the hips a skirt keeps its own shape (no shrinking onto the legs, the flare stays)
hipi = int(np.searchsorted(zs, B_HIP))
F[:hipi] = F[hipi]
F = np.clip(F, 0.6, 1.6)
kz = np.exp(-0.5 * (np.arange(-8, 9) / 3.0) ** 2); kz /= kz.sum()
for b in range(NA): F[:, b] = np.convolve(np.pad(F[:, b], 8, mode='edge'), kz, mode='valid')
ka = np.array([.25, .5, .25])
for _ in range(3): F = np.stack([np.convolve(np.pad(F[r_], 1, mode='wrap'), ka, mode='valid') for r_ in range(len(zs))])
zi = np.clip(np.interp(P[:, 2], zs, np.arange(len(zs))), 0, len(zs) - 1)
c_v = np.stack([np.interp(zi, np.arange(len(zs)), centre_b[:, 0]), np.interp(zi, np.arange(len(zs)), centre_b[:, 1])], 1)
d = P[:, :2] - c_v; a = np.arctan2(d[:, 1], d[:, 0])
ai = (a + np.pi) / (2 * np.pi) * NA - 0.5
z0 = np.floor(zi).astype(int); z1 = np.minimum(z0 + 1, len(zs) - 1); tz = zi - z0
a0 = np.floor(ai).astype(int) % NA; a1 = (a0 + 1) % NA; ta = ai - np.floor(ai)
f = (F[z0, a0] * (1 - tz) * (1 - ta) + F[z1, a0] * tz * (1 - ta) + F[z0, a1] * (1 - tz) * ta + F[z1, a1] * tz * ta)
Q = P.copy(); Q[:, :2] = c_v + d * f[:, None]

# ------------------------------------------------------------------ 4. sleeves
XC = float(np.median(P[:, 0]))
GP2 = gprofile(P, zs)
sleeve = np.zeros(n, bool)
for i, z in enumerate(zs):
    sel = np.abs(P[:, 2] - z) < 0.004
    if sel.sum() < 8 or np.isnan(GP2[i, 0]): continue
    half = GP2[i, 0]; c = GP2[i, 2]
    sleeve |= sel & (np.abs(P[:, 0] - c) > half + 0.004) & (P[:, 2] > B_WAIST - 0.02)
for side, sg in (('Left', 1), ('Right', -1)):
    S = sleeve & (np.sign(P[:, 0]) == sg)
    if S.sum() < 50: continue
    pts = P[S]
    piv = pts[np.argmax(pts[:, 2] - 0.5 * np.abs(pts[:, 0]))].copy()          # top of the sleeve, near the shoulder
    piv[0] = sg * max(abs(piv[0]) - 0.01, 0.0)
    far = pts[np.argmax(np.linalg.norm(pts - piv, axis=1))]
    ga = (far - piv) / np.linalg.norm(far - piv)
    sh, wr = bone(side + 'Arm'), bone(side + 'Hand')
    print('sleeve', side, 'verts', int(S.sum()))
    ba = (wr - sh) / np.linalg.norm(wr - sh)
    v = np.cross(ga, ba); c = float(np.dot(ga, ba)); vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    R = np.eye(3) + vx + vx @ vx * (1 / (1 + c)) if c > -0.99 else -np.eye(3)
    # how far along the sleeve each vertex is: 0 at the armhole (moves with the torso), 1 past 5 cm (with the arm)
    along = (P - piv) @ ga
    w = np.clip(along / 0.05, 0, 1)[:, None] * S[:, None]
    moved = (P - piv) @ R.T + sh
    # fit round her arm: radial distance from the arm axis at least her arm radius + ease
    Mv = moved
    rel = Mv - sh; ax = rel @ ba
    radial = rel - ax[:, None] * ba[None]
    r = np.linalg.norm(radial, axis=1) + 1e-9
    # her arm radius along the arm
    AB = BV[ARM & (np.sign(BV[:, 0]) == sg)]; relB = AB - sh; axB = relB @ ba
    rB = np.linalg.norm(relB - axB[:, None] * ba[None], axis=1)
    bins = np.linspace(0, np.linalg.norm(wr - sh) + 0.03, 25)
    rmax = np.array([np.percentile(rB[(axB >= bins[j]) & (axB < bins[j + 1])], 90) if ((axB >= bins[j]) & (axB < bins[j + 1])).sum() > 5 else np.nan for j in range(24)])
    rmax = fill(rmax); need = np.interp(ax, (bins[:-1] + bins[1:]) / 2, rmax) + EASE
    scale = np.maximum(1, need / r)
    Mv = sh + ax[:, None] * ba[None] + radial * scale[:, None]
    Q = Q * (1 - w) + Mv * w

# ------------------------------------------------------------------ 5. keep it outside her skin
def push(Q, ease):
    moved = 0
    for i in range(len(Q)):
        loc, nrm, idx, dist = bvh.find_nearest(Vector(Q[i]))
        if loc is None: continue
        d = Vector(Q[i]) - loc
        sd = d.dot(nrm)
        if sd < ease:
            Q[i] = np.array(loc + nrm * ease); moved += 1
    return moved
nbw = [[] for _ in range(weld.max() + 1)]          # neighbours across texture seams (welded)
for a_, b_ in ew: nbw[a_].append(b_)
members = [[] for _ in range(weld.max() + 1)]
for i, wv in enumerate(weld): members[wv].append(i)
nb = [np.array(sorted({m for w2 in nbw[weld[i]] for m in members[w2]}), dtype=np.int64) for i in range(n)]
def smooth(D, it=6):
    for _ in range(it):
        D = 0.5 * D + 0.5 * np.array([D[x].mean(0) if len(x) else D[i] for i, x in enumerate(nb)])
    return D
# Cloth has two sides (the outside and a darker lining a few mm in). When the lining is pushed out of her skin the
# outside right over it must move just as far, or the lining pokes through it (brown blotches on the knit skirt).
# So each push is shared with everything within 2 cm, at full strength within the cloth's thickness.
def share(pre, D, R=0.02, T=0.009):
    mag = np.linalg.norm(D, axis=1); moved_i = np.nonzero(mag > 1e-6)[0]
    if not len(moved_i): return D
    tr = cKDTree(pre[moved_i]); out = D.copy(); outm = mag.copy()
    for j, nbrs in enumerate(tr.query_ball_point(pre, R)):
        if not nbrs: continue
        nb_ = moved_i[nbrs]; dist = np.linalg.norm(pre[nb_] - pre[j], axis=1)
        fall = np.clip((R - dist) / (R - T), 0, 1)
        k_ = int(np.argmax(mag[nb_] * fall)); m_ = mag[nb_[k_]] * fall[k_]
        if m_ > outm[j]: out[j] = D[nb_[k_]] * fall[k_]; outm[j] = m_
    return out
for it in range(3):
    pre = Q.copy(); m = push(Q, EASE)
    Q = pre + smooth(share(pre, Q - pre), 3)
    print('push pass', it, 'moved', m)
pre = Q.copy(); m = push(Q, EASE * 0.6); Q = pre + share(pre, Q - pre, R=0.012); print('final push', m)
for i, v in enumerate(me.vertices): v.co = gar.matrix_world.inverted() @ Vector(Q[i])
gar.matrix_world = gar.matrix_world  # (vertices now in world fit)

# ------------------------------------------------------------------ 6. split, bind, export
for img in bpy.data.images:
    if img.size[0] == 0: _ = img.pixels[0]
    if max(img.size) > TEX:
        kk = TEX / max(img.size); img.scale(max(1, round(img.size[0] * kk)), max(1, round(img.size[1] * kk)))
    img.file_format = 'JPEG'
order = sorted(range(len(groups)), key=lambda i: -Q[piece == i][:, 2].mean())
names = NAMES or (['piece%d' % k for k in range(len(order))] if len(order) > 1 else ['piece'])
gidx = {g.name: g.index for g in body.vertex_groups}
for k, pi in enumerate(order):
    nm = names[k] if k < len(names) else 'piece%d' % k
    obj = gar.copy(); obj.data = gar.data.copy(); bpy.context.scene.collection.objects.link(obj); obj.name = 'Amy_' + nm
    bm2 = bmesh.new(); bm2.from_mesh(obj.data); bm2.verts.ensure_lookup_table()
    bmesh.ops.delete(bm2, geom=[bm2.verts[i] for i in np.nonzero(piece != pi)[0]], context='VERTS')
    bm2.to_mesh(obj.data); bm2.free()
    for p in obj.data.polygons: p.use_smooth = True
    obj.vertex_groups.clear()
    for g in body.vertex_groups: obj.vertex_groups.new(name=g.name)
    mod = obj.modifiers.new('w', 'DATA_TRANSFER'); mod.object = body; mod.use_vert_data = True
    mod.data_types_verts = {'VGROUP_WEIGHTS'}; mod.vert_mapping = 'POLYINTERP_NEAREST'
    mod.layers_vgroup_select_src = 'ALL'; mod.layers_vgroup_select_dst = 'NAME'
    bpy.context.view_layer.objects.active = obj; bpy.ops.object.modifier_apply(modifier=mod.name)
    # skirts / dress hems: below the crotch blend hips and both legs (by side), more the lower it hangs
    names_g = [g.name for g in obj.vertex_groups]
    hip_g, lul, rul = (obj.vertex_groups.get('mixamorig:' + x) for x in ('Hips', 'LeftUpLeg', 'RightUpLeg'))
    knee = bone('LeftLeg')[2]
    if hip_g and lul and rul:
        for v in obj.data.vertices:
            z = (obj.matrix_world @ v.co)[2]
            if z >= crotchZ: continue
            x = (obj.matrix_world @ v.co)[0]
            leg_dist = min(abs(x - bone('LeftUpLeg')[0]), abs(x - bone('RightUpLeg')[0]))
            a = np.clip((crotchZ - z) / max(crotchZ - knee, 1e-3), 0, 1) * 0.65
            if leg_dist < 0.035 and abs(x) > 0.04: a *= 0.5          # cloth right on a leg follows it more
            if a <= 0: continue
            sl = np.clip(0.5 + x / 0.16, 0, 1)                       # left leg is +x
            target = {hip_g.index: 0.4, lul.index: 0.6 * sl, rul.index: 0.6 * (1 - sl)}
            cur = {g.group: g.weight * (1 - a) for g in v.groups}
            for gi_, wv in target.items(): cur[gi_] = cur.get(gi_, 0) + a * wv
            for gi_, wv in cur.items(): obj.vertex_groups[gi_].add([v.index], wv, 'REPLACE')
    obj.parent = rig; obj.matrix_parent_inverse = rig.matrix_world.inverted()
    am = obj.modifiers.new('rig', 'ARMATURE'); am.object = rig
    bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); obj.select_set(True)
    out = '%s_%s.glb' % (prefix, nm)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=False,
                              export_skins=True, export_morph=False, export_yup=True, export_apply=False,
                              export_image_format='JPEG', export_jpeg_quality=88)
    print('exported', out, 'verts', len(obj.data.vertices))
    bpy.data.objects.remove(obj, do_unlink=True)
