// Date Fit Studio: poses for two (Amber, Dec 12): hold hands, hug, high five, head on the shoulder, arms around
// waists, arm around the shoulders, jump together.
//
// Works on any two 3D cast models (all Mixamo-named rigs): each frame, after both models' animation has
// updated, it moves them into place and bends their arms with a small two-bone IK so hands land on the other
// person (their real hips, shoulders and back, whatever their heights). Nothing is baked into the models.
import * as THREE from '../vendor/three.module.min.js';

export const DUO_POSES = [
  ['none', 'Side by side', '並んで'],
  ['hands', 'Hold hands', '手をつなぐ'],
  ['hug', 'Hug', 'ハグ'],
  ['five', 'High five', 'ハイタッチ'],
  ['lean', 'Head on shoulder', '肩にもたれる'],
  ['waist', 'Arms around waists', '腰に手を回す'],
  ['shoulders', 'Arm around shoulders', '肩を組む'],
  ['jump', 'Jump together', '一緒にジャンプ']
];

// where they stand (x, in studio units) and how they turn (yaw); a = Amy (left), c = companion (right)
const LAYOUT = {
  hands:     {a: -0.3,  c: 0.3,  ay: 0.3,  cy: -0.3,  base: 'idle'},
  hug:       {a: -0.19, c: 0.19, ay: 1.15, cy: -1.15, base: 'idle'},
  five:      {a: -0.33, c: 0.33, ay: 0.55, cy: -0.55, base: 'idle'},
  lean:      {a: -0.2,  c: 0.21, ay: 0.25, cy: -0.15, base: 'idle'},
  waist:     {a: -0.2,  c: 0.2,  ay: 0.2,  cy: -0.2,  base: 'idle'},
  shoulders: {a: -0.21, c: 0.21, ay: 0.2,  cy: -0.2,  base: 'idle'},
  jump:      {a: -0.34, c: 0.34, ay: 0.3,  cy: -0.3,  base: 'idle'}
};
export function duoLayout(key){ return LAYOUT[key] || null; }
export function endDuo(model){ if(model){ model._duoBase = null; showProps(model, true); } }

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

function bonesOf(model){
  if(model._duoBones) return model._duoBones;
  const b = {};
  model.root.traverse(o => { if(o.isBone) b[o.name.replace(/^mixamorig:?/, '')] = o; });
  return (model._duoBones = b);
}
const wp = (o, out = V()) => o.getWorldPosition(out);

// turn a bone (in world space) so the direction to `childNow` becomes `dir`
function aimBone(bone, childNow, dir){
  const cur = childNow.clone().sub(wp(bone)).normalize();
  const want = dir.clone().normalize();
  if(cur.lengthSq() < 1e-8 || want.lengthSq() < 1e-8) return;
  const q = Q().setFromUnitVectors(cur, want);
  const world = bone.getWorldQuaternion(Q());
  const parent = bone.parent.getWorldQuaternion(Q());
  bone.quaternion.copy(parent.invert().multiply(q.multiply(world)));
  bone.updateMatrixWorld(true);
}
// rotate a bone about a world axis
function turnBone(bone, axis, angle){
  const q = Q().setFromAxisAngle(axis, angle);
  const world = bone.getWorldQuaternion(Q());
  const parent = bone.parent.getWorldQuaternion(Q());
  bone.quaternion.copy(parent.invert().multiply(q.multiply(world)));
  bone.updateMatrixWorld(true);
}

// two-bone IK: hand to `target`, elbow toward `pole` (a direction)
function armTo(B, side, target, pole){
  const up = B[side + 'Arm'], lo = B[side + 'ForeArm'], hd = B[side + 'Hand'];
  if(!up || !lo || !hd) return;
  const a = wp(up), b = wp(lo), c = wp(hd);
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  const t = target.clone().sub(a);
  const d = Math.min(Math.max(t.length(), Math.abs(l1 - l2) + 1e-4), (l1 + l2) * 0.995);
  const tn = t.normalize();
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const pp = pole.clone().sub(tn.clone().multiplyScalar(pole.dot(tn)));
  if(pp.lengthSq() < 1e-6) pp.set(0, -1, 0); pp.normalize();
  const elbow = a.clone().add(tn.clone().multiplyScalar(Math.cos(A) * l1)).add(pp.multiplyScalar(Math.sin(A) * l1));
  aimBone(up, b, elbow.clone().sub(a));
  const wrist = a.clone().add(tn.multiplyScalar(d));
  aimBone(lo, wp(hd), wrist.sub(wp(lo)));
}

// which hand is on the other person's side
function nearSide(B, otherX){
  const l = B.LeftHand && wp(B.LeftHand).x, r = B.RightHand && wp(B.RightHand).x;
  return Math.abs(l - otherX) < Math.abs(r - otherX) ? 'Left' : 'Right';
}
const other = s => s === 'Left' ? 'Right' : 'Left';
function center(B){ return wp(B.Spine || B.Hips); }

// The held base pose, snapshotted once (call right after model.pose()): every frame starts from it, so the
// turns below never pile up from frame to frame.
export function snapshotBase(model){
  const B = bonesOf(model), snap = {};
  for(const k in B) snap[k] = B[k].quaternion.clone();
  model._duoBase = snap;
}
function restoreBase(model){
  const B = bonesOf(model), snap = model._duoBase; if(!snap) return;
  for(const k in snap) B[k].quaternion.copy(snap[k]);
}
// hands busy on both sides: whatever they're holding is put away for the picture
const BOTH_HANDS = new Set(['hug', 'jump']);
function showProps(model, on){ model.root.traverse(o => { if(o.isMesh && /^Prop_/.test(o.name)) o.visible = on; }); }

// Apply the pose for this frame. a, c: model fighters (Amy, companion). t: seconds.
export function applyDuo(key, a, c, t){
  const L = LAYOUT[key]; if(!L || !a || !c) return;
  restoreBase(a); restoreBase(c);
  showProps(a, !BOTH_HANDS.has(key)); showProps(c, !BOTH_HANDS.has(key));
  for(const [m, x, y] of [[a, L.a, L.ay], [c, L.c, L.cy]]){
    m.group.position.x = x; m.yawGroup.rotation.y = y;
    m.group.position.y = 0;
  }
  if(key === 'jump'){   // both bounce, a beat apart
    a.group.position.y = Math.abs(Math.sin(t * 5.2)) * 0.13;
    c.group.position.y = Math.abs(Math.sin(t * 5.2 + 0.5)) * 0.13;
  }
  a.group.updateMatrixWorld(true); c.group.updateMatrixWorld(true);
  const A = bonesOf(a), C = bonesOf(c);
  if(!A.Spine || !C.Spine) return;
  const ax = center(A).x, cx = center(C).x;
  const aN = nearSide(A, cx), cN = nearSide(C, ax);
  const fwd = V().set(0, 0, 1), back = V().set(0, 0, -1), down = V().set(0, -1, 0);
  const out = (x) => V().set(Math.sign(x) || 1, 0, 0);

  if(key === 'hands'){
    const ha = wp(A[aN + 'Hand']), hc = wp(C[cN + 'Hand']);
    const y = Math.min(wp(A.Hips).y, wp(C.Hips).y) * 0.92;
    const mid = V().set((ha.x + hc.x) / 2, y, Math.max(ha.z, hc.z) + 0.06);
    armTo(A, aN, mid.clone().add(V().set(-0.025, 0, 0)), back.clone().add(down));
    armTo(C, cN, mid.clone().add(V().set(0.025, 0, 0)), back.clone().add(down));
  }
  else if(key === 'five'){
    const sa = wp(A[aN + 'Shoulder'] || A[aN + 'Arm']), sc = wp(C[cN + 'Shoulder'] || C[cN + 'Arm']);
    const top = Math.max(sa.y, sc.y) + 0.3;   // above their heads, still inside the picture
    const mid = V().set((sa.x + sc.x) / 2, top, Math.max(sa.z, sc.z) + 0.05);
    armTo(A, aN, mid.clone().add(V().set(-0.02, 0, 0)), down.clone().add(out(ax - cx)));
    armTo(C, cN, mid.clone().add(V().set(0.02, 0, 0)), down.clone().add(out(cx - ax)));
  }
  else if(key === 'hug'){
    for(const [S, O, sx, ox] of [[A, C, ax, cx], [C, A, cx, ax]]){
      const toward = V().set(ox - sx, 0, 0).normalize();
      const chest = wp(O.Spine1 || O.Spine);
      for(const side of ['Left', 'Right']){
        // each hand round to the other person's back, one higher (shoulder blade), one lower (waist)
        const hi = side === 'Left';
        const lat = V().crossVectors(UP, toward).multiplyScalar(side === 'Left' ? 1 : -1);   // the hugger's own left/right
        // hands rest ON the back: not so far round that they poke out past a slim waist
        const tgt = chest.clone().add(toward.clone().multiplyScalar(0.035)).add(lat.multiplyScalar(0.085)).add(V().set(0, hi ? 0.07 : -0.09, 0));
        armTo(S, side, tgt, lat.clone().add(down.clone().multiplyScalar(0.6)));
      }
      turnBone(S.Head, UP, Math.sign(ox - sx) * -0.35);   // cheek to the side, not face-first
    }
  }
  else if(key === 'lean'){
    // Amy rests her head on their shoulder and hooks her arm through theirs
    const sh = wp(C[cN + 'Shoulder'] || C[cN + 'Arm']);
    const lean = Math.sign(cx - ax);
    const z = V().set(0, 0, 1);
    turnBone(A.Spine1 || A.Spine, z, -lean * 0.1);
    turnBone(A.Spine2 || A.Spine1, z, -lean * 0.08);
    turnBone(A.Neck, z, -lean * 0.14);
    const head = wp(A.Head), want = sh.clone().add(V().set(-lean * 0.05, 0.1, 0.02));
    const ang = Math.max(-0.45, Math.min(0.45, Math.atan2(want.x - head.x, Math.max(0.05, want.y - wp(A.Neck).y)) * 0.6));
    turnBone(A.Head, z, -ang);
    armTo(A, aN, wp(C[cN + 'ForeArm']).add(V().set(-lean * 0.03, 0, 0.06)), back.clone().add(down));
    armTo(C, cN, wp(A.Hips).add(V().set(-lean * 0.13, 0.12, -0.06)), back.clone().add(out(cx - ax)));
  }
  else if(key === 'waist'){
    armTo(A, aN, wp(C.Hips).add(V().set(Math.sign(cx - ax) * 0.13, 0.1, -0.07)), back.clone().add(down));
    armTo(C, cN, wp(A.Hips).add(V().set(Math.sign(ax - cx) * 0.13, 0.1, -0.07)), back.clone().add(down));
  }
  else if(key === 'shoulders'){
    // the taller one's arm goes round the other's shoulders; the other's round their waist
    const aTall = wp(A.Head).y >= wp(C.Head).y;
    const [T, S, tN, sN, tx, sx] = aTall ? [A, C, aN, cN, ax, cx] : [C, A, cN, aN, cx, ax];
    const far = S[other(sN) + 'Shoulder'] || S[other(sN) + 'Arm'];
    armTo(T, tN, wp(far).add(V().set(0, 0.05, -0.03)), down.clone().add(back).add(out(tx - sx)));
    armTo(S, sN, wp(T.Hips).add(V().set(Math.sign(tx - sx) * 0.13, 0.1, -0.07)), back.clone().add(down));
  }
  else if(key === 'jump'){
    for(const [S, sx, ph] of [[A, ax, 0], [C, cx, 0.5]]){
      const k = Math.abs(Math.sin(t * 5.2 + ph));
      for(const side of ['Left', 'Right']){
        const sh = wp(S[side + 'Arm']);
        const o = V().set(sh.x - sx, 0, 0).normalize();
        armTo(S, side, sh.clone().add(o.multiplyScalar(0.16)).add(V().set(0, 0.3 + k * 0.12, 0.05)), o.clone().add(down));
      }
    }
  }
}
