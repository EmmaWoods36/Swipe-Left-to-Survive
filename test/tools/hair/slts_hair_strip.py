"""Take the mannequin out of a Tripo hair model that came fused to a head and bust.
The mannequin's skin, clothes and face are smooth and were reduced to large triangles; hair is ridged and kept small ones.
Triangles are grouped by colour; groups that are smooth and large-faced are the mannequin. Anything left that is no longer
attached to the main hair mass (eyes, brows, lips, buttons) goes too.
usage: slts_hair_strip.py <in.glb> <out.glb|report> [k=5] [flood=1 grow=6 ring=2] [drop=<colour group numbers>] [min_piece=400]"""
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, cv2, json, struct
from slts_hair_lib import mesh_arrays, image_bytes, tex_sample
SRC, OUT = sys.argv[1:3]; opt = dict(a.split('=') for a in sys.argv[3:]); K = int(opt.get('k', 5))
P, N, UV, T, g, blob = mesh_arrays(SRC)
img, _ = image_bytes(g, blob, g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']); im = cv2.resize(cv2.imdecode(np.frombuffer(img, np.uint8), cv2.IMREAD_COLOR), (2048, 2048), interpolation=cv2.INTER_AREA)
col = tex_sample(im, UV[T].mean(1)); area = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2
fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-20)
key = np.round(P / (2e-5 * max(np.ptp(P, axis=0)))).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1); Tw = inv[T]
# roughness: how far each triangle's facing is from the average facing of the triangles around its corners
vn = np.zeros((inv.max() + 1, 3))
for k in range(3): np.add.at(vn, Tw[:, k], fn * area[:, None])
vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-20); rough = 1 - np.abs((fn * (vn[Tw[:, 0]] + vn[Tw[:, 1]] + vn[Tw[:, 2]])).sum(1) / 3)
lab_c = cv2.cvtColor(col.astype(np.uint8).reshape(1, -1, 3), cv2.COLOR_BGR2LAB)[0].astype(np.float32)
crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.5); cv2.setRNGSeed(3); _, lab, cen = cv2.kmeans(lab_c, K, None, crit, 4, cv2.KMEANS_PP_CENTERS); lab = lab.reshape(-1)
print(SRC.split('/')[-1], 'triangles', len(T))
for k in range(K):
    m = lab == k; bgr = cv2.cvtColor(cen[k].astype(np.uint8).reshape(1, 1, 3), cv2.COLOR_LAB2BGR)[0, 0]; hsv = cv2.cvtColor(bgr.reshape(1, 1, 3), cv2.COLOR_BGR2HSV)[0, 0]
    print('  colour group %d: HSV %-15s %6d triangles, %4.1f%% of the surface, typical triangle %.1e, roughness %.3f, height %.2f..%.2f' % (k, hsv, m.sum(), 100 * area[m].sum() / area.sum(), np.median(area[m]), np.average(rough[m], weights=area[m]), np.percentile(P[T[m]][:, :, 1], 2), np.percentile(P[T[m]][:, :, 1], 98)))
if OUT == 'report': sys.exit(0)
drop = np.zeros(len(T), bool)
if opt.get('drop'):
    drop = np.isin(lab, [int(v) for v in opt['drop'].split(',')])
    if opt.get('smooth_only'): drop &= (rough < float(opt['smooth_only'])) | (area > float(opt.get('big', 1e9)))
if opt.get('flood'):
    # Find the mannequin by looking at it: rays from in front of the model (and from below) land on its face and bust,
    # which are smooth; from those landing spots the selection spreads over neighbouring triangles for as long as they
    # stay smooth and close in colour. It stops at the hair, which is ridged and a different colour.
    front = -1.0 if opt.get('front', '-z') == '-z' else 1.0; mn, mx = P.min(0), P.max(0); Hh = mx[1] - mn[1]; cx0 = (mn[0] + mx[0]) / 2; cz0 = (mn[2] + mx[2]) / 2
    A, B, C = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; e1, e2 = B - A, C - A
    def ray(o, d):
        h = np.cross(d, e2); det = (e1 * h).sum(1); ok = np.abs(det) > 1e-14; f = np.where(ok, 1.0 / np.where(ok, det, 1), 0); sv = o - A; u = f * (sv * h).sum(1); q = np.cross(sv, e1); v = f * (q * d).sum(1); t = f * (e2 * q).sum(1)
        hit = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-9); 
        return int(np.where(hit, t, np.inf).argmin()) if hit.any() else -1
    RM = float(opt.get('rough_max', 0.06)); seeds = []
    for xs in (-0.03, 0.0, 0.03):
        run, best = [], []
        for yy in np.linspace(mn[1] + 0.30 * Hh, mn[1] + 0.93 * Hh, 70):
            t = ray(np.array([cx0 + xs * Hh, yy, cz0 + front * 3 * Hh]), np.array([0, 0, -front]))
            if t >= 0 and rough[t] < RM * 0.7: run.append(t)
            else:
                if len(run) > len(best): best = run
                run = []
        if len(run) > len(best): best = run
        if len(best) >= 5: seeds += best
    for xs in (-0.06, 0.0, 0.06):                 # the bust, from the front low down and from underneath
        for yy in np.linspace(mn[1] + 0.01 * Hh, mn[1] + 0.2 * Hh, 12):
            t = ray(np.array([cx0 + xs * Hh, yy, cz0 + front * 3 * Hh]), np.array([0, 0, -front]))
            if t >= 0 and rough[t] < RM * 0.5 and area[t] > np.percentile(area, 75): seeds.append(t)
        for zs in (-0.05, 0.0, 0.05):
            t = ray(np.array([cx0 + xs * Hh, mn[1] - Hh, cz0 + zs * Hh]), np.array([0, 1.0, 0]))
            if t >= 0 and rough[t] < RM * 0.5 and area[t] > np.percentile(area, 75): seeds.append(t)
    seeds = np.unique(np.array(seeds, int)); print('  landing spots on the mannequin: %d' % len(seeds))
    from collections import defaultdict, deque
    e2t = defaultdict(list)
    for t, (a_, b_, c_) in enumerate(Tw):
        for e in ((a_, b_), (b_, c_), (c_, a_)): e2t[(min(e), max(e))].append(t)
    STEP, TOT = float(opt.get('step', 14)), float(opt.get('tol', 55)); sel = np.zeros(len(T), bool); sel[seeds] = True; dq = deque((int(t), lab_c[int(t)]) for t in seeds)
    while dq:
        t, ref = dq.popleft(); a_, b_, c_ = Tw[t]
        for e in ((a_, b_), (b_, c_), (c_, a_)):
            for u in e2t[(min(e), max(e))]:
                if sel[u] or rough[u] > RM: continue
                if np.linalg.norm(lab_c[u] - lab_c[t]) > STEP or np.linalg.norm(lab_c[u] - ref) > TOT: continue
                sel[u] = True; dq.append((u, ref))
    print('  mannequin found by spreading: %d triangles, %.1f%% of the surface' % (int(sel.sum()), 100 * area[sel].sum() / area.sum()))
    # the shards it left: anything close to what was found that has the colour of the mannequin right beside it
    from scipy.spatial import cKDTree
    cen = P[T].mean(1); D = float(opt.get('near', 0.035)) * Hh; TC = float(opt.get('like', 16))
    for rnd in range(int(opt.get('grow', 4))):
        tree = cKDTree(cen[sel]); idx_sel = np.nonzero(sel)[0]; cand = np.nonzero(~sel)[0]; d, k = tree.query(cen[cand], k=6, distance_upper_bound=D)
        ok = np.zeros(len(cand), bool); allow = np.ones(len(cand), bool)
        if opt.get('back_keep'): allow = (cen[cand][:, 2] - cz0) * front > float(opt.get('back_from', 0.0)) * Hh      # only on the face side: hair that lies on the mannequin's back is painted on its back, and must stay
        for j in range(6):
            valid = np.isfinite(d[:, j]); kk = np.where(valid, k[:, j], 0); ok |= valid & (np.linalg.norm(lab_c[cand] - lab_c[idx_sel[kk]], axis=1) < TC) & (rough[cand] < RM * 2.0)
        ok &= allow
        if not ok.any(): break
        sel[cand[ok]] = True
    # where the mannequin's face was (model coordinates): used to put the hair on Amy the same way round her face
    fr = (fn[:, 2] * front > 0.35) & sel & (np.abs(cen[:, 0] - cx0) < 0.05 * Hh) & (cen[:, 1] > mn[1] + 0.3 * Hh)
    if fr.any():
        nose = cen[fr][np.argmax(cen[fr][:, 2] * front)]; near_front = fr & (np.abs(cen[:, 2] - nose[2]) < 0.10 * Hh)
        print('  mannequin face: nose %s, skin top %.3f, chin %.3f, half-width at nose height %.3f' % (nose.round(3), cen[fr][:, 1].max(), cen[near_front][:, 1].min(), np.abs(cen[sel & (np.abs(cen[:, 1] - nose[1]) < 0.02 * Hh) & (fn[:, 2] * front > 0.2)][:, 0] - cx0).max()))
    if opt.get('skin_match'):
        # skin of the same colour as the face that was found, anywhere on the model (between curls on its back, on its arms)
        cv2.setRNGSeed(5); _, _l, skin_c = cv2.kmeans(lab_c[sel], min(6, int(sel.sum())), None, crit, 3, cv2.KMEANS_PP_CENTERS); dmin = np.min(np.linalg.norm(lab_c[:, None, :] - skin_c[None], axis=2), axis=1)
        # ...but only skin colours that hair does not also have (skin in deep shadow is as dark as the hair beside it)
        tol = float(opt['skin_match']); hairy = (rough > RM * 2.0) & ~sel; dc = np.linalg.norm(lab_c[:, None, :] - skin_c[None], axis=2); safe = np.array([(dc[hairy, j] < tol).mean() < float(opt.get('skin_safe', 0.01)) for j in range(len(skin_c))])
        print('  skin colours (RGB): ' + ', '.join('%s%s' % (cv2.cvtColor(c.astype(np.uint8).reshape(1, 1, 3), cv2.COLOR_LAB2BGR)[0, 0][::-1], '' if ok_ else ' (also a hair colour, not used)') for c, ok_ in zip(skin_c, safe)))
        dmin = dc[:, safe].min(1) if safe.any() else np.full(len(T), 1e9)
        if opt.get('skin_low'):
            # below the mannequin's shoulders the test can be looser: glossy highlights that share the skin's pale grey are on the head
            lowz = (cen[:, 1] - mn[1]) / Hh < float(opt['skin_low']); safe2 = np.array([(dc[hairy & lowz, j] < tol).mean() < float(opt.get('skin_safe_low', 0.08)) for j in range(len(skin_c))])
            if safe2.any(): dmin = np.where(lowz & (rough < float(opt.get('skin_rough_low', 0.05))), np.minimum(dmin, dc[:, safe2].min(1)), dmin)
        more = (dmin < tol) & (rough < float(opt.get('skin_rough', RM * 2.0))) & ~sel
        if opt.get('skin_only_low'): more &= (cen[:, 1] - mn[1]) / Hh < float(opt['skin_only_low'])      # glossy hair: never match skin colour on the head itself
        sel |= more; print('  same colour as the skin that was found, elsewhere: %d triangles' % int(more.sum()))
    if opt.get('skin_warm'):
        # black or grey hair has no colour of its own; the mannequin's skin does (it is warm). Smooth triangles with that much colour go
        chroma = np.linalg.norm(lab_c[:, 1:3] - 128.0, axis=1); more = (chroma > float(opt['skin_warm'])) & (lab_c[:, 0] > 40) & (rough < RM * 2.0) & ~sel; sel |= more; print('  warm-coloured skin under black hair: %d triangles' % int(more.sum()))
    if opt.get('sheets'):
        # big smooth sheets: hair is ridged all over, so a large smooth connected area is the mannequin's body with hair
        # painted on it. Listed largest first; those above the given share of the surface are removed
        RS = float(opt.get('sheet_rough', 0.05)); par = np.arange(len(T))
        def fnd(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        smooth = (rough < RS) & ~sel
        for ts in e2t.values():
            ts = [t for t in ts if smooth[t]]
            for t in ts[1:]: par[fnd(t)] = fnd(ts[0])
        rt = np.array([fnd(t) if smooth[t] else -1 for t in range(len(T))]); ids, invr = np.unique(rt[smooth], return_inverse=True); ar = np.bincount(invr, weights=area[smooth]); order = np.argsort(-ar)[:int(opt.get('sheets_max', 8))]; share = float(opt['sheets']); took = 0
        for o in order:
            m = rt == ids[o]; bgr = cv2.cvtColor(np.average(lab_c[m], axis=0, weights=area[m]).astype(np.uint8).reshape(1, 1, 3), cv2.COLOR_LAB2BGR)[0, 0]; back = ((cen[m][:, 2] - cz0) * front < 0).mean()
            big = ar[o] / area.sum() >= share and (opt.get('sheets_where', 'all') == 'all' or back > 0.6) and (np.percentile(cen[m][:, 1], 97) - mn[1]) / Hh < float(opt.get('sheets_below', 9))      # sheets_below: only under this height (smooth hair on the crown of a sleek style is a 'sheet' too, and must stay)
            if opt.get('coarse') and ar[o] / area.sum() >= 0.001 and ar[o] / m.sum() >= float(opt['coarse']) * area.sum() / len(T): big = True      # a smooth area made of a few huge triangles is the mannequin's body, whatever its colour or height; sleek hair is fine-grained
            print('    smooth area: %4.1f%% of the surface, %5d triangles, colour (RGB) %s, height %.2f..%.2f, %d%% of it on the back%s' % (100 * ar[o] / area.sum(), m.sum(), bgr[::-1], np.percentile(cen[m][:, 1], 3), np.percentile(cen[m][:, 1], 97), 100 * back, '  -> removed' if big else ''))
            if big: sel |= m; took += int(m.sum())
        print('  smooth sheets removed: %d triangles' % took)
    # the ragged teeth along the cut: triangles that share an edge with what was found, a few rings deep
    for rnd in range(int(opt.get('ring', 0))):
        mark = np.zeros(inv.max() + 1, bool); mark[Tw[sel].reshape(-1)] = True; sel |= mark[Tw].sum(1) >= 2
    drop |= sel; print('  with the shards: %d triangles, %.1f%% of the surface' % (int(sel.sum()), 100 * area[sel].sum() / area.sum()))
keep = ~drop
# pieces of what is left: the hair is the big one(s); small loose pieces are facial features and trim
parent = np.arange(inv.max() + 1)
def find(a):
    while parent[a] != a: parent[a] = parent[parent[a]]; a = parent[a]
    return a
for a, b, c in Tw[keep]:
    ra, rb, rc = find(a), find(b), find(c); parent[rb] = ra; parent[rc] = ra
root = np.array([find(a) for a in Tw[:, 0]]); root[~keep] = -1; ids, cnt = np.unique(root[keep], return_counts=True); small = ids[cnt < int(opt.get('min_piece', 400))]
keep &= ~np.isin(root, small); print('  mannequin triangles removed: %d; loose pieces removed: %d (%d triangles); hair kept: %d triangles' % (int(drop.sum()), len(small), int(cnt[cnt < int(opt.get('min_piece', 400))].sum()), int(keep.sum())))
# write: same file with the dropped triangles taken out of the index list
raw = open(SRC, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; gj = json.loads(raw[20:20 + n]); bin0 = 20 + n + 8; pr = gj['meshes'][0]['primitives'][0]; a = gj['accessors'][pr['indices']]; bv = gj['bufferViews'][a['bufferView']]
off = bin0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0); dt = {5123: '<u2', 5125: '<u4'}[a['componentType']]; idx = np.frombuffer(raw, dt, a['count'], off).copy().reshape(-1, 3); idx[~keep] = 0
out = bytearray(raw); out[off:off + idx.nbytes] = idx.tobytes(); open(OUT, 'wb').write(out); print('  wrote', OUT)
