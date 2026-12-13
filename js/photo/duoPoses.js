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
  hands:     {a: -0.31, c: 0.31, ay: 0.14, cy: -0.14, base: 'idle'},
  hug:       {a: -0.17, c: 0.17, ay: 1.3,  cy: -1.3,  base: 'idle'},
  five:      {a: -0.4,  c: 0.4,  ay: 0.45, cy: -0.45, base: 'idle'},
  lean:      {a: -0.2,  c: 0.21, ay: 0.25, cy: -0.15, base: 'idle'},
  waist:     {a: -0.2,  c: 0.2,  ay: 0.2,  cy: -0.2,  base: 'idle'},
  shoulders: {a: -0.21, c: 0.21, ay: 0.2,  cy: -0.2,  base: 'idle'},
  jump:      {a: -0.34, c: 0.34, ay: 0.3,  cy: -0.3,  base: 'idle'}
};
export function duoLayout(key){ return LAYOUT[key] || null; }
export function endDuo(model){ if(model){ model._duoBase = null; showProps(model, true); if(model._duoZ0 !== undefined){ model.group.position.z = model._duoZ0; delete model._duoZ0; } } }

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

function bonesOf(model){
  if(model._duoBones) return model._duoBones;
  // The body's own bones: the ones its skinned body mesh is bound to. A closet part (Amy's cardigan) can carry
  // a spare copy of the rig that drives nothing; posing that copy moved nothing on screen.
  const b = {}, live = new Set();
  model.root.traverse(o => { if(o.isSkinnedMesh && o.skeleton) o.skeleton.bones.forEach(x => live.add(x)); });
  model.root.traverse(o => { if(!o.isBone) return; const k = o.name.replace(/^mixamorig:?/, ''); if(!b[k] || (live.has(o) && !live.has(b[k]))) b[k] = o; });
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

// Where the palm is (between the wrist and the middle knuckle), and how long the hand is.
function palmOf(B, side){
  const h = wp(B[side + 'Hand']), k = wp(B[side + 'HandMiddle1']);
  return {centre: h.clone().lerp(k, 0.55), len: h.distanceTo(k) * 1.9};
}
// Bend every finger joint toward the palm (`palm` = the way the palm faces), `deg` per joint; thumb gets half.
function curlHand(B, side, palm, deg, fingers = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']){
  const n = palm.clone().normalize();
  for(const f of fingers){
    const k = f === 'Thumb' ? 0.5 : 1;
    for(const i of [1, 2, 3]){
      const b = B[side + 'Hand' + f + i], nx = B[side + 'Hand' + f + (i + 1)] || (b && b.children[0]);
      if(!b || !nx) continue;
      const dir = wp(nx).sub(wp(b)).normalize();
      const axis = V().crossVectors(dir, n); if(axis.lengthSq() < 1e-6) continue;
      // turning `dir` about dir×n carries it toward n: the fingertips close onto the palm side
      turnBone(b, axis.normalize(), THREE.MathUtils.degToRad(deg * k));
    }
  }
}
// The rigs have no forearm-twist bone, so a turned hand twists all at the wrist and the skin pinches like a
// sweet wrapper. A real forearm does half the turning: move `k` of the hand's twist (about the forearm line)
// into the forearm. The hand ends up exactly where it was.
function spreadTwist(model, B, side, k = 0.5){
  const fa = B[side + 'ForeArm'], hd = B[side + 'Hand'];
  const r = restLocals(model)[side + 'Hand']; if(!fa || !hd || !r) return;
  const rInv = r.clone().invert();
  const D = rInv.clone().multiply(hd.quaternion);                  // the hand's turn from its rest pose
  const lineF = hd.position.clone().normalize();                    // forearm-to-wrist line, forearm's frame
  const lineH = lineF.clone().applyQuaternion(rInv);                // the same line, hand's rest frame
  let ang = 2 * Math.atan2(V().set(D.x, D.y, D.z).dot(lineH), D.w); // the twist part of that turn
  if(ang > Math.PI) ang -= 2 * Math.PI; if(ang < -Math.PI) ang += 2 * Math.PI;
  if(Math.abs(ang) < 0.05) return;
  const q = Q().setFromAxisAngle(lineF, ang * k);
  fa.quaternion.multiply(q);
  hd.quaternion.premultiply(q.invert());
  fa.updateMatrixWorld(true);
}

// Bend the fingers until their tips sit `want` in front of the palm centre along `palm` (the touching plane):
// rigs rest their fingers slightly curled or slightly bent back, so this is measured, not guessed.
function tipsTo(B, side, palm, want){
  const n = palm.clone().normalize();
  const tip = () => { const m3 = B[side + 'HandMiddle3'], m4 = B[side + 'HandMiddle4'] || (m3 && m3.children[0]); return m4 ? wp(m4) : m3 ? wp(m3) : null; };
  for(let i = 0; i < 12; i++){
    const t = tip(); if(!t) return;
    const d = t.sub(palmOf(B, side).centre).dot(n) - want;
    if(Math.abs(d) < 0.002) return;
    curlHand(B, side, n, Math.max(-6, Math.min(6, -d * 260)), ['Index', 'Middle', 'Ring', 'Pinky']);   // short of the plane: curl in; past it: ease back (the thumb is left to thumbBack)
  }
}
// Keep the thumb on its own side of where two hands meet (Amber: Amy's thumb went through her partner's hand):
// swing it at its base, back toward the hand, until its tip is no further forward than `limit` from the palm.
function thumbBack(B, side, palm, limit){
  const n = palm.clone().normalize(), t1 = B[side + 'HandThumb1'];
  const tipB = B[side + 'HandThumb4'] || B[side + 'HandThumb3']; if(!t1 || !tipB) return;
  for(let i = 0; i < 14; i++){
    const over = wp(tipB).sub(palmOf(B, side).centre).dot(n) - limit;
    if(over <= 0) return;
    const dir = wp(tipB).sub(wp(t1)).normalize();
    const axis = V().crossVectors(dir, n); if(axis.lengthSq() < 1e-6) return;
    turnBone(t1, axis.normalize(), -THREE.MathUtils.degToRad(Math.min(8, 4 + over * 300)));   // away from the other hand
  }
}

// Put the PALM (not the wrist) on `contact`: elbow toward `pole`, fingers along `fwd`, palm facing `palmN`,
// fingers relaxed open then curled by `curl` degrees. Two passes: aim, measure where the palm landed, correct.
function placePalm(model, B, side, contact, {fwd, palmN, pole, curl = 6, gap = 0.012}){
  const n = palmN.clone().normalize();
  let tgt = contact.clone();
  for(let pass = 0; pass < 2; pass++){
    armTo(B, side, tgt, pole);
    handFlat(B, side, fwd, n);
    const off = palmOf(B, side).centre.sub(wp(B[side + 'Hand']));
    tgt = contact.clone().sub(n.clone().multiplyScalar(gap)).sub(off);
  }
  spreadTwist(model, B, side, 0.5);
  openHand(model, B, side, 1);
  if(curl) curlHand(B, side, n, curl);
}
// A body's frame from its yaw: which way it faces, its own left, its back.
function frameOf(m){
  const y = m.yawGroup.rotation.y;
  const face = V().set(Math.sin(y), 0, Math.cos(y));
  return {face, left: V().crossVectors(UP, face), back: face.clone().negate()};
}
// half the shoulder span: the yardstick for how wide/deep a body is
const shoulderHalf = B => wp(B.LeftArm).distanceTo(wp(B.RightArm)) / 2;

// Whole-body language, so it isn't only the arms that move (Amber, Dec 12: "still looks stiff"):
// lean the upper body toward `dir` (spread over the three spine bones), tilt the head toward it, lift a shoulder.
function leanToward(B, dir, deg){
  const d = dir.clone().setY(0); if(d.lengthSq() < 1e-6) return; d.normalize();
  const axis = V().crossVectors(UP, d).normalize();   // turning about UP×d tips the top of the body toward d
  const r = THREE.MathUtils.degToRad(deg);
  [[B.Spine, 0.4], [B.Spine1, 0.3], [B.Spine2, 0.3]].forEach(([b, k]) => b && turnBone(b, axis, r * k));
}
function tiltHead(B, face, dir, rad){
  const sideways = V().crossVectors(face, UP);          // turning about `face` tips the head toward face×UP
  turnBone(B.Head, face.clone().normalize(), rad * (Math.sign(sideways.dot(dir)) || 1));
}
function shrug(B, side, rad){
  const sh = B[side + 'Shoulder'], arm = B[side + 'Arm']; if(!sh || !arm) return;
  const axis = V().crossVectors(wp(arm).sub(wp(sh)), UP); if(axis.lengthSq() < 1e-8) return;
  turnBone(sh, axis.normalize(), rad);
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
    if(m._duoZ0 === undefined) m._duoZ0 = m.group.position.z;
    m.group.position.x = x; m.group.position.z = m._duoZ0; m.yawGroup.rotation.y = y;
    m.group.position.y = 0;
  }
  if(key === 'jump'){   // both bounce, a beat apart
    a.group.position.y = Math.abs(Math.sin(t * 5.2)) * 0.13;
    c.group.position.y = Math.abs(Math.sin(t * 5.2 + 0.5)) * 0.13;
  }
  a.group.updateMatrixWorld(true); c.group.updateMatrixWorld(true);
  const A = bonesOf(a), C = bonesOf(c);
  if(!A.Spine || !C.Spine) return;
  if(key === 'hug'){
    // chest to chest: each body's depth is ~0.68 of its half shoulder span either side of the spine;
    // each steps a touch to their own right so heads go past each other, cheek by cheek
    const fa = frameOf(a), fc = frameOf(c);
    const da = shoulderHalf(A) * 0.68, dc = shoulderHalf(C) * 0.68;
    const pa = wp(A.Spine2 || A.Spine1), pc = wp(C.Spine2 || C.Spine1);
    const want = (da + dc) * 0.92;                       // a squeeze, not a gap
    const mid = pa.clone().add(pc).multiplyScalar(0.5);
    const axis = pc.clone().sub(pa).setY(0).normalize();
    const nA = mid.clone().sub(axis.clone().multiplyScalar(want / 2)).sub(fa.left.clone().multiplyScalar(0.03));
    const nC = mid.clone().add(axis.clone().multiplyScalar(want / 2)).sub(fc.left.clone().multiplyScalar(0.03));
    a.group.position.x += nA.x - pa.x; a.group.position.z = nA.z - pa.z + a.group.position.z;
    c.group.position.x += nC.x - pc.x; c.group.position.z = nC.z - pc.z + c.group.position.z;
    a.group.updateMatrixWorld(true); c.group.updateMatrixWorld(true);
  }
  const ax = center(A).x, cx = center(C).x;
  const aN = nearSide(A, cx), cN = nearSide(C, ax);
  const fwd = V().set(0, 0, 1), back = V().set(0, 0, -1), down = V().set(0, -1, 0);
  const out = (x) => V().set(Math.sign(x) || 1, 0, 0);

  if(key === 'hands'){
    // How a hand hold reads in a photo (Amber, Dec 12: "still awkward"): a little gap between them, arms hanging
    // relaxed, the joined hands low and just in front of their legs. Amy's hand is the front one: the camera sees
    // its back, her fingers wrapped round her partner's hand, and her partner's fingertips curled round the
    // edge of hers.
    leanToward(A, V().set(cx - ax, 0, 0), 2); leanToward(C, V().set(ax - cx, 0, 0), 2);
    const sa = wp(A[aN + 'Arm']), sc = wp(C[cN + 'Arm']);
    const mid = (sa.x + sc.x) / 2;
    const lowest = (B, side, sh) => {   // where a relaxed, almost straight arm can bring the palm
      const arm = wp(B[side + 'Arm']).distanceTo(wp(B[side + 'ForeArm'])) + wp(B[side + 'ForeArm']).distanceTo(wp(B[side + 'Hand']));
      const r = arm * 0.99 + palmOf(B, side).len * 0.3, dx = Math.abs(mid - sh.x), dz = 0.09;   // a straight arm
      return sh.y - Math.sqrt(Math.max(0.01, r * r - dx * dx - dz * dz));
    };
    const contact = V().set(mid, Math.max(lowest(A, aN, sa), lowest(C, cN, sc)), Math.max(sa.z, sc.z) + 0.09);
    const toC = V().set(Math.sign(cx - ax) || 1, 0, 0);
    // The natural grip: a hanging hand's palm faces the thigh, and holding hands each turns it only a quarter
    // turn. The front hand (Amy's) turns its palm backward, the other turns its palm forward, so the palms meet
    // front-to-back and the camera sees the back of Amy's hand. (Turning Amy's palm round toward her partner
    // twisted her forearm too far: Amber, Dec 12.) The hands cross slightly, fingers down.
    const n = back.clone().multiplyScalar(0.95).add(toC.clone().negate().multiplyScalar(0.3)).normalize();
    placePalm(a, A, aN, contact, {fwd: down.clone().add(toC.clone().multiplyScalar(0.22)), palmN: n, pole: back.clone().add(toC.clone().negate().multiplyScalar(0.4)), curl: 24, gap: 0.014});
    placePalm(c, C, cN, contact, {fwd: down.clone().add(toC.clone().negate().multiplyScalar(0.22)), palmN: n.clone().negate(), pole: back.clone().add(toC.clone().multiplyScalar(0.4)), curl: 24, gap: 0.014});
    tiltHead(A, frameOf(a).face, toC, 0.1); tiltHead(C, frameOf(c).face, toC.clone().negate(), 0.06);
  }
  else if(key === 'five'){
    // Palms meet flat and upright about head height, between them; elbows bent and pointing down-and-out.
    // The body goes with the arm: both lean in toward the slap and the raised shoulder lifts.
    leanToward(A, V().set(cx - ax, 0, 0), 6); leanToward(C, V().set(ax - cx, 0, 0), 6);
    shrug(A, aN, 0.14); shrug(C, cN, 0.14);
    const sa = wp(A[aN + 'Arm']), sc = wp(C[cN + 'Arm']);
    // an upside-down V: they stand apart enough that each arm angles up on its own side, and the hands meet in
    // the gap between their heads at about forehead height
    // Arms nearly straight (79% of their length; more and the hands leave the picture), so the height comes from each one's real arm: the lower of the
    // two reachable heights, so the shorter one isn't left on tiptoe.
    const mx = (sa.x + sc.x) / 2;
    const reachY = (B, side, sh) => {
      const L = wp(B[side + 'Arm']).distanceTo(wp(B[side + 'ForeArm'])) + wp(B[side + 'ForeArm']).distanceTo(wp(B[side + 'Hand']));
      const dx = Math.abs(mx - sh.x), r = L * 0.79;
      return sh.y + Math.sqrt(Math.max(0.01, r * r - dx * dx)) + palmOf(B, side).len * 0.28;
    };
    const contact = V().set(mx, Math.min(reachY(A, aN, sa), reachY(C, cN, sc)), (sa.z + sc.z) / 2 + 0.1);
    const toC = V().set(Math.sign(cx - ax) || 1, 0, 0);
    const up = (away) => UP.clone().add(away.multiplyScalar(0));      // fingers straight up, both hands parallel, so fingertips meet too (Amber)
    placePalm(a, A, aN, contact, {fwd: up(toC.clone().negate()), palmN: toC, pole: down.clone().add(toC.clone().negate().multiplyScalar(0.6)).add(fwd.clone().multiplyScalar(0.3)), curl: 0, gap: 0.024});
    placePalm(c, C, cN, contact, {fwd: up(toC.clone()), palmN: toC.clone().negate(), pole: down.clone().add(toC.clone().multiplyScalar(0.6)).add(fwd.clone().multiplyScalar(0.3)), curl: 0, gap: 0.024});
    // fingertips touch as well as palms (Amber): each hand's tips brought onto the plane where the palms meet
    tipsTo(A, aN, toC, 0.022); tipsTo(C, cN, toC.clone().negate(), 0.022);
    thumbBack(A, aN, toC, 0.01); thumbBack(C, cN, toC.clone().negate(), 0.01);
    // looking at each other, chins up a little toward the hands
    for(const [S, sgn] of [[A, 1], [C, -1]]){ turnBone(S.Head, UP, sgn * 0.3); turnBone(S.Head, V().set(1, 0, 0), -0.12); }
  }
  else if(key === 'hug'){
    // Face to face, over-under (the drawing-reference rule): the taller one's arms go OVER the other's
    // shoulders to the upper back, the other's go UNDER the arms to the lower back. Every elbow is placed
    // outside the other body (the elbows of the arms-over hugger are the widest point of the picture) and
    // every hand lands on the back's surface, so no arm cuts through anyone.
    const aTall = wp(A.Head).y >= wp(C.Head).y;
    // the whole body hugs: both lean in, shoulders rise toward the ears as the arms wrap (more for the one whose
    // arms go over), heads tip onto each other
    for(const [S, m, om, over] of [[A, a, c, aTall], [C, c, a, !aTall]]){
      leanToward(S, frameOf(m).face, 5);
      shrug(S, 'Left', over ? 0.16 : 0.08); shrug(S, 'Right', over ? 0.16 : 0.08);
    }
    for(const [S, O, m, om, over] of [[A, C, a, c, aTall], [C, A, c, a, !aTall]]){
      const me = frameOf(m), them = frameOf(om);
      const sw = shoulderHalf(O);
      const level = over ? wp(O.Spine2 || O.Spine1) : wp(O.Spine || O.Hips).lerp(wp(O.Spine1 || O.Spine), 0.5);
      const halfW = over ? sw * 1.2 : sw * 0.85, halfD = sw * 0.68;   // their body at that height
      for(const side of ['Left', 'Right']){
        // my left hand goes round THEIR right side (we face each other)
        const sg = (side === 'Left' ? 1 : -1) * Math.sign(me.left.dot(them.left) || -1);
        const lat = them.left.clone().multiplyScalar(sg);
        const elbow = level.clone().add(lat.clone().multiplyScalar(halfW + sw * 0.45)).add(them.back.clone().multiplyScalar(halfD * 0.35)).add(V().set(0, over ? sw * 0.35 : 0, 0));
        const contact = level.clone().add(lat.clone().multiplyScalar(halfW * 0.45)).add(them.back.clone().multiplyScalar(halfD)).add(V().set(0, over ? -sw * 0.22 : 0, 0));   // shoulder blades, clear of their head
        const sh = wp(S[side + 'Arm']);
        const pole = elbow.clone().sub(sh.clone().lerp(contact, 0.5));
        // fingers carry on round the back toward the spine; palm on the back
        placePalm(m, S, side, contact, {fwd: lat.clone().negate(), palmN: them.face, pole, curl: 14, gap: 0.006});
      }
      // cheek by the other's cheek, face toward the camera
      turnBone(S.Neck, UP, -Math.atan2(me.face.x, me.face.z) * 0.2);
      turnBone(S.Head, UP, -Math.atan2(me.face.x, me.face.z) * 0.35);
      tiltHead(S, me.face, wp(O.Head).sub(wp(S.Head)), 0.14);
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
