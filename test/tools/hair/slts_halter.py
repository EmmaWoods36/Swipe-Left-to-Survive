"""Halter straps went round the outside of her hair (Dec 22). This cuts the old strap off and lays a new one on her neck, so hair falls over it.
python3 slts_halter.py <piece.raw.glb> <doll.raw.glb> <out.glb> cut=<height above which, behind her> sx= sy= sz= (where the strap starts, her left; mirrored) [all=1 cut everything above]
width= half width of the strap.   Unpack and pack as in slts_skirts_all.sh; slts_halter_all.sh does all three."""
import sys, os, json, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, slts_hair_lib as L
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from slts_hair_seat import raw
from slts_head_flat import lin
opt = {k: float(v) for k, v in (a.split('=') for a in sys.argv[4:])}; g, blob = L.load(sys.argv[1]); blob = bytearray(blob); _, _, H = raw(sys.argv[1]); d = H[0]; gb, bb, BASE = raw(sys.argv[2]); body = [x for x in BASE if x['P'][:, 1].min() < .1][0]
node = [n for n in g['nodes'] if 'mesh' in n][0]; prim = g['meshes'][node['mesh']]['primitives'][0]; S_, T_ = np.array(node.get('scale', [1, 1, 1])), np.array(node.get('translation', [0, 0, 0]))
def view(data):
    while len(blob) % 4: blob.append(0)
    g['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}); blob.extend(data); return len(g['bufferViews']) - 1
def accessor(a, ct, ty, mm=False):
    e = {'bufferView': view(a.tobytes()), 'componentType': ct, 'count': len(a), 'type': ty}
    if mm: e['min'], e['max'] = a.min(0).tolist(), a.max(0).tolist()
    g['accessors'].append(e); return len(g['accessors']) - 1
names = [g['nodes'][j]['name'] for j in g['skins'][0]['joints']]; bn = [gb['nodes'][j]['name'] for j in gb['skins'][0]['joints']]; DB = L.dense_weights(body['J'].astype(int), body['W'], len(bn)); DB /= DB.sum(1, keepdims=True).clip(1e-9); DB = DB[:, [bn.index(x) for x in names]]
# her skin round the neck and shoulders, as many small points
c = body['P'][body['T']].mean(1); near = body['T'][(c[:, 1] > .66) & (np.abs(c[:, 0]) < .13)]; A, F = L.compact(dict(P=body['P'], N=body['N'], D=DB), near)
for _ in range(3): A, F = L.subdivide(A, F)
SP, SN, SD = A['P'], A['N'] / np.linalg.norm(A['N'], axis=1, keepdims=True).clip(1e-9), A['D']; tree = cKDTree(SP)
def onto(P, k=12):
    dd, ii = tree.query(P, k=k); w = 1 / (dd + .001); w /= w.sum(1, keepdims=True); n = (SN[ii] * w[..., None]).sum(1); return (SP[ii] * w[..., None]).sum(1), n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-9), (SD[ii] * w[..., None]).sum(1)
ny = opt.get('nape', .760); bk = SP[(np.abs(SP[:, 0]) < .006) & (np.abs(SP[:, 1] - ny) < .004) & (SN[:, 2] < 0)]; nape = np.array([0, ny, bk[:, 2].min()]); start = np.array([opt['sx'], opt['sy'], opt['sz']]); sd = SP[(np.abs(SP[:, 2] - (nape[2] + .034)) < .004) & (np.abs(SP[:, 1] - (ny + .002)) < .004) & (SP[:, 0] > 0)]; side = np.array([sd[:, 0].mean(), ny + .002, nape[2] + .034]); print('nape', nape.round(3), 'side of neck', side.round(3))
key = np.stack([start, side, nape, side * [-1, 1, 1], start * [-1, 1, 1]]); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(key, axis=0), axis=1))]; n = 181; C = np.stack([np.interp(np.linspace(0, t[-1], n), t, key[:, a]) for a in range(3)], 1); iS, iN = [int(round(t[k] / t[-1] * (n - 1))) for k in (1, 2)]
free = opt.get('lift', 0)
for r in range(260):                                                             # pulled straight, kept on her skin: how a real strap would lie
    C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4; C[iN] = nape; q, _, _ = onto(C); m = np.minimum(np.arange(n), n - 1 - np.arange(n)); k = np.clip(m / max(free, 1), 0, 1)[:, None] if free else np.ones((n, 1)); C = C * (1 - k) + q * k; C[0], C[-1] = key[0], key[-1]
ends = C[[0, -1]].copy(); C = gaussian_filter1d(C, 7, axis=0, mode='nearest'); C[[0, -1]] = ends; q, N, W = onto(C, 60); N = gaussian_filter1d(N, 10, axis=0); N /= np.linalg.norm(N, axis=1, keepdims=True); W = gaussian_filter1d(W, 5, axis=0); tan = np.gradient(C, axis=0); tan /= np.linalg.norm(tan, axis=1, keepdims=True); X = np.cross(tan, N); X /= np.linalg.norm(X, axis=1, keepdims=True); N = np.cross(X, tan)
hw = opt.get('width', .0055); sec = [(-1, .0004), (-1, .0022), (-.55, .0030), (0, .0032), (.55, .0030), (1, .0022), (1, .0004)]; V = np.stack([C + X * (u * hw) + N * o for u, o in sec], 1)
lift = np.zeros(n)
for u, o in sec: p_, n_, _ = onto(V[:, sec.index((u, o))]); lift = np.maximum(lift, .0006 + o - ((V[:, sec.index((u, o))] - p_) * N).sum(1))
V = V + (N * gaussian_filter1d(maximum_filter1d(np.maximum(lift, 0), 15), 8)[:, None])[:, None]; m = len(sec); F = np.array([f for i in range(n - 1) for j in range(m - 1) for f in ((i * m + j, i * m + j + 1, (i + 1) * m + j), (i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j))]); V = V.reshape(-1, 3); vn = L.vertex_normals(V, F)
if (vn * np.repeat(N, m, 0)).sum() < 0: F = F[:, ::-1]; vn = -vn
tx = d['m']['pbrMetallicRoughness']['baseColorTexture']; xf = tx.get('extensions', {}).get('KHR_texture_transform', {}); uv = L.acc(g, bytes(blob), prim['attributes']['TEXCOORD_%d' % xf.get('texCoord', tx.get('texCoord', 0))]).astype(float) * np.array(xf.get('scale', [1, 1])) + np.array(xf.get('offset', [0, 0])); im = cv2.imdecode(np.frombuffer(L.image_bytes(g, bytes(blob), tx['index'])[0], np.uint8), 1); u_ = uv[d['T']].mean(1) % 1; col = lin(im[(u_[:, 1] * im.shape[0]).astype(int) % im.shape[0], (u_[:, 0] * im.shape[1]).astype(int) % im.shape[1]]).mean(0)[::-1] * opt.get('dark', 1); print('strap colour', col.round(3))
J, w = L.top4(np.repeat(W, m, 0)); g['materials'].append({'name': 'Amy_Halter_Strap', 'pbrMetallicRoughness': {'metallicFactor': opt.get('metal', 0), 'roughnessFactor': opt.get('rough', .5), 'baseColorFactor': [*map(float, col), 1.0]}, 'doubleSided': True})
extra = [{'attributes': {'POSITION': accessor(((V - T_) / S_).astype('<f4'), 5126, 'VEC3', True), 'NORMAL': accessor(vn.astype('<f4'), 5126, 'VEC3'), 'JOINTS_0': accessor(J.astype('<u2'), 5123, 'VEC4'), 'WEIGHTS_0': accessor(w.astype('<f4'), 5126, 'VEC4')}, 'indices': accessor(F.reshape(-1).astype('<u4'), 5125, 'SCALAR'), 'material': len(g['materials']) - 1, 'mode': 4}]
ct = d['P'][d['T']]; cut = (ct[..., 1].max(1) > opt['cut']) & ((ct[..., 2].min(1) < opt.get('cz', -.030)) | bool(opt.get('all'))); print('cut', cut.sum(), 'of', len(cut)); prim['indices'] = accessor(d['T'][~cut].reshape(-1).astype('<u4'), 5125, 'SCALAR')
g['meshes'].append({'name': 'Amy_Halter', 'primitives': extra}); e = {k: v for k, v in node.items() if k in ('skin', 'scale', 'translation', 'rotation')}; e.update(name='Amy_Halter', mesh=len(g['meshes']) - 1); g['nodes'].append(e); me, i0 = len(g['nodes']) - 1, g['nodes'].index(node); up = [x for x in g['nodes'] if i0 in x.get('children', [])]; (up[0]['children'] if up else g['scenes'][g.get('scene', 0)]['nodes']).append(me)
while len(blob) % 4: blob.append(0)
g['buffers'] = [{'byteLength': len(blob)}]; js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
with open(sys.argv[3], 'wb') as f_: f_.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
