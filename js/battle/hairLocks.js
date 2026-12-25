// Amy's hair, lock by lock (Dec 21, third pass). Amber: each loc should have its own movement, "like it had its own rigging",
// the way the Calamity War characters' locs do, and hair that isn't braided should move like hair that isn't braided;
// "not like a big bubble on someone's head".
//
// This is the solver of Semuda's Loose Locs (Calamity War, engine3d/semudaDanglingLocs.js: ChatGPT's loc rig and motion) for Amy:
//   - every lock has a chain of joints from the scalp to its tip (SM_Hair_TrueLoc_NN_KK, made by test/tools/hair/slts_hair_rig.py);
//   - the crown never moves. A chain's root is fixed to her head, its first joint can hardly bend, each one further down bends more;
//   - each lock has its own weight, drag and stiffness, so they do not swing in step;
//   - lengths are exact: a lock swings and bends, it never stretches or bounces up and down;
//   - locks do not sink into each other or into her.
// Added for Amy, whose stances bow her head a lot: the lengths hang toward the ground instead of standing out behind a bowed head.
// 'loose' (not braided): the same chains, softer, moving more alike and settling sooner; every point of the hair is shared between
// neighbouring sections, so it flows. 'rope': one heavy braid or ponytail.
import * as THREE from '../vendor/three.module.min.js';

const LOC = /^SM_Hair_TrueLoc_(\d+)_(\d+)$/, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180;
// k0, k1: pull back to shape at the root and at the tip. drag: how soon it settles. own: how different the locks are from each other.
// bend0, bend1: how far (degrees) a joint may bend near the root and at the tip. reach: how far a point may trail (share of its length)
const KIND = {
  locks: {k0: 233, k1: 69, drag: 6.6, own: 1, bend0: 13, bend1: 40, reach: 0.8, keep: 0.085, touch: true},
  loose: {k0: 190, k1: 44, drag: 8.4, own: 0.35, bend0: 12, bend1: 36, reach: 0.7, keep: 0.05, touch: false},
  rope:  {k0: 210, k1: 80, drag: 6.8, own: 0.3, bend0: 14, bend1: 34, reach: 0.75, keep: 0.12, touch: false},
};
// her body for the hair to rest on: joints and radius in model units (she is about 0.92 tall)
const BODY = [['Neck', 'Head', 0.026], ['Spine2', 'Neck', 0.044], ['Spine', 'Spine2', 0.050], ['Hips', 'Spine', 0.060], ['LeftArm', 'RightArm', 0.032], ['LeftArm', 'LeftForeArm', 0.029], ['RightArm', 'RightForeArm', 0.029]];
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Quaternion();
const nearest = (p, a, b, out) => { out.subVectors(b, a); const l = out.lengthSq(), t = l ? clamp(((p.x - a.x) * out.x + (p.y - a.y) * out.y + (p.z - a.z) * out.z) / l, 0, 1) : 0; return out.multiplyScalar(t).add(a); };

/** part: the hair piece as equipPart has just put it on; bones: her own joints by name. Returns null if the piece has no hair joints. */
export function createHairLocks(part, root, bones, {kind = 'locks', hang = 0.92, wind = 1} = {}){
  const find = n => bones['mixamorig' + n] || bones['mixamorig:' + n] || bones[n], head = find('Head'); if(!head) return null;
  const K = KIND[kind] || KIND.locks, raw = new Map(); let mesh = null;
  part.traverse(o => { if(o.isSkinnedMesh){ if(!mesh && o.skeleton.bones.some(b => LOC.test(b.name))) mesh = o; for(const b of o.skeleton.bones){ const m = LOC.exec(b.name); if(m){ if(!raw.has(+m[1])) raw.set(+m[1], new Map()); raw.get(+m[1]).set(+m[2], b); } } } });
  if(!mesh || !raw.size) return null;
  // the hair joints move from the piece's own copy of the skeleton onto her head
  const roots = [];
  const inv = mesh.skeleton.boneInverses, idx = b => mesh.skeleton.bones.indexOf(b), bindOf = b => new THREE.Matrix4().copy(inv[idx(b)]).invert(), headBind = bindOf(head);
  const k0 = V().setFromMatrixScale(headBind).x;                                         // the packed file's own units: this many of them to one unit of her head joint
  const body = BODY.map(([a, b, r], i) => ({a: find(a), b: find(b), r, arm: i > 3, p: V(), q: V(), m: V(), h: 0, turn: Q()})).filter(c => c.a && c.b && idx(c.a) >= 0 && idx(c.b) >= 0);
  for(const c of body){ c.A = V().setFromMatrixPosition(bindOf(c.a)); c.B = V().setFromMatrixPosition(bindOf(c.b)); c.fit = Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(bindOf(c.a))).invert(); }
  const headFit = Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(headBind)).invert();
  const chains = [...raw].sort((a, b) => a[0] - b[0]).map(([id, m]) => {
    const arr = [...m].sort((a, b) => a[0] - b[0]).map(e => e[1]), n = arr.length, tip = arr[n - 1].children.find(c => /^SM_LocTip/.test(c.name));
    head.add(arr[0]); roots.push(arr[0]);
    const shape = 0.5 + (Math.sin(id * 2.39 + 0.44) * 0.5) * K.own, bulk = 0.5 + (Math.cos(id * 3.7 + 0.73) * 0.5) * K.own;
    const loc = [V().copy(arr[0].position)]; for(let i = 1; i <= n; i++) loc.push(V().copy(i < n ? arr[i].position : (tip ? tip.position : V())).add(loc[i - 1]));      // in her head's own space
    const x = loc.map((l, i) => {
      const z = {loc: l, ref: V(), guide: V(), pre: V(), p: V(), old: V(), vel: V(), inv: i ? (0.71 + 0.23 * shape) / (1 + 0.35 * i / n) : 0, side: []};
      const at = l.clone().applyMatrix4(headBind);
      for(const c of body){ const o = at.clone().sub(nearest(at, c.A, c.B, V())); z.side.push({own: o.length() / k0, dir: o.normalize()}); }       // which side of her it was fitted on, and how close
      return z;
    });
    return {id, arr, n, x, shape, bulk, len: new Float64Array(n), two: new Float64Array(n), out: arr.map(b => b.quaternion.clone()), wq: arr.map(Q), sum: 0};
  });
  const a = V(), b = V(), c = V(), d = V(), e = V(), q = Q(), qh = Q(), qt = Q(), turn = Q(), tilt = Q(), last = V(), face = V(), up = V(), m4 = new THREE.Matrix4();
  let S = 1, ready = false, sw = 0, clock = Math.random() * 20, pairs = [];

  function references(){
    S = a.setFromMatrixScale(root.matrixWorld).x; const hs = a.setFromMatrixScale(head.matrixWorld).x;                // hs: world size of one unit of her head joint
    head.matrixWorld.decompose(a, qh, b); turn.copy(qh).multiply(headFit);                                             // how she has turned since the hair was fitted
    up.copy(UP).applyQuaternion(turn); const ang = up.angleTo(UP), k = hang * (1 - smooth(1.25, 1.9, ang)); tilt.setFromUnitVectors(up, UP);
    for(const l of body){
      l.p.setFromMatrixPosition(l.a.matrixWorld); l.q.setFromMatrixPosition(l.b.matrixWorld); l.m.copy(l.p).add(l.q).multiplyScalar(0.5); l.h = l.p.distanceTo(l.q) * 0.5;
      l.a.matrixWorld.decompose(a, l.turn, b); l.turn.multiply(l.fit);
    }
    const near = 0.15 * S;
    for(const h of chains){
      for(const z of h.x) z.ref.copy(z.loc).applyMatrix4(head.matrixWorld);
      h.x[0].guide0 = h.x[0].guide0 || V(); h.x[0].guide0.copy(h.x[0].ref); let run = 0;
      for(let i = 1; i <= h.n; i++){
        const z = h.x[i], y = h.x[i - 1]; z.guide0 = z.guide0 || V(); d.subVectors(z.ref, y.ref); const L = d.length(); run += L;
        const down = L ? clamp(-e.copy(d).applyQuaternion(tilt).y / L * 2 - 0.5, 0, 1) : 0;
        qt.copy(ONE).slerp(tilt, k * down * smooth(0, near, run)); z.guide0.copy(y.guide0).add(d.applyQuaternion(qt));
        for(let j = 0; j < body.length; j++){                                                                            // it may not come nearer to her than it was fitted, nor cross to her other side
          const l = body[j]; if(l.arm) continue; const s = z.side[j], lim = Math.min(l.r * S + 0.004 * S, s.own * hs);
          nearest(z.guide0, l.p, l.q, c); const by = 1 - smooth(0.05 * S, 0.16 * S, z.guide0.distanceTo(c) - lim); if(by <= 0) continue;      // eased in: a sudden correction would jerk the lock
          e.copy(s.dir).applyQuaternion(l.turn); const got = d.subVectors(z.guide0, c).dot(e); if(got < lim) z.guide0.addScaledVector(e, (lim - got) * by);
        }
        d.subVectors(z.guide0, y.guide0); const m = d.length(); if(m > 1e-9) z.guide0.copy(y.guide0).addScaledVector(d, L / m);      // and keeps its length
      }
    }
  }
  // where a lock would hang can change quickly while her head and back turn; relative to her head it is only allowed to drift there
  const drifted = new Map();
  function settle(dt){
    m4.copy(head.matrixWorld).invert(); const most = 0.9 * dt * S;
    for(const ch of chains) for(let i = 1; i <= ch.n; i++){
      const z = ch.x[i]; let r = drifted.get(z); if(!r){ r = V().copy(z.guide0).applyMatrix4(m4); drifted.set(z, r); continue; }
      a.copy(r).applyMatrix4(head.matrixWorld); d.subVectors(z.guide0, a); const l = d.length(), g = Math.min(l * (1 - Math.exp(-14 * dt)), most * (0.3 + 0.7 * i / ch.n)); if(l > 1e-9) a.addScaledVector(d, g / l);
      z.guide0.copy(a); r.copy(a).applyMatrix4(m4);
    }
  }
  // Her moves start and end with a snap: her head crosses half her height in four frames (30 m/s). Hair thrown that hard flails. So it
  // takes its swing only from as much of her head's movement as a person could make; the rest carries the hair along with her head.
  const MOVE = 2.6, TURN = 7;                                                                                              // body heights and radians a second
  const wasAt = V(), wasQ = Q(), dq = Q(), pivot = V();
  function carry(dt){
    a.setFromMatrixPosition(head.matrixWorld); dq.copy(wasQ).invert().premultiply(qh); if(dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
    const far = a.distanceTo(wasAt), ang = 2 * Math.acos(clamp(dq.w, -1, 1)), f = Math.max(0, 1 - MOVE * 0.92 * S * dt / Math.max(far, 1e-9)), g = Math.max(0, 1 - TURN * dt / Math.max(ang, 1e-9));
    if(f > 0 || g > 0){
      q.copy(ONE).slerp(dq, g); pivot.copy(wasAt); b.subVectors(a, wasAt).multiplyScalar(f);
      for(const ch of chains) for(const z of ch.x){ for(const v of [z.p, z.old, z.pre]) v.sub(pivot).applyQuaternion(q).add(pivot).add(b); z.vel.applyQuaternion(q); }
    }
  }
  function pull(u, w, goal, amount){
    d.subVectors(w.p, u.p); const l = d.length(); if(l < 1e-8 || u.inv + w.inv === 0) return;
    const f = (l - goal) / l * amount / (u.inv + w.inv); u.p.addScaledVector(d, f * u.inv); w.p.addScaledVector(d, -f * w.inv);
  }
  function collide(h, i){
    const z = h.x[i], rad = (kind === 'locks' ? 0.0035 + 0.002 * h.bulk : 0.005) * S;
    for(const l of body){
      const r = l.r * S + rad, far = l.h + r; if(z.p.distanceToSquared(l.m) >= far * far) continue;
      const lim = Math.min(r, Math.max(0, z.guide.distanceTo(nearest(z.guide, l.p, l.q, e)) - 0.001 * S));               // hair fitted closer than her outline stays where it was fitted, but goes no deeper
      d.subVectors(z.p, nearest(z.p, l.p, l.q, c)); const got = d.length(); if(got < lim && got > 1e-7) z.p.addScaledVector(d, (lim - got) / got * (l.arm ? 0.16 : 0.89));
    }
  }
  function start(){
    drifted.clear();
    for(const h of chains){
      h.sum = 0; for(const z of h.x){ z.p.copy(z.guide0); z.old.copy(z.p); z.pre.copy(z.p); z.guide.copy(z.p); z.vel.set(0, 0, 0); }
      for(let i = 0; i < h.n; i++){ h.len[i] = h.x[i].ref.distanceTo(h.x[i + 1].ref); h.sum += h.len[i]; if(i < h.n - 1) h.two[i] = h.x[i].ref.distanceTo(h.x[i + 2].ref); }
    }
    pairs = [];
    if(K.touch) for(let i = 0; i < chains.length; i++) for(let j = i + 1; j < chains.length; j++){
      const A = chains[i], B = chains[j];
      for(let u = 1; u <= A.n; u++) for(let w = 1; w <= B.n; w++){ const gap = A.x[u].ref.distanceTo(B.x[w].ref); if(gap < 0.022 * S) pairs.push({x: A.x[u], y: B.x[w], r: gap * 0.72}); }
    }
    pairs.sort((x, y) => y.r - x.r); pairs = pairs.slice(0, 5 * chains.length);
    ready = true; sw = 0;
  }
  function step(h, alpha){
    clock += h; const size = S * 0.92 / 1.57;                                                                             // Semuda's numbers are for a figure 1.57 units tall
    for(const ch of chains){
      const drift = 0.10 * wind * size;
      for(let i = 0; i <= ch.n; i++){
        const z = ch.x[i], t = i / ch.n; z.guide.lerpVectors(z.pre, z.guide0, alpha); z.old.copy(z.p); if(!i){ z.p.copy(z.guide); z.vel.set(0, 0, 0); continue; }
        const k = ((1 - t) * K.k0 + t * K.k1) * (0.83 + 0.36 * ch.shape); d.subVectors(z.guide, z.p);
        z.vel.multiplyScalar(Math.exp(-(K.drag + 1.1 * (ch.bulk - 0.5) + 1.1 * (1 - t)) * h)).addScaledVector(d, k * h);
        z.vel.y -= (0.46 + 0.38 * ch.bulk) * size * h * clamp(d.length() / (0.07 * size), 0, 1);
        z.vel.x += Math.sin(clock * (0.9 + 0.25 * ch.shape) + ch.id * 1.9) * drift * t * h; z.vel.z += Math.cos(clock * (0.7 + 0.25 * ch.bulk) + ch.id * 1.3) * drift * t * h;      // a breath of air
        if(z.vel.length() > 3.87 * size) z.vel.setLength(3.87 * size);
        z.p.addScaledVector(z.vel, h);
        const max = Math.min((0.037 + 0.160 * t) * size, ch.sum * (0.19 + 0.54 * t)) * K.reach; d.subVectors(z.p, z.guide); if(d.length() > max) z.p.copy(z.guide).add(d.setLength(max));
      }
    }
    for(let it = 0; it < 4; it++){
      for(const ch of chains){
        for(let i = 0; i < ch.n - 1; i++) pull(ch.x[i], ch.x[i + 2], ch.two[i], K.keep);
        for(let i = 0; i < ch.n; i++) pull(ch.x[i], ch.x[i + 1], ch.len[i], 1);
        if(it & 1) for(let i = 1; i <= ch.n; i++) collide(ch, i);
      }
      if(it === 2) for(const {x, y, r} of pairs) if(x.p.distanceToSquared(y.p) < r * r) pull(x, y, r, 0.36);
    }
    for(const ch of chains){
      for(let i = 0; i < ch.n; i++){                                                                                       // exact lengths, and no joint bends past its limit
        const A = ch.x[i], B = ch.x[i + 1]; d.subVectors(B.p, A.p); if(d.lengthSq() < 1e-12) d.subVectors(B.guide, A.guide); d.normalize(); e.subVectors(B.guide, A.guide).normalize();
        const cap = (i ? Math.min(K.bend1, K.bend0 + (K.bend1 - K.bend0) * i / Math.max(1, ch.n - 1)) : 10) * RAD, arc = e.angleTo(d); if(arc > cap){ q.setFromUnitVectors(e, d); q.slerp(ONE, 1 - cap / arc); d.copy(e).applyQuaternion(q).normalize(); }
        B.p.copy(A.p).addScaledVector(d, ch.len[i]);
      }
      for(let i = 1; i <= ch.n; i++){ const z = ch.x[i]; d.subVectors(z.p, z.old).multiplyScalar(1 / h); z.vel.lerp(d, 0.39); if(z.vel.length() > 3.6 * size) z.vel.setLength(3.6 * size); }
    }
  }
  function pose(dt){
    for(const ch of chains){
      let parent = qh;
      for(let i = 0; i < ch.n; i++){
        d.subVectors(ch.x[i + 1].p, ch.x[i].p).normalize(); e.subVectors(ch.x[i + 1].ref, ch.x[i].ref).normalize();
        q.setFromUnitVectors(e, d); ch.wq[i].copy(q).multiply(qh);                                                          // this joint's turn in the world: her head's, then the lock's own swing
        q.copy(parent).invert().multiply(ch.wq[i]);
        const arc = ch.out[i].angleTo(q), cap = (i ? (i === 1 ? 185 : 248) : 116) * RAD * dt; if(sw < 1 || arc <= cap) ch.out[i].copy(q); else ch.out[i].slerp(q, cap / arc);
        ch.arr[i].quaternion.copy(ch.out[i]); ch.wq[i].copy(parent).multiply(ch.out[i]); parent = ch.wq[i];
      }
      for(const z of ch.x) z.pre.copy(z.guide0);
      ch.arr[0].updateMatrixWorld(true);
    }
  }
  return {
    chains, kind, count: chains.length,
    reset(){ ready = false; },
    update(dt){
      if(!(dt > 0)) dt = 0;
      root.updateMatrixWorld(true); references(); if(ready && dt > 0){ settle(dt); carry(dt); }
      a.setFromMatrixPosition(head.matrixWorld); b.setFromMatrixColumn(root.matrixWorld, 0).normalize();
      if(!ready || a.distanceTo(last) > 0.8 * S || b.dot(face) < 0.92 || dt > 0.25) start();                                // first frame, or she was placed or turned round in one go
      else if(dt > 0){ const t = Math.min(dt, 0.05), n = Math.max(1, Math.ceil(t * 120 - 1e-7)); sw = Math.min(1, sw + t * 7); for(let k = 1; k <= n; k++) step(t / n, k / n); }
      last.setFromMatrixPosition(head.matrixWorld); face.setFromMatrixColumn(root.matrixWorld, 0).normalize(); wasAt.copy(last); wasQ.copy(qh); pose(dt || 1 / 60);
    },
    dispose(){ for(const r of roots) r.parent && r.parent.remove(r); },
  };
}
