// 3D portraits for the cut-in screens (Dec 13, Amber: "all the characters 3D everywhere, except the conversation
// sprites"). The VS screen, the big-move cut-ins, the friend cut-ins and the boss cinematics used painted art; for
// every character with an approved 3D model they now show that model, rendered once per fight:
//   strip: a wide eye-level close-up on a slanted ribbon (the same shape as Amber's drawn eye strips, so the
//          existing VS / cut-in layouts frame it), face turned toward the viewer's right
//   full:  the whole figure in an action pose on a transparent background (cut-in panels, boss cinematics)
//   bust:  head and shoulders, transparent (boss cinematic close-ups)
// Characters without a model yet keep their 2D art (the callers fall back when these return null).
import * as THREE from '../vendor/three.module.min.js';
import {createModelFighter, loadGLB} from './models3d.js';
import {modelFor} from '../../data/characterModels.js';
import {partsForOutfit, dressedEntry} from '../../data/closet3d.js';
import {STRIP_META} from '../../data/eyeStrips.js';

const ALIAS = {goddess: 'goddess_amy', malik_gf: 'malik', min_gf: 'min', mia_gf: 'mia'};
const idOf = id => ALIAS[id] || id;
export function hasModel3d(id){ return !!modelFor(idOf(id)); }

const SIZES = {strip: [1500, 520], full: [720, 1100], bust: [900, 1000]};
const POSES = {strip: ['idle', 0.15], full: ['cast', 0.55], bust: ['idle', 0.15]};
// Strip framing that suits a design better than eyes-only: the Pattern is a shadow with no clear face, so its
// strip takes in its head and shoulders (dy: shift from the eye line, view: band height on a 1.7 m figure)
const STRIP_FRAME = {pattern: {dy: -0.1, view: 0.62}};
// Brighter exposure for very dark designs, so they read against dark scenes (the Pattern vanished into its dreamscape)
const EXPOSURE = {pattern: 1.9, algorithm: 1.25};
const SLANT = 4;                  // the ribbon rises to the right like the drawn strips
let renderer = null;
function getRenderer(){
  if(renderer) return renderer;
  renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  return renderer;
}

const cache = new Map();
const outfitKey = o => JSON.stringify(Object.values(o || {}).flat().filter(Boolean).map(i => i.id).sort());
// opts: {outfit (Amy's closet outfit), color (rim light + ribbon colour), pose: [clip, frac]}
export function portrait3d(id, kind = 'strip', opts = {}){
  if(!hasModel3d(id)) return Promise.resolve(null);
  const key = `${id}|${kind}|${idOf(id) === 'amy' ? outfitKey(opts.outfit) : ''}|${opts.pose ? opts.pose.join(':') : ''}`;
  if(!cache.has(key)) cache.set(key, render(id, kind, opts).catch(err => { console.warn('3D portrait failed', id, kind, err); cache.delete(key); return null; }));
  return cache.get(key);
}
// The URL if it's already rendered (for code that can't wait), else null
const ready = new Map();
export function portrait3dNow(id, kind = 'strip', opts = {}){
  const key = `${id}|${kind}|${idOf(id) === 'amy' ? outfitKey(opts.outfit) : ''}|${opts.pose ? opts.pose.join(':') : ''}`;
  return ready.get(key) || null;
}
// Start rendering what a fight will need, so the VS screen and the first cut-in don't wait
export function prewarm3d(list, opts = {}){
  return Promise.all(list.map(([id, kind]) => portrait3d(id, kind, opts)));
}
// Wait for a portrait, but never hold the game up for long: after `ms` the caller uses its 2D art
export function portraitWithin(id, kind, opts, ms = 2500){
  return Promise.race([portrait3d(id, kind, opts), new Promise(r => setTimeout(() => r(null), ms))]);
}

// The tip of the nose: the most forward point of what the head bone carries (skinned, in the current pose).
// Faces vary a lot between rigs (an afro, a crown, a hood), so the face is found, not guessed.
function noseTip(root){
  // gather what the head carries, then take the most forward point in its lower, central part: an afro or spiky
  // hair can stick out further forward than the nose, but only up top or at the sides
  const pts = []; const v = new THREE.Vector3();
  root.traverse(o => {
    if(!o.isSkinnedMesh || !o.skeleton) return;
    const hi = o.skeleton.bones.findIndex(b => /^(mixamorig:?)?Head$/.test(b.name)); if(hi < 0) return;
    const pos = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
    if(!si || !sw) return;
    o.skeleton.update();
    const step = pos.count > 60000 ? 3 : 1;
    for(let i = 0; i < pos.count; i += step){
      let w = 0; for(let k = 0; k < 4; k++) if(si.getComponent(i, k) === hi) w += sw.getComponent(i, k);
      if(w < 0.6) continue;
      v.fromBufferAttribute(pos, i);
      (o.applyBoneTransform || o.boneTransform).call(o, i, v);
      o.localToWorld(v);
      pts.push(v.clone());
    }
  });
  if(!pts.length) return null;
  // the nose is in a face-height band just above the head bone (the base of the skull), near the middle
  let hb = null; root.traverse(o => { if(!hb && o.isBone && /^(mixamorig:?)?Head$/.test(o.name)) hb = o; });
  const hy = hb ? hb.getWorldPosition(new THREE.Vector3()).y : -Infinity;
  let cx = 0; for(const p of pts) cx += p.x; cx /= pts.length;
  let best = null;
  for(const p of pts){
    if(p.y < hy - 0.03 || p.y > hy + 0.045 || Math.abs(p.x - cx) > 0.045) continue;   // noses measured 1-2 cm above it; hair fringes ~8
    if(!best || p.z > best.z) best = p;
  }
  if(!best) return null;
  return best;
}
function boneOf(root, name){
  let b = null; root.traverse(o => { if(!b && o.isBone && o.name.replace(/^mixamorig:?/, '') === name) b = o; }); return b;
}

async function render(id, kind, opts){
  let entry = modelFor(idOf(id)); if(!entry) return null;
  const isAmy = idOf(id) === 'amy';
  if(isAmy && opts.outfit) entry = dressedEntry(entry, opts.outfit);
  const m = await createModelFighter(entry, {heightUnits: 1.7, bodyUnits: 1.7, side: 'amy'});
  try{
    if(isAmy && entry.parts && opts.outfit){
      for(const {slot, part} of partsForOutfit(opts.outfit, {hairBaked: !!entry.hairBaked})){
        try{ m.equipPart(slot, await loadGLB(part.glb), part); }catch(e){}
      }
    }
    const [clip, frac] = opts.pose || POSES[kind];
    m.pose(clip, frac);
    // a face close-up wants the head upright: fighting stances tuck the chin (Amy's afro then sits in front of
    // her face), so strips use the model's rest pose
    if((kind === 'strip' || kind === 'bust') && !opts.pose){ m.mixer && m.mixer.stopAllAction(); m.root.traverse(o => { if(o.isSkinnedMesh && o.skeleton) o.skeleton.pose(); }); }
    m.group.updateMatrixWorld(true);
    const nose = kind === 'strip' ? noseTip(m.root) : null;   // measured before turning her three-quarter
    // three-quarter view, looking toward the viewer's right (the strips' "R" facing)
    m.yawGroup.rotation.y = kind === 'full' ? 0.35 : 0.42;
    const scene = new THREE.Scene();
    scene.add(m.group);
    const col = new THREE.Color(opts.color || '#ff7cc7');
    scene.add(new THREE.HemisphereLight(0xfff2fa, 0x2a1030, 1.6));
    const key = new THREE.DirectionalLight(0xfff0e6, 2.6); key.position.set(2.2, 3, 4); scene.add(key);
    const rim = new THREE.DirectionalLight(col, 3.2); rim.position.set(-3, 2.5, -3); scene.add(rim);
    const rim2 = new THREE.DirectionalLight(col, 1.4); rim2.position.set(3, 1, -2); scene.add(rim2);
    m.group.updateMatrixWorld(true);
    const P = b => { const v = new THREE.Vector3(); b.getWorldPosition(v); return v; };
    const head = boneOf(m.root, 'Head'), neck = boneOf(m.root, 'Neck'), top = boneOf(m.root, 'HeadTop_End');
    const hips = boneOf(m.root, 'Hips');
    // framing from the bones (skinned bounding boxes don't follow the pose)
    const pts = []; m.root.traverse(o => { if(o.isBone) pts.push(P(o)); });
    const box = new THREE.Box3().setFromPoints(pts);
    const hp = head ? P(head) : box.getCenter(new THREE.Vector3());
    const tp = top ? P(top) : hp.clone().add(new THREE.Vector3(0, 0.25, 0));
    const np = neck ? P(neck) : hp.clone().add(new THREE.Vector3(0, -0.1, 0));
    const headSize = Math.max(0.05, tp.y - np.y);
    const [W, H] = SIZES[kind];
    const cam = new THREE.PerspectiveCamera(kind === 'full' ? 26 : 20, W / H, 0.01, 50);
    let target, viewH;
    if(kind === 'full'){
      box.expandByScalar(headSize * 0.55); box.max.y = Math.max(box.max.y, tp.y + headSize * 0.5);
      target = box.getCenter(new THREE.Vector3()); viewH = Math.max(box.max.y - box.min.y, (box.max.x - box.min.x) * H / W) * 1.04;
    }else if(kind === 'bust'){
      const hipY = hips ? P(hips).y : np.y - headSize * 3;
      target = new THREE.Vector3(hp.x, (tp.y + headSize * 0.6 + (np.y + hipY) / 2) / 2, hp.z); viewH = (tp.y + headSize * 0.6) - (np.y + hipY) / 2 + headSize * 0.4;
    }else{
      // the eyes: measured from the neck-to-head distance (head-top markers sit on hair or crowns on some rigs);
      // the view is a band across the face
      const nh = Math.max(0.02, hp.y - np.y);
      if(nose){
        // the eyes sit ~3.6 cm above the tip of the nose on a 1.7 m person; the band runs brow to nose
        const yawed = nose.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), m.yawGroup.rotation.y);
        const fr = STRIP_FRAME[idOf(id)] || {};
        target = new THREE.Vector3(yawed.x, nose.y + 0.036 + (fr.dy || 0), yawed.z - 0.04); viewH = fr.view || 0.27;
      }else{ target = hp.clone().add(new THREE.Vector3(0, nh * 0.95, 0)); viewH = nh * 2.6; }
    }
    const dist = (viewH / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    cam.position.set(target.x, target.y, target.z + dist);
    if(kind === 'strip') cam.position.x -= viewH * W / H * 0.1;   // face at ~60% of the width, like the drawn strips
    cam.lookAt(cam.position.x === target.x ? target : new THREE.Vector3(cam.position.x, target.y, target.z));
    const r = getRenderer(); r.setSize(W, H, false); r.toneMappingExposure = 1.05 * (EXPOSURE[idOf(id)] || 1);
    r.render(scene, cam);
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const g = out.getContext('2d');
    if(kind === 'strip'){
      // the slanted ribbon: a band 62% of the height, rising SLANT degrees to the right; colour behind the face
      const rise = Math.tan(SLANT * Math.PI / 180) * W, bandH = H * 0.62, y0 = (H - bandH) / 2 + rise / 2;
      const band = () => { g.beginPath(); g.moveTo(0, y0); g.lineTo(W, y0 - rise); g.lineTo(W, y0 - rise + bandH); g.lineTo(0, y0 + bandH); g.closePath(); };
      g.save(); band(); g.clip();
      const grad = g.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, '#12051a'); grad.addColorStop(0.55, '#' + col.clone().multiplyScalar(0.55).getHexString()); grad.addColorStop(1, '#12051a');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      g.drawImage(r.domElement, 0, 0, W, H);
      g.restore();
      g.save(); band(); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); g.restore();
    }else{
      g.drawImage(r.domElement, 0, 0, W, H);
    }
    const url = await new Promise(res => out.toBlob(b => res(b ? URL.createObjectURL(b) : out.toDataURL('image/png')), 'image/png'));
    if(kind === 'strip') STRIP_META.set(url, {facing: 'R', slant: SLANT});
    const k = `${id}|${kind}|${isAmy ? outfitKey(opts.outfit) : ''}|${opts.pose ? opts.pose.join(':') : ''}`;
    ready.set(k, url);
    return url;
  }finally{
    m.dispose();
  }
}
