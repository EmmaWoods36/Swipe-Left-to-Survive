// Independent 3D move effects: phones, receipts, boundary flags, barriers, love bombs,
// the Algorithm's halo and the Pattern's chains. They are separate models (never baked
// into a body), they work over 2D fighters as well as 3D ones, and they're cosmetic only.
import * as THREE from '../vendor/three.module.min.js';
import {loadGLB} from './models3d.js';
import {extraGlow} from './propsExtra.js';
import {friendsGlow} from './propsFriends.js';
import {redFlagsGlow} from './propsRedFlags.js';
import {redFlagsGlow2} from './propsRedFlags2.js';
import {state} from '../state.js';

const VFX_DIR = 'assets/3d/vfx/';

// One prop, sized to `size` (longest side, stage units), centred on its own pivot
async function makeProp(file, size, color){
  const g = await loadGLB(VFX_DIR + file + '.glb');
  const inner = g.scene.clone(true);
  const box = new THREE.Box3().setFromObject(inner);
  const dim = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  inner.position.sub(c);
  const k = size / Math.max(dim.x, dim.y, dim.z, 0.001);
  inner.scale.multiplyScalar(k); inner.position.multiplyScalar(k);
  const mats = [];
  inner.traverse(o => {
    if(!o.isMesh) return;
    o.userData.sharedModel = true; o.frustumCulled = false; o.renderOrder = 5;
    o.material = (Array.isArray(o.material) ? o.material : [o.material]).map(m => {
      const n = m.clone(); n.transparent = true; n.depthWrite = false; n.fog = false;
      if(color && n.color) n.color.lerp(new THREE.Color(color), 0.55);
      // self-lit in its OWN colors, so props read clearly on any stage lighting (2D fighters have no lights)
      if(n.emissive && n.color){ n.emissive.copy(n.color).multiplyScalar(0.75); n.emissiveIntensity = 1; }
      mats.push(n); return n;
    })[0];
  });
  const prop = new THREE.Group(); prop.add(inner);
  prop.userData.mats = mats;
  prop.userData.dims = dim.multiplyScalar(k);
  return prop;
}
// ---------- glowing props (default) ----------
// The original GLB props were placeholder primitives (a 36-triangle phone, an extruded heart) and
// read as toys next to the painted cast. Each prop is now drawn as light: neon/glow sprites made
// in code, with motion trails. The GLBs stay in assets/3d/vfx/ (?fxprops=mesh shows them again).
const MESH_PROPS = (() => { try{ return new URLSearchParams(location.search).get('fxprops') === 'mesh'; }catch(e){ return false; } })();
const texCache = new Map();
function canvasTex(key, w, h, draw){
  if(texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.keep = true;
  texCache.set(key, t); return t;
}
function glow(g, x, y, r, color, a = 1){
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
}
function rrect(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function heartPath(g, cx, cy, s){
  g.beginPath(); g.moveTo(cx, cy + s * 0.35);
  g.bezierCurveTo(cx - s * 1.1, cy - s * 0.35, cx - s * 0.5, cy - s * 1.05, cx, cy - s * 0.45);
  g.bezierCurveTo(cx + s * 0.5, cy - s * 1.05, cx + s * 1.1, cy - s * 0.35, cx, cy + s * 0.35); g.closePath();
}
function neon(g, color, width, draw){
  // neon tube: wide soft glow, colored body, white-hot core
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = color; g.shadowBlur = width * 3; g.strokeStyle = color; g.lineWidth = width * 1.6; g.globalAlpha = 0.55; draw(); g.stroke();
  g.shadowBlur = width * 1.5; g.lineWidth = width; g.globalAlpha = 1; draw(); g.stroke();
  g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1.5, width * 0.35); draw(); g.stroke();
  g.restore();
}
// what each prop becomes: texture, aspect (w/h), blending
const GLOW = {
  phone_projectile: {aspect: 1, add: true, tex: col => canvasTex('notif' + col, 256, 256, (g, w, h) => {
    glow(g, 128, 128, 124, col, 0.75);
    g.save(); g.shadowColor = col; g.shadowBlur = 18; g.fillStyle = 'rgba(255,255,255,.95)'; rrect(g, 54, 78, 148, 92, 22); g.fill();
    g.beginPath(); g.moveTo(84, 166); g.lineTo(76, 196); g.lineTo(108, 168); g.closePath(); g.fill(); g.restore();
    g.fillStyle = col; g.globalAlpha = 0.85; [100, 122, 144].forEach((y, i) => { rrect(g, 72, y - 6, i === 2 ? 70 : 112, 10, 5); g.fill(); }); g.globalAlpha = 1;
    g.fillStyle = '#ff3b6b'; g.beginPath(); g.arc(196, 82, 17, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 196, 83);
  })},
  receipts_projectile: {aspect: 0.72, add: false, tex: col => canvasTex('receipt' + col, 184, 256, (g, w, h) => {
    glow(g, 92, 128, 120, col, 0.55);
    g.save(); g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 14; g.fillStyle = '#fffaf2';
    g.beginPath(); g.moveTo(40, 30); g.lineTo(144, 30); g.lineTo(144, 214);
    for(let x = 144; x > 40; x -= 13) g.lineTo(x - 6.5, 226), g.lineTo(x - 13, 214);
    g.closePath(); g.fill(); g.restore();
    g.fillStyle = '#2a172b'; g.globalAlpha = 0.75; for(let y = 56; y < 190; y += 18) { g.fillRect(54, y, y > 170 ? 40 : 60 + (y * 7) % 20, 5); g.fillRect(124 - 18, y, 18, 5); }
    g.globalAlpha = 1; g.strokeStyle = '#ff3b6b'; g.lineWidth = 5; g.beginPath(); g.ellipse(112, 186, 26, 14, -0.2, 0, Math.PI * 2); g.stroke();
  })},
  love_bomb: {aspect: 1, add: true, tex: col => canvasTex('heart' + col, 256, 256, (g, w, h) => {
    glow(g, 128, 132, 126, col, 0.9);
    g.save(); g.shadowColor = col; g.shadowBlur = 26;
    const gr = g.createLinearGradient(0, 60, 0, 210); gr.addColorStop(0, '#ffd1e3'); gr.addColorStop(0.5, col); gr.addColorStop(1, '#b0124a');
    g.fillStyle = gr; heartPath(g, 128, 150, 92); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(96, 102, 16, 9, -0.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; [[200, 58, 7], [52, 70, 5], [214, 186, 5]].forEach(([x, y, r]) => { glow(g, x, y, r * 4, '#ffffff', 0.9); });
  })},
  pattern_chain: {aspect: 0.2, add: false, tex: col => canvasTex('chain2' + col, 128, 640, (g, w, h) => {
    // dark iron links with a red-hot edge, interlocking (face-on ring, then edge-on bar)
    glow(g, 64, 320, 120, 'rgba(160,0,30,.55)', 0.9);
    g.save(); g.lineCap = 'round';
    for(let i = 0; i < 9; i++){
      const y = 40 + i * 66, ring = i % 2 === 0;
      g.beginPath();
      if(ring) g.ellipse(64, y, 24, 40, 0, 0, Math.PI * 2);
      else { g.moveTo(64, y - 44); g.lineTo(64, y + 44); }
      g.shadowColor = col; g.shadowBlur = 16; g.strokeStyle = '#1a0008'; g.lineWidth = ring ? 12 : 14; g.stroke();
      g.shadowBlur = 6; g.strokeStyle = col; g.lineWidth = ring ? 3.5 : 4; g.stroke();
      if(ring){ g.shadowBlur = 0; g.strokeStyle = 'rgba(255,190,200,.7)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(64, y, 24, 40, 0, Math.PI * 1.1, Math.PI * 1.5); g.stroke(); }
    }
    g.restore();
  })},
  algorithm_halo: {aspect: 1, add: true, tex: col => canvasTex('halo' + col, 256, 256, (g, w, h) => {
    neon(g, col, 6, () => { g.beginPath(); g.arc(128, 128, 96, 0, Math.PI * 2); });
    neon(g, col, 3, () => { g.beginPath(); for(let a = 0; a < 24; a++){ const t = a / 24 * Math.PI * 2; g.moveTo(128 + Math.cos(t) * 104, 128 + Math.sin(t) * 104); g.lineTo(128 + Math.cos(t) * (a % 3 ? 112 : 122), 128 + Math.sin(t) * (a % 3 ? 112 : 122)); } });
    g.fillStyle = col; g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.globalAlpha = 0.8; g.fillText('01101', 128, 120); g.fillText('♥ 99+', 128, 146);
  })},
  // Evan's "Good Guy Mask": a smooth white smiling face mask with a faint magenta edge glow (his 2D art)
  evan_mask: {aspect: 0.78, add: false, tex: col => canvasTex('evanmask' + col, 200, 256, (g, w, h) => {
    glow(g, 100, 128, 118, col, 0.5);
    g.save(); g.shadowColor = col; g.shadowBlur = 16;
    const gr = g.createRadialGradient(84, 96, 10, 100, 128, 120); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.7, '#ece8ee'); gr.addColorStop(1, '#bdb6c4');
    g.fillStyle = gr; g.beginPath(); g.ellipse(100, 124, 70, 96, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.strokeStyle = 'rgba(120,110,130,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(100, 112); g.quadraticCurveTo(104, 140, 96, 150); g.stroke();
    g.fillStyle = '#1b1320';
    const eye = x => { g.beginPath(); g.moveTo(x - 22, 104); g.quadraticCurveTo(x, 84, x + 22, 104); g.quadraticCurveTo(x, 96, x - 22, 104); g.fill(); };
    eye(70); eye(130);
    g.beginPath(); g.moveTo(58, 162); g.quadraticCurveTo(100, 204, 142, 162); g.quadraticCurveTo(100, 186, 58, 162); g.fill();
    g.strokeStyle = col; g.globalAlpha = 0.55; g.lineWidth = 1.6; g.beginPath(); g.moveTo(132, 40); g.lineTo(122, 70); g.lineTo(130, 84); g.stroke(); g.globalAlpha = 1;
  })},
  boundary_flag: {aspect: 0.62, add: true, tex: col => canvasTex('flag' + col, 160, 256, (g, w, h) => {
    glow(g, 60, 128, 110, col, 0.45);
    neon(g, '#ffd27a', 5, () => { g.beginPath(); g.moveTo(40, 26); g.lineTo(40, 240); });
    neon(g, col, 6, () => { g.beginPath(); g.moveTo(44, 34); g.quadraticCurveTo(90, 18, 132, 44); g.lineTo(112, 72); g.lineTo(134, 100); g.quadraticCurveTo(92, 82, 44, 100); g.closePath(); });
  })},
  boundary_barrier: {aspect: 1, add: true, tex: col => canvasTex('barrier' + col, 256, 256, (g, w, h) => {
    glow(g, 128, 128, 126, col, 0.35);
    const hex = (cx, cy, r) => { g.moveTo(cx + r, cy); for(let k = 1; k <= 6; k++) g.lineTo(cx + r * Math.cos(k * Math.PI / 3), cy + r * Math.sin(k * Math.PI / 3)); };
    neon(g, col, 3, () => { g.beginPath(); for(let q = -3; q <= 3; q++) for(let r = -3; r <= 3; r++){ const x = 128 + 34 * 1.5 * q, y = 128 + 34 * Math.sqrt(3) * (r + q / 2); if(Math.hypot(x - 128, y - 128) < 100) hex(x, y, 30); } });
    neon(g, col, 6, () => { g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); });
  })}
};
// Dec 14: the props for the fighters who had none (js/battle/propsExtra.js), drawn with the helpers above
const KIT = {canvasTex, glow, rrect, heartPath, neon};
Object.assign(GLOW, extraGlow(KIT), friendsGlow(KIT), redFlagsGlow(KIT), redFlagsGlow2(KIT));   // Dec 14: five props for every playable character
export const glowKinds = GLOW;   // for checks: draw every prop on one sheet

// label: words written on the prop (a speech bubble's line, a stamp), given by the move as text or [English, Japanese]
// A prop drawn facing right (a car, a megaphone) is shown mirrored when the fighter on the right uses it.
function mirrored(t){
  if(t.userData.mirror) return t.userData.mirror;
  const m = t.clone(); m.wrapS = THREE.RepeatWrapping; m.repeat.x = -1; m.offset.x = 1; m.needsUpdate = true; m.userData.keep = true;
  return (t.userData.mirror = m);
}
function makeGlowProp(file, size, color, label = '', faceLeft = false){
  const kind = GLOW[file];
  if(!kind) return makeProp(file, size, color);
  const col = '#' + new THREE.Color(color || kind.color || DEFAULT_COLOR[file] || '#ffffff').getHexString();
  const tex0 = kind.tex(col, label);
  const mat = new THREE.SpriteMaterial({map: faceLeft && kind.flip ? mirrored(tex0) : tex0, transparent: true, depthWrite: false, depthTest: false, fog: false,
    blending: kind.add ? THREE.AdditiveBlending : THREE.NormalBlending});
  const sp = new THREE.Sprite(mat);
  const h = size, w = size * kind.aspect;
  sp.scale.set(w, h, 1); sp.renderOrder = 6;
  const prop = new THREE.Group(); prop.add(sp);
  sp.onBeforeRender = () => { mat.rotation = prop.rotation.z; };   // sprites ignore object rotation: spin the picture instead
  prop.userData.mats = [mat]; prop.userData.sprite = sp; prop.userData.glow = true;
  prop.userData.dims = new THREE.Vector3(w, h, 0.01);
  return Promise.resolve(prop);
}
const DEFAULT_COLOR = {phone_projectile: '#59c8ff', receipts_projectile: '#9fe7ff', love_bomb: '#ff4f8b', pattern_chain: '#ff2a4a', algorithm_halo: '#b06bff', evan_mask: '#d24bff', boundary_flag: '#ff7cc7', boundary_barrier: '#ff9ad5'};
const propFor = (file, size, color, label, faceLeft) => file === 'evan_mask' ? makeMaskProp(size) : MESH_PROPS && !(GLOW[file] && GLOW[file].color) ? makeProp(file, size, color) : makeGlowProp(file, size, color, label, faceLeft);
const labelOf = l => Array.isArray(l) ? (state.lang === 'ja' ? l[1] : l[0]) : (l || '');


// ---------- Evan's mask: a real 3D porcelain mask (Amber: "more detailed"), never part of his body ----------
// A curved face shell (forehead, nose bridge, cheeks, narrower chin) with smiling crescent eye holes and a
// smiling mouth cut out, soft painted shading around the holes, grey arched brows, a faint blush, and thin
// red hairline cracks that glow (his 2D move art). Shared geometry/textures; materials per copy (they fade).
let _maskGeo = null, _maskTex = null;
function maskTextures(){
  if(_maskTex) return _maskTex;
  const W = 512, H = 640;
  const eyes = (g, cut) => {
    for(const cx of [0.34 * W, 0.66 * W]){
      g.beginPath(); g.moveTo(cx - 70, 272); g.quadraticCurveTo(cx, 168, cx + 70, 272); g.quadraticCurveTo(cx, 236, cx - 70, 272); g.closePath();
      cut ? g.fill() : g.stroke();
    }
  };
  const mouth = (g, cut) => { g.beginPath(); g.moveTo(0.25 * W, 440); g.quadraticCurveTo(0.5 * W, 606, 0.75 * W, 440); g.quadraticCurveTo(0.5 * W, 486, 0.25 * W, 440); g.closePath(); cut ? g.fill() : g.stroke(); };
  const base = canvasTex('evanmask3d', W, H, (g) => {
    const gr = g.createRadialGradient(W * 0.42, H * 0.36, 30, W * 0.5, H * 0.5, W * 0.62);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#f1eef2'); gr.addColorStop(1, '#c9c2cf');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // blush and soft shading
    for(const cx of [0.26 * W, 0.74 * W]){ const b = g.createRadialGradient(cx, 380, 4, cx, 380, 70); b.addColorStop(0, 'rgba(236,150,170,.35)'); b.addColorStop(1, 'rgba(236,150,170,0)'); g.fillStyle = b; g.fillRect(cx - 80, 300, 160, 160); }
    const sh = g.createLinearGradient(0, 0, W, 0); sh.addColorStop(0, 'rgba(90,80,100,.25)'); sh.addColorStop(0.18, 'rgba(90,80,100,0)'); sh.addColorStop(0.82, 'rgba(90,80,100,0)'); sh.addColorStop(1, 'rgba(90,80,100,.25)'); g.fillStyle = sh; g.fillRect(0, 0, W, H);
    // painted shadow rims around the holes, brows, nose and lip lines
    g.save(); g.shadowColor = 'rgba(40,30,50,.55)'; g.shadowBlur = 18; g.strokeStyle = 'rgba(70,60,80,.55)'; g.lineWidth = 7; eyes(g, false); mouth(g, false); g.restore();
    g.strokeStyle = '#6d6676'; g.lineWidth = 9; g.lineCap = 'round';
    for(const [a, b] of [[0.2, 0.44], [0.56, 0.8]]){ g.beginPath(); g.moveTo(a * W, 196); g.quadraticCurveTo((a + b) / 2 * W, 150, b * W, 188); g.stroke(); }
    g.strokeStyle = 'rgba(120,110,130,.45)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0.5 * W, 250); g.quadraticCurveTo(0.53 * W, 350, 0.47 * W, 392); g.stroke();
    g.beginPath(); g.moveTo(0.44 * W, 400); g.quadraticCurveTo(0.5 * W, 414, 0.56 * W, 400); g.stroke();
    // cut the holes (alpha 0)
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; eyes(g, true); mouth(g, true); g.globalCompositeOperation = 'source-over';
  });
  const glowMap = canvasTex('evanmask3dglow', W, H, (g) => {
    g.fillStyle = '#2b282f'; g.fillRect(0, 0, W, H);   // a little self-light so it reads on dark stages
    g.save(); g.shadowColor = '#ff2e3e'; g.shadowBlur = 10; g.strokeStyle = '#ff3848'; g.lineWidth = 3.2; g.lineJoin = 'miter';
    const crack = pts => { g.beginPath(); g.moveTo(...pts[0]); for(const q of pts.slice(1)) g.lineTo(...q); g.stroke(); };
    crack([[0.78 * W, 40], [0.72 * W, 120], [0.76 * W, 168], [0.69 * W, 230]]);
    crack([[0.72 * W, 120], [0.84 * W, 150]]);
    crack([[0.86 * W, 330], [0.79 * W, 372], [0.82 * W, 430]]);
    g.restore();
  });
  _maskTex = {base, glowMap}; return _maskTex;
}
function maskGeometry(){
  if(_maskGeo) return _maskGeo;
  const g = new THREE.SphereGeometry(1, 56, 40, 0, Math.PI, Math.PI * 0.06, Math.PI * 0.86);
  const p = g.attributes.position;
  for(let i = 0; i < p.count; i++){
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    x *= 1 - 0.2 * Math.max(0, -y);                                         // narrower chin
    z = z * 0.42 + 0.16 * Math.exp(-(x * x) / 0.012 - ((y + 0.05) * (y + 0.05)) / 0.09)   // nose ridge
                 + 0.035 * Math.exp(-((y - 0.42) * (y - 0.42)) / 0.01) * (1 - x * x);     // brow
    p.setXYZ(i, x * 0.5, y * 0.62, z * 0.5);
  }
  g.computeVertexNormals(); _maskGeo = g; return g;
}
// Evan's mask: the sculpted porcelain prop from the Dec 13 handoff (Evan_Mask.glb, textures resized to 1024 WebP).
// Each use gets its own materials so the giant version's glow pulse never touches the one at his head. If the file
// can't load, the older procedural mask below stands in.
const MASK_GLB = 'assets/3d/props/evan_mask.glb';
let _maskGltf = null;
export function makeMaskProp(size){
  if(!_maskGltf) _maskGltf = loadGLB(MASK_GLB).catch(e => { _maskGltf = null; throw e; });
  return _maskGltf.then(gltf => {
    const src = gltf.scene, root = src.clone(true), mats = [];
    root.traverse(o => { if(!o.isMesh) return;
      o.material = o.material.clone(); const m = o.material;
      m.transparent = true; m.fog = false; m.emissive = new THREE.Color(0x40102a); m.emissiveIntensity = 0;
      o.frustumCulled = false; o.renderOrder = 5; mats.push(m); });
    const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3()), dims = box.getSize(new THREE.Vector3());
    root.position.sub(c);                          // centred, so it spins and scales about its middle
    const k = size / dims.y, prop = new THREE.Group(), inner = new THREE.Group();
    inner.add(root); inner.scale.setScalar(k); prop.add(inner);
    prop.userData.mats = mats; prop.userData.dims = dims.multiplyScalar(k); prop.userData.sharedModel = true;
    prop.userData.faceYaw = -0.2;                // the sculpt reads best turned a touch left of square-on (edge-on past ±0.6)
    return prop;
  }).catch(() => makeProceduralMask(size));
}
function makeProceduralMask(size){
  const {base, glowMap} = maskTextures();
  const mat = new THREE.MeshStandardMaterial({map: base, alphaTest: 0.5, transparent: true, side: THREE.DoubleSide, roughness: 0.32, metalness: 0.05,
    emissive: new THREE.Color(0xffffff), emissiveMap: glowMap, emissiveIntensity: 1, fog: false});
  const mesh = new THREE.Mesh(maskGeometry(), mat); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.userData.sharedModel = true;
  const geo = maskGeometry(); if(!geo.boundingBox) geo.computeBoundingBox();
  const gh = geo.boundingBox.max.y - geo.boundingBox.min.y, k = size / gh; mesh.scale.setScalar(k);
  const prop = new THREE.Group(); prop.add(mesh);
  prop.userData.mats = [mat]; prop.userData.dims = geo.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(k);
  return Promise.resolve(prop);
}

// motion trail: a few fading copies of a glow prop that follow where it just was
function addTrail(ctx, prop, n = 4){
  const sp = prop.userData.sprite; if(!sp) return null;
  const ghosts = [], hist = [];
  for(let k = 0; k < n; k++){
    const m = sp.material.clone(); m.opacity = 0;
    const g = new THREE.Sprite(m); g.scale.copy(sp.scale).multiplyScalar(1 - (k + 1) * 0.12); g.renderOrder = 5; g.visible = false;
    ctx.scene.add(g); ghosts.push(g);
  }
  return {
    step(){
      const p = new THREE.Vector3(); sp.getWorldPosition(p); hist.unshift(p); if(hist.length > n * 2 + 2) hist.pop();
      const base = prop.userData.mats[0].opacity;
      ghosts.forEach((g, k) => { const h = hist[(k + 1) * 2]; if(!h || !prop.visible){ g.visible = false; return; } g.visible = true; g.position.copy(h); g.material.opacity = base * (0.42 - k * 0.09); g.material.rotation = sp.material.rotation; g.scale.set(sp.scale.x * prop.scale.x * (1 - (k + 1) * 0.12), sp.scale.y * prop.scale.y * (1 - (k + 1) * 0.12), 1); });
    },
    kill(){ ghosts.forEach(g => { ctx.scene.remove(g); g.material.dispose(); }); }
  };
}

const fade = (prop, a) => prop.userData.mats.forEach(m => m.opacity = a);
const kill = (scene, prop) => { scene.remove(prop); prop.userData.mats.forEach(m => m.dispose()); prop.userData.trail && prop.userData.trail.kill(); };
const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

// where things are on a fighter (works for 2D cards and 3D models)
function fighterHeight(ctx, f){
  if(f.model && !f.modelOff) return f.model.heightUnits * (f.model.sizeK || 1);
  return (f.card.userData.h || f.heightM * ctx.UNITS) * (f.sizeK ?? 1);
}
function point(ctx, f, anchor){
  const p = new THREE.Vector3(f.group.position.x, 0, 0.25);
  const H = fighterHeight(ctx, f), dir = f.side === 'amy' ? 1 : -1;
  if(anchor === 'hand'){ p.x += dir * 0.3; p.y = H * 0.56; }
  else if(anchor === 'chest' || anchor === 'target'){ p.y = H * 0.55; }
  else if(anchor === 'overhead'){ p.y = H + 0.35; }
  else if(anchor === 'ground'){ p.x += dir * 0.6; p.y = 0; }
  return p;
}

/**
 * Play one move's visuals. ctx: {scene, fighters, UNITS, burst, cam, closeUp, addFx, reduced}
 * Returns the impact time in seconds (when the target should react).
 */
export function playMoveVisual(ctx, spec, side){
  const atk = ctx.fighters[side], def = ctx.fighters[side === 'amy' ? 'enemy' : 'amy'];
  const dir = side === 'amy' ? 1 : -1;
  const impact = (spec.markers && spec.markers.impact) ?? 0.18;
  // start: when the props leave the hand (a Throw releases ~0.4 s in); impact is the flight after that
  const start = (spec.markers && spec.markers.start) || 0;
  const recovery = (spec.markers && spec.markers.recovery) ?? Math.max(0.6, impact + 0.4);
  const impactColor = new THREE.Color((spec.vfx && spec.vfx.impact) || '#ffffff').getHex();
  // camera cue (reduced-motion mode skips it)
  if(!ctx.reduced && spec.camera){
    if(spec.camera === 'push'){ ctx.cam.zoomTarget = 1.7; ctx.cam.focusTarget = (atk.baseX + def.baseX) * 0.25; }
    else if(spec.camera === 'shake') setTimeout(() => { ctx.cam.shake = 0.24; }, (start + impact) * 1000);
    else if(spec.camera === 'closeUp') ctx.closeUp(side, Math.min(1.2, recovery));
  }
  if(spec.vfx && spec.vfx.trail === 'arc') sweepArc(ctx, atk, dir, impactColor, impact);
  if(spec.giantMask) giantMask(ctx, atk, def, dir, start, impact, recovery, spec.giantMask);
  for(const p of [spec.prop, spec.also].filter(Boolean)) runProp(ctx, p, atk, def, dir, impact, recovery, impactColor, start);
  return start + impact;
}

function runProp(ctx, p, atk, def, dir, impact, recovery, impactColor, start = 0){
  const n = p.count || 1;
  for(let i = 0; i < n; i++){
    propFor(p.file, p.size || 0.4, p.color, labelOf(p.label), dir < 0).then(prop => {
      if(!ctx.alive()) return kill(ctx.scene, prop);
      ctx.scene.add(prop);
      if(prop.userData.glow && ['throw', 'lob', 'wave', 'trap'].includes(p.mode || 'throw')) prop.userData.trail = addTrail(ctx, prop);
      const stagger = i * (p.mode === 'rise' ? 0.09 : 0.07);
      const m = p.mode || 'throw';
      let t = -stagger - start;
      const from = point(ctx, atk, p.anchor || 'hand'), to = point(ctx, def, 'chest');
      from.y += (i - (n - 1) / 2) * 0.18; to.y += (i - (n - 1) / 2) * 0.12;
      prop.visible = false;
      if(m === 'plant'){ prop.position.copy(point(ctx, atk, 'ground')); prop.rotation.y = dir > 0 ? 0 : Math.PI; }
      if(m === 'wave') prop.rotation.y = dir * Math.PI / 2;
      if(m === 'trap'){ prop.position.copy(point(ctx, def, 'overhead')); }
      if(m === 'rise'){
        // chains come up AROUND her (left/right, some behind), never straight over her face
        const s = point(ctx, def, 'chest'), side = i % 2 ? 1 : -1, ring = Math.floor(i / 2);
        prop.position.set(s.x + side * (0.34 + ring * 0.2), -1.5, (i % 3 === 0 ? -0.25 : 0.2));
        prop.rotation.z = side * (0.12 + ring * 0.08);
      }
      let landed = false;
      ctx.addFx(dt => {
        t += dt; if(t < 0) return true; prop.visible = true;
        prop.userData.trail && prop.userData.trail.step();
        if(m === 'throw' || m === 'lob'){
          const dur = m === 'lob' ? Math.max(impact, 0.5) : Math.max(impact, 0.14);
          const k = Math.min(1, t / dur);
          prop.position.lerpVectors(from, to, k);
          prop.position.y += m === 'lob' ? Math.sin(k * Math.PI) * 0.75 : Math.sin(k * Math.PI) * 0.25;
          if(p.still) prop.rotation.z = Math.sin(t * 9) * 0.12;   // a prop with words on it wobbles instead of tumbling, so it can be read
          else prop.rotation.z += dt * (m === 'lob' ? 4 : prop.userData.glow ? 3 : 16) * dir;
          if(!prop.userData.glow) prop.rotation.x += dt * 5;
          if(k >= 1 && !landed){ landed = true; ctx.burst(def.baseX, impactColor); if(m === 'lob') ctx.burst(def.baseX, 0xffffff); }
          if(landed){ const a = 1 - (t - dur) / 0.2; prop.scale.setScalar(1 + (t - dur) * 3); fade(prop, Math.max(0, a)); if(a <= 0){ kill(ctx.scene, prop); return false; } }
          return true;
        }
        if(m === 'plant'){
          const up = ease(t / 0.22), out = t > recovery ? ease((t - recovery) / 0.3) : 0;
          // stand: the prop's foot is on the floor (a host stand, a booth). Without it the prop is centred on the floor
          // line, which suits the flag (its pole runs into the ground) but hides most of anything shorter.
          const foot = p.stand && prop.userData.glow ? prop.userData.dims.y / 2 : 0;
          prop.position.y = foot - (p.size + foot) * (1 - up) - out * (p.size + foot);
          prop.rotation.z = Math.sin(t * 9) * 0.04 * (1 - out);
          fade(prop, 1 - out);
          if(out >= 1){ kill(ctx.scene, prop); return false; }
          return true;
        }
        if(m === 'wave'){
          const dur = Math.max(impact, 0.25) + 0.25, k = t / dur;
          prop.position.lerpVectors(point(ctx, atk, 'chest'), point(ctx, def, 'chest'), ease(k));
          prop.scale.setScalar(0.5 + k * 0.9);
          fade(prop, k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25);
          if(k >= 0.62 && !landed){ landed = true; ctx.burst(def.baseX, impactColor); }
          if(k >= 1){ kill(ctx.scene, prop); return false; }
          return true;
        }
        if(m === 'orbit'){
          const c = point(ctx, atk, 'chest'), dur = 1.2, a = t * 5 + i * (Math.PI * 2 / n);
          prop.position.set(c.x + Math.cos(a) * 0.65, c.y + Math.sin(t * 3 + i) * 0.12, c.z + Math.sin(a) * 0.45);
          prop.rotation.y += dt * 3;
          fade(prop, t < dur - 0.25 ? Math.min(1, t / 0.15) : Math.max(0, (dur - t) / 0.25));
          if(t >= dur){ kill(ctx.scene, prop); return false; }
          return true;
        }
        if(m === 'hold'){
          // Dec 14: the one who made it keeps it with them. anchor 'front': held up in front of the chest (a shield);
          // 'side': floating at their shoulder on the side away from the opponent (above the head would leave the
          // picture: the fight camera frames the fighters closely); 'head': sitting on top of the head (a crown).
          const c = point(ctx, atk, 'chest'), d3 = prop.userData.glow ? prop.userData.dims : {x: p.size || 0.4, y: p.size || 0.4};
          if(p.anchor === 'head') c.y = fighterHeight(ctx, atk) + d3.y * 0.3;
          else if(p.anchor === 'side'){ c.x -= dir * (0.5 + d3.x * 0.2); c.y += 0.28; }
          else { c.x += dir * (0.5 + d3.x * 0.12); c.y -= 0.05; }
          const dur = Math.max(recovery, 0.9), pop = ease(t / 0.18);
          prop.position.set(c.x + (i - (n - 1) / 2) * 0.5, c.y + Math.sin(t * 5 + i) * 0.05 - (1 - pop) * 0.25, c.z + 0.1);
          prop.scale.setScalar(0.55 + 0.45 * pop);
          prop.rotation.z = p.still ? Math.sin(t * 7 + i) * 0.06 : prop.rotation.z + dt * 5 * dir;   // a record spins, a shield only trembles
          fade(prop, t < dur - 0.25 ? Math.min(1, t / 0.12) : Math.max(0, (dur - t) / 0.25));
          if(t >= dur){ kill(ctx.scene, prop); return false; }
          return true;
        }
        if(m === 'swarm'){
          // Dec 14: the props circle the TARGET and close in on her ("orbit" circles the one who made them)
          const c = point(ctx, def, 'chest'), dur = Math.max(recovery, impact + 0.7), k = Math.min(1, t / Math.max(impact, 0.3));
          const a = t * 4.2 + i * (Math.PI * 2 / n), r = 1.05 - 0.5 * ease(k);
          prop.position.set(c.x + Math.cos(a) * r, c.y + Math.sin(a * 0.7 + i) * 0.3 + (i % 2 ? 0.18 : -0.12), c.z + Math.sin(a) * 0.5);
          if(!p.still) prop.rotation.z = Math.sin(t * 6 + i) * 0.3;
          if(k >= 1 && !landed){ landed = true; if(i === 0) ctx.burst(def.baseX, impactColor); }
          fade(prop, t < dur - 0.3 ? Math.min(1, t / 0.15) : Math.max(0, (dur - t) / 0.3));
          if(t >= dur){ kill(ctx.scene, prop); return false; }
          return true;
        }
        if(m === 'trap'){
          const s = point(ctx, def, 'overhead'), e = point(ctx, def, 'chest'), k = ease(t / Math.max(impact, 0.3));
          if(p.still) e.y -= 0.25;   // a couch or a TV comes to rest a little lower, so her head still shows above it
          prop.position.lerpVectors(s, e, k); prop.rotation.y += dt * 4;
          prop.scale.setScalar(p.still ? 1.1 - k * 0.1 : 1.15 - k * 0.45);   // a still prop (a couch, a poster) lands at its full size
          if(k >= 1 && !landed){ landed = true; ctx.burst(def.baseX, impactColor); }
          const out = t > recovery ? (t - recovery) / 0.3 : 0; fade(prop, 1 - out);
          if(out >= 1){ kill(ctx.scene, prop); return false; }
          return true;
        }
        if(m === 'rise'){
          // chains burst up out of the floor around the target, up to chest height
          const k = ease(t / Math.max(impact, 0.3)), topY = point(ctx, def, 'chest').y * 0.95;
          const half = prop.userData.glow ? prop.userData.dims.y / 2 : 0;   // glow chains stop with their TOP at her chest
          prop.position.y = -1.5 + k * (1.5 + topY - half);
          if(!prop.userData.glow) prop.rotation.y += dt * 2;
          if(k >= 1 && !landed){ landed = true; if(i === 0) ctx.burst(def.baseX, impactColor); }
          const out = t > recovery ? (t - recovery) / 0.35 : 0;
          if(out > 0) prop.position.y -= out * 1.2;
          const flicker = prop.userData.glow ? Math.min(1, t / 0.12) * (0.85 + 0.15 * Math.sin(t * 30)) : 1;   // a little electric flicker
          fade(prop, Math.max(0, 1 - out) * flicker);
          if(out >= 1){ kill(ctx.scene, prop); return false; }
          return true;
        }
        kill(ctx.scene, prop); return false;
      });
    }).catch(err => console.warn('VFX prop failed (2D fallback continues):', p.file, err));
  }
}

// a quick glowing arc for kicks and slashes (no model needed)
function sweepArc(ctx, atk, dir, color, impact){
  const H = fighterHeight(ctx, atk);
  const geo = new THREE.TorusGeometry(H * 0.32, 0.035, 6, 40, Math.PI * 0.9);
  const mat = new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false});
  const arc = new THREE.Mesh(geo, mat);
  arc.position.set(atk.group.position.x + dir * 0.45, H * 0.42, 0.35);
  arc.rotation.set(0, 0, dir > 0 ? -1.6 : 1.6 + Math.PI * 0.1);
  ctx.scene.add(arc);
  let t = 0;
  ctx.addFx(dt => {
    t += dt;
    arc.rotation.z += dt * 9 * dir;
    mat.opacity = Math.max(0, 0.9 - t / (impact + 0.25));
    if(mat.opacity <= 0){ ctx.scene.remove(arc); geo.dispose(); mat.dispose(); return false; }
    return true;
  });
}

// Persistent, body-independent accessories (Algorithm halo, Pattern chain ring) for 3D fighters
export function attachAmbient(ctx, f, spec){
  if(Array.isArray(spec)) return spec.forEach(sp => attachAmbient(ctx, f, sp));
  if(spec.kind === 'lightning') return attachLightning(ctx, f, spec);
  if(spec.kind === 'headProp') return attachHeadProp(ctx, f, spec);
  const n = spec.ring || 1;
  for(let i = 0; i < n; i++){
    propFor(spec.file, spec.size, spec.color).then(prop => {
      if(!ctx.alive() || !f.model || f.modelOff) return kill(ctx.scene, prop);
      ctx.scene.add(prop);
      let t = 0;
      ctx.addFx(dt => {
        if(!f.model || f.modelOff){ kill(ctx.scene, prop); return false; }
        t += dt;
        const top = point(ctx, f, 'overhead');
        if(n > 1){ const a = t * spec.spin + i * Math.PI * 2 / n; prop.position.set(top.x + Math.cos(a) * 0.55, top.y - 0.15 + Math.sin(t + i) * 0.05, top.z + Math.sin(a) * 0.4); prop.rotation.set(Math.PI / 2, a, 0); prop.scale.setScalar(0.4); }
        else { prop.position.copy(top); prop.rotation.y = t * spec.spin; }
        return true;
      });
    }).catch(() => {});
  }
}

// Crackling lightning around a 3D fighter (Evan's purple aura): a few jagged bolts inside a column around the
// body, redrawn every few frames and flickering. Each bolt is a glowing ribbon (wide soft purple + thin hot core),
// additive light, separate from the body.
function attachLightning(ctx, f, spec){
  const maxBolts = spec.bolts || 3, segs = 9, nSeg = maxBolts * segs;
  const glowTex = canvasTex('boltglow', 64, 8, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const pts = new Float32Array(nSeg * 6);   // segment endpoints
  const layer = (width, color, opacity) => {
    const pos = new Float32Array(nSeg * 4 * 3), uv = new Float32Array(nSeg * 4 * 2), idx = [];
    for(let i = 0; i < nSeg; i++){ const o = i * 4; uv.set([0, 0, 1, 0, 0, 1, 1, 1], o * 2); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({map: glowTex, color: new THREE.Color(color), transparent: true, opacity, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false});
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; ctx.scene.add(mesh);
    return {mesh, geo, mat, pos, width};
  };
  const layers = [layer(0.075, spec.color || '#8f3dff', 0.6), layer(0.018, '#ecd2ff', 0.9)];
  let used = 0;
  const rebuild = () => {
    for(const L of layers){
      L.pos.fill(0);
      for(let i = 0; i < used; i++){
        const o = i * 6, ax = pts[o], ay = pts[o + 1], az = pts[o + 2], bx = pts[o + 3], by = pts[o + 4], bz = pts[o + 5];
        let px = -(by - ay), py = bx - ax; const len = Math.hypot(px, py) || 1; px *= L.width / 2 / len; py *= L.width / 2 / len;   // perpendicular in the screen plane
        L.pos.set([ax - px, ay - py, az, ax + px, ay + py, az, bx - px, by - py, bz, bx + px, by + py, bz], i * 12);
      }
      L.geo.attributes.position.needsUpdate = true;
    }
  };
  const bolt = (b, H, R, cx) => {
    const a = Math.random() * Math.PI * 2, y0 = H * (0.15 + Math.random() * 0.75);
    let x = cx + Math.cos(a) * R * 0.6, y = y0, z = 0.12 + Math.sin(a) * R * 0.4;
    const dy = (Math.random() < 0.5 ? -1 : 1) * H * 0.05, out = 0.03;
    for(let k = 0; k < segs; k++){
      const nx = x + Math.cos(a) * out + (Math.random() - 0.5) * 0.11, ny = Math.max(0.02, Math.min(H * 1.02, y + dy + (Math.random() - 0.5) * 0.06)), nz = z + (Math.random() - 0.5) * 0.04;
      pts.set([x, y, z, nx, ny, nz], (b * segs + k) * 6); x = nx; y = ny; z = nz;
    }
  };
  let t = 0, next = 0;
  ctx.addFx(dt => {
    if(!f.model || f.modelOff || !ctx.alive()){ layers.forEach(L => { ctx.scene.remove(L.mesh); L.geo.dispose(); L.mat.dispose(); }); return false; }
    t += dt;
    if(t >= next){
      next = t + 0.05 + Math.random() * 0.09;
      const H = fighterHeight(ctx, f), cx = f.group.position.x, R = H * 0.2;
      const n = 1 + Math.floor(Math.random() * maxBolts); used = n * segs;
      for(let b = 0; b < n; b++) bolt(b, H, R, cx);
      rebuild();
      const on = Math.random() < (spec.density || 0.75) && !ctx.reduced && !f.ghosted;   // gone while he's ghosted
      layers.forEach((L, i) => { L.mesh.visible = on; L.mat.opacity = (i ? 0.95 : 0.55) * (0.6 + Math.random() * 0.4); });
    }
    return true;
  });
}
// A prop that floats beside a 3D fighter's head (Evan's mask, held at the side of his face like his 2D art)
function attachHeadProp(ctx, f, spec){
  propFor(spec.file, spec.size || 0.3, spec.color).then(prop => {
    if(!ctx.alive() || !f.model || f.modelOff) return kill(ctx.scene, prop);
    ctx.scene.add(prop);
    const head = new THREE.Vector3(); let t = Math.random() * 6;
    const off = spec.offset || [0.18, 0.02, 0.06];
    ctx.addFx(dt => {
      if(!f.model || f.modelOff || !ctx.alive()){ kill(ctx.scene, prop); return false; }
      t += dt;
      prop.visible = !f.ghosted;   // a prop: when he ghosts, it goes with him
      if(!prop.visible) return true;
      f.model.headWorld(head);
      const away = f.side === 'amy' ? -1 : 1;   // on the side of his head away from Amy
      prop.position.set(head.x + away * off[0], head.y + off[1] + Math.sin(t * 1.6) * 0.025, head.z + off[2]);
      const yaw = prop.userData.faceYaw ?? away * 0.45;
      prop.rotation.set(0, yaw + away * Math.sin(t * 0.9) * 0.08, away * (0.22 + Math.sin(t * 1.1) * 0.05));
      return true;
    });
  }).catch(() => {});
}

// Evan's special (Advanced Threat Reveal, Amber Dec 13): a GIANT version of his mask rises up behind him in a
// storm of dark purple power (smoke, rays, sparks; its red cracks flare), hangs there for a beat, then lunges at
// Amy and bursts. Cosmetic only: the engine's damage timing is the move's impact marker.
function giantMask(ctx, atk, def, dir, start, impact, recovery, opt){
  const size = (opt && opt.size) || 2.3;
  const soft = canvasTex('purpleSoft', 64, 64, (g, w, h) => glow(g, 32, 32, 32, '#ffffff', 1));
  const smokeTex = canvasTex('purpleSmoke', 128, 128, (g, w, h) => { for(let i = 0; i < 9; i++) glow(g, 30 + Math.random() * 68, 30 + Math.random() * 68, 26 + Math.random() * 22, 'rgba(255,255,255,.55)', 1); });
  makeMaskProp(size).then(mask => {
    if(!ctx.alive()) return kill(ctx.scene, mask);
    const H = fighterHeight(ctx, atk);
    const home = new THREE.Vector3(atk.group.position.x - dir * 0.15, H * 0.72, -0.7);
    const target = point(ctx, def, 'chest');
    mask.position.copy(home); mask.scale.setScalar(0.01); ctx.scene.add(mask);
    const mm = mask.userData.mats[0];
    // a big dark-purple glow behind it
    const haloMat = new THREE.SpriteMaterial({map: soft, color: new THREE.Color('#6a1bd8'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
    const halo = new THREE.Sprite(haloMat); halo.scale.setScalar(size * 2.2); halo.renderOrder = 4; ctx.scene.add(halo);
    // dark smoke puffs (normal blend, nearly black purple) and bright violet sparks (additive) pouring out
    const smoke = [], sparks = [];
    for(let i = 0; i < 20; i++){
      const m = new THREE.SpriteMaterial({map: smokeTex, color: new THREE.Color(i % 3 ? '#1b0634' : '#3a0d6e'), transparent: true, opacity: 0, depthWrite: false, fog: false});
      const sp = new THREE.Sprite(m); sp.renderOrder = 3; ctx.scene.add(sp);
      smoke.push({sp, m, a: Math.random() * Math.PI * 2, r: 0.3 + Math.random() * 0.5, sp0: 0.4 + Math.random() * 0.6, d: Math.random()});
    }
    const N = 150, pos = new Float32Array(N * 3), vel = [];
    for(let i = 0; i < N; i++){ vel.push(new THREE.Vector3((Math.random() - .5), (Math.random() - .2), (Math.random() - .5) * .4).normalize().multiplyScalar(0.6 + Math.random() * 1.6)); pos.set([home.x, home.y, home.z + 0.1], i * 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({map: soft, size: 0.13, color: new THREE.Color('#b26bff'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
    const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 5; ctx.scene.add(pts);
    const life = new Float32Array(N).map(() => Math.random());
    // Amber Dec 13: the mask FLOATS over to her (an unhurried, eerie drift), looms in her face, then bursts on impact
    const rise = 0.45, floatDur = 1.15, lungeAt = start + impact - floatDur, end = start + impact + 0.6;
    target.y = fighterHeight(ctx, def) * 0.72; target.z += 0.35;   // looms at her face height, in front of her
    const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    let t = 0, burst = false;
    // wall-clock time, not summed frame time: Amy's hit reaction is a timer at the impact marker, so on a slow
    // device (dropped frames) the mask would otherwise still be mid-float when she flinches
    const t0 = performance.now();
    if(!ctx.reduced) setTimeout(() => { ctx.cam.shake = Math.max(ctx.cam.shake, 0.12); }, 250);
    ctx.addFx(dt => {
      const tn = (performance.now() - t0) / 1000; dt = Math.max(0, tn - t); t = tn;
      const e = ease(t / rise), pulse = 1 + Math.sin(t * 9) * 0.03;
      if(t < lungeAt){
        mask.scale.setScalar(Math.max(0.01, e) * pulse);
        mask.position.set(home.x + Math.sin(t * 1.7) * 0.05, home.y + e * 0.15 + Math.sin(t * 2.3) * 0.04, home.z);
        mask.rotation.set(Math.sin(t * 1.3) * 0.05, (mask.userData.faceYaw || 0) - dir * 0.18, Math.sin(t * 1.1) * 0.04);
      } else {
        const u = (t - lungeAt) / floatDur, k = smooth(u);
        mask.position.lerpVectors(new THREE.Vector3(home.x, home.y + 0.15, home.z), target, k);
        mask.position.y += Math.sin(k * Math.PI) * 0.35 + Math.sin(t * 2.3) * 0.04;     // a lazy arc, still bobbing
        mask.scale.setScalar((1 - 0.4 * k) * pulse * (u > 0.85 ? 1 + (u - 0.85) * 0.8 : 1));   // swells as it reaches her
        mask.rotation.set(Math.sin(t * 1.3) * 0.05, (mask.userData.faceYaw || 0) - dir * 0.18 * (1 - k), Math.sin(t * 1.1) * 0.06 * (1 - k));
        if(u >= 1 && !burst){ burst = true; ctx.burst(def.baseX, 0x8f3dff); ctx.burst(def.baseX, 0xff2e3e); if(!ctx.reduced) ctx.cam.shake = Math.max(ctx.cam.shake, 0.3); }
      }
      mm.emissiveIntensity = 1 + Math.min(1, t / rise) * (1.4 + Math.sin(t * 12) * 0.4);
      const fadeOut = burst ? Math.max(0, 1 - (t - lungeAt - floatDur) / 0.35) : 1;
      fade(mask, fadeOut);
      halo.position.set(mask.position.x, mask.position.y, mask.position.z - 0.2); halo.scale.setScalar(size * 2.2 * mask.scale.x * (1 + Math.sin(t * 5) * 0.06));
      haloMat.opacity = Math.min(0.85, e) * fadeOut * (0.75 + Math.sin(t * 7) * 0.15);
      for(const s of smoke){
        const r = s.r + (Math.min(t, 1.2) * s.sp0) * 0.9; s.a += dt * 0.6;
        s.sp.position.set(mask.position.x + Math.cos(s.a) * r * 1.3, mask.position.y + 0.2 + Math.sin(s.a) * r * 0.9 + Math.min(t, 1) * 0.15, mask.position.z - 0.3 - s.d * 0.3);   // the smoke trails along with it
        s.sp.scale.setScalar((0.9 + Math.min(t, 1.2) * 0.9) * size * 0.5 * Math.max(0.55, mask.scale.x));
        s.m.opacity = Math.min(0.7, e * 0.8) * (burst ? fadeOut : 1);
      }
      for(let i = 0; i < N; i++){
        life[i] += dt * 0.9; if(life[i] > 1 && !burst){ life[i] = 0; pos.set([mask.position.x + (Math.random() - .5) * size * 0.4, mask.position.y + (Math.random() - .5) * size * 0.5, mask.position.z + 0.1], i * 3); }
        pos[i * 3] += vel[i].x * dt; pos[i * 3 + 1] += vel[i].y * dt; pos[i * 3 + 2] += vel[i].z * dt;
      }
      pg.attributes.position.needsUpdate = true; pm.opacity = Math.min(1, e) * (burst ? fadeOut : 1);
      if(t > end){
        kill(ctx.scene, mask); ctx.scene.remove(halo); haloMat.dispose(); ctx.scene.remove(pts); pg.dispose(); pm.dispose();
        smoke.forEach(s => { ctx.scene.remove(s.sp); s.m.dispose(); });
        return false;
      }
      return true;
    });
  }).catch(() => {});
}
