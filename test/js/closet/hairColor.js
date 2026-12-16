// Hair colour for the salon styles (Crown & Coil). A style keeps its own painted strands; choosing a colour re-paints
// them: each texel's brightness (dark roots and shadows up to pale highlights) is mapped onto a ramp of the chosen
// colour, so the strand texture survives and black hair can become blonde. 'original' leaves the model's own paint.
// The colour lives on the outfit as outfit.hairColor and reaches the 3D pieces through partsForOutfit (closet3d.js)
// and equipPart's `tint` option (battle/models3d.js), so the closet, the salon, photos and battles all show it.
//
// Her own baked afro (amy_hair_001) is part of her head model, not a separate piece, so it keeps its natural colour.
import * as THREE from '../vendor/three.module.min.js';

// ramp: four stops, darkest shadow -> base -> lit -> highlight. streak: an optional second ramp for the brightest strands.
export const HAIR_COLORS = [
  {id: 'original', en: 'Original', ja: 'オリジナル'},
  {id: 'black', en: 'Black', ja: 'ブラック', ramp: ['#040405', '#141317', '#33323b', '#858594']},
  {id: 'brown', en: 'Brown', ja: 'ブラウン', ramp: ['#120905', '#3a2015', '#6a3f27', '#b58660']},
  {id: 'auburn', en: 'Auburn', ja: 'オーバーン', ramp: ['#1b0604', '#5a1a0d', '#96381a', '#da8855']},
  {id: 'red', en: 'Red', ja: 'レッド', ramp: ['#260205', '#840e15', '#c91f25', '#ff7668']},
  {id: 'honey_blonde', en: 'Honey Blonde', ja: 'ハニーブロンド', ramp: ['#472c10', '#9c6a27', '#d6a245', '#f6dc98']},
  {id: 'brown_blonde', en: 'Brown with Blonde Highlights', ja: 'ブラウン＋ブロンドハイライト', ramp: ['#120905', '#3a2015', '#6a3f27', '#b58660'], streak: ['#9c6a27', '#dcae52', '#f8e2a4']},
  {id: 'pink', en: 'Pink', ja: 'ピンク', ramp: ['#44092a', '#b93377', '#ee66a5', '#ffc3dc']},
  {id: 'purple', en: 'Purple', ja: 'パープル', ramp: ['#1a0734', '#551d98', '#8643d2', '#d0a5ff']},
  {id: 'blue', en: 'Blue', ja: 'ブルー', ramp: ['#051036', '#183a9f', '#3b72e0', '#a6c9ff']},
  {id: 'green', en: 'Green', ja: 'グリーン', ramp: ['#031f0d', '#0e642f', '#2ca653', '#a3ecb1']},
];
export const hairColor = id => HAIR_COLORS.find(c => c.id === id) || HAIR_COLORS[0];
/** the colour to show on a card or swatch (the ramp's lit stop); null for 'original' */
export const hairSwatch = id => { const c = hairColor(id); return c.ramp ? c.ramp[2] : null; };

const STOPS = [0, 0.4, 0.75, 1];
function hex(h){ return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function rampAt(ramp, t, stops = STOPS){
  const c = ramp.map(hex);
  for(let i = 1; i < c.length; i++) if(t <= stops[i] || i === c.length - 1){
    const k = Math.min(1, Math.max(0, (t - stops[i - 1]) / (stops[i] - stops[i - 1])));
    return [0, 1, 2].map(j => c[i - 1][j] + (c[i][j] - c[i - 1][j]) * k);
  }
  return c[c.length - 1];
}

const painted = new Map();   // source image + colour -> recoloured texture (shared by every copy of the piece)
function repaint(map, def){
  const key = map.source.uuid + '|' + def.id;
  if(painted.has(key)) return painted.get(key);
  const img = map.image, w = Math.min(img.width || 1024, 1024), h = Math.min(img.height || 1024, 1024);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', {willReadFrequently: true}); cx.drawImage(img, 0, 0, w, h);
  const im = cx.getImageData(0, 0, w, h), d = im.data, n = w * h;
  // how bright this style's paint runs: the 3rd and 97th percentile become the ends of the ramp
  const hist = new Uint32Array(256);
  for(let i = 0; i < n * 4; i += 4) hist[(d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8]++;
  let lo = 0, hi = 255, acc = 0;
  for(let v = 0; v < 256; v++){ acc += hist[v]; if(acc >= n * 0.03){ lo = v; break; } }
  acc = 0; for(let v = 255; v >= 0; v--){ acc += hist[v]; if(acc >= n * 0.03){ hi = v; break; } }
  if(hi - lo < 24){ lo = Math.max(0, lo - 12); hi = Math.min(255, hi + 12); }
  const lut = new Uint8ClampedArray(256 * 3);
  for(let v = 0; v < 256; v++){
    const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    let c = rampAt(def.ramp, t);
    if(def.streak){                                   // the brightest strands take the highlight colour
      const k = Math.min(1, Math.max(0, (t - 0.55) / 0.22)), s = rampAt(def.streak, Math.min(1, Math.max(0, (t - 0.55) / 0.45)), [0, 0.5, 1]);
      const e = k * k * (3 - 2 * k); c = c.map((x, j) => x + (s[j] - x) * e);
    }
    lut[v * 3] = c[0]; lut[v * 3 + 1] = c[1]; lut[v * 3 + 2] = c[2];
  }
  for(let i = 0; i < n * 4; i += 4){ const v = ((d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8) * 3; d[i] = lut[v]; d[i + 1] = lut[v + 1]; d[i + 2] = lut[v + 2]; }
  cx.putImageData(im, 0, 0);
  const tex = map.clone(); tex.source = new THREE.Source(cv); tex.needsUpdate = true;   // same wrapping, flip and transform as the original
  painted.set(key, tex);
  return tex;
}

// The roots liner has no texture: it is painted per vertex in the style's own root colour, fading into her skin at
// the hairline. The fade is kept: each vertex moves by the same amount of the new root colour as it had of the old.
function repaintRoots(mesh, def){
  const src = mesh.geometry.attributes.color; if(!src) return;
  const geo = mesh.geometry.clone(), col = geo.attributes.color, n = col.count;   // the geometry is shared between copies of the piece
  const r = new Float32Array(n), g = new Float32Array(n), b = new Float32Array(n);
  for(let i = 0; i < n; i++){ r[i] = col.getX(i); g[i] = col.getY(i); b[i] = col.getZ(i); }
  const med = a => { const s = Float32Array.from(a).sort(); return s[s.length >> 1]; };
  const root = [med(r), med(g), med(b)];
  let far = 0; const dist = new Float32Array(n);
  for(let i = 0; i < n; i++){ dist[i] = Math.hypot(r[i] - root[0], g[i] - root[1], b[i] - root[2]); if(dist[i] > far) far = dist[i]; }
  const to = new THREE.Color(`rgb(${rampAt(def.ramp, 0.2).map(v => Math.round(v)).join(',')})`);   // roots sit a little darker than the lengths; THREE.Color gives linear values, like the stored ones
  for(let i = 0; i < n; i++){
    const hair = far > 1e-4 ? 1 - Math.min(1, dist[i] / far) : 1;
    col.setXYZ(i, r[i] + (to.r - root[0]) * hair, g[i] + (to.g - root[1]) * hair, b[i] + (to.b - root[2]) * hair);
  }
  col.needsUpdate = true; mesh.geometry = geo;
}

/** Re-paint a hair piece (the object equipPart just cloned, with materials of its own) in the given colour. */
export function tintHair(root, colorId){
  const def = hairColor(colorId); if(!def.ramp || typeof document === 'undefined') return;
  root.traverse(o => {
    if(!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    let textured = false;
    for(const m of mats) if(m && m.map && m.map.image){ try { m.map = repaint(m.map, def); m.needsUpdate = true; textured = true; } catch(err){ console.warn('hair colour failed', err); } }
    if(!textured) repaintRoots(o, def);
  });
}
