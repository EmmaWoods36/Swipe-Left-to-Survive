// Skirts that make room for her legs (Dec 22). A skirt's cloth hangs from her hips, so in a lunge or a kick her thighs went straight
// through it. Here the shape of each thigh and calf is measured once from her own body (how thick it is, all the way round and all the
// way down), and any point of the skirt that would end up inside a leg is moved out to just above the skin. Runs in the vertex shader.
import * as THREE from '../vendor/three.module.min.js';

const LEGS = [['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg'], ['LeftLeg', 'LeftFoot'], ['RightLeg', 'RightFoot']], AROUND = 24, ALONG = 20, T0 = -0.12, T1 = 1.12;
const V = () => new THREE.Vector3();
const shapes = new WeakMap();                                                  // body geometry -> measured legs (shared by every copy of her)

function measure(mesh, bones){
  const g = mesh.geometry; if(shapes.has(g)) return shapes.get(g);
  const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, idx = g.index, sk = mesh.skeleton, data = new Float32Array(AROUND * ALONG * LEGS.length * 4), frames = [], v = V();
  LEGS.forEach(([a, b], l) => {
    const A = bones(a), B = bones(b), ia = sk.bones.indexOf(A), ib = sk.bones.indexOf(B); if(ia < 0 || ib < 0){ frames.push(null); return; }
    const toBone = new THREE.Matrix4().multiplyMatrices(sk.boneInverses[ia], mesh.bindMatrix), end = V().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(sk.boneInverses[ia], new THREE.Matrix4().copy(sk.boneInverses[ib]).invert()));
    // a frame that runs down the leg: y from joint to joint (0 to 1), x and z across, all in lengths of that bone
    const y = end.clone().normalize(), x = V().set(1, 0, 0).addScaledVector(y, -y.x).normalize(), z = V().crossVectors(x, y), len = end.length();
    const f = new THREE.Matrix4().makeBasis(x, y, z).scale(new THREE.Vector3(len, len, len)), fi = f.clone().invert(), m = new THREE.Matrix4().multiplyMatrices(fi, toBone), R = new Float32Array(AROUND * ALONG);
    const own = i => { let w = 0; for(let k = 0; k < 4; k++){ const j = si.getComponent(i, k); if(j === ia || (l < 2 && j === ib) || (l > 1 && /Foot|UpLeg/.test(sk.bones[j].name) && sk.bones[j].name.includes(a.slice(0, 4)))) w += sw.getComponent(i, k); } return w; };
    const put = p => { const t = (p.y - T0) / (T1 - T0) * (ALONG - 1), r = Math.hypot(p.x, p.z); if(t < 0 || t > ALONG - 1 || r > 0.6) return; const a_ = ((Math.atan2(p.z, p.x) / (2 * Math.PI) + 1) % 1) * AROUND, i = Math.floor(a_) % AROUND, j = Math.round(t); for(const q of [i, (i + 1) % AROUND]) R[j * AROUND + q] = Math.max(R[j * AROUND + q], r); };
    const n = idx ? idx.count : pos.count, tri = [V(), V(), V()];
    for(let i = 0; i < n; i += 3){
      const c = [0, 1, 2].map(k => idx ? idx.getX(i + k) : i + k); if(c.some(k => own(k) < 0.45)) continue;
      c.forEach((k, q) => tri[q].fromBufferAttribute(pos, k).applyMatrix4(m));
      for(let a_ = 0; a_ <= 3; a_++) for(let b_ = 0; b_ <= 3 - a_; b_++) put(v.set(0, 0, 0).addScaledVector(tri[0], a_ / 3).addScaledVector(tri[1], b_ / 3).addScaledVector(tri[2], (3 - a_ - b_) / 3));
    }
    for(let it = 0; it < 30; it++){                                            // spots with no skin of their own take their neighbours' thickness
      const o = R.slice(); for(let j = 0; j < ALONG; j++) for(let i = 0; i < AROUND; i++){ if(o[j * AROUND + i]) continue; let s = 0, c = 0; for(const [dj, di] of [[0, 1], [0, -1], [1, 0], [-1, 0]]){ const J = j + dj; if(J < 0 || J >= ALONG) continue; const r = o[J * AROUND + (i + di + AROUND) % AROUND]; if(r){ s += r; c++; } } if(c) R[j * AROUND + i] = s / c; }
    }
    for(let j = 0; j < ALONG; j++) for(let i = 0; i < AROUND; i++) data[((l * ALONG + j) * AROUND + i) * 4] = R[j * AROUND + i];
    frames.push({A, f, fi, len});
  });
  const tex = new THREE.DataTexture(data, AROUND, ALONG * LEGS.length, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const out = {tex, frames, data}; shapes.set(g, out); return out;
}

/** part: the skirt as it has just been put on; root: her model; gap: how far off the skin (model units). Returns {update} or null. */
export function createSkirtLegs(part, root, {gap = 0.0055} = {}){
  let body = null, most = 0; const bones = {};
  root.traverse(o => { if(o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
  root.traverse(o => { if(o.isSkinnedMesh && /^Amy_Body/.test(o.name) && !within(o, part) && o.geometry.attributes.position.count > most){ body = o; most = o.geometry.attributes.position.count; } });
  if(!body) return null;
  const S = measure(body, n => bones[n]); if(S.frames.some(f => !f)) return null;
  const uTo = {value: LEGS.map(() => new THREE.Matrix4())}, uFrom = {value: LEGS.map(() => new THREE.Matrix4())}, uGap = {value: [0, 0, 0, 0]}, uShape = {value: S.tex}, uHip = {value: V()}, uHipUp = {value: V()}, sc = V();
  part.traverse(o => {
    if(!o.isSkinnedMesh) return;
    for(const m of (Array.isArray(o.material) ? o.material : [o.material])){
      if(/^Amy_(Shorts|Waistband|Buttons)$/.test(m.name)) continue;                     // these already move with her body
      const before = m.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => {
        if(before) before.call(m, sh, r);
        sh.uniforms.uLegTo = uTo; sh.uniforms.uLegFrom = uFrom; sh.uniforms.uLegGap = uGap; sh.uniforms.uLegShape = uShape; sh.uniforms.uHip = uHip; sh.uniforms.uHipUp = uHipUp;
        sh.vertexShader = 'uniform mat4 uLegTo[4];\nuniform mat4 uLegFrom[4];\nuniform float uLegGap[4];\nuniform highp sampler2D uLegShape;\nuniform vec3 uHip;\nuniform vec3 uHipUp;\n' +
          `float legThick(int l, float a, float t){ float x = fract(a / 6.2831853 + 1.0) * ${AROUND}.0, y = clamp((t - (${T0})) / ${(T1 - T0).toFixed(3)} * ${ALONG - 1}.0, 0.0, ${ALONG - 1}.001 - 0.002); int i = int(x), j = int(y), b = l * ${ALONG};
            float p = texelFetch(uLegShape, ivec2(i % ${AROUND}, b + j), 0).x, q = texelFetch(uLegShape, ivec2((i + 1) % ${AROUND}, b + j), 0).x, r = texelFetch(uLegShape, ivec2(i % ${AROUND}, b + j + 1), 0).x, s = texelFetch(uLegShape, ivec2((i + 1) % ${AROUND}, b + j + 1), 0).x;
            return mix(mix(p, q, fract(x)), mix(r, s, fract(x)), fract(y)); }\n` +
          sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
  { vec4 wp = modelMatrix * vec4(transformed, 1.0); vec3 wn = wp.xyz - uHip; wn -= uHipUp * dot(wn, uHipUp);                    // outward: away from the middle of her hips
    float side = dot(mat3(modelMatrix) * objectNormal, wn) > 0.0 ? 1.0 : 0.35;                                               // the lining stays a little under the outside
    for(int l = 0; l < 4; l++){
      vec3 q = (uLegTo[l] * wp).xyz; float w = smoothstep(${(T0 + 0.02).toFixed(2)}, 0.10, q.y) * (1.0 - smoothstep(1.02, 1.10, q.y)); if(w <= 0.0) continue;
      float r = length(q.xz), R = legThick(l, atan(q.z, q.x), q.y) + uLegGap[l] * side; if(r >= R) continue;
      vec3 n = mat3(uLegTo[l]) * wn; float k = r / max(R, 1e-5); vec2 d = normalize(q.xz / max(r, 1e-5) * k + n.xz / max(length(n.xz), 1e-5) * (1.0 - k) + vec2(1e-6));
      q.xz = mix(q.xz, d * (legThick(l, atan(d.y, d.x), q.y) + uLegGap[l] * side), w); wp = uLegFrom[l] * vec4(q, 1.0); }
    transformed = (inverse(modelMatrix) * wp).xyz; }`);
      };
      const key = m.customProgramCacheKey; m.customProgramCacheKey = () => 'legs' + (key ? key.call(m) : ''); m.needsUpdate = true;
    }
  });
  return {shape: S, update(){
    const world = sc.setFromMatrixScale(root.matrixWorld).x, hip = bones.Hips; hip.updateWorldMatrix(true, false); uHip.value.setFromMatrixPosition(hip.matrixWorld);
    uHipUp.value.setFromMatrixPosition(bones.Spine.matrixWorld).sub(uHip.value).normalize();
    S.frames.forEach((f, l) => { const A = bones[LEGS[l][0]]; A.updateWorldMatrix(true, false); uFrom.value[l].multiplyMatrices(A.matrixWorld, f.f); uTo.value[l].copy(uFrom.value[l]).invert(); uGap.value[l] = gap * world / V().setFromMatrixScale(uFrom.value[l]).x; });
  }};
}
const within = (o, p) => { while(o){ if(o === p) return true; o = o.parent; } return false; };
