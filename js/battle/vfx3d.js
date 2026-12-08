// Independent 3D move effects: phones, receipts, boundary flags, barriers, love bombs,
// the Algorithm's halo and the Pattern's chains. They are separate models (never baked
// into a body), they work over 2D fighters as well as 3D ones, and they're cosmetic only.
import * as THREE from '../vendor/three.module.min.js';
import {loadGLB} from './models3d.js';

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
const fade = (prop, a) => prop.userData.mats.forEach(m => m.opacity = a);
const kill = (scene, prop) => { scene.remove(prop); prop.userData.mats.forEach(m => m.dispose()); };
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
  const recovery = (spec.markers && spec.markers.recovery) ?? Math.max(0.6, impact + 0.4);
  const impactColor = new THREE.Color((spec.vfx && spec.vfx.impact) || '#ffffff').getHex();
  // camera cue (reduced-motion mode skips it)
  if(!ctx.reduced && spec.camera){
    if(spec.camera === 'push'){ ctx.cam.zoomTarget = 1.7; ctx.cam.focusTarget = (atk.baseX + def.baseX) * 0.25; }
    else if(spec.camera === 'shake') setTimeout(() => { ctx.cam.shake = 0.24; }, impact * 1000);
    else if(spec.camera === 'closeUp') ctx.closeUp(side, Math.min(1.2, recovery));
  }
  if(spec.vfx && spec.vfx.trail === 'arc') sweepArc(ctx, atk, dir, impactColor, impact);
  for(const p of [spec.prop, spec.also].filter(Boolean)) runProp(ctx, p, atk, def, dir, impact, recovery, impactColor);
  return impact;
}

function runProp(ctx, p, atk, def, dir, impact, recovery, impactColor){
  const n = p.count || 1;
  for(let i = 0; i < n; i++){
    makeProp(p.file, p.size || 0.4, p.color).then(prop => {
      if(!ctx.alive()) return kill(ctx.scene, prop);
      ctx.scene.add(prop);
      const stagger = i * (p.mode === 'rise' ? 0.09 : 0.07);
      const m = p.mode || 'throw';
      let t = -stagger;
      const from = point(ctx, atk, p.anchor || 'hand'), to = point(ctx, def, 'chest');
      from.y += (i - (n - 1) / 2) * 0.18; to.y += (i - (n - 1) / 2) * 0.12;
      prop.visible = false;
      if(m === 'plant'){ prop.position.copy(point(ctx, atk, 'ground')); prop.rotation.y = dir > 0 ? 0 : Math.PI; }
      if(m === 'wave') prop.rotation.y = dir * Math.PI / 2;
      if(m === 'trap'){ prop.position.copy(point(ctx, def, 'overhead')); }
      if(m === 'rise'){ const s = point(ctx, def, 'chest'); prop.position.set(s.x + (i - (n - 1) / 2) * 0.32, -1.5, 0.15 + (i % 2) * 0.25); prop.rotation.z = (i - (n - 1) / 2) * 0.18; }
      let landed = false;
      ctx.addFx(dt => {
        t += dt; if(t < 0) return true; prop.visible = true;
        if(m === 'throw' || m === 'lob'){
          const dur = m === 'lob' ? Math.max(impact, 0.5) : Math.max(impact, 0.14);
          const k = Math.min(1, t / dur);
          prop.position.lerpVectors(from, to, k);
          prop.position.y += m === 'lob' ? Math.sin(k * Math.PI) * 0.75 : Math.sin(k * Math.PI) * 0.25;
          prop.rotation.z += dt * (m === 'lob' ? 4 : 16) * dir; prop.rotation.x += dt * 5;
          if(k >= 1 && !landed){ landed = true; ctx.burst(def.baseX, impactColor); if(m === 'lob') ctx.burst(def.baseX, 0xffffff); }
          if(landed){ const a = 1 - (t - dur) / 0.2; prop.scale.setScalar(1 + (t - dur) * 3); fade(prop, Math.max(0, a)); if(a <= 0){ kill(ctx.scene, prop); return false; } }
          return true;
        }
        if(m === 'plant'){
          const up = ease(t / 0.22), out = t > recovery ? ease((t - recovery) / 0.3) : 0;
          prop.position.y = -p.size * (1 - up) - out * p.size;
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
        if(m === 'trap'){
          const s = point(ctx, def, 'overhead'), e = point(ctx, def, 'chest'), k = ease(t / Math.max(impact, 0.3));
          prop.position.lerpVectors(s, e, k); prop.rotation.y += dt * 4;
          prop.scale.setScalar(1.15 - k * 0.45);
          if(k >= 1 && !landed){ landed = true; ctx.burst(def.baseX, impactColor); }
          const out = t > recovery ? (t - recovery) / 0.3 : 0; fade(prop, 1 - out);
          if(out >= 1){ kill(ctx.scene, prop); return false; }
          return true;
        }
        if(m === 'rise'){
          // chains burst up out of the floor around the target, up to chest height
          const k = ease(t / Math.max(impact, 0.3)), topY = point(ctx, def, 'chest').y * 0.85;
          prop.position.y = -1.5 + k * (1.5 + topY);
          prop.rotation.y += dt * 2;
          if(k >= 1 && !landed){ landed = true; if(i === 0) ctx.burst(def.baseX, impactColor); }
          const out = t > recovery ? (t - recovery) / 0.35 : 0;
          if(out > 0) prop.position.y -= out * 1.2;
          fade(prop, 1 - out);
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
  const n = spec.ring || 1;
  for(let i = 0; i < n; i++){
    makeProp(spec.file, spec.size, spec.color).then(prop => {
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
