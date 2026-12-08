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
import {GLTFLoader} from '../vendor/addons/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/addons/meshopt_decoder.module.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';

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

// Guess which clip in the file is which combat action, when the registry doesn't say.
const GUESS = {
  idle: /idle|stand|breath|ready|stance/i,
  attack: /punch|attack|strike|jab|slash|hit_?\d|swing/i,
  attack2: /kick|attack.?2|combo|heavy/i,
  special: /special|super|cast|spell|ultimate|signature|power/i,
  guard: /guard|block|defen[cd]/i,
  heal: /heal|recover|buff|cheer/i,
  hit: /hurt|react|damage|flinch|get.?hit|take.?hit|impact/i,
  victory: /victory|win|celebrat|dance|pose/i,
  defeat: /defeat|death|die|dying|knock.?out|ko\b|fall/i,
  transform: /transform|power.?up|charge|ascend/i,
  walk: /walk|run/i,
  talk: /talk|wave|gesture/i
};
const LOOPING = new Set(['idle', 'walk', 'talk']);
const HOLD = new Set(['defeat', 'victory']);

// What a 2D pose image means, so the engine's existing pose changes drive the model
export function actionFromArt(src = ''){
  const f = src.split('/').pop().toLowerCase();
  if(/goddess/.test(f)) return 'goddess';
  if(/idle|stand(ing)?\.|headshot|fullbody|card/.test(f)) return 'idle';
  if(/hurt|hit\./.test(f)) return 'hit';
  if(/defend|guard|block/.test(f)) return 'guard';
  if(/victory/.test(f)) return 'victory';
  if(/defeat/.test(f)) return 'defeat';
  if(/kick/.test(f)) return 'attack2';
  if(/special|blast|beam|ultimate|flag/.test(f)) return 'special';
  if(/punch|attack/.test(f)) return 'attack';
  return null;
}

export class ModelFighter {
  constructor(gltf, entry, {heightUnits, side}){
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
        if(o.morphTargetDictionary && o.morphTargetInfluences) this.morphMeshes.push(o);
      }
    });
    // canon height: scale the bind pose so its full height (hair included) matches the 2D art
    this.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.root);
    const h = Math.max(0.01, box.max.y - box.min.y);
    this.baseScale = heightUnits / h;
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
  _clip(action){
    const want = this.entry.clips && this.entry.clips[action];
    if(want){ const c = this.clips.find(c => c.name.toLowerCase() === String(want).toLowerCase()); if(c) return c; }
    const re = GUESS[action];
    return re ? this.clips.find(c => re.test(c.name)) : null;
  }

  // Play a combat action; falls back gracefully (attack2 -> attack, guard -> hit, heal -> victory)
  play(action, {force = false} = {}){
    const now = performance.now();
    if(!force && action === this.currentName && now - this.lastPlay < 200) return true;
    let clip = this._clip(action);
    if(!clip && action === 'attack2') clip = this._clip('attack');
    if(!clip && action === 'special') clip = this._clip('attack');
    if(!clip && action === 'guard') clip = this._clip('hit');
    if(!clip && action === 'heal') clip = this._clip('victory');
    if(!clip) return false;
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
    const face = {attack: 'determined', attack2: 'determined', special: 'angry', hit: 'hurt', guard: 'determined', victory: 'happy', defeat: 'sad', idle: 'neutral', heal: 'happy'}[action];
    if(face) this.setExpression(face);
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
    if(!this.morphMeshes.length) return false;
    const table = this.entry.expressions && this.entry.expressions[name];
    const targets = {};
    // everything else relaxes to 0
    for(const m of this.morphMeshes) for(const k of Object.keys(m.morphTargetDictionary)) targets[k] = 0;
    if(table) Object.assign(targets, table);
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
  equipPart(slot, partGltf, {hides = [], bone = null} = {}){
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
    // drop the part's own copy of the rig when every bone found a match in ours
    const partBones = []; part.traverse(o => { if(o.isBone) partBones.push(o); });
    if(skinned && partBones.every(b => bones[b.name])) partBones.filter(b => b.parent && !b.parent.isBone).forEach(b => b.parent.remove(b));
    part.traverse(o => o.userData.sharedModel = true);
    const host = (bone && bones[bone]) || this.root;
    host.add(part);
    const hidden = [];
    // hide base-body pieces the part replaces (a multi-material piece is a group of meshes under that name)
    for(const name of hides) this.root.traverse(o => { if(o.isMesh && (o.name === name || (o.parent && o.parent.name === name)) && o.visible && !part.getObjectById(o.id)){ o.visible = false; hidden.push(o); } });
    this.parts[slot] = {obj: part, hidden};
    return part;
  }
  unequip(slot){
    const p = this.parts[slot]; if(!p) return;
    p.obj.parent && p.obj.parent.remove(p.obj);
    p.hidden.forEach(o => o.visible = true);
    delete this.parts[slot];
  }

  update(dt){
    this.mixer.update(dt);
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
        if(this.flash > 0.01) m.emissive.add(new THREE.Color(this.flash * 0.55, this.flash * 0.5, this.flash * 0.55));
      }
      if(this.opacity < 1){ m.transparent = true; m.opacity = this.opacity; }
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
