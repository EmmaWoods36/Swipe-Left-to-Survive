# Read a Tripo FBX (binary, one textured mesh) straight from the file and write a plain GLB, without Blender.
# Blender needs ~5.5 GB to import one of these 5-million-face garments (the workspace has 7), so the heavy
# step is done here in numpy (~1 GB), and gltfpack (meshoptimizer) shrinks it with UV seams respected.
#
#   python3 fbx2glb.py <in.fbx> <out.glb>
import sys, struct, zlib, json, os, glob
import numpy as np

def read_fbx(path):
    data = open(path, 'rb').read()
    assert data[:20] == b'Kaydara FBX Binary  ', 'not a binary FBX'
    ver = struct.unpack_from('<I', data, 23)[0]
    wide = ver >= 7500                      # 64-bit record headers from FBX 7.5 on
    hdr = 25 if wide else 13

    def prop(pos):
        t = chr(data[pos]); pos += 1
        if t in 'YCIFDL':
            fmt = {'Y': '<h', 'C': '<?', 'I': '<i', 'F': '<f', 'D': '<d', 'L': '<q'}[t]
            v = struct.unpack_from(fmt, data, pos)[0]; return v, pos + struct.calcsize(fmt)
        if t in 'fdlib':
            n, enc, clen = struct.unpack_from('<III', data, pos); pos += 12
            raw = data[pos:pos + clen]; pos += clen
            if enc == 1: raw = zlib.decompress(raw)
            dt = {'f': '<f4', 'd': '<f8', 'l': '<i8', 'i': '<i4', 'b': '<u1'}[t]
            return np.frombuffer(raw, dtype=dt, count=n), pos
        if t in 'SR':
            n = struct.unpack_from('<I', data, pos)[0]; pos += 4
            return data[pos:pos + n], pos + n
        raise ValueError('prop type ' + t)

    def node(pos):
        if wide: end, nprops, plen = struct.unpack_from('<QQQ', data, pos)
        else: end, nprops, plen = struct.unpack_from('<III', data, pos)
        if end == 0: return None, pos + hdr
        nlen = data[pos + hdr - 1]
        name = data[pos + hdr:pos + hdr + nlen].decode('ascii', 'replace')
        p = pos + hdr + nlen
        props = []
        for _ in range(nprops):
            v, p = prop(p); props.append(v)
        kids = []
        while p < end:
            k, p = node(p)
            if k is None: break
            kids.append(k)
        return {'name': name, 'props': props, 'kids': kids}, end

    pos, top = 27, []
    while pos < len(data) - hdr:
        n, pos = node(pos)
        if n is None: break
        top.append(n)
    return top

def find(n, name):
    for k in n['kids']:
        if k['name'] == name: return k
    return None

def main(src, out):
    top = read_fbx(src)
    objs = next(n for n in top if n['name'] == 'Objects')
    geos = [k for k in objs['kids'] if k['name'] == 'Geometry']
    allP, allUV, allT, voff = [], [], [], 0
    for g in geos:
        V = find(g, 'Vertices')
        if V is None: continue
        P = np.asarray(V['props'][0], dtype=np.float64).reshape(-1, 3)
        idx = np.asarray(find(g, 'PolygonVertexIndex')['props'][0], dtype=np.int64)
        ends = idx < 0
        corner_v = np.where(ends, ~idx, idx)
        # polygon starts/ends -> fan triangulation (Tripo is triangles already; this also covers quads)
        stop = np.nonzero(ends)[0]; start = np.concatenate([[0], stop[:-1] + 1])
        cnt = stop - start + 1
        luv = find(g, 'LayerElementUV')
        uv = np.asarray(find(luv, 'UV')['props'][0], dtype=np.float64).reshape(-1, 2)
        mapping = find(luv, 'MappingInformationType')['props'][0]
        ref = find(luv, 'ReferenceInformationType')['props'][0]
        if b'ByPolygonVertex' in mapping:
            cuv = np.asarray(find(luv, 'UVIndex')['props'][0], dtype=np.int64) if b'Index' in ref else np.arange(len(idx))
        else:  # ByControlPoint / ByVertex
            cuv = corner_v if b'Index' not in ref else np.asarray(find(luv, 'UVIndex')['props'][0])[corner_v]
        tris = []
        for k in range(3, int(cnt.max()) + 1):
            sel = start[cnt >= k]
            tris.append(np.stack([sel, sel + k - 2, sel + k - 1], 1))
        T = np.concatenate(tris)                         # corner indices
        # glTF wants one index per (position, uv) pair
        key = corner_v.astype(np.int64) * (len(uv) + 1) + cuv
        uniq, inv = np.unique(key, return_inverse=True)
        first = np.zeros(len(uniq), np.int64); first[inv] = np.arange(len(inv))
        allP.append(P[corner_v[first]]); allUV.append(uv[cuv[first]])
        allT.append(inv[T] + voff); voff += len(uniq)
    P = np.concatenate(allP).astype(np.float32); UV = np.concatenate(allUV).astype(np.float32)
    T = np.concatenate(allT).astype(np.uint32)
    UV[:, 1] = 1.0 - UV[:, 1]                           # FBX v up -> glTF v down
    # Tripo FBX is Z-up in cm-ish units: normalise to Y-up metres by bbox (fitting rescales anyway)
    up = int(np.argmax(P.max(0) - P.min(0)))
    if up == 2: P = P[:, [0, 2, 1]] * np.array([1, 1, -1], np.float32)
    print('verts', len(P), 'tris', len(T), 'bbox', (P.max(0) - P.min(0)).round(3))
    tex = sorted(glob.glob(os.path.join(os.path.dirname(src), '*.fbm', '*basecolor*')))
    write_glb(out, P, UV, T, tex[0] if tex else None)

def write_glb(out, P, UV, T, tex):
    blobs, views, acc = [], [], []
    def add(arr, target=None):
        b = arr.tobytes(); off = sum(len(x) for x in blobs)
        blobs.append(b + b'\0' * ((4 - len(b) % 4) % 4))
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}
        if target: v['target'] = target
        views.append(v); return len(views) - 1
    acc.append({'bufferView': add(P, 34962), 'componentType': 5126, 'count': len(P), 'type': 'VEC3',
                'min': P.min(0).tolist(), 'max': P.max(0).tolist()})
    acc.append({'bufferView': add(UV, 34962), 'componentType': 5126, 'count': len(UV), 'type': 'VEC2'})
    acc.append({'bufferView': add(T.reshape(-1), 34963), 'componentType': 5125, 'count': T.size, 'type': 'SCALAR'})
    gl = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': 'garment'}],
          'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'TEXCOORD_0': 1}, 'indices': 2, 'material': 0}]}],
          'materials': [{'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.8}, 'doubleSided': True}],
          'accessors': acc, 'bufferViews': views}
    if tex:
        img = open(tex, 'rb').read()
        vi = add(np.frombuffer(img, np.uint8))
        gl['images'] = [{'bufferView': vi, 'mimeType': 'image/jpeg'}]
        gl['textures'] = [{'source': 0}]
        gl['materials'][0]['pbrMetallicRoughness']['baseColorTexture'] = {'index': 0}
    bin_ = b''.join(blobs)
    gl['buffers'] = [{'byteLength': len(bin_)}]
    js = json.dumps(gl).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    with open(out, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(bin_), 0x004E4942)); f.write(bin_)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
