// Props for the red flags, part one: Jay, Connor, Ethan, Terrence, Dante, Joey, Marquis, Reggie, Derrick, Victor,
// Lucien, Roman, Nico, Blake and Julian (Amber, Dec 14: five props each, four regular moves and the big one).
// Drawn in code like the rest (js/battle/propsExtra.js has the drawing kit and the format).
import {drawKit} from './propsExtra.js';

export function redFlagsGlow(h){
  const {glow, rrect, neon, INK, GOLD, T, lit, write, ell, sparkle, F, K, E, R, P, heart} = drawKit(h);
  return {
    // ---------- Jay ----------
    alarmclock: {aspect: 1, add: false, color: '#ff5a6e', tex: T('alarmclock', 230, 230, (g, W, H, col, label) => {
      glow(g, 115, 124, 112, col, 0.55);
      K(g, col, 11, 'M64 196 L48 216 M166 196 L182 216'); R(g, '#c9c9d4', 107, 18, 16, 24, 5);
      E(g, col, 60, 50, 25); E(g, col, 170, 50, 25);
      lit(g, col, 16, () => E(g, col, 115, 126, 86)); E(g, '#fffdf5', 115, 126, 70);
      K(g, INK, 7, 'M115 126 L115 76 M115 126 L152 104'); E(g, INK, 115, 126, 7);
      write(g, label || '2 AM', 115, 166, 84, 24, col);
    })},
    pillow: {aspect: 1.4, add: false, color: '#e8e4ff', tex: T('pillow', 270, 194, (g, W, H, col) => {
      glow(g, 135, 100, 130, col, 0.5);
      lit(g, col, 16, () => F(g, col, 'M34 40 Q135 22 236 40 Q254 97 236 154 Q135 172 34 154 Q16 97 34 40 Z'));
      K(g, 'rgba(60,40,110,.22)', 4, 'M60 62 Q84 96 62 132 M210 62 Q186 96 208 132 M96 52 Q135 64 174 52');
      write(g, 'z', 196, 44, 30, 34, '#7fa8ff'); write(g, 'z', 222, 22, 24, 24, '#7fa8ff');
    })},
    ramen: {aspect: 0.85, add: false, color: '#ff8a4a', tex: T('ramen', 200, 236, (g, W, H, col) => {
      glow(g, 100, 130, 110, col, 0.55);
      K(g, '#8a5a3c', 6, 'M126 12 L98 86 M146 18 L114 86');
      K(g, '#ffd36b', 8, 'M52 80 q11 -34 22 0 q11 -34 22 0 q11 -34 22 0 q11 -34 22 0');
      lit(g, col, 14, () => F(g, '#fffaf2', 'M32 86 L168 86 L150 224 L50 224 Z'));
      F(g, col, 'M38 126 L162 126 L156 178 L44 178 Z'); E(g, '#e9d9c6', 100, 86, 70, 13);
      K(g, '#fffaf2', 5, 'M70 142 q10 12 20 0 q10 -12 20 0 q10 12 20 0');
    })},
    door: {aspect: 0.62, add: false, color: '#ffe9a8', tex: T('door', 160, 256, (g, W, H, col) => {
      glow(g, 80, 128, 118, col, 0.7);
      R(g, '#5a3a22', 18, 12, 124, 236, 6);
      lit(g, col, 26, () => R(g, col, 30, 24, 100, 224));
      P(g, '#9a6a44', [[30, 24], [96, 44], [96, 232], [30, 248]]); P(g, 'rgba(0,0,0,.16)', [[40, 44], [86, 58], [86, 128], [40, 124]]); P(g, 'rgba(0,0,0,.16)', [[40, 140], [86, 142], [86, 218], [40, 230]]);
      E(g, GOLD, 84, 136, 7);
    })},

    // ---------- Connor ----------
    magazine: {aspect: 0.78, add: false, color: '#ff5ad8', tex: T('magazine', 196, 250, (g, W, H, col, label) => {
      glow(g, 98, 125, 114, col, 0.5);
      lit(g, col, 14, () => R(g, col, 26, 18, 144, 214, 8));
      write(g, label || 'ICON', 98, 52, 124, 44, '#ffffff');
      E(g, '#fffaf2', 98, 122, 30); F(g, '#fffaf2', 'M50 232 Q50 164 98 164 Q146 164 146 232 Z');
      E(g, '#ffe36b', 148, 92, 17); write(g, '#1', 148, 93, 26, 16, INK);
    })},
    shield: {aspect: 0.86, add: false, color: '#7fa8ff', tex: T('shield', 210, 244, (g, W, H, col) => {
      glow(g, 105, 118, 116, col, 0.55);
      lit(g, col, 16, () => { const gr = g.createLinearGradient(20, 20, 190, 220); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#9a9aae'); F(g, gr, 'M105 14 L190 44 Q194 152 105 232 Q16 152 20 44 Z'); });
      F(g, col, 'M105 40 L168 62 Q170 142 105 202 Q40 142 42 62 Z');
      K(g, '#ffffff', 11, 'M74 118 l22 24 l42 -50'); K(g, 'rgba(255,255,255,.7)', 5, 'M40 56 L100 34');
    })},
    violin: {aspect: 0.5, add: false, color: '#c9793f', tex: T('violin', 130, 260, (g, W, H, col) => {
      glow(g, 65, 160, 104, col, 0.55);
      R(g, '#5a3a22', 58, 22, 14, 96, 3); E(g, '#5a3a22', 65, 18, 12);
      lit(g, col, 14, () => { E(g, col, 65, 198, 46, 50); E(g, col, 65, 126, 36, 38); });
      g.save(); g.globalCompositeOperation = 'destination-out'; E(g, '#000', 14, 160, 12, 14); E(g, '#000', 116, 160, 12, 14); g.restore();
      K(g, INK, 3, 'M46 164 q-6 14 2 28 M84 164 q6 14 -2 28'); R(g, '#2a1a10', 52, 222, 26, 16, 5);
      K(g, 'rgba(255,255,255,.8)', 1.5, 'M60 24 L60 228 M65 24 L65 228 M70 24 L70 228');
      K(g, '#f4e3c1', 5, 'M8 236 L122 70');
    })},

    // ---------- Ethan ----------
    mug: {aspect: 1.15, add: false, color: '#ffcf6b', tex: T('mug', 240, 208, (g, W, H, col, label) => {
      glow(g, 110, 116, 112, col, 0.55);
      K(g, 'rgba(255,255,255,.85)', 5, 'M84 38 q-12 -14 0 -30 M120 38 q-12 -14 0 -30');
      K(g, '#fffaf2', 17, 'M170 86 q46 0 46 36 q0 36 -46 36');
      lit(g, col, 14, () => R(g, '#fffaf2', 38, 50, 134, 142, 18)); E(g, '#6b4630', 105, 58, 60, 11);
      write(g, label || '#1', 105, 128, 112, 54, '#e63946');
    })},
    briefcase: {aspect: 1.25, add: false, color: '#b9793f', tex: T('briefcase', 250, 200, (g, W, H, col) => {
      glow(g, 125, 112, 120, col, 0.5);
      K(g, '#5a3a22', 12, 'M96 58 L96 36 Q96 24 108 24 L142 24 Q154 24 154 36 L154 58');
      lit(g, col, 14, () => R(g, col, 22, 54, 206, 130, 16));
      R(g, '#5a3a22', 22, 102, 206, 14); R(g, GOLD, 68, 94, 24, 30, 5); R(g, GOLD, 158, 94, 24, 30, 5);
      R(g, 'rgba(255,255,255,.22)', 34, 64, 150, 10, 5);
    })},
    battery: {aspect: 1.9, add: false, color: '#ff3b3b', tex: T('battery', 280, 148, (g, W, H, col, label) => {
      glow(g, 136, 74, 130, col, 0.5);
      lit(g, col, 14, () => { R(g, '#2b2230', 22, 30, 214, 88, 18); g.strokeStyle = '#ffffff'; g.lineWidth = 10; rrect(g, 22, 30, 214, 88, 18); g.stroke(); });   // a dark shell, so it reads against a bright office too
      R(g, '#ffffff', 240, 56, 20, 36, 7); R(g, col, 36, 44, 32, 60, 7);
      write(g, label || '1%', 150, 76, 120, 50, '#ffffff');
    })},

    // ---------- Terrence ----------
    remote: {aspect: 0.42, add: false, color: '#ff5a6e', tex: T('remote', 110, 260, (g, W, H, col) => {
      glow(g, 55, 130, 100, col, 0.5);
      neon(g, col, 3, () => { g.beginPath(); g.arc(55, 16, 14, Math.PI * 1.15, Math.PI * 1.85); g.moveTo(31, 6); g.arc(55, 18, 26, Math.PI * 1.15, Math.PI * 1.85); });
      lit(g, col, 14, () => R(g, '#5d566e', 24, 22, 62, 228, 22));
      E(g, '#e63946', 55, 48, 11); E(g, '#a9a9b8', 55, 100, 23); E(g, '#5d566e', 55, 100, 12);
      for(let r = 0; r < 4; r++) for(let c = 0; c < 3; c++) R(g, '#d9d9e6', 33 + c * 17, 140 + r * 24, 11, 14, 4);
    })},
    pizza: {aspect: 1, add: false, color: '#f4b942', tex: T('pizza', 240, 240, (g, W, H, col) => {
      glow(g, 120, 120, 118, col, 0.55);
      lit(g, col, 14, () => R(g, '#e9d9c6', 22, 22, 196, 196, 12));
      E(g, '#d99a3a', 120, 120, 84); E(g, '#e0503a', 120, 120, 72); E(g, '#ffe08a', 120, 120, 66);
      [[92, 88], [150, 96], [104, 140], [146, 150], [122, 110], [78, 124]].forEach(([x, y]) => E(g, '#c0392b', x, y, 11));
      K(g, 'rgba(120,60,0,.45)', 3, 'M120 36 L120 204 M36 120 L204 120 M60 60 L180 180 M180 60 L60 180');
    })},
    piggybank: {aspect: 1.25, add: false, color: '#ff9ec7', tex: T('piggybank', 250, 200, (g, W, H, col) => {
      glow(g, 120, 104, 120, col, 0.55);
      [[66, 150], [100, 156], [140, 156], [172, 150]].forEach(([x, y]) => R(g, '#f07fb0', x, y, 20, 34, 7));
      P(g, '#f07fb0', [[142, 44], [164, 22], [172, 58]]);
      lit(g, col, 16, () => E(g, col, 120, 108, 86, 64));
      E(g, '#f07fb0', 208, 104, 22, 26); E(g, INK, 202, 100, 4, 6); E(g, INK, 214, 100, 4, 6); E(g, INK, 172, 86, 7); E(g, '#ffffff', 174, 84, 2.5);
      R(g, INK, 92, 52, 46, 8, 4); K(g, col, 6, 'M34 100 q-18 -8 -12 -22 q10 -8 14 6');
      K(g, INK, 3, 'M104 76 l12 14 l-14 12 l14 14 l-10 14');
    })},

    // ---------- Dante ----------
    trident: {aspect: 0.5, add: true, color: '#ff4a2e', tex: T('trident', 130, 260, (g, W, H, col) => {
      glow(g, 65, 90, 100, col, 0.7);
      neon(g, col, 8, () => { g.beginPath(); g.moveTo(65, 252); g.lineTo(65, 30); g.moveTo(65, 108); g.quadraticCurveTo(26, 108, 26, 44); g.moveTo(65, 108); g.quadraticCurveTo(104, 108, 104, 44); });
      lit(g, col, 14, () => { P(g, '#ffffff', [[65, 6], [52, 36], [78, 36]]); P(g, '#ffffff', [[26, 20], [14, 50], [38, 50]]); P(g, '#ffffff', [[104, 20], [92, 50], [116, 50]]); });
    })},
    bandaid: {aspect: 2, add: false, color: '#f1c9a0', tex: T('bandaid', 270, 136, (g, W, H, col) => {
      glow(g, 135, 68, 126, col, 0.55);
      g.save(); g.translate(135, 68); g.rotate(-0.22);
      lit(g, col, 14, () => R(g, col, -112, -34, 224, 68, 34)); R(g, '#fff3e0', -36, -34, 72, 68, 6);
      for(let x = -96; x < -44; x += 14) for(let y = -16; y < 20; y += 14){ E(g, 'rgba(120,70,30,.35)', x, y, 3); E(g, 'rgba(120,70,30,.35)', -x, y, 3); }
      heart(g, '#ff5a8f', 0, 4, 16); g.restore();
    })},

    // ---------- Joey ----------
    vinyl: {aspect: 1, add: false, color: '#c77dff', tex: T('vinyl', 240, 240, (g, W, H, col) => {
      glow(g, 120, 120, 118, col, 0.6);
      lit(g, col, 18, () => E(g, '#1b1320', 120, 120, 100));
      [84, 68, 52].forEach(r => { g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; ell(g, 120, 120, r, r); g.stroke(); });
      E(g, '#ff5a8f', 120, 120, 36); E(g, '#fffaf2', 120, 120, 6);
      K(g, 'rgba(255,255,255,.55)', 6, 'M50 86 a80 80 0 0 1 40 -38 M190 154 a80 80 0 0 1 -40 38');
    })},
    tipjar: {aspect: 0.78, add: false, color: '#7fd3ff', tex: T('tipjar', 196, 250, (g, W, H, col, label) => {
      glow(g, 98, 140, 112, col, 0.5);
      lit(g, col, 14, () => R(g, 'rgba(225,246,255,.5)', 38, 60, 120, 172, 24));
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; rrect(g, 38, 60, 120, 172, 24); g.stroke();
      R(g, '#c9c9d4', 32, 42, 132, 24, 9); R(g, '#fffaf2', 56, 104, 84, 46, 6); write(g, label || 'TIPS', 98, 128, 72, 30, INK);
      E(g, GOLD, 80, 212, 16, 7); E(g, GOLD, 112, 216, 16, 7); R(g, 'rgba(255,255,255,.7)', 48, 76, 8, 120, 4);
    })},

    // ---------- Marquis ----------
    wallet: {aspect: 1.3, add: false, color: '#b9793f', tex: T('wallet', 260, 200, (g, W, H, col) => {
      glow(g, 130, 118, 124, col, 0.5);
      lit(g, col, 14, () => R(g, col, 24, 70, 212, 112, 14));
      R(g, '#8a5a3c', 24, 70, 212, 34, 14); K(g, '#5a3a22', 4, 'M130 70 L130 182'); R(g, '#1b1320', 40, 112, 76, 10, 5); R(g, '#1b1320', 146, 112, 76, 10, 5);
      g.setLineDash([4, 8]); K(g, 'rgba(255,255,255,.7)', 3, 'M150 100 Q160 60 190 46'); g.setLineDash([]);
      P(g, '#efe7da', [[196, 42], [170, 16], [182, 52]]); P(g, '#efe7da', [[196, 42], [224, 18], [210, 54]]); E(g, '#5a3a22', 196, 44, 4, 11);
    })},
    sunglasses: {aspect: 2.1, add: false, color: '#e9c46a', tex: T('sunglasses', 290, 138, (g, W, H, col) => {
      glow(g, 145, 74, 136, col, 0.5);
      lit(g, col, 14, () => { F(g, '#1b1320', 'M24 44 L128 44 Q132 112 78 114 Q24 112 24 44 Z'); F(g, '#1b1320', 'M162 44 L266 44 Q266 112 212 114 Q158 112 162 44 Z'); });
      K(g, col, 8, 'M18 44 L272 44 M128 54 Q145 40 162 54 M24 44 Q24 112 78 114 Q132 112 128 44 M162 44 Q158 112 212 114 Q266 112 266 44');
      K(g, 'rgba(255,255,255,.85)', 6, 'M44 62 l26 -8 M182 62 l26 -8');
    })},
    champagne: {aspect: 0.5, add: false, color: '#ffe36b', tex: T('champagne', 130, 260, (g, W, H, col) => {
      glow(g, 65, 110, 104, col, 0.6);
      [[40, 26, 5], [92, 20, 4], [28, 50, 3], [104, 44, 5], [66, 8, 4]].forEach(([x, y, r]) => E(g, '#fff6cf', x, y, r));
      g.save(); g.translate(96, 16); g.rotate(0.6); R(g, '#c9ae6c', -9, -12, 18, 22, 5); g.restore();
      lit(g, col, 14, () => F(g, '#2f7a42', 'M50 62 L80 62 L84 112 Q104 132 104 162 L104 240 Q104 250 94 250 L36 250 Q26 250 26 240 L26 162 Q26 132 46 112 Z'));
      R(g, GOLD, 46, 44, 38, 30, 6); R(g, '#fffaf2', 34, 172, 62, 44, 6); K(g, GOLD, 3, 'M42 186 L88 186 M42 200 L76 200');
      R(g, 'rgba(255,255,255,.35)', 34, 130, 8, 110, 4);
    })},

    // ---------- Reggie ----------
    flashlight: {aspect: 1.9, add: false, flip: true, color: '#fff3b0', tex: T('flashlight', 290, 152, (g, W, H, col) => {
      const gr = g.createLinearGradient(166, 0, 290, 0); gr.addColorStop(0, 'rgba(255,243,176,.85)'); gr.addColorStop(1, 'rgba(255,243,176,0)');
      F(g, gr, 'M164 42 L290 4 L290 148 L164 110 Z');
      lit(g, col, 14, () => { R(g, '#5d566e', 18, 56, 116, 40, 12); P(g, '#7a738c', [[130, 48], [168, 32], [168, 120], [130, 104]]); });
      R(g, '#e63946', 62, 50, 22, 9, 3); E(g, '#ffffff', 168, 76, 7, 42);
    })},
    corkboard: {aspect: 1.3, add: false, color: '#c9955a', tex: T('corkboard', 270, 208, (g, W, H, col) => {
      glow(g, 135, 104, 130, col, 0.5);
      lit(g, col, 14, () => R(g, '#8a5a3c', 14, 14, 242, 180, 8)); R(g, col, 26, 26, 218, 156, 4);
      R(g, '#fffaf2', 40, 40, 52, 42, 2); R(g, '#ffe36b', 150, 36, 56, 46, 2); R(g, '#fffaf2', 70, 114, 58, 46, 2); R(g, '#ff9ec7', 172, 112, 52, 48, 2);
      K(g, '#e63946', 3, 'M66 46 L178 42 L99 120 L198 118 L66 46');
      [[66, 46], [178, 42], [99, 120], [198, 118]].forEach(([x, y]) => E(g, '#e63946', x, y, 6));
    })},
    headphones: {aspect: 1, add: false, color: '#c77dff', tex: T('headphones', 240, 240, (g, W, H, col) => {
      glow(g, 120, 124, 116, col, 0.55);
      lit(g, col, 16, () => K(g, col, 17, 'M42 144 Q42 34 120 34 Q198 34 198 144'));
      R(g, col, 20, 128, 46, 88, 18); R(g, col, 174, 128, 46, 88, 18); R(g, '#3a3344', 58, 136, 15, 72, 7); R(g, '#3a3344', 167, 136, 15, 72, 7);
      K(g, 'rgba(255,255,255,.8)', 4, 'M100 150 q-10 22 0 44 M120 138 q-16 34 0 68 M140 150 q10 22 0 44');
    })},

    // ---------- Derrick ----------
    whoopee: {aspect: 1.2, add: false, color: '#ff7fb5', tex: T('whoopee', 250, 208, (g, W, H, col, label) => {
      glow(g, 118, 110, 118, col, 0.55);
      R(g, '#e0609a', 188, 96, 46, 30, 9); K(g, 'rgba(255,255,255,.85)', 5, 'M240 96 l8 -10 M244 111 l10 0 M240 126 l8 10');
      lit(g, col, 16, () => E(g, col, 114, 112, 88, 72)); E(g, 'rgba(255,255,255,.3)', 84, 76, 36, 18, -0.4);
      write(g, label || 'PFFT', 114, 116, 130, 46, '#a8326c');
    })},
    chicken: {aspect: 0.6, add: false, color: '#ffe36b', tex: T('chicken', 152, 256, (g, W, H, col) => {
      glow(g, 76, 130, 110, col, 0.55);
      K(g, '#ff9a3c', 5, 'M62 236 l-10 12 M62 236 l0 14 M90 236 l10 12 M90 236 l0 14');
      F(g, '#e63946', 'M58 26 q6 -18 14 -2 q6 -18 14 0 q10 -10 10 8 Z');
      lit(g, col, 14, () => { F(g, col, 'M76 62 Q112 62 114 112 Q116 172 98 202 L90 238 L62 238 L54 202 Q36 172 38 112 Q40 62 76 62 Z'); E(g, col, 76, 46, 27); });
      P(g, '#ff9a3c', [[98, 44], [124, 52], [98, 60]]); E(g, '#e63946', 94, 68, 6, 10); E(g, '#ffffff', 84, 40, 7); E(g, INK, 86, 40, 3.5);
      K(g, 'rgba(180,120,0,.4)', 3, 'M56 130 q20 10 40 0 M58 160 q18 10 36 0');
    })},
    drum: {aspect: 1.1, add: false, color: '#e63946', tex: T('drum', 240, 218, (g, W, H, col) => {
      glow(g, 120, 124, 116, col, 0.55);
      K(g, '#f1d9a8', 8, 'M62 8 L126 70 M196 12 L146 68'); E(g, '#f1d9a8', 60, 6, 7); E(g, '#f1d9a8', 198, 10, 7);
      lit(g, col, 14, () => { R(g, col, 40, 78, 160, 110, 6); E(g, col, 120, 188, 80, 20); });
      K(g, GOLD, 4, 'M42 96 l20 76 l20 -76 l20 76 l20 -76 l20 76 l20 -76 l18 76');
      E(g, '#fffaf2', 120, 78, 80, 22); g.strokeStyle = GOLD; g.lineWidth = 5; ell(g, 120, 78, 80, 22); g.stroke();
    })},

    // ---------- Victor ----------
    golfclub: {aspect: 0.5, add: false, color: '#d9d9e6', tex: T('golfclub', 130, 260, (g, W, H, col) => {
      glow(g, 60, 210, 96, col, 0.5);
      K(g, col, 7, 'M102 10 L62 208'); K(g, '#4a4656', 12, 'M102 10 L94 52');
      lit(g, '#ffffff', 14, () => F(g, col, 'M62 204 Q20 204 20 232 Q20 250 46 246 L72 240 Q80 220 62 204 Z'));
      K(g, 'rgba(0,0,0,.3)', 2, 'M30 222 L64 216 M30 232 L62 226');
      E(g, '#fffaf2', 104, 238, 14); [[100, 234], [108, 240], [102, 244]].forEach(([x, y]) => E(g, 'rgba(0,0,0,.2)', x, y, 2));
    })},
    polaroid: {aspect: 0.84, add: false, color: '#ffd9ec', tex: T('polaroid', 200, 238, (g, W, H, col) => {
      glow(g, 100, 120, 112, col, 0.5);
      g.save(); g.translate(100, 119); g.rotate(-0.07);
      lit(g, col, 14, () => R(g, '#fffaf2', -76, -100, 152, 198, 6)); R(g, '#8fc4ee', -62, -86, 124, 124, 2);
      E(g, '#ffe36b', 30, -52, 17); F(g, '#5f9a48', 'M-62 38 Q-30 -10 0 22 Q30 -8 62 30 L62 38 Z');
      heart(g, '#ff5a8f', 0, 72, 15); g.restore();
    })},

    // ---------- Lucien ----------
    wine: {aspect: 0.5, add: false, color: '#b0183f', tex: T('wine', 130, 260, (g, W, H, col) => {
      glow(g, 65, 90, 100, col, 0.6);
      lit(g, col, 14, () => F(g, 'rgba(255,255,255,.3)', 'M28 28 L102 28 Q106 112 65 128 Q24 112 28 28 Z'));
      F(g, col, 'M30 66 L100 66 Q100 108 65 122 Q30 108 30 66 Z');
      K(g, '#ffffff', 4, 'M28 28 L102 28 Q106 112 65 128 Q24 112 28 28 Z M65 128 L65 222');
      g.strokeStyle = '#ffffff'; g.lineWidth = 4; ell(g, 65, 228, 36, 8); g.stroke(); K(g, 'rgba(255,255,255,.9)', 5, 'M42 44 q-2 30 8 50');
    })},
    menu: {aspect: 0.75, add: false, color: '#e9c46a', tex: T('menu', 190, 252, (g, W, H, col, label) => {
      glow(g, 95, 126, 114, col, 0.5);
      lit(g, col, 14, () => R(g, '#8a1f33', 24, 14, 142, 224, 10));
      g.strokeStyle = col; g.lineWidth = 3; rrect(g, 36, 26, 118, 200, 6); g.stroke();
      write(g, label || 'MENU', 95, 66, 100, 34, col);
      g.globalAlpha = 0.75; [104, 126, 148].forEach(y => { R(g, col, 52, y, 56, 5, 2); R(g, col, 122, y, 16, 5, 2); }); g.globalAlpha = 1;
      write(g, '$$$$', 95, 192, 100, 30, col);
    })},
    candle: {aspect: 0.45, add: false, color: '#ffb347', tex: T('candle', 116, 256, (g, W, H, col) => {
      glow(g, 58, 70, 58, col, 0.95);
      R(g, GOLD, 26, 224, 64, 16, 6); E(g, GOLD, 58, 224, 34, 8);
      lit(g, col, 12, () => R(g, '#fffaf2', 40, 112, 36, 114, 6)); F(g, '#fffaf2', 'M40 118 q6 26 12 0 Z M62 118 q5 36 12 0 Z'); K(g, INK, 3, 'M58 112 L58 96');
      lit(g, col, 22, () => F(g, col, 'M58 36 Q84 76 70 96 Q58 106 46 96 Q32 76 58 36 Z')); F(g, '#fff6cf', 'M58 62 Q70 82 64 94 Q58 100 52 94 Q46 82 58 62 Z');
    })},

    // ---------- Roman ----------
    clapper: {aspect: 1.15, add: false, color: '#fff3d6', tex: T('clapper', 240, 208, (g, W, H, col, label) => {
      glow(g, 120, 112, 116, col, 0.5);
      const stripes = () => { for(let x = 8; x < 190; x += 40) P(g, '#fffaf2', [[x, 0], [x + 20, 0], [x + 8, 26], [x - 12, 26]]); };
      lit(g, col, 14, () => R(g, '#3a3344', 24, 92, 192, 100, 8));
      R(g, '#3a3344', 24, 62, 192, 26, 4); g.save(); g.translate(24, 62); stripes(); g.restore();
      g.save(); g.translate(24, 60); g.rotate(-0.3); R(g, '#3a3344', 0, -26, 192, 26, 4); g.translate(0, -26); stripes(); g.restore();
      K(g, 'rgba(255,255,255,.6)', 3, 'M36 118 L204 118 M36 148 L204 148 M120 118 L120 180');
      write(g, label || 'TAKE 1', 120, 168, 80, 22, '#fffaf2');
    })},
    rope: {aspect: 1.6, add: false, color: '#c2183a', tex: T('rope', 280, 176, (g, W, H, col, label) => {
      glow(g, 140, 90, 132, col, 0.5);
      [38, 242].forEach(x => { R(g, GOLD, x - 8, 36, 16, 122, 6); E(g, GOLD, x, 30, 14); E(g, GOLD, x, 160, 25, 8); });
      lit(g, col, 16, () => K(g, col, 15, 'M40 58 Q140 152 240 58')); K(g, 'rgba(255,255,255,.4)', 4, 'M52 62 Q140 138 228 62');
      write(g, label || 'VIP', 140, 44, 90, 36, GOLD);
    })},

    // ---------- Nico ----------
    finger: {aspect: 1.6, add: true, flip: true, color: '#ff7a7a', tex: T('finger', 270, 170, (g, W, H, col) => {
      glow(g, 135, 88, 126, col, 0.7);
      lit(g, col, 18, () => { R(g, '#ffffff', 22, 54, 112, 94, 32); R(g, '#ffffff', 112, 58, 138, 36, 18); g.save(); g.translate(70, 50); g.rotate(-0.5); R(g, '#ffffff', -14, -30, 30, 56, 15); g.restore(); });
      K(g, col, 3, 'M132 100 q-22 4 -22 22 M132 124 q-20 2 -22 14');
    })},
    emoji: {aspect: 1, add: false, color: '#ffd93b', tex: T('emoji', 230, 230, (g, W, H, col) => {
      glow(g, 115, 115, 112, col, 0.6);
      lit(g, col, 16, () => E(g, col, 115, 115, 92));
      K(g, INK, 8, 'M60 94 q18 -16 36 0'); E(g, INK, 152, 90, 10, 15); E(g, '#ffffff', 155, 85, 3.5);
      F(g, INK, 'M60 128 Q115 196 170 128 Z'); F(g, '#ff5a8f', 'M96 156 Q98 206 122 204 Q142 200 136 154 Z'); K(g, '#d9406f', 3, 'M116 164 L118 196');
    })},

    // ---------- Blake ----------
    laptop: {aspect: 1.35, add: false, color: '#5ad1ff', tex: T('laptop', 270, 200, (g, W, H, col) => {
      glow(g, 135, 96, 128, col, 0.5);
      lit(g, col, 16, () => R(g, '#4a4656', 48, 18, 174, 122, 10));
      const gr = g.createLinearGradient(58, 28, 212, 130); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, col); R(g, gr, 58, 28, 154, 100, 4);
      K(g, '#ff3b6b', 5, 'M70 112 L104 88 L134 100 L196 46'); E(g, '#ffe36b', 84, 50, 11); heart(g, '#ff5a8f', 180, 104, 11);
      F(g, '#d9d9e6', 'M26 142 L244 142 L262 178 L8 178 Z'); R(g, '#a9a9b8', 108, 158, 54, 9, 4);
    })},
    can: {aspect: 0.55, add: false, color: '#5aff8f', tex: T('can', 140, 254, (g, W, H, col) => {
      glow(g, 70, 130, 104, col, 0.6);
      lit(g, col, 16, () => R(g, col, 30, 30, 80, 204, 14));
      E(g, '#d9d9e6', 70, 32, 40, 10); E(g, '#8f8f9c', 76, 31, 10, 4); R(g, 'rgba(0,0,0,.18)', 92, 40, 18, 186, 8); R(g, 'rgba(255,255,255,.4)', 38, 44, 8, 176, 4);
      P(g, '#1b1320', [[82, 70], [50, 138], [70, 138], [58, 196], [96, 122], [76, 122]]);
    })},

    // ---------- Julian ----------
    journal: {aspect: 0.8, add: false, color: '#c9a27a', tex: T('journal', 200, 250, (g, W, H, col, label) => {
      glow(g, 100, 126, 114, col, 0.5);
      lit(g, col, 14, () => R(g, col, 32, 20, 138, 212, 12));
      R(g, '#8a5a3c', 128, 20, 16, 212); P(g, '#e63946', [[60, 20], [80, 20], [80, 64], [70, 54], [60, 64]]);
      write(g, label || 'feelings', 80, 120, 84, 24, INK, 'italic 700');
      g.strokeStyle = INK; g.lineWidth = 3; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(52, 138); g.lineTo(108, 138); g.stroke(); g.globalAlpha = 1;
      heart(g, 'rgba(255,90,143,.85)', 80, 176, 16);
    })},
    crystal: {aspect: 0.7, add: true, color: '#c77dff', tex: T('crystal', 170, 244, (g, W, H, col) => {
      glow(g, 85, 122, 110, col, 0.75);
      lit(g, col, 20, () => P(g, col, [[85, 12], [138, 84], [112, 228], [58, 228], [32, 84]]));
      P(g, 'rgba(255,255,255,.42)', [[85, 12], [85, 228], [58, 228], [32, 84]]); P(g, 'rgba(255,255,255,.2)', [[85, 12], [138, 84], [32, 84]]);
      K(g, '#ffffff', 3, 'M85 12 L85 228 M32 84 L138 84 M85 12 L138 84 L112 228 L58 228 L32 84 Z'); sparkle(g, [[130, 40, 6], [36, 170, 4]]);
    })}
  };
}
