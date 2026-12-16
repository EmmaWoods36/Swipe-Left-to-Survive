"""Fit one of Amber's Tripo hair models to Amy's head and write it as a closet piece.

  python3 slts_fit_amy_hair.py <in.glb> <out.glb|preview> up=y|z yaw=0|180 s=<scale> top=<y of the hair's highest point>
       cx=<x of its middle> cz=<z of its bounding-box middle> [pitch=<deg>] [tex=1024] [normal=1] [sec=<out.jpg>] [carve=1]

The model is turned upright (up=z models are z-up), turned to face +z (yaw), scaled about its own top-middle and placed.
Points follow her head bone; lengths that hang below the jaw follow the neck and upper back more and more, so long hair
stays on her back when she turns her head instead of swinging through her shoulders.
"""
import os as _os
REPO = _os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', '..'))   # the game's folder
WORK = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '_work', '')      # scratch files shared by the head and hair builders
_os.makedirs(WORK, exist_ok=True)
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, cv2, json
from scipy.spatial import cKDTree
from slts_hair_lib import load, acc, image_bytes, mesh_arrays, base_skeleton, write_part, dense_weights, top4, subdivide, compact, srgb_to_linear, tex_sample, hairline_y
SRC, OUT = sys.argv[1:3]; opt = dict(a.split('=') for a in sys.argv[3:])
UP = opt.get('up', 'y'); YAW = float(opt.get('yaw', 0)); PITCH = float(opt.get('pitch', 0)); S = float(opt['s']); TOP = float(opt['top']); CX = float(opt.get('cx', 0.002)); CZ = float(opt.get('cz', 0.014))
TEX = int(opt.get('tex', 1024)); SEC = opt.get('sec')
P, N, UV, T, g, blob = mesh_arrays(SRC)
T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
if not np.isfinite(N).all() or (np.linalg.norm(N, axis=1) < 0.5).mean() > 0.01:
    # the converted model has no normals: smooth ones, shared by points that are the same place
    key = np.round(P / (1e-5 * max(np.ptp(P, axis=0)))).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); Nw = np.zeros((inv.max() + 1, 3))
    for k in range(3): np.add.at(Nw, inv[T[:, k]], fn)
    N = Nw[inv] / np.maximum(np.linalg.norm(Nw[inv], axis=1, keepdims=True), 1e-20); print('normals were missing: computed')
if UP == 'z': R0 = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float); P = P @ R0.T; N = N @ R0.T
ya = np.radians(YAW); Ry = np.array([[np.cos(ya), 0, np.sin(ya)], [0, 1, 0], [-np.sin(ya), 0, np.cos(ya)]]); pa = np.radians(PITCH); Rx = np.array([[1, 0, 0], [0, np.cos(pa), -np.sin(pa)], [0, np.sin(pa), np.cos(pa)]])
R = Rx @ Ry; P = P @ R.T; N = N @ R.T
mn, mx = P.min(0), P.max(0); anchor = np.array([(mn[0] + mx[0]) / 2, mx[1], (mn[2] + mx[2]) / 2]); place = np.array([CX, TOP, CZ])
if opt.get('pin'):
    # pin=sx,sy,sz,tx,ty,tz: a point of the model as supplied (for instance where its mannequin's nose was) goes to a point on Amy
    v = [float(x) for x in opt['pin'].split(',')]; src = np.array(v[:3])
    if UP == 'z': src = src @ R0.T
    anchor = src @ R.T; place = np.array(v[3:])
P = (P - anchor) * (S * np.array([float(opt.get('wide', 1)), 1.0, float(opt.get('deep', 1))])) + place + np.array([float(opt.get('dx', 0)), float(opt.get('dy', 0)), float(opt.get('dz', 0))])
d = np.load(WORK + 'head_geometry.npz'); Pf, Tf, Pk, Tk = d['Pf'], d['Tf'], d['Pk'], d['Tk']
if opt.get('auto'):
    # settle the cap on her scalp: every scalp point pulls the nearest bit of hair to sit `gap` above it; only size and
    # position change (no turning), the worst fifth of the pulls is ignored each round (wisps, the tail, the parting)
    GAP = float(opt.get('gap', 0.0025)); fnk = np.cross(Pk[Tk[:, 1]] - Pk[Tk[:, 0]], Pk[Tk[:, 2]] - Pk[Tk[:, 0]]); Nk = np.zeros_like(Pk)
    for k in range(3): np.add.at(Nk, Tk[:, k], fnk)
    Nk /= np.maximum(np.linalg.norm(Nk, axis=1, keepdims=True), 1e-12)
    HL = float(opt.get('hairline', 0.885)); scalp = ((Pk[:, 1] > HL) | ((Pk[:, 2] < 0.0) & (Pk[:, 1] > float(opt.get('nape', 0.835))))) & (np.abs(Pk[:, 0] - 0.002) < 0.0535)
    tgt = Pk[scalp] + Nk[scalp] * GAP; sub = np.random.default_rng(1).choice(len(P), min(len(P), 60000), replace=False); s_tot = 1.0; t_tot = np.zeros(3); Q = P[sub].copy()
    for it in range(int(opt['auto'])):
        dist, k = cKDTree(Q).query(tgt); keep = dist <= np.percentile(dist, 80); q = Q[k[keep]]; p = tgt[keep]; qm, pm = q.mean(0), p.mean(0)
        sc = float(np.clip(((q - qm) * (p - pm)).sum() / ((q - qm) ** 2).sum(), 0.97, 1.03)); t = pm - sc * qm; Q = Q * sc + t; s_tot *= sc; t_tot = t_tot * sc + t
    P = P * s_tot + t_tot; dist, _ = cKDTree(P).query(tgt)
    print('settled on the scalp after %d rounds: size x%.3f (scale now %.4f), moved %s mm; hair to scalp target: median %.1f mm, 80%% within %.1f mm' % (int(opt['auto']), s_tot, S * s_tot, (t_tot * 1000).round(1), np.median(dist) * 1000, np.percentile(dist, 80) * 1000))
def head_distance(P_):
    """distance from each point to her head (face + skull) and the direction away from it"""
    Hs = np.concatenate([samples(Pk, Tk, 4), samples(Pf, Tf, 2)]); dd, kk = cKDTree(Hs).query(P_); n = (P_ - Hs[kk]) / np.maximum(dd[:, None], 1e-9); return dd, n, Hs[kk]
def samples(P_, T_, n=3):
    out = [P_]
    for a in np.linspace(.15, .7, n):
        for b in np.linspace(.15, .85 - a, n): out.append(P_[T_[:, 0]] * a + P_[T_[:, 1]] * b + P_[T_[:, 2]] * (1 - a - b))
    return np.concatenate(out)
if opt.get('hug'):
    # a cap made for a rounder head stands off hers in lumps. Hair within `near` of her head keeps only a share of its
    # stand-off (never less than a small gap); the share rises to all of it by `far`, so the tie and the tail are untouched
    k_h, near, far, gmin = float(opt['hug']), float(opt.get('hug_near', 0.016)), float(opt.get('hug_far', 0.045)), float(opt.get('gap', 0.003))
    dd, nrm, base = head_distance(P); t = np.clip((dd - near) / (far - near), 0, 1); share = k_h + (1 - k_h) * t * t * (3 - 2 * t)
    newd = np.maximum(np.minimum(dd, gmin), dd * share); P = base + nrm * newd[:, None]
    print('pressed onto her head: hair within %.0f mm of it now stands off %.1f mm on average (was %.1f mm)' % (near * 1000, newd[dd < near].mean() * 1000, dd[dd < near].mean() * 1000))
def smooth_normals(P_, T_):
    key = np.round(P_ / (1e-5 * max(np.ptp(P_, axis=0)))).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
    fn = np.cross(P_[T_[:, 1]] - P_[T_[:, 0]], P_[T_[:, 2]] - P_[T_[:, 0]]); Nw = np.zeros((inv.max() + 1, 3))
    for k in range(3): np.add.at(Nw, inv[T_[:, k]], fn)
    return Nw[inv] / np.maximum(np.linalg.norm(Nw[inv], axis=1, keepdims=True), 1e-20)
if opt.get('back_copies'):
    # a model with a top and two side curtains but nothing behind: the back is made from its own strands. The part that
    # hangs below the cap on each side is copied and turned about her head toward the back, by each angle given, so the
    # copies hang from the back rim of the cap and meet behind her head
    ycut = float(opt.get('hang_below', 0.87)); axx, axz = 0.002, 0.012; tri_y = P[T][:, :, 1].max(1); tri_x = P[T][:, :, 0].mean(1) - axx
    Ps, Ns, UVs, Ts = [P], [N], [UV], [T]; off = len(P); added = 0
    for deg in [float(v) for v in opt['back_copies'].split(',')]:
        for sgn in (-1, 1):
            sel = (tri_y < ycut) & (np.sign(tri_x) == sgn); used = np.unique(T[sel]); re = -np.ones(len(P), int); re[used] = np.arange(len(used)) + off
            a = np.radians(deg) * sgn; c_, s_ = np.cos(a), np.sin(a); q = P[used] - np.array([axx, 0, axz]); n_ = N[used]
            q2 = np.stack([c_ * q[:, 0] + s_ * q[:, 2], q[:, 1], -s_ * q[:, 0] + c_ * q[:, 2]], 1) + np.array([axx, 0, axz]); n2 = np.stack([c_ * n_[:, 0] + s_ * n_[:, 2], n_[:, 1], -s_ * n_[:, 0] + c_ * n_[:, 2]], 1)
            Ps.append(q2); Ns.append(n2); UVs.append(UV[used]); Ts.append(re[T[sel]]); off += len(used); added += int(sel.sum())
    P, N, UV, T = np.concatenate(Ps), np.concatenate(Ns), np.concatenate(UVs), np.concatenate(Ts)
    # her head is deeper front to back than it is wide, so strands turned from the side to the back land inside her
    # skull: anything inside the head is lifted back out to sit on it, deeper strands a little further out so they keep
    # their order instead of collapsing into one layer
    dd, nrm, base = head_distance(P); centre_h = np.array([0.002, 0.865, 0.014]); outd = base - centre_h; outd /= np.maximum(np.linalg.norm(outd, axis=1, keepdims=True), 1e-9)
    inside = (((P - base) * outd).sum(1) < 0) & (dd < 0.035) & (P[:, 1] > 0.80) & (opt.get('lift_out') == '1')     # off unless asked: on locs it crumples the lifted strands into torn-looking patches (tried Dec 15)
    P[inside] = base[inside] + outd[inside] * (0.003 + 0.35 * dd[inside])[:, None]
    N = smooth_normals(P, T)
    print('back built from its own strands: %d triangles added (now %d); %d points lifted out of her head' % (added, len(T), int(inside.sum())))
def add_fill(Q_, TM_, NQ_, what):
    """Fill missing chunks with the style's own hair. Q_ is the whole style moved somewhere else (mirrored, or turned
    round her head); a moved triangle is kept only where the style has no hair within the gap, plus a rim round those
    places so the fill overlaps the edge of the hole. So holes get the style's own strands and texture, and nothing is
    doubled anywhere else. Options: mirror_y (only above this height), mirror_near (only hair lying this close to her
    skull: a ponytail's tail swings to one side, and mirroring it gave her two tails), mirror_front (nothing in front
    of this z: leaves the fringe and the strands framing her face as they were made)."""
    global P, T, UV, N
    gapM = float(opt.get('mirror_fill') or opt.get('fill_gap', 0.009)); usedM = np.unique(T); dM, _k = cKDTree(P[usedM]).query(Q_); far = dM[TM_].min(1) > gapM
    if opt.get('mirror_y'): far &= Q_[TM_][:, :, 1].mean(1) > float(opt['mirror_y'])
    keepM = far.copy(); okM = dM[TM_].min(1) > float(opt.get('mirror_rim', 0.003))
    if opt.get('mirror_near'): onhead = cKDTree(Pk).query(Q_[TM_].mean(1))[0] < float(opt['mirror_near']); keepM &= onhead; okM &= onhead
    if opt.get('mirror_front'): backM = Q_[TM_][:, :, 2].max(1) < float(opt['mirror_front']); keepM &= backM; okM &= backM
    for ring in range(int(opt.get('mirror_rings', 5))):
        mark = np.zeros(len(Q_), bool); mark[TM_[keepM].reshape(-1)] = True; keepM |= okM & mark[TM_].any(1)
    if keepM.any():
        TK = TM_[keepM]; useq, inv = np.unique(TK, return_inverse=True); T = np.concatenate([T, inv.reshape(-1, 3) + len(P)])
        P = np.concatenate([P, Q_[useq]]); UV = np.concatenate([UV, UV[useq]]); N = np.concatenate([N, NQ_[useq]])
    print('%s: %d triangles of the style\'s own hair added where it had none' % (what, int(keepM.sum()))); return int(keepM.sum())
if opt.get('front_pull'):
    # front_pull=<degrees>: a model settled on her scalp can still start its hair too far back: these models were made
    # round a different head, and on Amy the front edge sat 4 to 14 mm above her own hairline, which left her forehead
    # looking too tall (Amber circled the locs and Fulani braids, Dec 16: "fit issue compared with original style").
    # The front of the hair is turned forward about the middle of her head, so it slides down her forehead along her
    # skull: the full angle at the front, none behind her ears or below her jaw.
    thP = np.radians(float(opt['front_pull'])); wP = np.clip((P[:, 2] + 0.005) / 0.05, 0, 1) * np.clip((P[:, 1] - 0.80) / 0.06, 0, 1); wP = wP * wP * (3 - 2 * wP); aP = thP * wP
    dyP, dzP = P[:, 1] - 0.855, P[:, 2] - 0.014; P[:, 1] = 0.855 + dyP * np.cos(aP) - dzP * np.sin(aP); P[:, 2] = 0.014 + dyP * np.sin(aP) + dzP * np.cos(aP)
    print('front pulled down her forehead by %.0f degrees: %d points, the most by %.1f mm' % (float(opt['front_pull']), int((wP > 0.05).sum()), (np.hypot(dyP, dzP) * aP).max() * 1000))
def pieces(P_, T_):
    """which connected piece each triangle belongs to (points in the same place count as one point)"""
    key = np.round(P_ / 2e-5).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); Tw = inv.reshape(-1)[T_]; parent = np.arange(Tw.max() + 1)
    def find(a):
        while parent[a] != a: parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for a, b, c in Tw:
        ra, rb, rc = find(a), find(b), find(c); parent[rb] = ra; parent[rc] = ra
    return np.array([find(a) for a in Tw[:, 0]])
if opt.get('drop_grey'):
    # drop_grey=<min value>,<max saturation>[,<min piece cm2>]: generated hair-only models are shells, with an inside
    # surface painted flat grey (the Dec 16 pack calls it "interior backing"). Fitted to her, the shell is pressed flat
    # against her back and the grey inside comes through the hair in shiny flecks, and shows as a grey sheet beside her
    # cheek. Triangles painted that grey (pale and colourless) are removed when they form a sheet of some size; small
    # pale specks are highlights on the strands and stay. Her scalp and back are lined in hair colour anyway.
    vG = [float(v) for v in opt['drop_grey'].split(',')]; img_, _m = image_bytes(g, blob, g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']); im_ = cv2.imdecode(np.frombuffer(img_, np.uint8), cv2.IMREAD_COLOR)
    hs_ = [cv2.cvtColor(tex_sample(im_, uv_).astype(np.uint8)[None], cv2.COLOR_BGR2HSV)[0].astype(int) for uv_ in (UV[T].mean(1), UV[T[:, 0]], UV[T[:, 1]], UV[T[:, 2]])]
    grey = np.sum([(h_[:, 2] >= vG[0]) & (h_[:, 1] <= vG[1]) for h_ in hs_], 0) >= 3; aG = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2
    if grey.any():
        pcG = pieces(P, T[grey]); areaG = np.bincount(pcG, aG[grey]); big = areaG[pcG] > (vG[2] if len(vG) > 2 else 1.0) * 1e-4; cutG = np.zeros(len(T), bool); cutG[np.nonzero(grey)[0][big]] = True
        print('grey inside surface removed: %d triangles, %.0f cm2 (%.0f%% of the model\'s area); %d pale specks left as highlights' % (int(cutG.sum()), aG[cutG].sum() * 1e4, 100 * aG[cutG].sum() / aG.sum(), int(grey.sum() - cutG.sum()))); T = T[~cutG]
if opt.get('membrane'):
    # membrane=<mm2>[,<dist>]: generated models sometimes bridge a bare part of the head with a few huge smooth triangles.
    # In the game they read as a flat shiny patch with no strands (Amber marked one on the ponytail, Dec 16). Triangles
    # larger than <mm2> lying within <dist> of her skull are removed, and the fills below put real strands there.
    vM = opt['membrane'].split(','); aM = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2
    cutM = (aM > float(vM[0]) * 1e-6) & (cKDTree(Pk).query(P[T].mean(1))[0] < (float(vM[1]) if len(vM) > 1 else 0.02))
    print('membrane: %d huge smooth triangles removed from her head (%.1f cm2)' % (int(cutM.sum()), aM[cutM].sum() * 1e4)); T = T[~cutM]
if opt.get('mirror_fill'):
    # mirror_fill=<gap>: where one side has a chunk missing, the same place on the other side usually has hair.
    Qm = P.copy(); Qm[:, 0] = 2 * 0.002 - Qm[:, 0]; add_fill(Qm, T[:, [0, 2, 1]], N * np.array([-1.0, 1.0, 1.0]), 'mirror fill')
if opt.get('spin_fill'):
    # spin_fill=<deg>,<deg>,...: the style turned round her head by each angle in turn, used the same way. For a hole that
    # both sides share (so mirroring has nothing to give). The turn is about the line from the middle of her head through
    # spin_to=x,y,z (a ponytail's tie, so the strands still run towards it) or straight up. Each turned point is put back
    # at the height above her head it had where it came from, since her head is not round.
    A0 = np.array([CX, 0.86, CZ]); B0 = np.array([float(v) for v in opt['spin_to'].split(',')]) if opt.get('spin_to') else A0 + np.array([0, 1.0, 0]); ax = (B0 - A0) / np.linalg.norm(B0 - A0)
    for deg in [float(v) for v in opt['spin_fill'].split(',')]:
        th = np.radians(deg); c_, s_ = np.cos(th), np.sin(th); Kx = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); Rm = np.eye(3) * c_ + s_ * Kx + (1 - c_) * np.outer(ax, ax)
        d0, _n0, _h0 = head_distance(P); Qs = (P - A0) @ Rm.T + A0; d1, n1, h1 = head_distance(Qs); onh = d0 < 0.03; Qs[onh] = h1[onh] + n1[onh] * d0[onh][:, None]
        add_fill(Qs, T.copy(), N @ Rm.T, 'spin fill %+.0f deg' % deg)
if opt.get('mirror_fill') or opt.get('spin_fill'): N = smooth_normals(P, T)
if opt.get('fuller'):
    # fuller=scale,degrees[,scale2,degrees2]: more layers of the same hair, each a little larger and turned a few degrees
    # about her head, so the strands of one layer fall in the gaps of the other. The strands themselves are untouched,
    # so the texture stays; the hair just gets denser and a little bigger
    v = [float(x) for x in opt['fuller'].split(',')]; c0 = np.array([0.002, 0.90, 0.012]); P1, T1, UV1 = P, T, UV; n1 = len(P1)
    for k in range(0, len(v), 2):
        sc, ang = v[k], np.radians(v[k + 1]); Q = P1 - c0; ang = ang * np.clip(Q[:, 0] / 0.02, -1, 1) if opt.get('fuller_back', '1') == '1' else ang      # each side turns away from her face, never over it
        ca, sa = np.cos(ang), np.sin(ang); Q = np.stack([Q[:, 0] * ca + Q[:, 2] * sa, Q[:, 1], -Q[:, 0] * sa + Q[:, 2] * ca], 1) * sc + c0
        T = np.concatenate([T, T1 + len(P)]); P = np.concatenate([P, Q]); UV = np.concatenate([UV, UV1])
    N = smooth_normals(P, T); print('fuller: %d layers, %d triangles' % (1 + len(v) // 2, len(T)))
if opt.get('wrap'):
    # wrap=degrees,...: a model with no hair at the back (two side curtains and a bare back of the head). Each side curtain
    # is copied and swung round her head by the given angle so it hangs down her back; only the part that ends up behind
    # her ears is kept, and a copy that would hang far off her back is drawn in toward it
    c0 = np.array([0.002, 0.0, 0.012]); P1, T1, UV1 = P, T, UV; g2w, blob2w, _a, _b = base_skeleton(); prw = g2w['meshes'][0]['primitives'][1]
    Pbw = acc(g2w, blob2w, prw['attributes']['POSITION']).astype(float); Nbw = acc(g2w, blob2w, prw['attributes']['NORMAL']).astype(float); tbw = cKDTree(Pbw); mx_off = float(opt.get('wrap_off', 0.014))
    for a_ in [float(x) for x in opt['wrap'].split(',')]:
        ang = np.radians(a_); Q = P1 - c0; ca, sa = np.cos(ang), np.sin(ang); Q = np.stack([Q[:, 0] * ca + Q[:, 2] * sa, Q[:, 1], -Q[:, 0] * sa + Q[:, 2] * ca], 1) + c0
        low = Q[:, 1] < 0.80; dq, kq = tbw.query(Q[low]); off = ((Q[low] - Pbw[kq]) * Nbw[kq]).sum(1); far = off > mx_off; mv = np.zeros(len(Q)); mv[np.nonzero(low)[0][far]] = (off[far] - mx_off) * 0.75
        Nq = np.zeros_like(Q); Nq[np.nonzero(low)[0]] = Nbw[kq]; Q = Q - Nq * mv[:, None]
        keep = (Q[T1][:, :, 2].max(1) < float(opt.get('wrap_behind', -0.005))) & (Q[T1][:, :, 1].max(1) < float(opt.get('wrap_top', 0.90)))
        T = np.concatenate([T, T1[keep] + len(P)]); P = np.concatenate([P, Q]); UV = np.concatenate([UV, UV1]); print('wrapped round by %g degrees: %d triangles added behind her' % (a_, int(keep.sum())))
    N = smooth_normals(P, T)
def head_side(P_):
    """for each point: how far outside her head it is (negative = inside), and the way out"""
    out_s, out_n = [], []
    for Pm, Tm in ((Pk, Tk), (Pf, Tf)):
        fn_ = np.cross(Pm[Tm[:, 1]] - Pm[Tm[:, 0]], Pm[Tm[:, 2]] - Pm[Tm[:, 0]]); fn_ /= np.maximum(np.linalg.norm(fn_, axis=1, keepdims=True), 1e-12); cen_ = Pm[Tm].mean(1)
        if ((cen_ - np.array([0.002, 0.865, 0.014])) * fn_).sum(1).mean() < 0: fn_ = -fn_
        for w in ((1 / 3, 1 / 3, 1 / 3), (.6, .2, .2), (.2, .6, .2), (.2, .2, .6)): out_s.append(Pm[Tm[:, 0]] * w[0] + Pm[Tm[:, 1]] * w[1] + Pm[Tm[:, 2]] * w[2]); out_n.append(fn_)
    S_, N_ = np.concatenate(out_s), np.concatenate(out_n); dd, kk = cKDTree(S_).query(P_); return ((P_ - S_[kk]) * N_[kk]).sum(1), N_[kk], dd
if opt.get('clear_front'):
    # a model that came fused to a mannequin: what is left of the mannequin after stripping sits where her own face,
    # throat and chest are. No hair belongs in the middle strip in front of her below the brows, so everything there
    # goes (a fringe above the brows stays, and so do lengths that hang in front of her shoulders), then anything buried
    # deep inside her head, then the loose scraps this leaves behind
    hw = float(opt['clear_front']); c = P[T].mean(1); n0 = len(T)
    face_zone = (np.abs(c[:, 0] - 0.002) < float(opt.get('face_half', 0.046))) & (c[:, 1] < float(opt.get('brow', 0.852))) & (c[:, 1] > 0.775) & (c[:, 2] > 0.02)
    chest_zone = (np.abs(c[:, 0] - 0.002) < hw) & (c[:, 1] <= 0.785) & (c[:, 2] > float(opt.get('front_z', -0.005)))
    sd, _n, dd_ = head_side(P); deep_in = (sd[T].max(1) < -float(opt.get('deep_in', 0.015))) & (dd_[T].max(1) < 0.05)
    if opt.get('forehead'):
        # under a fringe, the mannequin's own forehead is still there between the strands: smooth skin in a few large
        # triangles, where the fringe is ridged and fine. Above the brows, large triangles and anything lying on her skin go
        ar_ = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2
        fz = (np.abs(c[:, 0] - 0.002) < 0.064) & (c[:, 1] >= float(opt.get('brow', 0.852))) & (c[:, 1] < 0.905) & (c[:, 2] > 0.0)
        fh = fz & ((ar_ > float(opt['forehead']) * np.median(ar_)) | (sd[T].max(1) < 0.003)); print('mannequin forehead under the fringe: %d triangles' % int(fh.sum())); face_zone = face_zone | fh
    if opt.get('behind_fringe'):
        # under a fringe the mannequin's forehead is still there, showing between the strands. Whatever lies more than
        # this far behind the outermost hair around it (measured out from the middle of her head) is not fringe: it goes,
        # and her own forehead shows through the gaps instead
        rr = np.hypot(c[:, 0] - 0.002, c[:, 2] - 0.012); fz = (np.abs(c[:, 0] - 0.002) < 0.066) & (c[:, 1] >= float(opt.get('brow', 0.852)) - 0.004) & (c[:, 1] < 0.905) & (c[:, 2] > 0.0); idx = np.nonzero(fz)[0]
        if len(idx):
            tr_ = cKDTree(c[idx]); nb_ = tr_.query_ball_point(c[idx], 0.010); rout = np.array([np.percentile(rr[idx[n_]], 92) for n_ in nb_]); bh = np.zeros(len(T), bool); bh[idx] = rr[idx] < rout - float(opt['behind_fringe'])
            print('behind the fringe (mannequin forehead and hidden layers): %d triangles' % int(bh.sum())); face_zone = face_zone | bh
    T = T[~(face_zone | chest_zone | deep_in)]; pc = pieces(P, T); ids, cnt = np.unique(pc, return_counts=True); small = ids[cnt < int(opt.get('min_piece', 300))]; n1 = len(T); T = T[~np.isin(pc, small)]
    print('cleared from in front of her face, throat and chest: %d triangles; buried in her head: %d; loose scraps after that: %d pieces, %d triangles; hair left: %d' % (int((face_zone | chest_zone).sum()), int((deep_in & ~(face_zone | chest_zone)).sum()), len(small), n1 - len(T), len(T)))
if opt.get('front_len'):
    # front_len=<height>: in front of her, the hair ends at this height. (Thin leftovers of front lengths below her
    # shoulders read as straps lying on her cardigan.)
    cF = P[T].mean(1); cutF = (cF[:, 2] > float(opt.get('front_len_z', 0.0))) & (cF[:, 1] < float(opt['front_len'])); T = T[~cutF]; print('front lengths ended at %s: %d triangles removed' % (opt['front_len'], int(cutF.sum())))
if opt.get('body_cut'):
    # the mannequin's chest was flatter than hers, so lengths that hung down its front end up inside her bust. Pushing
    # them out flattens them into ribbons on her skin; anything deeper inside her than this is cut off instead, so the
    # length ends where it meets her
    g2x, blob2x, _a, _b = base_skeleton(); prx = g2x['meshes'][0]['primitives'][1]; Pbx = acc(g2x, blob2x, prx['attributes']['POSITION']).astype(float); Nbx = acc(g2x, blob2x, prx['attributes']['NORMAL']).astype(float)
    dbx, kbx = cKDTree(Pbx).query(P); sidex = ((P - Pbx[kbx]) * Nbx[kbx]).sum(1)
    if opt.get('over') and opt.get('body_cut_over', '1') == '1':
        # ...measured from her cardigan where it covers her: lengths buried in the cardigan flatten into panels on it just the same
        tbx = cKDTree(Pbx); thx = np.zeros(len(Pbx))
        for path in opt['over'].split(','):
            gq, bq = load(path)
            for prq in gq['meshes'][0]['primitives']:
                Q = acc(gq, bq, prq['attributes']['POSITION']).astype(float); dq, kq = tbx.query(Q); outq = ((Q - Pbx[kq]) * Nbx[kq]).sum(1); okq = (dq < 0.04) & (outq > 0); np.maximum.at(thx, kq[okq], np.minimum(outq[okq], float(opt.get('over_max', 0.018))))
        sidex = sidex - np.array([thx[i].max() for i in tbx.query_ball_point(Pbx, 0.012)])[kbx]
    frontx = (P[:, 2] > 0) | ((Nbx[kbx][:, 1] > float(opt.get('body_cut_up', 0.45))) if opt.get('body_cut_top') == '1' else False)      # body_cut_top=1: the tops of her shoulders count as front too. Lengths that hang straight down through her shoulders (hers are wider than the head-only model allowed for) were pushed out into flat panels lying on them
    sidex = sidex; deepx = (sidex < -np.where(frontx, float(opt['body_cut']), float(opt.get('body_cut_back', opt['body_cut'])))) & (dbx < 0.06) & (P[:, 1] < 0.80)      # body_cut_back: a different depth behind her, where shallow lengths push out cleanly
    cut = deepx[T].sum(1) >= 2; T = T[~cut]; print('cut off inside her body: %d triangles; hair left: %d' % (int(cut.sum()), len(T)))
if opt.get('shred'):
    # strands that lay on the mannequin's chest were fused to it, and come away in shreds. A shred is all edge and no
    # body: where the open edges around a triangle outnumber the given share of the triangles around it, it goes
    n0 = len(T); key = np.round(P / 2e-5).astype(np.int64); _, inv_ = np.unique(key, axis=0, return_inverse=True); inv_ = inv_.reshape(-1); M_ = int(inv_.max()) + 1
    for rnd in range(int(opt.get('shred_rounds', 2))):
        Tw_ = inv_[T]; e = np.stack([Tw_[:, [0, 1]], Tw_[:, [1, 2]], Tw_[:, [2, 0]]], 1); e.sort(axis=2); code = e[:, :, 0].astype(np.int64) * M_ + e[:, :, 1]
        u_, ix, cn = np.unique(code.reshape(-1), return_inverse=True, return_counts=True); free = (cn[ix].reshape(-1, 3) == 1); c = P[T].mean(1)
        corners = P[T]; mids = np.concatenate([(corners[:, a] + corners[:, b])[free[:, k]] / 2 for k, (a, b) in enumerate(((0, 1), (1, 2), (2, 0)))])
        if not len(mids): break
        R_ = float(opt.get('shred_r', 0.008)); nb = cKDTree(mids).query_ball_point(c, R_, return_length=True); nt = cKDTree(c).query_ball_point(c, R_, return_length=True)
        bad = (nb / np.maximum(nt, 1) > float(opt['shred'])) & (c[:, 1] < float(opt.get('shred_below', 0.80)))
        if not bad.any(): break
        T = T[~bad]
    print('shreds removed: %d triangles; hair left: %d' % (n0 - len(T), len(T)))
if opt.get('teeth'):
    # cutting a mannequin out leaves a ragged edge: triangles hanging on by one side only. They are trimmed, round after
    # round, until the edge is clean, and any scrap that comes loose goes with them
    n0 = len(T); key = np.round(P / 2e-5).astype(np.int64); _, inv_ = np.unique(key, axis=0, return_inverse=True); inv_ = inv_.reshape(-1); M_ = int(inv_.max()) + 1
    for rnd in range(int(opt['teeth'])):
        Tw_ = inv_[T]; e = np.stack([Tw_[:, [0, 1]], Tw_[:, [1, 2]], Tw_[:, [2, 0]]], 1); e.sort(axis=2); code = e[:, :, 0].astype(np.int64) * M_ + e[:, :, 1]
        u_, ix, cn = np.unique(code.reshape(-1), return_inverse=True, return_counts=True); free = (cn[ix].reshape(-1, 3) == 1).sum(1); bad = free >= 2
        if not bad.any(): break
        T = T[~bad]
    pc = pieces(P, T); ids, cnt = np.unique(pc, return_counts=True); small = ids[cnt < int(opt.get('min_piece', 300))]; n1 = len(T); T = T[~np.isin(pc, small)]
    print('ragged edge trimmed: %d triangles in %d rounds; scraps that came loose: %d pieces, %d triangles; hair left: %d' % (n0 - n1, rnd + 1, len(small), n1 - len(T), len(T)))
    # and nothing may float: a piece that no longer reaches up to her head was the lower end of a length that has been cut
    pc = pieces(P, T); ty = P[T][:, :, 1].max(1); ids, invp = np.unique(pc, return_inverse=True); top_ = np.full(len(ids), -9.0); np.maximum.at(top_, invp, ty); fl = top_[invp] < float(opt.get('float_below', 0.79))
    if fl.any(): print('floating ends removed: %d pieces, %d triangles' % (len(np.unique(invp[fl])), int(fl.sum()))); T = T[~fl]
if opt.get('lift'):
    # her forehead is fuller than the head the hair was modelled on, so hair at the front ends up inside her head. It is
    # brought out to lie on it; the deeper a point was, the further out it goes, so layered strands keep their order
    for rnd in range(2):
        sd, nrm_, dd_ = head_side(P); ins = (sd < 0.0025) & (dd_ < 0.03) & (P[:, 1] > 0.79)
        if not ins.any(): break
        P[ins] += nrm_[ins] * ((0.0025 + float(opt['lift']) * np.maximum(-sd[ins], 0)) - sd[ins])[:, None]
        print('  lifted out of her head: %d points, deepest was %.1f mm (round %d)' % (int(ins.sum()), -sd[ins].min() * 1000, rnd))
    N = smooth_normals(P, T)
if opt.get('hairline'):
    # hairline=<y>: a cap whose front edge comes too far down her forehead is trimmed to this height: triangles lying on
    # her head, in front and between her temples, below it are removed. (Twin puffs: the model's scalp plate, painted
    # as hair so her hairline is filled in, reached her brows.)
    sdh, _nh, ddh = head_side(P); ch = P[T].mean(1); trimH = (ch[:, 1] < float(opt['hairline'])) & (ch[:, 2] > 0.02) & (np.abs(ch[:, 0] - 0.002) < 0.05) & (ddh[T].min(1) < 0.008) & (ch[:, 1] > 0.80)
    T = T[~trimH]; print('front edge trimmed to her hairline at y %.3f: %d triangles' % (float(opt['hairline']), int(trimH.sum())))
if opt.get('clear_body'):
    # hair that hangs below her jaw is moved out of her body, point by point, to a few millimetres off her skin
    g2c, blob2c, _a, _b = base_skeleton(); prc = g2c['meshes'][0]['primitives'][1]; Pbc = acc(g2c, blob2c, prc['attributes']['POSITION']).astype(float); Nbc = acc(g2c, blob2c, prc['attributes']['NORMAL']).astype(float); btc = cKDTree(Pbc)
    need = np.full(len(Pbc), float(opt.get('body_gap', 0.004)))
    if opt.get('over'):
        # clothes she wears over her shoulders are thicker than her skin: long hair fitted to her bare body ends up inside
        # them and shows through in jagged bits. Each given piece (a .glb in her model space) raises the clearance where it
        # covers her, to its own thickness there
        thick = np.zeros(len(Pbc))
        for path in opt['over'].split(','):
            gq, bq = load(path)
            for prq in gq['meshes'][0]['primitives']:
                Q = acc(gq, bq, prq['attributes']['POSITION']).astype(float); dq, kq = btc.query(Q); outq = ((Q - Pbc[kq]) * Nbc[kq]).sum(1); okq = (dq < 0.04) & (outq > 0); np.maximum.at(thick, kq[okq], np.minimum(outq[okq], float(opt.get('over_max', 0.018))))
        thick = np.array([thick[i].max() for i in btc.query_ball_point(Pbc, 0.012)]); need = need + thick
        print('  clothes over her shoulders: up to %.0f mm thick, %.0f mm on average where they cover her' % (thick.max() * 1000, thick[thick > 0].mean() * 1000))
    if opt.get('low_gap'):
        # her idle stance arches her lower back out through long hair that was fitted to her standing straight: below her
        # shoulder blades, behind her, the hair is held this much further off
        lowb = np.clip((0.74 - Pbc[:, 1]) / 0.06, 0, 1) * (Nbc[:, 2] < -0.2); need = need + float(opt['low_gap']) * lowb * lowb * (3 - 2 * lowb)
    def collide(tag):
        for rnd in range(3):
            lowc = np.nonzero(P[:, 1] < 0.80)[0]; dbc, kbc = btc.query(P[lowc]); sidec = ((P[lowc] - Pbc[kbc]) * Nbc[kbc]).sum(1); ins = (sidec < need[kbc]) & (dbc < 0.05)
            if not ins.any(): break
            P[lowc[ins]] += Nbc[kbc[ins]] * (need[kbc[ins]] - sidec[ins])[:, None]; print('  out of her body%s: %d points moved (round %d)' % (tag, int(ins.sum()), rnd))
    P0c = P.copy(); collide('')
    if opt.get('over'):
        # the push stops dead at the top edge of her collar, which would leave a shelf across the hair at her nape: the
        # movement is spread along the hair (each point takes the average of its neighbours' movement, many times over),
        # then the clearance is enforced once more
        key = np.round(P0c / 2e-5).astype(np.int64); _, invc = np.unique(key, axis=0, return_inverse=True); invc = invc.reshape(-1); Mv = int(invc.max()) + 1
        Dv = np.zeros((Mv, 3)); cntv = np.zeros(Mv); np.add.at(Dv, invc, P - P0c); np.add.at(cntv, invc, 1); Dv /= cntv[:, None]
        e = np.concatenate([invc[T[:, [0, 1]]], invc[T[:, [1, 2]]], invc[T[:, [2, 0]]]]); deg = np.zeros(Mv); np.add.at(deg, e[:, 0], 1); np.add.at(deg, e[:, 1], 1)
        for it in range(int(opt.get('spread', 25))):
            acc_ = np.zeros((Mv, 3)); np.add.at(acc_, e[:, 0], Dv[e[:, 1]]); np.add.at(acc_, e[:, 1], Dv[e[:, 0]]); Dv = 0.5 * Dv + 0.5 * acc_ / np.maximum(deg, 1)[:, None]
        P[:] = P0c + Dv[invc]; collide(' (after spreading)')
    N = smooth_normals(P, T)
if opt.get('straighten'):
    # a ponytail that hangs off to one side is brought to the middle of her back: the part of the hair that hangs clear
    # of her head is slid sideways, height by height, until its centre line is the middle of her body; then shortened
    dsk, _ = cKDTree(np.concatenate([Pk, Pf])).query(P); wt = np.clip((dsk - 0.012) / 0.02, 0, 1); wt = wt * wt * (3 - 2 * wt); wt[P[:, 2] > 0.0] = 0
    c = P[T].mean(1); a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); wtri = wt[T].mean(1)
    bands = np.arange(P[:, 1].min() + 0.006, 0.955, 0.012); cx = np.full(len(bands), np.nan)
    for i, yb in enumerate(bands):
        m = (np.abs(c[:, 1] - yb) < 0.012) & (wtri > 0.6)
        if a[m].sum() > 0: cx[i] = (a[m] * c[m, 0]).sum() / a[m].sum()
    okc = ~np.isnan(cx); cx = np.interp(bands, bands[okc], cx[okc]); cxs = np.convolve(np.concatenate([cx[:1], cx, cx[-1:]]), [0.25, 0.5, 0.25], 'valid')
    print('ponytail centre line before (x by height, top to bottom):', ' '.join('%+.3f' % v for v in cxs[::-3]))
    P[:, 0] -= (np.interp(P[:, 1], bands, cxs) - 0.002) * wt
    # slimmer: the hanging part keeps `tail_thick` of its width and depth about its own centre line (the model's tail is
    # as thick as her waist), easing in below the tie
    kt = float(opt.get('tail_thick', 1.0))
    if kt != 1.0:
        c = P[T].mean(1); cz = np.full(len(bands), np.nan)
        for i, yb in enumerate(bands):
            m = (np.abs(c[:, 1] - yb) < 0.012) & (wtri > 0.6)
            if a[m].sum() > 0: cz[i] = (a[m] * c[m, 2]).sum() / a[m].sum()
        okz = ~np.isnan(cz); cz = np.interp(bands, bands[okz], cz[okz]); czs = np.convolve(np.concatenate([cz[:1], cz, cz[-1:]]), [0.25, 0.5, 0.25], 'valid')
        ease = np.clip((float(opt.get('knot_y', 0.90)) + 0.02 - P[:, 1]) / 0.06, 0, 1) * wt; f = 1 - (1 - kt) * ease
        P[:, 0] = 0.002 + (P[:, 0] - 0.002) * f; zc = np.interp(P[:, 1], bands, czs); P[:, 2] = zc + (P[:, 2] - zc) * f
    yk = float(opt.get('knot_y', 0.90)); kl = float(opt.get('tail_len', 1.0)); below = P[:, 1] < yk; P[below, 1] = yk - (yk - P[below, 1]) * (1 - (1 - kl) * wt[below])
    # and it lies on her back instead of cutting through it: height by height, the hanging part moves back by as much as
    # its deepest point was inside her body, plus a few millimetres
    g2b, blob2b, _n, _j = base_skeleton(); prb = g2b['meshes'][0]['primitives'][1]; Pbody = acc(g2b, blob2b, prb['attributes']['POSITION']).astype(float); Nbody = acc(g2b, blob2b, prb['attributes']['NORMAL']).astype(float); bt = cKDTree(Pbody)
    for rnd in range(3):
        tail = wt > 0.5; db, kb = bt.query(P[tail]); side = ((P[tail] - Pbody[kb]) * Nbody[kb]).sum(1); pen = np.where((side < 0.004) & (db < 0.035), 0.004 - side, 0.0)
        yb2 = np.arange(P[tail, 1].min(), 0.86, 0.015); need = np.array([pen[np.abs(P[tail, 1] - y) < 0.015].max() if (np.abs(P[tail, 1] - y) < 0.015).any() else 0 for y in yb2])
        need = np.convolve(np.concatenate([need[:1], need, need[-1:]]), [0.25, 0.5, 0.25], 'valid'); need = np.maximum(need, np.convolve(np.concatenate([need[:1], need, need[-1:]]), [1 / 3] * 3, 'valid'))
        if need.max() < 0.0005: break
        P[:, 2] -= np.interp(P[:, 1], yb2, need) * wt * np.clip((0.875 - P[:, 1]) / 0.04, 0, 1)
        print('  moved back by up to %.1f mm (round %d)' % (need.max() * 1000, rnd))
    N = smooth_normals(P, T); c = P[T].mean(1); m = (wt[T].mean(1) > 0.6); print('ponytail after: hangs to y %.3f, centre x %+.3f, width %.3f' % (P[wt > 0.6, 1].min(), (a[m] * c[m, 0]).sum() / a[m].sum(), np.ptp(P[wt > 0.6, 0])))
if SEC:
    g2, blob2, names, jpos = base_skeleton(); pr1 = g2['meshes'][0]['primitives'][1]; Pb = acc(g2, blob2, pr1['attributes']['POSITION']).astype(float); Tb = acc(g2, blob2, pr1['indices'])[:, 0].astype(int).reshape(-1, 3)
    Hs, Fs, Ks, Bs = samples(P, T, 2), samples(Pf, Tf, 2), samples(Pk, Tk, 4), samples(Pb, Tb, 3); SZ = 760; sc = 2600
    def panel(ax, ay, slab_ax, slab_v, title, x0, y0, w=0.004):
        im = np.full((SZ, SZ, 3), 26, np.uint8)
        for k in range(-20, 60):
            v = k * 0.02; px = int((v - x0) * sc); py = int(SZ - 1 - (v - y0) * sc)
            if 0 <= px < SZ: cv2.line(im, (px, 0), (px, SZ), (44, 44, 44), 1); cv2.putText(im, '%.2f' % v, (px + 2, SZ - 4), cv2.FONT_HERSHEY_SIMPLEX, .33, (120, 120, 120), 1)
            if 0 <= py < SZ: cv2.line(im, (0, py), (SZ, py), (44, 44, 44), 1); cv2.putText(im, '%.2f' % v, (2, py - 2), cv2.FONT_HERSHEY_SIMPLEX, .33, (120, 120, 120), 1)
        for D, col in ((Bs, (110, 110, 110)), (Ks, (60, 150, 255)), (Fs, (90, 255, 90)), (Hs, (255, 255, 255))):
            q = D[np.abs(D[:, slab_ax] - slab_v) < w]; u = ((q[:, ax] - x0) * sc).astype(int); v = (SZ - 1 - (q[:, ay] - y0) * sc).astype(int); ok = (u >= 0) & (u < SZ) & (v >= 0) & (v < SZ); im[v[ok], u[ok]] = col
        cv2.putText(im, title, (8, 18), cv2.FONT_HERSHEY_SIMPLEX, .5, (255, 255, 255), 1, cv2.LINE_AA); return im
    a = panel(2, 1, 0, 0.002, 'side cut through the middle (front = right)', -0.15, 0.70)
    b = panel(0, 1, 2, 0.014, 'front cut through the ears', -0.146, 0.70)
    c = panel(0, 2, 1, 0.875, 'from above at forehead height (front = up)', -0.146, -0.16, 0.003)
    e = panel(0, 2, 1, 0.83, 'from above at eye height', -0.146, -0.16, 0.003)
    cv2.imwrite(SEC, np.vstack([np.hstack([a, b]), np.hstack([c, e])]), [cv2.IMWRITE_JPEG_QUALITY, 88]); print('sections ->', SEC)
# how the head sits in it: head points (face + skull) outside the hair's outer hull are fine; what matters is hair cutting
# through the face, and scalp left bare. Reported, not enforced.
if opt.get('hug_side'):
    # hug_side=<mm on her left>,<mm on her right>: a style whose opening for her face is wider than her face leaves a gap
    # beside her cheek that shows the inside of the hair (Amber circled the big afro's, by her left cheek, Dec 16: measured
    # 13 to 15 mm on her left against 6 to 7 on her right). The hair beside her face, in front of her ears, is drawn in
    # towards her cheek by this much at the opening's edge, easing to nothing 4 cm further out and at her jaw and brow.
    vH = [float(v) / 1000 for v in opt['hug_side'].split(',')]; sx = P[:, 0] - 0.002; amt = np.where(sx > 0, vH[0], vH[1] if len(vH) > 1 else vH[0])
    wH_ = np.clip((0.100 - np.abs(sx)) / 0.040, 0, 1) * np.clip((np.abs(sx) - 0.030) / 0.012, 0, 1) * np.clip((P[:, 1] - 0.775) / 0.02, 0, 1) * np.clip((0.895 - P[:, 1]) / 0.02, 0, 1) * np.clip((P[:, 2] + 0.005) / 0.025, 0, 1)
    wH_ = wH_ * wH_ * (3 - 2 * wH_); P[:, 0] -= np.sign(sx) * amt * wH_; print('drawn in beside her face: %d points, up to %.1f mm' % (int((wH_ > 0.05).sum()), (amt * wH_).max() * 1000))
if opt.get('pose_fix'):
    # pose_fix=<file>[,<file>]: long hair fitted to her rest pose covers her back there, but in her idle stance her
    # cardigan's shoulder blades and the small of her back come out through it: holes down the back in the game that are
    # not there in the rest pose (Amber marked them, Dec 16). slts_hair_posefit.py measures, on the game's own posed
    # model, how far each point of a built piece falls short of clearing her skin and cardigan in that stance. Here the
    # hair behind her is moved out by that much, along her skin's own direction there. Each point takes the largest
    # shortfall measured near it, fading over a couple of centimetres, so the hair moves as a sheet and not in dents.
    # Only behind her and between her arms: beside her arms a 'shortfall' is just hair hanging past a sleeve.
    # A second file is measured on the piece built with the first, and so on: they are applied in order.
    # (Points up past her nape are candidates too: stopping at y 0.81 left a shelf across the hair there.)
    g2p, blob2p, _a, _b = base_skeleton(); prp = g2p['meshes'][0]['primitives'][1]; Pbp = acc(g2p, blob2p, prp['attributes']['POSITION']).astype(float); Nbp = acc(g2p, blob2p, prp['attributes']['NORMAL']).astype(float); bpt = cKDTree(Pbp); SIGP = float(opt.get('pose_sigma', 0.014))
    for fpath in opt['pose_fix'].split(','):
        zf = np.load(fpath); Rf, df = zf['rest'].astype(float), zf['deficit'].astype(float); okf = Rf[:, 2] < 0.0; Rf, df = Rf[okf], df[okf]; ftr = cKDTree(Rf)
        cand = np.nonzero((P[:, 1] < 0.87) & (P[:, 2] < 0.005))[0]; _d, kb_ = bpt.query(P[cand]); nb_ = Nbp[kb_]; wside = np.clip((0.110 - np.abs(P[cand, 0] - 0.002)) / 0.015, 0, 1) * np.clip((-nb_[:, 2] - 0.15) / 0.25, 0, 1)
        mv = np.zeros(len(cand))
        for i_, nbr in enumerate(ftr.query_ball_point(P[cand], 2.5 * SIGP)):
            if nbr and wside[i_] > 0: mv[i_] = (df[nbr] * np.exp(-((Rf[nbr] - P[cand[i_]]) ** 2).sum(1) / (2 * SIGP * SIGP))).max() * wside[i_]
        P[cand] += nb_ * mv[:, None]; print('pose fix %s: %d points behind her moved out, median %.1f mm, most %.1f mm' % (fpath.split('/')[-1], int((mv > 0.0005).sum()), np.median(mv[mv > 0.0005]) * 1000 if (mv > 0.0005).any() else 0, mv.max() * 1000))
    N = smooth_normals(P, T)
ht = cKDTree(samples(P, T, 2)); dk, _ = ht.query(Pk[Pk[:, 1] > 0.875]); print('scalp above the forehead line: nearest hair, median %.1f mm, 90%% within %.1f mm, worst %.1f mm' % (np.median(dk) * 1000, np.percentile(dk, 90) * 1000, dk.max() * 1000))
if opt.get('drop_pale'):
    # some models carry a pale inner wall (the inside of a hollow wig); it would show as a cream rim round her face
    mat0 = g['materials'][0]; img0, _ = image_bytes(g, blob, mat0['pbrMetallicRoughness']['baseColorTexture']['index']); im0 = cv2.resize(cv2.imdecode(np.frombuffer(img0, np.uint8), cv2.IMREAD_COLOR), (2048, 2048), interpolation=cv2.INTER_AREA)
    c = tex_sample(im0, UV[T].mean(1)).astype(np.uint8); hsv = cv2.cvtColor(c[None], cv2.COLOR_BGR2HSV)[0]; pale = (hsv[:, 2] > float(opt['drop_pale']))
    print('pale inner-wall triangles dropped: %d of %d' % (int(pale.sum()), len(T))); T = T[~pale]
if opt.get('drop_uv'):
    # a model's inner wall (the inside of a hollow wig) sits in its own block of the texture: u0,v0,u1,v1
    u0, v0, u1, v1 = [float(x) for x in opt['drop_uv'].split(',')]; uvc = UV[T].mean(1); inner = (uvc[:, 0] > u0) & (uvc[:, 0] < u1) & (uvc[:, 1] > v0) & (uvc[:, 1] < v1)
    print('inner-wall triangles dropped: %d of %d' % (int(inner.sum()), len(T))); T = T[~inner]
g2, blob2, names, jpos = base_skeleton(); pr1_ = g2['meshes'][0]['primitives'][1]; Pb_ = acc(g2, blob2, pr1_['attributes']['POSITION']).astype(float); Nb_ = acc(g2, blob2, pr1_['attributes']['NORMAL']).astype(float)
lowh = P[:, 1] < 0.77
if lowh.any():
    db, kb = cKDTree(Pb_).query(P[lowh]); side = ((P[lowh] - Pb_[kb]) * Nb_[kb]).sum(1); inside = (side < 0) & (db < 0.03)
    print('hair below the jaw: %d points, %d inside her body (%.1f%%), deepest %.1f mm' % (int(lowh.sum()), int(inside.sum()), 100 * inside.mean(), (-side[inside]).max() * 1000 if inside.any() else 0))
if OUT == 'preview': sys.exit(0)
# ---------------- write the piece
g2, blob2, names, jpos = base_skeleton(); J = {n.split(':')[-1]: i for i, n in enumerate(names)}
n = len(P); D = np.zeros((n, len(names)))
y = P[:, 1]; jaw, sh, mid = 0.79, 0.745, 0.66          # jaw line, shoulder line, middle of the back
wH = np.clip((y - sh) / (jaw - sh), 0, 1); wH = wH * wH * (3 - 2 * wH)                 # head above the jaw, fading out by the shoulders
if opt.get('long_front') != '1': wH[P[:, 2] > 0.02] = 1.0                                                                # anything in front of her ears hangs from her hairline: head only
if opt.get('tail_from'):
    # a ponytail: hair that hangs clear of the head behind her follows the head only close to the tie; further down the
    # tail it follows her upper back, so it stays down her back when she nods instead of swinging up with her head
    tie = np.array([float(v) for v in opt['tail_from'].split(',')]); r0, r1 = float(opt.get('tail_r0', 0.035)), float(opt.get('tail_r1', 0.10))
    dh, _, _ = head_distance(P); clear = np.clip((dh - 0.012) / 0.02, 0, 1); clear = clear * clear * (3 - 2 * clear); clear[P[:, 2] > 0.0] = 0
    dist_tie = np.linalg.norm(P - tie, axis=1); along = np.clip((dist_tie - r0) / (r1 - r0), 0, 1); along = along * along * (3 - 2 * along)
    wH = wH * (1 - clear) + clear * np.minimum(wH, 1 - along)
    # between the tie and her back the tail follows her neck, which turns about half as far as her head: when she bows
    # her head the tail neither swings up stiffly with it nor stays behind in the air
    n0, n1 = float(opt.get('tail_n0', 0.12)), float(opt.get('tail_n1', 0.30)); past = np.clip((dist_tie - n0) / (n1 - n0), 0, 1); past = past * past * (3 - 2 * past)
    tail_neck = clear * along * (1 - past)
wS2 = (1 - wH) * np.clip((y - mid) / (0.80 - mid), 0.35, 1); wS1 = (1 - wH) - wS2    # upper back, sharing with the mid back lower down
wS0 = np.zeros(n)
if opt.get('tail_from'):
    # the free tail leans on the lower back more than the shoulders, so it stays closer to hanging straight when she bends forward
    low = clear * float(opt.get('tail_low', 0.5)); wS0 = (wS2 + wS1) * low * 0.5; wS1 = wS1 * (1 - low * 0.5) + wS2 * low * 0.5; wS2 = wS2 * (1 - low)
neck = np.clip(1 - np.abs(y - (jaw + sh) / 2) / ((jaw - sh) * 0.9), 0, 1) * 0.35 * (P[:, 2] > -0.03)     # a share for the neck where head and back meet, for hair lying on it
D[:, J['Head']] = wH * (1 - neck); D[:, J['Neck']] = neck * (wH + wS2 * 0.5); D[:, J['Spine2']] = wS2 * (1 - neck * 0.5); D[:, J['Spine1']] = wS1; D[:, J['Spine']] = wS0
if opt.get('tail_from'):
    back_share = D[:, J['Spine2']] + D[:, J['Spine1']] + D[:, J['Spine']]; take = np.minimum(tail_neck, 1.0) * (back_share > 0)
    for jn in ('Spine2', 'Spine1', 'Spine'): D[:, J[jn]] *= (1 - take)
    D[:, J['Neck']] += back_share * take
if opt.get('drape') == '1':
    # long hair worn down: blending the head straight into the back by height makes the lengths behind her neck cave in
    # when she bows her head (they sink into her neck and collar and show as a torn band). Instead the hair follows
    # whatever it lies on: each point below her ears takes the bone weights of her own skin nearest to it (neck, upper
    # back, shoulders), so it moves with the surface under it. Arms are left out, or lengths near them would swing with them
    prd = g2['meshes'][0]['primitives'][1]; Pbd = acc(g2, blob2, prd['attributes']['POSITION']).astype(float); Dbd = dense_weights(acc(g2, blob2, prd['attributes']['JOINTS_0']).astype(int), acc(g2, blob2, prd['attributes']['WEIGHTS_0']).astype(float), len(names))
    lowk = d['Pk'][:, 1] < 0.84; Pcl = np.concatenate([Pbd, d['Pk'][lowk].astype(float)]); Dcl = np.concatenate([Dbd, dense_weights(d['Jk'].astype(int), d['Wk'].astype(float), len(names))[lowk]])
    arms = [i for nm, i in J.items() if 'Arm' in nm or 'Hand' in nm]; Dcl[:, arms] = 0; lost = Dcl.sum(1) < 0.25; Dcl[lost] = 0; Dcl[lost, J['Spine2']] = 1; Dcl /= Dcl.sum(1, keepdims=True)
    dk_, kk_ = cKDTree(Pcl).query(P, k=8); wk_ = 1.0 / (dk_ + 0.006) ** 2; Dbody = (Dcl[kk_] * wk_[:, :, None]).sum(1) / wk_.sum(1)[:, None]
    if opt.get('over') and opt.get('drape_over') == '1':
        # drape_over=1: behind her, where the hair lies on her cardigan, it follows the CARDIGAN and not the skin under
        # it. The cardigan's back is carried partly by her shoulders and upper arms; in her idle stance it moves out
        # through hair that only follows her spine: holes down the back in the game that are not there in the rest pose
        # (Amber marked them, Dec 16; rest-pose coverage was whole). With the cardigan's own weights the hair moves with
        # it in every stance, and the clearance set in the rest pose holds. Only behind her and between her arms: lengths
        # beside her arms or over her chest must not swing with her arms.
        Qs_, Ds_ = [], []
        for path in opt['over'].split(','):
            gq, bq = load(path); jn = [gq['nodes'][j]['name'] for j in gq['skins'][0]['joints']]; remap = np.array([J.get(nm, J.get(nm.split(':')[-1], -1)) for nm in jn])      # (the cardigan's bones are named 'mixamorig:Spine2'; here they are plain 'Spine2')
            for prq in gq['meshes'][0]['primitives']:
                Qp = acc(gq, bq, prq['attributes']['POSITION']).astype(float); Jq = acc(gq, bq, prq['attributes']['JOINTS_0']).astype(int); Wq = acc(gq, bq, prq['attributes']['WEIGHTS_0']).astype(float); Dq = np.zeros((len(Qp), len(names)))
                for c_ in range(4): ix = remap[Jq[:, c_]]; okj = ix >= 0; np.add.at(Dq, (np.nonzero(okj)[0], ix[okj]), Wq[okj, c_])
                Dq /= np.maximum(Dq.sum(1, keepdims=True), 1e-9); Qs_.append(Qp); Ds_.append(Dq)
        Qc_, Dc_ = np.concatenate(Qs_), np.concatenate(Ds_); dq_, kq_ = cKDTree(Qc_).query(P, k=4); wq_ = 1.0 / (dq_ + 0.004) ** 2; Dcard = (Dc_[kq_] * wq_[:, :, None]).sum(1) / wq_.sum(1)[:, None]
        Nbd = acc(g2, blob2, prd['attributes']['NORMAL']).astype(float); _dn, kn_ = cKDTree(Pbd).query(P); wb = np.clip((float(opt.get('drape_over_x', 0.135)) - np.abs(P[:, 0] - 0.002)) / 0.02, 0, 1) * np.clip((-Nbd[kn_][:, 2] - 0.1) / 0.25, 0, 1) * np.clip((float(opt.get('drape_over_near', 0.045)) - dq_[:, 0]) / 0.02, 0, 1) * (P[:, 2] < 0.0)      # lying on it: within 2.5 cm, fading out by 4.5 (hair that only hangs above her shoulders must not swing with her arms)
        wb = wb * wb * (3 - 2 * wb); wb[Dcard.sum(1) < 0.5] = 0; Dcard /= np.maximum(Dcard.sum(1, keepdims=True), 1e-9)      # (a cardigan point carried by a bone this piece does not know: leave that hair on her skin's weights)
        Dbody = Dbody * (1 - wb[:, None]) + Dcard * wb[:, None]; print('  over her cardigan: %d points behind her follow the cardigan (arms %.0f%%, shoulders %.0f%% of their weight)' % (int((wb > 0.5).sum()), 100 * Dbody[wb > 0.5][:, arms].sum(1).mean() if (wb > 0.5).any() else 0, 100 * Dbody[wb > 0.5][:, [J['LeftShoulder'], J['RightShoulder']]].sum(1).mean() if (wb > 0.5).any() else 0))
    t0, t1 = float(opt.get('drape_low', 0.79)), float(opt.get('drape_top', 0.83)); wHd = np.clip((y - t0) / (t1 - t0), 0, 1); wHd = wHd * wHd * (3 - 2 * wHd)
    D = Dbody * (1 - wHd)[:, None]; D[:, J['Head']] += wHd
    key = np.round(P / 2e-5).astype(np.int64); _, invd = np.unique(key, axis=0, return_inverse=True); invd = invd.reshape(-1); Mv = int(invd.max()) + 1
    Dv = np.zeros((Mv, D.shape[1])); cv_ = np.zeros(Mv); np.add.at(Dv, invd, D); np.add.at(cv_, invd, 1); Dv /= cv_[:, None]
    e = np.concatenate([invd[T[:, [0, 1]]], invd[T[:, [1, 2]]], invd[T[:, [2, 0]]]]); deg = np.zeros(Mv); np.add.at(deg, e[:, 0], 1); np.add.at(deg, e[:, 1], 1)
    for it in range(int(opt.get('drape_smooth', 12))):
        acc_ = np.zeros_like(Dv); np.add.at(acc_, e[:, 0], Dv[e[:, 1]]); np.add.at(acc_, e[:, 1], Dv[e[:, 0]]); Dv = np.where(deg[:, None] > 0, 0.5 * Dv + 0.5 * acc_ / np.maximum(deg, 1)[:, None], Dv)
    D = Dv[invd]; print('draped: below her ears the hair follows the skin under it (%s)' % ', '.join('%s %.0f%%' % (nm, 100 * D[:, J[nm]].mean()) for nm in ('Head', 'Neck', 'Spine2', 'Spine1', 'LeftShoulder', 'RightShoulder')))
D /= D.sum(1, keepdims=True); Jt = np.argsort(-D, 1)[:, :4]; Wt = np.take_along_axis(D, Jt, 1)
mat = g['materials'][0]; pbr = mat.get('pbrMetallicRoughness', {})
img, _ = image_bytes(g, blob, pbr['baseColorTexture']['index']); im = cv2.imdecode(np.frombuffer(img, np.uint8), cv2.IMREAD_COLOR); print('colour picture', im.shape, '->', TEX)
im = cv2.resize(im, (TEX, TEX), interpolation=cv2.INTER_AREA)
if opt.get('cap_bright'):
    # pale paint (the inside of a hollow wig) is brought down to the hair's own darkness, so no cream rim shows round her face
    capv = float(opt['cap_bright']); hsv_ = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32); hot = hsv_[..., 2] > capv
    hue = float(np.median(hsv_[..., 0][~hot])); sat = float(np.median(hsv_[..., 1][~hot]))
    hsv_[..., 2] = np.where(hot, capv + (hsv_[..., 2] - capv) * 0.12, hsv_[..., 2]); hsv_[..., 0] = np.where(hot, hue, hsv_[..., 0]); hsv_[..., 1] = np.where(hot, sat, hsv_[..., 1])
    im = cv2.cvtColor(np.clip(hsv_, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR); print('pale texels toned down: %.1f%% of the picture' % (100 * hot.mean()))
if opt.get('lace'):
    # lace=chroma,lightness[,r,g,b]: a model that looks like a lace-front wig has its own scalp colour painted along the
    # hairline and the parting (and any scrap of mannequin skin left on black hair is the same kind of colour). Those
    # texels take her own skin tone, with the edge of the change blurred, so the lace disappears into her forehead
    v = [float(x) for x in opt['lace'].split(',')]; skin_bgr = np.array(v[4:1:-1] if len(v) >= 5 else [41, 71, 141], np.float32)
    lab_ = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); mk = ((np.hypot(lab_[..., 1] - 128, lab_[..., 2] - 128) > v[0]) & (lab_[..., 0] > v[1])).astype(np.float32)
    mk = np.clip(cv2.GaussianBlur(cv2.dilate(mk, np.ones((3, 3), np.uint8)), (0, 0), 2.5) * 1.5, 0, 1)
    shade = np.clip(lab_[..., 0] / max(1.0, float(np.median(lab_[..., 0][mk > 0.5])) if (mk > 0.5).any() else 128.0), 0.85, 1.12)      # keep a little of its own light and shade
    if opt.get('lace_cut'):
        # the strip of lace along the front hairline is taken off altogether: her own forehead shows there, and the soft
        # edge of the lining makes the hairline. (The parting on top keeps its skin-toned lace.)
        cT = P[T].mean(1); mT = tex_sample((mk * 255).astype(np.uint8)[..., None].repeat(3, 2), UV[T].mean(1))[:, 0] > 110
        cutL = mT & (cT[:, 2] > 0.03) & (cT[:, 1] < 0.905) & (cT[:, 1] > 0.84); T = T[~cutL]; print('lace strip at the front hairline removed: %d triangles' % int(cutL.sum()))
    im = np.clip(im * (1 - mk[..., None]) + skin_bgr * shade[..., None] * mk[..., None], 0, 255).astype(np.uint8); print('lace and scalp paint matched to her skin: %.1f%% of the texture' % (100 * (mk > 0.5).mean()))
if opt.get('scalp_skin'):
    # scalp_skin=<min value>,<max saturation>[,<mm from her skull>[,<shade>]]: cornrows, slicked edges and puffs come with
    # the scalp between the rows painted pale grey. On Amy that reads as white lines on her head. Pale, colourless
    # texels take her own skin tone (a little darker, as a scalp under hair is), but only where the model lies on her
    # scalp: the same pale grey further out is a highlight on a braid and stays.
    v = [float(x) for x in opt['scalp_skin'].split(',')]; nearS = (v[2] if len(v) > 2 else 8.0) / 1000; skinS = np.array([41, 71, 141], np.float32) * (v[3] if len(v) > 3 else 0.85)
    hsv_ = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); pale = (hsv_[..., 2] >= v[0]) & (hsv_[..., 1] <= v[1]); dT_, _k = cKDTree(Pk).query(P[T].mean(1)); region = np.zeros(im.shape[:2], np.uint8)
    uvt = UV[T[dT_ < nearS]]; uvt = uvt - np.floor(uvt.mean(1, keepdims=True))
    for tri_ in np.round(uvt * np.array([im.shape[1], im.shape[0]])).astype(np.int32): cv2.fillConvexPoly(region, tri_, 255)
    mk = (pale & (region > 0)).astype(np.float32); mk = np.clip(cv2.GaussianBlur(cv2.dilate(mk, np.ones((3, 3), np.uint8)), (0, 0), 1.5) * 1.5, 0, 1) * (cv2.dilate(region, np.ones((5, 5), np.uint8)) > 0)
    L_ = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32); shade = np.clip(L_ / max(1.0, float(np.median(L_[mk > 0.5])) if (mk > 0.5).any() else 128.0), 0.8, 1.15)
    im = np.clip(im * (1 - mk[..., None]) + skinS * shade[..., None] * mk[..., None], 0, 255).astype(np.uint8); print('pale scalp paint matched to her skin: %.1f%% of the texture' % (100 * (mk > 0.5).mean()))
    if opt.get('scalp_cut'):
        # scalp_cut=<y>: the model's own scalp plate runs on below its first row of braids, over her forehead and
        # temples, where even a close tone shows as a band (Amber: "needs better blending to skin"). Plate triangles in
        # front of her ears and below this height are removed, so her own skin runs up to the braids.
        uvc = [UV[T].mean(1), UV[T[:, 0]], UV[T[:, 1]], UV[T[:, 2]]]; hit = np.sum([mk[np.clip((np.mod(u_[:, 1], 1) * im.shape[0]).astype(int), 0, im.shape[0] - 1), np.clip((np.mod(u_[:, 0], 1) * im.shape[1]).astype(int), 0, im.shape[1] - 1)] > 0.5 for u_ in uvc], 0) >= 3
        cen_ = P[T].mean(1); cutS = hit & (dT_ < nearS) & (cen_[:, 2] > 0.0) & (cen_[:, 1] < float(opt['scalp_cut'])); T = T[~cutS]; print('scalp plate over her forehead and temples removed: %d triangles' % int(cutS.sum()))
if opt.get('tone'):
    # tone=gamma,scale: a 'black' model painted with broad pale highlights reads as grey hair under the game's lights
    gam, scl = [float(v) for v in opt['tone'].split(',')]; lut = np.clip(255.0 * scl * (np.arange(256) / 255.0) ** gam, 0, 255).astype(np.uint8); im = cv2.LUT(im, lut); print('paint toned: gamma %.2f, scale %.2f' % (gam, scl))
ok, jb = cv2.imencode('.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, 88])
# sway: how much each point of the hair moves when she does (the game's models3d.js _sway reads it from the colour's
# alpha; the colour itself is white, so it changes nothing else). 0 on her scalp, rising to 1 at this style's own free
# ends: by how far it hangs below her jaw, or how far it stands off her head (an afro, a top knot, a ponytail).
usedS = np.unique(T); lenS = max(0.07, 0.80 - float(np.percentile(P[usedS][:, 1], 1)))
hangS = np.clip((0.80 - P[:, 1]) / lenS, 0, 1); outS = np.where(P[:, 1] > 0.79, np.clip((np.linalg.norm(P - np.array([0.002, 0.855, 0.012]), axis=1) - 0.078) / 0.06, 0, 1), 0)
swayS = np.maximum(hangS, float(opt.get('sway_out', 0.55)) * outS) * float(opt.get('sway', 1.0)); CS = np.concatenate([np.ones((len(P), 3)), swayS[:, None]], 1)
print('sway: the hair hangs %.0f cm below her jaw; %d%% of its points move' % (lenS * 100 * 1.86, 100 * (swayS[usedS] > 0.05).mean()))
prims = [dict(P=P, N=N, UV=UV, T=T, J=Jt, W=Wt, C=CS, name=opt.get('name', 'Amy_Hair'), jpg=jb.tobytes(), rough=float(opt.get('rough', 0.62)), double=True)]
if opt.get('liner', '1') == '1':
    # The lining: her scalp inside the hairline, so pulled-back hair has no bald skin showing at the nape, behind the ears
    # or through gaps between strands. Second version (Dec 16; Amber: the first one "looks stupid"):
    #  - it takes the colour of the hair right above each spot (dark roots, purple lengths, brown...), with faint strand
    #    streaks running down from the crown, instead of one flat near-black;
    #  - at the hairline it fades to nothing over a centimetre (the material is blended), on a finer mesh, so the edge is
    #    soft and there is no guessed skin colour next to her real skin;
    #  - with back_liner=1 it carries on down her back under long hair, wherever the hair is dense around it, so a gap
    #    between lengths shows hair colour and not her cardigan.
    FADE = float(opt.get('fade', 0.011)); RAISE = float(opt.get('raise', 0.0)); nj = len(names)
    L, Tl = dict(P=d['Pk'].astype(float), N=d['Nk'].astype(float), UV=d['UVk'].astype(float), D=dense_weights(d['Jk'].astype(int), d['Wk'].astype(float), nj)), d['Tk']
    for _ in range(int(opt.get('liner_div', 2))): L, Tl = subdivide(L, Tl)
    tha = np.abs(np.degrees(np.arctan2(L['P'][:, 0] - 0.002, L['P'][:, 2] - 0.012))); fr = np.clip((78 - tha) / 30, 0, 1); fr = fr * fr * (3 - 2 * fr)
    h = hairline_y(L['P']) + RAISE + float(opt.get('front_raise', 0.012)) * fr      # at the front the roots stay behind this hair's own hairline
    if opt.get('nape_down'):
        # long hair worn down: the back of her neck is lined too
        bk = np.clip((tha - 105) / 30, 0, 1); bk = bk * bk * (3 - 2 * bk); h = h * (1 - bk) + np.minimum(h, float(opt['nape_down'])) * bk
    w = np.clip((L['P'][:, 1] - (h - FADE)) / FADE, 0, 1); w = w * w * (3 - 2 * w)
    ear = (np.abs(L['P'][:, 0] - 0.002) > 0.0545) & (L['P'][:, 1] < 0.853); w[ear] = 0                     # never on the ears
    Tl = Tl[(w[Tl] > 0.004).any(1)]; L['w'] = w; L, Tl = compact(L, Tl)
    Nl = L['N'] / np.maximum(np.linalg.norm(L['N'], axis=1, keepdims=True), 1e-12); Pl = L['P'] + Nl * 0.0006; Dl = L['D']; wl = L['w']
    used = np.unique(T); htree = cKDTree(P[used]); hcol = tex_sample(im, UV[used])[:, ::-1].astype(float)      # the hair itself: points and their painted colour (sRGB)
    if opt.get('back_liner'):
        # down her back: her own skin's surface there, lifted to just above her cardigan, kept only where hair hangs thickly around it
        gB, bB, _a, _b = base_skeleton(); prB = gB['meshes'][0]['primitives'][1]
        LB = dict(P=acc(gB, bB, prB['attributes']['POSITION']).astype(float), N=acc(gB, bB, prB['attributes']['NORMAL']).astype(float), D=dense_weights(acc(gB, bB, prB['attributes']['JOINTS_0']).astype(int), acc(gB, bB, prB['attributes']['WEIGHTS_0']).astype(float), nj))
        TB = acc(gB, bB, prB['indices']).reshape(-1, 3).astype(int); lowy = float(np.percentile(P[used][:, 1], 2))
        thick = np.zeros(len(LB['P']))
        if opt.get('over'):
            tb_ = cKDTree(LB['P'])
            for path in opt['over'].split(','):
                gq, bq = load(path)
                for prq in gq['meshes'][0]['primitives']:
                    Q = acc(gq, bq, prq['attributes']['POSITION']).astype(float); dq, kq = tb_.query(Q); outq = ((Q - LB['P'][kq]) * LB['N'][kq]).sum(1); okq = (dq < 0.04) & (outq > 0); np.maximum.at(thick, kq[okq], np.minimum(outq[okq], float(opt.get('over_max', 0.018))))
            thick = np.array([thick[i].max() for i in tb_.query_ball_point(LB['P'], 0.012)])
        LB['t'] = thick; cB = LB['P'][TB].mean(1); nB = LB['N'][TB].mean(1)
        armsB = [i for nm, i in J.items() if 'Arm' in nm or 'Hand' in nm]; LB['D'][:, armsB] = 0; lostB = LB['D'].sum(1) < 0.25; LB['D'][lostB] = 0; LB['D'][lostB, J['Spine2']] = 1      # it moves as the hair over it does: with her back, never with her arms
        backy = P[used][P[used][:, 2] < -0.02][:, 1]; lowy = float(np.percentile(backy, 15)) + 0.02 if len(backy) else lowy                                                     # it stops well above the ends of the hair
        TB = TB[(nB[:, 2] < 0.1) & (cB[:, 1] < 0.80) & (cB[:, 1] > lowy) & (np.abs(cB[:, 0]) < 0.09)]; LB, TB = compact(LB, TB)
        if len(TB):      # (a short style may have nothing down her back at all)
            for _ in range(int(opt.get('back_div', 1))): LB, TB = subdivide(LB, TB)
            NB = LB['N'] / np.maximum(np.linalg.norm(LB['N'], axis=1, keepdims=True), 1e-12); PB = LB['P'] + NB * (LB['t'] + 0.002)[:, None]
            # how much hair hangs around each spot: points of the hair within 2.5 cm, against what a full curtain gives
            cnt = htree.query_ball_point(PB, 0.025, return_length=True).astype(float); full = np.percentile(cnt[cnt > 0], 60) if (cnt > 0).any() else 1.0
            wB = np.clip((cnt / full - 0.55) / 0.3, 0, 1); wB = wB * wB * (3 - 2 * wB); wB *= np.clip((0.80 - PB[:, 1]) / 0.012, 0, 1) * np.clip((PB[:, 1] - lowy) / 0.03, 0, 1) * np.clip((0.085 - np.abs(PB[:, 0])) / 0.03, 0, 1)      # only where hair hangs thickly all around, only down the middle of her back
            TB = TB[(wB[TB] > 0.004).any(1)]; sel_ = np.unique(TB); re_ = -np.ones(len(PB), int); re_[sel_] = np.arange(len(sel_)); TB = re_[TB] + len(Pl)
            Pl = np.concatenate([Pl, PB[sel_]]); Nl = np.concatenate([Nl, NB[sel_]]); Dl = np.concatenate([Dl, LB['D'][sel_]]); wl = np.concatenate([wl, wB[sel_]]); Tl = np.concatenate([Tl, TB]); print('lining down her back: %d triangles' % len(TB))
    # colour: the hair nearest each spot (twelve points of it, averaged), a shade darker as roots are, with strand streaks
    expo = np.zeros(len(Pl)); ROOTS = float(opt.get('roots', 0.82))
    if opt.get('combed'):
        # combed=<ridge mm>[,<lift mm>]: where the lining is all that covers her head (a pulled-back style with nothing
        # modelled on that part: Amber marked the side of the ponytail, Dec 16), flat paint reads as a bald patch
        # painted dark. There it is made into combed hair: a finer mesh, raised a little, with ridges a few millimetres
        # wide running the way the hair is pulled (towards combed_to=x,y,z, the tie; or down from the crown), in the
        # hair's own colour and not the darker root shade. Under hair it stays as it was.
        vC = [float(v) for v in opt['combed'].split(',')]; ampC = vC[0] / 1000; liftC = (vC[1] if len(vC) > 1 else 1.2) / 1000
        d0c, _k0 = htree.query(Pl); e0 = np.clip((d0c - 0.004) / 0.005, 0, 1) * (Pl[:, 1] > 0.80) * (wl > 0.02); hitC = (e0[Tl] > 0).any(1)
        for ring in range(2): markC = np.zeros(len(Pl), bool); markC[Tl[hitC].reshape(-1)] = True; hitC = markC[Tl].any(1)
        Ld, Tfine = subdivide(dict(P=Pl, N=Nl, D=Dl, w=wl), Tl[hitC]); Tl = np.concatenate([Tl[~hitC], Tfine]); Pl, Nl, Dl, wl = Ld['P'], Ld['N'], Ld['D'], Ld['w']
        Nl = Nl / np.maximum(np.linalg.norm(Nl, axis=1, keepdims=True), 1e-12); d0c, _k0 = htree.query(Pl); expo = np.clip((d0c - 0.004) / 0.005, 0, 1) * (Pl[:, 1] > 0.80); expo = expo * expo * (3 - 2 * expo)
        A0c = np.array([0.002, 0.86, 0.012]); B0c = np.array([float(v) for v in opt['combed_to'].split(',')]) if opt.get('combed_to') else A0c + np.array([0, 1.0, 0]); axc = (B0c - A0c) / np.linalg.norm(B0c - A0c)
        u1 = np.cross(axc, [1.0, 0, 0]); u1 /= np.linalg.norm(u1); u2 = np.cross(axc, u1); vv = Pl - A0c; phi = np.arctan2(vv @ u2, vv @ u1); along = vv @ axc
        ridge = 0.5 + 0.5 * np.sin(phi * 83.0 + 2.0 * np.sin(phi * 17.0) + 1.3 * np.sin(along * 160.0)); ridge = ridge * (0.75 + 0.25 * np.sin(phi * 211.0 + along * 90.0))
        Pl = Pl + Nl * (expo * (liftC + ampC * ridge))[:, None]; Nn = smooth_normals(Pl, Tl); flipC = (Nn * Nl).sum(1) < 0; Nn[flipC] *= -1; mixC = expo[:, None]; Nl = Nl * (1 - mixC) + Nn * mixC; Nl = Nl / np.maximum(np.linalg.norm(Nl, axis=1, keepdims=True), 1e-12)
        print('combed: %d lining triangles are the only cover on her head; made finer (%d) and ridged' % (int(hitC.sum()), len(Tfine)))
    dk, kk = htree.query(Pl, k=12); col = hcol[kk].mean(1) * (ROOTS + (float(opt.get('combed_tone', 0.95)) - ROOTS) * expo)[:, None]
    th2 = np.arctan2(Pl[:, 0] - 0.002, Pl[:, 2] - 0.012); streak = 1 + 0.13 * np.sin(th2 * 83.0 + 2.0 * np.sin(th2 * 17.0)) + 0.06 * np.sin(th2 * 211.0)
    if opt.get('combed'): streak = streak * (1 - expo) + (0.82 + 0.36 * ridge) * expo
    col = np.clip(col * streak[:, None], 0, 255); print('root colour (sRGB, typical)', np.median(col, 0).round(0))
    C = np.concatenate([srgb_to_linear(col), wl[:, None]], 1); Jl, Wl = top4(Dl)
    prims.append(dict(P=Pl, N=Nl, UV=None, T=Tl, J=Jl, W=Wl, C=C, name='Amy_Hair_Roots', jpg=None, rough=0.7, double=False, blend=True)); print('roots: %d triangles' % len(Tl))
write_part(OUT, prims, opt.get('name', 'Amy_Hair'))
print('wrote', OUT, '| %d triangles, %d points, follow: head %.0f%%, neck %.0f%%, upper back %.0f%%, mid back %.0f%%' % (len(T), n, 100 * D[:, J['Head']].mean(), 100 * D[:, J['Neck']].mean(), 100 * D[:, J['Spine2']].mean(), 100 * D[:, J['Spine1']].mean()))
