"""Regular Amy's cardigan has a hot pink back with a buckle painted on it (Dec 22): repaint the back in the purple rib of its front and sleeves.
python3 slts_default_cardigan.py <model.glb> <model.raw.glb> <out.glb>   Only the picture in the packed file changes: shape, joints and moves stay."""
import sys, os, json, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, slts_hair_lib as L
from slts_hair_seat import raw
from slts_head_flat import texels, lin, srgb
g, b, H = raw(sys.argv[2]); d = H[0]; t = d['m']['pbrMetallicRoughness']['baseColorTexture']; x = t.get('extensions', {}).get('KHR_texture_transform', {}); p = [n for n in g['nodes'] if 'mesh' in n][0]; pr = g['meshes'][p['mesh']]['primitives'][0]
d['UV'] = L.acc(g, b, pr['attributes']['TEXCOORD_%d' % x.get('texCoord', t.get('texCoord', 0))]).astype(float) * np.array(x.get('scale', [1, 1])) + np.array(x.get('offset', [0, 0])); im = cv2.imdecode(np.frombuffer(L.image_bytes(g, b, t['index'])[0], np.uint8), 1); n = im.shape[0]
pos, nor, _, fl = texels(d, n); hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(int); X, Y, Z = pos[..., 0], pos[..., 1], pos[..., 2]; f = lin(im); lum = f @ np.array([.07, .72, .21])
purple = fl & (hsv[..., 0] > 122) & (hsv[..., 0] < 138) & (hsv[..., 1] > 110) & (Y > .60) & (Y < .78); D = np.median(f[purple], 0); print('purple', srgb(D).round(), 'picture', n)
back = fl & (nor[..., 2] < -.05) & (Y > .6135) & (Y < .775) & (np.abs(X) < .100) & (Z < .012); pink = (hsv[..., 0] > 136) & (hsv[..., 0] < 172) & (hsv[..., 1] > 90); core = back & (np.abs(X) < .072) & (Y > .640) & (Y < .752) & (Z < -.018); tank = (Y < .632) & (hsv[..., 2] > 150) & (hsv[..., 0] > 150); a = (core | (back & pink & ~tank & (Y > .622))).astype(np.float32)
a = cv2.GaussianBlur(cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((9, 9))), (0, 0), 2.0) * fl; print('repainted', (a > .5).sum())
rib = (.5 + .5 * np.cos(X * 2 * np.pi / .0085)) ** .8; rng = np.random.default_rng(2); wool = cv2.GaussianBlur(rng.standard_normal((n, n)).astype(np.float32), (0, 0), 1.6); wool /= wool.std(); shade = -.10 * np.clip((.70 - Y) / .09, 0, 1) - .12 * np.clip((np.abs(X) - .05) / .04, 0, 1); new = D * np.exp(-.42 + .55 * rib + .035 * wool + shade)[..., None]
near = cv2.dilate(a, np.ones((9, 9))); a2 = np.where(fl, a, near)[..., None]; pn = cv2.blur((new * fl[..., None]).astype(np.float32), (9, 9)) / np.maximum(cv2.blur(fl.astype(np.float32), (9, 9)), 1e-3)[..., None]; new = np.where(fl[..., None], new, pn); out = srgb(f * (1 - a2) + new * a2).astype(np.uint8); jpg = cv2.imencode('.jpg', out, [1, 93])[1].tobytes()
g2, b2 = L.load(sys.argv[1]); b2 = bytearray(b2); i = g2['images'][g2['textures'][t['index']]['source']]
while len(b2) % 4: b2.append(0)
buf = g2['bufferViews'][i['bufferView']].get('buffer', 0); assert buf == 0; g2['bufferViews'].append({'buffer': 0, 'byteOffset': len(b2), 'byteLength': len(jpg)}); b2.extend(jpg); i['bufferView'] = len(g2['bufferViews']) - 1; i['mimeType'] = 'image/jpeg'
while len(b2) % 4: b2.append(0)
g2['buffers'][0]['byteLength'] = len(b2); js = json.dumps(g2, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); open(sys.argv[3], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(b2)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(b2), b'BIN\0') + bytes(b2))
