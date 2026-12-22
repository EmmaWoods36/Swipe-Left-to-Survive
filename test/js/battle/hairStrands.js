// Hair that hangs and swings strand by strand (Dec 21, Amber: movement "like the Calamity War characters' hair").
//
// Until now a hairstyle leaned as one lump on a single spring (models3d.js _sway; still used for afros, puffs and knots).
// Here the loose hair of a style is divided into up to GUIDES strands, each a short chain of points with weight:
//   - the points are pulled toward where the hair would sit if it were stiff, strongly at the scalp, barely at the ends;
//   - when she bows or tilts her head, the lengths fall toward the ground instead of standing out behind her;
//   - neighbouring strands differ a little in weight and drag, so they do not move in step;
//   - they stay outside her head, neck, back, shoulders and arms.
// The strands are found from the model itself, so any hairstyle fitted by test/tools/hair works without special joints: how free
// each point is comes from the alpha of its vertex colour (0 on her scalp, 1 at the ends). Each point of the hair follows the
// three strands nearest to it; the shader reads their offsets from a small texture and adds them after skinning.
import * as THREE from '../vendor/three.module.min.js';

const GUIDES = 40, LEVELS = 8, STEP = 1 / 60;
const V = () => new THREE.Vector3();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- once per hair model (shared by every copy of the piece): where its strands are and which strands each point follows
function layout(mesh, headIndex){
  const geo = mesh.geometry; if(geo.userData.strands !== undefined) return geo.userData.strands;
  const pos = geo.attributes.position, col = geo.attributes.color, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, n = pos.count;
  const toHead = new THREE.Matrix4().multiplyMatrices(mesh.skeleton.boneInverses[headIndex], mesh.bindMatrix), p = V();
  const H = new Float32Array(n * 3), free = [];                          // each point in her head's own space, bind pose (y is up)
  let lo = Infinity, hi = -Infinity;
  for(let i = 0; i < n; i++){
    p.fromBufferAttribute(pos, i).applyMatrix4(toHead); H[i * 3] = p.x; H[i * 3 + 1] = p.y; H[i * 3 + 2] = p.z;
    if(col.getW(i) > 0.03){ free.push(i); lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); }
  }
  if(free.length < 60 || !(hi > lo)) return geo.userData.strands = null;
  // loose hair rests on her back, it is not sewn to her sleeves: what was tied to her arms follows her upper back instead
  const names = mesh.skeleton.bones.map(b => b.name), chest = names.findIndex(x => /Spine2$/.test(x));
  if(chest >= 0){ for(const i of free) for(let c = 0; c < 4; c++) if(/Shoulder|Arm|Hand/.test(names[si.getComponent(i, c)])) si.setComponent(i, c, chest); si.needsUpdate = true; if(si.data) si.data.needsUpdate = true; }
  // strand centres seen from above: each new one as far as possible from those already placed
  const pick = free.filter((_, k) => k % Math.max(1, Math.floor(free.length / 6000)) === 0), cx = [], cz = [], far = new Float32Array(pick.length).fill(Infinity);
  let next = pick[0];
  for(let k = 0; k < GUIDES; k++){
    cx.push(H[next * 3]); cz.push(H[next * 3 + 2]); let best = -1;
    pick.forEach((i, j) => { far[j] = Math.min(far[j], (H[i * 3] - cx[k]) ** 2 + (H[i * 3 + 2] - cz[k]) ** 2); if(far[j] > best){ best = far[j]; next = i; } });
  }
  for(let it = 0; it < 6; it++){                                         // settle the centres into the middle of their own hair
    const ax = new Float64Array(GUIDES), az = new Float64Array(GUIDES), c = new Float64Array(GUIDES);
    for(const i of pick){ let b = 0, bd = Infinity; for(let k = 0; k < GUIDES; k++){ const d = (H[i * 3] - cx[k]) ** 2 + (H[i * 3 + 2] - cz[k]) ** 2; if(d < bd){ bd = d; b = k; } } ax[b] += H[i * 3]; az[b] += H[i * 3 + 2]; c[b]++; }
    for(let k = 0; k < GUIDES; k++) if(c[k]){ cx[k] = ax[k] / c[k]; cz[k] = az[k] / c[k]; }
  }
  const ids = new Float32Array(n * 3), wts = new Float32Array(n * 3), lev = new Float32Array(n * 2), span = (hi - lo) / (LEVELS - 1);
  const acc = Array.from({length: GUIDES * LEVELS}, () => ({w: 0, p: [0, 0, 0], a: 0, b: new Map()}));
  for(let i = 0; i < n; i++){
    const x = H[i * 3], z = H[i * 3 + 2]; let own = 0, bd = Infinity;
    for(let k = 0; k < GUIDES; k++){ const d = (x - cx[k]) ** 2 + (z - cz[k]) ** 2; if(d < bd){ bd = d; own = k; } }
    const L = clamp((hi - H[i * 3 + 1]) / span, 0, LEVELS - 1), a = col.getW(i); lev[i * 2] = L; lev[i * 2 + 1] = smooth(0.02, 0.35, a);
    if(a <= 0.03) continue;
    const q = acc[own * LEVELS + Math.round(L)]; q.w++; q.a += a;
    q.p[0] += pos.getX(i); q.p[1] += pos.getY(i); q.p[2] += pos.getZ(i);
    for(let c = 0; c < 4; c++){ const w = sw.getComponent(i, c); if(w > 0){ const b = si.getComponent(i, c); q.b.set(b, (q.b.get(b) || 0) + w); } }
  }
  const chains = [];
  for(let k = 0; k < GUIDES; k++){
    const nodes = [];
    for(let s = 0; s < LEVELS; s++){
      const q = acc[k * LEVELS + s]; if(q.w < 3) continue;
      const top = [...q.b].sort((a, b) => b[1] - a[1]).slice(0, 4), t = top.reduce((a, b) => a + b[1], 0);
      nodes.push({level: s, p: new THREE.Vector3(q.p[0] / q.w, q.p[1] / q.w, q.p[2] / q.w), a: q.a / q.w, bones: top.map(([b, w]) => [b, w / t])});
    }
    if(nodes.length) chains.push({k, nodes});
  }
  // a strand whose hair starts part way down hangs from the nearest hair above it, so nothing swings loose
  chains.sort((a, b) => a.nodes[0].level - b.nodes[0].level);
  chains.forEach((ch, c) => {
    const f = ch.nodes[0]; ch.up = null; let best = Infinity;
    for(let o = 0; o < c; o++) chains[o].nodes.forEach((d, i) => { if(d.level >= f.level) return; const g = d.p.distanceTo(f.p); if(g < best){ best = g; ch.up = [o, i]; } });
  });
  // each point follows the three nearest strands that have hair of their own at its height
  const from = new Float32Array(GUIDES).fill(99), to = new Float32Array(GUIDES).fill(-99);
  for(const ch of chains){ from[ch.k] = ch.nodes[0].level - 0.6; to[ch.k] = ch.nodes[ch.nodes.length - 1].level + 0.6; }
  for(let i = 0; i < n; i++){
    const x = H[i * 3], z = H[i * 3 + 2], L = lev[i * 2], b = [[Infinity, 0], [Infinity, 0], [Infinity, 0], [Infinity, 0]];
    for(let k = 0; k < GUIDES; k++){
      if(to[k] < 0) continue;
      const out = Math.max(0, from[k] - L, L - to[k]), d = (x - cx[k]) ** 2 + (z - cz[k]) ** 2 + (out * span) ** 2 * 9;
      for(let j = 0; j < 4; j++) if(d < b[j][0]){ b.splice(j, 0, [d, k]); b.pop(); break; }
    }
    const cut = b[3][0]; let s = 0;                                      // fades to nothing at the fourth, so nothing jumps between neighbours
    for(let j = 0; j < 3; j++){ const w = b[j][0] < Infinity ? (Math.max(0, 1 - b[j][0] / (cut || 1)) + 1e-4) ** 2 : 0; ids[i * 3 + j] = b[j][1]; wts[i * 3 + j] = w; s += w; }
    for(let j = 0; j < 3; j++) wts[i * 3 + j] /= s || 1;
  }
  geo.setAttribute('aStrand', new THREE.BufferAttribute(ids, 3)); geo.setAttribute('aStrandW', new THREE.BufferAttribute(wts, 3)); geo.setAttribute('aStrandL', new THREE.BufferAttribute(lev, 2));
  return geo.userData.strands = {chains};
}

// ---- her body, for the hair to rest on: [from, to, radius], in the model's own units (she is about 0.92 tall)
const BODY = [['Neck', 'Head', 0.028], ['Spine2', 'Neck', 0.046], ['Spine', 'Spine2', 0.052], ['Hips', 'Spine', 0.060], ['LeftArm', 'RightArm', 0.034, 1], ['LeftArm', 'LeftForeArm', 0.031, 1], ['RightArm', 'RightForeArm', 0.031, 1]];
const UP = new THREE.Vector3(0, 1, 0);

/** opts.hang 0..1: how far the lengths fall toward the ground when her head tilts. opts.loose: 1 = normal, more = swings wider. */
export function createHairStrands(part, root, bones, {hang = 0.9, loose = 1} = {}){
  const find = n => bones['mixamorig' + n] || bones['mixamorig:' + n] || bones[n], head = find('Head'); if(!head) return null;
  const meshes = [];
  root.updateMatrixWorld(true);
  part.traverse(o => {
    if(!o.isSkinnedMesh || !o.geometry.attributes.color || o.geometry.attributes.color.itemSize < 4 || (o.material && o.material.name === 'Amy_Hair_Roots')) return;
    const hi = o.skeleton.bones.indexOf(head); if(hi < 0) return;
    const L = layout(o, hi); if(L) meshes.push({o, L, hi});
  });
  if(!meshes.length) return null;
  const body = BODY.map(([a, b, r, arm]) => ({a: find(a), b: find(b), r, arm, p: V(), q: V()})).filter(c => c.a && c.b);
  const sims = meshes.map(({o, L, hi}) => {
    const data = new Float32Array(GUIDES * LEVELS * 4), tex = new THREE.DataTexture(data, LEVELS, GUIDES, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
    const uTex = {value: tex}, uTo = {value: new THREE.Matrix3()};
    for(const m of (Array.isArray(o.material) ? o.material : [o.material])){
      m.onBeforeCompile = sh => {
        sh.uniforms.uStrands = uTex; sh.uniforms.uStrandTo = uTo;
        sh.vertexShader = 'uniform highp sampler2D uStrands;\nuniform mat3 uStrandTo;\nattribute vec3 aStrand;\nattribute vec3 aStrandW;\nattribute vec2 aStrandL;\n' +
          'vec3 strandAt(float k){ int s = int(floor(aStrandL.x)); int t = min(s + 1, ' + (LEVELS - 1) + '); int g = int(k + 0.5); return mix(texelFetch(uStrands, ivec2(s, g), 0).xyz, texelFetch(uStrands, ivec2(t, g), 0).xyz, fract(aStrandL.x)); }\n' +
          sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  transformed += uStrandTo * ((strandAt(aStrand.x) * aStrandW.x + strandAt(aStrand.y) * aStrandW.y + strandAt(aStrand.z) * aStrandW.z) * aStrandL.y);');
      };
      m.customProgramCacheKey = () => 'strands'; m.needsUpdate = true;
    }
    const bind = new THREE.Matrix4().copy(o.skeleton.boneInverses[hi]).invert();      // her head as it was when the hair was fitted
    const chains = L.chains.map(({k, nodes, up}) => ({k, up, vary: 0.5 + 0.5 * Math.sin(k * 2.39 + 0.7), phase: k * 1.7,
      x: nodes.map(d => ({d, pin: 1 - smooth(0.02, 0.5, d.a), soft: d.a, seg: V(), off: V(), rest: V(), goal: V(), p: V(), old: V(), len: 0}))}));
    for(const ch of chains) if(ch.up) ch.top = chains[ch.up[0]].x[ch.up[1]];
    // the nearest few points at the same height: hair clings to the hair beside it, so a hard hit does not part it down to the lining
    const all = chains.flatMap(ch => ch.x);
    for(const n of all) n.by = all.filter(b => b !== n && b.d.level === n.d.level).map(b => [b.d.p.distanceTo(n.d.p), b]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(b => b[1]);
    return {o, hi, all, chains, data, tex, uTo, bind};
  });
  const v = V(), w = V(), c = V(), e = V(), f = V(), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), face = new THREE.Quaternion(), tilt = new THREE.Quaternion(), up = V(), sc = V(), last = V(), facing = V();
  let ready = false, carry = 0, clock = Math.random() * 20, S = 1;
  const nearest = (p, a, b, out) => { out.subVectors(b, a); const l = out.lengthSq(), t = l ? clamp(((p.x - a.x) * out.x + (p.y - a.y) * out.y + (p.z - a.z) * out.z) / l, 0, 1) : 0; return out.multiplyScalar(t).add(a); };

  function targets(){
    S = sc.setFromMatrixScale(root.matrixWorld).x;
    for(const b of body){ b.p.setFromMatrixPosition(b.a.matrixWorld); b.q.setFromMatrixPosition(b.b.matrixWorld); }
    for(const s of sims){
      const inv = s.o.skeleton.boneInverses, bs = s.o.skeleton.bones;
      for(const ch of s.chains) for(const n of ch.x){
        n.rest.set(0, 0, 0);
        for(const [b, k] of n.d.bones) n.rest.addScaledVector(v.copy(n.d.p).applyMatrix4(s.o.bindMatrix).applyMatrix4(inv[b]).applyMatrix4(bs[b].matrixWorld), k);
      }
      // how far her head has tipped away from upright, and the turn that undoes it. Hanging hair keeps the shape it was fitted in,
      // turned to face the way her head faces, however her head and back are bent; hair that rises at rest stays with her head
      m4.multiplyMatrices(head.matrixWorld, s.headInv); up.copy(UP).transformDirection(m4); const ang = up.angleTo(UP), k = hang * (1 - smooth(1.2, 1.9, ang));
      tilt.setFromUnitVectors(up, UP); m5.extractRotation(m4); face.setFromRotationMatrix(m5).premultiply(tilt);
      for(const ch of s.chains){
        const x = ch.x; if(!ch.top) x[0].goal.copy(x[0].rest); let run = ch.top ? 0.10 * S : 0;
        for(let i = ch.top ? 0 : 1; i < x.length; i++){
          const n = x[i], pre = i ? x[i - 1] : ch.top, l = n.seg.length() * S; run += l; n.len = l;
          v.subVectors(n.rest, pre.rest); const now = v.length() || 1e-9; v.multiplyScalar(1 / now);
          const down = clamp(-n.seg.y * S / (l || 1e-9) * 1.6 - 0.2, 0, 1); w.copy(n.seg).applyQuaternion(face).normalize();
          v.lerp(w, k * down * smooth(0, 0.10 * S, run)).normalize(); n.goal.copy(pre.goal).addScaledVector(v, l);
          keepSide(n, n.goal);
          n.goal.lerp(n.rest, n.pin);
        }
      }
      cling(s, 'goal', 0.6); cling(s, 'goal', 0.6);
    }
  }
  function cling(s, key, amount){
    for(const n of s.all) n.off.subVectors(n[key], n.rest);
    for(const n of s.all){
      if(!n.by.length || n.pin >= 1) continue; v.set(0, 0, 0); for(const b of n.by) v.add(b.off);
      n[key].addScaledVector(v.multiplyScalar(1 / n.by.length).sub(n.off), amount * (1 - n.pin));
    }
  }
  // hair behind her stays behind her: a point may not cross to the other side of her head, neck or back from where it was fitted
  function keepSide(n, p){
    for(const b of body){
      if(b.arm) continue; nearest(p, b.p, b.q, c); if(p.distanceTo(c) > (b.r + 0.08) * S) continue;
      nearest(n.rest, b.p, b.q, e); w.subVectors(n.rest, e); const own = w.length(); if(own < 1e-6) continue; w.multiplyScalar(1 / own);
      const lim = Math.min((b.r + 0.006) * S, own), got = f.subVectors(p, c).dot(w); if(got < lim) p.addScaledVector(w, lim - got);
    }
  }
  function collide(n){
    keepSide(n, n.p);
    for(const b of body){
      if(!b.arm) continue; nearest(n.p, b.p, b.q, c); w.subVectors(n.p, c); const d = w.length(), R = (b.r + 0.006) * S; if(d >= R || d < 1e-7) continue;
      const own = n.rest.distanceTo(nearest(n.rest, b.p, b.q, v)), lim = Math.min(R, own);          // hair fitted closer than this stays as close as it was fitted
      if(d < lim) n.p.addScaledVector(w, (lim - d) / d);
    }
  }
  function step(h){
    clock += h;
    for(const s of sims) cling(s, 'p', 0.22);
    for(const s of sims) for(const ch of s.chains){
      const x = ch.x, drag = Math.pow(0.955 - 0.035 * ch.vary, h * 60);
      for(let i = 0; i < x.length; i++){
        const n = x[i]; if(n.pin >= 1){ n.old.copy(n.p); n.p.copy(n.goal); continue; }
        v.subVectors(n.p, n.old).multiplyScalar(drag); n.old.copy(n.p); n.p.add(v);
        const pull = (0.010 + 0.016 * ch.vary) / loose + 0.30 * n.pin * n.pin + 0.05 * (1 - n.soft) ** 2; n.p.lerp(n.goal, clamp(pull, 0, 1));
        const air = 0.00006 * S * n.soft; n.p.x += Math.sin(clock * 1.15 + ch.phase) * air; n.p.z += Math.cos(clock * 0.85 + ch.phase * 1.3) * air;   // never dead still
      }
      for(let it = 0; it < 3; it++){
        for(let i = ch.top ? 0 : 1; i < x.length; i++){                                       // a strand keeps its length
          const a = i ? x[i - 1] : ch.top, b = x[i]; v.subVectors(b.p, a.p); const d = v.length(); if(d < 1e-7) continue;
          const f1 = (d - b.len) / d, wa = i <= 1 && !(i && ch.top) ? 0 : (1 - a.pin) * 0.35, wb = 1 - b.pin * 0.8, t = wa + wb; if(t <= 0) continue;
          a.p.addScaledVector(v, f1 * wa / t); b.p.addScaledVector(v, -f1 * wb / t);
        }
        for(const n of x) if(n.pin < 0.95) collide(n);
      }
    }
  }
  function write(){
    for(const s of sims){
      const D = s.data; D.fill(0); s.uTo.value.setFromMatrix4(m4.copy(s.o.matrixWorld).invert());
      for(const ch of s.chains){
        const x = ch.x; let j = 0;
        for(let l = 0; l < LEVELS; l++){                                                       // levels with no hair of their own take what lies between
          while(j < x.length - 1 && x[j + 1].d.level <= l) j++;
          const a = x[j], b = x[Math.min(j + 1, x.length - 1)], t = b === a || l <= a.d.level ? 0 : (l - a.d.level) / (b.d.level - a.d.level), o = (ch.k * LEVELS + l) * 4;
          D[o] = (a.p.x - a.rest.x) * (1 - t) + (b.p.x - b.rest.x) * t; D[o + 1] = (a.p.y - a.rest.y) * (1 - t) + (b.p.y - b.rest.y) * t; D[o + 2] = (a.p.z - a.rest.z) * (1 - t) + (b.p.z - b.rest.z) * t;
        }
      }
      s.tex.needsUpdate = true;
    }
  }
  // packed pieces store whole numbers: how many model units one of their steps is (her head's own size, now, over its size when fitted)
  function sizeOf(s){ const a = V().setFromMatrixScale(m4.multiplyMatrices(head.matrixWorld, s.o.skeleton.boneInverses[s.hi]).multiply(s.o.bindMatrix)).x; return a / sc.setFromMatrixScale(root.matrixWorld).x; }
  // the head's own axes in the pose the hair was fitted in are not exactly upright: remember the difference once
  for(const s of sims){ s.headInv = new THREE.Matrix4().extractRotation(s.bind).invert(); }
  // each piece of a strand as it was fitted: standing straight, in model units
  for(const s of sims){
    const fit = new THREE.Matrix4().multiplyMatrices(s.headInv.clone().invert(), new THREE.Matrix4().multiplyMatrices(s.headInv, s.bind)).multiply(s.o.skeleton.boneInverses[s.hi]).multiply(s.o.bindMatrix);
    const k = sizeOf(s);
    for(const ch of s.chains) for(let i = ch.top ? 0 : 1; i < ch.x.length; i++) ch.x[i].seg.subVectors(v.copy(ch.x[i].d.p).applyMatrix4(fit), w.copy((i ? ch.x[i - 1] : ch.top).d.p).applyMatrix4(fit)).multiplyScalar(k);
  }
  return {
    sims, hang,
    reset(){ ready = false; },
    update(dt){
      if(!(dt > 0)) dt = 0;
      root.updateMatrixWorld(true); targets();
      v.setFromMatrixPosition(head.matrixWorld);
      e.setFromMatrixColumn(root.matrixWorld, 0).normalize();
      if(!ready || v.distanceTo(last) > 0.5 * S || e.dot(facing) < 0.92 || dt > 0.25){         // first frame, or she was placed somewhere else or turned round in one go
        for(const s of sims) for(const ch of s.chains) for(const n of ch.x){ n.p.copy(n.goal); n.old.copy(n.goal); }
        ready = true; carry = 0;
      } else { carry = Math.min(carry + dt, STEP * 4); while(carry >= STEP){ step(STEP); carry -= STEP; } }
      last.copy(v); facing.setFromMatrixColumn(root.matrixWorld, 0).normalize(); write();
    },
    dispose(){ for(const s of sims) s.tex.dispose(); },
  };
}
