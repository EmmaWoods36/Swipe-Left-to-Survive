/* Swipe Left to Survive: visual polish, pass 1 (TEST).
 *
 * Loaded by index.html only when the address has ?polish=1 (remembered for the tab; ?polish=0 turns it
 * off). It never changes game rules, saves or text: it restyles what the game already draws.
 *   - mirrors the current screen onto <body data-screen="..."> so css/polish.css can style each screen
 *   - title: builds the lettering logo from the title text
 *   - header: tags the status chips so they get icons
 *   - battle: face icons on the health cards, the camera framing, ground shadows, a face light, ink outlines
 *   - victory: turns the plain message box into a results card
 * The battle stage calls window.SLTS_POLISH.* through three one-line hooks in js/battle/stage3d.js.
 */
import {state} from '../state.js';
import {talkPortrait} from '../../data/talkPortraits.js';
import {Asset, firstPath} from '../assets.js';

const LOCATIONS = new Set(['apartment', 'office', 'library', 'bar', 'park', 'beach', 'beachsideCafe', 'restaurant', 'mall', 'spa']);
const ja = () => state.lang === 'ja';
const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, html) => { const e = document.createElement(tag); if(cls) e.className = cls; if(html != null) e.innerHTML = html; return e; };

// ------------------------------------------------------------------ screen tag
let lastScreen = null;
function syncScreen(){
  const s = state.screen || '';
  if(s === lastScreen) return;
  lastScreen = s;
  document.body.dataset.screen = s;
  document.body.classList.toggle('loc-screen', LOCATIONS.has(s));
}

// ------------------------------------------------------------------ title logo
const ICON_X = '<svg class="x" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#ff4fb6" stroke="#6d1173" stroke-width="2"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
const ICON_HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.500-4.600-9.600-9.300C.900 8.200 2.800 4.500 6.300 4.500c2 0 3.600 1 4.700 2.600l1 1.500 1-1.500c1.100-1.600 2.700-2.600 4.700-2.600 3.500 0 5.400 3.700 3.900 7.200C19.500 16.400 12 21 12 21z" fill="#d91c8e"/></svg>';
function titleLogo(){
  if(state.screen !== 'title') return;
  const h2 = $('#screenLayer .center-screen .panel > h2');
  if(!h2 || h2.dataset.logo) return;
  const full = h2.textContent.trim();
  const [a, b] = ja() ? ['マッチング地獄', 'サバイバル'] : ['Swipe Left', 'to Survive'];
  h2.dataset.logo = '1';
  h2.setAttribute('aria-label', full);
  h2.innerHTML = `<span class="slts-logo${ja() ? ' ja' : ''}" aria-hidden="true"><span class="l1">${ICON_X}<span>${a}</span></span><span class="l2"><span>${b}</span>${ICON_HEART}</span></span>`;
}

// ------------------------------------------------------------------ header chips
function tagHud(){
  const chips = document.querySelectorAll('#hud .hud-chip');
  ['day', 'clock', 'hp', 'funds'].forEach((k, i) => { if(chips[i] && !chips[i].classList.contains('hud-prep')) chips[i].dataset.k = k; });
}

// ------------------------------------------------------------------ battle: faces on the health cards
function faceFor(side){
  const b = state.battle; if(!b) return null;
  if(side === 'amy'){
    const id = b.goddess ? 'goddess_amy' : 'amy';
    return talkPortrait(id, 'determined', 'hp') || talkPortrait(id, 'neutral', 'hp') || firstPath(Asset.sprites && Asset.sprites.amy && Asset.sprites.amy.idle);
  }
  const e = b.enemy || {};
  return talkPortrait(e.id, 'neutral', 'hp') || firstPath(e.sprite) || null;
}
function hpFaces(){
  if(state.screen !== 'battle' || !state.battle) return;
  const layout = $('#screenLayer .battle-layout');
  if(layout) layout.classList.toggle('green', state.battle.type === 'greenFlag');
  for(const [id, side] of [['amyHpCard', 'amy'], ['enemyHpCard', 'enemy']]){
    const card = document.getElementById(id); if(!card) continue;
    const src = faceFor(side); if(!src) continue;
    let img = card.querySelector('.hp-face');
    if(!img){ img = el('img', 'hp-face'); img.alt = ''; img.decoding = 'async'; img.onerror = () => img.remove(); card.prepend(img); }
    if(img.getAttribute('src') !== src) img.setAttribute('src', src);
  }
}

// ------------------------------------------------------------------ victory: a results card
function resultsCard(){
  const panel = $('#screenLayer .center-screen > .panel');
  if(!panel || panel.dataset.results) return;
  const h2 = panel.querySelector(':scope > h2'), body = panel.querySelector(':scope > .msg-body');
  if(!h2 || !body) return;
  const t = h2.textContent.trim();
  if(t !== 'Victory' && t !== '勝利') return;
  panel.dataset.results = '1';
  panel.classList.add('results-card');
  panel.prepend(el('div', 'results-stamp', ja() ? 'レッドフラッグ　保存済み' : 'Red flag archived'));
  const chips = el('div', 'results-chips');
  chips.innerHTML = `<span>${ja() ? 'HP' : 'HP'} <b>${state.amyHp}/${state.amyMaxHp}</b></span>`
    + `<span>${ja() ? '所持金' : 'Funds'} <b>${state.funds}</b></span>`
    + `<span>${ja() ? '撃破数' : 'Red flags archived'} <b>${state.defeated ? state.defeated.size : 0}</b></span>`;
  body.after(chips);
}

// ------------------------------------------------------------------ closet and boutique: no notes meant for the team
// The sentence about the collection being built piece by piece is a status note for us, not for the player.
const TEAM_NOTES = [
  'A new collection is arriving piece by piece. Everything here is 3D: 3D Amy wears it in the Date Fit Studio, and in fights once she fights in 3D.',
  '新しいコレクションが少しずつ入荷中。ここの服はすべて3D。3Dのエイミーがデートコーデスタジオで着て、3Dで戦うようになったらバトルでも着る。'
];
function teamNotes(){
  if(state.screen !== 'closet' && state.screen !== 'boutique' && !$('#screenLayer .wardrobe-screen')) return;
  for(const p of document.querySelectorAll('#screenLayer .wardrobe-screen p')){
    for(const note of TEAM_NOTES){
      if(!p.textContent.includes(note)) continue;
      for(const n of p.childNodes) if(n.nodeType === 3 && n.nodeValue.includes(note)) n.nodeValue = n.nodeValue.replace(note, '').trim();
      if(!p.textContent.trim()) p.remove();
    }
  }
}

// ------------------------------------------------------------------ run the decorators whenever the game redraws
function decorate(){
  syncScreen();
  titleLogo();
  hpFaces();
  resultsCard();
  teamNotes();
}
function watch(){
  const layer = document.getElementById('screenLayer'), hud = document.getElementById('hud');
  if(layer) new MutationObserver(decorate).observe(layer, {childList: true, subtree: true});
  if(hud){ new MutationObserver(tagHud).observe(hud, {childList: true}); tagHud(); }
  const tick = () => { syncScreen(); inkTick(); requestAnimationFrame(tick); };   // screens that change without redrawing the layer
  tick(); decorate();
  document.body.append(el('div', 'polish-tag', 'TEST LOOK · polish pass 1'));
}

// ------------------------------------------------------------------ battle stage hooks (called from js/battle/stage3d.js)
const INK = 0x2a0f2e;
// Per-painting placement for fit(): [which backgrounds, feet line, pan]. Anything not listed uses 0.965 and no pan.
const ROOMS = [
  [/apartment_night|bg_apartment_night/, 0.95, 0]
];
window.SLTS_POLISH = {
  // Frame the fight in the space between the health cards and the command panel, as large as it fits.
  // Phones and giant bosses keep the framing they were tuned with.
  frame({cam, camera, portrait, giant, tallest, reach, units, stage, redo}){
    this._framed = false;
    if(portrait || state.screen !== 'battle') return;                // story battles only in this pass (Versus keeps its own layout)
    const sr = stage.getBoundingClientRect();
    if(sr.width < 901 || sr.height < 540) return;
    const bars = $('.battle-bars'), acts = $('.battle-actions');
    if(!bars || !acts) return;
    const head = Math.max(0.1, (bars.getBoundingClientRect().bottom - sr.top) / sr.height + 0.05);   // room for hair above the skull
    const feet = Math.min(0.86, (acts.getBoundingClientRect().top - sr.top) / sr.height + 0.03);
    if(feet - head < 0.3) return;
    this._framed = true;
    const vT = Math.tan(camera.fov * Math.PI / 360), hT = vT * camera.aspect;
    const h = tallest, y0 = giant ? 0.9 : Math.min(1.3 * units, 0.82 * h);   // camera about chest height; low for giants, so they loom
    const aF = Math.atan((feet * 2 - 1) * vT), aH = Math.atan((1 - head * 2) * vT);
    let lo = -aF + 1e-3, hi = aH - 1e-3;                             // pitch (down is positive): solve feet and head together
    for(let i = 0; i < 40; i++){
      const th = (lo + hi) / 2;
      const f = y0 / Math.tan(th + aF) - (h - y0) / Math.tan(aH - th);
      if(f > 0) lo = th; else hi = th;
    }
    let th = (lo + hi) / 2, z = y0 / Math.tan(th + aF);
    const zMin = Math.max(3.5, (reach || 2.35) / hT);                // both fighters stay inside the frame
    if(z < zMin){ z = zMin; th = Math.atan(y0 / z) - aF; }
    cam.base.z = z; cam.base.y = y0; cam.look.y = y0 - z * Math.tan(th);
    // the cards and the command panel settle a moment after the fight opens: fit again once they have
    if(!this._ro && redo){
      this._ro = new ResizeObserver(() => { clearTimeout(this._t); this._t = setTimeout(() => { if(document.body.classList.contains('in-battle')) redo(); }, 60); });
      this._ro.observe(bars); this._ro.observe(acts);
      const gone = new MutationObserver(() => { if(!bars.isConnected){ this._ro.disconnect(); this._ro = null; gone.disconnect(); } });
      gone.observe(document.getElementById('screenLayer'), {childList: true});
    }
  },

  // Some fights were set inside a car, with the fighters standing on the dashboard. They step outside instead.
  room(url){
    return /bg_car_|car_interior/.test(url || '') ? 'assets/backgrounds/bg_parking_lot_night.png' : null;
  },

  // Where the room painting sits behind the fight. The fighters stand in the foreground of the room, on the
  // floor nearest the viewer, so furniture further back is behind them instead of under their feet.
  // feet: how far down the painting their feet stand (0 top, 1 bottom). pan: slide the painting sideways.
  fit({url, qFeet, k}){
    if(!this._framed) return null;
    const [, feet, pan] = ROOMS.find(([re]) => re.test(url || '')) || [0, 0.965, 0];
    const a = Math.min(0.96 / k, 1);                                 // the room at about its full size
    return {a, v0: (1 - feet) - qFeet * a, pan};
  },

  // A 3D fighter has just been added: ground shadow, a soft light for the face, and an ink outline.
  model({THREE, scene, renderer, group, fighters, quality}){
    if(quality !== 'high') return;                                   // weaker devices keep the lighter look
    try{
      if(!scene.userData.polish){
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        const sun = new THREE.DirectionalLight(0xfff0e4, 0.9);
        sun.position.set(-2.2, 6.5, 4.2); sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
        const c = sun.shadow.camera; c.left = -5; c.right = 5; c.top = 4.5; c.bottom = -2; c.near = 1; c.far = 16; c.updateProjectionMatrix();
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.ShadowMaterial({opacity: 0.34, color: 0x1a0620}));
        ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0.012, 0.4); ground.receiveShadow = true; ground.renderOrder = 1;
        const face = new THREE.DirectionalLight(0xffe9dc, 0.75); face.position.set(0, 1.8, 7);
        const lift = new THREE.AmbientLight(0xfff2ea, 0.5);            // the 3D cast sat darker than the drawn cast next to them
        const inkGroup = new THREE.Group(); inkGroup.name = 'polishInk';
        scene.add(sun, sun.target, ground, face, lift, inkGroup);
        scene.userData.polish = {THREE, inkGroup, groups: new Set(), inks: [], cards: []};
        stageNow = scene.userData.polish;
      }
      const P = scene.userData.polish;
      // Fighters that are still drawings (no approved 3D model yet) cast the same real shadow as the 3D ones,
      // cut to the drawing's outline, so both kinds stand in the room the same way.
      for(const f of fighters || []){
        const card = f && f.card; if(!card || card.userData.polishShadow) continue;
        card.userData.polishShadow = true; card.castShadow = true;
        const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, alphaTest: 0.35, side: THREE.DoubleSide});
        card.customDepthMaterial = depth; P.cards.push({card, depth});
      }
      P.groups.add(group);
      inkScan(P);
    }catch(err){ console.warn('polish: 3D extras skipped', err); }
  }
};

// Ink outlines: a slightly larger, dark, inside-out copy of each solid mesh, driven by the same skeleton.
// The copies live in their own group, so the fighter's own code (palettes, closet masks, fades) never meets them.
let stageNow = null, inkClock = 0;
const INK_WORLD = 0.009;   // outline width in stage units
function inkMaterial(THREE, width){
  const m = new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide});
  m.userData.inkW = {value: width};
  m.onBeforeCompile = sh => {
    sh.uniforms.inkW = m.userData.inkW;
    sh.vertexShader = 'uniform float inkW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += normalize(objectNormal) * inkW;');
  };
  m.customProgramCacheKey = () => 'sltsInk';
  return m;
}
function inkScan(P){
  const {THREE} = P, v = new THREE.Vector3();
  for(const group of P.groups) group.traverse(o => {
    if(!o.isSkinnedMesh || o.userData.polishInked || !o.skeleton || !o.skeleton.bones.length) return;
    o.userData.polishInked = true;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    const solid = m && !m.transparent && !(m.alphaTest > 0);         // see-through pieces (lashes, glass): no shadow, no outline
    if(!solid) return;
    o.castShadow = true;
    const s = v.setFromMatrixScale(o.skeleton.bones[0].matrixWorld).x || 1;
    const ink = new THREE.SkinnedMesh(o.geometry, inkMaterial(THREE, INK_WORLD / s));
    ink.userData.sharedModel = true;     // shares the fighter's geometry: stage cleanup must leave it alone
    ink.bind(o.skeleton, o.bindMatrix); ink.frustumCulled = false;
    if(o.morphTargetInfluences){ ink.morphTargetInfluences = o.morphTargetInfluences; ink.morphTargetDictionary = o.morphTargetDictionary; }
    P.inkGroup.add(ink); P.inks.push({ink, of: o, mat: m});
  });
}
function inkTick(){
  const P = stageNow; if(!P) return;
  if(!P.inkGroup.parent){ stageNow = null; return; }                 // that fight is over
  if(++inkClock % 30 === 0) try{ inkScan(P); }catch(err){ /* a part that is still loading */ }
  for(const c of P.cards){                                            // a drawing's shadow follows whichever pose is showing
    const map = c.card.material.map;
    if(c.depth.map !== map){ c.depth.map = map; c.depth.needsUpdate = true; }
  }
  for(const k of P.inks){
    const o = k.of;
    let shown = true; for(let p = o; p; p = p.parent) if(!p.visible){ shown = false; break; }
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    const op = m ? m.opacity : 1;
    k.ink.visible = shown && op > 0.85;                               // ghosted or fading fighters lose their outline
    if(k.ink.geometry !== o.geometry) k.ink.geometry = o.geometry;    // closet pieces re-cut the body underneath them
  }
}

if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
