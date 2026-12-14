// Props for Amy, her friends and the green flags (Amber, Dec 14: "each playable character should have 5 props.
// 4 for regular moves and the 5th one is their big move... Just need more variety is all").
// Drawn in code like the rest (js/battle/propsExtra.js has the drawing kit and the format).
import {drawKit} from './propsExtra.js';

export function friendsGlow(h){
  const {glow, rrect, INK, GOLD, T, lit, write, ell, sparkle, F, K, E, R, P, heart} = drawKit(h);
  return {
    // ---------- Amy ----------
    magnifier: {aspect: 1, add: false, color: '#7fd3ff', tex: T('magnifier', 240, 240, (g, W, H, col) => {
      glow(g, 104, 104, 112, col, 0.55);
      K(g, '#6b4630', 22, 'M150 150 L208 208');
      E(g, 'rgba(210,242,255,.42)', 102, 102, 62);
      lit(g, col, 18, () => K(g, '#ffffff', 11, 'M40 102 a62 62 0 1 0 124 0 a62 62 0 1 0 -124 0'));
      K(g, 'rgba(255,255,255,.9)', 7, 'M66 92 q6 -28 34 -34');
    })},
    crown: {aspect: 1.3, add: false, color: '#ffd36b', tex: T('crown', 260, 200, (g, W, H, col) => {
      glow(g, 130, 104, 124, col, 0.7);
      lit(g, col, 20, () => { const gr = g.createLinearGradient(0, 40, 0, 176); gr.addColorStop(0, '#fff6cf'); gr.addColorStop(0.5, col); gr.addColorStop(1, '#b8801f'); F(g, gr, 'M42 172 L28 62 L86 112 L130 36 L174 112 L232 62 L218 172 Z'); });
      R(g, '#b8801f', 42, 150, 176, 24, 6);
      [[28, 62], [130, 36], [232, 62]].forEach(([x, y]) => E(g, '#fff6cf', x, y, 11));
      E(g, '#ff3b6b', 130, 162, 9); E(g, '#5ad1ff', 84, 162, 7); E(g, '#c77dff', 176, 162, 7);
      sparkle(g, [[200, 44, 6], [64, 96, 4]]);
    })},

    // ---------- Malik ----------
    mirror: {aspect: 0.62, add: false, color: '#c9b8ff', tex: T('mirror', 160, 256, (g, W, H, col) => {
      glow(g, 80, 100, 100, col, 0.6);
      R(g, GOLD, 70, 168, 20, 78, 8);
      lit(g, col, 16, () => E(g, GOLD, 80, 96, 60, 78));
      const gr = g.createLinearGradient(30, 30, 130, 170); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, col); E(g, gr, 80, 96, 48, 66);
      K(g, 'rgba(255,255,255,.95)', 7, 'M56 70 q8 -22 26 -26');
    })},
    car: {aspect: 1.9, add: false, flip: true, color: '#4aa8ff', tex: T('car', 300, 158, (g, W, H, col) => {
      glow(g, 150, 84, 140, col, 0.5);
      K(g, 'rgba(255,255,255,.7)', 5, 'M4 70 L30 70 M0 92 L22 92 M6 112 L26 112');
      lit(g, col, 16, () => F(g, col, 'M34 112 Q34 86 62 82 L98 46 Q106 38 120 38 L196 38 Q210 38 220 48 L250 82 Q288 86 288 112 L288 124 L34 124 Z'));
      F(g, 'rgba(255,255,255,.88)', 'M108 50 L152 50 L152 82 L78 82 Z'); F(g, 'rgba(255,255,255,.88)', 'M162 50 L204 50 L236 82 L162 82 Z');
      [96, 228].forEach(x => { E(g, '#1b1320', x, 126, 24); E(g, '#c9c9d4', x, 126, 10); });
      glow(g, 286, 100, 22, '#ffe36b', 0.95);
    })},

    // ---------- Min ----------
    seen: {aspect: 1.5, add: false, color: '#5ad18b', tex: T('seen', 270, 180, (g, W, H, col) => {
      glow(g, 135, 86, 130, col, 0.5);
      lit(g, col, 16, () => { R(g, col, 22, 22, 226, 112, 32); P(g, col, [[196, 126], [226, 166], [162, 130]]); });
      R(g, 'rgba(255,255,255,.9)', 46, 50, 120, 14, 7); R(g, 'rgba(255,255,255,.9)', 46, 76, 76, 14, 7);
      K(g, '#eafff0', 7, 'M168 96 l11 12 l22 -28 M192 96 l11 12 l22 -28');
    })},
    hourglass: {aspect: 0.7, add: false, color: '#b9a3ff', tex: T('hourglass', 170, 244, (g, W, H, col) => {
      glow(g, 85, 122, 112, col, 0.55);
      R(g, '#8a5a3c', 28, 16, 114, 20, 7); R(g, '#8a5a3c', 28, 208, 114, 20, 7);
      lit(g, col, 14, () => F(g, 'rgba(255,255,255,.38)', 'M42 36 L128 36 Q128 96 94 122 Q128 148 128 208 L42 208 Q42 148 76 122 Q42 96 42 36 Z'));
      K(g, 'rgba(255,255,255,.9)', 4, 'M42 36 L128 36 Q128 96 94 122 Q128 148 128 208 L42 208 Q42 148 76 122 Q42 96 42 36 Z');
      F(g, col, 'M58 62 L112 62 Q108 92 85 110 Q62 92 58 62 Z'); F(g, col, 'M52 206 Q60 168 85 160 Q110 168 118 206 Z');
      K(g, col, 4, 'M85 112 L85 160');
    })},

    // ---------- Jade ----------
    comb: {aspect: 1.5, add: false, color: '#ff8fc8', tex: T('comb', 260, 174, (g, W, H, col) => {
      glow(g, 130, 90, 124, col, 0.55);
      lit(g, col, 14, () => { R(g, col, 22, 34, 216, 44, 16); for(let x = 34; x < 226; x += 17) R(g, col, x, 72, 9, 76, 4); });
      R(g, 'rgba(255,255,255,.45)', 34, 42, 150, 9, 4); sparkle(g, [[224, 30, 6]]);
    })},
    scroll: {aspect: 0.7, add: false, color: '#f4e3c1', tex: T('scroll', 170, 244, (g, W, H, col) => {
      glow(g, 85, 122, 112, col, 0.5);
      lit(g, col, 12, () => R(g, '#fff6df', 34, 30, 102, 190, 2));
      E(g, '#e0c890', 85, 30, 62, 14); E(g, '#e0c890', 85, 218, 62, 14); E(g, '#c9ae6c', 30, 30, 8, 12); E(g, '#c9ae6c', 140, 30, 8, 12);
      g.globalAlpha = 0.6; for(let y = 62; y < 200; y += 18) R(g, INK, 50, y, 54 + (y * 7) % 20, 5, 2); g.globalAlpha = 1;
      K(g, '#e63946', 4, 'M44 60 l8 8 l-8 8 M44 96 l8 8 l-8 8 M44 132 l8 8 l-8 8');
    })},
    megaphone: {aspect: 1.2, add: false, flip: true, color: '#ff5a8f', tex: T('megaphone', 250, 208, (g, W, H, col) => {
      glow(g, 120, 104, 120, col, 0.5);
      R(g, INK, 74, 122, 18, 50, 7);
      lit(g, col, 16, () => F(g, col, 'M58 82 L186 34 L186 174 L58 126 Z'));
      R(g, '#fffaf2', 34, 80, 30, 48, 9); E(g, '#ffd9e6', 186, 104, 16, 70);
      K(g, col, 7, 'M212 76 q16 28 0 56 M228 56 q30 48 0 96');
    })},
    heel: {aspect: 1.15, add: false, color: '#ff3b6b', tex: T('heel', 240, 208, (g, W, H, col) => {
      glow(g, 120, 110, 116, col, 0.55);
      lit(g, col, 16, () => F(g, col, 'M22 58 Q62 50 92 96 Q122 138 178 150 Q216 158 222 176 L222 190 L150 190 Q120 152 86 150 L84 190 L72 190 L60 110 Q38 88 22 58 Z'));
      K(g, 'rgba(255,255,255,.7)', 5, 'M44 70 Q70 78 88 106'); K(g, '#7a0f2b', 4, 'M150 190 L222 190');
      sparkle(g, [[196, 138, 6], [36, 44, 4]]);
    })},
    spotlight: {aspect: 0.8, add: true, color: '#fff3b0', tex: T('spotlight', 200, 250, (g, W, H, col) => {
      const gr = g.createLinearGradient(0, 50, 0, 244); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,243,176,.12)');
      g.globalAlpha = 0.8; F(g, gr, 'M84 48 L116 48 L194 240 L6 240 Z'); g.globalAlpha = 1;
      E(g, 'rgba(255,255,255,.75)', 100, 236, 92, 12);
      lit(g, col, 18, () => R(g, '#4a4656', 68, 8, 64, 44, 12)); E(g, '#ffffff', 100, 50, 26, 8);
    })},

    // ---------- Chloe ----------
    camera: {aspect: 1.25, add: false, color: '#ffe36b', tex: T('camera', 250, 200, (g, W, H, col) => {
      glow(g, 125, 110, 120, col, 0.45);
      lit(g, col, 14, () => { R(g, '#3a3344', 24, 56, 202, 122, 20); R(g, '#3a3344', 86, 36, 70, 30, 9); });
      E(g, '#a9a9b8', 125, 118, 48); E(g, '#1b1320', 125, 118, 36); E(g, '#5ad1ff', 125, 118, 18); E(g, '#ffffff', 114, 106, 7);
      R(g, '#ffffff', 184, 68, 30, 18, 5); glow(g, 199, 62, 46, '#ffffff', 0.95); sparkle(g, [[199, 62, 9]]);
    })},
    calendar: {aspect: 0.95, add: false, color: '#ff5a6e', tex: T('calendar', 220, 232, (g, W, H, col) => {
      glow(g, 110, 124, 114, col, 0.5);
      lit(g, col, 14, () => R(g, '#fffaf2', 24, 40, 172, 174, 14));
      R(g, col, 24, 40, 172, 46, 14); R(g, col, 24, 64, 172, 22, 0);
      R(g, '#c9c9d4', 62, 22, 13, 36, 6); R(g, '#c9c9d4', 146, 22, 13, 36, 6);
      for(let r = 0; r < 3; r++) for(let c = 0; c < 4; c++){ const x = 44 + c * 38, y = 104 + r * 36; R(g, 'rgba(42,23,43,.22)', x, y, 22, 22, 5); if((r + c) % 3 === 0) K(g, col, 5, `M${x + 2} ${y + 2} l18 18 M${x + 20} ${y + 2} l-18 18`); }
      K(g, col, 5, 'M112 166 a17 17 0 1 0 34 0 a17 17 0 1 0 -34 0');
    })},

    // ---------- Mia ----------
    stop: {aspect: 1, add: false, color: '#e63946', tex: T('stop', 240, 240, (g, W, H, col, label) => {
      glow(g, 120, 104, 116, col, 0.55);
      R(g, '#c9c9d4', 112, 180, 16, 56, 4);
      lit(g, col, 16, () => P(g, col, [[82, 14], [158, 14], [212, 68], [212, 144], [158, 198], [82, 198], [28, 144], [28, 68]]));
      g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); [[86, 26], [154, 26], [200, 72], [200, 140], [154, 186], [86, 186], [40, 140], [40, 72]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke();
      write(g, label || 'STOP', 120, 108, 140, 58, '#ffffff');
    })},
    bricks: {aspect: 1.4, add: false, color: '#c96a4a', tex: T('bricks', 280, 200, (g, W, H, col) => {
      glow(g, 140, 100, 136, col, 0.5);
      lit(g, col, 12, () => R(g, '#e9d9c6', 16, 14, 248, 174, 8));
      for(let r = 0; r < 5; r++){ const off = r % 2 ? -32 : 0; for(let c = 0; c < 5; c++){ const x = Math.max(20, 20 + off + c * 62), x2 = Math.min(260, 20 + off + c * 62 + 56); if(x2 - x > 8) R(g, r % 2 ? col : '#b85c40', x, 18 + r * 34, x2 - x, 28, 4); } }
    })},
    gavel: {aspect: 1.2, add: false, color: '#b9793f', tex: T('gavel', 250, 208, (g, W, H, col) => {
      glow(g, 125, 100, 120, col, 0.55);
      K(g, '#8a5a3c', 16, 'M126 100 L52 176');
      g.save(); g.translate(152, 74); g.rotate(-0.55);
      lit(g, col, 14, () => R(g, col, -62, -30, 124, 60, 12)); R(g, GOLD, -44, -30, 13, 60); R(g, GOLD, 31, -30, 13, 60);
      g.restore();
      R(g, '#5a3a22', 150, 172, 88, 24, 7); K(g, '#ffffff', 5, 'M196 150 l8 -16 M214 156 l16 -10 M178 152 l-8 -16');
    })},

    // ---------- Malik, Min and Mia as green flags ----------
    coffee: {aspect: 0.72, add: false, color: '#c98b5a', tex: T('coffee', 170, 236, (g, W, H, col) => {
      glow(g, 85, 130, 108, col, 0.55);
      K(g, 'rgba(255,255,255,.85)', 5, 'M68 36 q-12 -14 0 -30 M100 36 q-12 -14 0 -30');
      lit(g, col, 14, () => F(g, '#fffaf2', 'M40 72 L130 72 L118 222 L52 222 Z'));
      F(g, col, 'M45 118 L125 118 L120 172 L50 172 Z'); R(g, '#5a3a22', 32, 54, 106, 22, 8); R(g, '#5a3a22', 50, 40, 70, 18, 7);
      heart(g, '#fffaf2', 85, 150, 14);
    })},
    map: {aspect: 1.3, add: false, color: '#8fd18f', tex: T('map', 270, 208, (g, W, H, col) => {
      glow(g, 135, 108, 130, col, 0.5);
      lit(g, col, 14, () => { P(g, '#eef8e4', [[20, 52], [96, 30], [96, 180], [20, 198]]); P(g, '#d4ebc4', [[96, 30], [172, 52], [172, 198], [96, 180]]); P(g, '#eef8e4', [[172, 52], [250, 30], [250, 180], [172, 198]]); });
      g.setLineDash([9, 9]); K(g, '#ff5a6e', 5, 'M44 160 Q80 90 124 130 Q160 160 206 84'); g.setLineDash([]);
      K(g, '#2a172b', 5, 'M36 152 l16 16 M52 152 l-16 16');
      F(g, '#e63946', 'M206 84 q-18 -28 0 -44 q18 16 0 44 Z'); E(g, '#ffffff', 206, 58, 6);
    })},
    bag: {aspect: 0.9, add: false, color: '#ff8fc8', tex: T('bag', 220, 244, (g, W, H, col) => {
      glow(g, 110, 140, 116, col, 0.55);
      K(g, '#d9609f', 13, 'M70 112 Q70 36 110 36 Q150 36 150 112');
      lit(g, col, 16, () => F(g, col, 'M40 108 L180 108 Q190 108 192 120 L204 214 Q204 228 190 228 L30 228 Q16 228 16 214 L28 120 Q30 108 40 108 Z'));
      F(g, '#d9609f', 'M34 108 L186 108 L178 150 Q110 178 42 150 Z'); E(g, GOLD, 110, 158, 11); sparkle(g, [[170, 196, 5]]);
    })},
    notebook: {aspect: 0.8, add: false, color: '#7fa8ff', tex: T('notebook', 200, 250, (g, W, H, col) => {
      glow(g, 104, 125, 116, col, 0.5);
      lit(g, col, 14, () => R(g, col, 40, 22, 138, 208, 12));
      R(g, 'rgba(0,0,0,.16)', 40, 22, 20, 208, 8); R(g, '#fffaf2', 76, 58, 84, 42, 6);
      g.globalAlpha = 0.55; R(g, INK, 86, 70, 62, 5, 2); R(g, INK, 86, 84, 40, 5, 2); g.globalAlpha = 1;
      for(let y = 40; y < 222; y += 22){ g.strokeStyle = '#d9d9e6'; g.lineWidth = 5; ell(g, 40, y, 9, 6); g.stroke(); }
      heart(g, '#ff8fc8', 118, 170, 20);
    })},
    teddy: {aspect: 0.9, add: false, color: '#c98b5a', tex: T('teddy', 220, 244, (g, W, H, col) => {
      glow(g, 110, 126, 116, col, 0.55);
      lit(g, col, 14, () => { E(g, col, 62, 54, 27); E(g, col, 158, 54, 27); E(g, col, 110, 186, 58, 54); E(g, col, 46, 168, 19, 32, 0.45); E(g, col, 174, 168, 19, 32, -0.45); E(g, col, 110, 96, 62); });
      E(g, '#f1c9a0', 62, 54, 13); E(g, '#f1c9a0', 158, 54, 13); E(g, '#f1c9a0', 110, 194, 32, 34); E(g, '#f1c9a0', 110, 114, 27, 21);
      E(g, INK, 110, 106, 9, 7); E(g, INK, 86, 86, 7); E(g, INK, 134, 86, 7); K(g, INK, 3, 'M110 112 q0 12 -10 12 M110 112 q0 12 10 12');
      heart(g, '#ff5a8f', 110, 200, 15);
    })},
    ticket: {aspect: 1.8, add: false, color: '#5ad1ff', tex: T('ticket', 290, 162, (g, W, H, col, label) => {
      glow(g, 145, 81, 140, col, 0.5);
      lit(g, col, 14, () => F(g, col, 'M20 30 L270 30 L270 62 A19 19 0 0 0 270 100 L270 132 L20 132 L20 100 A19 19 0 0 0 20 62 Z'));
      g.setLineDash([8, 7]); K(g, '#ffffff', 3, 'M206 36 L206 126'); g.setLineDash([]);
      K(g, 'rgba(255,255,255,.8)', 3, 'M34 44 L192 44 M34 118 L192 118');
      write(g, label || 'ADMIT ONE', 114, 82, 150, 30, '#ffffff');
      F(g, '#ffffff', 'M222 82 q14 -16 28 0 q-14 16 -28 0 Z M250 82 l12 -9 l0 18 Z');
    })},
    donut: {aspect: 1, add: false, color: '#ff9ec7', tex: T('donut', 230, 230, (g, W, H, col) => {
      glow(g, 115, 118, 112, col, 0.55);
      lit(g, col, 14, () => E(g, '#e0a35c', 115, 120, 88));
      F(g, col, 'M40 112 Q36 60 84 44 Q130 26 170 58 Q200 84 190 128 Q182 150 164 146 Q150 172 122 160 Q96 178 78 156 Q44 150 40 112 Z');
      [[80, 76, '#fffaf2', 0.4], [124, 58, '#5ad1ff', -0.5], [160, 92, '#ffe36b', 0.9], [66, 116, '#c77dff', 1.2], [150, 134, '#fffaf2', -0.3], [100, 142, '#5ad18b', 0.2]].forEach(([x, y, c, a]) => { g.save(); g.translate(x, y); g.rotate(a); R(g, c, -9, -3, 18, 6, 3); g.restore(); });
      g.save(); g.globalCompositeOperation = 'destination-out'; E(g, '#000', 115, 116, 27); g.restore();
    })},

    // ---------- Xavier ----------
    pencil: {aspect: 0.36, add: false, color: '#ffcf4a', tex: T('pencil', 94, 260, (g, W, H, col) => {
      glow(g, 47, 130, 96, col, 0.5);
      lit(g, col, 12, () => R(g, col, 28, 50, 38, 152, 3));
      R(g, 'rgba(0,0,0,.14)', 54, 50, 12, 152); R(g, '#c9c9d4', 28, 34, 38, 18); R(g, '#ff8fc8', 28, 10, 38, 26, 9);
      P(g, '#f1d9a8', [[28, 202], [66, 202], [47, 248]]); P(g, INK, [[40, 232], [54, 232], [47, 248]]);
    })},
    glasses: {aspect: 2, add: false, color: '#ffd36b', tex: T('glasses', 280, 140, (g, W, H, col) => {
      glow(g, 140, 74, 132, col, 0.45);
      E(g, 'rgba(205,232,255,.5)', 80, 76, 46); E(g, 'rgba(205,232,255,.5)', 200, 76, 46);
      lit(g, col, 14, () => K(g, col, 10, 'M34 76 a46 46 0 1 0 92 0 a46 46 0 1 0 -92 0 M154 76 a46 46 0 1 0 92 0 a46 46 0 1 0 -92 0 M126 66 q14 -12 28 0 M34 70 L10 54 M246 70 L270 54'));
      K(g, 'rgba(255,255,255,.95)', 6, 'M54 62 q8 -16 22 -18 M174 62 q8 -16 22 -18');
    })},
    stamp: {aspect: 1, add: false, color: '#e63946', tex: T('stamp', 230, 230, (g, W, H, col, label) => {
      glow(g, 115, 110, 112, col, 0.5);
      lit(g, col, 12, () => { E(g, '#8a5a3c', 115, 44, 32); R(g, '#8a5a3c', 100, 62, 30, 54, 4); R(g, '#5a3a22', 48, 110, 134, 34, 9); });
      E(g, 'rgba(255,255,255,.3)', 104, 34, 12, 8, -0.4);
      g.save(); g.translate(115, 186); g.rotate(-0.08); g.strokeStyle = col; g.lineWidth = 5; rrect(g, -78, -26, 156, 52, 9); g.stroke(); write(g, label || 'DUE', 0, 2, 140, 38, col); g.restore();
    })},

    // ---------- James ----------
    wheel: {aspect: 1, add: false, color: '#ffcf4a', tex: T('wheel', 240, 240, (g, W, H, col) => {
      glow(g, 120, 120, 118, col, 0.5);
      lit(g, col, 16, () => K(g, '#4a4656', 26, 'M32 120 a88 88 0 1 0 176 0 a88 88 0 1 0 -176 0'));
      K(g, '#a9a9b8', 6, 'M38 120 a82 82 0 0 1 164 0');
      K(g, '#4a4656', 20, 'M120 120 L120 204 M120 120 L44 98 M120 120 L196 98'); E(g, col, 120, 120, 26); E(g, '#fff6cf', 112, 112, 8);
    })},
    bulb: {aspect: 0.75, add: true, color: '#ffe36b', tex: T('bulb', 180, 240, (g, W, H, col) => {
      glow(g, 90, 98, 96, col, 0.9);
      K(g, col, 6, 'M90 6 L90 22 M22 34 L34 46 M158 34 L146 46 M6 98 L22 98 M174 98 L158 98');
      lit(g, col, 22, () => { const gr = g.createRadialGradient(74, 78, 8, 90, 98, 70); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, col); F(g, gr, 'M90 32 Q154 32 154 96 Q154 130 124 152 L124 166 L56 166 L56 152 Q26 130 26 96 Q26 32 90 32 Z'); });
      R(g, '#c9c9d4', 60, 166, 60, 40, 8); K(g, '#8f8f9c', 3, 'M60 180 L120 180 M60 192 L120 192'); R(g, '#8f8f9c', 78, 206, 24, 12, 5);
      K(g, '#e89b1a', 4, 'M68 118 q11 -26 22 0 q11 -26 22 0');
    })},
    popcorn: {aspect: 0.8, add: false, color: '#ffe9a8', tex: T('popcorn', 200, 250, (g, W, H, col) => {
      glow(g, 100, 126, 114, col, 0.55);
      lit(g, col, 12, () => [[58, 92, 22], [92, 70, 26], [130, 78, 24], [150, 100, 20], [74, 60, 18], [112, 48, 20], [100, 100, 24], [44, 112, 16]].forEach(([x, y, r]) => E(g, '#fff6cf', x, y, r)));
      [[70, 78, 8], [118, 66, 9], [140, 96, 7]].forEach(([x, y, r]) => E(g, col, x, y, r));
      F(g, '#e63946', 'M40 112 L160 112 L144 238 L56 238 Z'); P(g, '#fffaf2', [[70, 112], [92, 112], [90, 238], [76, 238]]); P(g, '#fffaf2', [[108, 112], [130, 112], [124, 238], [110, 238]]);
    })},

    // ---------- Andrew ----------
    stopwatch: {aspect: 0.82, add: false, color: '#7fd3ff', tex: T('stopwatch', 200, 244, (g, W, H, col) => {
      glow(g, 100, 138, 110, col, 0.55);
      R(g, '#c9c9d4', 88, 10, 24, 30, 6); g.save(); g.translate(160, 66); g.rotate(0.75); R(g, '#c9c9d4', -9, -14, 18, 24, 5); g.restore();
      lit(g, col, 16, () => E(g, col, 100, 140, 84)); E(g, '#fffdf5', 100, 140, 68);
      for(let k = 0; k < 12; k++){ const a = k * Math.PI / 6; R(g, INK, 100 + Math.cos(a) * 58 - 2, 140 + Math.sin(a) * 58 - 2, 5, 5, 2); }
      K(g, '#e63946', 6, 'M100 140 L134 98'); E(g, INK, 100, 140, 8);
    })},
    sneaker: {aspect: 1.5, add: false, flip: true, color: '#5ad18b', tex: T('sneaker', 270, 180, (g, W, H, col) => {
      glow(g, 140, 100, 128, col, 0.5);
      K(g, 'rgba(255,255,255,.7)', 5, 'M2 84 L20 84 M0 108 L16 108');
      lit(g, col, 14, () => F(g, col, 'M30 132 L30 68 Q30 50 50 52 L102 58 L156 96 Q214 100 244 118 Q256 124 254 134 Z'));
      F(g, '#fffaf2', 'M24 130 L254 130 Q262 152 244 158 L40 158 Q20 152 24 130 Z');
      K(g, '#ffffff', 5, 'M106 64 l22 24 M122 62 l22 28 M140 80 l12 14'); K(g, '#ffffff', 9, 'M64 124 L96 78');
    })},
    bottle: {aspect: 0.5, add: false, color: '#7fd3ff', tex: T('bottle', 130, 260, (g, W, H, col) => {
      glow(g, 65, 140, 104, col, 0.55);
      R(g, '#4a7fd6', 44, 8, 42, 28, 7); R(g, 'rgba(255,255,255,.7)', 50, 34, 30, 22);
      lit(g, col, 14, () => R(g, 'rgba(225,246,255,.6)', 26, 54, 78, 194, 26));
      R(g, col, 32, 112, 66, 130, 20); R(g, '#ffffff', 26, 132, 78, 38, 0); K(g, col, 4, 'M40 151 q12 -12 24 0 q12 12 24 0');
      R(g, 'rgba(255,255,255,.75)', 36, 70, 9, 150, 4);
    })},

    // ---------- Christy ----------
    cucumber: {aspect: 1.9, add: false, color: '#9fd66b', tex: T('cucumber', 280, 148, (g, W, H, col) => {
      glow(g, 140, 74, 132, col, 0.5);
      [78, 202].forEach(x => { lit(g, col, 12, () => E(g, '#4f8f3a', x, 74, 62)); E(g, '#c9efa0', x, 74, 52); E(g, '#e6f9c8', x, 74, 30);
        for(let k = 0; k < 8; k++){ const a = k * Math.PI / 4 + 0.3; E(g, col, x + Math.cos(a) * 38, 74 + Math.sin(a) * 38, 4, 7, a + 1.57); } });
    })},

    // ---------- what the friends throw when Amy calls them ----------
    piechart: {aspect: 1, add: false, color: '#ffcf4a', tex: T('piechart', 230, 230, (g, W, H, col) => {
      glow(g, 115, 115, 112, col, 0.5);
      lit(g, col, 14, () => E(g, col, 115, 115, 90));
      F(g, '#ff5a6e', 'M115 115 L115 25 A90 90 0 0 1 200 145 Z'); F(g, '#5ad1ff', 'M115 115 L200 145 A90 90 0 0 1 84 200 Z');
      K(g, '#ffffff', 4, 'M115 115 L115 25 M115 115 L200 145 M115 115 L84 200');
    })}
  };
}
