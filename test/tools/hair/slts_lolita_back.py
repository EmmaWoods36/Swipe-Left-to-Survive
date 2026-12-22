"""The black and white lolita dress was torn open at the back (Dec 22). This cuts the torn part out and makes a new back: fitted bodice, gathered
skirt that runs into the good tier below, a lace frill along the top, a sash and a bow.
python3 slts_lolita_back.py <dress.raw.glb> <doll.raw.glb> <out.glb>      then pack with gltfpack as in slts_skirts_all.sh"""
import sys, os, json, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, slts_hair_lib as L
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from slts_hair_seat import raw
opt = dict(a.split('=') for a in sys.argv[4:]); PK = opt.get('cloth') == 'pink'      # the short pink one had the same trouble
g, blob = L.load(sys.argv[1]); blob = bytearray(blob); _, _, H = raw(sys.argv[1]); d = H[0]; gb, bb, BASE = raw(sys.argv[2]); body = [x for x in BASE if x['P'][:, 1].min() < .1][0]
node = [n for n in g['nodes'] if 'mesh' in n][0]; prim = g['meshes'][node['mesh']]['primitives'][0]; S_, T_ = np.array(node.get('scale', [1, 1, 1])), np.array(node.get('translation', [0, 0, 0])); rng = np.random.default_rng(0)
def view(data):
    while len(blob) % 4: blob.append(0)
    g['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}); blob.extend(data); return len(g['bufferViews']) - 1
def accessor(a, ct, ty, mm=False):
    e = {'bufferView': view(a.tobytes()), 'componentType': ct, 'count': len(a), 'type': ty}
    if mm: e['min'], e['max'] = a.min(0).tolist(), a.max(0).tolist()
    g['accessors'].append(e); return len(g['accessors']) - 1
names = [g['nodes'][j]['name'] for j in g['skins'][0]['joints']]; bn = [gb['nodes'][j]['name'] for j in gb['skins'][0]['joints']]; limb = lambda ns: np.array([any(k in x for k in ('Arm', 'Hand', 'Shoulder')) for x in ns])
D = L.dense_weights(d['J'].astype(int), d['W'], len(names)); D /= D.sum(1, keepdims=True).clip(1e-9); arm = D[:, limb(names)].sum(1); DB = L.dense_weights(body['J'].astype(int), body['W'], len(bn)); DB /= DB.sum(1, keepdims=True).clip(1e-9); armB = DB[:, limb(bn)].sum(1)
Z0 = .012; polar = lambda P: (np.degrees(np.arctan2(P[:, 0], P[:, 2] - Z0)) % 360, np.hypot(P[:, 0], P[:, 2] - Z0))      # angle round her: 0 front, 180 back
A0, A1, YB, YT = 66., 294., float(opt.get('yb', .425)), .7055; nA, nY = 229, 114; an = np.linspace(A0, A1, nA); ys = np.linspace(YB, YT, nY); back = np.minimum(an - A0, A1 - an)      # degrees in from the side edges
def outline(P, T, ok, how=np.max):
    """outermost distance by angle and height"""
    t = T[ok[T].all(1)]; w = rng.dirichlet([1, 1, 1], (len(t), 80)); s = np.concatenate([(w[..., None] * P[t][:, None]).sum(2).reshape(-1, 3), P[ok]]); a, r = polar(s); i = np.round((a - A0) / (A1 - A0) * (nA - 1)).astype(int); j = np.round((s[:, 1] - YB) / (YT - YB) * (nY - 1)).astype(int); k = (i >= 0) & (i < nA) & (j >= 0) & (j < nY); M = np.full((nY, nA), -1.); np.maximum.at(M, (j[k], i[k]), r[k]); bad = M < 0
    if bad.any(): _, l = cv2.distanceTransformWithLabels(bad.astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); v = np.zeros(l.max() + 1); v[l[~bad]] = M[~bad]; M = np.where(bad, v[l], M)
    return M
RB = gaussian_filter(outline(body['P'], body['T'], armB < .35), 1.5); RD = outline(d['P'], d['T'], (arm < .35) & (polar(d['P'])[1] < .2)); RD = np.where(ys[:, None] > .605, np.minimum(RD, RB + .010), RD); RDs = gaussian_filter(RD, (1.5, 1.0))
WY = .617; Y = ys[:, None]; t = np.clip((WY - Y) / (WY - YB), 0, 1); jw = int(np.argmin(np.abs(ys - WY))); rw = gaussian_filter1d(RB[jw], 4) + .0055; low = RDs[0]; lows = gaussian_filter1d(low, 7)
sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); flare = rw + (lows - rw) * (.25 * t + .75 * np.sin(np.pi / 2 * t) ** .8); gather = np.cos(np.radians(an) * 30 + .5 * np.sin(np.radians(an) * 7)) * .0032 * sm(t / .35) * (1 - .3 * t); bod = gaussian_filter(RB, (3, 3)) + .0055
R = np.where(Y < WY, np.maximum(flare, gaussian_filter(RB, 3) + .009 * sm(t / .25) + .0055 * (1 - sm(t / .25))) + gather, bod); R = gaussian_filter(R, (1.0, .5)); k = sm((t - .80) / .20); R = R * (1 - k) + (low + .0006) * k; side = sm(back / 16.)[None]; R = R * side + (RDs + .0004) * (1 - side)      # meets the old skirt below and the old bodice at each side
a = np.radians(an); PG = np.stack([np.sin(a) * R, np.broadcast_to(Y, R.shape), Z0 + np.cos(a) * R], -1)
# the top edge: under the arms the old bodice stays, across the back it runs level
top = .668 + (.7045 - .668) * sm((back - 24) / 22.); GY = YB + (top - YB) * np.linspace(0, 1, nY)[:, None]
def surf(ai, y, off=0.):
    """a point on the new back at an angle and height, this far out"""
    x = np.clip((ai - A0) / (A1 - A0) * (nA - 1), 0, nA - 1.001); v = np.clip((y - YB) / (YT - YB) * (nY - 1), 0, nY - 1.001); i, j = x.astype(int), v.astype(int); u, w = x - i, v - j; r = (R[j, i] * (1 - u) + R[j, i + 1] * u) * (1 - w) + (R[j + 1, i] * (1 - u) + R[j + 1, i + 1] * u) * w + off; q = np.radians(ai); return np.stack([np.sin(q) * r, y, Z0 + np.cos(q) * r], -1)
V = surf(np.broadcast_to(an, GY.shape), GY); quad = lambda n, m: np.array([f for i in range(n - 1) for j in range(m - 1) for f in ((i * m + j, i * m + j + 1, (i + 1) * m + j), (i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j))])
extra = []; tree = cKDTree(d['P'][arm < .35]); DT = D[arm < .35]
def weights(P, k=60): dd, ii = tree.query(P, k=k); w = 1 / (dd + .006); return (DT[ii] * w[..., None]).sum(1) / w.sum(1)[:, None]
def add(P, F, W, colour, name, rough, out=None):
    P = P.reshape(-1, 3); N = L.vertex_normals(P, F); o = (P - [0, 0, Z0]) * [1, 0, 1] if out is None else np.broadcast_to(out, P.shape)
    if (N * o).sum() < 0: F = F[:, ::-1]; N = -N
    J, w = L.top4(W); g['materials'].append({'name': name, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': rough, 'baseColorFactor': [*map(float, colour), 1.0]}, 'doubleSided': True})
    extra.append({'attributes': {'POSITION': accessor(((P - T_) / S_).astype('<f4'), 5126, 'VEC3', True), 'NORMAL': accessor(N.astype('<f4'), 5126, 'VEC3'), 'JOINTS_0': accessor(J.astype('<u2'), 5123, 'VEC4'), 'WEIGHTS_0': accessor(w.astype('<f4'), 5126, 'VEC4')}, 'indices': accessor(F.reshape(-1).astype('<u4'), 5125, 'SCALAR'), 'material': len(g['materials']) - 1, 'mode': 4})
from slts_head_flat import texels, lin
tx = d['m']['pbrMetallicRoughness']['baseColorTexture']; xf = tx.get('extensions', {}).get('KHR_texture_transform', {}); d['UV'] = L.acc(g, bytes(blob), prim['attributes']['TEXCOORD_%d' % xf.get('texCoord', tx.get('texCoord', 0))]).astype(float) * np.array(xf.get('scale', [1, 1])) + np.array(xf.get('offset', [0, 0])); im = cv2.imdecode(np.frombuffer(L.image_bytes(g, bytes(blob), tx['index'])[0], np.uint8), 1); n_ = im.shape[0]; assert im.shape[1] == n_
tc = d['UV'][d['T']].mean(1) % 1; paint = im[(tc[:, 1] * n_).astype(int) % n_, (tc[:, 0] * n_).astype(int) % n_]; bright = paint.max(1) > 95; q0 = d['P'][d['T']].mean(1); tier = (q0[:, 1] > .60) & (q0[:, 1] < .70) & (paint[:, 2] > 175) & (paint[:, 2] - paint[:, 1].astype(int) > 26) if PK else (q0[:, 1] > .41) & (q0[:, 1] < .50) & (paint.max(1) < 60)
BLACK, WHITE = tuple(lin(np.median(paint[tier], 0))[::-1]), (.66, .63, .62); print('cloth', np.median(paint[tier], 0)[::-1])      # the old dress's own black
W = gaussian_filter(weights(V.reshape(-1, 3)).reshape(nY, nA, -1), (2, 3, 0)).reshape(nY * nA, -1); add(V, quad(nY, nA), W, BLACK, 'Amy_Dress_Back', .82)
# lace frill along the top of the back
fa = np.linspace(A0 + 33, A1 - 33, 700); tp = np.interp(fa, an, top); wave = np.cos(np.radians(fa) * 62) ; rows = [(-.0105, .0052, .0026), (-.0060, .0042, .0016), (-.0020, .0022, .0004), (.0010, .0026, .0006), (.0050, .0044, .0018), (.0078, .0056, .0028)]
fr = np.stack([surf(fa, np.minimum(tp + dy, 9), off + amp * wave) + np.stack([0 * fa, 0 * fa, 0 * fa], -1) for dy, off, amp in rows]); add(fr, quad(len(rows), 700), weights(fr.reshape(-1, 3)), WHITE, 'Amy_Dress_Lace', .8)
# sash
sa = np.linspace(A0 + 4, A1 - 4, 200); prof = [(-.0150, -.001), (-.0145, .0030), (-.0075, .0040), (.0000, .0034), (.0075, .0040), (.0140, .0030), (.0145, -.001)]; ease = sm(np.minimum(sa - sa[0], sa[-1] - sa) / 9.); sh = np.stack([surf(sa, np.full(200, WY - .001 + dy), off * ease - .0022 * (1 - ease)) for dy, off in prof]); add(sh, quad(len(prof), 200), weights(sh.reshape(-1, 3)), BLACK, 'Amy_Dress_Sash', .86)
# bow: two loops, a knot and two tails
c = surf(np.array([180.]), np.array([WY - .001]), .006)[0]; wb = weights(c[None])[0]; B = []
def loop(sg):
    """a puffed loop: a flattened tube from the knot out and back, pinched at the knot"""
    u = np.linspace(0, 1, 26); v = np.linspace(0, 2 * np.pi, 33); wid = .0055 + .0175 * np.sin(np.pi * np.clip(u, 0, 1) ** .75 * .62) ** 1.2; thick = .0030 + .0085 * np.sin(np.pi * u ** .9) ; x = sg * (.004 + .060 * u); up = .010 * np.sin(np.pi * u * .55) - .004 * u; zz = -.004 - .007 * np.sin(np.pi * u * .6)
    fold = 1 + .16 * np.cos(5 * v)[None] * np.exp(-u * 1.6)[:, None]; return np.stack([np.broadcast_to(x[:, None], (26, 33)) - sg * .006 * (np.cos(v)[None] ** 2) * (u[:, None] > .9), up[:, None] + wid[:, None] * np.sin(v)[None] * fold, zz[:, None] - thick[:, None] * np.cos(v)[None]], -1) + c
for sg in (-1, 1):
    Lp = loop(sg); cap = Lp[-1].mean(0) + [sg * .003, 0, 0]; Lp = np.concatenate([Lp, np.broadcast_to((Lp[-1] - cap) * .6 + cap + [sg * .0015, 0, 0], (1, 33, 3)), np.broadcast_to(cap, (1, 33, 3))]); add(Lp, quad(28, 33), np.tile(wb, (28 * 33, 1)), BLACK, 'Amy_Dress_Bow', .60, None if False else np.array([0, 0, -1.]))
th, ph = np.meshgrid(np.linspace(0, np.pi, 14), np.linspace(0, 2 * np.pi, 25), indexing='ij'); kn = np.stack([.0085 * np.sin(th) * np.cos(ph), .0105 * np.cos(th), -.008 + .0085 * np.sin(th) * np.sin(ph)], -1) + c; add(kn, quad(14, 25), np.tile(wb, (14 * 25, 1)), BLACK, 'Amy_Dress_Knot', .60, None)
for sg in (-1, 1):                                                              # tails lie on the skirt
    n, m = 34, 13; u = np.linspace(0, 1, n)[:, None]; v = np.linspace(-1, 1, m)[None]; w = .0050 + .0125 * u ** .8; ang = 180 + sg * (2 + 13 * u) + v * np.degrees(w / .085); y = WY - .004 - (.098 + .010 * v * sg) * u; y = y + np.where(u > .97, 0, 0); P = surf(ang.reshape(-1), y.reshape(-1), 0).reshape(n, m, 3); lay = gaussian_filter1d(np.hypot(P[..., 0], P[..., 2] - Z0).max(1), 2)[:, None] + .0045 + .0018 * np.cos(v * np.pi * 1.5); q = np.radians(ang); P = np.stack([np.sin(q) * lay, y, Z0 + np.cos(q) * lay], -1); P[0, :, 2] -= .003; add(P, quad(n, m), weights(P.reshape(-1, 3), 200), BLACK, 'Amy_Dress_Tail', .60)
# sleeves: the torn flounce goes, a clean frill takes its place under the gathered band
_, _, jn, jp = L.base_skeleton(); J_ = lambda e: jp[[i for i, x in enumerate(jn) if x.endswith(e)][0]]; gone = np.zeros(len(d['T']), bool); SC, SB = .47, .69; pa, ta = body['P'], body['T']
for sd in ('Left', 'Right'):
    A_, E_ = J_(sd + 'Arm'), J_(sd + 'ForeArm'); ax = E_ - A_; ln = np.linalg.norm(ax); ax /= ln; e1 = np.cross(ax, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); q = d['P'][d['T']].mean(1) - A_; s_ = q @ ax / ln; m_ = arm[d['T']].mean(1) > .30; same = np.sign(q[:, 0] + A_[0]) == np.sign(A_[0]); da_ = np.linalg.norm(q - np.outer(q @ ax, ax), axis=1); gone |= same & (s_ > SC) & (s_ < 1.05) & (q0[:, 1] > .60) & (m_ | ((bright | (np.abs(q0[:, 0]) > .116)) & (da_ < .11) & (np.abs(q0[:, 0]) > .085) & (q0[:, 1] < .71)))
    qb = pa - A_; sb = qb @ ax / ln; ab = np.arctan2(qb @ e2, qb @ e1); rb = np.hypot(qb @ e2, qb @ e1); okb = (armB > .5) & (np.sign(pa[:, 0]) == np.sign(A_[0])) & (rb < .06); u = np.linspace(0, 2 * np.pi, 361); rowsS = np.linspace(SC - .10, SB, 12); ring = []
    qd = d['P'] - A_; sd_ = qd @ ax / ln; rd = np.hypot(qd @ e2, qd @ e1); od = (arm > .3) & (np.sign(d['P'][:, 0]) == np.sign(A_[0])) & (np.abs(sd_ - SC + .03) < .05) & (rd < .08); ad = np.arctan2(qd @ e2, qd @ e1); top_r = np.array([np.percentile(rd[od & (np.abs((ad - x + np.pi) % (2 * np.pi) - np.pi) < .2)], 60) if (od & (np.abs((ad - x + np.pi) % (2 * np.pi) - np.pi) < .2)).sum() > 5 else np.nan for x in u[::10]]); top_r = np.where(np.isnan(top_r), np.nanmedian(top_r), top_r); top_r[-1] = top_r[0]; top_r = gaussian_filter1d(top_r[:-1], 2, mode='wrap'); top_r = np.interp(u, u[::10], np.r_[top_r, top_r[0]])
    for k_, sv in enumerate(rowsS):
        z = k_ / 11; near = okb & (np.abs(sb - sv) < .10); rr = np.array([np.percentile(rb[near & (np.abs((ab - x + np.pi) % (2 * np.pi) - np.pi) < .5)], 95) if (near & (np.abs((ab - x + np.pi) % (2 * np.pi) - np.pi) < .5)).sum() > 2 else np.nan for x in u[::10]]); rr = np.where(np.isnan(rr), np.nanmedian(rr), rr); rr = np.interp(u, u[::10], np.r_[gaussian_filter1d(rr[:-1], 1.5, mode='wrap'), 0][:-1].tolist() + [gaussian_filter1d(rr[:-1], 1.5, mode='wrap')[0]]); base = np.maximum(rr + .0105 + .009 * z, (top_r - .002) * (1 - z) + (rr + .0175) * z); inner = np.clip((np.cos(u)[:, None] * e1 + np.sin(u)[:, None] * e2) @ np.array([-np.sign(A_[0]), 0, 0]) * 1.6, 0, 1); base = base * (1 - inner) + (rr + .0045) * inner; rad = base + np.cos(u * 26) * .0042 * z ** .7 * (1 - .75 * inner); ring.append(A_ + ax * (ln * (sv + .006 * z * np.cos(u * 26 + .8)))[:, None] + rad[:, None] * (np.cos(u)[:, None] * e1 + np.sin(u)[:, None] * e2))
    ring = np.stack(ring); F = quad(12, 361); N = L.vertex_normals(ring.reshape(-1, 3), F); cen = A_ + ax * ((ring.reshape(-1, 3) - A_) @ ax)[:, None]; F = F if (N * (ring.reshape(-1, 3) - cen)).sum() > 0 else F[:, ::-1]; bt = cKDTree(pa[okb]); dd, ii = bt.query(ring.reshape(-1, 3), k=24); add(ring, F, (DB[okb][:, [bn.index(x) for x in names]])[ii].mean(1), WHITE, 'Amy_Dress_Cuff', .8, ring.reshape(-1, 3) - cen)
# cut the torn part out of the old dress
tri = d['T']; ctr = d['P'][tri].mean(1); ca, cr = polar(ctr); cb = np.minimum(ca - A0, A1 - ca); lim = np.interp(ca, an, top); cut = (cb > 5) & (arm[tri].mean(1) < .45) & (cr < np.interp(ca, an, R.max(0)) + float(opt.get('wide', .03))) & (ctr[:, 1] > np.where(cr < np.interp(ca, an, R[14]) + .002, YB + .012, float(opt.get('low', .4905)))) & (ctr[:, 1] < np.where(cb > 38, .735, lim - .004)); print('cut', cut.sum(), 'of', len(tri)); prim['indices'] = accessor(tri[~(cut | gone)].reshape(-1).astype('<u4'), 5125, 'SCALAR')
sel = np.zeros(len(tri), bool) if PK else ~(cut | gone) & (cr > 0) & (np.minimum(ca, 360 - ca) > 25) & (ctr[:, 1] > .47) & (ctr[:, 1] < .655) & (arm[tri].mean(1) < .3); pos, _, _, fl = texels(dict(P=d['P'], N=d['N'], T=tri[sel], UV=d['UV']), n_); light = fl & (im.max(2) > 52) & (not PK); print('pale spots', light.sum(), 'of', fl.sum(), 'picture', n_); dark = np.median(im[fl & ~light], 0) if (fl & ~light).any() else 0; light = cv2.dilate(light.astype(np.uint8), np.ones((3, 3))) > 0; im[light] = dark; i_ = g['images'][g['textures'][tx['index']]['source']]; i_['bufferView'] = view(cv2.imencode('.jpg', im, [1, 93])[1].tobytes()); i_['mimeType'] = 'image/jpeg'
g['meshes'].append({'name': 'Amy_Skirt_Extras', 'primitives': extra}); e = {k: v for k, v in node.items() if k in ('skin', 'scale', 'translation', 'rotation')}; e.update(name='Amy_Skirt_Extras', mesh=len(g['meshes']) - 1); g['nodes'].append(e); me, i0 = len(g['nodes']) - 1, g['nodes'].index(node); up = [n for n in g['nodes'] if i0 in n.get('children', [])]; (up[0]['children'] if up else g['scenes'][g.get('scene', 0)]['nodes']).append(me)
while len(blob) % 4: blob.append(0)
g['buffers'] = [{'byteLength': len(blob)}]; js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
with open(sys.argv[3], 'wb') as f_: f_.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
