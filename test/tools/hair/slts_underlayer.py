"""The dress-up doll's painted tube top and shorts showed at the waist and neckline of most outfits (Dec 22). This trims them to a small
strapless bra and low briefs and paints skin over the rest.  python3 slts_underlayer.py <doll.glb> <doll.raw.glb> <out.glb>
The body's picture changes, and the tube top's sculpted hem and folds are smoothed off her waist by moving points in place: same points, same
triangles, so the closet's body masks still fit. Joints and moves stay as they are.
js/battle/models3d.js finds what is left by its pink and gives it the worn piece's colour (`under` in data/closet3d.js)."""
import sys, os, json, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, slts_hair_lib as L
from scipy.spatial import cKDTree
from slts_hair_seat import raw
from slts_head_flat import texels, lin, srgb
g, b, H = raw(sys.argv[2]); K = [i for i, d in enumerate(H) if 'coverage' in d['m'].get('name', '')][0]; d = H[K]; node = [n for n in g['nodes'] if n.get('name') == 'Amy_Body'][0]
t = d['m']['pbrMetallicRoughness']['baseColorTexture']; pr = g['meshes'][node['mesh']]['primitives'][K]; d['UV'] = L.acc(g, b, pr['attributes']['TEXCOORD_%d' % t['texCoord']]).astype(float)
im = cv2.imdecode(np.frombuffer(L.image_bytes(g, b, t['index'])[0], np.uint8), 1); S = 2; im = cv2.resize(im, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC); n = im.shape[0]      # twice the size: the new edges are finer than the old picture could draw
names = [g['nodes'][j].get('name', '') for j in g['skins'][node['skin']]['joints']]; limb = np.array([any(k in x for k in ('Arm', 'Hand')) for x in names]); aw = (limb[d['J'].astype(int)] * d['W']).sum(1) / np.maximum(d['W'].sum(1), 1e-6); d['C'] = np.repeat(aw[:, None], 3, 1)      # how much of each point follows an arm
pos, nor, armw, fl = texels(d, n); I = im.astype(int); X, Y, Z = np.abs(pos[..., 0]), pos[..., 1], pos[..., 2]; f = lin(im)
pink = fl & (I[..., 0] > I[..., 1] - 4) & (I[..., 2] > 90) & (Y > .47) & (Y < .75); pink = cv2.dilate(pink.astype(np.uint8), np.ones((19, 19))) > 0; pink &= fl & (Y > .47) & (Y < .75)
# skin: smooth colour of the bare skin round about, with the old cloth's soft shading kept
rng = np.random.default_rng(1); s = np.argwhere(fl & ~pink & (Y > .44) & (Y < .775) & (X < .13)); s = s[rng.permutation(len(s))[:40000]]; tree = cKDTree(pos[s[:, 0], s[:, 1]]); sc = np.log(f[s[:, 0], s[:, 1]] + 1e-3); q = np.argwhere(pink); P = pos[q[:, 0], q[:, 1]]
u = rng.permutation(len(P))[:12000]; blend = []
for part in np.array_split(P[u], 24): dd, ii = tree.query(part, k=600); ww = 1 / (dd + .012) ** 2; blend.append((sc[ii] * ww[..., None]).sum(1) / ww.sum(1)[:, None])
blend = np.concatenate(blend); dd, ii = cKDTree(P[u]).query(P, k=6); ww = 1 / (dd + .0015); skin = np.exp((blend[ii] * ww[..., None]).sum(1) / ww.sum(1)[:, None]); dist = tree.query(P, k=1)[0]
cloth = np.median(f[pink & (I[..., 0] > I[..., 1] + 10)], 0); lum = np.log(f @ np.array([.07, .72, .21]) + 1e-3); m = pink.astype(np.float32); soft = cv2.GaussianBlur(np.where(pink, lum, 0).astype(np.float32), (0, 0), 9 * S) / np.maximum(cv2.GaussianBlur(m, (0, 0), 9 * S), 1e-3); soft = np.clip(soft - np.median(soft[pink]), -.5, .25) * .5
edge = np.clip(dist / .012, 0, 1); new = f.copy(); new[q[:, 0], q[:, 1]] = skin * np.exp(soft[q[:, 0], q[:, 1]] * edge)[:, None]
# the bra and briefs, as heights: front and back meet at the side seam
front = np.clip((Z + .005) / .03 + .5, 0, 1); front = front * front * (3 - 2 * front); mix = lambda fr, bk: fr * front + bk * (1 - front)
bra_top = mix(.7125 + .0125 * np.exp(-((X - .038) / .026) ** 2) - .003 * np.exp(-(X / .008) ** 2), .7035); bra_low = mix(.6795 - .0015 * np.cos(X * 60), .6865)
brief_top = mix(.5440 + .0230 * np.clip(X / .085, 0, 1) ** 1.6, .5560 + .0110 * np.clip(X / .085, 0, 1) ** 1.6)
torso = X < .118; E = .0007; step = lambda v: np.clip(v / E + .5, 0, 1); bra = step(bra_top - Y) * step(Y - bra_low) * torso * (Y > .66)
low = np.argwhere(fl & (Y > .465) & (Y < .60) & (armw[..., 0] < .3)); lab_ = (pink & (I[..., 0] > I[..., 1] + 4))[low[:, 0], low[:, 1]].astype(np.float32); LP = pos[low[:, 0], low[:, 1]]; u = rng.permutation(len(LP))[:60000]; lt = cKDTree(LP[u]); old = np.zeros_like(Y)      # the leg openings, smoothed on her body rather than on the picture
for part in np.array_split(np.arange(len(LP)), 30): dd, ii = lt.query(LP[part], k=160, distance_upper_bound=.010); ww = np.where(np.isfinite(dd), np.exp(-(np.where(np.isfinite(dd), dd, 0) / .0045) ** 2), 0); old[low[part, 0], low[part, 1]] = (ww * lab_[u][np.minimum(ii, len(u) - 1)]).sum(1) / np.maximum(ww.sum(1), 1e-6)
brief = step(brief_top - Y) * (Y < .60) * np.clip((old - .5) / .14 + .5, 0, 1)
bra *= np.clip((.62 - armw[..., 0]) / .04, 0, 1)
seam = np.minimum.reduce([np.abs(Y - bra_top + .0032), np.abs(Y - bra_low - .0032)]); seam2 = np.abs(Y - brief_top + .0032); line = lambda v: 1 - .16 * np.exp(-(v / .0006) ** 2); body_shade = np.exp(np.clip(soft, -.3, .15))
A = np.clip(bra + brief, 0, 1)[..., None] * fl[..., None]; col = cloth * (body_shade * np.where(Y > .62, line(seam), line(seam2)))[..., None]; new = new * (1 - A) + col * A
# past the edge of each piece of the picture: the nearest painted colour, so no old pink bleeds in
_, lab = cv2.distanceTransformWithLabels((~fl).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); at = np.zeros((lab.max() + 1, 3), np.float32); at[lab[fl]] = new[fl]; new = np.where(fl[..., None], new, at[lab])
jpg = cv2.imencode('.jpg', srgb(new).astype(np.uint8), [1, 92, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])[1].tobytes(); print('picture', n, 'painted', pink.sum(), 'cloth', srgb(cloth).round(), 'kept', (A > .5).sum(), 'KB', len(jpg) // 1024)
g2, b2 = L.load(sys.argv[1]); b2 = bytearray(b2); mt = [x for x in g2['materials'] if 'coverage' in x.get('name', '')][0]; i = g2['images'][g2['textures'][mt['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
while len(b2) % 4: b2.append(0)
g2['bufferViews'].append({'buffer': 0, 'byteOffset': len(b2), 'byteLength': len(jpg)}); b2.extend(jpg); i['bufferView'] = len(g2['bufferViews']) - 1; i['mimeType'] = 'image/jpeg'
while len(b2) % 4: b2.append(0)
# the waist: for each direction round her, the outline between under the bust and the hips becomes one smooth curve
pr2 = g2['meshes'][[x for x in g2['nodes'] if x.get('name') == 'Amy_Body'][0]['mesh']]['primitives'][K]; acP = pr2['attributes']['POSITION']; acN = pr2['attributes']['NORMAL']; g0, b0 = L.load(sys.argv[1]); V = L.acc(g0, b0, acP).astype(float); N0 = L.acc(g0, b0, acN).astype(float); F = L.acc(g0, b0, pr2['indices']).reshape(-1, 3).astype(int)
J2 = L.acc(g0, b0, pr2['attributes']['JOINTS_0']).astype(int); W2 = L.acc(g0, b0, pr2['attributes']['WEIGHTS_0']).astype(float); nm = [g0['nodes'][j].get('name', '') for j in g0['skins'][[x for x in g0['nodes'] if x.get('name') == 'Amy_Body'][0]['skin']]['joints']]; lm = np.array([any(k in x for k in ('Arm', 'Hand')) for x in nm]); arm2 = (lm[J2] * W2).sum(1) / W2.sum(1).clip(1e-6)
LO, HI, B0, B1 = .575, .675, .588, .662; reg = (V[:, 1] > LO - .02) & (V[:, 1] < HI + .02) & (arm2 < .3); th = np.arctan2(V[:, 0], V[:, 2]); rad = np.hypot(V[:, 0], V[:, 2]); nt, ny = 72, 61; ys = np.linspace(LO, HI, ny)
tri = F[reg[F].all(1)]; w3 = rng.dirichlet([1, 1, 1], (len(tri), 60)); sp = np.concatenate([(w3[..., None] * V[tri][:, None]).sum(2).reshape(-1, 3), V[reg]]); si = (np.arctan2(sp[:, 0], sp[:, 2]) / (2 * np.pi) * nt).round().astype(int) % nt; sy = ((sp[:, 1] - LO) / (HI - LO) * (ny - 1)).round().astype(int); ok = (sy >= 0) & (sy < ny); G = np.zeros((nt, ny)); np.maximum.at(G, (si[ok], sy[ok]), np.hypot(sp[ok, 0], sp[ok, 2]))
for a_ in range(nt):
    h = G[a_] > 0; G[a_] = np.interp(ys, ys[h], G[a_][h])
Yn = (ys - .625) / .05; ends = np.where((ys < B0) | (ys > B1), 6., 1.); goal = np.stack([np.polyval(np.polyfit(Yn, G[a_], 4, w=ends), Yn) for a_ in range(nt)]); ker = np.array([1, 4, 6, 4, 1]) / 16; goal = sum(k * np.roll(goal, o, 0) for k, o in zip(ker, (-2, -1, 0, 1, 2)))
def look(M, t_, y_):
    a = (t_ / (2 * np.pi) * nt) % nt; i0 = np.floor(a).astype(int) % nt; fa = a - np.floor(a); yy = np.clip((y_ - LO) / (HI - LO) * (ny - 1), 0, ny - 1.001); j0 = yy.astype(int); fy = yy - j0; q_ = lambda i: M[i, j0] * (1 - fy) + M[i, j0 + 1] * fy; return q_(i0) * (1 - fa) + q_((i0 + 1) % nt) * fa
sm = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1)); fade = sm((V[:, 1] - LO) / (B0 - LO)) * sm((HI - V[:, 1]) / (HI - B1)) * (arm2 < .3); old_r, new_r = look(G, th, V[:, 1]), look(goal, th, V[:, 1]); outer = rad > old_r - .006; to = np.where(outer, new_r - .0002 * (rad < old_r - .0015), np.minimum(rad, new_r - .0015)); k_ = 1 + (to / rad.clip(1e-5) - 1) * fade; V2 = V.copy(); V2[:, 0] *= k_; V2[:, 2] *= k_
print('waist points', (fade > 0).sum(), 'moved at most', np.linalg.norm(V2 - V, axis=1).max().round(4))
_, weld = np.unique(V2.round(4), axis=0, return_inverse=True); weld = weld.ravel(); fn = np.cross(V2[F[:, 1]] - V2[F[:, 0]], V2[F[:, 2]] - V2[F[:, 0]]); vn = np.zeros((weld.max() + 1, 3)); [np.add.at(vn, weld[F[:, c]], fn) for c in range(3)]; vn = vn[weld]; vn /= np.linalg.norm(vn, axis=1, keepdims=True).clip(1e-12); eps = 1e-3
dr = lambda t_, y_: (look(goal, t_, y_ + eps) - look(goal, t_, y_ - eps)) / (2 * eps); da = lambda t_, y_: (look(goal, t_ + .04, y_) - look(goal, t_ - .04, y_)) / .08; ct, st = np.cos(th), np.sin(th); rr = new_r; an = np.stack([st - da(th, V[:, 1]) / rr * ct, -dr(th, V[:, 1]), ct + da(th, V[:, 1]) / rr * st], 1); an /= np.linalg.norm(an, axis=1, keepdims=True); N2 = N0 * (1 - fade[:, None]) + np.where(outer[:, None], an, vn) * fade[:, None]; N2 /= np.linalg.norm(N2, axis=1, keepdims=True).clip(1e-9)
for ac, val in ((acP, V2), (acN, N2)):
    A_ = g2['accessors'][ac]; assert A_['componentType'] == 5126; data = val.astype('<f4').tobytes(); g2['bufferViews'].append({'buffer': 0, 'byteOffset': len(b2), 'byteLength': len(data)}); b2.extend(data); A_['bufferView'] = len(g2['bufferViews']) - 1; A_['byteOffset'] = 0
    if 'min' in A_: A_['min'], A_['max'] = val.min(0).tolist(), val.max(0).tolist()
g2['buffers'][0]['byteLength'] = len(b2); js = json.dumps(g2, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); open(sys.argv[3], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(b2)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(b2), b'BIN\0') + bytes(b2))
