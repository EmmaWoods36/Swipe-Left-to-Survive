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
  hug:       {a: -0.17, c: 0.17, ay: 1.3,  cy: -1.3,  base: 'idle'},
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

// Lay a hand flat on a surface: fingers along `fwd`, palm facing `palm` (both world directions). Works from the
// hand's own knuckles, so it doesn't care how the rig's bone axes were set up. (Mixamo anatomy: with the fingers
// F and the pinky-to-index line X, the left palm faces F×X and the right palm faces X×F.)
function handFlat(B, side, fwd, palm){
  const hd = B[side + 'Hand'], mid = B[side + 'HandMiddle1'], ix = B[side + 'HandIndex1'], pk = B[side + 'HandPinky1'];
  if(!hd || !mid || !ix || !pk) return;
  const h = wp(hd), f0 = wp(mid).sub(h).normalize(), x0 = wp(ix).sub(wp(pk));
  x0.sub(f0.clone().multiplyScalar(x0.dot(f0))).normalize();
  const n = palm.clone().normalize();
  const f1 = fwd.clone().sub(n.clone().multiplyScalar(fwd.dot(n))).normalize();
  if(f0.lengthSq() < 1e-6 || x0.lengthSq() < 1e-6 || f1.lengthSq() < 1e-6) return;
  const s = side === 'Left' ? 1 : -1;
  const x1 = V().crossVectors(n, f1).multiplyScalar(s);
  const m0 = new THREE.Matrix4().makeBasis(f0, x0, V().crossVectors(f0, x0));
  const m1 = new THREE.Matrix4().makeBasis(f1, x1, V().crossVectors(f1, x1));
  const q = Q().setFromRotationMatrix(m1).multiply(Q().setFromRotationMatrix(m0).invert());
  const world = hd.getWorldQuaternion(Q()), parent = hd.parent.getWorldQuaternion(Q());
  hd.quaternion.copy(parent.invert().multiply(q.multiply(world)));
  hd.updateMatrixWorld(true);
}

// Open a hand (fingers eased back toward the rig's rest pose, which is flat), keeping a soft curl. Rest rotations
// come from the skin's bind matrices, so it works on every rig whatever its idle grip.
function restLocals(model){
  if(model._duoRest) return model._duoRest;
  const rest = {};
  model.root.traverse(o => {
    if(!o.isSkinnedMesh || !o.skeleton) return;
    const sk = o.skeleton, world = new Map();
    sk.bones.forEach((b, i) => world.set(b, sk.boneInverses[i].clone().invert()));
    sk.bones.forEach(b => {
      const k = b.name.replace(/^mixamorig:?/, '');
      if(rest[k] || !world.has(b.parent)) return;
      const local = world.get(b.parent).clone().invert().multiply(world.get(b));
      const q = Q(); local.decompose(V(), q, V()); rest[k] = q;
    });
  });
  return (model._duoRest = rest);
}
function openHand(model, B, side, amount = 0.8){
  const rest = restLocals(model), re = new RegExp('^' + side + 'Hand(Thumb|Index|Middle|Ring|Pinky)\\d$');
  for(const k in B) if(re.test(k) && rest[k]) B[k].quaternion.slerp(rest[k], amount);
  B[side + 'Hand'] && B[side + 'Hand'].updateMatrixWorld(true);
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
    // A real embrace: the taller one's arms go over (round the shoulder blades), the other's go under (round the
    // waist). Hands meet in the middle of the other person's back, where their body hides them from the camera.
    const aTall = wp(A.Head).y >= wp(C.Head).y;
    for(const [S, O, m, om, over] of [[A, C, a, c, aTall], [C, A, c, a, !aTall]]){
      const yaw = m.yawGroup.rotation.y, oyaw = om.yawGroup.rotation.y;
      const face = V().set(Math.sin(yaw), 0, Math.cos(yaw));            // where the hugger faces
      const left = V().crossVectors(UP, face);                           // the hugger's own left
      const oBack = V().set(-Math.sin(oyaw), 0, -Math.cos(oyaw));        // the other person's back
      const oSide = V().set(Math.cos(oyaw), 0, -Math.sin(oyaw));
      const anchor = over ? wp(O.Spine2 || O.Spine1 || O.Spine) : wp(O.Spine || O.Hips);
      const middle = anchor.add(oBack.clone().multiplyScalar(0.075)).add(V().set(0, over ? 0.02 : 0.03, 0));
      for(const side of ['Left', 'Right']){
        const sg = side === 'Left' ? 1 : -1;
        // hands side by side on the back, not stacked through each other
        const tgt = middle.clone().add(oSide.clone().multiplyScalar(0.045 * sg * Math.sign(left.dot(oSide)) || 0.045 * sg));
        armTo(S, side, tgt, left.clone().multiplyScalar(sg).add(down.clone().multiplyScalar(over ? 0.25 : 0.7)));
        // palm flat on their back, fingers carrying on round it (not sticking out past them)
        const el = wp(S[side + 'ForeArm']), hand = wp(S[side + 'Hand']);
        handFlat(S, side, hand.sub(el), oBack.clone().negate());
        openHand(m, S, side, 0.75);
      }
      // cheek beside the other's, face turned toward the camera
      turnBone(S.Neck, UP, -yaw * 0.25);
      turnBone(S.Head, UP, -yaw * 0.3);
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
    openHand(a, A, aN, 0.6); openHand(c, C, cN, 0.75);
  }
  else if(key === 'waist'){
    armTo(A, aN, wp(C.Hips).add(V().set(Math.sign(cx - ax) * 0.13, 0.1, -0.07)), back.clone().add(down));
    armTo(C, cN, wp(A.Hips).add(V().set(Math.sign(ax - cx) * 0.13, 0.1, -0.07)), back.clone().add(down));
    openHand(a, A, aN, 0.75); openHand(c, C, cN, 0.75);
  }
  else if(key === 'shoulders'){
    // the taller one's arm goes round the other's shoulders; the other's round their waist
    const aTall = wp(A.Head).y >= wp(C.Head).y;
    const [T, S, tN, sN, tx, sx] = aTall ? [A, C, aN, cN, ax, cx] : [C, A, cN, aN, cx, ax];
    const far = S[other(sN) + 'Shoulder'] || S[other(sN) + 'Arm'];
    armTo(T, tN, wp(far).add(V().set(0, 0.05, -0.03)), down.clone().add(back).add(out(tx - sx)));
    armTo(S, sN, wp(T.Hips).add(V().set(Math.sign(tx - sx) * 0.13, 0.1, -0.07)), back.clone().add(down));
    openHand(aTall ? a : c, T, tN, 0.75); openHand(aTall ? c : a, S, sN, 0.75);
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
