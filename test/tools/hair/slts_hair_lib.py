"""Read / write plain GLBs for Amy's hair fitting (numpy only)."""
import os as _os
REPO = _os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', '..'))   # the game's folder
WORK = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '_work', '')      # scratch files shared by the head and hair builders
_os.makedirs(WORK, exist_ok=True)
import json, struct, io
import numpy as np
CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def load(path):
    with open(path, 'rb') as f:
        f.read(12); n, _ = struct.unpack('<II', f.read(8)); g = json.loads(f.read(n)); rest = f.read()
    blob = rest[8:8 + struct.unpack('<I', rest[:4])[0]] if len(rest) >= 8 else b''
    return g, blob
def acc(g, blob, i):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); nc = NC[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride') or dt.itemsize * nc
    arr = np.frombuffer(blob, dt, a['count'] * nc, off).reshape(a['count'], nc) if st == dt.itemsize * nc else np.stack([np.frombuffer(blob, dt, nc, off + st * k) for k in range(a['count'])])
    return arr / float(np.iinfo(dt).max) if (a.get('normalized') and dt.kind in 'ui') else arr
def node_world(g):
    """world matrix of every node (column vectors)"""
    nodes = g['nodes']; par = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}; out = {}
    def local(n):
        if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
        t = np.array(n.get('translation', [0, 0, 0]), float); q = np.array(n.get('rotation', [0, 0, 0, 1]), float); s = np.array(n.get('scale', [1, 1, 1]), float)
        x, y, z, w = q; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        M = np.eye(4); M[:3, :3] = R * s; M[:3, 3] = t; return M
    def world(i):
        if i not in out: out[i] = (world(par[i]) @ local(nodes[i])) if i in par else local(nodes[i])
        return out[i]
    for i in range(len(nodes)): world(i)
    return out
def mesh_arrays(path):
    """all triangles of a GLB in world space: P, N, UV, T (indices), plus the gltf and blob"""
    g, blob = load(path); W = node_world(g); Ps, Ns, UVs, Ts = [], [], [], []; off = 0
    for i, n in enumerate(g['nodes']):
        if 'mesh' not in n: continue
        M = W[i] if 'skin' not in n else np.eye(4)
        for pr in g['meshes'][n['mesh']]['primitives']:
            P = acc(g, blob, pr['attributes']['POSITION']).astype(np.float64); P = P @ M[:3, :3].T + M[:3, 3]
            N = acc(g, blob, pr['attributes']['NORMAL']).astype(np.float64) @ np.linalg.inv(M[:3, :3]) if 'NORMAL' in pr['attributes'] else np.zeros_like(P)
            UV = acc(g, blob, pr['attributes']['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in pr['attributes'] else np.zeros((len(P), 2))
            T = acc(g, blob, pr['indices'])[:, 0].astype(np.int64).reshape(-1, 3) if 'indices' in pr else np.arange(len(P)).reshape(-1, 3)
            Ps.append(P); Ns.append(N); UVs.append(UV); Ts.append(T + off); off += len(P)
    return np.concatenate(Ps), np.concatenate(Ns), np.concatenate(UVs), np.concatenate(Ts), g, blob
def image_bytes(g, blob, tex_index):
    im = g['images'][g['textures'][tex_index]['source']]; bv = g['bufferViews'][im['bufferView']]; o = bv.get('byteOffset', 0); return blob[o:o + bv['byteLength']], im.get('mimeType')

# ---------- writing a piece that is worn on Amy's skeleton ----------
BASE_GLB = REPO + '/assets/3d/characters/amy/amy_dressup_v2.glb'
def base_skeleton():
    """joint names, their bind-pose world positions and the node index of each, from the dress-up base"""
    g, blob = load(BASE_GLB); sk = g['skins'][0]; W = node_world(g)
    names = [g['nodes'][j]['name'] for j in sk['joints']]; pos = np.array([W[j][:3, 3] for j in sk['joints']])
    return g, blob, names, pos
def write_part(path, prims, mesh_name='Amy_Hair', chains=None):
    """prims: list of {P, N, UV, T, J (n,4 joint numbers in the base skin's order), W (n,4), name, jpg (bytes) or None,
    color (r,g,b,a) or None, rough, double}. Skeleton and bind matrices are copied from the dress-up base, so the game
    re-binds the piece to her bones by name (js/battle/models3d.js equipPart).
    chains: hair joints of its own, a list of (n+1, 3) arrays of points from the scalp to the tip. Joint k of chain c hangs under the
    head as SM_Hair_TrueLoc_cc_kk (the Calamity War loc naming); in J it is number (joints of the base) + those of the chains before + k."""
    g, blob, names, _ = base_skeleton(); sk = g['skins'][0]
    out = {'asset': {'version': '2.0', 'generator': 'slts_hair_lib.write_part'}, 'scene': 0, 'scenes': [{'name': 'Scene', 'nodes': list(g['scenes'][0]['nodes'])}],
           'nodes': [], 'meshes': [], 'skins': [], 'accessors': [], 'bufferViews': [], 'buffers': [], 'materials': [], 'textures': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]}
    for n in g['nodes']:
        m = {k: v for k, v in n.items() if k not in ('mesh', 'skin', 'extras')}; out['nodes'].append(m)
    body = [i for i, n in enumerate(g['nodes']) if 'mesh' in n][0]; out['nodes'][body] = {'name': mesh_name, 'mesh': 0, 'skin': 0}
    buf = bytearray()
    def view(data, target=None):
        while len(buf) % 4: buf.append(0)
        bv = {'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(data)}
        if target: bv['target'] = target
        buf.extend(data); out['bufferViews'].append(bv); return len(out['bufferViews']) - 1
    def accessor(arr, ctype, atype, target=None, minmax=False, normalized=False):
        a = {'bufferView': view(arr.tobytes(), target), 'componentType': ctype, 'count': len(arr), 'type': atype}
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        if normalized: a['normalized'] = True
        out['accessors'].append(a); return len(out['accessors']) - 1
    ibm = acc(g, blob, sk['inverseBindMatrices']).astype('<f4'); joints = list(sk['joints'])
    if chains:
        h = [i for i, x in enumerate(names) if x.endswith('Head')][0]; Mh = np.linalg.inv(ibm[h].reshape(4, 4).T.astype(float)); extra = []
        out['nodes'][joints[h]].setdefault('children', []); out['nodes'][joints[h]]['children'] = list(out['nodes'][joints[h]]['children'])
        for c, pts in enumerate(chains):
            loc = (np.asarray(pts, float) - Mh[:3, 3]) @ np.linalg.inv(Mh[:3, :3]).T; prev = joints[h]; at = np.zeros(3)
            for k in range(len(loc)):
                tip = k == len(loc) - 1; out['nodes'].append({'name': 'SM_LocTip_%02d' % (c + 1) if tip else 'SM_Hair_TrueLoc_%02d_%02d' % (c + 1, k + 1), 'translation': (loc[k] - at).tolist()}); me = len(out['nodes']) - 1
                out['nodes'][prev].setdefault('children', []).append(me); at = loc[k]; prev = me
                if not tip: M = Mh.copy(); M[:3, 3] = np.asarray(pts[k], float); extra.append(np.linalg.inv(M).T.reshape(16)); joints.append(me)
        ibm = np.concatenate([ibm, np.array(extra)]).astype('<f4')
    out['skins'].append({'joints': joints, 'inverseBindMatrices': accessor(ibm, 5126, 'MAT4')})
    ps = []
    for p in prims:
        P = np.ascontiguousarray(p['P'], '<f4'); N = np.asarray(p['N'], float); N = np.ascontiguousarray(N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12), '<f4')
        W = np.asarray(p['W'], float); W = np.ascontiguousarray(W / W.sum(1, keepdims=True), '<f4'); J = np.ascontiguousarray(p['J'], '<u2'); J[W == 0] = 0
        A = {'POSITION': accessor(P, 5126, 'VEC3', 34962, True), 'NORMAL': accessor(N, 5126, 'VEC3', 34962), 'JOINTS_0': accessor(J, 5123, 'VEC4', 34962), 'WEIGHTS_0': accessor(W, 5126, 'VEC4', 34962)}
        if p.get('UV') is not None: A['TEXCOORD_0'] = accessor(np.ascontiguousarray(p['UV'], '<f4'), 5126, 'VEC2', 34962)
        if p.get('C') is not None:      # per-point colour, linear RGBA 0..1 (multiplies the material colour)
            A['COLOR_0'] = accessor(np.ascontiguousarray(np.clip(np.asarray(p['C'], float), 0, 1) * 255 + 0.5, 'u1'), 5121, 'VEC4', 34962, normalized=True)
        idx = np.ascontiguousarray(np.asarray(p['T']).reshape(-1), '<u4'); mat = {'name': p.get('name', 'Amy_Hair'), 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': p.get('rough', 0.6)}, 'doubleSided': bool(p.get('double', True))}
        if p.get('jpg'):
            out['images'].append({'bufferView': view(p['jpg']), 'mimeType': 'image/jpeg', 'name': p.get('name', 'hair') + '_color'}); out['textures'].append({'source': len(out['images']) - 1, 'sampler': 0})
            mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': len(out['textures']) - 1}
        if p.get('color') is not None: mat['pbrMetallicRoughness']['baseColorFactor'] = [float(c) for c in p['color']]
        if p.get('blend'): mat['alphaMode'] = 'BLEND'      # the per-point colour's alpha fades the piece out (a soft hairline)
        out['materials'].append(mat); ps.append({'attributes': A, 'indices': accessor(idx, 5125, 'SCALAR', 34963), 'material': len(out['materials']) - 1, 'mode': 4})
    out['meshes'].append({'name': mesh_name, 'primitives': ps})
    for k in ('textures', 'images'):
        if not out[k]: del out[k]
    if 'textures' not in out: del out['samplers']
    while len(buf) % 4: buf.append(0)
    out['buffers'].append({'byteLength': len(buf)}); js = json.dumps(out, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(buf))); f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js); f.write(struct.pack('<I4s', len(buf), b'BIN\0')); f.write(buf)
    return path
def head_weights(n, names):
    """every point follows the head bone only"""
    h = [i for i, x in enumerate(names) if x.endswith('Head')][0]; J = np.zeros((n, 4), int); W = np.zeros((n, 4)); J[:, 0] = h; W[:, 0] = 1; return J, W
def vertex_normals(P, T):
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, T[:, k], fn)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)

# ---------- small mesh helpers shared by the head and hair builders ----------
def dense_weights(J, W, nj):
    D = np.zeros((len(J), nj)); np.add.at(D, (np.repeat(np.arange(len(J)), J.shape[1]), J.reshape(-1)), W.reshape(-1)); return D
def top4(D):
    J = np.argsort(-D, 1)[:, :4]; W = np.take_along_axis(D, J, 1); return J, W / np.maximum(W.sum(1, keepdims=True), 1e-12)
def subdivide(A, T):
    """one round of 1 -> 4; A is a dict of per-point arrays (all interpolated)"""
    mid = {}; add = {k: [] for k in A}; n = len(A['P']); out = []
    def m(a, b):
        key = (min(a, b), max(a, b))
        if key not in mid:
            mid[key] = n + len(add['P'])
            for k in A: add[k].append((A[k][a] + A[k][b]) / 2)
        return mid[key]
    for a, b, c in T:
        ab, bc, ca = m(a, b), m(b, c), m(c, a); out += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
    return {k: np.concatenate([A[k], np.array(add[k])]) for k in A}, np.array(out)
def compact(A, T):
    used = np.unique(T); re = -np.ones(len(A['P']), int); re[used] = np.arange(len(used)); return {k: v[used] for k, v in A.items()}, re[T]
def srgb_to_linear(c): c = np.asarray(c, float) / 255.0; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def tex_sample(tex, uv):
    h, w = tex.shape[:2]; x = np.clip((uv[:, 0] % 1.0) * w, 0, w - 1).astype(int); y = np.clip((uv[:, 1] % 1.0) * h, 0, h - 1).astype(int); return tex[y, x].astype(np.float64)
# Where hair grows on Amy's fitted skull: height of the hairline by angle around the head (0 = front, 180 = nape)
HEAD_AXIS = np.array([0.002, 0.0, 0.012])
HAIRLINE = np.array([[0, 0.890], [35, 0.889], [60, 0.880], [78, 0.866], [88, 0.846], [94, 0.853], [100, 0.857], [118, 0.857], [128, 0.842], [145, 0.815], [180, 0.803]])
def hairline_y(P): th = np.abs(np.degrees(np.arctan2(P[:, 0] - HEAD_AXIS[0], P[:, 2] - HEAD_AXIS[2]))); return np.interp(th, HAIRLINE[:, 0], HAIRLINE[:, 1])
