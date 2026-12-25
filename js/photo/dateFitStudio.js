// Date Fit Studio: a 3D photo studio.
// Pick a place (and time of day), who's in the photo, a pose, frame the shot, snap.
// - 3D Amy (draft model) for posing, or "Wear my outfit": her paper-doll outfit
//   stands in the same 3D scene, so the studio still shows off her fits.
// - Companions use their 3D model when one exists, otherwise their 2D art at
//   canon height. Photos save to a gallery and can be downloaded.
// If WebGL isn't available, the original polaroid studio is used.
import * as THREE from '../vendor/three.module.min.js';
import {artId, isRetired} from '../../data/artAlias.js';
import {state, autosave, andrewName, andrewRevealed} from '../state.js';
import {tx} from '../localization.js';
import {clearStage, button, renderHud} from '../screens.js';
import {setBackground, imageWithFallback, Asset} from '../assets.js';
import {playCameraFlash} from '../battle/vfx.js';
import {measureFigure} from '../battle/stage3d.js';
import {createModelFighter, loadGLB} from '../battle/models3d.js';
import {studioModelFor} from '../../data/characterModels.js';
import {partsForOutfit, missing3d, dressedEntry} from '../../data/closet3d.js';
import {DUO_POSES, applyDuo, duoLayout, snapshotBase, endDuo} from './duoPoses.js';
import {renderedArt} from '../../data/renderedSprites.js';
import {drawnHeightCm, heightCm} from '../../data/characterHeights.js';
import {LOCATION_BACKGROUNDS} from '../../data/locations.js';
import {garmentPlacement, trimmedBase} from '../closet/paperDoll.js';
import {outfitItems, initializeWardrobe} from '../closet/outfit.js';
import {RED_FLAGS} from '../../data/redFlags.js';
import {CALL_NAMES} from '../../data/callNames.js';
import {hasFought} from '../profile.js';

// Anyone can be in the photo, anywhere (Amber, Dec 11 2026): friends, green flags, the people who
// work where Amy goes, and the red flags. Two rules keep the story intact:
//   - Andrew only once Amy knows his name (one reveal state, same as everywhere else)
//   - a red flag only once Amy has met him/her in the story (the roster isn't spoiled up front)
// The bosses (The Algorithm, The Pattern) aren't photo companions.
const COMPANION_NAMES = {malik:['Malik','マリク'],min:['Min','ミン'],jade:['Jade','ジェイド'],chloe:['Chloe','クロエ'],mia:['Mia','ミア'],xavier:['Xavier','ザビエル'],james:['James','ジェームズ'],andrew:['Andrew','アンドリュー'],christy:['Christy','クリスティ'],
  val:['Val','ヴァル'],sabrina:['Sabrina','サブリナ'],eli:['Eli','エリ']};
const BOSSES = ['algorithm', 'pattern'];
const RED_IDS = Object.keys(RED_FLAGS).filter(id => !BOSSES.includes(id) && !isRetired(id));
// "THE 2 A.M. SUMMONER" -> "The 2 A.M. Summoner"
const titleCase = n => String(n).toLowerCase().split(' ').map(w => w.includes('.') ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
// Andrew's name follows the one reveal state (??? on park visits 1 and 2 -> Andrew at his intro line)
const companionName = c => c === 'andrew' ? andrewName()
  : COMPANION_NAMES[c] ? tx(COMPANION_NAMES[c][0], COMPANION_NAMES[c][1])
  : CALL_NAMES[c] ? tx(CALL_NAMES[c][0], CALL_NAMES[c][1])          // human names here; fight titles are for fights (Amber, Dec 14)
  : RED_FLAGS[c] ? tx(titleCase(RED_FLAGS[c].name), RED_FLAGS[c].jaName || RED_FLAGS[c].name) : c;
const GROUPS = [
  ['friends', 'Friends', '友達', ['malik', 'min', 'jade', 'chloe', 'mia']],
  ['green', 'Green flags', 'グリーンフラッグ', ['xavier', 'james', 'andrew', 'christy']],
  ['town', 'Around town', '街の人', ['val', 'sabrina', 'eli']],
  ['red', 'Red flags you’ve met', '出会ったレッドフラッグ', RED_IDS]
];
const available = c => c === 'andrew' ? andrewRevealed() : RED_IDS.includes(c) ? hasFought(c) : true;
const companions = () => ['solo', ...GROUPS.flatMap(g => g[3]).filter(available)];
// Val, Sabrina and Eli's approved art stops at the thigh/hip: they stand in waist-up photos (a full-body
// shot would show the cut edge). shows = how much of their drawn height the art covers, worked out from
// the eye-to-chin size of the same art style (a full figure is ~19.6 eye-to-chins tall, hair included).
const PARTIAL = {
  val:     {art: 'assets/sprites/scenes/npcs/val/val_scene_01.png',         shows: 0.59},
  sabrina: {art: 'assets/sprites/scenes/npcs/sabrina/sabrina_scene_02.png', shows: 0.52},
  eli:     {art: 'assets/sprites/scenes/npcs/eli/eli_scene_01.png',         shows: 0.48}   // short hair: ~17.5 eye-to-chins tall
};
// the 2D art a companion stands in when there's no 3D model
const companionArt = c => PARTIAL[c] ? PARTIAL[c].art
  : renderedArt(c, 'idle_front') || (RED_FLAGS[c] ? `assets/sprites/clean/battle/${artId(c, 'battle')}.png` : `assets/sprites/clean/fullbody/${c}.png`);
const frameFor = () => opts.frame === 'full' && PARTIAL[opts.companion] ? 'waist' : opts.frame;
const captionFor = (companion, placeKey) => { const pl = PLACES.find(p => p[0] === placeKey); return `${companion === 'solo' || !companion ? 'Amy' : 'Amy + ' + companionName(companion)}${pl ? ' · ' + L(pl[1], pl[2]) : ''}`; };
const PLACES = [
  ['apartment', 'Apartment', '部屋'], ['beach', 'Beach', 'ビーチ'], ['park', 'Park', '公園'],
  ['beachsideCafe', 'Café', 'カフェ'], ['restaurant', 'Restaurant', 'レストラン'], ['bar', 'Bar', 'バー'],
  ['library', 'Library', '図書館'], ['mall', 'Mall', 'モール'], ['spa', 'Spa', 'スパ'], ['bedroom', 'Bedroom', '寝室']
];
const TIMES = [['day', 'Day', '昼'], ['sunset', 'Sunset', '夕方'], ['night', 'Night', '夜']];
const POSES = [
  ['chill', 'Chill', 'リラックス', 'pose', 0.5],   // her moe picture pose (Dec 12); falls back to idle for models without it
  ['yay', 'Yay!', 'イェイ！', 'victory', 0.3],   // 0.3: mid-jump, arms up (her Victory ends back in her moe pose)
  ['main', 'Main character', '主人公', 'transform', 1], ['power', 'Power pose', 'パワーポーズ', 'special', 0.35],
  ['shy', 'Shy', '照れ', 'guard', 0.4], ['kick', 'Kick', 'キック', 'attack2', 0.45]
];
const FRAMES = [['full', 'Full body', '全身'], ['waist', 'Waist up', '上半身'], ['close', 'Close-up', 'アップ']];
const UNITS = 1.9 / 1.73;
const PHOTO_KEY = 'slts_photos_v1';
const L = (en, ja) => tx(en, ja);
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let routes = {};
export function configurePhoto(handlers){ routes = handlers || {}; }

let S = null;   // active studio
const opts = {duo: 'none', place: 'beach', time: 'sunset', companion: 'solo', pose: 'chill', frame: 'full', amy3d: true, orbit: 0};

function bgUrl(place, time){
  const set = LOCATION_BACKGROUNDS[place] || {};
  return set[time] || set.day || set.sunset || set.night || set.afternoon || Object.values(set)[0];
}

export function showDateFitStudio(){
  clearStage(); setBackground('closet'); renderHud();
  state.screen = 'studio';
  let renderer;
  try{ renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); }
  catch(e){ return showClassicStudio(); }
  const layer = document.getElementById('screenLayer');
  layer.innerHTML = `<div class="studio">
    <div class="studio-view" id="studioView"><div class="studio-tag" id="studioTag"></div><button class="studio-snap" id="studioSnap" aria-label="Take photo">📸</button></div>
    <div class="studio-panel">
      <div class="studio-tabs" id="studioTabs"></div>
      <div class="studio-opts" id="studioOpts"></div>
      <div class="studio-foot"><button class="btn" id="stGallery">🖼 ${L('Gallery','ギャラリー')}</button><button class="btn" id="stCloset">${L('Closet','クローゼット')}</button><button class="btn" id="stMap">${L('Map','マップ')}</button></div>
    </div></div>`;
  const view = document.getElementById('studioView');
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 80);
  const hemi = new THREE.HemisphereLight(0xfff0f7, 0x3a2040, 2.4); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 3.0); key.position.set(1.5, 3, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xd9a8ff, 1.1); rim.position.set(-2, 3, -3); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe4d0, 0); fill.position.set(0, 1.4, 6); scene.add(fill);   // 'phone flash' fill, night only
  // the place photo as a big backdrop that runs below the floor line (no empty band)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({color: 0xffffff}));
  back.position.set(0, 2.2, -4); scene.add(back);
  // soft contact shadows under whoever is in the photo
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.userData.keep = true; return t; })();
  const texLoader = new THREE.TextureLoader();
  S = {lights: {hemi, key, rim, fill}, shadowTex, renderer, scene, camera, back, view, texLoader, amy: null, comp: null, raf: 0, token: {}, look: new THREE.Vector3(), camPos: new THREE.Vector3()};
  const ro = new ResizeObserver(resize); ro.observe(view); S.ro = ro;
  function resize(){ const r = view.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); renderer.domElement.style.width = r.width + 'px'; renderer.domElement.style.height = r.height + 'px'; camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); }
  resize();
  // drag to turn the camera
  let drag = null;
  renderer.domElement.addEventListener('pointerdown', e => drag = {x: e.clientX, o: opts.orbit});
  window.addEventListener('pointerup', () => drag = null);
  window.addEventListener('pointermove', e => { if(drag && S){ opts.orbit = Math.max(-1.1, Math.min(1.1, drag.o + (e.clientX - drag.x) * 0.006)); } });
  const clock = new THREE.Clock();
  const loop = () => {
    if(!S) return;
    if(!document.body.contains(S.view)) return closeStudio();   // left the studio some other way
    S.raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    if(S.amy && S.amy.model) S.amy.model.update(dt);
    if(S.comp && S.comp.model) S.comp.model.update(dt);
    if(opts.duo !== 'none' && S.amy && S.amy.model && S.comp && S.comp.model) applyDuo(opts.duo, S.amy.model, S.comp.model, performance.now() / 1000);
    frameCamera(dt);
    renderer.render(scene, camera);
  };
  loop();
  document.getElementById('studioSnap').onclick = snap;
  document.getElementById('stGallery').onclick = showGallery;
  document.getElementById('stCloset').onclick = () => { closeStudio(); (routes.showCloset || (() => {}))(); };
  document.getElementById('stMap').onclick = () => { closeStudio(); (routes.showMap || (() => {}))(); };
  buildTabs('place');
  setPlace(); setAmy(); setCompanion();
}

function closeStudio(){
  if(!S) return;
  cancelAnimationFrame(S.raf); S.ro.disconnect();
  [S.amy, S.comp].forEach(c => c && c.model && c.model.dispose());
  S.scene.traverse(o => { if(o.userData && o.userData.sharedModel) return; if(o.geometry) o.geometry.dispose(); if(o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if(m.map && !m.map.userData.keep) m.map.dispose(); m.dispose(); }); });
  S.renderer.dispose(); S.renderer.forceContextLoss(); S.renderer.domElement.remove();
  S = null;
}

// ---------- panel ----------
let tab = 'place';
function buildTabs(t){
  tab = t;
  const tabs = [['place', '📍', L('Place','場所')], ['who', '👯', L('With','一緒に')], ['amy', '💃', L('Amy','エイミー')], ['pose', '✌️', L('Pose','ポーズ')], ['cam', '🎥', L('Camera','カメラ')]];
  const el = document.getElementById('studioTabs');
  el.innerHTML = tabs.map(([k, i, n]) => `<button class="${k === tab ? 'on' : ''}" data-t="${k}">${i} ${n}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.onclick = () => buildTabs(b.dataset.t));
  const o = document.getElementById('studioOpts');
  const chips = (list, cur, fn, extra = () => '') => list.map(it => `<button class="chip ${it[0] === cur ? 'on' : ''}" data-k="${it[0]}">${extra(it)}${L(it[1], it[2])}</button>`).join('');
  if(t === 'place'){
    o.innerHTML = `<div class="chips">${chips(TIMES, opts.time)}</div><div class="chips places">${PLACES.map(([k, en, ja]) => `<button class="chip place ${k === opts.place ? 'on' : ''}" data-p="${k}" style="background-image:url('${bgUrl(k, opts.time)}')"><span>${L(en, ja)}</span></button>`).join('')}</div>`;
    o.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { opts.time = b.dataset.k; setPlace(); buildTabs('place'); });
    o.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { opts.place = b.dataset.p; setPlace(); buildTabs('place'); });
  }else if(t === 'who'){
    const chip = c => `<button class="chip ${c === opts.companion ? 'on' : ''}" data-c="${c}">${c === 'solo' ? L('Just Amy','エイミーだけ') : companionName(c)}</button>`;
    o.innerHTML = `<div class="chips">${chip('solo')}</div>` + GROUPS.map(([k, en, ja, ids]) => {
      const here = ids.filter(available);
      return here.length ? `<p class="studio-note"><b>${L(en, ja)}</b></p><div class="chips">${here.map(chip).join('')}</div>` : '';
    }).join('') + (PARTIAL[opts.companion] ? `<p class="studio-note">${L('Their art is waist-up, so this photo is too.','この人の絵は上半身なので、写真も上半身になります。')}</p>` : '');
    o.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { opts.companion = b.dataset.c; setCompanion(); buildTabs('who'); });
  }else if(t === 'amy'){
    const has3d = !!studioModelFor('amy');
    o.innerHTML = `<div class="chips">
      <button class="chip ${opts.amy3d && has3d ? 'on' : ''}" data-a="3d" ${has3d ? '' : 'disabled'}>🧊 ${L('3D Amy','3Dエイミー')}</button>
      <button class="chip ${!opts.amy3d || !has3d ? 'on' : ''}" data-a="fit">👗 ${L('Wear my outfit','今のコーデで')}</button></div>
      <p class="studio-note">${hairNote ? `<b>${hairNote}</b> ` : ''}${amy3dNote()}</p>`;
    o.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { opts.amy3d = b.dataset.a === '3d'; hairNote = ''; setAmy(); buildTabs('amy'); });
  }else if(t === 'pose'){
    const can = S && S.amy && S.amy.model;
    o.innerHTML = `<div class="chips">${POSES.map(p => `<button class="chip ${p[0] === opts.pose ? 'on' : ''}" data-q="${p[0]}" ${can ? '' : 'disabled'}>${L(p[1], p[2])}</button>`).join('')}</div>${can ? '' : `<p class="studio-note">${L('Poses work with 3D Amy.','ポーズは3Dエイミーで使えます。')}</p>`}`;
    // poses for two (Amber, Dec 12): only when the person with her is 3D too
    const two = can && S.comp && S.comp.model;
    if(two) o.innerHTML += `<p class="studio-note"><b>${L('Together','ふたりで')}</b></p><div class="chips">${DUO_POSES.map(p => `<button class="chip ${p[0] === opts.duo ? 'on' : ''}" data-d="${p[0]}">${L(p[1], p[2])}</button>`).join('')}</div>`;
    else if(can && opts.companion !== 'solo') o.innerHTML += `<p class="studio-note">${L('Poses for two need a 3D partner.','ふたりのポーズは3Dの相手と使えます。')}</p>`;
    o.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { opts.pose = b.dataset.q; setDuo('none'); applyPose(); buildTabs('pose'); });
    o.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { setDuo(b.dataset.d); buildTabs('pose'); });
  }else{
    o.innerHTML = `<div class="chips">${chips(FRAMES, frameFor())}</div>${PARTIAL[opts.companion] ? `<p class="studio-note">${L('Waist-up with this person (their art stops at the hip).','この人とは上半身まで（絵が腰までのため）。')}</p>` : ''}<label class="studio-slide">↔ <input type="range" min="-110" max="110" value="${Math.round(opts.orbit * 100)}" id="stOrbit"></label><p class="studio-note">${L('Tip: drag the picture to turn the camera.','ヒント：画面をドラッグするとカメラが回る。')}</p>`;
    o.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { opts.frame = b.dataset.k; buildTabs('cam'); });
    o.querySelector('#stOrbit').oninput = e => opts.orbit = e.target.value / 100;
  }
  updateTag();
}
function updateTag(){
  const t = document.getElementById('studioTag'); if(!t) return;
  const place = PLACES.find(p => p[0] === opts.place);
  t.textContent = `${opts.companion === 'solo' ? 'Amy' : 'Amy + ' + companionName(opts.companion)} · ${L(place[1], place[2])}`;
}

// ---------- scene content ----------
function setPlace(){
  if(!S) return;
  const url = bgUrl(opts.place, opts.time);
  S.texLoader.load(url, t => { if(!S) return; t.colorSpace = THREE.SRGBColorSpace; S.back.material.map = t; S.back.material.needsUpdate = true; const a = t.image.width / t.image.height; S.back.scale.set(a / (16 / 9), 1, 1); });
  lightFor(opts.time);
  updateTag();
}

// Light Amy like the picture behind her: daylight at day, low warm sun at sunset, cool
// moonlight at night (plus a soft front fill so her face never drops into the dark).
const LIGHTS = {
  day:    {hemi: [0xfff0f7, 0x3a2040, 2.4], key: [0xffffff, 3.0, [1.5, 3, 5]],   rim: [0xd9a8ff, 1.1], fill: 0,   back: 0xffffff, tint: 0xffffff},
  sunset: {hemi: [0xffd6b8, 0x3a2030, 2.0], key: [0xffb27a, 2.8, [3.2, 1.6, 4]], rim: [0xff8fb5, 1.6], fill: 0,   back: 0xffffff, tint: 0xffdcc8},
  night:  {hemi: [0x9fb4ff, 0x2a1838, 1.9], key: [0xb8c8ff, 1.8, [-2, 3.5, 4]],  rim: [0x8f9cff, 1.8], fill: 2.8, back: 0xffffff, tint: 0xb4bde8}
};
function lightFor(time){
  const L0 = LIGHTS[time] || LIGHTS.day, l = S.lights;
  l.hemi.color.setHex(L0.hemi[0]); l.hemi.groundColor.setHex(L0.hemi[1]); l.hemi.intensity = L0.hemi[2];
  l.key.color.setHex(L0.key[0]); l.key.intensity = L0.key[1]; l.key.position.set(...L0.key[2]);
  l.rim.color.setHex(L0.rim[0]); l.rim.intensity = L0.rim[1];
  l.fill.intensity = L0.fill;
  // flat 2D figures (companions without a 3D model, 2D Amy) ignore lights: tint them to match
  S.lightTint = L0.tint;
  S.scene.traverse(o => { if(o.userData && o.userData.billboard) o.material.color.setHex(L0.tint); });
}

// shows < 1: the art covers only the top part of the figure (cut at the hip/thigh); it's sized for the
// whole person and lifted so the cut sits where that part of the body is
function billboard(url, heightM, cb, shows = 1){
  S.texLoader.load(url, t => {
    if(!S) return;
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const fig = measureFigure(t.image);
    const H = heightM * shows * UNITS / (fig.bottom - fig.top);
    const W = H * t.image.width / t.image.height;
    const lift = (1 - shows) * heightM * UNITS;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).translate(0, H / 2 - (1 - fig.bottom) * H + lift, 0), new THREE.MeshBasicMaterial({map: t, transparent: true, alphaTest: 0.02, color: S.lightTint ?? 0xffffff}));
    m.userData.billboard = true;   // gets the day/sunset/night tint, like the lit 3D figures
    cb(m, heightM * UNITS);
  });
}

function placeOf(who){
  const duo = opts.companion !== 'solo';
  return who === 'amy' ? (duo ? -0.42 : 0) : 0.46;
}

function swapSlot(slot, obj){
  const old = S[slot];
  if(old){ old.model && old.model.dispose(); old.obj && S.scene.remove(old.obj); }
  S[slot] = obj;
  if(obj && obj.obj){
    S.scene.add(obj.obj);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.32), new THREE.MeshBasicMaterial({map: S.shadowTex, transparent: true, depthWrite: false}));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.003; sh.renderOrder = -1; obj.obj.add(sh);
  }
}

let hairNote = '';
// While 3D pieces load: the camera button waits and the tag says what's happening
function dressing(on){
  if(!S) return;
  S.dressing = on;
  const b = document.getElementById('studioSnap');
  if(b){ b.disabled = on; b.setAttribute('aria-label', on ? L('Dressing Amy…', 'エイミーを着替え中…') : L('Take photo', '写真を撮る')); b.classList.toggle('waiting', on); }
  const v = document.getElementById('studioView'); if(v){ v.classList.toggle('dressing', on); const t = document.getElementById('studioTag'); if(t) t.dataset.x = L(' · dressing…', ' · 着替え中…'); }
}
function setAmy(){
  if(!S) return;
  const token = S.token = {};
  initializeWardrobe(state);
  const entry = dressedEntry(studioModelFor('amy'), state.outfit);   // regular Amy, or the dress-up base + pieces
  if(opts.amy3d && entry){
    dressing(true);
    createModelFighter(entry, {heightUnits: drawnHeightCm('amy') / 100 * UNITS, bodyUnits: heightCm('amy') / 100 * UNITS, side: 'amy'}).then(m => {
      if(!S || S.token !== token){ m.dispose(); return; }
      m.yawGroup.rotation.y = opts.companion === 'solo' ? 0.15 : 0.45;
      m.group.position.x = placeOf('amy');
      // Closet pieces that exist in 3D (her hair at minimum: the base is bald) go on BEFORE she
      // is shown, so she never appears or gets photographed bald; the camera waits meanwhile.
      // If her hair can't load at all, the Studio switches to the 2D look and says why.
      const show = () => { if(!S || S.token !== token) return; swapSlot('amy', {model: m, obj: m.group, h: m.heightUnits}); applyPose(); dressing(false); };
      if(!entry.parts) return show();
      initializeWardrobe(state);
      const parts = partsForOutfit(state.outfit, {hairBaked: !!entry.hairBaked, clothesBaked: !!entry.clothesBaked});
      Promise.allSettled(parts.map(({slot, part}) => loadGLB(part.glb).then(g => m.equipPart(slot, g, part))
        .catch(err => { console.warn('closet part failed', part.glb, err); throw err || new Error('failed'); })))
        .then(res => {
          if(!S || S.token !== token){ m.dispose(); return; }
          const hairFailed = res.some((r, i) => r.status === 'rejected' && parts[i].slot === 'hair');
          if(hairFailed){
            m.dispose();
            hairNote = L('3D hair didn’t load, so this shows your 2D look instead.', '3Dの髪が読み込めなかったので、2Dのコーデで表示しています。');
            opts.amy3d = false; dressing(false); if(tab === 'amy') buildTabs('amy'); setAmy(); return;
          }
          show();
        });
    }).catch(() => { dressing(false); opts.amy3d = false; setAmy(); });
    return;
  }
  // her actual outfit, composited from the paper-doll layers
  initializeWardrobe(state);
  outfitCanvas(state.outfit).then(canvas => {
    if(!S || S.token !== token) return;
    const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
    const fig = measureFigure(canvas);
    const heightM = drawnHeightCm('amy') / 100;
    const H = heightM * UNITS / (fig.bottom - fig.top), W = H * canvas.width / canvas.height;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).translate(0, H / 2 - (1 - fig.bottom) * H, 0), new THREE.MeshBasicMaterial({map: t, transparent: true, alphaTest: 0.02}));
    m.position.x = placeOf('amy');
    swapSlot('amy', {obj: m, h: heightM * UNITS});
  });
}

function setCompanion(){
  if(!S) return;
  const c = opts.companion;
  if(S.amy){ S.amy.obj.position.x = placeOf('amy'); if(S.amy.model) S.amy.model.yawGroup.rotation.y = c === 'solo' ? 0.15 : 0.45; }
  if(c === 'solo'){ opts.duo = 'none'; swapSlot('comp', null); setDuo('none'); updateTag(); return; }
  const want = c;
  const entry = studioModelFor(c);
  if(entry){
    createModelFighter(entry, {heightUnits: drawnHeightCm(c) / 100 * UNITS, bodyUnits: heightCm(c) / 100 * UNITS, side: 'enemy'}).then(m => {
      if(!S || opts.companion !== want){ m.dispose(); return; }
      m.yawGroup.rotation.y = -0.45; m.group.position.x = placeOf('comp');
      swapSlot('comp', {model: m, obj: m.group, h: m.heightUnits}); m.pose('victory', 1);
      if(opts.duo !== 'none') setDuo(opts.duo);   // keep the pose for two with the new partner
      if(tab === 'pose') buildTabs('pose');
    }).catch(() => {});
  }else{
    const shows = PARTIAL[c]?.shows || 1;
    billboard(companionArt(c), drawnHeightCm(c) / 100, (m, h) => {
      if(!S || opts.companion !== want){ m.geometry.dispose(); m.material.dispose(); return; }
      m.position.x = placeOf('comp');
      swapSlot('comp', {obj: m, h, cutY: shows < 1 ? h * (1 - shows) : 0});
      if(tab === 'cam' || tab === 'who') buildTabs(tab);
    }, shows);
  }
  updateTag();
}

// Poses for two: the base pose both hold while their arms reach for each other, or back to side by side
function setDuo(key){
  opts.duo = key;
  const a = S && S.amy && S.amy.model, c = S && S.comp && S.comp.model;
  const L_ = duoLayout(key);
  if(L_ && a && c){ a.pose(L_.base, 0.3); c.pose(L_.base, 0.3); snapshotBase(a); snapshotBase(c); return; }
  opts.duo = 'none'; endDuo(a); endDuo(c);
  if(a){ a.group.position.set(placeOf('amy'), 0, 0); a.yawGroup.rotation.y = opts.companion === 'solo' ? 0.15 : 0.45; applyPose(); }
  if(c){ c.group.position.set(placeOf('comp'), 0, 0); c.yawGroup.rotation.y = -0.45; c.pose('victory', 1); }
}

function applyPose(){
  if(!S || !S.amy || !S.amy.model) return;
  if(opts.duo !== 'none'){ const l = duoLayout(opts.duo); if(l){ S.amy.model.pose(l.base, 0.3); snapshotBase(S.amy.model); } return; }   // a pose for two sets her pose
  const p = POSES.find(x => x[0] === opts.pose) || POSES[0];
  S.amy.model.pose(p[3], p[4]);
}

function frameCamera(dt){
  const hs = [S.amy && S.amy.h, S.comp && S.comp.h].filter(Boolean);
  const H = Math.max(1.6, ...hs);
  const duo = !!S.comp;
  const cx = duo ? 0.02 : placeOf('amy');
  let ty, dist;
  const vTan = Math.tan(S.camera.fov * Math.PI / 360);
  const aspect = S.camera.aspect;
  const fitW = (w) => w / 2 / (vTan * aspect);
  const frame = frameFor();
  if(frame === 'close'){ ty = H * 0.82; dist = Math.max(H * 0.3 / vTan, fitW(duo ? 1.5 : 0.8)); }
  else if(frame === 'waist'){ ty = H * 0.66; dist = Math.max(H * 0.55 / 2 / vTan * 1.15, fitW(duo ? 2.0 : 1.1)); }
  else{ ty = H * 0.5; dist = Math.max(H * 1.12 / 2 / vTan, fitW(duo ? 2.4 : 1.4)); }
  // a companion whose art stops at the hip: keep the cut edge below the bottom of the picture
  const cut = S.comp && S.comp.cutY;
  if(cut) ty = Math.max(ty, cut + dist * vTan + H * 0.03);
  const k = Math.min(1, dt * 6);
  S.look.lerp(new THREE.Vector3(cx, ty, 0), k);
  S.camPos.lerp(new THREE.Vector3(cx + Math.sin(opts.orbit) * dist, ty + 0.05, Math.cos(opts.orbit) * dist), k);
  S.camera.position.copy(S.camPos); S.camera.lookAt(S.look);
}

// Paper-doll outfit → one canvas (same layout as the closet)
const imgCache = new Map();
function loadImg(srcs){
  const list = Array.isArray(srcs) ? srcs : [srcs];
  const key = list.join('|');
  if(!imgCache.has(key)) imgCache.set(key, new Promise(res => {
    let i = 0; const img = new Image();
    img.onload = () => res(img); img.onerror = () => { i++; if(i < list.length) img.src = list[i]; else res(null); };
    img.src = list[0];
  }));
  return imgCache.get(key);
}
async function outfitCanvas(outfit){
  const W = 1024, H = 1700, HEADROOM = 160;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const base = await loadImg(Asset.paperDoll.base);
  const items = outfitItems(outfit).filter(i => !((outfit.full || outfit.dress || outfit.swim) && ['tops', 'bottoms'].includes(i.category)))
    .sort((a, b) => (a.renderLayer || 0) - (b.renderLayer || 0));
  // same base trimming as the closet doll (no skin edge beside long pants, no painted slides under boots)
  if(base) g.drawImage((await trimmedBase(base, items)) || base, 0, HEADROOM, W, 1536);
  for(const item of items){
    if(!item.overlay) continue;
    const img = await loadImg(item.overlay); if(!img) continue;
    const p = garmentPlacement(item);
    g.drawImage(img, p.left / 100 * W, p.top / 100 * H, p.width / 100 * W, p.height / 100 * H);
  }
  return c;
}

// ---------- photos ----------
function snap(){
  if(!S || S.dressing) return;   // never photograph her half-dressed (e.g. 3D hair still loading)
  playCameraFlash();
  S.renderer.render(S.scene, S.camera);
  const src = S.renderer.domElement;
  // polaroid: white frame + handwritten-ish caption
  const PW = 900, ratio = src.height / src.width, IW = PW - 60, IH = Math.round(IW * Math.min(1.25, Math.max(0.6, ratio)));
  const c = document.createElement('canvas'); c.width = PW; c.height = IH + 160;
  const g = c.getContext('2d');
  g.fillStyle = '#fffaf4'; g.fillRect(0, 0, c.width, c.height);
  const sr = src.width / src.height, dr = IW / IH;
  let sx = 0, sy = 0, sw = src.width, sh = src.height;
  if(sr > dr){ sw = src.height * dr; sx = (src.width - sw) / 2; } else { sh = src.width / dr; sy = (src.height - sh) / 2; }
  g.drawImage(src, sx, sy, sw, sh, 30, 30, IW, IH);
  const place = PLACES.find(p => p[0] === opts.place);
  g.fillStyle = '#3a2340'; g.font = 'italic 700 38px Georgia, serif'; g.textAlign = 'center';
  g.fillText(`${opts.companion === 'solo' ? 'Amy' : 'Amy + ' + companionName(opts.companion)} · ${L(place[1], place[2])}`, PW / 2, IH + 92);
  g.font = '24px Georgia, serif'; g.fillStyle = '#9a7a9e';
  g.fillText(`${L('Day','Day')} ${state.day} · ♥ LoveLoop-free zone`, PW / 2, IH + 132);
  const data = c.toDataURL('image/jpeg', 0.84);
  const caption = `${opts.companion === 'solo' ? 'Amy' : 'Amy + ' + companionName(opts.companion)} · ${L(place[1], place[2])}`;
  savePhoto({img: data, caption, companion: opts.companion, place: opts.place, day: state.day, date: Date.now()});
  state.gallery.push({companion: opts.companion, place: opts.place, fit: outfitItems(state.outfit).map(x => x.name).join(', '), date: Date.now()});
  autosave();
  showPolaroid(data, caption);
}
function photos(){ try{ return JSON.parse(localStorage.getItem(PHOTO_KEY) || '[]'); }catch(e){ return []; } }
function savePhoto(p){
  let list = [p, ...photos()].slice(0, 12);
  while(list.length){ try{ localStorage.setItem(PHOTO_KEY, JSON.stringify(list)); return true; }catch(e){ list = list.slice(0, -1); } }
  return false;
}
// Captions are worked out when shown: photos store who's in them, so names follow the
// current language and Andrew's reveal state. (Older photos only stored the text.)
function photoCaption(p){
  if(p.companion) return captionFor(p.companion, p.place);
  let c = p.caption || L('Photo','写真');
  if(!andrewRevealed()) c = c.replace(/Andrew|アンドリュー/g, andrewName());
  return c;
}

function showPolaroid(data, caption){
  const ov = document.createElement('div'); ov.className = 'studio-ov';
  ov.innerHTML = `<div class="studio-pol"><img src="${data}" alt=""><div class="studio-pol-btns">
    <a class="btn primary" download="Amy ${caption.replace(/[^\w ]+/g, '').trim()}.jpg" href="${data}">⬇ ${L('Download','保存')}</a>
    <button class="btn" id="stRetake">📸 ${L('Another one','もう一枚')}</button></div>
    <p class="studio-note">${L('Saved to your gallery.','ギャラリーに保存しました。')}</p></div>`;
  document.querySelector('.studio').append(ov);
  ov.querySelector('#stRetake').onclick = () => ov.remove();
  ov.onclick = e => { if(e.target === ov) ov.remove(); };
}
function showGallery(){
  const list = photos();
  const ov = document.createElement('div'); ov.className = 'studio-ov';
  ov.innerHTML = `<div class="studio-gal"><h3>🖼 ${L('Gallery','ギャラリー')}</h3>${list.length ? `<div class="studio-grid">${list.map((p, i) => { const cap = esc(photoCaption(p)); const when = p.day != null ? `${L('Day','Day')} ${p.day}` : ''; return `<button data-i="${i}" aria-label="${cap}${when ? ' · ' + when : ''}"><img src="${p.img}" alt=""><span class="studio-cap">${cap}${when ? `<small>${when}</small>` : ''}</span></button>`; }).join('')}</div>` : `<p class="studio-note">${L('No photos yet. Strike a pose!','まだ写真がありません。ポーズを決めよう！')}</p>`}<button class="btn" id="stGalClose">${L('Close','閉じる')}</button></div>`;
  document.querySelector('.studio').append(ov);
  ov.querySelector('#stGalClose').onclick = () => ov.remove();
  ov.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { ov.remove(); showPolaroid(list[+b.dataset.i].img, photoCaption(list[+b.dataset.i])); });
}

// ---------- original polaroid studio (no WebGL) ----------
function showClassicStudio(){
  const layer = document.getElementById('screenLayer');
  layer.innerHTML = `<div class="center-screen"><section class="panel"><h2>${L('Date Fit Studio','デートコーデスタジオ')}</h2><p class="subtitle">${L('Choose who’s in the photo.','誰と撮るか選んでね。')}</p><div id="photoChoices" class="choice-grid"></div><div id="photoStage" style="margin-top:16px"></div><div id="photoActions" class="choice-grid"></div></section></div>`;
  const choices = document.getElementById('photoChoices');
  companions().forEach(c => choices.append(button(c === 'solo' ? L('Solo Amy','エイミーだけ') : companionName(c), () => classicPhoto(c), 'primary')));
  const actions = document.getElementById('photoActions');
  actions.append(button(L('Back to Closet','クローゼットへ戻る'), routes.showCloset || (() => {})));
  actions.append(button(L('Back to Map','マップへ戻る'), routes.showMap || (() => {})));
}
function classicPhoto(companion){
  playCameraFlash();
  const stage = document.getElementById('photoStage');
  stage.innerHTML = `<div class="polaroid"><div class="polaroid-frame" id="polaroidFrame" style="height:340px;display:flex;align-items:flex-end;justify-content:center;overflow:hidden;background:linear-gradient(180deg,#ffe3f1,#ffc2dd)"></div><p style="margin:10px 0 0"><b>Amy${companion === 'solo' ? '' : ' + ' + companionName(companion)}</b></p></div>`;
  const frame = document.getElementById('polaroidFrame');
  const people = [['assets/sprites/clean/fullbody/amy.png', 'Amy']];
  if(companion !== 'solo') people.push([companionArt(companion), companionName(companion)]);
  people.forEach(([src, alt]) => { const img = imageWithFallback([src], alt); img.style.cssText = 'height:100%;width:auto;max-width:48%;object-fit:contain;object-position:bottom'; frame.append(img); });
  state.gallery.push({companion, date: Date.now()});
}

// What 3D Amy is actually wearing vs. the closet (honest, so a missing piece never looks like a bug)
function amy3dNote(){
  initializeWardrobe(state);
  const miss = missing3d(state.outfit);
  const hairMissing = miss.some(i => i.category === 'hair');
  const others = miss.filter(i => i.category !== 'hair').length;
  if(!miss.length) return L('3D Amy is wearing your whole look.', '3Dエイミーは今のコーデを全部着てる。');
  const parts = [];
  if(hairMissing) parts.push(L('your hairstyle isn’t built in 3D yet, so she keeps her afro', '今の髪型はまだ3D未対応なので、アフロのまま'));
  if(others) parts.push(L(`${others} piece${others === 1 ? '' : 's'} of your look aren’t built in 3D yet, so she shows her base outfit there`, `コーデのうち${others}点はまだ3D未対応なので、その部分はベースの服`));
  return L('3D Amy wears closet pieces as they’re built in 3D. Right now ', '3Dエイミーは3D化されたクローゼットの服を着られる。今は') + parts.join(L('; ', '。')) + L('. “Wear my outfit” shows your exact look.', '。「今のコーデで」なら今のコーデそのまま。');
}
