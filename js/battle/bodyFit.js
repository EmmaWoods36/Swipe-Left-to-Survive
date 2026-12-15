// Brings the dress-up body, and every piece worn on it, to regular Amy's proportions.
//
// Why (Amber, Dec 13-14: "The skirts look BAD" ... "a lot of the skirts should be smaller. They're way too big on
// her" ... "Maybe you should use regular Amy for the dress-up doll"): regular Amy can't be the dress-up doll herself,
// because her everyday clothes are part of her body mesh (there are no legs under her jeans). The dress-up body is a
// second body with skin under the clothes, and it was not made to her measurements. Measured slice by slice on the two
// files in their shared bind pose, its thighs are about 22% thicker than regular Amy's legs in jeans, its calves up to
// 30%, and its hips about 25% deeper front to back; ankles, feet and everything from the waist up match. Every skirt,
// trouser and dress was fitted around that heavier body, so they all came out too big for her.
//
// What this does: once per mesh, in the bind pose, it narrows the body between ankle and waist to regular Amy's
// measurements, and applies the same narrowing to each piece as it is put on, so the fit between body and clothes is
// kept. Legs narrow around their own bone, the pelvis around the middle of the body, with a smooth blend between, so
// a skirt (one tube around both legs) narrows without tearing down the middle. Arms and hands hang through the same
// heights and are left alone: a vertex moves only by the share of it that follows the pelvis and leg bones.
//
// The right fix is a dress-up body rebuilt to her measurements and the pieces refitted to it; when that arrives,
// remove `fit` from its entry in data/characterModels.js and this file is no longer used.
import * as THREE from '../vendor/three.module.min.js';

const LOWER = /(Hips|UpLeg|Leg|Foot|ToeBase|Toe_End)$/;   // pelvis and leg bones ("LeftForeArm" etc. don't match)
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// value at height y from a list of [height, ...values], straight lines between the rows
function at(rows, y, col){
  if(y <= rows[0][0]) return rows[0][col];
  for(let i = 1; i < rows.length; i++) if(y <= rows[i][0]) return lerp(rows[i - 1][col], rows[i][col], (y - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]));
  return rows[rows.length - 1][col];
}

// Where each bone of a body stands in its bind pose (model units), by bone name: the yardstick every mesh is
// measured against. Taken from the body's own first skinned mesh.
export function bindPose(root){
  let ref = null;
  root.traverse(o => { if(!ref && o.isSkinnedMesh){ ref = {}; o.skeleton.bones.forEach((b, k) => { ref[b.name] = o.skeleton.boneInverses[k].clone().invert().premultiply(o.bindMatrix.clone().invert()); }); } });
  return ref;
}
// From a mesh's stored vertex numbers to the body's bind pose. A packed piece (gltfpack) stores whole numbers
// 0..16383 and hides the conversion to model units inside its bone matrices, so it is read back from one of them:
// where the pelvis stands on the body, times this mesh's own inverse matrix for the pelvis.
function toBindPose(mesh, ref){
  const k = mesh.skeleton.bones.findIndex(b => /Hips$/.test(b.name) && ref[b.name]);
  if(k < 0) return null;
  return ref[mesh.skeleton.bones[k].name].clone().multiply(mesh.skeleton.boneInverses[k]).multiply(mesh.bindMatrix);
}

// fit: {id, scale: [[height, factor]...], axis: [[height, x of the leg's centre line, z of it]...]} in model units
// ref: bindPose() of the body the mesh is on
// snug: for a single skirt that still hangs too wide after the body's own narrowing (data/closet3d.js). 1 = the same
//   as the body; 1.5 = half as much again from the hips down (fit.snugBelow). Skirts only: on trousers it pulls the
//   seat in past the body and the body shows through (tried on the tailored trousers, Dec 14).
export function fitMesh(mesh, fit, ref, snug = 1){
  const g = mesh && mesh.geometry, mark = fit && (fit.id + (snug !== 1 ? ':' + snug : ''));
  if(!fit || !ref || !g || !mesh.isSkinnedMesh || g.userData.bodyFit === mark) return 0;
  const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  if(!pos || !si || !sw) return 0;
  const lower = mesh.skeleton.bones.map(b => LOWER.test(b.name));
  const B = toBindPose(mesh, ref); if(!B) return 0;
  const Bi = B.clone().invert(), v = new THREE.Vector3();
  const whole = !pos.normalized && !((pos.array || pos.data.array) instanceof Float32Array);   // packed pieces store whole numbers
  const y0 = fit.scale[0][0], y1 = fit.scale[fit.scale.length - 1][0];
  let moved = 0;
  for(let i = 0; i < pos.count; i++){
    v.fromBufferAttribute(pos, i).applyMatrix4(B);
    if(v.y <= y0 || v.y >= y1) continue;
    let w = 0, all = 0;
    for(let k = 0; k < 4; k++){ const x = sw.getComponent(i, k); all += x; if(lower[si.getComponent(i, k)]) w += x; }
    w = all > 0 ? w / all : 0;
    if(w < 0.01) continue;
    // the extra narrowing of a snug piece eases in below the hips, so its waistband keeps the body's own size
    // (a waistband narrower than the waist under it lets a band of skin show above it)
    const more = snug === 1 ? 1 : 1 + (snug - 1) * smooth((fit.snugBelow - v.y) / 0.08);
    const s = 1 - (1 - at(fit.scale, v.y, 1)) * more;
    if(s > 0.999) continue;
    const cx = at(fit.axis, v.y, 1), cz = at(fit.axis, v.y, 2);
    const ax = Math.abs(v.x), toLeg = cx > 1e-4 ? smooth(ax / cx) : 0;
    const nx = Math.sign(v.x) * (s * ax + toLeg * cx * (1 - s)), nz = cz + s * (v.z - cz);
    v.x += w * (nx - v.x); v.z += w * (nz - v.z);
    v.applyMatrix4(Bi);
    if(whole) pos.setXYZ(i, Math.round(v.x), Math.round(v.y), Math.round(v.z)); else pos.setXYZ(i, v.x, v.y, v.z);
    moved++;
  }
  if(moved){ pos.needsUpdate = true; if(pos.data) pos.data.needsUpdate = true; g.boundingBox = null; g.boundingSphere = null; }
  g.userData.bodyFit = mark;
  return moved;
}
export function fitObject(root, fit, ref, snug = 1){
  let n = 0;
  if(fit && ref && root) root.traverse(o => { if(o.isSkinnedMesh) n += fitMesh(o, fit, ref, snug); });
  return n;
}
