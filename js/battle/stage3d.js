// 2.5D battle stage: the room becomes a real 3D space (camera moves, lights, depth, particles)
// while Amy and her opponent stay as the game's 2D art, standing in that space.
// Falls back silently to the flat DOM battle if WebGL is unavailable.
import * as THREE from '../vendor/three.module.min.js';

let S = null; // active stage

import {heightCm, drawnHeightCm} from '../../data/characterHeights.js';

// One real-world scale for everyone: world units per metre (Amy, 1.63 m, stands 1.9 units tall).
const UNITS = 1.9 / 1.73;   // Amy's drawing (163 cm + hair) stays 1.9 units tall, as before
const FIGURE_H = 1.9;                // Amy's height in world units
const AMY_X = -1.55, ENEMY_X = 1.55;

// Where the figure actually is inside an image (art has different padding):
// top and bottom of the visible pixels, as fractions of the image height.
const figCache = new Map();
function measureFigure(img){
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
    t.anisotropy = 4;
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

function currentSrc(el){ const img = el && el.querySelector('img'); return img ? img.currentSrc || img.src : null; }

function makeFighter(scene, side, color){
  const group = new THREE.Group();
  group.position.set(side === 'amy' ? AMY_X : ENEMY_X, 0, 0);
  scene.add(group);
  // contact shadow + colored floor glow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.55),
    new THREE.MeshBasicMaterial({map: radialTexture('rgba(0,0,0,0.75)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; group.add(shadow);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.0),
    new THREE.MeshBasicMaterial({map: radialTexture(color, 'rgba(0,0,0,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; group.add(glow);
  // the character card
  const mat = new THREE.MeshBasicMaterial({transparent: true, alphaTest: 0.04, depthWrite: false, side: THREE.DoubleSide, color: 0xffffff});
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
  // Poses drawn on the same canvas as the character's standing art keep its scale,
  // so a crouch is shorter and a high kick taller. Other art is fitted to the height.
  let wpp;
  if(f.ref && !goddess && f.ref.w === img.width && f.ref.h === img.height) wpp = f.ref.wpp;
  else{
    const metres = goddess ? heightCm('goddess_amy') / 100 : f.heightM;
    wpp = metres * UNITS / Math.max(0.2, (fig.bottom - fig.top) * img.height);
    if(!f.ref && !goddess) f.ref = {w: img.width, h: img.height, wpp};
  }
  const h = img.height * wpp, w = img.width * wpp;
  for(const m of [f.card, f.rim]){ m.material.map = t; m.material.needsUpdate = true; }
  f.card.userData.w = w; f.card.userData.h = h;
  const feet = -(1 - fig.bottom) * h;          // put the lowest visible pixel on the floor
  f.card.position.y = feet; f.rim.position.y = feet;
}

export function mountStage3D({stage, bgUrl, amyEl, enemyEl, enemyColor='#ff4060', amyHeight=1.63, enemyHeight=1.75}){
  const tallest = Math.max(amyHeight, enemyHeight) * UNITS;   // world units
  const giant = enemyHeight > 2.1;
  disposeStage3D();
  let renderer;
  try{
    renderer = new THREE.WebGLRenderer({antialias: true, alpha: false, powerPreference: 'high-performance'});
  }catch(e){ return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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

  // Room: the background art as a deep backdrop, plus a glossy floor that reflects the lights
  const bgTex = tex(bgUrl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(26, 14.6), new THREE.MeshBasicMaterial({map: bgTex, color: 0x8a7a92, fog: false}));
  back.position.set(0, 14.6 * 0.62 - 7.3, -9); scene.add(back);
  // haze where the room meets the floor, so the seam reads as distance
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(40, 3.2), new THREE.MeshBasicMaterial({map: radialTexture('rgba(30,8,40,0.9)','rgba(30,8,40,0)'), transparent: true, depthWrite: false, fog: false}));
  haze.position.set(0, 0.6, -8.8); haze.scale.set(1, 1, 1); scene.add(haze);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 24),
    new THREE.MeshStandardMaterial({color: 0x241028, roughness: 0.32, metalness: 0.55}));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // a soft arena ring between the fighters
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.7, 2.85, 96),
    new THREE.MeshBasicMaterial({color: 0xff7cc7, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false}));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.015; scene.add(ring);

  scene.add(new THREE.AmbientLight(0xffd9ef, 0.55));
  const key = new THREE.DirectionalLight(0xffc7e6, 1.4); key.position.set(-3, 6, 5); scene.add(key);
  const fill = new THREE.PointLight(0x8a5cff, 10, 14, 1.4); fill.position.set(0, 3.5, -3); scene.add(fill);

  // floating hearts / sparkles
  const N = 160;
  const pos = new Float32Array(N * 3), speed = new Float32Array(N);
  for(let i=0;i<N;i++){ pos[i*3]=(Math.random()-.5)*12; pos[i*3+1]=Math.random()*5; pos[i*3+2]=(Math.random()-.5)*8-1; speed[i]=0.12+Math.random()*0.25; }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({size: 0.11, map: heartTexture(), color: 0xff9ad5, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending}));
  scene.add(particles);

  const amy = makeFighter(scene, 'amy', '#ff7cc7');
  const enemy = makeFighter(scene, 'enemy', enemyColor);
  amy.heightM = amyHeight; enemy.heightM = enemyHeight;
  if(giant){
    // big bosses stand further right, cast a bigger shadow and glow, and light up higher
    enemy.baseX = enemy.group.position.x = ENEMY_X + (enemyHeight - 1.75) * 0.32;
    const k = enemyHeight / 1.75;
    enemy.shadow.scale.set(k * 0.9, k * 0.9, 1); enemy.glow.scale.set(k, k, 1);
    enemy.light.position.y = 1.2 * k; enemy.light.distance = 4.5 * k;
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

  const cam = {base: new THREE.Vector3(0, 1.55, 7.4), look: new THREE.Vector3(0, 1.05, 0), offset: new THREE.Vector3(), lookOffset: new THREE.Vector3(), shake: 0, orbit: 0, orbitTarget: 0, zoom: 0, zoomTarget: 0, focusX: 0, focusTarget: 0};

  let portrait = false;
  function resize(){
    const r = stage.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    canvas.style.width = r.width + 'px'; canvas.style.height = r.height + 'px';
    camera.aspect = r.width / Math.max(1, r.height);
    // keep both fighters in frame on narrow screens: pull the camera back until x = ±2.35 fits
    portrait = camera.aspect < 1;
    camera.fov = camera.aspect < 1.2 ? 50 : 38;
    camera.updateProjectionMatrix();
    const halfTan = Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
    const vTan = Math.tan(camera.fov * Math.PI / 360);
    const reach = giant ? (ENEMY_X + (enemyHeight - 1.75) * 0.32 + tallest * 0.36) : 2.35;   // how far right the frame must reach
    cam.base.z = Math.max(7.4, (portrait ? Math.min(reach, 2.6) - 0.2 : reach) / halfTan);
    if(giant && !portrait) cam.base.z = Math.max(cam.base.z, (tallest * 0.62) / vTan);         // fit the giant's height
    // on phones the action panel covers the bottom of the stage, so aim lower to lift the fighters up
    // giants: low camera looking up at them, so they loom
    cam.base.y = giant ? (portrait ? 0.7 : 0.9) : (portrait ? 1.0 : 1.55);
    cam.look.y = giant ? (portrait ? tallest * 0.22 : tallest * 0.44) : (portrait ? 0.05 : 1.05);
  }
  resize();
  const ro = new ResizeObserver(resize); ro.observe(stage);

  const clock = new THREE.Clock();
  let raf = 0;
  function frame(){
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    // mirror whatever pose image the battle engine currently shows
    for(const [f, el] of [[amy, amyEl], [enemy, enemyEl]]){
      const src = currentSrc(el);
      if(src && src !== f.src){ f.src = src; fitCard(f, src); }
      else if(f.pending) fitCard(f, f.pending);
      f.lunge *= Math.pow(0.0015, dt); f.knock *= Math.pow(0.002, dt); f.flash *= Math.pow(0.001, dt);
      const dir = f.side === 'amy' ? 1 : -1;
      f.group.position.x = f.baseX + dir * f.lunge * 1.6 - dir * f.knock * 0.5;
      const breathe = 1 + Math.sin(t * 2 + (f.side === 'amy' ? 0 : 1.7)) * 0.008;
      const W = f.card.userData.w || 0.001, H = f.card.userData.h || 0.001;
      f.card.scale.set(W, H * breathe, 1);
      f.rim.scale.set(W * 1.035, H * breathe * 1.02, 1);
      f.rim.rotation.y = f.card.rotation.y;
      f.card.rotation.y = Math.sin(t * 0.7 + (f.side === 'amy' ? 0 : 2)) * 0.05;
      f.card.material.color.setScalar(1 + f.flash * 2.2);
      f.rim.material.opacity = 0.18 + f.flash * 0.6 + Math.sin(t * 3) * 0.04;
      f.glow.material.opacity = 0.75 + Math.sin(t * 2.4 + (f.side === 'amy' ? 0 : 1)) * 0.2;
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
    ring.rotation.z += dt * 0.15;
    if(S && S.tick) S.tick(dt);
    // camera: gentle drift, plus focus / orbit / zoom / shake from battle events
    cam.focusX += (cam.focusTarget - cam.focusX) * Math.min(1, dt * 4);
    cam.orbit += (cam.orbitTarget - cam.orbit) * Math.min(1, dt * 3);
    cam.zoom += (cam.zoomTarget - cam.zoom) * Math.min(1, dt * 4);
    cam.shake *= Math.pow(0.004, dt);
    const r = cam.base.z - cam.zoom;
    const ang = cam.orbit + Math.sin(t * 0.25) * 0.05;
    camera.position.set(cam.focusX + Math.sin(ang) * r + (Math.random()-.5) * cam.shake, cam.base.y + Math.sin(t * 0.4) * 0.05 + (Math.random()-.5) * cam.shake, Math.cos(ang) * r);
    camera.lookAt(cam.look.x + cam.focusX * 0.9, cam.look.y, cam.look.z);
    renderer.render(scene, camera);
  }
  frame();

  const fighters = {amy, enemy};
  const extras = [];   // summoned friends: {mesh, life, dur}
  // Summoned friend with a blue power-up aura (swirling flame particles + glowing outline)
  const flameTex = (()=>{          // a teardrop flame: white core, blue body, soft edges
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
    g.save(); g.translate(32, 84); g.scale(1, 1.9);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 28);
    r.addColorStop(0, 'rgba(235,248,255,1)'); r.addColorStop(0.35, 'rgba(120,190,255,0.9)'); r.addColorStop(0.75, 'rgba(40,110,255,0.35)'); r.addColorStop(1, 'rgba(20,60,255,0)');
    g.fillStyle = r; g.beginPath(); g.moveTo(0, -42); g.bezierCurveTo(20, -18, 26, 6, 0, 22); g.bezierCurveTo(-26, 6, -20, -18, 0, -42); g.fill(); g.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const flameMat = new THREE.SpriteMaterial({map: flameTex, color: 0x9fd2ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending});
  function summon(url, color='#4aa8ff', dur=4.6){
    for(const e of extras) e.dur = Math.min(e.dur, e.life + 0.4);   // one friend on screen at a time
    const t = tex(url);
    const mat = new THREE.MeshBasicMaterial({map: t, transparent: true, opacity: 0, depthWrite: false, alphaTest: 0.02});
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat);
    const glowMat = new THREE.MeshBasicMaterial({map: t, color: new THREE.Color(color), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending});
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), glowMat);
    const friendId = (url.match(/\/([a-z_]+)\.png$/) || [])[1];
    let H = FIGURE_H, W = H * 0.6, feet = 0;
    const place = ()=>{ const img = t.image; if(!img || !img.width) return false;
      const fig = measureFigure(img);
      const wpp = drawnHeightCm(friendId) / 100 * UNITS / ((fig.bottom - fig.top) * img.height);
      H = img.height * wpp; W = img.width * wpp; feet = -(1 - fig.bottom) * H;
      m.scale.set(W, H, 1); glow.scale.set(W * 1.14, H * 1.07, 1); return true; };
    if(!place()) setTimeout(place, 150);
    const cx = portrait ? AMY_X - 0.75 : AMY_X - 1.25, cz = portrait ? -1.4 : -0.35;
    m.position.set(cx, -0.6, cz); m.renderOrder = 2; glow.position.set(cx, -0.65, cz - 0.02); glow.renderOrder = 1;
    scene.add(glow); scene.add(m);
    const aura = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.6), new THREE.MeshBasicMaterial({map: radialTexture('rgba(90,170,255,0.9)', 'rgba(0,0,0,0)'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending}));
    aura.position.set(cx, 1.3, cz - 0.3); scene.add(aura);
    const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({map: radialTexture('rgba(80,170,255,0.9)', 'rgba(0,0,0,0)'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending}));
    floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(cx, 0.02, cz); scene.add(floorGlow);
    // swirling flame tongues (sprites), kept around the body rather than on top of it
    const flames = new THREE.Group(); const seeds = [];
    const fm = flameMat.clone(); fm.opacity = 0;
    for(let i = 0; i < 70; i++){
      const sp = new THREE.Sprite(fm); sp.renderOrder = 3; flames.add(sp);
      seeds.push({th: Math.random() * Math.PI * 2, r: Math.random(), y: Math.random() * 2.4, v: 1.1 + Math.random() * 1.5, w: (1.4 + Math.random() * 1.8) * (Math.random() < 0.5 ? -1 : 1), s: 0.18 + Math.random() * 0.22});
    }
    scene.add(flames); const pts = flames;
    extras.push({feet: ()=>feet, m, glow, aura, floorGlow, pts, seeds, cx, cz, life: 0, dur, strike: -1});
    cam.focusTarget = AMY_X * 0.45; cam.zoomTarget = 1.0;
    setTimeout(()=>{ cam.focusTarget = 0; cam.zoomTarget = 0; }, 1700);
  }
  function summonStrike(){
    const e = extras[extras.length - 1]; if(!e) return;
    e.strike = 0;
    setTimeout(()=>{ enemy.flash = 1.2; enemy.knock = 1.2; cam.shake = 0.2; burst(ENEMY_X, 0x7cc4ff); }, 220);
  }
  let pillar = null;
  function transform(url, done){
    const f = amy;
    cam.focusTarget = AMY_X * 0.7; cam.zoomTarget = 3.0; cam.orbitTarget = -0.5;
    pillar = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({map: beamTexture(), transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false});
    for(const r of [0, Math.PI / 2]){ const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 9), beamMat); p.rotation.y = r; pillar.add(p); }
    pillar.material = beamMat;
    pillar.position.set(AMY_X, 4.3, 0.05); scene.add(pillar);
    pillar.userData = {life: 0};
    for(let k=0;k<4;k++) setTimeout(()=>burst(AMY_X, 0xffc8ef), 300 + k * 280);
    setTimeout(()=>{ f.flash = 3.5; cam.shake = 0.3; const img = amyEl.querySelector('img'); if(img){ img.src = url; } }, 1500);
    setTimeout(()=>{ cam.orbitTarget = 0.18; cam.zoomTarget = 1.6; }, 1900);
    setTimeout(()=>{ cam.focusTarget = 0; cam.zoomTarget = 0; cam.orbitTarget = 0; done && done(); }, 3300);
  }
  function tickExtras(dt){
    for(let i=extras.length-1;i>=0;i--){
      const e = extras[i]; e.life += dt; const k = e.life / e.dur;
      const vis = Math.min(Math.min(1, e.life / 0.35), Math.max(0, (e.dur - e.life) / 0.45));
      let dx = 0;
      if(e.strike >= 0){ e.strike += dt / 0.55; dx = Math.sin(Math.min(1, e.strike) * Math.PI) * (ENEMY_X - e.cx - 1.6); if(e.strike >= 1) e.strike = -1; }
      const bob = Math.sin(e.life * 3) * 0.03, rise = -0.6 + Math.min(1, e.life / 0.5) * 0.6 + e.feet();
      e.m.material.opacity = vis; e.m.position.set(e.cx + dx, rise + bob, e.cz);
      const flick = 0.55 + Math.sin(e.life * 23) * 0.12 + Math.sin(e.life * 37) * 0.08;
      e.glow.material.opacity = vis * flick; e.glow.position.set(e.cx + dx, rise + bob - 0.05, e.cz - 0.02);
      e.aura.material.opacity = 0.75 * vis * (0.85 + Math.sin(e.life * 6) * 0.15); e.aura.position.x = e.cx + dx;
      e.floorGlow.material.opacity = 0.8 * vis; e.floorGlow.position.x = e.cx + dx;
      e.pts.children[0].material.opacity = 0.5 * vis;
      const top = (e.m.scale.y || 2.2) * 0.98, halfW = (e.m.scale.x || 1.4) * 0.28;
      e.seeds.forEach((p, j)=>{
        p.y += p.v * dt; p.th += p.w * dt;
        if(p.y > top){ p.y = 0; p.r = Math.random(); }
        const h = p.y / top, taper = 1 - h * 0.5;
        const front = Math.sin(p.th) > 0.25;               // tongues in front of her sit wider so her face stays clear
        const rad = halfW * (0.95 + p.r * 0.55 + (front ? 0.75 : 0)) * taper;
        const sp = e.pts.children[j];
        sp.position.set(e.cx + dx + Math.cos(p.th) * rad, rise + p.y + 0.05, e.cz + Math.sin(p.th) * 0.35);
        const life = Math.sin(Math.min(1, h * 1.15) * Math.PI);  // grow, then shrink as it rises
        sp.scale.set(p.s * (0.6 + life * 0.6), p.s * 2.4 * (0.4 + life * 0.8), 1);
      });
      if(k >= 1){
        for(const o of [e.m, e.glow, e.aura, e.floorGlow]){ scene.remove(o); o.material.dispose(); if(o.geometry) o.geometry.dispose(); }
        scene.remove(e.pts); e.pts.children[0] && e.pts.children[0].material.dispose();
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
    renderer, ro, raf: ()=>raf, canvas, scene,
    attack(side){
      const atk = fighters[side], def = fighters[side === 'amy' ? 'enemy' : 'amy'];
      atk.lunge = 1;
      cam.focusTarget = def.baseX * 0.35; cam.zoomTarget = 1.3;
      setTimeout(()=>{ def.knock = 1; def.flash = 1; cam.shake = 0.18; burst(def.baseX, side === 'amy' ? 0xff7cc7 : new THREE.Color(enemyColor).getHex()); }, 160);
      setTimeout(()=>{ cam.focusTarget = 0; cam.zoomTarget = 0; }, 700);
    },
    special(side){
      const atk = fighters[side];
      atk.flash = 0.8;
      cam.orbitTarget = side === 'amy' ? -0.42 : 0.42; cam.zoomTarget = 2.4; cam.focusTarget = atk.baseX * 0.6;
      setTimeout(()=>{ cam.orbitTarget = 0; cam.zoomTarget = 0; cam.focusTarget = 0; }, 1150);
    },
    hit(side){ const f = fighters[side]; f.flash = 1; f.knock = 1; cam.shake = 0.15; burst(f.baseX, 0xffffff); },
    summon, summonStrike, transform, tick: tickExtras,
    defeat(side){ const f = fighters[side]; f.flash = 2; f.knock = 2; cam.shake = 0.25; for(let k=0;k<3;k++) setTimeout(()=>burst(f.baseX, 0xffffff), k*180); f.fade = true; }
  };
  return S;
}

export function disposeStage3D(){
  if(!S) return;
  cancelAnimationFrame(S.raf());
  S.ro.disconnect();
  S.scene.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose()); } });
  S.renderer.dispose();
  S.renderer.forceContextLoss();   // free the WebGL context; browsers cap how many can be alive
  S.canvas.remove();
  document.body.classList.remove('stage3d');
  S = null;
}

export const stage3d = {
  summon: (url, color, dur) => S && S.summon(url, color, dur),
  summonStrike: () => S && S.summonStrike(),
  transform: (url, done) => S ? S.transform(url, done) : (done && done()),
  defeat: side => S && S.defeat(side),
  attack: side => S && S.attack(side),
  special: side => S && S.special(side),
  hit: side => S && S.hit(side),
  active: () => !!S
};
