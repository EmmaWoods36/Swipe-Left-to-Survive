"""Line a closet piece (Dec 22): python3 slts_lining.py <piece.raw.glb> <doll.raw.glb> <out.glb> <old mask.json or -> <new mask.json> [reach=.045] [hole=<largest hole to close, cm2>] [ymin=] [ymax=] [arms=0]
Many pieces had holes, and her skin came through others. The lining is her own outline moved out to just under the cloth, in the cloth's colours, moving
exactly as she does. Where there is a hole it carries straight on from the cloth round it, so what shows is fabric. The skin beneath is
then hidden (body mask), so it cannot come through.   Needs: pip install trimesh embreex scikit-image"""
import sys, os, json, struct, base64; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, trimesh, slts_hair_lib as L
from scipy import ndimage as nd
from scipy.sparse import coo_matrix, csr_matrix
from scipy.sparse.csgraph import connected_components as cc
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from slts_hair_seat import raw
from slts_head_flat import lin
opt = dict(a.split('=') for a in sys.argv[6:]); reach = float(opt.get('reach', .045)); rng = np.random.default_rng(0)
g, blob = L.load(sys.argv[1]); blob = bytearray(blob); _, _, H = raw(sys.argv[1]); gb, bb, BASE = raw(sys.argv[2]); body = [x for x in BASE if x['P'][:, 1].min() < .1][0]
names = [g['nodes'][j]['name'] for j in g['skins'][0]['joints']]; bn = [gb['nodes'][j]['name'] for j in gb['skins'][0]['joints']]; limb = lambda ns: np.array([any(k in x for k in ('Arm', 'Hand')) for x in ns]); DB = L.dense_weights(body['J'].astype(int), body['W'], len(bn)); DB /= DB.sum(1, keepdims=True).clip(1e-9)
# ---- her outline as one clean surface (made once, kept in the work folder)
RES = float(opt.get('res', .0078)); cache = L.WORK + 'body_wrap_%d.npz' % round(RES * 1e4)
if not os.path.exists(cache):
    X = dict(P=body['P'], D=DB); _, fi, iv = np.unique(X['P'].round(4), axis=0, return_index=True, return_inverse=True); iv = iv.ravel(); F = iv[body['T']]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]; X = {k: v[fi] for k, v in X.items()}; arm_ = X['D'][:, limb(bn)].sum(1)
    fn = np.cross(X['P'][F[:, 1]] - X['P'][F[:, 0]], X['P'][F[:, 2]] - X['P'][F[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True).clip(1e-12); c = X['P'][F].mean(1); r0 = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(X['P'], F, process=False)); a_, b_, l_ = r0.intersects_id(c + fn * 2e-4, fn, multiple_hits=True, max_hits=4, return_locations=True); dd = np.linalg.norm(l_ - c[b_], axis=1); fa_ = arm_[F].mean(1); bad = (dd < .007) & (np.abs(fa_[a_] - fa_[b_]) < .4) & ((fn[a_] * fn[b_]).sum(1) > .3); inner = np.zeros(len(F), bool); inner[b_[bad]] = True; F = F[~inner]; print('hidden layers left out', inner.sum(), 'of', len(inner))
    X, F = L.compact(X, F)
    for _ in range(3):                                                           # small enough triangles to carry the cloth's colours
        ln = np.linalg.norm(X['P'][F] - X['P'][np.roll(F, 1, 1)], axis=2).max(1); big = ln > RES
        if big.mean() < .02: break
        X, F = L.subdivide(X, F)
        if len(F) > 90000: break
    np.savez(cache, v=X['P'], F=F, D=X['D']); print('her outline:', len(X['P']), 'points', len(F), 'triangles')
z = np.load(cache); P, F, D = z['v'], z['F'], z['D']; nv = len(P); E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); dk, ik = cKDTree(P).query(P, k=5); aw_ = D[:, limb(bn)].sum(1); ed = np.repeat(np.arange(nv), 4); en = ik[:, 1:].ravel(); near_ = (dk[:, 1:].ravel() < .0035) & (np.abs(aw_[ed] - aw_[en]) < .3); E = np.unique(np.sort(np.concatenate([E, np.stack([ed, en], 1)[near_]]), 1), axis=0); A = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (nv, nv)).tocsr(); A = A + A.T; deg = np.asarray(A.sum(1)).ravel().clip(1); M = csr_matrix((1 / deg, (np.arange(nv), np.arange(nv))), (nv, nv)) @ A
N = L.vertex_normals(P, F)
for _ in range(14): N = N * .4 + (M @ N) * .6; N /= np.linalg.norm(N, axis=1, keepdims=True).clip(1e-9)
armB = D[:, limb(bn)].sum(1)
# ---- where the cloth is over her, how far out, and what colour
CP, CT, CC, CA = [], [], [], []; off = 0; node = [n for n in g['nodes'] if 'mesh' in n][0]; rough = []
for d, p in zip(H, g['meshes'][node['mesh']]['primitives']):
    pb = d['m']['pbrMetallicRoughness']; t = pb.get('baseColorTexture'); W = L.dense_weights(d['J'].astype(int), d['W'], len(names)); W /= W.sum(1, keepdims=True).clip(1e-9); fac = np.array(pb.get('baseColorFactor', [1, 1, 1, 1])[:3]); tri = d['T']
    if t:
        x = (t.get('extensions') or {}).get('KHR_texture_transform', {}); uv = L.acc(g, bytes(blob), p['attributes']['TEXCOORD_%d' % x.get('texCoord', t.get('texCoord', 0))]).astype(float) * np.array(x.get('scale', [1, 1])) + np.array(x.get('offset', [0, 0])); im = cv2.blur(cv2.imdecode(np.frombuffer(L.image_bytes(g, bytes(blob), t['index'])[0], np.uint8), 1), (5, 5)); u = uv[tri].mean(1) % 1; c = lin(im[(u[:, 1] * im.shape[0]).astype(int) % im.shape[0], (u[:, 0] * im.shape[1]).astype(int) % im.shape[1]])[:, ::-1] * fac
    elif 'COLOR_0' in p['attributes']: c = L.acc(g, bytes(blob), p['attributes']['COLOR_0'])[:, :3].astype(float)[tri].mean(1) * fac
    else: c = np.tile(fac, (len(tri), 1))
    CP.append(d['P']); CT.append(tri + off); off += len(d['P']); CC.append(c); CA.append(W[:, limb(names)].sum(1)[tri].mean(1)); rough.append(pb.get('roughnessFactor', 1) if t is None else .8)
CP, CT, CC, CA = np.concatenate(CP), np.concatenate(CT), np.concatenate(CC), np.concatenate(CA); mesh = trimesh.Trimesh(CP, CT, process=False); ri = trimesh.ray.ray_pyembree.RayMeshIntersector(mesh)
IN = float(opt.get('in', .011)); o = P - N * IN; idt, idr, loc = ri.intersects_id(o, N, multiple_hits=True, max_hits=12, return_locations=True); dist = ((loc - o[idr]) * N[idr]).sum(1) - IN; ok = (dist < reach) & (np.abs(CA[idt] - armB[idr]) < .5); d_ = np.full(nv, -9.); np.maximum.at(d_, idr[ok], dist[ok]); cn_ = mesh.face_normals; low_ = np.full(nv, 9.); f_ = ok & (np.abs((cn_[idt] * N[idr]).sum(1)) > .25) & (dist > -.004 - (IN - .011)); np.minimum.at(low_, idr[f_], dist[f_]); cover = d_ > -5; first = np.abs(dist - d_[idr]) < 1e-9; col = np.zeros((nv, 3)); col[idr[ok & first]] = CC[idt[ok & first]]; fo = ok & ((mesh.face_normals[idt] * N[idr]).sum(1) > .1); dm = np.full(nv, -9.); np.maximum.at(dm, idr[fo], dist[fo]); fo &= np.abs(dist - dm[idr]) < 1e-9; col[idr[fo]] = CC[idt[fo]]      # the outside of the cloth, not its lining

ymin, ymax = float(opt.get('ymin', -9)), float(opt.get('ymax', 9)); zone = (P[:, 1] > ymin) & (P[:, 1] < ymax)
trunk_ = (np.abs(CP[CT].mean(1)[:, 0]) < .055) & (CA < .3); hem = float(opt['hem']) if 'hem' in opt else np.percentile(CP[CT].mean(1)[trunk_, 1], .7); zone &= (armB > .5) | (P[:, 1] > hem + .003); print('hem at', round(float(hem), 3))
if opt.get('arms') == '0': zone &= armB < .5
cover &= zone; cover &= ~((P[:, 1] > float(opt.get('neck', .742))) & (armB < .3) & (np.abs(P[:, 0]) < .05) & (d_ > .010)); area = np.zeros(nv); fa = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2; [np.add.at(area, F[:, c], fa / 3) for c in range(3)]
grow = lambda m, k: [m := (A @ m.astype(float) + m) > 0 for _ in range(k)][-1] if k else m
shrink = lambda m, k: ~grow(~m, k)
SK = L.base_skeleton(); jp = lambda e: SK[3][[i for i, x in enumerate(SK[2]) if x.endswith(e)][0]]
if opt.get('arms') != '0' and opt.get('sleeves') != '0':                         # long sleeves: closed all the way round, shoulder to cuff
    for sd in ('Left', 'Right'):
        a, e, h_ = jp(sd + 'Arm'), jp(sd + 'ForeArm'), jp(sd + 'Hand'); u1, u2 = (e - a) / np.linalg.norm(e - a), (h_ - e) / np.linalg.norm(h_ - e); s_ = np.where((P - e) @ (u1 + u2) < 0, (P - e) @ u1, (P - e) @ u2); mine = (armB > .5) & (np.sign(P[:, 0]) == np.sign(a[0])); hv = mine & cover
        wrist = np.linalg.norm(h_ - e); end = min(np.percentile(s_[hv], 97) if hv.any() else -9, float(opt.get('cuff', wrist - .006)))
        if end > .02: got = mine & (s_ < end); FORCE = got if sd == 'Left' else FORCE | got; print(sd, 'sleeve to', end.round(3) if hasattr(end, 'round') else end, 'of', np.linalg.norm(h_ - e).round(3)); cover &= ~(mine & (s_ >= end))
        elif sd == 'Left': FORCE = np.zeros(nv, bool)
else: FORCE = np.zeros(nv, bool)
seen = cover.copy(); m = shrink(grow(cover, 2), 2) | cover | FORCE; hole = float(opt.get('hole', 40)) * 1e-4; sub = ~m & zone; idx = np.where(~m)[0]; nc, lab = cc(A[idx][:, idx], directed=False); sz = np.bincount(lab, area[idx]); neck = np.bincount(lab, ((P[idx, 1] > .752) & (armB[idx] < .3)).astype(float)) > 0; big = (sz > hole) | neck; fill = np.zeros(nv, bool); fill[idx] = ~big[lab]; m = (m | fill) & zone
ck = int(opt.get('close', 3)); m2 = shrink(grow(m, ck), ck) | m; m = m2 & zone; idx = np.where(m)[0]; nc, lab = cc(A[idx][:, idx], directed=False); sz = np.bincount(lab, area[idx]); m[idx] = sz[lab] > .0012; edge = ~shrink(m, 1); m_ = m
# ---- distance and colour carried smoothly across the holes
known = seen & m_; med = d_.copy(); val = np.where(known, d_, 0); w = known.astype(float)
def spread(v, w, it):
    v = v * w[:, None] if v.ndim > 1 else v * w; k = w.copy()
    for _ in range(it): v = (M @ v) * .5 + v * .5; k = (M @ k) * .5 + k * .5
    return v / (k[:, None] if v.ndim > 1 else k).clip(1e-9), k
ceil_ = np.where(known, np.maximum(np.minimum(d_, low_) - float(opt.get('under', .0022)), 1e-3 - IN), 9.); lowest = ceil_.copy()
for _ in range(2): lowest = np.minimum(lowest, np.minimum.reduceat(lowest[A.indices], A.indptr[:-1]))
D_, k40 = spread(np.where(known, np.minimum(lowest, float(opt.get('most', .03))), 0), w, 40); far_, _ = spread(np.where(known, np.minimum(lowest, .03), 0), w, 900); D_ = np.where(k40 > 1e-4, D_, far_); known_f = known[:, None]
for _ in range(120): D_ = np.minimum(M @ D_, ceil_); D_ = np.where(known, D_, np.maximum(D_, .0012))
w0, w = w, w.copy()
if FORCE.any(): lm = np.log(col @ [.21, .72, .07] + .02); ar = known & (armB > .5); w[ar & (np.abs(lm - np.median(lm[ar])) > float(opt.get('odd', .9)))] = 0; known_f = (w > 0)[:, None]      # odd colours seen through a torn sleeve
c1, _ = spread(col, w, 3); c3, k_ = spread(col, w, 60); c4, _ = spread(col, w, 900); C = np.where(known_f, c1, np.where((k_ > .02)[:, None], c3, c4)); fc = C.copy()
for _ in range(400): fc = np.where(known_f, C, M @ fc)
if 'plain' in opt: pl = np.quantile(CC[(CC @ [.21, .72, .07]) > np.median(CC @ [.21, .72, .07])], .5, axis=0); fc = fc * (1 - float(opt['plain'])) + pl * float(opt['plain'])      # one colour of cloth throughout
skin_ = m_.copy()
if opt.get('closed') == '1': top_ = zone & (armB < .4) & (P[:, 1] > .66) & (P[:, 1] < .768); m_ = m_ | top_
Q = P + N * D_[:, None]; keep = m_[F].all(1); K, FT = L.compact(dict(P=Q, D=D, C=fc.clip(0, 1)), F[keep]); print('holes closed: %.0f cm2' % ((area * (m_ & ~seen)).sum() * 1e4), 'lining', len(FT), 'triangles')
if 'trim' in opt:                                                              # scraps of other clothes hanging below the hem
    ty = float(opt['trim'])
    for d, p in zip(H, g['meshes'][node['mesh']]['primitives']): W = L.dense_weights(d['J'].astype(int), d['W'], len(names)); wa = W[:, limb(names)].sum(1) / W.sum(1).clip(1e-9); c = d['P'][d['T']]; cut = (c[..., 1].min(1) < ty) & (wa[d['T']].mean(1) < .4) & (np.abs(c[..., 0]).max(1) < .16); d['T'] = d['T'][~cut]; p['_T'] = d['T']; print('trimmed', cut.sum())
# ---- write it into the piece
def view(data):
    while len(blob) % 4: blob.append(0)
    g['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}); blob.extend(data); return len(g['bufferViews']) - 1
def accessor(a, ct, ty, mm=False, norm=False):
    e = {'bufferView': view(a.tobytes()), 'componentType': ct, 'count': len(a), 'type': ty}
    if mm: e['min'], e['max'] = a.min(0).tolist(), a.max(0).tolist()
    if norm: e['normalized'] = True
    g['accessors'].append(e); return len(g['accessors']) - 1
for p in g['meshes'][node['mesh']]['primitives']:
    if '_T' in p: p['indices'] = accessor(p.pop('_T').reshape(-1).astype('<u4'), 5125, 'SCALAR')
S_, T_ = np.array(node.get('scale', [1, 1, 1])), np.array(node.get('translation', [0, 0, 0])); LN = L.vertex_normals(K['P'], FT); J, W = L.top4(K['D'][:, [bn.index(x) for x in names]]); g['materials'].append({'name': 'Amy_Lining', 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': float(opt.get('rough', .8))}, 'doubleSided': True})
cc_ = np.c_[K['C'], np.ones(len(K['C']))]; prim = {'attributes': {'POSITION': accessor(((K['P'] - T_) / S_).astype('<f4'), 5126, 'VEC3', True), 'NORMAL': accessor(LN.astype('<f4'), 5126, 'VEC3'), 'COLOR_0': accessor((cc_ * 65535 + .5).astype('<u2'), 5123, 'VEC4', norm=True), 'JOINTS_0': accessor(J.astype('<u2'), 5123, 'VEC4'), 'WEIGHTS_0': accessor((W / W.sum(1, keepdims=True)).astype('<f4'), 5126, 'VEC4')}, 'indices': accessor(FT.reshape(-1).astype('<u4'), 5125, 'SCALAR'), 'material': len(g['materials']) - 1, 'mode': 4}
g['meshes'].append({'name': 'Amy_Lining', 'primitives': [prim]}); e = {k: v for k, v in node.items() if k in ('skin', 'scale', 'translation', 'rotation')}; e.update(name='Amy_Lining', mesh=len(g['meshes']) - 1); g['nodes'].append(e); me, i0 = len(g['nodes']) - 1, g['nodes'].index(node); up = [x for x in g['nodes'] if i0 in x.get('children', [])]; (up[0]['children'] if up else g['scenes'][g.get('scene', 0)]['nodes']).append(me)
while len(blob) % 4: blob.append(0)
g['buffers'] = [{'byteLength': len(blob)}]; js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
with open(sys.argv[3], 'wb') as f_: f_.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
# ---- hide her skin beneath it
g0, b0 = L.load(L.BASE_GLB); nb = [n for n in g0['nodes'] if n.get('name') == 'Amy_Body'][0]; prs = g0['meshes'][nb['mesh']]['primitives']; old = json.load(open(sys.argv[4])) if sys.argv[4] != '-' else None; deep = shrink(skin_, 2); tr = cKDTree(P); res = {'v': 1, 'body': 'assets/3d/characters/amy/amy_dressup_v2.glb', 'reach': reach, 'prims': []}
for i, p in enumerate(prs):
    X = L.acc(g0, b0, p['attributes']['POSITION']).astype(float); I = L.acc(g0, b0, p['indices']).reshape(-1, 3).astype(int); hide = np.unpackbits(np.frombuffer(base64.b64decode(old['prims'][i]['hide']), np.uint8), bitorder='little')[:len(I)].astype(bool) if old else np.zeros(len(I), bool); n0 = hide.sum(); dd, ii = tr.query(X); un = deep[ii] & (dd < .02); hide |= un[I].all(1) & (X[I][..., 1].max(1) < .775); pad = np.zeros((len(I) + 7) // 8 * 8, np.uint8); pad[:len(I)] = hide; res['prims'].append({'verts': len(X), 'tris': len(I), 'hidden': int(hide.sum()), 'hide': base64.b64encode(np.packbits(pad, bitorder='little').tobytes()).decode()}); print('skin hidden', n0, '->', hide.sum())
json.dump(res, open(sys.argv[5], 'w'), separators=(',', ':'))
