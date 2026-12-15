// Props for the red flags, part two: Adrian, Ivy, Simone, Camila and Evan, and the two bosses
// (Amber, Dec 14: five props each, four regular moves and the big one).
// Drawn in code like the rest (js/battle/propsExtra.js has the drawing kit and the format).
import {drawKit} from './propsExtra.js';

export function redFlagsGlow2(h){
  const {glow, rrect, heartPath, neon, INK, GOLD, T, lit, write, ell, sparkle, F, K, E, R, P, heart} = drawKit(h);
  return {
    // ---------- Adrian ----------
    balloon: {aspect: 0.7, add: false, color: '#ff4f8b', tex: T('balloon', 170, 250, (g, W, H, col) => {
      glow(g, 85, 90, 100, col, 0.6);
      K(g, 'rgba(255,255,255,.85)', 3, 'M85 138 q-16 28 0 54 q16 26 0 54');
      lit(g, col, 18, () => heart(g, col, 85, 96, 78)); P(g, col, [[85, 124], [76, 140], [94, 140]]);
      E(g, 'rgba(255,255,255,.55)', 54, 58, 13, 20, 0.5);
    })},
    ring: {aspect: 1, add: false, color: '#ffd36b', tex: T('ring', 230, 230, (g, W, H, col) => {
      glow(g, 115, 104, 112, col, 0.6);
      lit(g, col, 14, () => { F(g, '#9a2c50', 'M38 130 L54 58 L176 58 L192 130 Z'); R(g, '#7a1f3b', 38, 128, 154, 80, 12); });
      R(g, '#fffaf2', 58, 118, 114, 26, 7); K(g, col, 9, 'M96 122 a19 19 0 1 1 38 0');
      lit(g, '#ffffff', 16, () => P(g, '#c8f1ff', [[115, 58], [98, 78], [115, 102], [132, 78]])); K(g, '#ffffff', 2, 'M98 78 L132 78 M115 58 L115 102');
      sparkle(g, [[146, 50, 7], [84, 44, 4]]);
    })},
    bouquet: {aspect: 0.8, add: false, color: '#ff5a8f', tex: T('bouquet', 200, 250, (g, W, H, col) => {
      glow(g, 100, 100, 112, col, 0.55);
      E(g, '#5f9a48', 46, 104, 24, 11, 0.7); E(g, '#5f9a48', 154, 104, 24, 11, -0.7);
      P(g, '#fffaf2', [[56, 118], [144, 118], [114, 242], [86, 242]]); P(g, '#eadfce', [[100, 118], [144, 118], [114, 242], [100, 242]]);
      lit(g, col, 14, () => [[66, 86], [134, 86], [100, 56], [100, 106], [72, 48], [128, 48]].forEach(([x, y]) => E(g, col, x, y, 27)));
      [[66, 86], [134, 86], [100, 56], [100, 106], [72, 48], [128, 48]].forEach(([x, y]) => E(g, '#ffe36b', x, y, 8));
      K(g, '#c77dff', 8, 'M80 168 L120 168 M100 168 l-16 22 M100 168 l16 22');
    })},
    chocolates: {aspect: 1.1, add: false, color: '#e63946', tex: T('chocolates', 240, 218, (g, W, H, col) => {
      glow(g, 120, 104, 116, col, 0.55);
      lit(g, col, 16, () => heart(g, col, 120, 104, 104)); heart(g, '#ffd9de', 120, 102, 84);
      [[78, 82, '#5a3a22'], [120, 72, '#f4e3c1'], [162, 82, '#8a5a3c'], [98, 118, '#f4e3c1'], [142, 118, '#5a3a22'], [120, 152, '#8a5a3c']].forEach(([x, y, c]) => { E(g, c, x, y, 15); K(g, c === '#f4e3c1' ? '#c9ae6c' : '#c98b5a', 3, `M${x - 7} ${y - 1} q4 -9 8 0 q3 6 7 -2`); });
      K(g, GOLD, 5, 'M44 44 Q120 96 196 44');
    })},

    // ---------- Ivy ----------
    tumbleweed: {aspect: 1.1, add: false, color: '#d9b877', tex: T('tumbleweed', 250, 228, (g, W, H, col) => {
      glow(g, 130, 112, 110, col, 0.5);
      K(g, 'rgba(255,255,255,.6)', 4, 'M4 150 L34 150 M0 176 L26 176 M10 124 L30 124');
      lit(g, col, 12, () => { for(let k = 0; k < 9; k++){ g.strokeStyle = k % 2 ? col : '#b3925a'; g.lineWidth = 4; ell(g, 136, 112, 82 - k * 3, 30 + k * 7, k * 0.42); g.stroke(); } });
      K(g, '#b3925a', 3, 'M70 80 l-14 -12 M198 70 l14 -14 M190 170 l16 10 M80 160 l-12 14');
    })},
    quill: {aspect: 0.7, add: false, color: '#b9a3ff', tex: T('quill', 180, 256, (g, W, H, col) => {
      glow(g, 96, 110, 112, col, 0.55);
      lit(g, col, 16, () => F(g, col, 'M152 12 Q58 38 48 150 L38 208 L62 172 Q152 132 152 12 Z'));
      K(g, 'rgba(255,255,255,.5)', 2, 'M126 50 L84 70 M132 80 L76 104 M124 110 L66 136 M100 142 L58 164');
      K(g, '#ffffff', 3, 'M152 12 Q92 92 36 236'); P(g, INK, [[36, 236], [28, 252], [46, 242]]); E(g, INK, 66, 246, 6, 4); E(g, INK, 88, 238, 3);
    })},
    umbrella: {aspect: 1, add: false, color: '#8a6bd6', tex: T('umbrella', 240, 240, (g, W, H, col) => {
      glow(g, 120, 100, 118, col, 0.5);
      K(g, '#d9d9e6', 6, 'M120 30 L120 206 Q120 226 100 226 Q84 226 84 210'); R(g, '#d9d9e6', 116, 14, 8, 20, 4);
      lit(g, col, 16, () => F(g, col, 'M18 122 Q18 30 120 30 Q222 30 222 122 Q196 100 170 122 Q145 100 120 122 Q95 100 70 122 Q44 100 18 122 Z'));
      K(g, 'rgba(0,0,0,.2)', 3, 'M120 30 Q92 70 70 122 M120 30 Q148 70 170 122'); K(g, 'rgba(255,255,255,.5)', 5, 'M46 78 Q66 48 96 40');
    })},
    tarot: {aspect: 0.62, add: false, color: '#b9a3ff', tex: T('tarot', 160, 256, (g, W, H, col, label) => {
      glow(g, 80, 128, 112, col, 0.55);
      lit(g, col, 16, () => R(g, '#33245a', 18, 14, 124, 228, 12));
      g.strokeStyle = GOLD; g.lineWidth = 3; rrect(g, 28, 24, 104, 208, 8); g.stroke();
      F(g, GOLD, 'M94 70 a38 38 0 1 0 0 76 a52 52 0 0 1 0 -76 Z');
      [[52, 62, 4], [112, 84, 3], [104, 150, 4], [50, 160, 3]].forEach(([x, y, r]) => E(g, GOLD, x, y, r));
      write(g, label || 'THE MOON', 80, 204, 92, 16, GOLD);
    })},
    moon: {aspect: 1, add: true, color: '#fff3c4', tex: T('moon', 240, 240, (g, W, H, col) => {
      glow(g, 112, 120, 118, col, 0.7);
      lit(g, col, 24, () => F(g, '#fff9de', 'M150 26 a94 94 0 1 0 0 188 a124 124 0 0 1 0 -188 Z'));
      [[186, 150, 7], [204, 178, 5], [176, 196, 6], [214, 208, 4], [196, 224, 5]].forEach(([x, y, r]) => E(g, '#e0a35c', x, y, r));
      sparkle(g, [[196, 56, 5], [222, 104, 3]]);
    })},

    // ---------- Simone ----------
    goldstar: {aspect: 1, add: false, color: '#ffd36b', tex: T('goldstar', 240, 240, (g, W, H, col) => {
      glow(g, 120, 124, 118, col, 0.7);
      const pts = []; for(let k = 0; k < 10; k++){ const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 44 : 104; pts.push([120 + Math.cos(a) * r, 126 + Math.sin(a) * r]); }
      lit(g, col, 20, () => { const gr = g.createLinearGradient(40, 30, 200, 220); gr.addColorStop(0, '#fff6cf'); gr.addColorStop(0.5, col); gr.addColorStop(1, '#b8801f'); P(g, gr, pts); });
      P(g, 'rgba(255,255,255,.4)', [[120, 22], [120, 126], [78, 112], [95, 92]]); sparkle(g, [[176, 60, 6]]);
    })},
    tissue: {aspect: 1.15, add: false, color: '#9fd0ff', tex: T('tissue', 240, 208, (g, W, H, col) => {
      glow(g, 120, 120, 116, col, 0.5);
      lit(g, '#ffffff', 14, () => F(g, '#ffffff', 'M88 98 Q76 40 108 28 Q118 56 134 22 Q164 44 150 98 Z'));
      lit(g, col, 14, () => R(g, col, 28, 92, 184, 100, 14)); E(g, '#fffaf2', 120, 96, 46, 10);
      [[60, 130], [100, 156], [150, 128], [184, 160], [70, 172]].forEach(([x, y]) => E(g, 'rgba(255,255,255,.55)', x, y, 7));
      F(g, '#ffffff', 'M92 96 Q96 70 120 78 Q140 66 146 96 Z');
    })},
    scale: {aspect: 1.1, add: false, color: '#e9c46a', tex: T('scale', 250, 228, (g, W, H, col) => {
      glow(g, 125, 112, 120, col, 0.55);
      lit(g, col, 14, () => { K(g, col, 9, 'M125 40 L125 198 M38 76 L212 50'); R(g, col, 78, 196, 94, 18, 7); E(g, col, 125, 38, 13); });
      K(g, col, 3, 'M38 76 L14 140 M38 76 L62 140 M212 50 L188 112 M212 50 L236 112');
      F(g, col, 'M8 140 Q38 172 68 140 Z'); F(g, col, 'M182 112 Q212 144 242 112 Z');
    })},

    // ---------- Camila ----------
    discoball: {aspect: 0.8, add: false, color: '#d9d9e6', tex: T('discoball', 200, 250, (g, W, H, col) => {
      glow(g, 100, 136, 110, '#ff9ec7', 0.55);
      K(g, '#ffffff', 3, 'M100 0 L100 52');
      lit(g, '#ffffff', 18, () => { const gr = g.createRadialGradient(74, 104, 8, 100, 136, 90); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#8f8fa2'); E(g, gr, 100, 136, 86); });
      K(g, 'rgba(60,50,80,.4)', 2, 'M14 136 L186 136 M24 96 Q100 112 176 96 M24 176 Q100 160 176 176 M100 50 L100 222 M60 60 Q40 136 60 212 M140 60 Q160 136 140 212');
      [[70, 100, '#ff5ad8'], [128, 86, '#5ad1ff'], [150, 150, '#ffe36b'], [84, 170, '#5aff8f'], [118, 196, '#ff5ad8'], [44, 142, '#5ad1ff']].forEach(([x, y, c]) => R(g, c, x - 8, y - 8, 16, 16, 3));
      sparkle(g, [[44, 70, 7], [170, 96, 5], [150, 210, 6]]);
    })},
    tag: {aspect: 1.5, add: false, color: '#ffe9a8', tex: T('tag', 270, 180, (g, W, H, col, label) => {
      glow(g, 140, 96, 130, col, 0.5);
      K(g, '#ffffff', 3, 'M58 96 Q24 62 8 18');
      g.save(); g.translate(140, 96); g.rotate(-0.1);
      lit(g, col, 14, () => F(g, col, 'M-78 -52 L102 -52 Q114 -52 114 -40 L114 40 Q114 52 102 52 L-78 52 L-122 0 Z'));
      E(g, '#3a3344', -86, 0, 9); write(g, label || 'NO LABELS', 18, 2, 164, 30, INK); K(g, '#e63946', 5, 'M-62 6 L100 -6');
      g.restore();
    })},
    lipstick: {aspect: 0.45, add: false, color: '#ff2f6d', tex: T('lipstick', 116, 256, (g, W, H, col) => {
      glow(g, 58, 110, 96, col, 0.6);
      lit(g, col, 16, () => F(g, col, 'M38 122 L38 60 Q38 38 78 24 L78 122 Z')); R(g, 'rgba(255,255,255,.4)', 44, 56, 7, 60, 3);
      R(g, GOLD, 26, 120, 64, 28, 5); R(g, '#4a4656', 30, 146, 56, 100, 8); R(g, 'rgba(255,255,255,.25)', 36, 152, 8, 88, 4);
    })},

    // ---------- Evan ----------
    halo: {aspect: 1.9, add: true, color: '#ffe36b', tex: T('halo', 270, 142, (g, W, H, col) => {
      glow(g, 135, 71, 130, col, 0.6);
      neon(g, col, 13, () => { g.beginPath(); g.ellipse(135, 71, 104, 34, 0, 0, Math.PI * 2); });
      sparkle(g, [[44, 40, 6], [230, 96, 5], [150, 22, 4]]);
    })},
    fedora: {aspect: 1.5, add: false, color: '#8f7fb0', tex: T('fedora', 270, 180, (g, W, H, col) => {
      glow(g, 135, 100, 130, col, 0.5);
      lit(g, col, 14, () => { E(g, '#6b5c8a', 135, 134, 122, 26); F(g, col, 'M60 132 Q56 50 104 44 Q135 64 166 44 Q214 50 210 132 Z'); });
      F(g, '#e63946', 'M60 112 L210 112 L210 132 L60 132 Z'); K(g, 'rgba(0,0,0,.28)', 4, 'M108 50 Q135 76 162 50'); K(g, 'rgba(255,255,255,.35)', 5, 'M72 100 Q70 64 98 54');
    })},
    sheep: {aspect: 1.1, add: false, color: '#cfe6ff', tex: T('sheep', 240, 218, (g, W, H, col) => {
      glow(g, 126, 110, 116, col, 0.55);
      [[96, 168], [126, 172], [156, 168], [182, 162]].forEach(([x, y]) => R(g, '#3a3344', x, y, 12, 40, 5));
      lit(g, col, 14, () => [[110, 78, 36], [156, 70, 38], [194, 96, 32], [184, 136, 34], [140, 150, 38], [98, 132, 34], [140, 108, 44]].forEach(([x, y, r]) => E(g, '#fffaf2', x, y, r)));
      E(g, '#3a3344', 58, 112, 30, 34); E(g, '#3a3344', 34, 92, 14, 8, -0.5); E(g, '#3a3344', 84, 90, 14, 8, 0.5);
      // not quite a sheep: yellow slit eyes and two small fangs
      E(g, '#ffe36b', 46, 108, 7, 5, 0.3); E(g, '#ffe36b', 70, 108, 7, 5, -0.3); E(g, INK, 46, 108, 2, 5); E(g, INK, 70, 108, 2, 5);
      P(g, '#ffffff', [[50, 132], [56, 132], [53, 142]]); P(g, '#ffffff', [[62, 132], [68, 132], [65, 142]]);
    })},

    // ---------- The Algorithm ----------
    like: {aspect: 1.4, add: false, color: '#ff3b6b', tex: T('like', 260, 186, (g, W, H, col, label) => {
      glow(g, 130, 86, 126, col, 0.6);
      lit(g, col, 18, () => { R(g, col, 20, 26, 220, 112, 44); P(g, col, [[112, 132], [130, 170], [148, 132]]); });
      heart(g, '#ffffff', 76, 90, 30); write(g, label || '99+', 166, 84, 110, 58, '#ffffff');
    })},
    bell: {aspect: 0.9, add: false, color: '#ffd36b', tex: T('bell', 210, 234, (g, W, H, col, label) => {
      glow(g, 105, 116, 112, col, 0.6);
      K(g, col, 5, 'M18 60 q-10 30 0 60 M192 60 q10 30 0 60');
      E(g, col, 105, 28, 13); E(g, '#b8801f', 105, 192, 18);
      lit(g, col, 16, () => F(g, col, 'M105 32 Q160 36 164 112 Q166 152 192 174 L18 174 Q44 152 46 112 Q50 36 105 32 Z'));
      K(g, 'rgba(255,255,255,.55)', 6, 'M70 70 Q72 110 62 140');
      E(g, '#ff3b3b', 162, 54, 26); write(g, label || '9', 162, 56, 36, 30, '#ffffff');
    })},
    mousetrap: {aspect: 1.5, add: false, color: '#c9955a', tex: T('mousetrap', 270, 180, (g, W, H, col) => {
      glow(g, 135, 104, 130, '#ff3b6b', 0.5);
      lit(g, '#ff3b6b', 14, () => R(g, col, 22, 98, 226, 58, 9));
      K(g, 'rgba(90,50,20,.35)', 2, 'M30 116 L240 116 M30 138 L240 138');
      K(g, '#d9d9e6', 7, 'M58 102 L58 56 L200 56 L200 102'); K(g, '#d9d9e6', 5, 'M70 102 q-10 -18 0 -26 q10 8 0 26 M84 102 q-10 -18 0 -26 q10 8 0 26');
      R(g, '#8f8f9c', 118, 106, 66, 26, 5); heart(g, '#ff3b6b', 151, 108, 24);
    })},

    // ---------- The Pattern ----------
    brokenheart: {aspect: 1.05, add: true, color: '#ff2a4a', tex: T('brokenheart', 240, 228, (g, W, H, col) => {
      glow(g, 120, 104, 118, col, 0.8);
      lit(g, col, 24, () => heart(g, col, 120, 104, 100));
      K(g, '#2a060e', 9, 'M120 50 l-20 38 l30 26 l-24 34 l14 34'); K(g, '#ffd9de', 3, 'M124 50 l-20 38 l30 26 l-24 34 l14 34');
    })},
    musicbox: {aspect: 1.2, add: false, color: '#b06bff', tex: T('musicbox', 250, 208, (g, W, H, col) => {
      glow(g, 125, 112, 120, col, 0.55);
      [[66, 26], [100, 12]].forEach(([x, y]) => { E(g, '#ffffff', x, y, 8, 6, -0.3); K(g, '#ffffff', 3, `M${x + 7} ${y} L${x + 7} ${y - 22}`); });
      lit(g, col, 14, () => { P(g, '#7a5490', [[34, 106], [52, 40], [232, 40], [214, 106]]); R(g, '#5d3d70', 34, 104, 180, 86, 10); });
      K(g, GOLD, 3, 'M124 104 L124 76'); heart(g, '#ff5a8f', 124, 66, 16);
      K(g, GOLD, 5, 'M214 146 L238 146 L238 124'); E(g, GOLD, 238, 120, 7); g.strokeStyle = GOLD; g.lineWidth = 3; rrect(g, 48, 118, 152, 58, 6); g.stroke();
    })},
    eraser: {aspect: 1.6, add: false, color: '#ff9ec7', tex: T('eraser', 270, 170, (g, W, H, col) => {
      glow(g, 135, 80, 126, col, 0.5);
      K(g, 'rgba(255,255,255,.75)', 6, 'M150 146 L260 146'); K(g, 'rgba(255,255,255,.25)', 6, 'M40 146 L140 146');
      [[120, 136, 4], [96, 150, 3], [136, 156, 3]].forEach(([x, y, r]) => E(g, col, x, y, r));
      g.save(); g.translate(128, 76); g.rotate(-0.32);
      lit(g, col, 14, () => R(g, col, -96, -36, 120, 72, 12)); R(g, '#7fa8ff', 10, -36, 86, 72, 12); R(g, '#7fa8ff', 10, -36, 20, 72, 0); R(g, 'rgba(255,255,255,.35)', -86, -28, 90, 10, 5);
      g.restore();
    })}
  };
}
