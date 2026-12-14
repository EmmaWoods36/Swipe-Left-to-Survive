// 3D Amy for the Closet and the Heart & Hem fitting room (Dec 13 UAT: "the doll still looks like the wrong one").
// The wardrobe is all 3D pieces now, so the preview is the same 3D Amy the Date Fit Studio uses: regular Amy, or
// the dress-up base with the pieces put on (data/closet3d.js decides which). She idles and sways gently; drag to
// turn her yourself. If WebGL isn't available or her model can't load, the 2D paper doll is shown instead.
import * as THREE from '../vendor/three.module.min.js';
import {createModelFighter, loadGLB} from '../battle/models3d.js';
import {studioModelFor} from '../../data/characterModels.js';
import {partsForOutfit, dressedEntry} from '../../data/closet3d.js';
import {drawnHeightCm, heightCm} from '../../data/characterHeights.js';
import {renderPaperDoll} from './paperDoll.js';
import {tx} from '../localization.js';

const UNITS = 1.9 / 1.73;          // same scale as the Date Fit Studio
// In front of the mirror she stands still. Her standing animation is a ten-second fidget made for fights and scenes:
// one second in she has dropped her head 40 degrees, so her afro hides her face (Amber, Dec 13: "different hairstyle..."),
// and later she swings a leg out, which pushes every skirt out of shape. Here she keeps to its first instant, where she
// faces you with her arms clear of her sides, and the slow turn shows the outfit.
const CALM_SPAN = 0.3;             // seconds of the idle she stays within (her head moves under 2 degrees in it)
function calm(m, t){
  const a = m.current; if(!a || m.currentName !== 'idle') return;
  a.timeScale = 0; a.time = CALM_SPAN * 0.5 * (1 - Math.cos(t * 1.4));
}
let V = null;                      // the live viewer: {stage, renderer, scene, camera, amy, raf, token, ...}
let noGL = false;

function outfitKey(outfit){
  try{ return JSON.stringify(outfit, (k, v) => (v && typeof v === 'object' && v.id && !Array.isArray(v)) ? v.id : v); }
  catch(e){ return String(Math.random()); }
}

function stop(){
  if(!V) return;
  cancelAnimationFrame(V.raf);
  if(V.ro) V.ro.disconnect();
  if(V.amy) V.amy.dispose();
  V.renderer.dispose();
  V.renderer.domElement.remove();
  V = null;
}

function mount(stage){
  let renderer;
  try{ renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
  catch(e){ noGL = true; return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'doll3d-canvas';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 50);
  scene.add(new THREE.HemisphereLight(0xfff0f7, 0x3a2040, 2.4));
  const key = new THREE.DirectionalLight(0xffffff, 3.0); key.position.set(1.5, 3, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xd9a8ff, 1.1); rim.position.set(-2, 3, -3); scene.add(rim);
  // a soft contact shadow under her feet
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; scene.add(shadow);
  const v = {stage, renderer, scene, camera, amy: null, raf: 0, token: null, key: null, yaw: 0.25, drag: null, idle: 0};
  stage.prepend(renderer.domElement);
  const resize = () => {
    const b = stage.getBoundingClientRect(); if(!b.width || !b.height) return;
    renderer.setSize(b.width, b.height, false);
    renderer.domElement.style.width = b.width + 'px'; renderer.domElement.style.height = b.height + 'px';
    camera.aspect = b.width / b.height; camera.updateProjectionMatrix();
  };
  v.ro = new ResizeObserver(resize); v.ro.observe(stage); resize();
  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => { v.drag = {x: e.clientX, yaw: v.yaw}; v.idle = 0; el.setPointerCapture?.(e.pointerId); });
  el.addEventListener('pointermove', e => { if(v.drag) v.yaw = v.drag.yaw + (e.clientX - v.drag.x) * 0.01; });
  el.addEventListener('pointerup', () => { v.drag = null; v.idle = 0; });
  const clock = new THREE.Clock();
  const loop = () => {
    if(V !== v) return;
    if(!document.body.contains(stage)) return stop();      // left the closet some other way
    v.raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    if(!v.drag){                     // once you let go she eases back to facing you, then sways gently side to side
      v.idle += dt; v.t = (v.t || 0) + dt;
      const home = 0.25 + Math.sin(v.t * 0.45) * 0.55, k = Math.min(1, dt * (v.idle > 1.5 ? 1.5 : 0));
      v.yaw += (home - v.yaw) * k;
    }
    if(v.amy){
      v.calmT = (v.calmT || 0) + dt; calm(v.amy.model, v.calmT);
      v.amy.model.update(dt);
      v.amy.model.yawGroup.rotation.y = v.yaw;
      const H = v.amy.h, vTan = Math.tan(camera.fov * Math.PI / 360);
      const dist = Math.max(H * 1.1 / 2 / vTan, 0.75 / (vTan * camera.aspect));
      camera.position.set(0, H * 0.52, dist); camera.lookAt(0, H * 0.5, 0);
    }
    renderer.render(scene, camera);
  };
  v.start = loop;                  // started once V points at this viewer (the loop stops itself otherwise)
  return v;
}

function loading(stage, on){
  let n = stage.querySelector('.doll3d-loading');
  if(on && !n){ n = document.createElement('div'); n.className = 'doll3d-loading'; n.textContent = tx('Getting dressed…', '着替え中…'); stage.append(n); }
  if(!on && n) n.remove();
}

function fallback2d(stage, outfit){
  stop();
  stage.querySelectorAll('.doll3d-canvas,.doll3d-loading').forEach(n => n.remove());
  renderPaperDoll(stage, outfit);
}

// Show Amy in this outfit. Safe to call on every change: an unchanged outfit does nothing, and a newer call
// always wins over a model that is still loading.
export function renderDoll3d(stage, outfit){
  if(!stage) return;
  const entry = noGL ? null : dressedEntry(studioModelFor('amy'), outfit);
  if(!entry) return fallback2d(stage, outfit);
  if(V && V.stage !== stage) stop();
  if(!V){ stage.innerHTML = ''; V = mount(stage); if(!V) return fallback2d(stage, outfit); V.start(); }
  const v = V, k = outfitKey(outfit) + '|' + (entry.glb || '');
  if(v.key === k) return;
  v.key = k; const token = v.token = {};
  loading(stage, true);
  createModelFighter(entry, {heightUnits: drawnHeightCm('amy') / 100 * UNITS, bodyUnits: heightCm('amy') / 100 * UNITS, side: 'amy'}).then(m => {
    if(V !== v || v.token !== token){ m.dispose(); return; }
    const show = () => {
      if(V !== v || v.token !== token){ m.dispose(); return; }
      if(v.amy){ v.scene.remove(v.amy.model.group); v.amy.dispose(); }
      v.amy = {model: m, h: m.heightUnits, dispose: () => m.dispose()};
      v.scene.add(m.group); loading(stage, false);
    };
    if(!entry.parts) return show();
    // pieces (her hair at least: the dress-up base is bald) go on before she is shown
    const parts = partsForOutfit(outfit, {hairBaked: !!entry.hairBaked});
    Promise.allSettled(parts.map(({slot, part}) => loadGLB(part.glb).then(g => m.equipPart(slot, g, part))))
      .then(res => {
        if(res.some((r, i) => r.status === 'rejected' && parts[i].slot === 'hair')){ m.dispose(); return fallback2d(stage, outfit); }
        show();
      });
  }).catch(err => { console.warn('3D closet doll failed', err); if(V === v && v.token === token) fallback2d(stage, outfit); });
}

// QA: what the viewer is showing right now
export function dollDebug(){ return V && {amy: !!V.amy, h: V.amy && V.amy.h, canvas: [V.renderer.domElement.width, V.renderer.domElement.height], cam: V.camera.position.toArray().map(x => +x.toFixed(2)), aspect: +V.camera.aspect.toFixed(2), loading: !!V.stage.querySelector('.doll3d-loading')}; }
