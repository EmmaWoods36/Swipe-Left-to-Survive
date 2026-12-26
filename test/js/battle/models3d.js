// Rigged 3D characters for the battle stage.
//
// A ModelFighter wraps one GLB character: it scales the model to the character's
// canon height, plays its combat animations, drives facial expressions (morph
// targets), recolors it (Versus palettes), finds its head for cinematic close-ups,
// and can wear modular closet parts that share its skeleton.
//
// The 2D art is never removed: stage3d keeps each character's card and only hides
// it once a model has actually loaded. If anything fails, the card stays.
import * as THREE from '../vendor/three.module.min.js';
import {tintHair} from '../closet/hairColor.js';
import {GLTFLoader} from '../vendor/addons/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/addons/meshopt_decoder.module.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';
import {fitObject, bindPose} from './bodyFit.js';
import {createHairLocks} from './hairLocks.js';
import {createSkirtLegs} from './skirtLegs.js';

// body masks (tools/body_mask.py), fetched once per piece
const _masks = new Map();
function loadMask(url){
  if(!_masks.has(url)) _masks.set(url, fetch(url).then(r => { if(!r.ok) throw new Error(url); return r.json(); }).then(j => ({
    prims: j.prims.map(p => ({verts: p.verts, tris: p.tris, bits: Uint8Array.from(atob(p.hide), c => c.charCodeAt(0))}))
  })));
  return _masks.get(url);
}

// ---------- device quality (also used by stage3d for the 2D cards) ----------
export const QUALITY = (() => {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const touch = (nav.maxTouchPoints || 0) > 0;
  const small = typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 820;
  const weak = (nav.deviceMemory && nav.deviceMemory <= 4) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4);
  const low = (touch && small) || !!weak;
  let forced = null;
  try{ forced = new URLSearchParams(location.search).get('quality'); }catch(e){}
  const tier = forced === 'high' ? 'high' : forced === 'low' ? 'low' : (low ? 'low' : 'high');
  return tier === 'low'
    ? {tier, pixelRatio: 1.25, antialias: false, particles: 70, anisotropy: 2, maxBones: 64}
    : {tier, pixelRatio: 2, antialias: true, particles: 160, anisotropy: 8, maxBones: 128};
})();

// ---------- loading (cached per file; each fight gets its own clone) ----------
const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
export function loadGLB(url){
  if(!cache.has(url)) cache.set(url, new Promise((res, rej) => gltfLoader.load(url, res, undefined, rej)).catch(e => { cache.delete(url); throw e; }));
  return cache.get(url);
}

// Shared humanoid clip library (handoff): idle, walk, run, talk, guard, hit_reaction,
// dodge, punch, kick, cast, victory, defeat, plus character signatures (signature,
// ultimate, transform). Older game action names are aliases, so existing calls keep working.
export const BASE_CLIPS = ['idle', 'walk', 'run', 'talk', 'guard', 'hit_reaction', 'dodge', 'punch', 'kick', 'cast', 'victory', 'defeat'];
const ALIAS = {attack: 'punch', attack2: 'kick', special: 'cast', hit: 'hit_reaction', heal: 'cast'};
const GUESS = {
  idle: /idle|stand|breath|ready|stance/i,
  walk: /walk/i,
  run: /run|sprint/i,
  talk: /talk|wave|gesture/i,
  guard: /guard|block|defen[cd]/i,
  hit_reaction: /hit.?react|hurt|react|damage|flinch|get.?hit|take.?hit|impact/i,
  dodge: /dodge|evade|sidestep|roll/i,
  punch: /punch|attack|strike|jab|slash|swing/i,
  kick: /kick|attack.?2|combo|heavy/i,
  cast: /cast|special|spell|power|blast/i,
  signature: /signature|special|super/i,
  ultimate: /ultimate|finisher|super|signature/i,
  victory: /victory|win|celebrat|dance|pose/i,
  defeat: /defeat|death|die|dying|knock.?out|ko\b|fall/i,
  transform: /transform|power.?up|charge|ascend/i
};
// fallbacks when a model lacks a clip: signature -> cast -> punch, etc.
const FALLBACK = {pose: ['idle'], throw: ['cast', 'punch'], signature: ['cast', 'punch'], ultimate: ['signature', 'cast', 'punch'], kick: ['punch'], cast: ['punch'], dodge: ['guard', 'hit_reaction'], guard: ['hit_reaction'], run: ['walk'], transform: ['cast', 'victory']};
const LOOPING = new Set(['idle', 'walk', 'run', 'talk']);
const HOLD = new Set(['defeat', 'victory']);

// Handoff expression set; older names map onto it
export const EXPRESSIONS = ['neutral', 'smile', 'laugh', 'surprised', 'annoyed', 'angry', 'sad', 'concerned', 'embarrassed', 'disgusted', 'determined', 'smirk'];
const EXPR_ALIAS = {happy: 'smile', shocked: 'surprised', smug: 'smirk', hurt: 'concerned'};
// Dec 26 (Amber): everyone's faces have six shape keys (Happy, Excited, Hurt, Defeated, Shocked, Triumphant; Neutral is the face at rest).
// Built by tools/faces/clean/expr.py. The older names are mixes of them.
export const FACE_KEYS = ['Happy', 'Excited', 'Hurt', 'Defeated', 'Shocked', 'Triumphant'];
const KEY_MIX = {
  neutral: {}, happy: {Happy: 1}, excited: {Excited: 1}, hurt: {Hurt: 1}, defeated: {Defeated: 1}, shocked: {Shocked: 1}, triumphant: {Triumphant: 1},
  smile: {Happy: 1}, laugh: {Excited: 1}, surprised: {Shocked: 1}, annoyed: {Defeated: 0.5}, angry: {Hurt: 0.8}, sad: {Defeated: 1}, concerned: {Hurt: 0.6},
  embarrassed: {Defeated: 0.5}, disgusted: {Hurt: 0.6}, determined: {Triumphant: 1}, smirk: {Triumphant: 1}
};
// which face goes with which move, for fighters who have the six keys
const KEY_FACE = {punch: 'determined', kick: 'determined', cast: 'excited', signature: 'triumphant', ultimate: 'excited', throw: 'determined', hit_reaction: 'hurt', guard: 'concerned', dodge: 'happy', victory: 'triumphant', defeat: 'defeated', idle: 'neutral', transform: 'excited', talk: 'happy'};

// What a 2D pose image means, so the engine's existing pose changes drive the model
export function actionFromArt(src = ''){
  const f = src.split('/').pop().toLowerCase();
  if(/goddess/.test(f)) return 'goddess';
  if(/idle|stand(ing)?\.|headshot|fullbody|card/.test(f)) return 'idle';
  if(/hurt|hit\./.test(f)) return 'hit_reaction';
  if(/defend|guard|block/.test(f)) return 'guard';
  if(/victory/.test(f)) return 'victory';
  if(/defeat/.test(f)) return 'defeat';
  if(/kick/.test(f)) return 'kick';
  if(/ultimate/.test(f)) return 'ultimate';
  if(/special|blast|beam|flag/.test(f)) return 'cast';
  if(/punch|attack/.test(f)) return 'punch';
  return null;
}

export class ModelFighter {
  // bodyUnits: canon body height (soles to skull, no hair/heels/crown/halo).
  // heightUnits: the 2D art's drawn height (body + hair), used only as the fallback basis.
  constructor(gltf, entry, {heightUnits, bodyUnits = null, side}){
    this.entry = entry; this.side = side;
    this.root = SkeletonUtils.clone(gltf.scene);
    this.clips = gltf.animations || [];
    this.group = new THREE.Group();     // positioned by stage3d (lunge / knock)
    this.yawGroup = new THREE.Group();
    this.group.add(this.yawGroup); this.yawGroup.add(this.root);
    // own materials per fighter, so palettes and hit flashes never leak into another fight or clone
    this.materials = [];
    this.morphMeshes = [];
    this.root.traverse(o => {
      o.userData.sharedModel = true;   // geometry/textures are shared with the cache: stage cleanup skips them
      if(o.isMesh){
        o.frustumCulled = false;   // skinned bounds lag behind animation; avoid popping
        o.material = Array.isArray(o.material) ? o.material.map(m => this._own(m)) : this._own(o.material);
        if(o.morphTargetDictionary && o.morphTargetInfluences){ this.morphMeshes.push(o); if('Triumphant' in o.morphTargetDictionary && 'Hurt' in o.morphTargetDictionary) this.hasFaceKeys = true; }
      }
    });
    // entry.fit: this body is narrowed to regular Amy's measurements, and so is each piece put on it (bodyFit.js)
    if(entry.fit){ this.fitRef = bindPose(this.root); fitObject(this.root, entry.fit, this.fitRef); }
    // canon height, measured soles to skull (handoff): afro, crown, heels and halos don't count.
    // 1) a skull-top marker in the file (HeadTop_End / Skull_Top), 2) entry.skullFrac (fraction
    // of the full height where the skull ends), 3) fallback: full height = the 2D art's drawn height.
    this.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.root);
    const h = Math.max(0.01, box.max.y - box.min.y);
    let marker = null;
    this.root.traverse(o => { if(!marker && /^(mixamorig:?)?(headtop(_end)?|head_?top|skull_?top)$/i.test(o.name)) marker = o; });
    if(bodyUnits && marker){
      const p = new THREE.Vector3(); marker.getWorldPosition(p);
      // skullMarkerFix: where the file's marker landed on top of the hair instead of the skull (Chloe's and Mia's
      // buns), the fraction of the marker height that is really skull. Measured from the neck: the cast's
      // neck sits at ~83.4% of soles-to-skull (Jade, same batch); Chloe's marker put it at 79.1%, Mia's at 80.7%.
      const skull = Math.max(0.01, (p.y - box.min.y) * (entry.skullMarkerFix || 1));
      // heels don't count (Dec 12, Amber: Camila read small next to Amy): in flat shoes the ankle joint sits at
      // ~7% of soles-to-skull height; anything above that is heel or platform, so it's left out of the
      // measurement. Camila's heels were costing her ~9 cm, Amy's boots ~6 cm.
      let ankle = Infinity; const q = new THREE.Vector3();
      this.root.traverse(o => { if(o.isBone && /^(mixamorig:?)?(left|right)foot$/i.test(o.name)){ o.getWorldPosition(q); ankle = Math.min(ankle, q.y - box.min.y); } });
      this.heel = isFinite(ankle) ? Math.max(0, Math.min(ankle - 0.07 * skull, 0.12 * skull)) : 0;
      this.baseScale = bodyUnits / Math.max(0.01, skull - this.heel); this.heightBasis = this.heel > 0.005 * skull ? 'skull marker (heels left out)' : 'skull marker';
    }else if(bodyUnits && entry.skullFrac){
      this.baseScale = bodyUnits / (h * entry.skullFrac); this.heightBasis = 'skullFrac';
    }else{
      this.baseScale = heightUnits / h; this.heightBasis = 'drawn height (fallback)';
    }
    heightUnits = h * this.baseScale;   // what the model really measures, hair included
    this.root.position.y = -box.min.y;
    this.root.position.x = -(box.min.x + box.max.x) / 2;
    this.root.position.z = -(box.min.z + box.max.z) / 2;
    this.sizeK = 1;
    this._applyScale();
    // face the opponent, turned a little toward the camera
    const face = side === 'amy' ? Math.PI / 2 - 0.42 : -Math.PI / 2 + 0.42;
    this.yawGroup.rotation.y = face + (entry.yaw || 0) * (side === 'amy' ? 1 : -1);
    this.heightUnits = heightUnits;
    // head (for close-ups)
    const want = entry.headBone ? new RegExp('^' + entry.headBone + '$', 'i') : /head$|head\b|^head/i;
    this.root.traverse(o => { if(!this.head && (o.isBone || o.type === 'Object3D' || o.isMesh) && want.test(o.name) && !/end|top/i.test(o.name)) this.head = o; });
    // animation
    this.mixer = new THREE.AnimationMixer(this.root);
    this.mixer.addEventListener('finished', e => { if(e.action === this.current && !this.holding) this.play('idle'); });
    this.current = null; this.currentName = null; this.holding = false; this.lastPlay = 0;
    this.expr = {};      // morph name -> {from,to,t}
    this.flash = 0; this.opacity = 1;
    this.parts = {};     // slot -> Object3D
    // hairLocks: long hair that is part of the model itself but has joints of its own (test/tools/faces/slts_body_hair.py):
    // it moves section by section, with the same motion as Amy's loose hairstyles (hairLocks.js)
    this.ownHair = null;
    if(entry.hairLocks) try {
      const bones = {}; this.root.traverse(o => { if(o.isBone && !bones[o.name]) bones[o.name] = o; });
      this.ownHair = createHairLocks(this.root, this.root, bones, entry.hairLocks === true ? {kind: 'loose'} : entry.hairLocks);
    } catch(err){ console.warn('hair joints failed, the hair stays still', err); }
    this.play('idle');
  }

  _own(m){
    const c = m.clone();
    c.userData.baseColor = c.color ? c.color.clone() : null;
    c.userData.baseEmissive = c.emissive ? c.emissive.clone() : null;
    this.materials.push(c);
    return c;
  }
  _applyScale(){ const s = this.baseScale * this.sizeK; this.yawGroup.scale.setScalar(s); }

  hasClip(action){ return !!this._clip(action); }
  _clip(action, seen = new Set()){
    if(seen.has(action)) return null; seen.add(action);
    const clips = this.entry.clips || {};
    // the registry may name the clip under the handoff name or an older alias
    const keys = [action, ALIAS[action], ...Object.keys(ALIAS).filter(k => ALIAS[k] === action)].filter(Boolean);
    const want = keys.map(k => clips[k]).find(Boolean);
    if(want){ const c = this.clips.find(c => c.name.toLowerCase() === String(want).toLowerCase()); if(c) return c; }
    const name = ALIAS[action] || action;
    const re = GUESS[name];
    const found = re ? this.clips.find(c => re.test(c.name)) : null;
    if(found) return found;
    for(const f of FALLBACK[name] || []){ const c = this._clip(f, seen); if(c) return c; }
    return null;
  }

  // Play a combat action; falls back gracefully (attack2 -> attack, guard -> hit, heal -> victory)
  play(action, {force = false} = {}){
    const now = performance.now();
    if(!force && action === this.currentName && now - this.lastPlay < 200) return true;
    const clip = this._clip(action);
    if(!clip) return false;
    action = ALIAS[action] || action;
    const next = this.mixer.clipAction(clip);
    next.reset();
    next.setLoop(LOOPING.has(action) ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    next.clampWhenFinished = true;
    this.holding = HOLD.has(action);
    next.enabled = true; next.setEffectiveWeight(1).setEffectiveTimeScale(1);
    if(this.current && this.current !== next) next.crossFadeFrom(this.current, 0.18, false);
    next.play();
    this.current = next; this.currentName = action; this.lastPlay = now;
    // matching face
    const face = {punch: 'determined', kick: 'determined', cast: 'angry', signature: 'determined', ultimate: 'angry', hit_reaction: 'surprised', guard: 'determined', dodge: 'smirk', victory: 'smile', defeat: 'sad', idle: 'neutral', transform: 'determined'}[action];
    const mine = (this.hasFaceKeys && KEY_FACE[action]) || face;
    if(mine) this.setExpression(mine);
    return true;
  }

  // Freeze on one frame of an action (photo poses). frac: 0 = start, 1 = end of the clip
  pose(action, frac = 0.5){
    const clip = this._clip(action) || this._clip('idle'); if(!clip) return false;
    this.mixer.stopAllAction();
    const act = this.mixer.clipAction(clip);
    act.reset(); act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; act.play();
    act.time = Math.min(clip.duration - 0.001, Math.max(0, clip.duration * frac));
    act.paused = true; this.current = act; this.currentName = 'pose'; this.holding = true;
    this.mixer.update(0);
    return true;
  }

  // Facial expression via morph targets (blendshapes), eased in over ~0.25 s
  setExpression(name){
    const asked = String(name).toLowerCase();
    name = EXPR_ALIAS[name] || name;
    if(!this.morphMeshes.length) return false;
    const table = this.entry.expressions && this.entry.expressions[name];
    const targets = {};
    // everything else relaxes to 0
    for(const m of this.morphMeshes) for(const k of Object.keys(m.morphTargetDictionary)) targets[k] = 0;
    if(table) Object.assign(targets, table);
    else if(this.hasFaceKeys && KEY_MIX[asked]) Object.assign(targets, KEY_MIX[asked]);
    else for(const m of this.morphMeshes) for(const k of Object.keys(m.morphTargetDictionary)) if(k.toLowerCase() === name.toLowerCase()) targets[k] = 1;
    for(const [k, v] of Object.entries(targets)) this.expr[k] = {to: v};
    this.expression = name;
    return true;
  }

  // Versus alternate colors: named materials get palette colors; with no palette defined, shift hue
  setPalette(index = 0){
    const pal = this.entry.palettes && this.entry.palettes[index];
    for(const m of this.materials){
      if(!m.color || !m.userData.baseColor) continue;
      m.color.copy(m.userData.baseColor);
      if(index === 0) continue;
      if(pal && pal.materials){ if(pal.materials[m.name]) m.color.set(pal.materials[m.name]); }
      else m.color.offsetHSL((0.33 * index) % 1, 0, 0);
    }
    this.palette = index;
  }

  headWorld(target = new THREE.Vector3()){
    if(this.head){ this.head.getWorldPosition(target); return target; }
    this.group.getWorldPosition(target); target.y += this.heightUnits * this.sizeK * 0.9; return target;
  }

  setVisible(v){ this.group.visible = v; }
  setSize(k){ this.sizeK = k; this._applyScale(); }

  // Modular closet parts (hair, tops, shoes...). Skinned parts are re-bound to this
  // body's skeleton by bone name; rigid parts (earrings, bags) attach to a named bone.
  equipPart(slot, partGltf, {hides = [], bone = null, pose = null, mask = null, flutter = 0, snug = 1, tint = null, sway = 0, onTop = 0, locks = null, legs = 0, under = null} = {}){
    this.unequip(slot);
    const part = SkeletonUtils.clone(partGltf.scene);
    const bones = {};
    this.root.traverse(o => { if(o.isBone) bones[o.name] = o; });
    let skinned = 0;
    part.traverse(o => {
      if(o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(m => this._own(m)) : this._own(o.material);
      if(o.isSkinnedMesh){
        const mapped = o.skeleton.bones.map(b => bones[b.name] || b);
        o.bind(new THREE.Skeleton(mapped, o.skeleton.boneInverses), o.bindMatrix);
        o.frustumCulled = false; skinned++;
      }
    });
    if(tint) tintHair(part, tint);   // a hair colour chosen at the salon (closet/hairColor.js)
    // onTop: long hair is fitted to her standing straight; when she moves, her cardigan pokes through it in patches.
    // Drawing the hair as if it were this many depth steps nearer wins those ties (about a centimetre at doll distance).
    if(onTop) part.traverse(o => { if(o.isMesh) for(const m of (Array.isArray(o.material) ? o.material : [o.material])){ m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -onTop; } });
    if(this.entry.fit) fitObject(part, this.entry.fit, this.fitRef, snug);   // the same narrowing as the body it goes on, more for a piece marked snug (bodyFit.js)
    // drop the part's own copy of the rig when every bone found a match in ours
    const partBones = []; part.traverse(o => { if(o.isBone && !/^SM_/.test(o.name)) partBones.push(o); });
    if(skinned && partBones.every(b => bones[b.name])) partBones.filter(b => b.parent && !b.parent.isBone).forEach(b => b.parent.remove(b));
    part.traverse(o => o.userData.sharedModel = true);
    const host = (bone && bones[bone]) || this.root;
    host.add(part);
    const hidden = [];
    // hide base-body pieces the part replaces (a multi-material piece is a group of meshes under that name)
    for(const name of hides) this.root.traverse(o => { if(o.isMesh && (o.name === name || (o.parent && o.parent.name === name)) && o.visible && !part.getObjectById(o.id)){ o.visible = false; hidden.push(o); } });
    // pose: joint-local rotation deltas (and a small lift) the piece needs while it's worn, e.g. heels tip the
    // feet onto the balls and raise her a centimetre. Applied after the animation every frame (see update).
    let poseFix = null;
    if(pose){
      const rot = Object.entries(pose.rotations || {}).filter(([n]) => bones[n]).map(([n, q]) => [bones[n], new THREE.Quaternion(...q)]);
      // the lift moves the whole model (its root isn't animated, in model units); undone on unequip
      const lift = pose.liftY || 0; this.root.position.y += lift;
      poseFix = {rot, lift};
    }
    // corrective shape keys made for the Studio "Pose" (Moe) clip, e.g. Moe_Drape / Moe_Clearance: 0 normally,
    // eased to 1 while that clip plays (see update). Seat_* targets stay at 0: the game has no matching seat motion.
    const moe = [];
    part.traverse(o => { const d = o.morphTargetDictionary; if(o.isMesh && d) for(const k in d) if(/^Moe_/.test(k)) moe.push([o, d[k]]); });
    // locks: hair with joints of its own moves lock by lock (hairLocks.js); other hair leans a little as one (_sway)
    let hair = null;
    if(locks) try { hair = createHairLocks(part, this.root, bones, locks); } catch(err){ console.warn('hair joints failed, the hair stays still', err); }
    let skirt = null;      // legs: a skirt that makes room for her legs when she moves (skirtLegs.js)
    if(legs) try { skirt = createSkirtLegs(part, this.root, legs === true ? {} : legs); } catch(err){ console.warn('skirt legs failed', err); }
    this.parts[slot] = {obj: part, skirt, hidden, poseFix, mask: null, moe, moeW: 0, flutter: flutter ? this._flutter(part, flutter) : null, hair, sway: sway && !hair ? this._sway(part, sway, bones) : null};
    // mask: the body triangles this piece covers (tools/body_mask.py). Hidden while it's worn, so her skin and
    // bandeau stay under her clothes instead of poking through when she moves.
    this.parts[slot].under = under; this._underColor();
    if(mask){
      const rec = this.parts[slot];
      loadMask(mask).then(m => { if(this.parts[slot] === rec){ rec.mask = m; this._applyMasks(); } }).catch(() => {});
    }
    return part;
  }
  // sway: hair that moves. Each hair piece carries, in the alpha of its vertex colour, how much each point moves: 0 on
  // her scalp, rising to 1 at the free ends (test/tools/hair/slts_fit_amy_hair.py works it out when the piece is fitted;
  // the colour itself is white). A point just behind her head is followed every frame; the hair is a weight on a spring
  // behind that point, so it lags when she starts moving, swings past when she stops, and settles. The lag is added after
  // skinning, growing with that amount to the power 1.5, with a slow idle drift on top so it is never dead still.
  // Movement toward her body's middle is damped so lengths don't swing through her. The lining under the hair (material
  // Amy_Hair_Roots) is left alone: it stays on her skin. `amount` scales the whole effect (1 = normal).
  // The lag and the stored amounts are in model units, in the model's own frame (her head is near y 0.86).
  _sway(part, amount, bones){
    const head = Object.values(bones).find(b => /Head$/.test(b.name) && !/Top/.test(b.name)); if(!head) return null;
    const rec = {head, amount, meshes: [], x: new THREE.Vector3(), v: new THREE.Vector3(), q: null, t: Math.random() * 10,
      uLag: {value: new THREE.Vector3()}, uT: {value: new THREE.Vector3()}};
    this.root.updateMatrixWorld(true);
    const rootInv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    part.traverse(o => {
      if(!o.isSkinnedMesh || !o.geometry.attributes.color || o.geometry.attributes.color.itemSize < 4) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if(mats.some(m => m && m.name === 'Amy_Hair_Roots')) return;
      // after skinning a vertex is in the mesh's own units (gltfpack stores positions as integers and scales the node
      // above the mesh back down), so the lag, which is in model units, is converted per mesh
      const toModel = new THREE.Matrix4().multiplyMatrices(rootInv, o.matrixWorld), sc = new THREE.Vector3().setFromMatrixScale(toModel).x || 1;
      const uUnit = {value: 1 / sc}, uAxis = {value: new THREE.Vector3(0, 0, 0).applyMatrix4(toModel.clone().invert())};
      for(const m of mats){
        m.onBeforeCompile = sh => {
          sh.uniforms.uSwayLag = rec.uLag; sh.uniforms.uSwayT = rec.uT; sh.uniforms.uSwayUnit = uUnit; sh.uniforms.uSwayAxis = uAxis;
          sh.vertexShader = 'uniform vec3 uSwayLag;\nuniform vec3 uSwayT;\nuniform float uSwayUnit;\nuniform vec3 uSwayAxis;\n' + sh.vertexShader.replace('#include <skinning_vertex>',
            '#include <skinning_vertex>\n#ifdef USE_COLOR_ALPHA\n  { float a = color.a; float f = a * sqrt(a); float t = uSwayT.x; vec3 mp = (transformed - uSwayAxis) / uSwayUnit; vec3 lag = uSwayLag;\n' +
            '    lag += vec3(sin(t * 1.1 + a * 2.6 + mp.y * 9.0), 0.0, 0.8 * cos(t * 0.8 + a * 2.1 + mp.x * 7.0)) * uSwayT.y;\n' +
            '    vec2 nr = mp.xz / max(length(mp.xz), 1e-4); float inward = min(0.0, dot(lag.xz, nr)); lag.xz -= nr * inward * 0.75;\n' +
            '    transformed += lag * uSwayUnit * f; }\n#endif');
        };
        m.customProgramCacheKey = () => 'sway';
        m.needsUpdate = true;
      }
      rec.meshes.push(o);
    });
    return rec.meshes.length ? rec : null;
  }
  // one step of the spring (called from update). Works in model units: the followed point's movement is brought into the
  // model's own frame, so the same numbers suit the closet doll and a fighter of any size on the stage.
  _swayStep(s, dt){
    dt = Math.min(dt, 1 / 20); if(!(dt > 0)) return;
    s.t += dt; s.uT.value.set(s.t, 0.0035 * s.amount, 0);
    this.root.updateMatrixWorld(true);
    const p = this._swayP || (this._swayP = new THREE.Vector3()), inv = this._swayM || (this._swayM = new THREE.Matrix4()), m3 = this._swayM3 || (this._swayM3 = new THREE.Matrix3());
    p.set(0, -0.05, -0.10).applyMatrix4(s.head.matrixWorld);                    // a point behind and below the middle of her head, in the world: turning her head moves it, and so does her whole body moving
    inv.copy(this.root.matrixWorld).invert(); m3.setFromMatrix4(inv);
    const k = s.x.set(1, 0, 0).applyMatrix3(m3).length() || 1;                  // model units per world unit
    if(!s.q || s.q.distanceTo(p) * k > 0.6){ s.q = p.clone(); s.v.set(0, 0, 0); s.uLag.value.set(0, 0, 0); return; }   // first frame, or she was placed somewhere else: no swing from that
    // the weight: pulled toward the point by a spring, slowed by drag. About 1.3 swings a second, settling in under a second.
    const K = 70, D = 7.5;
    s.v.addScaledVector(s.x.copy(p).sub(s.q), K * dt).addScaledVector(s.v, -D * dt);
    s.q.addScaledVector(s.v, dt);
    const lag = s.x.copy(s.q).sub(p), max = 0.06 * s.amount / k;                // how far the weight trails the point (world units)
    if(lag.length() > max){ lag.setLength(max); s.q.copy(p).add(lag); s.v.multiplyScalar(0.6); }
    s.uLag.value.copy(lag).applyMatrix3(m3).multiplyScalar(s.amount);           // model units, in the model's own directions; the shader turns them into each mesh's units
    s.x.copy(s.uLag.value);
  }
  // flutter: loose fabric that hangs from a limb (the Goddess arm drapes) sways and ripples instead of riding the
  // arm like a board. Per vertex, aFlow runs 0 at the anchor (top of each drape, split by which arm it follows) to 1 at
  // the tip; the vertex shader adds a travelling wave after skinning, growing with aFlow^2. amp is in metres.
  _flutter(part, amp){
    const u = {value: new THREE.Vector3(Math.random() * 10, 0, 0)};
    const rootScale = new THREE.Vector3(); this.root.updateMatrixWorld(true); this.root.getWorldScale(rootScale);
    part.traverse(o => {
      if(!o.isSkinnedMesh) return;
      const g = o.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
      if(!g.attributes.aFlow){
        const side = new Int8Array(pos.count), lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
        for(let i = 0; i < pos.count; i++){
          let best = 0, bw = -1; for(let k = 0; k < 4; k++){ const w = sw.getComponent(i, k); if(w > bw){ bw = w; best = si.getComponent(i, k); } }
          const name = (o.skeleton.bones[best] && o.skeleton.bones[best].name) || '';
          const sd = /Right/.test(name) ? 1 : 0; side[i] = sd;
          const y = pos.getY(i); if(y < lo[sd]) lo[sd] = y; if(y > hi[sd]) hi[sd] = y;
        }
        const flow = new Float32Array(pos.count);
        for(let i = 0; i < pos.count; i++){ const sd = side[i], span = (hi[sd] - lo[sd]) || 1; const t = (hi[sd] - pos.getY(i)) / span; flow[i] = Math.max(0, Math.min(1, (t - 0.12) / 0.88)); }
        g.setAttribute('aFlow', new THREE.BufferAttribute(flow, 1));
      }
      // metres -> this mesh's local units (gltfpack quantizes positions and scales the node)
      o.updateMatrixWorld(true); const ms = new THREE.Vector3(); o.getWorldScale(ms);
      const localAmp = amp * rootScale.x / (ms.x || 1);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for(const m of mats){
        m.onBeforeCompile = sh => {
          sh.uniforms.uFlutter = u;
          sh.vertexShader = 'attribute float aFlow;\nuniform vec3 uFlutter;\n' + sh.vertexShader.replace('#include <skinning_vertex>',
            '#include <skinning_vertex>\n  { float f = aFlow * aFlow; float t = uFlutter.x;\n' +
            '    transformed += vec3(sin(t * 1.7 + aFlow * 3.4) + 0.35 * sin(t * 3.1 + aFlow * 6.0), 0.18 * sin(t * 2.3 + aFlow * 4.0), 0.7 * cos(t * 1.3 + aFlow * 2.6)) * uFlutter.y * f; }');
        };
        m.customProgramCacheKey = () => 'flutter';
        m.needsUpdate = true;
      }
      u.value.y = localAmp;
    });
    return u;
  }
  // Dec 22: the doll's strapless bra and briefs are painted on her body in pink (test/tools/hair/slts_underlayer.py). They take the
  // colour of the piece worn over them (`under` in data/closet3d.js), so where an edge does show it reads as that piece's lining.
  // The bra follows her dress or top, the briefs her dress or bottoms. Skin has more green than blue and the pink the
  // other way round, which is how the shader tells them apart.
  _underColor(){
    if(!this._under){
      this._under = {bra: {value: new THREE.Vector4(0, 0, 0, 0)}, brief: {value: new THREE.Vector4(0, 0, 0, 0)}};
      this.root.traverse(o => {
        if(!o.isSkinnedMesh || Array.isArray(o.material) || !/^Amy base coverage/.test(o.material.name)) return;
        const pos = o.geometry.attributes.position; let lo = Infinity, hi = -Infinity;
        for(let i = 0; i < pos.count; i++){ const y = pos.getY(i); if(y < lo) lo = y; if(y > hi) hi = y; }
        const waist = {value: lo + (hi - lo) * 0.8}, u = this._under, m = o.material;      // between briefs and bra
        m.onBeforeCompile = sh => {
          sh.uniforms.uBra = u.bra; sh.uniforms.uBrief = u.brief; sh.uniforms.uWaist = waist;
          sh.vertexShader = 'varying float vUnderY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vUnderY = position.y;');
          sh.fragmentShader = 'uniform vec4 uBra;\nuniform vec4 uBrief;\nuniform float uWaist;\nvarying float vUnderY;\n' + sh.fragmentShader.replace('#include <map_fragment>',
            '#include <map_fragment>\n  { vec4 uc = vUnderY > uWaist ? uBra : uBrief; vec3 c = diffuseColor.rgb; float k = smoothstep(-0.01, 0.05, c.b - c.g) * uc.a;\n' +
            '    diffuseColor.rgb = mix(c, uc.rgb * clamp(dot(c, vec3(0.21, 0.72, 0.07)) / 0.36, 0.5, 1.3), k); }');
        };
        m.customProgramCacheKey = () => 'under'; m.needsUpdate = true;
      });
    }
    const of = (...slots) => { for(const s of slots) if(this.parts[s] && this.parts[s].under) return this.parts[s].under; return null; }, col = this._underC || (this._underC = new THREE.Color());
    for(const [k, hex] of [['bra', of('dress', 'top')], ['brief', of('dress', 'bottom')]]){ if(hex) col.set(hex); this._under[k].value.set(col.r, col.g, col.b, hex ? 1 : 0); }
  }
  // Rebuild the body's triangle lists without every triangle covered by a worn piece. Each body primitive keeps its
  // own copy of the geometry on first use (clones share geometry) and its full index list to restore from.
  _applyMasks(){
    const masks = Object.values(this.parts).map(p => p.mask).filter(Boolean);
    const inPart = new Set(); Object.values(this.parts).forEach(p => p.obj.traverse(o => inPart.add(o)));
    this.root.traverse(o => {
      if(!o.isSkinnedMesh || inPart.has(o) || !o.geometry.index) return;
      const ud = o.userData;
      if(!ud.fullIndex){
        if(!masks.length) return;
        o.geometry = o.geometry.clone(); ud.fullIndex = o.geometry.index.array.slice();
      }
      const full = ud.fullIndex, nt = full.length / 3, nv = o.geometry.attributes.position.count;
      const hide = new Uint8Array(nt);
      for(const m of masks) for(const pr of m.prims) if(pr.verts === nv && pr.tris === nt) for(let t = 0; t < nt; t++) if(pr.bits[t >> 3] & (1 << (t & 7))) hide[t] = 1;
      let k = 0; const out = new full.constructor(full.length);
      for(let t = 0; t < nt; t++) if(!hide[t]){ out[k++] = full[3 * t]; out[k++] = full[3 * t + 1]; out[k++] = full[3 * t + 2]; }
      o.geometry.setIndex(new THREE.BufferAttribute(out.slice(0, k), 1));
    });
  }
  unequip(slot){
    const p = this.parts[slot]; if(!p) return;
    p.obj.parent && p.obj.parent.remove(p.obj);
    p.hidden.forEach(o => o.visible = true);
    if(p.hair) p.hair.dispose();
    if(p.poseFix && p.poseFix.lift) this.root.position.y -= p.poseFix.lift;
    delete this.parts[slot]; this._underColor();
    if(p.mask) this._applyMasks();
  }

  // Amy's standing clip drops her chin to her chest (54 degrees) every few seconds, which hides her face and drags her hair about
  // (Dec 21). While that clip plays, a model marked chinUp in data/characterModels.js looks down no further than about 15 degrees:
  // glances up to 8 degrees are left alone, deeper ones are eased off. Her other moves are not touched.
  _chinUp(dt){
    if(!this.entry.chinUp) return;
    if(!this._chin){
      let bone = null, inv = null;
      this.root.traverse(o => { if(!inv && o.isSkinnedMesh){ const i = o.skeleton.bones.findIndex(b => /Head$/.test(b.name)); if(i >= 0){ bone = o.skeleton.bones[i]; inv = o.skeleton.boneInverses[i]; } } });
      this._chin = {bone, inv, raw: new THREE.Quaternion(), w: 1, used: false, m: new THREE.Matrix4(), f: new THREE.Vector3(), r: new THREE.Vector3(), q: new THREE.Quaternion(), p: new THREE.Quaternion(), pi: new THREE.Quaternion()};
    }
    const c = this._chin; if(!c.bone) return;
    const standing = !!(this.current && this.current.getClip().name === (this.entry.clips || {}).idle);
    c.w += ((standing ? 1 : 0) - c.w) * Math.min(1, dt * 9); c.raw.copy(c.bone.quaternion); c.used = true;
    if(c.w < 0.01) return;
    c.bone.updateWorldMatrix(true, false); c.f.set(0, 0, 1).transformDirection(c.m.multiplyMatrices(c.bone.matrixWorld, c.inv));
    const down = -Math.asin(Math.max(-1, Math.min(1, c.f.y))) * 180 / Math.PI, free = 8; if(down <= free) return;
    const want = free + 8 * (1 - Math.exp(-(down - free) / 16)), lift = Math.min(1, c.w) * (down - want) * Math.PI / 180;
    c.r.set(c.f.z, 0, -c.f.x).normalize();                                      // her left-right axis, level: tipping about it only raises her chin
    c.q.setFromAxisAngle(c.r, -lift); c.bone.parent.getWorldQuaternion(c.p); c.pi.copy(c.p).invert();
    c.bone.quaternion.premultiply(c.pi.multiply(c.q).multiply(c.p));
  }
  update(dt){
    if(this._chin && this._chin.used) this._chin.bone.quaternion.copy(this._chin.raw);   // the clip carries on from its own pose, not the corrected one
    this.mixer.update(dt);
    this._chinUp(dt);
    const inMoe = !!(this.current && this.current.getClip && this.current.getClip().name === 'Pose');
    const hairs = [];
    for(const p of Object.values(this.parts)){
      if(p.flutter) p.flutter.value.x += dt;
      if(p.sway) this._swayStep(p.sway, dt);
      if(p.hair && this.root.visible) hairs.push(p.hair);
      if(p.moe && p.moe.length){
        const t = inMoe ? 1 : 0;
        if(p.moeW !== t){ p.moeW = t > p.moeW ? Math.min(t, p.moeW + dt * 4) : Math.max(t, p.moeW - dt * 4); for(const [o, i] of p.moe) o.morphTargetInfluences[i] = p.moeW; }
      }
      if(!p.poseFix) continue;
      for(const [b, q] of p.poseFix.rot) b.quaternion.multiply(q);
    }
    for(const p of Object.values(this.parts)) if(p.skirt) p.skirt.update();
    if(this.ownHair && this.root.visible) hairs.push(this.ownHair);
    for(const h of hairs) h.update(dt);     // last, once every joint is where it will be drawn
    for(const m of this.morphMeshes){
      for(const [k, e] of Object.entries(this.expr)){
        const i = m.morphTargetDictionary[k]; if(i === undefined) continue;
        const cur = m.morphTargetInfluences[i];
        m.morphTargetInfluences[i] = cur + (e.to - cur) * Math.min(1, dt * 9);
      }
    }
    // hit flash and fade-out
    for(const m of this.materials){
      if(m.emissive && m.userData.baseEmissive){
        m.emissive.copy(m.userData.baseEmissive);
        // UAT Dec 13: a full-strength white flash turned both fighters into pale silhouettes on big hits.
        // A short, capped, warm tint reads as "hit" and keeps the fighter (and their reaction) visible.
        if(this.flash > 0.01){ const k = Math.min(1, this.flash) * 0.26; m.emissive.add(new THREE.Color(k, k * 0.86, k * 0.92)); }
      }
      if(this.opacity < 1){ if(!m.userData.faded){ m.userData.baseTransparent = m.transparent; m.userData.faded = true; } m.transparent = true; m.opacity = this.opacity; }
      else if(m.userData.faded){ m.opacity = 1; m.transparent = m.userData.baseTransparent; m.userData.faded = false; }   // faded back in (3D supports)
    }
  }

  dispose(){
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.materials.forEach(m => m.dispose());   // geometry/textures stay cached for the next fight
    this.group.parent && this.group.parent.remove(this.group);
  }
}

export async function createModelFighter(entry, opts){
  const gltf = await loadGLB(entry.glb);
  return new ModelFighter(gltf, entry, opts);
}
