"""Touch up a skirt (Dec 22): python3 slts_skirts.py <skirt.raw.glb> <base.raw.glb> <out.glb> [paint=1] [keep_gold=1] [band=<height>] [shorts=<hem height>]
paint    even out blotchy paint: one colour for the cloth, its fine detail (knit, folds, seams) kept, deep blots lifted
band     draw the waist in to her own and finish it with a clean band, over a torn top edge
shorts   matching shorts underneath, down to that height, so a kick or a lunge shows no underwear
The file is edited, not rebuilt, so its bump and shine pictures stay. Unpack first: npx gltfpack -i <f> -o <f>.raw.glb -noq -kn -km -ke -si 1"""
import sys, os, json, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, slts_hair_lib as L
from slts_hair_seat import raw
from slts_head_flat import texels, lin, srgb
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
opt = dict(a.split('=') for a in sys.argv[4:]); g, blob = L.load(sys.argv[1]); blob = bytearray(blob); _, _, H = raw(sys.argv[1]); gb, bb, BASE = raw(sys.argv[2]); body = [d for d in BASE if d['P'][:, 1].min() < .1][0]
node = [n for n in g['nodes'] if 'mesh' in n][0]; prims = g['meshes'][node['mesh']]['primitives']; S_, T_ = np.array(node.get('scale', [1, 1, 1])), np.array(node.get('translation', [0, 0, 0]))
def view(data):
    while len(blob) % 4: blob.append(0)
    g['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}); blob.extend(data); return len(g['bufferViews']) - 1
def accessor(a, ct, ty, mm=False, norm=False):
    e = {'bufferView': view(a.tobytes()), 'componentType': ct, 'count': len(a), 'type': ty}
    if mm: e['min'], e['max'] = a.min(0).tolist(), a.max(0).tolist()
    if norm: e['normalized'] = True
    g['accessors'].append(e); return len(g['accessors']) - 1
def uv_of(p, m):
    t = m['pbrMetallicRoughness']['baseColorTexture']; x = t.get('extensions', {}).get('KHR_texture_transform', {}); u = L.acc(g, bytes(blob), p['attributes']['TEXCOORD_%d' % x.get('texCoord', t.get('texCoord', 0))]).astype(float); return u * np.array(x.get('scale', [1, 1])) + np.array(x.get('offset', [0, 0]))
main_col = None
for p, d in zip(prims, H):
    q = d['m']['pbrMetallicRoughness']
    if 'baseColorTexture' not in q: continue
    im = cv2.imdecode(np.frombuffer(L.image_bytes(g, bytes(blob), q['baseColorTexture']['index'])[0], np.uint8), 1); n = max(im.shape[:2]); im = cv2.resize(im, (n, n)) if im.shape[0] != im.shape[1] else im; d['UV'] = uv_of(p, d['m']); pos, _, _, fl = texels(d, n); f = lin(im); lum = f @ np.array([.07, .72, .21]); hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    gold = fl & (hsv[..., 0] > 12) & (hsv[..., 0] < 32) & (hsv[..., 1] > 128) & (hsv[..., 2] > 90) & (pos[..., 0] > .06) & (pos[..., 2] > .0) if opt.get('keep_gold') else np.zeros_like(fl); gold = cv2.dilate(cv2.morphologyEx(gold.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3))), np.ones((7, 7))) > 0; gold &= fl; use = fl & ~gold
    tr = d['P'][d['T']]; cr = np.cross(tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]); ce = tr.mean(1); out_ = ((ce - [0, 0, .01]) * [1, 0, 1] * cr).sum(1) > 0; ar = np.linalg.norm(cr, axis=1) * out_; uv = d['UV'][d['T']].mean(1); c_ = f[(uv[:, 1] * n).astype(int) % n, (uv[:, 0] * n).astype(int) % n]; l_ = c_ @ np.array([.07, .72, .21]); o_ = np.argsort(l_); half = np.searchsorted(np.cumsum(ar[o_]), ar.sum() * .60)      # the colour of the outside, by area, a little on the light side: shadows are painted in
    pick = (np.abs(l_ - l_[o_[half]]) < l_[o_[half]] * .15) & out_; outside = np.average(c_[pick], axis=0, weights=ar[pick] + 1e-12)
    dist = np.abs(np.log(lum + 1e-3) - np.median(np.log(lum[use] + 1e-3))); core = use & (dist < np.percentile(dist[use], 60)); D = outside; Dl = D @ np.array([.07, .72, .21]); main_col = D if main_col is None else main_col; print(d['m']['name'], 'cloth colour', srgb(D).round(), 'texels', use.sum())
    if opt.get('buttons'): BUTTON = pos[gold & (pos[..., 1] > .40)]; gold[:] = False; use = fl.copy()
    if opt.get('paint'):
        lg = np.log(lum + 2e-3); w = use.astype(np.float32); near = lambda s: cv2.GaussianBlur((lg * w).astype(np.float32), (0, 0), s) / np.maximum(cv2.GaussianBlur(w, (0, 0), s), 1e-3)
        fine = lg - near(9); broad = near(9) - np.log(Dl + 2e-3); fine = np.where(fine < 0, -.22 * (1 - np.exp(fine / .22)), .12 * (1 - np.exp(-fine / .12))); broad = .10 * np.tanh(broad / .5); ribs = float(opt.get('ribs', 0)); knit = (.5 + .5 * np.cos(np.arctan2(pos[..., 0], pos[..., 2] - .005) * ribs)) ** .7 * .26 - .20 if ribs else 0; new = D * np.exp(fine + broad + knit)[..., None]      # ribs: knitted ribs that run down the skirt, this many round her
        a = cv2.erode((~gold).astype(np.uint8), np.ones((3, 3))).astype(np.float32)[..., None]; new = np.where(use[..., None], new, D); out = srgb(f * (1 - a) + new * a).astype(np.uint8); j = cv2.imencode('.jpg', out, [1, 92])[1].tobytes(); i = g['images'][g['textures'][q['baseColorTexture']['index']]['source']]; i['bufferView'] = view(j); i['mimeType'] = 'image/jpeg'

names = [g['nodes'][j]['name'] for j in g['skins'][0]['joints']]; short = lambda s: s.split(':')[-1].replace('mixamorig', ''); at = {short(n): i for i, n in enumerate(names)}; bn = [short(gb['nodes'][j]['name']) for j in gb['skins'][0]['joints']]; remap = np.array([at[x] for x in bn])
BD = L.dense_weights(remap[body['J'].astype(int)], body['W'], len(names)); from scipy.spatial import cKDTree; bt = cKDTree(body['P'])
extra = []
def buttons(D_skirt):
    """gold buttons where the old paint had them: down the edge above the slit"""
    q = BUTTON; P0 = H[0]['P']; tr = cKDTree(P0); ang = np.arctan2(q[:, 0], q[:, 2] - .005); lo, hi = np.percentile(q[:, 1], [3, 97]); k_ = np.polyfit(q[:, 1], ang, 1)
    for _ in range(4): r_ = np.abs(np.polyval(k_, q[:, 1]) - ang); ok = r_ <= np.percentile(r_, 70); k_ = np.polyfit(q[ok, 1], ang[ok], 1)      # one straight line of buttons
    pa = np.arctan2(P0[:, 0], P0[:, 2] - .005); pr_ = np.hypot(P0[:, 0], P0[:, 2] - .005); print('buttons from', lo.round(3), 'to', hi.round(3), 'angle', np.degrees(np.polyval(k_, [lo, hi])).round())
    for y in np.linspace(lo, hi, int(opt['buttons'])):
        t0 = np.polyval(k_, y); near = (np.abs(P0[:, 1] - y) < .007) & (np.abs(pa - t0) * pr_ < .007); R_ = np.percentile(pr_[near], 92) if near.any() else None
        if R_ is None: print('no cloth at', y); continue
        o = np.array([np.sin(t0), 0, np.cos(t0)]); c = np.array([0, y, .005]) + o * (R_ + .0004); t1 = np.cross(o, [0, 1, 0]); t1 /= np.linalg.norm(t1); t2 = np.cross(o, t1); a = np.arange(18) * 2 * np.pi / 18; ring = lambda r, h: c + (np.cos(a)[:, None] * t1 + np.sin(a)[:, None] * t2) * r + o * h
        V = np.concatenate([ring(.0062, -.003), ring(.0062, .0012), ring(.0050, .0022), ring(.0040, .0012), [c + o * .0012]]); F = [f for r in range(3) for k in range(18) for f in ((r * 18 + k, r * 18 + (k + 1) % 18, r * 18 + 18 + k), (r * 18 + (k + 1) % 18, r * 18 + 18 + (k + 1) % 18, r * 18 + 18 + k))] + [(54 + k, 54 + (k + 1) % 18, 72) for k in range(18)]; F = np.array(F); N = L.vertex_normals(V, F)
        if N[72] @ o < 0: F = F[:, ::-1]; N = -N
        w = D_skirt[tr.query(c, k=6)[1]].mean(0); add(V, N, F, np.tile(w, (len(V), 1)), np.array([.10, .42, .80]), 'Amy_Buttons', .35)
def add(P, N, T, D, colour, name, rough):
    """one more piece of cloth, on the same joints"""
    J, W = L.top4(D); g['materials'].append({'name': name, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': rough, 'baseColorFactor': [float(x) for x in colour[::-1]] + [1.0]}, 'doubleSided': True})
    A = {'POSITION': accessor(((P - T_) / S_).astype('<f4'), 5126, 'VEC3', True), 'NORMAL': accessor(N.astype('<f4'), 5126, 'VEC3'), 'JOINTS_0': accessor(J.astype('<u2'), 5123, 'VEC4'), 'WEIGHTS_0': accessor((W / W.sum(1, keepdims=True)).astype('<f4'), 5126, 'VEC4')}
    extra.append({'attributes': A, 'indices': accessor(T.reshape(-1).astype('<u4'), 5125, 'SCALAR'), 'material': len(g['materials']) - 1, 'mode': 4})
allP = np.concatenate([d['P'] for d in H]); top_ = np.percentile(allP[:, 1], 99.7); c0 = body['P'][np.abs(body['P'][:, 1] - top_) < .012]; c0 = c0[np.abs(c0[:, 0]) < .12]; mid = np.array([(c0[:, 0].min() + c0[:, 0].max()) / 2, 0, (c0[:, 2].min() + c0[:, 2].max()) / 2])
def waist(y):
    """her own outline at a height: distance from the middle, by angle"""
    a = body['P'][body['T']]; pts = np.concatenate([a[:, 0], a[:, 1], a[:, 2], a.mean(1), (a[:, 0] + a[:, 1]) / 2, (a[:, 1] + a[:, 2]) / 2, (a[:, 0] + a[:, 2]) / 2]); q = pts[(np.abs(pts[:, 1] - y) < .007) & (np.abs(pts[:, 0] - mid[0]) < .125)] - mid; th = np.arctan2(q[:, 0], q[:, 2]); r = np.hypot(q[:, 0], q[:, 2]); an = np.linspace(-np.pi, np.pi, 97)[:-1]
    R = np.array([(lambda v: v.max() if len(v) else np.nan)(r[np.abs((th - x + np.pi) % (2 * np.pi) - np.pi) < .10]) for x in an]); R = np.where(np.isnan(R), np.nanmedian(R), R)
    for _ in range(5): R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
    return an, R
if opt.get('buttons'): buttons(L.dense_weights(H[0]['J'].astype(int), H[0]['W'], len(names)))
if opt.get('band'):
    ys = np.linspace(top_ - .075, top_ + .02, 14); W_ = np.stack([waist(y)[1] for y in ys]); an = waist(top_)[0]
    from scipy.interpolate import RegularGridInterpolator as RG
    F = RG((ys, np.r_[an, np.pi]), np.concatenate([W_, W_[:, :1]], 1), bounds_error=False, fill_value=None); rad = lambda p: F(np.stack([np.clip(p[:, 1], ys[0], ys[-1]), np.arctan2(p[:, 0] - mid[0], p[:, 2] - mid[2])], 1))
    for p, d in zip(prims, H):                                                    # drawn in to her waist, easing off over the hip
        P = d['P']; r = np.hypot(P[:, 0] - mid[0], P[:, 2] - mid[2]); R = rad(P); w = sm(top_ - .070, top_ - .012, P[:, 1]); want = R + .0045 + np.clip(r - R - .0045, 0, .02) * .12; nr = np.where(r > want, r + (want - r) * w, r); k = nr / np.maximum(r, 1e-6); d['P'] = np.stack([mid[0] + (P[:, 0] - mid[0]) * k, P[:, 1], mid[2] + (P[:, 2] - mid[2]) * k], 1)
        p['attributes'] = dict(p['attributes']); p['attributes']['POSITION'] = accessor(((d['P'] - T_) / S_).astype('<f4'), 5126, 'VEC3', True)
    bh = float(opt['band']); prof = [(-bh, .0030), (-bh + .0005, .0090), (-bh / 2, .0092), (.0055, .0080), (.0062, .0030), (.0050, -.002)]; n = len(an); V = []
    for dy, off in prof: R = rad(np.stack([mid[0] + np.sin(an), np.full(n, top_ + dy), mid[2] + np.cos(an)], 1)) + off; V.append(np.stack([mid[0] + np.sin(an) * R, np.full(n, top_ + dy), mid[2] + np.cos(an) * R], 1))
    V = np.stack(V, 1).reshape(-1, 3); m = len(prof); F_ = []
    for i in range(n):
        for k in range(m - 1): a, b, c, e = i * m + k, i * m + k + 1, ((i + 1) % n) * m + k, ((i + 1) % n) * m + k + 1; F_ += [(a, c, b), (b, c, e)]
    F_ = np.array(F_); N = L.vertex_normals(V, F_)
    if (N * (V - mid) * [1, 0, 1]).sum() < 0: F_ = F_[:, ::-1]; N = -N
    dd, jj = bt.query(V, k=6); add(V, N, F_, BD[jj].mean(1), main_col * .93, 'Amy_Waistband', .8); print('waist drawn in, band at', round(float(top_), 3))
if 'shorts' in opt:
    y0 = float(opt['shorts']); c = body['P'][body['T']].mean(1); k = (c[:, 1] > y0 - .03) & (c[:, 1] < .575) & (np.abs(c[:, 0]) < .14); A, T = L.compact(dict(P=body['P'], N=body['N'], D=BD), body['T'][k])
    for _ in range(2): A, T = L.subdivide(A, T)
    N = A['N'] / np.maximum(np.linalg.norm(A['N'], axis=1, keepdims=True), 1e-9); T = T[(A['P'][T][..., 1].max(1) > y0 + .0005) & (A['P'][T][..., 1].mean(1) < .565)]; P = A['P'] + N * .0026; P[:, 1] = np.maximum(P[:, 1], y0); A, T = L.compact(dict(P=P, N=N, D=A['D']), T); add(A['P'], A['N'], T, A['D'], main_col * .60, 'Amy_Shorts', .85); print('shorts to', y0, len(T), 'triangles')
if extra:                                                                        # a mesh of their own: some skirts carry pose shapes that these pieces have not
    g['meshes'].append({'name': 'Amy_Skirt_Extras', 'primitives': extra}); e = {k: v for k, v in node.items() if k in ('skin', 'scale', 'translation', 'rotation')}; e.update(name='Amy_Skirt_Extras', mesh=len(g['meshes']) - 1); g['nodes'].append(e); me, i0 = len(g['nodes']) - 1, g['nodes'].index(node); up = [n for n in g['nodes'] if i0 in n.get('children', [])]
    (up[0]['children'] if up else g['scenes'][g.get('scene', 0)]['nodes']).append(me)
g['buffers'] = [{'byteLength': len(blob)}]; js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
while len(blob) % 4: blob.append(0)
with open(sys.argv[3], 'wb') as f_: f_.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
