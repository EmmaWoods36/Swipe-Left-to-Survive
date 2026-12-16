"""Dec 16 pack of 13 hair models (Tripo GLBs, some with separate 'Rear Hair Reconstruction' nodes): each becomes one plain
mesh with one 2048 px colour picture, reduced with gltfpack to a working copy the fitter can read.
 - every node's own placement is applied; nodes that share the main picture are merged into the one mesh;
 - a colour per point (the pack's 'toned interior backing') is painted into the picture, since the fitter keeps only the picture;
 - the small 'Marked seam overlap' patches use another material with no picture: they are left out and counted.
usage: python3 -I slts_hair_pack13.py <key>=<glb> [...]   (reads the untrusted files, runs nothing from them)"""
import sys
import numpy as np, cv2, json, struct, subprocess, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '_work', 'hair3', ''); os.makedirs(OUT, exist_ok=True)
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def load(path):
    b = open(path, 'rb').read(); assert b[:4] == b'glTF'; n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); o = 20 + n; m = struct.unpack('<I', b[o:o + 4])[0]; return g, b[o + 8:o + 8 + m]
def acc(g, blob, i):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); nc = NC[a['type']]; off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0)
    if st and st != dt.itemsize * nc: arr = np.stack([np.frombuffer(blob, dt, nc, off + k * st) for k in range(a['count'])])
    else: arr = np.frombuffer(blob, dt, a['count'] * nc, off).reshape(a['count'], nc)
    if a.get('normalized'): arr = arr.astype(np.float32) / np.iinfo(dt).max
    return arr
def node_mats(g):
    out = {}
    def mat(n):
        if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
        M = np.eye(4); t = n.get('translation', [0, 0, 0]); x, y, z, w = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1])
        R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        M[:3, :3] = R * np.array(s); M[:3, 3] = t; return M
    def walk(i, P):
        M = P @ mat(g['nodes'][i]); out[i] = M
        for c in g['nodes'][i].get('children', []): walk(c, M)
    for r in g['scenes'][g.get('scene', 0)]['nodes']: walk(r, np.eye(4))
    return out
def write_glb(path, P, N, UV, T, jpg):
    P = P.astype(np.float32); N = N.astype(np.float32); UV = UV.astype(np.float32); T = T.astype(np.uint32); chunks = [P.tobytes(), N.tobytes(), UV.tobytes(), T.tobytes(), jpg]; views = []; off = 0; blob = b''
    for c in chunks:
        pad = (-len(c)) % 4; views.append(dict(buffer=0, byteOffset=off, byteLength=len(c))); blob += c + b'\0' * pad; off += len(c) + pad
    g = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, name='hair')], meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2), indices=3, material=0)])],
             materials=[dict(name='hair', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=0.6), doubleSided=True)], textures=[dict(source=0)], images=[dict(bufferView=4, mimeType='image/jpeg')], buffers=[dict(byteLength=len(blob))], bufferViews=views,
             accessors=[dict(bufferView=0, componentType=5126, count=len(P), type='VEC3', min=P.min(0).tolist(), max=P.max(0).tolist()), dict(bufferView=1, componentType=5126, count=len(N), type='VEC3'), dict(bufferView=2, componentType=5126, count=len(UV), type='VEC2'), dict(bufferView=3, componentType=5125, count=T.size, type='SCALAR')])
    js = json.dumps(g).encode(); js += b' ' * ((-len(js)) % 4); open(path, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(blob)) + b'BIN\0' + blob)
for a in sys.argv[1:]:
    key, path = a.split('=', 1); g, blob = load(path); mats = node_mats(g); main = None; parts = []; skipped = []
    for ni, M in sorted(mats.items()):
        n = g['nodes'][ni]
        if 'mesh' not in n: continue
        for pr in g['meshes'][n['mesh']]['primitives']:
            mt = g['materials'][pr['material']]; tex = mt.get('pbrMetallicRoughness', {}).get('baseColorTexture'); nt = g['accessors'][pr['indices']]['count'] // 3
            if tex is None: skipped.append((n.get('name'), nt)); continue
            src = g['textures'][tex['index']]['source']
            if main is None: main = src
            if src != main: skipped.append((n.get('name'), nt)); continue
            P = acc(g, blob, pr['attributes']['POSITION']).astype(float) @ M[:3, :3].T + M[:3, 3]; Nn = acc(g, blob, pr['attributes']['NORMAL']).astype(float) @ np.linalg.inv(M[:3, :3]); Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-12)
            UV = acc(g, blob, pr['attributes']['TEXCOORD_0']).astype(float); T = acc(g, blob, pr['indices']).reshape(-1, 3).astype(int)
            if np.linalg.det(M[:3, :3]) < 0: T = T[:, [0, 2, 1]]
            C = acc(g, blob, pr['attributes']['COLOR_0']).astype(float)[:, :3] if 'COLOR_0' in pr['attributes'] else None
            f = mt.get('pbrMetallicRoughness', {}).get('baseColorFactor'); parts.append((n.get('name', '?'), P, Nn, UV, T, C, f))
    im = g['images'][main]; bv = g['bufferViews'][im['bufferView']]; img = cv2.imdecode(np.frombuffer(blob[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']], np.uint8), cv2.IMREAD_COLOR); h0, w0 = img.shape[:2]
    S = 2048; img = cv2.resize(img, (S, S), interpolation=cv2.INTER_AREA) if max(h0, w0) > S else img; hh, ww = img.shape[:2]; toned = 0
    for name, P, Nn, UV, T, C, f in parts:
        if C is None or np.abs(C - 1).max() < 0.02: continue
        # a colour per point multiplies the picture (in linear light): painted into the picture, triangle by triangle, darkest last
        mult = np.ones((hh, ww, 3), np.float32); tc = C[T].mean(1); order = np.argsort(-tc.sum(1)); uvp = UV[T] - np.floor(UV[T].mean(1, keepdims=True))
        for t_ in order:
            if abs(tc[t_].sum() - 3) < 0.03: continue
            cv2.fillConvexPoly(mult, np.round(uvp[t_] * np.array([ww, hh])).astype(np.int32), tuple(float(v) for v in tc[t_][::-1])); toned += 1
        img = np.clip(255.0 * ((img.astype(np.float32) / 255.0) ** 2.2 * mult) ** (1 / 2.2), 0, 255).astype(np.uint8)
    P = np.concatenate([p[1] for p in parts]); Nn = np.concatenate([p[2] for p in parts]); UV = np.concatenate([p[3] for p in parts]); offs = np.cumsum([0] + [len(p[1]) for p in parts[:-1]]); T = np.concatenate([p[4] + o for p, o in zip(parts, offs)])
    raw = OUT + key + '_raw.glb'; write_glb(raw, P, Nn, UV, T, cv2.imencode('.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, 90])[1].tobytes())
    ratio = min(1.0, 110000 / len(T)); r = subprocess.run(['npx', '--yes', 'gltfpack', '-i', raw, '-o', OUT + key + '_60k.glb', '-si', '%.4f' % ratio, '-sv', '-noq'], capture_output=True, text=True)
    print('%-10s %-52s nodes %d (%s) tris %6d -> working copy %s | picture %dx%d -> %d | toned triangles %d | left out %s | size %s' % (key, os.path.basename(path)[:52], len(parts), ', '.join('%d' % len(p[4]) for p in parts), len(T), 'ok' if r.returncode == 0 else 'FAILED ' + r.stderr[-80:], w0, h0, ww, toned, skipped, np.ptp(P, axis=0).round(2)), flush=True)
