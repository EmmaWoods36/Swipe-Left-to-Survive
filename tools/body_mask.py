# Which parts of Amy's dress-up body sit under a clothing piece, so the game can hide them while she wears it
# (Amber, Dec 13: "her skin should absolutely be under her clothes"). Without this, her thigh pokes through a
# pencil skirt when she lifts her knee, her bandeau peeks through tops, and so on.
#
#   python3 tools/body_mask.py <garment source.glb> <out.mask.json> [--reach 0.18]
#
# Works in the shared bind pose (body = assets/3d/characters/amy/amy_dressup_v2.glb, the exact file the game loads;
# garment = the Blender-fitted GLB the piece was built from, same skeleton and bind). For every body vertex, five
# rays go outward (along its normal and tilted ~25 degrees four ways); the vertex counts as covered only if all
# five hit the garment within --reach metres. Then the covered set is shrunk by one ring of neighbours, so the
# hidden area stops short of hems, necklines and sleeve ends instead of opening a gap there. A triangle is
# hidden only if all three corners are covered.
#
# Output: per body primitive (matched in the game by vertex/triangle count) a bitset of triangles to hide,
# base64. js/battle/models3d.js equipPart({mask}) applies the union of every worn piece's mask.
#
# Needs the bpy module (pip) only for its BVH ray caster (mathutils).
import sys, json, struct, base64, math
import numpy as np
import bpy  # noqa: F401  (loads mathutils)
from mathutils import Vector
from mathutils.bvhtree import BVHTree

BODY = 'assets/3d/characters/amy/amy_dressup_v2.glb'
args = sys.argv[1:]
src, out = args[:2]
REACH = float(args[args.index('--reach') + 1]) if '--reach' in args else 0.18

CT = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8, 5122: np.int16, 5120: np.int8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def load(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n])
    o = 20 + n; m = struct.unpack('<I', b[o:o + 4])[0]; binc = b[o + 8:o + 8 + m]
    if any(e in (j.get('extensionsRequired') or []) for e in ('EXT_meshopt_compression', 'KHR_draco_mesh_compression')):
        sys.exit(f'{path}: compressed; use the uncompressed source GLB')
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; nc = NC[a['type']]; dt = CT[a['componentType']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', 0); isz = np.dtype(dt).itemsize * nc
        if stride and stride != isz:
            raw = np.frombuffer(binc, np.uint8, a['count'] * stride, off).reshape(a['count'], stride)[:, :isz]
            arr = np.frombuffer(raw.tobytes(), dt).reshape(a['count'], nc)
        else:
            arr = np.frombuffer(binc, dt, a['count'] * nc, off).reshape(a['count'], nc)
        arr = arr.astype(np.float64)
        if a.get('normalized'):
            arr /= {5121: 255, 5123: 65535, 5120: 127, 5122: 32767}[a['componentType']]
        return arr
    # node world matrices
    par = {c: i for i, nd in enumerate(j['nodes']) for c in nd.get('children', [])}
    def local(nd):
        if 'matrix' in nd: return np.array(nd['matrix']).reshape(4, 4).T
        t = nd.get('translation', [0, 0, 0]); r = nd.get('rotation', [0, 0, 0, 1]); s = nd.get('scale', [1, 1, 1])
        x, y, z, w = r
        R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                      [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                      [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t; return M
    def world(i):
        M = local(j['nodes'][i])
        while i in par: i = par[i]; M = local(j['nodes'][i]) @ M
        return M
    prims = []
    for ni, nd in enumerate(j['nodes']):
        if 'mesh' not in nd: continue
        W = world(ni); N3 = np.linalg.inv(W[:3, :3]).T
        for p in j['meshes'][nd['mesh']]['primitives']:
            if p.get('mode', 4) != 4: continue
            P = acc(p['attributes']['POSITION']); P = P @ W[:3, :3].T + W[:3, 3]
            Nn = acc(p['attributes']['NORMAL']) @ N3.T if 'NORMAL' in p['attributes'] else None
            if Nn is not None: Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-9)
            I = acc(p['indices']).astype(np.int64).reshape(-1, 3) if 'indices' in p else np.arange(len(P)).reshape(-1, 3)
            prims.append(dict(name=j['meshes'][nd['mesh']].get('name', ''), node=nd.get('name', ''), P=P, N=Nn, I=I))
    return prims

body = load(BODY)
garm = [p for p in load(src) if not p['node'].startswith('Icosphere') and not p['name'].startswith('Icosphere')]
GV = np.concatenate([p['P'] for p in garm]); off = np.cumsum([0] + [len(p['P']) for p in garm])
GF = np.concatenate([p['I'] + off[k] for k, p in enumerate(garm)])
tree = BVHTree.FromPolygons([Vector(v) for v in GV], GF.tolist(), all_triangles=True, epsilon=0.0)

def rays(n):
    # normal + four tilted directions (~25 deg)
    a = np.array([1.0, 0, 0]) if abs(n[0]) < 0.9 else np.array([0, 1.0, 0])
    t1 = np.cross(n, a); t1 /= np.linalg.norm(t1); t2 = np.cross(n, t1)
    k = math.tan(math.radians(25))
    out = [n]
    for t in (t1, -t1, t2, -t2):
        d = n + t * k; out.append(d / np.linalg.norm(d))
    return out

result = []
total_hidden = 0
for p in body:
    P, Nn, I = p['P'], p['N'], p['I']
    cov = np.zeros(len(P), bool)
    for vi in range(len(P)):
        n = Nn[vi]; o = Vector(P[vi] + n * 0.002)
        ok = True
        for d in rays(n):
            hit = tree.ray_cast(o, Vector(d), REACH)
            if hit[0] is None: ok = False; break
        cov[vi] = ok
    # weld split vertices (UV seams) so erosion sees real neighbours
    key = np.round(P / 1e-5).astype(np.int64)
    _, weld = np.unique(key, axis=0, return_inverse=True); weld = weld.ravel()
    wcov = np.ones(weld.max() + 1, bool); np.logical_and.at(wcov, weld, cov)
    # erode one ring: a vertex stays covered only if every neighbour is
    WI = weld[I]
    bad = np.zeros_like(wcov)
    tri_unc = ~wcov[WI].all(axis=1)
    bad[WI[tri_unc].ravel()] = True
    wcov2 = wcov & ~bad
    hide = wcov2[WI].all(axis=1)
    total_hidden += int(hide.sum())
    bits = np.packbits(hide.astype(np.uint8), bitorder='little')
    result.append({'verts': int(len(P)), 'tris': int(len(I)), 'hidden': int(hide.sum()),
                   'hide': base64.b64encode(bits.tobytes()).decode()})
    print(f"  body prim {p['name']} {len(P)} verts: covered {int(cov.sum())}, hidden tris {int(hide.sum())}/{len(I)}")
json.dump({'v': 1, 'body': BODY, 'reach': REACH, 'prims': result}, open(out, 'w'), separators=(',', ':'))
print('mask', out, 'hidden triangles', total_hidden)
