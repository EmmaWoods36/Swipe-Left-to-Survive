"""Give a closet piece its real fabric back (Dec 22). In the fitted pieces every small patch of cloth had shrunk to a pinprick of its picture, so
denim, knit and stitching showed as flat blocks. Each patch still sits at the right place on the picture; this works out from the
patches round it where its corners belong.  python3 slts_uv_mend.py <piece.raw.glb> <out.glb>      (unpack / pack as in slts_mend_all.sh)"""
import sys, os, json, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, slts_hair_lib as L
from scipy.sparse import coo_matrix, csr_matrix
from scipy.sparse.csgraph import connected_components as cc
def raw(path):
    """every mesh of the piece, not only the first (shoes are two)"""
    g, b = L.load(path); out = []
    for n in g['nodes']:
        if 'mesh' not in n: continue
        s, t = np.array(n.get('scale', [1, 1, 1])), np.array(n.get('translation', [0, 0, 0]))
        for p in g['meshes'][n['mesh']]['primitives']: d = {k: L.acc(g, b, p['attributes'][v]).astype(float) for k, v in dict(P='POSITION', N='NORMAL', J='JOINTS_0', W='WEIGHTS_0').items()}; d['P'] = d['P'] * s + t; d['T'] = L.acc(g, b, p['indices'])[:, 0].astype(int).reshape(-1, 3); d['m'] = g['materials'][p['material']]; out.append(d)
    return g, b, out
def mend(P, T, uv, say='', im=None, light=False, fleck=1.6e-4, spare=9.):
    nv = len(P); used = np.zeros(nv, bool); used[T] = True; _, comp = cc(coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), (nv, nv)), directed=False); _, w = np.unique(P.round(5), axis=0, return_inverse=True); w = w.ravel(); nw = w.max() + 1
    # split patches into single faces' centres: a big patch has many honest places on the picture
    nf = len(T); fc = P[T].mean(1); fu = uv[T].mean(1); fw = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2 + 1e-12
    e3 = np.linalg.norm(P[T] - P[np.roll(T, 1, 1)], axis=2); eu = np.linalg.norm(uv[T] - uv[np.roll(T, 1, 1)], axis=2)
    # which neighbouring faces lie side by side on the picture too
    E = np.sort(np.stack([w[T], np.roll(w[T], -1, 1)], -1).reshape(-1, 2), 1); f_ = np.repeat(np.arange(nf), 3); key = E[:, 0].astype(np.int64) * nw + E[:, 1]; o = np.argsort(key, kind='stable'); a, b = o[:-1], o[1:]; k = key[a] == key[b]; i, j = f_[a[k]], f_[b[k]]
    d3 = np.linalg.norm(fc[i] - fc[j], axis=1) + 1e-9; du = np.linalg.norm(fu[i] - fu[j], axis=1); cross = comp[T[i, 0]] != comp[T[j, 0]]; r = du / d3; near = cross & (du < .04) & (r > 0)
    if near.sum() < 50 or not near[cross].mean() > .2: print(say, 'is whole already'); return np.arange(nv), T, uv, None
    S = np.median(r[near]); same = ~cross | ((r < 2.6 * S) & (du < .06))
    # a second look: the local scale of the picture differs from place to place
    adj = coo_matrix((np.ones(same.sum()), (i[same], j[same])), (nf, nf)).tocsr(); adj = adj + adj.T; ls = np.full(nf, S); g_ = cross & same
    for _ in range(2):
        num = np.bincount(np.r_[i[g_], j[g_]], np.r_[r[g_], r[g_]], nf); den = np.bincount(np.r_[i[g_], j[g_]], minlength=nf); loc = np.where(den > 0, num / np.maximum(den, 1), S); m = adj + csr_matrix((np.ones(nf), (np.arange(nf), np.arange(nf))), (nf, nf)); m.data[:] = 1; cnt = np.asarray(m.sum(1)).ravel()
        for _ in range(3): loc = (m @ loc) / cnt
        ls = np.clip(loc, S * .25, S * 4); same = ~cross | ((r < 2.4 * np.maximum(ls[i], ls[j])) & (du < .08)); g_ = cross & same; adj = coo_matrix((np.ones(same.sum()), (i[same], j[same])), (nf, nf)).tocsr(); adj = adj + adj.T
    nc, chart = cc(adj, directed=False)
    # flecks: little scraps that point at some other part of the picture, darker (or lighter) than all the cloth round them
    if im is not None:
        px = im[(fu[:, 1] % 1 * im.shape[0]).astype(int) % im.shape[0], (fu[:, 0] % 1 * im.shape[1]).astype(int) % im.shape[1]].astype(float); lum = np.log(px @ [.07, .72, .21] + 6); every = coo_matrix((np.ones(len(i)), (i, j)), (nf, nf)).tocsr(); every = every + every.T; ca = np.bincount(chart, fw, nc); small = ca[chart] < fleck; k_ = (~small).astype(float) * fw + small * fw * .02; a_, w_ = lum * k_, k_.copy()
        for _ in range(10): a_, w_ = every @ a_ + a_, every @ w_ + w_; n_ = w_.max() + 1e-30; a_, w_ = a_ / n_, w_ / n_
        around = a_ / np.maximum(w_, 1e-300); odd = small & (fc[:, 1] < spare) & np.isfinite(around) & ((lum < around - .32) | (light & (np.abs(lum - around) > .20))); good = np.where(~odd & (np.abs(lum - around) < .15))[0]
        if odd.any() and len(good) > 50:
            from scipy.spatial import cKDTree
            oi = np.where(odd)[0]; dn, qn = cKDTree(fc[good]).query(fc[oi], k=40); nb_ = good[qn]; same_ = chart[nb_] == chart[nb_[:, :1]]; wq = same_ / (dn + .002) ** 2; wq /= wq.sum(1, keepdims=True); mid = (fc[nb_] * wq[..., None]).sum(1); mu = (fu[nb_] * wq[..., None]).sum(1); dc, du_ = fc[nb_] - mid[:, None], fu[nb_] - mu[:, None]; Ac = np.einsum('nk,nki,nkj->nij', wq, dc, dc); Ac += np.eye(3) * (np.trace(Ac, axis1=1, axis2=2)[:, None, None] * .03 + 1e-12); Bc = np.einsum('nk,nki,nkj->nij', wq, dc, du_); AF = np.linalg.solve(Ac, Bc); cor = P[T[oi]] - mid[:, None]; cor *= np.minimum(1, .022 / np.linalg.norm(cor, axis=2, keepdims=True).clip(1e-9)); FIX = (oi, mu[:, None] + np.einsum('nki,nij->nkj', cor, AF))      # the cloth next to it carried on across
        else: FIX = None
        print(say, 'flecks', int(odd.sum()))
    else: FIX = None
    # every corner of every chart: fit the picture to the cloth over the faces round it
    pair = chart[np.repeat(np.arange(nf), 3)].astype(np.int64) * nw + w[T].reshape(-1); up, pi = np.unique(pair, return_inverse=True); pi = pi.ravel(); npair = len(up); vw = (up % nw).astype(int); pos = np.zeros((nw, 3)); pos[w] = P
    I1 = csr_matrix((np.ones(nf * 3), (pi, np.repeat(np.arange(nf), 3))), (npair, nf)); I2 = I1 @ adj; I2.data[:] = 1; I3 = I2 @ adj; I3.data[:] = 1; W = I1 * 1.0 + I2 * .30 + I3 * .06; W = W.tocsr() @ csr_matrix((fw, (np.arange(nf), np.arange(nf))), (nf, nf)); W = W.tocoo(); rel = fc[W.col] - pos[vw[W.row]]; dist2 = (rel ** 2).sum(1); h2 = np.bincount(W.row, W.data * dist2, npair) / np.bincount(W.row, W.data, npair) + 1e-12; wt = W.data * np.exp(-dist2 / (1.2 * h2[W.row])); wt /= np.bincount(W.row, wt, npair)[W.row]
    A = np.zeros((npair, 4, 4)); B = np.zeros((npair, 4, 2)); q = np.c_[np.ones(len(rel)), rel]
    for x in range(4):
        for y in range(4): A[:, x, y] = np.bincount(W.row, wt * q[:, x] * q[:, y], npair)
        for y in range(2): B[:, x, y] = np.bincount(W.row, wt * q[:, x] * fu[W.col, y], npair)
    lam = (A[:, 1, 1] + A[:, 2, 2] + A[:, 3, 3]) * .012 + 1e-12
    for x in (1, 2, 3): A[:, x, x] += lam
    sol = np.linalg.solve(A, B)[:, 0]; mean = np.stack([np.bincount(W.row, wt * fu[W.col, y], npair) for y in range(2)], 1); off = sol - mean; ln = np.linalg.norm(off, axis=1); cap = 2.2 * np.sqrt(h2) * np.bincount(W.row, wt * ls[W.col], npair); sol = mean + off * np.minimum(1, cap / np.maximum(ln, 1e-12))[:, None]
    # points may now belong to two charts: give each its own copy
    if FIX is not None and len(FIX[0]):                                            # give each fleck the cloth beside it
        n0 = npair; m_ = len(FIX[0]); pi = pi.reshape(-1, 3).copy(); pi[FIX[0]] = n0 + np.arange(m_ * 3).reshape(-1, 3); pi = pi.ravel(); sol = np.concatenate([sol, FIX[1].reshape(-1, 2)]); npair = n0 + m_ * 3
    vp = T.reshape(-1).astype(np.int64) * npair + pi; uvp, inv = np.unique(vp, return_inverse=True); src = (uvp // npair).astype(int); out = sol[(uvp % npair).astype(int)]; area = lambda u, t: (lambda a, b: np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]).sum() / 2)(u[t[:, 1]] - u[t[:, 0]], u[t[:, 2]] - u[t[:, 0]]); before = area(uv, T); T2 = inv.reshape(-1, 3); after = area(out, T2); print(say, 'charts', nc, 'picture used %.1f%% -> %.1f%%' % (before * 100, after * 100)); 
    # the light: every patch had its own direction too, which made the cloth look faceted. One smooth direction, except over real creases
    fnm = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); un = fnm / np.linalg.norm(fnm, axis=1, keepdims=True).clip(1e-12); ns = np.zeros((nw, 3)); [np.add.at(ns, w[T[:, c]], fnm) for c in range(3)]
    WF = csr_matrix((np.ones(nf * 3), (w[T].reshape(-1), np.repeat(np.arange(nf), 3))), (nw, nf)); c_ = (csr_matrix((np.ones(nf * 3), (np.arange(nf * 3), w[T].reshape(-1))), (nf * 3, nw)) @ WF).tocoo(); ok = (un[c_.row // 3] * un[c_.col]).sum(1) > .45; cn = np.zeros((nf * 3, 3)); [cn.__setitem__((slice(None), a_), np.bincount(c_.row[ok], fnm[c_.col[ok], a_], nf * 3)) for a_ in range(3)]; vn = np.zeros((len(src), 3)); [vn.__setitem__((slice(None), a_), np.bincount(inv.ravel(), cn[:, a_], len(src))) for a_ in range(3)]; vn /= np.linalg.norm(vn, axis=1, keepdims=True).clip(1e-12); return src, T2, out, vn
def iron(P, T, y0, y1):
    """trouser legs with dents behind the thighs: round each leg the outline is made even, by angle and height"""
    from scipy.ndimage import gaussian_filter, distance_transform_edt
    P = P.copy(); VN = np.zeros_like(P); fn_ = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); _, w_ = np.unique(P.round(5), axis=0, return_inverse=True); w_ = w_.ravel(); acc_ = np.zeros((w_.max() + 1, 3)); [np.add.at(acc_, w_[T[:, c]], fn_) for c in range(3)]; VN = acc_[w_]; VN /= np.linalg.norm(VN, axis=1, keepdims=True).clip(1e-12); lx, lz = np.interp(P[:, 1], [.101, .342, .545], [.124, .082, .055]), np.interp(P[:, 1], [.101, .342, .545], [-.013, .021, .013]); s = np.where(P[:, 0] > 0, 1., -1.); dx, dz = P[:, 0] - s * lx, P[:, 2] - lz; r = np.hypot(dx, dz); th = np.arctan2(dx * s, dz); H_, A_ = 90, 72; ya, yb = y0 - .05, y1 + .05
    for sd in (1., -1.):
        c = P[T].mean(1); t = T[(c[:, 0] * sd > .004) & (c[:, 1] > ya) & (c[:, 1] < yb)]; w = np.random.default_rng(0).dirichlet([1, 1, 1], (len(t), 12)); q = (w[..., None] * P[t][:, None]).sum(2).reshape(-1, 3); qx, qz = q[:, 0] - sd * np.interp(q[:, 1], [.101, .342, .545], [.124, .082, .055]), q[:, 2] - np.interp(q[:, 1], [.101, .342, .545], [-.013, .021, .013]); R = np.full((H_, A_), -1.); i = ((q[:, 1] - ya) / (yb - ya) * H_).astype(int).clip(0, H_ - 1); a = ((np.arctan2(qx * sd, qz) / (2 * np.pi) % 1) * A_).astype(int) % A_; np.maximum.at(R, (i, a), np.hypot(qx, qz)); bad = R < 0; ix = distance_transform_edt(bad, return_distances=False, return_indices=True); R = R[tuple(ix)]; G = gaussian_filter(R, (14, 5), mode=('nearest', 'wrap')); dl = gaussian_filter(G - R, (1.0, .8), mode=('nearest', 'wrap'))
        k = (P[:, 0] * sd > .004) & (P[:, 1] > ya) & (P[:, 1] < yb); u = (P[k, 1] - ya) / (yb - ya) * H_ - .5; v = (th[k] / (2 * np.pi) % 1) * A_ - .5; from scipy.ndimage import map_coordinates; d = map_coordinates(dl, [u, v], order=1, mode='grid-wrap'); even = map_coordinates(G, [u, v], order=1, mode='grid-wrap') - .0008 - r[k]; faces = (VN[k, 0] * dx[k] + VN[k, 2] * dz[k]) / r[k].clip(1e-5) > .1; d = np.where(faces & (np.abs(even) < .030), even, d - .004)      # the outside of the cloth goes onto the even outline, its inside stays below
        f = np.clip((P[k, 1] - y0) / .04, 0, 1) * np.clip((y1 - P[k, 1]) / .03, 0, 1) * np.clip((np.cos(th[k] - np.pi) + .35) / .6, 0, 1) * np.clip((np.abs(P[k, 0]) - .012) / .02, 0, 1); outer = np.clip((r[k] - .028) / .012, 0, 1); d = d * f * outer; rr = r[k].clip(1e-5); P[k, 0] += dx[k] / rr * d; P[k, 2] += dz[k] / rr * d
    return P
def main(src_, dst, *o_):
    opt = dict(a.split('=') for a in o_)
    g, blob = L.load(src_); blob = bytearray(blob); _, _, H = raw(src_); node = [n for n in g['nodes'] if 'mesh' in n][0]
    def view(data):
        while len(blob) % 4: blob.append(0)
        g['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}); blob.extend(data); return len(g['bufferViews']) - 1
    def accessor(a, like, mm=False):
        e = {'bufferView': view(a.tobytes()), 'componentType': like['componentType'], 'count': len(a), 'type': like['type']}
        if like.get('normalized'): e['normalized'] = True
        if mm: e['min'], e['max'] = a.min(0).astype(float).tolist(), a.max(0).astype(float).tolist()
        g['accessors'].append(e); return len(g['accessors']) - 1
    def rawacc(i):
        a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]; dt = np.dtype(L.CT[a['componentType']]); nc = L.NC[a['type']]; off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride') or dt.itemsize * nc; v = np.frombuffer(bytes(blob[off:off + st * (a['count'] - 1) + dt.itemsize * nc]), np.uint8); return np.lib.stride_tricks.as_strided(v, (a['count'], dt.itemsize * nc), (st, 1)).copy().view(dt)
    pairs = [(n, p) for n in g['nodes'] if 'mesh' in n for p in g['meshes'][n['mesh']]['primitives']]; assert len(pairs) == len(H); XF = {i: dict((m.get('pbrMetallicRoughness', {}).get('baseColorTexture', {}).get('extensions') or {}).get('KHR_texture_transform', {})) for i, m in enumerate(g['materials'])}      # shoes come as two meshes that share a material
    for (node, p), d in zip(pairs, H):
        pb = d['m']['pbrMetallicRoughness']; t = pb.get('baseColorTexture')
        if 'iron' in opt: IP = iron(d['P'], d['T'], *map(float, opt['iron'].split(','))); d['P'] = IP; S0, T0 = np.array(node.get('scale', [1, 1, 1])), np.array(node.get('translation', [0, 0, 0])); p['attributes'] = dict(p['attributes']); p['attributes']['POSITION'] = accessor(((IP - T0) / S0).astype('<f4'), {'componentType': 5126, 'type': 'VEC3'}, True)
        if not t or d['m']['name'].startswith('Amy_'): continue
        x = XF[p['material']]; k = 'TEXCOORD_%d' % x.get('texCoord', t.get('texCoord', 0)); im = cv2.imdecode(np.frombuffer(L.image_bytes(g, bytes(blob), t['index'])[0], np.uint8), 1); uv = L.acc(g, bytes(blob), p['attributes'][k]).astype(float) * np.array(x.get('scale', [1, 1])) + np.array(x.get('offset', [0, 0])); s, T2, out, vn = mend(d['P'], d['T'], uv, d['m']['name'][:24], cv2.blur(im, (3, 3)), opt.get('light') == '1', float(opt.get('fleck', 1.6)) * 1e-4, float(opt.get('spare', 9)))
        def move(at, mm):
            for n in list(at):
                if n == k: continue
                i = at[n]; at[n] = accessor(rawacc(i)[s], g['accessors'][i], mm and n == 'POSITION')
        p['attributes'] = dict(p['attributes']); move(p['attributes'], True)
        for tg in p.get('targets', []): move(tg, True)
        p['attributes'].update({'NORMAL': accessor(vn.astype('<f4'), {'componentType': 5126, 'type': 'VEC3'})} if vn is not None else {}); p['attributes'][k] = accessor(out.astype('<f4'), {'componentType': 5126, 'type': 'VEC2'}); p['indices'] = accessor(T2.reshape(-1, 1).astype('<u4'), {'componentType': 5125, 'type': 'SCALAR'})
        def strip(o):
            if isinstance(o, dict):
                if 'index' in o and 'extensions' in o: o['extensions'].pop('KHR_texture_transform', None); o['extensions'] or o.pop('extensions')
                for v in list(o.values()): strip(v)
            elif isinstance(o, list): [strip(v) for v in o]
        strip(g['materials'][p['material']])
        if opt.get('one') == '1': g['materials'][p['material']]['doubleSided'] = False      # the inside of the cloth showed in patches where it is pressed through the outside
    if 'lift' in opt:                                                          # heavy shadows painted into the cloth
        done = set()
        for m in g['materials']:
            t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
            if not t or g['textures'][t['index']]['source'] in done: continue
            i = g['images'][g['textures'][t['index']]['source']]; done.add(g['textures'][t['index']]['source']); im = cv2.imdecode(np.frombuffer(L.image_bytes(g, bytes(blob), t['index'])[0], np.uint8), 1).astype(np.float32); lu = im @ np.array([.07, .72, .21], np.float32) + 1; md = np.percentile(lu, 60); lo = cv2.GaussianBlur(lu, (0, 0), 12); k = np.clip(md * .93 / lo, 1, 6) ** float(opt['lift']); im = np.clip(im * k[..., None], 0, 255).astype(np.uint8); i['bufferView'] = view(cv2.imencode('.jpg', im, [1, 93])[1].tobytes()); i['mimeType'] = 'image/jpeg'
    while len(blob) % 4: blob.append(0)
    g['buffers'] = [{'byteLength': len(blob)}]; js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(dst, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
if __name__ == '__main__': main(*sys.argv[1:])
