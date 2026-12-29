// 2.5D battle stage: the room becomes a real 3D space (camera moves, lights, depth, particles)
// while Amy and her opponent stay as the game's 2D art, standing in that space.
// Falls back silently to the flat DOM battle if WebGL is unavailable.
import * as THREE from '../vendor/three.module.min.js';

let S = null; // active stage

import {heightCm, drawnHeightCm} from '../../data/characterHeights.js';
import {QUALITY, createModelFighter, actionFromArt} from './models3d.js';
import {modelFor} from '../../data/characterModels.js';
import {partsForOutfit, dressedEntry} from '../../data/closet3d.js';
import {loadGLB} from './models3d.js';
import {playMoveVisual, attachAmbient} from './vfx3d.js';
import {moveVisualFor, ambientFor, supportVisualFor} from '../../data/moveVisuals.js';
import {motionReduced} from '../settings.js';

// One real-world scale for everyone: world units per metre (Amy, 1.63 m, stands 1.9 units tall).
const UNITS = 1.9 / 1.73;   // Amy's drawing (163 cm + hair) stays 1.9 units tall, as before
const FIGURE_H = 1.9;                // Amy's height in world units
const AMY_X = -1.55, ENEMY_X = 1.55;

// Where the figure actually is inside an image (art has different padding):
// top and bottom of the visible pixels, as fractions of the image height.
const figCache = new Map();
export function measureFigure(img){
  const key = img.src || img.currentSrc;
  if(figCache.has(key)) return figCache.get(key);
  let res = {top: 0.03, bottom: 0.985};
  try{
    const H = 200, W = Math.max(1, Math.round(H * img.width / img.height));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0, W, H);
    const a = g.getImageData(0, 0, W, H).data;
    const rowHas = y => { let n = 0; for(let x = 0; x < W; x++) if(a[(y * W + x) * 4 + 3] > 60 && ++n > 1) return true; return false; };
    let top = 0, bottom = H - 1;
    while(top < H && !rowHas(top)) top++;
    while(bottom > top && !rowHas(bottom)) bottom--;
    if(bottom > top) res = {top: top / H, bottom: (bottom + 1) / H};
  }catch(e){}
  figCache.set(key, res);
  return res;
}

const loader = new THREE.TextureLoader();
const texCache = new Map();
function tex(url){
  if(!texCache.has(url)){
    const t = loader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = QUALITY.anisotropy;
    // (edge colors are padded outward in the files, so filtering never pulls in a halo)
    texCache.set(url, t);
  }
  return texCache.get(url);
}

function beamTexture(){
  const c = document.createElement('canvas'); c.width = 128; c.height = 512;
  const g = c.getContext('2d');
  const h = g.createLinearGradient(0, 0, 128, 0);
  h.addColorStop(0, 'rgba(255,150,220,0)'); h.addColorStop(0.35, 'rgba(255,170,230,0.55)');
  h.addColorStop(0.5, 'rgba(255,245,255,1)'); h.addColorStop(0.65, 'rgba(255,170,230,0.55)'); h.addColorStop(1, 'rgba(255,150,220,0)');
  g.fillStyle = h; g.fillRect(0, 0, 128, 512);
  g.globalCompositeOperation = 'destination-in';
  const v = g.createLinearGradient(0, 0, 0, 512);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.25, 'rgba(0,0,0,1)'); v.addColorStop(0.92, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = v; g.fillRect(0, 0, 128, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function radialTexture(inner, outer, size=256){
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
  grd.addColorStop(0, inner); grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function heartTexture(){
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(32, 54);
  g.bezierCurveTo(4, 34, 8, 8, 32, 20); g.bezierCurveTo(56, 8, 60, 34, 32, 54); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Dizzy star (Amber, Dec 14): a fat cartoon star, yellow with a dark outline so it reads on any room
let _starTex = null;
function starTexture(){
  if(_starTex) return _starTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const star = (R, r) => { g.beginPath(); for(let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; g.lineTo(64 + Math.cos(a) * q, 66 + Math.sin(a) * q); } g.closePath(); };
  g.lineJoin = 'round';
  star(50, 24); g.lineWidth = 14; g.strokeStyle = '#3a1d00'; g.stroke();
  const fill = g.createLinearGradient(0, 16, 0, 116); fill.addColorStop(0, '#fff6a8'); fill.addColorStop(0.5, '#ffd93b'); fill.addColorStop(1, '#ff9d2e');
  g.fillStyle = fill; g.fill();
  g.lineWidth = 3; g.strokeStyle = '#fffbe0'; star(40, 19); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(50, 50, 7, 4, -0.6, 0, Math.PI * 2); g.fill();
  _starTex = new THREE.CanvasTexture(c); _starTex.colorSpace = THREE.SRGBColorSpace; return _starTex;
}
// The swirl the stars ride on (Amber, Dec 14: "the stars need swirly effects"): one comet tail
// behind each star, drawn round a circle. Laid flat over the head and spun with the stars.
// SWIRL_R: where the circle sits on the square, as a share of half its width.
const SWIRL_R = 0.86;
let _swirlTex = null;
function swirlTexture(n){
  if(_swirlTex) return _swirlTex;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), R = S / 2 * SWIRL_R, TAIL = Math.PI * 2 / n * 0.86, STEPS = 40;
  g.lineCap = 'round';
  for(let i = 0; i < n; i++){
    const head = i * Math.PI * 2 / n;
    for(const [col, wide] of [['58,29,0', 2.6], ['255,246,170', 1]]){            // dark edge, then the light streak
      for(let j = STEPS; j >= 1; j--){
        const q = j / STEPS, a0 = head - TAIL * q, a1 = head - TAIL * (q - 1 / STEPS);   // q 1 = tail's end, 0 = at the star
        const r0 = R * (1 - 0.1 * q), r1 = R * (1 - 0.1 * (q - 1 / STEPS));       // the tail curls inward: a swirl, not a ring
        g.strokeStyle = `rgba(${col},${(1 - q) * (wide > 1 ? 0.5 : 0.95)})`;
        g.lineWidth = (3 + 17 * (1 - q)) * (wide > 1 ? 1.45 : 1);
        g.beginPath(); g.moveTo(S / 2 + Math.cos(a0) * r0, S / 2 - Math.sin(a0) * r0); g.lineTo(S / 2 + Math.cos(a1) * r1, S / 2 - Math.sin(a1) * r1); g.stroke();
      }
    }
  }
  _swirlTex = new THREE.CanvasTexture(c); _swirlTex.colorSpace = THREE.SRGBColorSpace; return _swirlTex;
}
// ...and the little cartoon spiral that spins in the middle of the ring
let _spiralTex = null;
function spiralTexture(){
  if(_spiralTex) return _spiralTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const path = () => { g.beginPath(); for(let i = 0; i <= 140; i++){ const a = i / 140 * Math.PI * 5, r = 4 + 46 * i / 140; const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } };
  g.lineCap = g.lineJoin = 'round';
  path(); g.lineWidth = 15; g.strokeStyle = '#3a1d00'; g.stroke();
  path(); g.lineWidth = 7.5; g.strokeStyle = '#fff6c8'; g.stroke();
  _spiralTex = new THREE.CanvasTexture(c); _spiralTex.colorSpace = THREE.SRGBColorSpace; return _spiralTex;
}

// Versus alternate colors on a 2D card, without touching the art file: clothing hues
// rotate, while skin tones (browns / tans / peaches, any depth), hair blacks and
// greys stay exactly as drawn.
function hueCard(mat, angle){
  mat.onBeforeCompile = sh => {
    sh.uniforms.uHue = {value: angle};
    sh.fragmentShader = `uniform float uHue;
vec3 hueShift(vec3 c, float a){ const vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
vec3 rgb2hsv(vec3 c){ vec4 K = vec4(0., -1./3., 2./3., -1.); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g)); vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y) / (6. * d + 1e-10)), d / (q.x + 1e-10), q.x); }
` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 { vec3 hsv = rgb2hsv(diffuseColor.rgb); float dh = abs(hsv.x - 0.075); dh = min(dh, 1.0 - dh);
   float w = smoothstep(0.065, 0.11, dh) * smoothstep(0.12, 0.28, hsv.y) * smoothstep(0.06, 0.16, hsv.z);
   diffuseColor.rgb = mix(diffuseColor.rgb, hueShift(diffuseColor.rgb, uHue), w); }`);
  };
  mat.customProgramCacheKey = () => 'hue' + angle;
  mat.needsUpdate = true;
}

function currentSrc(el){ const img = el && el.querySelector('img'); return img ? img.currentSrc || img.src : null; }

function makeFighter(scene, side, color){
  const group = new THREE.Group();
  group.position.set(side === 'amy' ? AMY_X : ENEMY_X, 0, 0);
  scene.add(group);
  // contact shadow + colored floor glow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.85),   // soft contact shadow that plants them on the painted floor
    new THREE.MeshBasicMaterial({map: radialTexture('rgba(0,0,0,0.85)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; group.add(shadow);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.0),
    new THREE.MeshBasicMaterial({map: radialTexture(color, 'rgba(0,0,0,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; group.add(glow);
  // the character card
  const mat = new THREE.MeshBasicMaterial({transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, color: 0xffffff, fog: false});   // characters stay crisp and bright; only the room gets depth fog   // no hard alpha cutoff (it made edges jagged)
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat);
  card.renderOrder = 2;
  group.add(card);
  // rim light: same art, tinted and slightly larger, behind the card
  const rimMat = new THREE.MeshBasicMaterial({transparent: true, opacity: 0.0, depthWrite: false, color: new THREE.Color(color), blending: THREE.AdditiveBlending});
  const rim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), rimMat);
  rim.position.z = -0.02; rim.renderOrder = 1;
  group.add(rim);
  const light = new THREE.PointLight(new THREE.Color(color), 6, 4.5, 1.6);
  light.position.set(0, 1.2, 0.8); group.add(light);
  return {group, card, rim, glow, light, shadow, src: null, pending: null, side, baseX: group.position.x, lunge: 0, flash: 0, knock: 0};
}

function fitCard(f, url){
  const t = tex(url);
  const img = t.image;
  if(!img || !img.width){ f.pending = url; return; }
  f.pending = null;
  const fig = measureFigure(img);
  const goddess = url.includes('goddess');
  const ghost = /\/ghost\./.test(url);   // ghosted: a small floaty ghost stands in for the fighter
  // Poses drawn on the same canvas as the character's standing art keep its scale,
  // so a crouch is shorter and a high kick taller. Other art is fitted to the height.
  let wpp;
  if(f.ref && !goddess && !ghost && f.ref.w === img.width && f.ref.h === img.height) wpp = f.ref.wpp;
  else{
    const metres = goddess ? drawnHeightCm('goddess_amy') / 100 : ghost ? Math.min(1.1, f.heightM * .6) : f.heightM;
    wpp = metres * UNITS / Math.max(0.2, (fig.bottom - fig.top) * img.height);
    if(!f.ref && !goddess && !ghost) f.ref = {w: img.width, h: img.height, wpp};
  }
  const h = img.height * wpp, w = img.width * wpp;
  if(goddess && f.card.userData.h && !f.grown){ f.sizeK = Math.min(1, (f.card.userData.h * 0.9) / h); f.grown = true; f.baseX = AMY_X - 0.45; }   // she grows into it
  for(const m of [f.card, f.rim]){ m.material.map = t; m.material.needsUpdate = true; }
  f.card.userData.w = w; f.card.userData.h = h;
  const feet = -(1 - fig.bottom) * h + (ghost ? 0.35 * UNITS : 0);   // lowest visible pixel on the floor (a ghost hovers)
  f.feet = feet; f.card.position.y = feet; f.rim.position.y = feet;
  f.topY = feet + (1 - fig.top) * h;   // the highest visible pixel of the drawing (poses are drawn with empty space above)
}

// Where each painting's floor meets its back wall, as a fraction of the picture's height
// (measured at the center). Outdoors the ground runs to the horizon.
const FLOOR_LINE = [
  [/villain_apartment_day/, .50],
  [/beach(?!side)/, .41], [/park/, .52], [/office/, .49], [/library/, .60], [/mall|luxury/, .62], [/spa/, .52],
  [/food_court/, .52], [/restaurant/, .55], [/bar/, .55], [/beachside_cafe/, .57], [/bedroom|glitch/, .56],
  [/closet/, .60], [/boutique|fitting/, .60], [/parking/, .60], [/dream|pattern|cloud/, .55], [/apartment/, .57]
];
const floorLineFor = url => (FLOOR_LINE.find(([re]) => re.test(url || '')) || [0, .57])[1];
// Some paintings have furniture right where a fighter stands (Amy's own apartment has the coffee
// table under her feet). Slide those paintings sideways, as a fraction of the visible width
// (negative shows more of the left side, so the scenery moves right).
const PAN = [[/apartment_night|bg_apartment_night/, -0.16]];
const panFor = url => (PAN.find(([re]) => re.test(url || '')) || [0, 0])[1];
// ...and crop the bottom off (show at most this much of the painting's height) so foreground
// furniture at the bottom edge isn't under the fighters' feet
const CROP = [[/apartment_night|bg_apartment_night/, 0.8]];
// On phones the fight moves over to the open floor instead: the middle of the screen sits this far across the painting.
const PHONE_CENTER = [[/(\/|bg_)apartment_(night|sunset|day)/, 0.67]];
const phoneCenterFor = url => (PHONE_CENTER.find(([re]) => re.test(url || '')) || [0, null])[1];
const cropFor = url => (CROP.find(([re]) => re.test(url || '')) || [0, 1])[1];

const SET_VERT = `varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SET_FRAG = `uniform sampler2D map; uniform mat4 projVP; uniform vec4 uvMap; uniform vec3 tint; varying vec3 vW;
void main(){
  vec4 p = projVP * vec4(vW, 1.0);
  vec2 q = p.xy / p.w * 0.5 + 0.5;
  vec2 uv = q * uvMap.xz + uvMap.yw;
  // past the painting's edges (only reachable when the camera swings wide) fade to dark
  float e = smoothstep(-0.02, 0.03, uv.x) * smoothstep(1.02, 0.97, uv.x) * smoothstep(-0.02, 0.03, uv.y) * smoothstep(1.02, 0.97, uv.y);
  vec3 c = texture2D(map, clamp(uv, 0.002, 0.998)).rgb * tint * mix(0.25, 1.0, e);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
function makeSet(map, url, heavy){
  const mat = new THREE.ShaderMaterial({
    uniforms: {map: {value: map}, projVP: {value: new THREE.Matrix4()}, uvMap: {value: new THREE.Vector4(1, 0, 1, 0)},
      tint: {value: new THREE.Color(heavy ? 0xeee6f0 : 0xd2c6cf)}},   // a touch darker than the art, so the fighters pop
    vertexShader: SET_VERT, fragmentShader: SET_FRAG
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); floor.rotation.x = -Math.PI / 2;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  const proj = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 100);
  const line = floorLineFor(url), pan = panFor(url), crop = cropFor(url);
  const _p = new THREE.Vector3(), _d = new THREE.Vector3();
  // Called whenever the camera's resting pose changes (resize, portrait/landscape)
  function aim(camera, base, look, phone = false){
    proj.fov = camera.fov; proj.aspect = camera.aspect; proj.updateProjectionMatrix();
    proj.position.set(0, base.y, base.z); proj.lookAt(look.x, look.y, look.z); proj.updateMatrixWorld();
    mat.uniforms.projVP.value.multiplyMatrices(proj.projectionMatrix, proj.matrixWorldInverse);
    const img = map.image, ia = img && img.width ? img.width / img.height : 16 / 9;
    const k = camera.aspect / ia;
    // Fit the painting by where the fighters stand, not just "fill the screen": its floor line
    // should sit a little above their feet, so there's always floor in front of the wall behind
    // them (on tall phone screens plain fill-the-screen zooms into the wall). The top stays
    // anchored; the painting must still cover the width; nothing empty may show above the feet.
    _p.set(0, 0, 0).project(proj);
    const qFeet = _p.y * 0.5 + 0.5, vLine = 1 - line, TOP = 0.985;     // TOP: a hair of overscan for camera sway
    let a = (TOP - vLine) / Math.max(0.05, 1 - (qFeet + 0.11));
    a = Math.min(a, 0.96 / k, 1 / Math.max(0.2, 1 - qFeet + 0.03));
    const center = phone ? phoneCenterFor(url) : null;
    a = Math.max(0.55, Math.min(a, center == null ? crop : 1));
    if(center != null) a = Math.min(a, 0.66 / k);   // close enough that both fighters fit on the open floor
    let v0 = TOP - a, panNow = center == null ? pan : (center - 0.5) / (a * k);
    // where one of the limits above won, their feet could land up on the painted wall: slide the painting up until they're on its floor
    if(phone) v0 = Math.max(0, Math.min(v0, vLine - 0.16 * a - qFeet * a));   // v0: the height of the painting that sits at the bottom of the screen
    const fit = window.SLTS_POLISH && window.SLTS_POLISH.fit({url, qFeet, k, a, v0, pan});   // test look (?polish=1): js/polish/polish.js
    if(fit){ a = fit.a; v0 = fit.v0; panNow = fit.pan; }
    const sx = a * k;
    const ox = Math.max(0, Math.min(1 - sx, 0.5 - 0.5 * sx + panNow * sx));   // never past the painting's edge
    mat.uniforms.uvMap.value.set(sx, ox, a, v0);
    // where the painting's floor line lands on screen, then on the ground: the wall stands there
    const qy = (vLine - v0) / a;
    _p.set(0, qy * 2 - 1, 0.5).unproject(proj); _d.copy(_p).sub(proj.position).normalize();
    let seam = -45;
    if(_d.y < -0.004) seam = proj.position.z + _d.z * (-proj.position.y / _d.y);
    seam = Math.max(-45, Math.min(-2.2, seam));   // always behind the fighters
    const near = base.z + 6, len = near - seam;
    floor.scale.set(160, len, 1); floor.position.set(0, 0, seam + len / 2);
    wall.scale.set(220, 120, 1); wall.position.set(0, 60, seam);
  }
  return {floor, wall, aim, mat};
}

export function mountStage3D({stage, bgUrl, amyEl, enemyEl, enemyColor='#ff4060', amyHeight=1.63, enemyHeight=1.75, heavy=false, amyHeavy=false, amyFlip=false, enemyFlip=false, amyId='amy', enemyId=null, amyPalette=0, enemyPalette=0, amyOutfit=null}){
  const tallest = Math.max(amyHeight, enemyHeight) * UNITS;   // world units
  const giantL = amyHeight > 2.1, giantR = enemyHeight > 2.1;   // a boss can be on either side (Versus)
  const giant = giantL || giantR;
  const shiftL = giantL ? (amyHeight - 1.75) * 0.32 : 0, shiftR = giantR ? (enemyHeight - 1.75) * 0.32 : 0;
  disposeStage3D();
  if(window.SLTS_POLISH) bgUrl = window.SLTS_POLISH.room(bgUrl) || bgUrl;   // test look (?polish=1): js/polish/polish.js
  let renderer;
  try{
    renderer = new THREE.WebGLRenderer({antialias: QUALITY.antialias, alpha: false, powerPreference: 'high-performance'});
  }catch(e){ return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY.pixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.className = 'stage3d-canvas';
  stage.insertBefore(canvas, stage.querySelector('#screenLayer'));
  document.body.classList.add('stage3d');

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x12061c, 0.055);
  scene.background = new THREE.Color(0x0c0412);
  const camera = new THREE.PerspectiveCamera(38, 16/9, 0.1, 80);

  // The set. The background painting is projected from the camera onto a real floor and back
  // wall, split where the painting's own floor meets its wall. From the normal view it looks
  // exactly like the painting, but the fighters stand ON the painted floor, their shadows land
  // on it, and every camera move (pans, zooms, close-ups) shows the room's depth.
  const bgTex = tex(bgUrl);
  const set = makeSet(bgTex, bgUrl, heavy);
  scene.add(set.floor, set.wall);

  scene.add(new THREE.AmbientLight(0xffd9ef, 0.55));
  const key = new THREE.DirectionalLight(0xffc7e6, 1.4); key.position.set(-3, 6, 5); scene.add(key);
  const fill = new THREE.PointLight(0x8a5cff, 10, 14, 1.4); fill.position.set(0, 3.5, -3); scene.add(fill);

  // floating hearts / sparkles
  const N = QUALITY.particles;
  const pos = new Float32Array(N * 3), speed = new Float32Array(N);
  for(let i=0;i<N;i++){ pos[i*3]=(Math.random()-.5)*12; pos[i*3+1]=Math.random()*5; pos[i*3+2]=(Math.random()-.5)*8-1; speed[i]=0.12+Math.random()*0.25; }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({size: 0.11, map: heartTexture(), color: 0xff9ad5, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending}));
  scene.add(particles);

  const amy = makeFighter(scene, 'amy', '#ff7cc7');
  const enemy = makeFighter(scene, 'enemy', enemyColor);
  amy.heightM = amyHeight; enemy.heightM = enemyHeight;
  amy.charId = amyId; enemy.charId = enemyId;
  // 3D models: only for characters with an approved (or previewed) GLB. The 2D card
  // stays on screen until the model has loaded, and comes back if it fails.
  const stageToken = {};
  function attachModel(f, id, palette){
    let entry = modelFor(id); if(!entry) return;
    // Amy: regular Amy in her everyday outfit, or the dress-up base when she wears other 3D closet pieces
    if(f.side === 'amy') entry = dressedEntry(entry, amyOutfit);
    f.modelEntry = entry;
    // Amber (Dec 13): a character with a 3D model never shows as 2D on the battlefield, not even while the
    // model loads (the Pattern stood there as a flat figure, then turned 3D). It loads during the VS screen;
    // the 2D card only comes back if the model fails.
    f.card.visible = f.rim.visible = false; f.awaitingModel = true;
    const bodyCm = heightCm(id) || entry.proposedHeightCm || null;
    createModelFighter(entry, {heightUnits: f.heightM * UNITS, bodyUnits: bodyCm ? bodyCm / 100 * UNITS : null, side: f.side}).then(m => {
      if(!S || S.token !== stageToken){ m.dispose(); return; }
      f.group.add(m.group); m.setPalette(palette);
      f.model = m; f.card.visible = false; f.rim.visible = false; f.awaitingModel = false;
      addModelLights();
      if(window.SLTS_POLISH) window.SLTS_POLISH.model({THREE, scene, renderer, group: m.group, fighters: [amy, enemy], quality: QUALITY.tier});   // test look (?polish=1)
      const amb = ambientFor(id); if(amb) attachAmbient(fxCtx, f, amb);   // halos / chain rings stay separate from the body
      // 3D Amy wears the closet pieces that have 3D versions (the rest: her base outfit; her afro if her hair isn't built yet)
      if(entry.parts && f.side === 'amy') for(const {slot, part} of partsForOutfit(amyOutfit, {hairBaked: !!entry.hairBaked, clothesBaked: !!entry.clothesBaked}))
        loadGLB(part.glb).then(g => { if(f.model === m) m.equipPart(slot, g, part); }).catch(err => console.warn('closet part failed', part.glb, err));
    }).catch(err => { console.warn('3D model failed, keeping 2D art for', id, err); f.awaitingModel = false; if(S && S.token === stageToken){ f.card.visible = f.rim.visible = true; } });
  }
  // The ghosting move (a red flag leaves Amy on read): Amber's 3D ghost floats where they stood
  const GHOST_GLB = 'test/assets/3d/vfx/ghost.glb';
  loadGLB(GHOST_GLB).catch(() => {});   // ready before anyone ghosts (no 2D ghost first)
  function showGhost3d(f){
    loadGLB(GHOST_GLB).then(g => {
      if(!f.ghosted || f.ghost3d || !S) return;
      const o = g.scene.clone(true);
      const box = new THREE.Box3().setFromObject(o), hgt = box.max.y - box.min.y || 1;
      o.scale.setScalar(Math.min(1.1, f.heightM * 0.6) * UNITS / hgt);
      o.userData.baseY = 0.98 * UNITS;   // Amber tuned it by eye: 0.95 a touch low, 1.05 a touch high
      f.group.add(o); f.ghost3d = o; f.card.visible = f.rim.visible = false;
      addModelLights();
    }).catch(err => { console.warn('3D ghost failed, keeping the 2D one', err); if(f.ghosted && S){ f.card.visible = f.rim.visible = true; } });
  }
  // lit 3D surfaces need a character light rig (the 2D cards are unlit and don't use it)
  let modelLights = null;
  function addModelLights(){
    if(modelLights) return;
    modelLights = new THREE.Group();
    modelLights.add(new THREE.HemisphereLight(0xffe8f6, 0x2a1030, 1.5));
    const keyL = new THREE.DirectionalLight(0xfff1f7, 2.2); keyL.position.set(0.5, 3.5, 6); modelLights.add(keyL);
    const rimL = new THREE.DirectionalLight(0xc78bff, 1.4); rimL.position.set(0, 3, -4); modelLights.add(rimL);
    scene.add(modelLights);
  }
  attachModel(amy, amyId, amyPalette); attachModel(enemy, enemyId, enemyPalette);
  // alternate palette on the 2D art too (until a model with real palettes replaces it)
  for(const [f, p] of [[amy, amyPalette], [enemy, enemyPalette]]) if(p > 0) hueCard(f.card.material, p * 2.1);
  amy.flip = amyFlip; enemy.flip = enemyFlip;   // so both fighters face each other
  enemy.heavy = heavy; amy.heavy = amyHeavy;
  for(const [f, h] of [[enemy, enemyHeight], [amy, amyHeight]]) if(f.heavy){
    // a dark, slowly pulsing smoke behind the boss (normal blending, so it darkens the room)
    const smoke = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({map: radialTexture('rgba(20,0,25,0.85)', 'rgba(20,0,25,0)'), transparent: true, depthWrite: false}));
    smoke.position.set(0, h * UNITS * 0.5, -0.6); smoke.renderOrder = 0;
    smoke.scale.set(h * UNITS * 1.5, h * UNITS * 1.25, 1);
    f.group.add(smoke); f.smoke = smoke;
  }
  // big bosses stand further out, cast a bigger shadow and glow, and light up higher
  for(const [f, h, isGiant, x] of [[enemy, enemyHeight, giantR, ENEMY_X + shiftR], [amy, amyHeight, giantL, AMY_X - shiftL]]){
    if(!isGiant) continue;
    f.baseX = f.group.position.x = x;
    const k = h / 1.75;
    f.shadow.scale.set(k * 0.9, k * 0.9, 1); f.glow.scale.set(k, k, 1);
    f.light.position.y = 1.2 * k; f.light.distance = 4.5 * k;
  }

  // burst particles for hits
  const bursts = [];
  function burst(x, color){
    const n = 40, g = new THREE.BufferGeometry(), p = new Float32Array(n*3), v = [];
    for(let i=0;i<n;i++){ p[i*3]=x; p[i*3+1]=1.1; p[i*3+2]=0.3; v.push(new THREE.Vector3((Math.random()-.5)*4, Math.random()*3.2, (Math.random()-.2)*2.5)); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({size: 0.16, map: heartTexture(), color, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending}));
    scene.add(m); bursts.push({m, v, life: 0});
  }

  // independent move effects (props, arcs, ambient halos): each is a function run every frame until it returns false
  const fxList = [];
  const fxCtx = {scene, UNITS, burst: (x, c) => burst(x, c), cam: null, closeUp: (s, t) => closeUp(s, t), addFx: fn => fxList.push(fn), alive: () => !!S && S.token === stageToken, get reduced(){ return motionReduced(); }, fighters: null};
  const _look = new THREE.Vector3(), _head = new THREE.Vector3(), _cuPos = new THREE.Vector3();
  function headPos(f, out){
    if(f.model && !f.modelOff) return f.model.headWorld(out);
    f.group.getWorldPosition(out);
    const H = (f.card.userData.h || f.heightM * UNITS) * (f.sizeK ?? 1);
    out.y = (f.feet || 0) * (f.sizeK ?? 1) + H * 0.86;   // 2D art: roughly where the face is
    return out;
  }
  const cam = {cu: null, cuW: 0, base: new THREE.Vector3(0, 1.55, 7.4), look: new THREE.Vector3(0, 1.05, 0), offset: new THREE.Vector3(), lookOffset: new THREE.Vector3(), shake: 0, orbit: 0, orbitTarget: 0, zoom: 0, zoomTarget: 0, focusX: 0, focusTarget: 0};

  const storyBattle = stage.querySelector('.battle-layout:not(.versus)');
  let portrait = false, lastWidth = 0, lastHeight = 0;
  function resize(){
    const r = stage.getBoundingClientRect();
    if(r.width !== lastWidth || r.height !== lastHeight){
      renderer.setSize(r.width, r.height, false);
      canvas.style.width = r.width + 'px'; canvas.style.height = r.height + 'px';
      lastWidth = r.width; lastHeight = r.height;
    }
    camera.aspect = r.width / Math.max(1, r.height);
    // keep both fighters in frame on narrow screens: pull the camera back until x = ±2.35 fits
    portrait = camera.aspect < 1;
    camera.fov = camera.aspect < 1.2 ? 50 : 38;
    camera.updateProjectionMatrix();
    const halfTan = Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
    const vTan = Math.tan(camera.fov * Math.PI / 360);
    const reach = giant ? (ENEMY_X + Math.max(shiftL, shiftR) + tallest * 0.36) : 2.35;   // how far out the frame must reach
    cam.base.z = Math.max(portrait ? 7.4 : 6.5, (portrait ? Math.min(reach, 2.6) - 0.2 : reach) / halfTan);   // closer: bigger fighters
    if(giant && !portrait) cam.base.z = Math.max(cam.base.z, (tallest * 0.68) / vTan);         // fit the giant's height
    // on phones the action panel covers the bottom of the stage, so aim lower to lift the fighters up
    // giants: low camera looking up at them, so they loom
    cam.base.y = giant ? (portrait ? 0.7 : 0.9) : (portrait ? 1.0 : 1.55);
    cam.look.y = giant ? (portrait ? tallest * 0.22 : tallest * 0.44) : (portrait ? 0.05 : 1.05);
    // Below 361px the portrait HUD and commands can cover the arena. Keep the
    // fighters in the visible band without changing the battle controls.
    // Sideways phones too (playtest, Dec 24: the buttons hid everyone's legs).
    const lowScreen = !portrait && r.height < 480;
    if((portrait && r.width <= 360 && storyBattle) || lowScreen){
      const bars = stage.querySelector('.battle-bars'), actions = stage.querySelector('.battle-actions');
      if(bars && actions){
        const top = Math.max(8, bars.getBoundingClientRect().bottom - r.top + 10);
        const bottom = Math.min(r.height - 8, actions.getBoundingClientRect().top - r.top - (lowScreen ? 8 : 25));
        if(bottom - top >= 64){
          const z0 = cam.base.z, y0 = cam.base.y, aim = Math.atan2(cam.look.y - y0, z0);
          const topRay = Math.atan((1 - 2 * top / r.height) * vTan);
          const bottomRay = Math.atan((1 - 2 * bottom / r.height) * vTan);
          const minAim = z => Math.atan2(tallest + 0.12 - y0, z - 0.35) - topRay;
          const maxAim = z => Math.atan2(-y0, z - 0.55) - bottomRay;
          let z = z0;
          while(minAim(z) > maxAim(z) && z < 16) z += 0.2;
          if(minAim(z) <= maxAim(z)){
            cam.base.z = z;
            cam.look.y = y0 + z * Math.tan(Math.max(minAim(z), Math.min(maxAim(z), aim)));
          }
        }
      }
    }
    if(window.SLTS_POLISH) window.SLTS_POLISH.frame({cam, camera, portrait, giant, tallest, reach, units: UNITS, stage, redo: resize});   // test look (?polish=1): js/polish/polish.js
    set.aim(camera, cam.base, cam.look, portrait || lastHeight < 480);   // re-project the set from the new resting camera
  }
  resize();
  const ro = new ResizeObserver(resize); ro.observe(stage);
  if(storyBattle){
    for(const selector of ['.battle-bars', '.battle-actions']){
      const node = stage.querySelector(selector);
      if(node) ro.observe(node);
    }
  }


  // Dizzy (Amber, Dec 14): when a fighter is nearly out (6 HP or less), stars swirl round their
  // head and they sway on their feet. setDizzy(side, on) is called whenever the bars are redrawn;
  // it eases in and out. The ring: five stars, a comet-tail swirl they ride on, and two little
  // spirals going the other way inside it.
  const DIZZY_STARS = 5, RING_DEPTH = 0.16, RING_DROP = 0.085, RING_TILT = Math.asin(RING_DROP / RING_DEPTH), _dz = new THREE.Vector3();
  function dizzyStars(f){
    if(f.dz) return f.dz;
    const g = new THREE.Group(), stars = [], spirals = [];
    const flat = o => ({transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, ...o});
    const swirl = new THREE.Mesh(new THREE.PlaneGeometry(2 / SWIRL_R, 2 / SWIRL_R), new THREE.MeshBasicMaterial(flat({map: swirlTexture(DIZZY_STARS), side: THREE.DoubleSide})));
    swirl.renderOrder = 5; g.add(swirl);
    for(let i = 0; i < 2; i++){
      const sp = new THREE.Sprite(new THREE.SpriteMaterial(flat({map: spiralTexture()})));
      sp.renderOrder = 6; g.add(sp); spirals.push(sp);
    }
    for(let i = 0; i < DIZZY_STARS; i++){
      const sp = new THREE.Sprite(new THREE.SpriteMaterial(flat({map: starTexture()})));
      sp.renderOrder = 6; g.add(sp); stars.push(sp);
    }
    scene.add(g);
    return (f.dz = {g, stars, swirl, spirals});
  }
  // how far the fighter leans this instant (radians): two sways of different speeds, so it never
  // settles into a tidy rock. Eased by dizzyK; none while they are a ghost or going down.
  function dizzyStep(f, dt, t){
    const is3d = f.model && !f.modelOff, K = f.sizeK ?? 1;
    // how far the top of the hair is above the head point, measured once while they stand at the start
    if(is3d && f.dzRest === undefined){ f.model.headWorld(_dz); f.dzRest = (_dz.y - f.group.position.y) / K; }
    const ghost = f.ghosted || /\/ghost\./.test(f.src || '');   // the little ghost that stands in for them
    const want = f.dizzy && !f.fade && !ghost ? 1 : 0;
    f.dizzyK = (f.dizzyK || 0) + (want - (f.dizzyK || 0)) * Math.min(1, dt * 3.5);
    const k = f.dizzyK, ph = f.side === 'amy' ? 0 : 2.1;
    if(k < 0.01){ if(f.dz) f.dz.g.visible = false; return 0; }
    const still = motionReduced();
    const lean = still ? 0 : k * (Math.sin(t * 2.7 + ph) * 0.055 + Math.sin(t * 4.9 + ph * 2) * 0.016);
    // The two bosses stagger but get no stars: their heads sit up under the life bars, where a
    // ring would be hidden, and cartoon stars fight the spooky look Amber asked for.
    if(f.heavy){ if(f.dz) f.dz.g.visible = false; return lean * 0.6; }
    const dz = dizzyStars(f); dz.g.visible = true;
    headPos(f, _dz);
    const u = (f.heightM || 1.7) / 1.7 * UNITS * K;                            // this fighter's own scale
    // the ring sits just above the hair, however tall the hair is (Amy's afro, a hat). A model: its
    // head point plus the hair above it. A drawing: the top of what is actually drawn.
    let lift;
    if(is3d) lift = Math.max(0.2 * u, (f.model.heightUnits - f.dzRest) * K + 0.07 * u);
    else if(f.topY !== undefined){ _dz.y = f.group.position.y + f.topY * K; lift = 0.1 * u; }
    else lift = Math.max(0.2 * u, (f.card.userData.h || f.heightM * UNITS) * K * 0.14 + 0.07 * u);
    const rx = (portrait ? 0.25 : 0.32) * u;   // upright phones: the fighters stand at the screen's edges
    const cx = _dz.x, cy = _dz.y + lift + 0.04 * u, cz = _dz.z + 0.1, spin = (still ? 0 : t * 3.3) + ph;   // the ring tips toward the camera, so its near edge needs a little more room above the hair
    for(let i = 0; i < dz.stars.length; i++){
      const a = spin + i * Math.PI * 2 / dz.stars.length, sp = dz.stars[i];
      const near = Math.sin(a);                                                // +1 nearest the camera, -1 round the back
      sp.position.set(cx + Math.cos(a) * rx, cy - near * RING_DROP * u, cz + near * RING_DEPTH * u);
      const size = (0.185 + 0.04 * near + (i % 2 ? 0 : 0.025)) * u * (0.6 + 0.4 * k);
      sp.scale.set(size, size, 1);
      sp.material.rotation = still ? 0 : t * (i % 2 ? 2.4 : -1.9);
      sp.material.opacity = k * (0.78 + 0.22 * near);
      sp.renderOrder = near > 0 ? 7 : 6;
    }
    // the swirl lies in the stars' own tilted circle and turns with them, a tail behind each star
    dz.swirl.position.set(cx, cy, cz);
    dz.swirl.rotation.set(Math.PI / 2 + RING_TILT, 0, spin);
    dz.swirl.scale.set(rx, RING_DEPTH * u / Math.cos(RING_TILT), 1);
    dz.swirl.material.opacity = k * 0.9;
    // two spirals circle the other way, inside the ring and a little above it
    for(let i = 0; i < dz.spirals.length; i++){
      const a = -spin * 0.7 + i * Math.PI, sp = dz.spirals[i], near = Math.sin(a);
      sp.position.set(cx + Math.cos(a) * rx * 0.42, cy + 0.07 * u - near * RING_DROP * u * 0.42, cz + near * RING_DEPTH * u * 0.42);
      const size = (0.15 + 0.025 * near) * u * (0.6 + 0.4 * k);
      sp.scale.set(size, size, 1);
      sp.material.rotation = still ? i * 1.3 : -t * 5 + i * 1.3;
      sp.material.opacity = k * (0.8 + 0.2 * near);
    }
    return lean;
  }

  const clock = new THREE.Clock();
  let raf = 0;
  function frame(){
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    for(let i = fxList.length - 1; i >= 0; i--){ let keep = false; try{ keep = fxList[i](dt); }catch(e){ keep = false; } if(!keep) fxList.splice(i, 1); }
    // mirror whatever pose image the battle engine currently shows
    for(const [f, el] of [[amy, amyEl], [enemy, enemyEl]]){
      const src = currentSrc(el);
      if(src && src !== f.src){
        f.src = src; fitCard(f, src);
        // the engine changed the pose art: a 3D fighter plays the matching animation instead
        if(/goddess/.test(src)) f.charId = 'goddess_amy';   // her moves now use Goddess visuals
        const ghosted = /\/ghost\./.test(src);
        if(f.model && ghosted !== !!f.ghosted){   // a 3D fighter hides while their ghost stands in
          f.ghosted = ghosted;
          if(!f.modelOff){
            f.model.setVisible(!ghosted); f.card.visible = f.rim.visible = false;
            // Amber's 3D ghost stands in for a 3D fighter (preloaded with the stage; the 2D ghost only if it fails)
            if(ghosted) showGhost3d(f); else if(f.ghost3d){ f.group.remove(f.ghost3d); f.ghost3d = null; }
          }
        }
        if(f.model && !ghosted){
          const act = actionFromArt(src);
          if(act === 'goddess' && !f.goddessModel && !modelFor('goddess_amy')){ f.model.setVisible(false); f.card.visible = f.rim.visible = true; f.modelOff = true; }   // no Goddess model at all: her 2D art takes over (with one, 3D Amy holds until the 3D Goddess swaps in)
          else if(act && act !== 'goddess') f.model.play(act);
        }
      }
      else if(f.pending) fitCard(f, f.pending);
      if(f.ghost3d){   // Amber: side profile only, facing the person it left on read; it just bobs
        f.ghost3d.position.y = f.ghost3d.userData.baseY + Math.sin(t * 1.6) * 0.1;
        f.ghost3d.rotation.y = f.side === 'amy' ? Math.PI / 2 : -Math.PI / 2;
        f.ghost3d.rotation.z = Math.sin(t * 1.3) * 0.04;
      }
      f.lunge *= Math.pow(f.heavy ? 0.03 : 0.0015, dt); f.knock *= Math.pow(f.heavy ? 0.02 : 0.002, dt); f.flash *= Math.pow(0.001, dt);
      const dir = f.side === 'amy' ? 1 : -1;
      const wob = dizzyStep(f, dt, t);   // low bar: stars round the head, and this much lean
      f.group.position.x = f.baseX + dir * f.lunge * 1.6 - dir * f.knock * 0.5 + wob * 0.9;
      if(f.liftT !== undefined){ f.lift = (f.lift || 0) + (f.liftT - (f.lift || 0)) * Math.min(1, dt * 2.2); f.group.position.y = f.lift; }
      // heavy bosses: slow, deep breathing, a creeping sway and a smoke pulse
      const breathe = f.heavy ? 1 + Math.sin(t * 1.1) * 0.022 : 1 + Math.sin(t * 2 + (f.side === 'amy' ? 0 : 1.7)) * 0.008;
      if(f.heavy){
        f.group.position.y = Math.sin(t * 0.8) * 0.03;
        if(f.smoke){ const k = 1 + Math.sin(t * 0.9) * 0.06; f.smoke.material.opacity = 0.75 + Math.sin(t * 0.9) * 0.2; f.smoke.scale.x = f.heightM * UNITS * 1.5 * k; }
      }
      if(f.sizeK !== undefined && f.sizeK < 1){ f.sizeK = Math.min(1, f.sizeK + (1 - f.sizeK) * (1 - Math.pow(0.05, dt)) + dt * 0.02); }
      const K = f.sizeK ?? 1;
      if(f.model && !f.modelOff){
        f.model.flash = f.flash;
        if(f.fade){ f.fadeT = (f.fadeT || 0) + dt; if(f.fadeT > 1.4) f.model.opacity = Math.max(0, f.model.opacity - dt * 0.6); }
        if(f.model.sizeK !== K) f.model.setSize(K);
        f.model.group.rotation.z = (f.heavy ? Math.sin(t * 0.45) * 0.02 : 0) - wob;
        f.model.update(dt);
        f.glow.material.opacity = 0.16 + Math.sin(t * 2.4 + (f.side === 'amy' ? 0 : 1)) * 0.05;   // faint: on a real floor a bright disc reads as a stage spotlight
        // the fighter's colored light is for the unlit 2D card's floor glow; at full strength it washes a lit
        // 3D model out (3D Amy read pale lavender), so a model only gets a touch of it, plus the hit flash
        f.light.intensity = 1.2 + Math.min(1, f.flash) * 4;   // was flash * 14: big hits blew the model out to a pale silhouette
        continue;
      }
      if(f.feet !== undefined){ f.card.position.y = f.feet * K; f.rim.position.y = f.feet * K; }
      const W = (f.card.userData.w || 0.001) * K, H = (f.card.userData.h || 0.001) * K;
      const sx = f.flip ? -1 : 1;
      f.card.scale.set(W * sx, H * breathe, 1);
      f.rim.scale.set(W * 1.035 * sx, H * breathe * 1.02, 1);
      f.card.rotation.z = (f.heavy ? Math.sin(t * 0.45) * 0.025 : 0) - wob;   // heavy bosses creep; a dizzy fighter leans from the feet
      f.rim.rotation.y = f.card.rotation.y; f.rim.rotation.z = f.card.rotation.z;
      f.card.rotation.y = Math.sin(t * (f.heavy ? 0.35 : 0.7) + (f.side === 'amy' ? 0 : 2)) * (f.heavy ? 0.08 : 0.05);
      f.card.material.color.setScalar(1 + f.flash * 2.2);
      f.rim.material.opacity = 0.18 + f.flash * 0.6 + Math.sin(t * 3) * 0.04;
      f.glow.material.opacity = 0.16 + Math.sin(t * 2.4 + (f.side === 'amy' ? 0 : 1)) * 0.05;   // faint: on a real floor a bright disc reads as a stage spotlight
      f.light.intensity = 5 + f.flash * 30;
      if(f.fade){ f.card.material.opacity = Math.max(0, (f.card.material.opacity ?? 1) - dt * 0.8); f.rim.material.opacity = 0; }
    }
    // particles drift upward
    const a = pGeo.attributes.position.array;
    for(let i=0;i<N;i++){ a[i*3+1] += speed[i] * dt; a[i*3] += Math.sin(t + i) * 0.002; if(a[i*3+1] > 5.2) a[i*3+1] = 0; }
    pGeo.attributes.position.needsUpdate = true;
    for(let i=bursts.length-1;i>=0;i--){
      const b = bursts[i]; b.life += dt; const arr = b.m.geometry.attributes.position.array;
      b.v.forEach((v, j)=>{ v.y -= 6 * dt; arr[j*3]+=v.x*dt; arr[j*3+1]+=v.y*dt; arr[j*3+2]+=v.z*dt; });
      b.m.geometry.attributes.position.needsUpdate = true; b.m.material.opacity = Math.max(0, 1 - b.life / 0.9);
      if(b.life > 0.9){ scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); bursts.splice(i, 1); }
    }
    if(S && S.tick) S.tick(dt);
    if(!set.ready && bgTex.image && bgTex.image.width){ set.ready = true; set.aim(camera, cam.base, cam.look, portrait || lastHeight < 480); }   // painting loaded: fit to its real shape
    // camera: gentle drift, plus focus / orbit / zoom / shake from battle events
    cam.focusX += (cam.focusTarget - cam.focusX) * Math.min(1, dt * 4);
    cam.orbit += (cam.orbitTarget - cam.orbit) * Math.min(1, dt * 3);
    cam.zoom += (cam.zoomTarget - cam.zoom) * Math.min(1, dt * 4);
    cam.shake *= Math.pow(0.004, dt);
    const r = cam.base.z - cam.zoom;
    const ang = cam.orbit + Math.sin(t * 0.25) * 0.05;
    camera.position.set(cam.focusX + Math.sin(ang) * r + (Math.random()-.5) * cam.shake, cam.base.y + Math.sin(t * 0.4) * 0.05 + (Math.random()-.5) * cam.shake, Math.cos(ang) * r);
    _look.set(cam.look.x + cam.focusX * 0.9, cam.look.y, cam.look.z);
    // cinematic close-up on a fighter's face (eases in and out over the normal camera)
    const cuOn = cam.cu && t < cam.cu.until;
    cam.cuW += ((cuOn ? 1 : 0) - cam.cuW) * Math.min(1, dt * (cuOn ? 5 : 3));
    if(cam.cuW > 0.001 && cam.cu){
      const f = fighters[cam.cu.side];
      headPos(f, _head);
      const dist = 1.05 + (f.heightM || 1.7) * UNITS * 0.42;   // chest-up framing
      const toward = f.side === 'amy' ? 0.55 : -0.55;   // a little to the side the fighter faces
      _head.y -= (f.heightM || 1.7) * UNITS * 0.06;   // aim just under the eyes so shoulders are in frame
      _cuPos.set(_head.x + toward, _head.y + 0.08, _head.z + dist);
      camera.position.lerp(_cuPos, cam.cuW);
      _look.lerp(_head, cam.cuW);
    }
    camera.lookAt(_look);
    renderer.render(scene, camera);
  }
  frame();

  const fighters = {amy, enemy};
  fxCtx.fighters = fighters; fxCtx.cam = cam;
  // the visuals for a named move, if it has any (otherwise the existing 2D pose + burst plays)
  let lastVisual = {name: null, t: -9};
  function runMoveVisual(side, moveName, kind){
    const f = fighters[side];
    if(!moveName) return null;
    if(lastVisual.name === moveName && clock.elapsedTime - lastVisual.t < 0.5) return null;   // attack()+special() for one move
    const spec = moveVisualFor(f.charId, moveName, kind);
    if(!spec) return null;
    lastVisual = {name: moveName, t: clock.elapsedTime};
    if(f.model && !f.modelOff && spec.clip) f.model.play(spec.clip, {force: true});
    playMoveVisual(fxCtx, spec, side);
    return spec;
  }
  function closeUp(side, seconds = 1.4){ cam.cu = {side, until: clock.elapsedTime + seconds}; }
  const extras = [];   // summoned friends: {mesh, life, dur}
  // Summoned friend with a blue power-up aura (swirling flame particles + glowing outline)
  function summon(url, color='#4aa8ff', dur=4.6, {glitch=false, side='amy', id=null, strikeUrl=null}={}){
    for(const e of extras) e.dur = Math.min(e.dur, e.life + 0.4);   // one friend on screen at a time
    const t = tex(url);
    const mat = new THREE.MeshBasicMaterial({map: t, transparent: true, premultipliedAlpha: true, opacity: 0, depthWrite: false, fog: false});
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat);
    const glowMat = new THREE.MeshBasicMaterial({map: t, color: new THREE.Color(color), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending});
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), glowMat);
    const friendId = id || (url.match(/\/([a-z_]+)\.png$/) || [])[1];
    let H = FIGURE_H, W = H * 0.6, feet = 0;
    const place = ()=>{ const img = t.image; if(!img || !img.width) return false;
      const fig = measureFigure(img);
      const wpp = drawnHeightCm(friendId) / 100 * UNITS / ((fig.bottom - fig.top) * img.height);
      H = img.height * wpp; W = img.width * wpp; feet = -(1 - fig.bottom) * H;
      m.scale.set(W, H, 1); glow.scale.set(W * 1.14, H * 1.07, 1); return true; };
    let placed = place();
    // a support stands behind whoever called them (player 2's supports appear on the right)
    const cx = side === 'enemy' ? (portrait ? ENEMY_X + 0.75 : ENEMY_X + 1.25) : (portrait ? AMY_X - 0.75 : AMY_X - 1.25), cz = portrait ? -1.4 : -0.35;
    m.position.set(cx, -0.6, cz); m.renderOrder = 2; glow.position.set(cx, -0.65, cz - 0.02); glow.renderOrder = 1;
    scene.add(glow); scene.add(m);
    const aura = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.6), new THREE.MeshBasicMaterial({map: radialTexture('rgba(90,170,255,0.9)', 'rgba(0,0,0,0)'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending}));
    aura.position.set(cx, 1.3, cz - 0.3); scene.add(aura);
    const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({map: radialTexture('rgba(80,170,255,0.9)', 'rgba(0,0,0,0)'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending}));
    floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(cx, 0.02, cz); scene.add(floorGlow);
    // swirling ribbons: glowing blue trails that spiral up and around the friend
    const SEG = 46;                       // points along each trail
    const swirls = new THREE.Group(); const seeds = [];
    const ribbonMat = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide});
    for(let i = 0; i < 10; i++){
      const g = new THREE.BufferGeometry();
      const pos = new Float32Array(SEG * 2 * 3), col = new Float32Array(SEG * 2 * 3), idx = [];
      for(let j = 0; j < SEG - 1; j++){ const a0 = j * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
      g.setIndex(idx);
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const mesh = new THREE.Mesh(g, ribbonMat); mesh.frustumCulled = false; mesh.renderOrder = 3;
      swirls.add(mesh);
      seeds.push({phase: Math.random() * Math.PI * 2, speed: (2.2 + Math.random() * 1.4) * (i % 2 ? 1 : -1),
        climb: 0.4 + Math.random() * 0.3, y: i / 10 * 1.3 - 0.15, r: 0.85 + Math.random() * 0.5,
        width: 0.05 + Math.random() * 0.05, tint: i % 3});
    }
    scene.add(swirls); const pts = swirls;
    const ex = {side, glitch, strikeUrl, id: friendId, feet: ()=>feet, ensurePlaced: ()=>{ if(!placed) placed = place(); return placed; }, m, glow, aura, floorGlow, pts, seeds, cx, cz, life: 0, dur, strike: -1};
    extras.push(ex);
    // Amber (Dec 12): supports (and Versus wingmen) appear as their 3D models when they have one; the 2D
    // pose art is only the fallback. The aura, floor glow and swirls stay the same around the model.
    const mEntry = friendId && modelFor(friendId);
    if(mEntry){
      ex.modelLoading = true; m.visible = glow.visible = false;
      createModelFighter(mEntry, {heightUnits: drawnHeightCm(friendId) / 100 * UNITS, bodyUnits: heightCm(friendId) / 100 * UNITS, side}).then(md => {
        if(!S || !extras.includes(ex)){ md.dispose(); return; }
        ex.model = md; ex.modelLoading = false; md.opacity = 0;
        // the swirls wrap the model's height, not the 2D art's
        m.scale.set(md.heightUnits * 0.62, md.heightUnits, 1);
        scene.add(md.group); md.play('cast', {force: true});
        addModelLights();
      }).catch(() => { ex.modelLoading = false; m.visible = glow.visible = true; });   // 2D art if the model fails
    }
    cam.focusTarget = (side === 'enemy' ? ENEMY_X : AMY_X) * 0.45; cam.zoomTarget = 1.0;
    setTimeout(()=>{ cam.focusTarget = 0; cam.zoomTarget = 0; }, 1700);
  }
  function summonStrike(){
    const e = extras[extras.length - 1]; if(!e) return;
    e.strike = 0;
    // support poses: the friend switches to their second casting pose as they strike
    if(e.model) e.model.play('throw', {force: true});   // 3D friend: their own throw / blast
    else if(e.strikeUrl){ const t2 = tex(e.strikeUrl); e.m.material.map = t2; e.glow.material.map = t2; e.m.material.needsUpdate = e.glow.material.needsUpdate = true; }
    const target = e.side === 'enemy' ? amy : enemy;
    // Dec 14: the friend throws one of their own two props (data/moveVisualsExtra.js SUPPORT_PROPS)
    const sup = e.id && supportVisualFor(e.id);
    if(sup) try{ playMoveVisual(fxCtx, sup, e.side === 'enemy' ? 'enemy' : 'amy'); }catch(err){ console.warn('VFX support prop failed:', err); }
    setTimeout(()=>{ target.flash = 1.2; target.knock = 1.2; cam.shake = 0.2; burst(target.baseX, e.side === 'enemy' ? 0xff6080 : 0x7cc4ff); }, 220);
  }
  let pillar = null;
  function transform(url, done){
    const f = amy;
    // 3D Amy + an approved Goddess model: swap models at the flash and grow her into it
    const gEntry = f.model && modelFor('goddess_amy');
    let gReady = null;
    if(gEntry) gReady = createModelFighter(gEntry, {heightUnits: drawnHeightCm('goddess_amy') / 100 * UNITS, bodyUnits: heightCm('goddess_amy') / 100 * UNITS, side: 'amy'}).catch(() => null);
    // full body in frame, not a face close-up: she has to be seen standing in the circle, rising
    // inside the ball of light (Amber, Dec 12)
    if(f.model) f.model.play('transform');
    f.lift = f.lift || 0; f.liftT = 0.32;
    if(gReady) setTimeout(() => gReady.then(g => {
      if(!g || !S || S.token !== stageToken) return;
      const startK = (f.heightM * UNITS) / g.heightUnits;
      f.model.dispose(); f.group.add(g.group); f.model = g; f.goddessModel = true; f.modelOff = false; f.charId = 'goddess_amy';
      f.card.visible = f.rim.visible = false;
      f.sizeK = startK; g.setSize(startK); f.baseX = AMY_X - 0.45; f.heightM = drawnHeightCm('goddess_amy') / 100;
      g.play('victory');
    }), 1500);
    cam.focusTarget = AMY_X * 0.75; cam.zoomTarget = 1.5; cam.orbitTarget = -0.28;
    pillar = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({map: beamTexture(), transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false});
    for(const r of [0, Math.PI / 2]){ const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 9), beamMat); p.rotation.y = r; pillar.add(p); }
    pillar.material = beamMat;
    pillar.position.set(AMY_X, 4.3, 0.05); scene.add(pillar);
    pillar.userData = {life: 0};
    for(let k=0;k<4;k++) setTimeout(()=>burst(AMY_X, 0xffc8ef), 300 + k * 280);
    setTimeout(()=>{ f.flash = 3.5; cam.shake = 0.3; const img = amyEl.querySelector('img'); if(img){ img.src = url; } }, 1500);
    setTimeout(()=>{ cam.orbitTarget = 0.18; cam.zoomTarget = 1.4; }, 1900);
    setTimeout(()=>{ f.liftT = 0; }, 2300);                // she comes back down to the ground
    setTimeout(()=>{ cam.focusTarget = 0; cam.zoomTarget = 0; cam.orbitTarget = 0; done && done(); }, 3300);
  }
  function tickExtras(dt){
    for(let i=extras.length-1;i>=0;i--){
      const e = extras[i]; e.life += dt; const k = e.life / e.dur;
      if(e.modelLoading){ e.life = Math.min(e.life, 0.05); continue; }                      // wait for the 3D friend
      if(!e.model && e.ensurePlaced && !e.ensurePlaced()){ e.m.material.opacity = 0; continue; }   // wait for the art to load
      const vis = Math.min(Math.min(1, e.life / 0.35), Math.max(0, (e.dur - e.life) / 0.45));
      let dx = 0;
      if(e.strike >= 0){ e.strike += dt / 0.55; dx = Math.sin(Math.min(1, e.strike) * Math.PI) * (e.side === 'enemy' ? (AMY_X - e.cx + 1.6) : (ENEMY_X - e.cx - 1.6)); if(e.strike >= 1) e.strike = -1; }
      const bob = Math.sin(e.life * 3) * 0.03, rise = -0.6 + Math.min(1, e.life / 0.5) * 0.6 + e.feet();
      let gx = 0;
      if(e.glitch){   // bad connection: jitter, flicker, RGB tint
        if(Math.random() < .18) gx = (Math.random() - .5) * .35;
        const on = Math.random() < .12 ? .25 : 1;
        e.m.material.color.setRGB(Math.random() < .5 ? 1 : .7, Math.random() < .3 ? .6 : 1, 1);
        e.m.material.opacity = vis * on;
      } else e.m.material.opacity = vis;
      e.m.position.set(e.cx + dx + gx, rise + bob, e.cz);
      if(e.model){
        e.model.opacity = e.glitch ? e.m.material.opacity : vis;
        e.model.group.position.set(e.cx + dx + gx, rise - e.feet() + bob, e.cz);
        e.model.update(dt);
      }
      const flick = 0.55 + Math.sin(e.life * 23) * 0.12 + Math.sin(e.life * 37) * 0.08;
      e.glow.material.opacity = vis * flick; e.glow.position.set(e.cx + dx, rise + bob - 0.05, e.cz - 0.02);
      e.aura.material.opacity = 0.75 * vis * (0.85 + Math.sin(e.life * 6) * 0.15); e.aura.position.x = e.cx + dx;
      e.floorGlow.material.opacity = 0.8 * vis; e.floorGlow.position.x = e.cx + dx;
      e.pts.children[0].material.opacity = 0.95 * vis;
      const top = (e.m.scale.y || 2.2) * 0.95, halfW = (e.m.scale.x || 1.4) * 0.3;
      const TINTS = [[0.2, 0.55, 1.0], [0.35, 0.75, 1.0], [0.15, 0.4, 1.0]];
      e.seeds.forEach((p, j)=>{
        p.phase += p.speed * dt;
        p.y += p.climb * dt / Math.max(1, top) * 1.6; if(p.y > 1.15) p.y = -0.15;   // each swirl climbs, then starts again at the feet
        const geo = e.pts.children[j].geometry, P = geo.attributes.position.array, C = geo.attributes.color.array;
        const n = P.length / 6, tint = TINTS[p.tint];
        for(let i = 0; i < n; i++){
          const u = i / (n - 1);                                    // 0 = head of the trail, 1 = tail
          const th = p.phase - u * 4.4 * Math.sign(p.speed);         // trail follows behind the head around the circle
          const yy = Math.min(1, Math.max(0, p.y - u * 0.36));       // and a little below it (a rising spiral)
          const rad = halfW * p.r * (1.15 - yy * 0.35);              // slightly narrower toward the head
          const x = e.cx + dx + Math.cos(th) * rad, z = e.cz + Math.sin(th) * rad * 0.55;
          const y = rise + yy * top;
          const w = p.width * (1 - u) * (0.6 + 0.4 * Math.sin(yy * Math.PI));
          P[i*6] = x; P[i*6+1] = y - w; P[i*6+2] = z;
          P[i*6+3] = x; P[i*6+4] = y + w; P[i*6+5] = z;
          // brightness: bright head, fading tail, fade at the feet and over the head
          const b = Math.pow(1 - u, 1.2) * Math.pow(Math.sin(Math.min(1, Math.max(0, yy)) * Math.PI), 0.5) * (Math.sin(th) > 0.2 ? 0.32 : 0.85);   // dimmer where it passes in front of her
          for(const o of [0, 3]){ C[i*6+o] = tint[0] * b; C[i*6+o+1] = tint[1] * b; C[i*6+o+2] = tint[2] * b; }
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      });
      if(k >= 1){
        if(e.model){ scene.remove(e.model.group); e.model.dispose(); e.model = null; }
        for(const o of [e.m, e.glow, e.aura, e.floorGlow]){ scene.remove(o); o.material.dispose(); if(o.geometry) o.geometry.dispose(); }
        scene.remove(e.pts); e.pts.children.forEach(c => c.geometry.dispose()); e.pts.children[0] && e.pts.children[0].material.dispose();
        extras.splice(i, 1);
      }
    }
    if(pillar){
      const u = pillar.userData; u.life += dt;
      pillar.material.opacity = u.life < 1.5 ? u.life / 1.5 * 0.9 : Math.max(0, 0.9 - (u.life - 1.5) * 0.7);
      pillar.rotation.y += dt * 1.2; pillar.scale.x = pillar.scale.z = u.life < 1.5 ? 0.3 + u.life * 0.45 : 1.0 + (u.life - 1.5) * 1.2;
      if(u.life > 3){ scene.remove(pillar); pillar.children.forEach(c => c.geometry.dispose()); pillar.material.dispose(); pillar = null; }
    }
  }
  S = {
    renderer, ro, raf: ()=>raf, canvas, scene, models: () => [amy.model, enemy.model].filter(Boolean),
    // QA only (model checks): play one named clip on a fighter, no effects or damage
    qaPlay(side, clip){ const f = fighters[side]; if(f.model && !f.modelOff){ f.model.play(clip, {force: true}); return true; } return false; },
    attack(side, moveName){
      const atk = fighters[side], def = fighters[side === 'amy' ? 'enemy' : 'amy'];
      const spec = runMoveVisual(side, moveName, 'attack');
      const mk = (spec && spec.markers) || {};
      const impact = mk.impact ? (mk.impact + (mk.start || 0)) * 1000 : 160;   // start: props leave the hand (Throw)
      atk.lunge = atk.model ? 0.55 : 1;   // a 3D fighter's own animation carries most of the strike
      if(!spec) atk.model && atk.model.play('attack');
      const reduced = motionReduced();
      if(!reduced){ cam.focusTarget = def.baseX * 0.35; cam.zoomTarget = Math.max(cam.zoomTarget, 1.3); }
      setTimeout(()=>{ def.knock = 1; def.flash = 1; if(!reduced) cam.shake = Math.max(cam.shake, 0.18); def.model && def.model.play('hit'); burst(def.baseX, side === 'amy' ? 0xff7cc7 : new THREE.Color(enemyColor).getHex()); /* props add to the chaos, never replace it */ }, impact);
      setTimeout(()=>{ cam.focusTarget = 0; cam.zoomTarget = 0; }, Math.max(700, impact + 450));
    },
    guard(side, moveName){ runMoveVisual(side, moveName, 'guard'); const f = fighters[side]; f.model && f.model.play('guard'); },
    special(side, moveName){
      const atk = fighters[side];
      atk.flash = 0.8;
      const spec = runMoveVisual(side, moveName, 'attack');
      if(atk.model && !atk.modelOff){ if(!spec) atk.model.play('special'); if(!motionReduced()) closeUp(side, 0.9); }
      // the other fighter sees it coming (Dec 26); the hit, a guard or a dodge takes over from there
      const df = fighters[side === 'amy' ? 'enemy' : 'amy'];
      if(df.model && !df.modelOff && df.model.hasFaceKeys){ df.model.setExpression('shocked'); setTimeout(()=>{ if(df.model && df.model.expression === 'surprised') df.model.setExpression('neutral'); }, 1500); }
      if(motionReduced()) return;
      cam.orbitTarget = side === 'amy' ? -0.42 : 0.42; cam.zoomTarget = 2.4; cam.focusTarget = atk.baseX * 0.6;
      setTimeout(()=>{ cam.orbitTarget = 0; cam.zoomTarget = 0; cam.focusTarget = 0; }, 1150);
    },
    hit(side){ const f = fighters[side]; f.flash = 1; f.knock = 1; cam.shake = 0.15; burst(f.baseX, 0xffffff); f.model && f.model.play('hit'); },
    // where a fighter is on screen (page px): frac 0 = feet, 0.55 = chest, 1 = top of the head
    screenPoint(side, frac = 0.55){
      const f = fighters[side]; if(!f) return null;
      const H = f.model && !f.modelOff ? f.model.heightUnits * (f.model.sizeK || 1) : (f.card.userData.h || f.heightM * UNITS) * (f.sizeK ?? 1);
      const v = new THREE.Vector3(); f.group.getWorldPosition(v);
      v.y = (f.feet || 0) * (f.sizeK ?? 1) + H * frac; v.z += 0.25;
      v.project(camera);
      const r = canvas.getBoundingClientRect();
      return {x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height};
    },
    closeUp, expression(side, name){ const f = fighters[side]; return !!(f.model && f.model.setExpression(name)); },
    setDizzy(side, on){ const f = fighters[side]; if(f) f.dizzy = !!on; },
    hasModel(side){ const f = fighters[side]; return !!(f.model && !f.modelOff); },
    token: stageToken, fighters,
    summon, summonStrike, transform, tick: tickExtras,
    defeat(side){ const f = fighters[side]; f.model && f.model.play('defeat'); f.flash = 2; f.knock = 2; cam.shake = 0.25; for(let k=0;k<3;k++) setTimeout(()=>burst(f.baseX, 0xffffff), k*180); f.fade = true; }
  };
  return S;
}

// Load the fighters' 3D models (and Amy's closet pieces) ahead of the fight, so they're cached by the time the
// stage builds them: the VS screen waits on this (Amber, Dec 13: keep VS up until they're fully loaded).
// Resolves when everything has loaded or failed; never rejects.
export function preloadFighters(ids, amyOutfit = null){
  const jobs = [];
  for(const id of ids){
    let entry = modelFor(id); if(!entry) continue;
    if(id === 'amy') entry = dressedEntry(entry, amyOutfit);
    jobs.push(loadGLB(entry.glb));
    if(id === 'amy' && entry.parts) for(const {part} of partsForOutfit(amyOutfit, {hairBaked: !!entry.hairBaked, clothesBaked: !!entry.clothesBaked})) jobs.push(loadGLB(part.glb));
  }
  jobs.push(loadGLB('test/assets/3d/vfx/ghost.glb'));
  return Promise.allSettled(jobs);
}
export function disposeStage3D(){
  if(!S) return;
  cancelAnimationFrame(S.raf());
  S.ro.disconnect();
  try{ S.models().forEach(m => m.dispose()); }catch(e){}
  S.scene.traverse(o=>{ if(o.userData && o.userData.sharedModel) return; if(o.geometry) o.geometry.dispose(); if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose()); } });
  S.renderer.dispose();
  S.renderer.forceContextLoss();   // free the WebGL context; browsers cap how many can be alive
  S.canvas.remove();
  document.body.classList.remove('stage3d');
  S = null;
}

export const stage3d = {
  summon: (url, color, dur, opts) => S && S.summon(url, color, dur, opts),
  summonStrike: () => S && S.summonStrike(),
  transform: (url, done) => S ? S.transform(url, done) : (done && done()),
  defeat: side => S && S.defeat(side),
  attack: (side, moveName) => S && S.attack(side, moveName),
  qaPlay: (side, clip) => !!(S && S.qaPlay(side, clip)),
  special: (side, moveName) => S && S.special(side, moveName),
  guard: (side, moveName) => S && S.guard(side, moveName),
  hit: side => S && S.hit(side),
  screenPoint: (side, frac) => S ? S.screenPoint(side, frac) : null,
  closeUp: (side, seconds) => S && S.closeUp(side, seconds),
  expression: (side, name) => !!(S && S.expression(side, name)),
  hasModel: side => !!(S && S.hasModel(side)),
  setDizzy: (side, on) => S && S.setDizzy(side, on),
  active: () => !!S
};

// Low bar: dizzy. Tells the 3D stage, and marks the plain 2D fighter for devices without it.
export function showDizzy(side, on){
  stage3d.setDizzy(side, on);
  const el = document.getElementById(side === 'amy' ? 'amyFighter' : 'enemyFighter');
  if(!el) return;
  el.classList.toggle('dizzy', !!on);
  // the 2D stars sit just above the drawing's own top, wherever it stands in its box
  const img = on && el.querySelector('img');
  if(!img) return;
  let top = 0;
  try{ if(img.complete && img.naturalWidth) top = measureFigure(img).top; }catch(e){}   // where the figure starts inside its picture (0..1)
  el.style.setProperty('--dizzy-top', Math.max(0, Math.round(img.offsetTop + top * img.clientHeight - 30)) + 'px');
}
