"""Three closet pieces were too badly shaped to mend (Dec 22). They are made new here, on her own outline, moving exactly as she does:
python3 slts_rebuild.py joggers|cargos|varsity <doll.raw.glb> <out.glb> <new mask.json>
Run slts_lining.py once first: it keeps her outline in _work/body_wrap_78.npz."""
import sys, os, json, base64; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, slts_hair_lib as L
from scipy.sparse import coo_matrix, csr_matrix
from scipy.spatial import cKDTree
kind, doll, dst, maskf = sys.argv[1:5]; z = np.load(L.WORK + 'body_wrap_78.npz'); P, F, D = z['v'], z['F'], z['D']; rng = np.random.default_rng(3)
gb, bb = L.load(doll); bn = [gb['nodes'][j]['name'] for j in gb['skins'][0]['joints']]; _, _, names, JP = L.base_skeleton(); D = D[:, [bn.index(x) for x in names]]; col_ = lambda ks: np.array([any(k in x for k in ks) for x in names]); arm = D[:, col_(('Arm', 'Hand'))].sum(1); jp = lambda e: JP[[i for i, x in enumerate(names) if x.endswith(e)][0]]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
if kind == 'varsity': keep = P[F][..., 1].min(1) > .55; keep |= arm[F].mean(1) > .5
else: keep = (arm[F].max(1) < .5) & (P[F][..., 1].max(1) < .64)
A, F = L.compact(dict(P=P, D=D, a=arm), F[keep]); P, D, arm = A['P'], A['D'], A['a']; nv = len(P)
def graph(P, F):
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); d, i = cKDTree(P).query(P, k=5); a = np.repeat(np.arange(len(P)), 4); b = i[:, 1:].ravel(); k = (d[:, 1:].ravel() < .0035) & (np.abs(arm[a] - arm[b]) < .3); E = np.concatenate([E, np.stack([a, b], 1)[k]]); G = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (len(P),) * 2).tocsr(); G = G + G.T; G.data[:] = 1; return csr_matrix((1 / np.asarray(G.sum(1)).ravel().clip(1), (np.arange(len(P)),) * 2), (len(P),) * 2) @ G
M = graph(P, F); N = L.vertex_normals(P, F)
for _ in range(40): N = N * .4 + (M @ N) * .6; N /= np.linalg.norm(N, axis=1, keepdims=True).clip(1e-9)
S = P.copy()                                                                       # her outline with the small dips ironed out, as cloth would hang
for _ in range({'varsity': 60}.get(kind, 420)): S = S * .5 + (M @ S) * .5
out = ((S - P) * N).sum(1); X, Y, Z = P.T; h = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255.; lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
legx = np.interp(Y, [.101, .342, .545], [.124, .082, .055]); legz = np.interp(Y, [.101, .342, .545], [-.013, .021, .013]); sx = np.sign(X); la = np.arctan2((np.abs(X) - legx), Z - legz)      # angle round the leg: 0 front, +90 outside
C = np.ones((nv, 3)); rib = np.zeros(nv); keepv = np.full(nv, 1.); extra = []
line = lambda v, w: np.exp(-(v / w) ** 2)
def folds(phase, n=3.): return np.sin(la * 2 + Y * 95 + phase) * np.sin(Y * 41 + la * 1.3 + phase * 2)
if kind in ('joggers', 'cargos'):
    base = lin(h('#cf8089' if kind == 'joggers' else '#e07f9c')); TOP, BOT = .604, .070; inner = np.clip((.034 - np.abs(X)) / .034, 0, 1) * (Y < .56); off = np.interp(Y, [.07, .088, .100, .130, .22, .34, .48, .56, .585, .61], [.0065, .0075, .013, .022, .019, .016, .013, .010, .0055, .005] if kind == 'joggers' else [.0065, .0075, .014, .027, .026, .024, .018, .011, .0055, .005]); off = off * (1 - .75 * inner)
    f = folds(sx * .6) * sm(.09, .13, Y) * (1 - sm(.50, .57, Y)); gather = np.cos(la * 15) * .0018 * (np.exp(-((Y - .118) / .014) ** 2)); g2 = np.cos(np.arctan2(X, Z) * 34) * .0012 * np.exp(-((Y - .566) / .012) ** 2); off += (.0024 if kind == 'joggers' else .0030) * f + gather + g2; C = base * np.exp(.10 * f + .10 * gather / .0018 + .06 * g2 / .0012)[:, None]; keepv = np.minimum(TOP - Y, Y - BOT); rib = np.maximum(Y > .5775, Y < .0985).astype(float); C *= (1 - .22 * line(Y - .5765, .0016) - .22 * line(Y - .0995, .0016))[:, None]
    crease = line(np.abs(X), .0028) * (Y > .47) * (Y < .575); C *= (1 - .22 * crease)[:, None]
    slant = line((np.abs(X) - .062) - (.573 - Y) * .55, .0022) * (Y > .505) * (Y < .573) * (Z > .0); C *= (1 - .30 * slant)[:, None]; off -= .0012 * slant
    if kind == 'joggers': C *= np.exp(.05 * np.sin(X * 60 + Y * 22) * np.sin(Y * 31 - Z * 40))[:, None]      # velour catches the light in patches
    else:
        o = la - np.pi / 2; w_ = np.abs((o + np.pi) % (2 * np.pi) - np.pi); inbox = lambda a0, y0, y1, e=.0022: sm(-e, e, (a0 - w_) * .075) * sm(-e, e, Y - y0) * sm(-e, e, y1 - Y); body_ = inbox(.60, .330, .425); flap = inbox(.64, .408, .438); off += .0055 * body_ + .0040 * flap; edge = 4 * body_ * (1 - body_); ef = 4 * flap * (1 - flap); C *= (1 - .30 * np.clip(edge, 0, 1) * (1 - flap) - .28 * np.clip(ef, 0, 1))[:, None]; pleat = line(w_, .03) * body_ * (1 - flap); C *= (1 - .22 * pleat)[:, None]; off -= .0015 * pleat
        bp = [sm(-.002, .002, .026 - np.abs(np.abs(X) - .048)) * sm(-.002, .002, Y - .495) * sm(-.002, .002, .545 - Y) * (Z < -.01)][0]; C *= (1 - .28 * np.clip(4 * bp * (1 - bp), 0, 1))[:, None]; off += .0016 * bp; knee = line(Y - .300, .0018); C *= (1 - .20 * knee)[:, None]
    D_ = np.maximum(np.clip(out, 0, .032) + off * np.where((Z < 0) & (Y > .46), .85, 1), .0045)
else:
    PINK, WHITE = lin(h('#f08fb6')), lin(h('#f4efe9')); wrist = 0; s_ = np.zeros(nv); u_ = np.zeros(nv)
    for sd in ('Left', 'Right'):
        a, e, hd = jp(sd + 'Arm'), jp(sd + 'ForeArm'), jp(sd + 'Hand'); l1, l2 = np.linalg.norm(e - a), np.linalg.norm(hd - e); u1, u2 = (e - a) / l1, (hd - e) / l2; q = P - e; mine = np.sign(X) == np.sign(a[0]); t = np.where(q @ (u1 + u2) < 0, q @ u1, q @ u2); s_ = np.where(mine, t + l1, s_); ax = np.cross(u1, [0, 0, 1.]); ax /= np.linalg.norm(ax); ay = np.cross(u1, ax); c = e + np.where(t[:, None] < 0, t[:, None] * u1, t[:, None] * u2); r = P - c; u_ = np.where(mine, np.arctan2(r @ ay, r @ ax), u_); LEN = l1 + l2
    sl = arm > .5; HEM = .597; ang = np.arctan2(X, Z - .012); toneck = np.hypot(X, (Z + .012) * 1.0) - np.interp(Z, [-.06, .0, .06], [.046, .050, .044]); front = (Z > .0) & ~sl; NY = np.interp(Z, [-.045, -.01, .03], [.757, .748, .712])
    off = np.where(sl, np.interp(s_, [0, .03, LEN * .5, LEN - .045, LEN - .026, LEN - .020, LEN], [.010, .013, .016, .021, .013, .0065, .006]), np.interp(Y, [.597, .6195, .628, .66, .70, .76], [.0060, .0075, .0155, .0135, .0095, .0075])); wv = np.where(sl, np.sin(u_ * 2 + s_ * 120) * np.sin(s_ * 52 + u_) * .0026 * sm(.0, .05, s_) * (1 - sm(LEN - .05, LEN - .024, s_)), np.sin(ang * 5 + Y * 60) * np.sin(Y * 45 + ang * 2) * .0014 * (Y < .69)); g_ = np.where(sl, np.cos(u_ * 14) * .0017 * np.exp(-((s_ - LEN + .036) / .011) ** 2), np.cos(ang * 26) * .0014 * np.exp(-((Y - .632) / .009) ** 2)); off = off + wv + g_
    white = sm(-.002, .002, s_ - .016) * sm(.42, .52, arm); C = PINK * (1 - white[:, None]) + WHITE * white[:, None]; C *= np.exp(30 * wv + 45 * g_)[:, None]
    band = np.where(sl, s_ - (LEN - .024), (HEM + .0225) - Y); inb = band > 0; stripe = np.zeros(nv); b0 = np.where(sl, s_ - (LEN - .024), Y - HEM); [stripe.__iadd__(sm(-.0012, .0012, .0024 - np.abs(b0 - c0))) for c0 in ((.0075, .0150) if True else ())]; C = np.where(inb[:, None], PINK * (1 - stripe[:, None]) + WHITE * stripe[:, None], C); rib = inb.astype(float); C *= (1 - .22 * line(band, .0016))[:, None]
    nb = (toneck < .0145) & (Y > NY + .004) & ~sl; st2 = sm(-.0012, .0012, .0022 - np.abs(toneck - .0070)); C = np.where(nb[:, None], PINK * (1 - st2[:, None]) + WHITE * st2[:, None], C); rib = np.maximum(rib, nb); off += .0035 * (1 - sm(.010, .016, toneck)) * (Y > NY + .004) * ~sl
    seam = line(s_ - .016, .0016) * (arm > .3); C *= (1 - .20 * seam)[:, None]; hx, hy = (X - .058) / .0125, (Y - .706) / .0125; heart = (hx ** 2 + hy ** 2 - 1) ** 3 - hx ** 2 * hy ** 3; ht = sm(.12, -.12, heart) * (Z > 0) * ~sl * (np.abs(hx) < 2) * (np.abs(hy) < 2); C = C * (1 - ht[:, None]) + WHITE * ht[:, None]
    pk = line((np.abs(X) - .072) + (.660 - Y) * .35, .0022) * (Y > .636) * (Y < .664) * front; C = C * (1 - pk[:, None]) + WHITE * pk[:, None]
    gap = np.interp(Y, [.597, .64, .70, .74, .765], [.030, .034, .037, .034, .030]); op = np.where(front, np.abs(X) - gap, 1.); placket = np.where(front, sm(.0085, .0065, op) * (Y > HEM + .0225) * (toneck > .0145), 0); C = C * (1 - placket[:, None]) + WHITE * placket[:, None]; keepv = np.minimum.reduce([np.where(sl, LEN - .001 - s_, Y - HEM), op, np.where(sl, 1., np.where(Y > NY, toneck, 1.))]); D_ = np.clip(out, -.001, .008) * (1 - front * .4) + off
for _ in range(2): D_ = D_ * .6 + (M @ D_) * .4
Q = P + N * D_[:, None]
if kind == 'varsity': bridge = (Z > 0) & (arm < .5); f0 = Q[:, 2].copy()
def clip(A, T, gv):
    add = {k: [] for k in A}; n = len(A['P']); memo = {}; o = []
    def cut(a, b):
        key = (a, b) if a < b else (b, a)
        if key not in memo:
            t = gv[a] / (gv[a] - gv[b]); memo[key] = n + len(add['P']); [add[k].append(A[k][a] * (1 - t) + A[k][b] * t) for k in A]
        return memo[key]
    for tri in T:
        s = [gv[v] >= 0 for v in tri]; k = sum(s)
        if k == 3: o.append(tuple(tri)); continue
        if k == 0: continue
        i = s.index(True) if k == 1 else s.index(False); a, b, c = tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]
        if k == 1: o.append((a, cut(a, b), cut(a, c)))
        else: ab, ac = cut(a, b), cut(a, c); o += [(ab, b, c), (ab, c, ac)]
    return L.compact({k: np.concatenate([A[k], np.array(add[k])]) if add[k] else A[k] for k in A}, np.array(o))
if kind == 'varsity': tu, tv = np.where(arm > .5, u_ / (2 * np.pi) * 5, ang / (2 * np.pi) * 11), np.where(arm > .5, s_ * 24, Y * 24)
else: leg = Y < .49; tu, tv = np.where(leg, la * sx / (2 * np.pi) * 6, np.arctan2(X, Z) / (2 * np.pi) * 12), Y * 24
PER = np.where(arm > .5, 5., 11.) if kind == 'varsity' else np.where(Y < .49, 6., 12.); K, FT = clip(dict(P=Q, B=P + N * .0022, D=D, C=C, r=rib, u=tu, v=tv, per=PER), F, keepv)
VN = L.vertex_normals(K['P'], FT); _, wi = np.unique(K['P'].round(5), axis=0, return_inverse=True); wi = wi.ravel(); vs = np.zeros((wi.max() + 1, 3)); np.add.at(vs, wi, VN); tk = cKDTree(K['P']); di, ii = tk.query(K['P'], k=8); wv_ = np.exp(-(di / .003) ** 2) * ((VN[ii] * VN[:, None]).sum(-1) > .3); VN = (VN[ii] * wv_[..., None]).sum(1); VN /= np.linalg.norm(VN, axis=1, keepdims=True).clip(1e-9)
# the edges turn in towards her, so the cloth has a thickness
wF = wi[FT]; e = np.concatenate([FT[:, [0, 1]], FT[:, [1, 2]], FT[:, [2, 0]]]); we = np.concatenate([wF[:, [0, 1]], wF[:, [1, 2]], wF[:, [2, 0]]]); key = np.sort(we, 1); _, inv, cnt = np.unique(key[:, 0].astype(np.int64) * (wi.max() + 1) + key[:, 1], return_inverse=True, return_counts=True); rim = e[cnt[inv.ravel()] == 1]; ru, rv = np.unique(rim, return_inverse=True); rv = rv.reshape(-1, 2); n0 = len(K['P']); lip = K['P'][ru] * .35 + K['B'][ru] * .65; near = np.linalg.norm(K['P'][ru] - K['B'][ru], axis=1) < .05
allk = {k: np.concatenate([v, v[ru]]) for k, v in K.items()}; allk['P'][n0:] = lip; VN = np.concatenate([VN, VN[ru]]); FT = np.concatenate([FT, np.stack([rim[:, 1], rim[:, 0], n0 + rv[:, 0]], 1), np.stack([rim[:, 1], n0 + rv[:, 0], n0 + rv[:, 1]], 1)])
# picture: soft cloth in the top half, knitted ribs in the bottom half
n = 512; no = lambda s: (lambda a: (a - a.mean()) / a.std())(cv2.GaussianBlur(np.tile(rng.standard_normal((n // 2, n)).astype(np.float32), (3, 3)), (0, 0), s)[n // 2:n, n:2 * n]); soft = 232 + 5 * no(.8) + 4 * no(3) + (3 * no(14) if kind == 'joggers' else 0); ribs = 205 + 42 * np.abs(np.sin(np.arange(n) / n * np.pi * 8))[None] ** .7 + 4 * no(1); tex = np.clip(np.concatenate([soft, np.broadcast_to(ribs, (n // 2, n))]), 0, 255).astype(np.uint8); jpg = cv2.imencode('.jpg', cv2.cvtColor(tex, cv2.COLOR_GRAY2BGR), [1, 92])[1].tobytes()
isr = allk['r'][FT].mean(1) > .5; per = allk['per'][FT].max(1); uu = allk['u'][FT].copy(); uu = np.where(uu - uu[:, :1] > per[:, None] / 2, uu - per[:, None], np.where(uu - uu[:, :1] < -per[:, None] / 2, uu + per[:, None], uu)); fr = allk['v'][FT]; tri_ = lambda v: np.abs((v % 2) - 1); vv = np.where(isr[:, None], .5 + .06 + .38 * tri_(fr), .03 + .44 * tri_(fr)); ku = np.stack([FT.reshape(-1).astype(float), uu.reshape(-1).round(4), vv.reshape(-1).round(4)], 1); _, fi, iv = np.unique(ku, axis=0, return_index=True, return_inverse=True); src = FT.reshape(-1)[fi]; T2 = iv.reshape(-1, 3); UV = ku[fi, 1:]
J, W = L.top4(allk['D'][src]); C4 = np.c_[(allk['C'][src] / .80).clip(0, 1), np.ones(len(src))]; prims = [dict(P=allk['P'][src], N=VN[src], UV=UV, T=T2, J=J, W=W, C=C4, name='Amy_Rebuilt', jpg=jpg, color=None, rough={'joggers': .72, 'cargos': .85}.get(kind, .8), double=True)]
# small parts: drawstring, buttons
def near_w(c, k=40): d, i = tk.query(c, k=k); w = 1 / (d + .003); return (K['D'][i] * w[:, None]).sum(0) / w.sum()
def tube(pts, r, colour, m=8):
    pts = np.array(pts); t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); a = np.cross(t, [0, 0, 1.]); a /= np.linalg.norm(a, axis=1, keepdims=True).clip(1e-6); b = np.cross(t, a); th = np.arange(m) * 2 * np.pi / m; V = (pts[:, None] + r * (np.cos(th)[None, :, None] * a[:, None] + np.sin(th)[None, :, None] * b[:, None])).reshape(-1, 3); T = np.array([f for i in range(len(pts) - 1) for j in range(m) for f in ((i * m + j, (i + 1) * m + j, i * m + (j + 1) % m), (i * m + (j + 1) % m, (i + 1) * m + j, (i + 1) * m + (j + 1) % m))]); Dw = np.stack([near_w(p) for p in pts]); J, W = L.top4(np.repeat(Dw, m, 0)); prims.append(dict(P=V, N=(V - np.repeat(pts, m, 0)), T=T, J=J, W=W, name='Amy_Cord', color=(*colour, 1), rough=.7, double=True))
def onfront(x, y): k = K['P'][(np.abs(K['P'][:, 0] - x) < .004) & (np.abs(K['P'][:, 1] - y) < .004) & (K['P'][:, 2] > 0)]; return k[:, 2].max() if len(k) else .06
if kind != 'varsity':
    for s in (-1, 1):
        q = [(s * (.004 + .012 * np.sin(t * 2.6)), .584 - .046 * t, 0) for t in np.linspace(0, 1, 16)]; tube([(x, y, onfront(x, y) + .0022) for x, y, _ in q], .0017, (.95, .90, .88))
        lp = [(s * (.002 + .015 * np.sin(t * np.pi)), .586 + .0065 * np.sin(t * 2 * np.pi), 0) for t in np.linspace(0, 1, 18)]; tube([(x, y, onfront(x, min(y, .598)) + .0026) for x, y, _ in lp], .0016, (.95, .90, .88))
else:
    for y in (.6085, .640, .668, .694, .718):
        x = np.interp(y, [.597, .64, .70, .74], [.030, .034, .037, .034]) + .0045; zf = onfront(x, y); th = np.arange(16) * 2 * np.pi / 16; c = np.array([x, y, zf + .0004]); nn = np.array([.25, 0, 1.]); nn /= np.linalg.norm(nn); a = np.cross([0, 1, 0], nn); V = np.concatenate([c + .0036 * (np.cos(th)[:, None] * a + np.sin(th)[:, None] * [0, 1, 0]) - nn * .002, c + .0032 * (np.cos(th)[:, None] * a + np.sin(th)[:, None] * [0, 1, 0]) + nn * .0014, [c + nn * .0018]]); T = np.array([f for i in range(16) for f in ((i, (i + 1) % 16, 16 + i), ((i + 1) % 16, 16 + (i + 1) % 16, 16 + i), (16 + i, 16 + (i + 1) % 16, 32))]); J, W = L.top4(np.tile(near_w(c), (33, 1))); prims.append(dict(P=V, N=L.vertex_normals(V, T), T=T, J=J, W=W, name='Amy_Snap', color=(.75, .62, .40, 1), rough=.3, double=True))
L.write_part(dst, prims, 'Amy_Rebuilt'); print(kind, len(T2), 'triangles')
# hide the skin beneath
g0, b0 = L.load(L.BASE_GLB); nb = [x for x in g0['nodes'] if x.get('name') == 'Amy_Body'][0]; tr = cKDTree(P); res = {'v': 1, 'body': 'assets/3d/characters/amy/amy_dressup_v2.glb', 'reach': .03, 'prims': []}
for p in g0['meshes'][nb['mesh']]['primitives']:
    Xb = L.acc(g0, b0, p['attributes']['POSITION']).astype(float); I = L.acc(g0, b0, p['indices']).reshape(-1, 3).astype(int); dd, ii = tr.query(Xb); un = (keepv[ii] > .007) & (dd < .012) & (Xb[:, 1] < .772); hide = un[I].all(1); pad = np.zeros((len(I) + 7) // 8 * 8, np.uint8); pad[:len(I)] = hide; res['prims'].append({'verts': len(Xb), 'tris': len(I), 'hidden': int(hide.sum()), 'hide': base64.b64encode(np.packbits(pad, bitorder='little').tobytes()).decode()})
json.dump(res, open(maskf, 'w'), separators=(',', ':'))
