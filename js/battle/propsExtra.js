// More glowing props for fights (Amber, Dec 13-14: "Lots of props needed for sure" ... "MAKE DA PROPS").
//
// The first eight props (phone, receipt, love bomb, chain, halo, mask, flag, barrier) are drawn in vfx3d.js. Until
// now 19 of the 31 3D fighters had no move visuals at all: their moves played a pose and a burst. These are the
// props for their moves, drawn the same way: each one is a picture made in code (no image files), shown as a glowing
// sprite that flies, drops, rises or circles like the first eight.
//
// A prop here:  name: {aspect (width / height), add (true = light that adds, false = a solid picture),
//                      flip (true = drawn facing right; mirrored when the fighter on the right uses it),
//                      color (its own colour when a move doesn't give one), tex(colour, label)}
// label: a few words written ON the prop (a speech bubble's line, the stamp on a sheet of paper, a badge). Moves give
// it as [English, Japanese] in data/moveVisuals.js.
//
// vfx3d.js hands in its own drawing helpers so both files draw in one style.
// The drawing kit every prop file uses: the helpers vfx3d.js hands in, plus short forms for shapes.
//   T(key, w, h, draw)  a prop's texture maker: draw(g, w, h, colour, label), cached per colour and label
//   lit(g, col, blur, fn)  draw fn's shapes with a soft coloured glow behind them
//   write(g, text, x, y, maxW, px, colour)  centred text that shrinks until it fits
//   F(g, fill, d) / K(g, stroke, width, d)  fill / stroke a shape written as an SVG path
//   E ellipse, R rounded rectangle, P polygon, heart: filled shapes
export function drawKit({canvasTex, glow, rrect, heartPath, neon}){
  const INK = '#2a172b', GOLD = '#e9c46a';
  const T = (key, w, h, draw) => (col, label = '') => canvasTex(key + '|' + col + '|' + label, w, h, (g, W, H) => draw(g, W, H, col, label));
  const lit = (g, col, blur, fn) => { g.save(); g.shadowColor = col; g.shadowBlur = blur; fn(); g.restore(); };
  const write = (g, text, x, y, maxW, px, color = INK, weight = '900') => {
    let s = px; g.textAlign = 'center'; g.textBaseline = 'middle';
    do{ g.font = `${weight} ${s}px system-ui, "Hiragino Sans", "Noto Sans JP", sans-serif`; s -= 2; }while(g.measureText(text).width > maxW && s > 9);
    g.fillStyle = color; g.fillText(text, x, y);
  };
  const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
  const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  const shade = (g, a) => { g.fillStyle = a < 0 ? `rgba(0,0,0,${-a})` : `rgba(255,255,255,${a})`; };
  const sparkle = (g, pts) => pts.forEach(([x, y, r]) => glow(g, x, y, r * 4, '#ffffff', 0.9));
  const F = (g, fill, d) => { g.fillStyle = fill; g.fill(new Path2D(d)); };
  const K = (g, stroke, w, d) => { g.strokeStyle = stroke; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
  const E = (g, fill, x, y, rx, ry = rx, rot = 0) => { g.fillStyle = fill; ell(g, x, y, rx, ry, rot); g.fill(); };
  const R = (g, fill, x, y, w, h, r = 0) => { g.fillStyle = fill; rrect(g, x, y, w, h, r); g.fill(); };
  const P = (g, fill, pts) => { g.fillStyle = fill; poly(g, pts); g.fill(); };
  const heart = (g, fill, x, y, s) => { g.fillStyle = fill; heartPath(g, x, y, s); g.fill(); };
  return {canvasTex, glow, rrect, heartPath, neon, INK, GOLD, T, lit, write, ell, poly, shade, sparkle, F, K, E, R, P, heart};
}

export function extraGlow(h){
  const {canvasTex, glow, rrect, heartPath, neon, INK, GOLD, T, lit, write, ell, poly, shade, sparkle} = drawKit(h);

  return {
    // ---------- things people say ----------
    bubble: {aspect: 1.3, add: false, color: '#ffd36b', tex: T('bubble', 320, 246, (g, W, H, col, label) => {
      glow(g, 160, 112, 156, col, 0.55);
      lit(g, col, 20, () => { g.fillStyle = '#fffdf8'; rrect(g, 22, 22, 276, 150, 44); g.fill(); poly(g, [[72, 164], [52, 226], [126, 168]]); g.fill(); });
      g.strokeStyle = col; g.lineWidth = 5; rrect(g, 22, 22, 276, 150, 44); g.stroke();
      if(label) write(g, label, 160, 98, 236, 54);
      else [110, 160, 210].forEach(x => { g.fillStyle = INK; ell(g, x, 98, 12, 12); g.fill(); });
    })},

    // ---------- paper ----------
    paper: {aspect: 0.75, add: false, color: '#ff5a6e', tex: T('paper', 192, 256, (g, W, H, col, label) => {
      glow(g, 96, 128, 124, col, 0.5);
      lit(g, 'rgba(255,255,255,.9)', 14, () => { g.fillStyle = '#fffaf2'; poly(g, [[30, 20], [136, 20], [162, 46], [162, 236], [30, 236]]); g.fill(); });
      g.fillStyle = '#e4dccf'; poly(g, [[136, 20], [136, 46], [162, 46]]); g.fill();
      g.fillStyle = INK; g.globalAlpha = 0.55; for(let y = 140; y < 220; y += 17) g.fillRect(46, y, y > 200 ? 54 : 84 + (y * 5) % 18, 5); g.globalAlpha = 1;
      if(label){
        g.save(); g.translate(96, 88); g.rotate(-0.12);
        g.strokeStyle = col; g.lineWidth = 5; rrect(g, -58, -30, 116, 60, 10); g.stroke();
        write(g, label, 0, 2, 104, 40, col); g.restore();
      }else{ g.fillStyle = INK; g.globalAlpha = 0.55; for(let y = 60; y < 130; y += 17) g.fillRect(46, y, 92, 5); g.globalAlpha = 1; }
    })},
    slide: {aspect: 1.4, add: false, color: '#5ad1ff', tex: T('slide', 320, 228, (g, W, H, col, label) => {
      glow(g, 160, 114, 150, col, 0.5);
      lit(g, col, 16, () => { g.fillStyle = '#ffffff'; rrect(g, 20, 22, 280, 184, 12); g.fill(); });
      g.fillStyle = col; rrect(g, 36, 38, 150, 16, 6); g.fill();
      [[58, 30], [104, 54], [150, 84], [196, 122]].forEach(([x, h2]) => { g.fillStyle = col; g.globalAlpha = 0.85; g.fillRect(x, 188 - h2, 32, h2); }); g.globalAlpha = 1;
      neon(g, '#ff3b6b', 4, () => { g.beginPath(); g.moveTo(54, 150); g.lineTo(120, 122); g.lineTo(166, 96); g.lineTo(262, 44); g.moveTo(262, 44); g.lineTo(236, 48); g.moveTo(262, 44); g.lineTo(254, 70); });
      if(label) write(g, label, 238, 168, 96, 26, INK);
    })},
    clipboard: {aspect: 0.75, add: false, color: '#ff5a6e', tex: T('clipboard', 192, 256, (g, W, H, col) => {
      glow(g, 96, 128, 124, col, 0.5);
      lit(g, col, 14, () => { g.fillStyle = '#8a5a3c'; rrect(g, 26, 32, 140, 206, 14); g.fill(); });
      g.fillStyle = '#fffaf2'; rrect(g, 40, 54, 112, 172, 6); g.fill();
      g.fillStyle = '#c9c9d4'; rrect(g, 70, 18, 52, 30, 8); g.fill(); g.fillStyle = '#8f8f9c'; rrect(g, 84, 12, 24, 14, 5); g.fill();
      [78, 124, 170].forEach((y, i) => {
        g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(52, y - 12, 24, 24);
        g.fillStyle = INK; g.globalAlpha = 0.6; g.fillRect(86, y - 3, 54, 6); g.globalAlpha = 1;
        if(i < 2){ g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(54, y - 10); g.lineTo(74, y + 10); g.moveTo(74, y - 10); g.lineTo(54, y + 10); g.stroke(); }
      });
    })},
    letter: {aspect: 1.28, add: false, color: '#ff8fc8', tex: T('letter', 256, 200, (g, W, H, col) => {
      glow(g, 128, 100, 124, col, 0.55);
      lit(g, col, 14, () => { g.fillStyle = '#fffaf2'; rrect(g, 28, 36, 200, 130, 10); g.fill(); });
      g.strokeStyle = '#d9cfc2'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 40); g.lineTo(128, 112); g.lineTo(226, 40); g.moveTo(30, 162); g.lineTo(98, 98); g.moveTo(226, 162); g.lineTo(158, 98); g.stroke();
      lit(g, col, 10, () => { g.fillStyle = col; heartPath(g, 128, 116, 22); g.fill(); });
    })},

    // ---------- furniture and rooms ----------
    couch: {aspect: 1.5, add: false, color: '#9a7bd6', tex: T('couch', 320, 214, (g, W, H, col) => {
      glow(g, 160, 110, 150, col, 0.5);
      lit(g, col, 18, () => { g.fillStyle = col; rrect(g, 48, 42, 224, 104, 34); g.fill(); });
      shade(g, -0.22); rrect(g, 48, 42, 224, 104, 34); g.fill();
      g.fillStyle = col; rrect(g, 22, 82, 66, 104, 28); g.fill(); rrect(g, 232, 82, 66, 104, 28); g.fill();
      g.fillStyle = col; rrect(g, 76, 110, 168, 62, 18); g.fill();
      shade(g, 0.2); rrect(g, 80, 112, 78, 50, 16); g.fill(); rrect(g, 162, 112, 78, 50, 16); g.fill();
      shade(g, 0.28); rrect(g, 32, 90, 46, 18, 9); g.fill(); rrect(g, 242, 90, 46, 18, 9); g.fill();
      g.fillStyle = '#3a2a22'; g.fillRect(48, 186, 16, 14); g.fillRect(256, 186, 16, 14);
    })},
    podium: {aspect: 0.74, add: false, color: '#c9a27a', tex: T('podium', 190, 256, (g, W, H, col, label) => {
      glow(g, 95, 130, 120, col, 0.5);
      lit(g, col, 14, () => { g.fillStyle = '#6b4630'; poly(g, [[40, 76], [150, 60], [158, 86], [44, 104]]); g.fill(); });
      g.fillStyle = '#7d5438'; poly(g, [[58, 100], [142, 90], [134, 228], [64, 228]]); g.fill();
      shade(g, -0.18); poly(g, [[100, 95], [142, 90], [134, 228], [100, 228]]); g.fill();
      g.fillStyle = '#4b3122'; rrect(g, 46, 224, 106, 18, 6); g.fill();
      g.fillStyle = '#fffaf2'; rrect(g, 56, 30, 84, 34, 5); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; rrect(g, 56, 30, 84, 34, 5); g.stroke();
      write(g, label || 'RESERVED', 98, 48, 74, 18, '#7a1f2b');
    })},
    tv: {aspect: 1.25, add: false, color: '#ff3b3b', tex: T('tv', 320, 256, (g, W, H, col, label) => {
      glow(g, 160, 128, 156, col, 0.5);
      g.strokeStyle = '#8f8f9c'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(140, 40); g.lineTo(96, 6); g.moveTo(170, 40); g.lineTo(220, 8); g.stroke();
      lit(g, col, 16, () => { g.fillStyle = '#2b2230'; rrect(g, 22, 36, 276, 196, 24); g.fill(); });
      g.fillStyle = '#0d0a12'; rrect(g, 42, 54, 204, 160, 14); g.fill();
      g.save(); rrect(g, 42, 54, 204, 160, 14); g.clip();
      for(let i = 0; i < 520; i++){ g.fillStyle = `rgba(255,255,255,${0.05 + ((i * 37) % 17) / 90})`; g.fillRect(42 + (i * 61) % 204, 54 + (i * 97) % 160, 3, 2); }
      g.fillStyle = 'rgba(255,255,255,.06)'; for(let y = 56; y < 214; y += 6) g.fillRect(42, y, 204, 2);
      g.restore();
      if(label){ write(g, label, 144, 134, 180, 34, '#ffffff'); g.fillStyle = col; ell(g, 62, 74, 7, 7); g.fill(); }
      g.fillStyle = '#8f8f9c'; ell(g, 272, 92, 12, 12); g.fill(); ell(g, 272, 132, 12, 12); g.fill();
    })},

    // ---------- money ----------
    card: {aspect: 1.58, add: false, color: '#e9c46a', tex: T('card', 320, 202, (g, W, H, col, label) => {
      glow(g, 160, 101, 150, col, 0.5);
      lit(g, col, 16, () => { const gr = g.createLinearGradient(20, 20, 300, 182); gr.addColorStop(0, '#16161c'); gr.addColorStop(1, '#3c3c4a'); g.fillStyle = gr; rrect(g, 20, 20, 280, 162, 18); g.fill(); });
      g.fillStyle = GOLD; rrect(g, 46, 62, 46, 36, 7); g.fill(); g.strokeStyle = '#a8842f'; g.lineWidth = 2; g.beginPath(); g.moveTo(46, 80); g.lineTo(92, 80); g.moveTo(69, 62); g.lineTo(69, 98); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.75)'; for(let k = 0; k < 4; k++) for(let d = 0; d < 4; d++){ ell(g, 50 + k * 60 + d * 11, 132, 3.5, 3.5); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(46, 154, 90, 6);
      if(label){ g.save(); g.translate(170, 100); g.rotate(-0.16); g.strokeStyle = '#ff3b3b'; g.lineWidth = 6; rrect(g, -116, -32, 232, 64, 10); g.stroke(); write(g, label, 0, 2, 214, 46, '#ff3b3b'); g.restore(); }
      else { g.fillStyle = '#ff5a6e'; ell(g, 248, 62, 18, 18); g.fill(); g.fillStyle = 'rgba(233,196,106,.9)'; ell(g, 270, 62, 18, 18); g.fill(); }
    })},
    cash: {aspect: 1.3, add: false, color: '#5fbf7a', tex: T('cash', 300, 230, (g, W, H, col) => {
      glow(g, 150, 120, 140, col, 0.5);
      [-0.42, 0, 0.42].forEach(a => {
        g.save(); g.translate(150, 214); g.rotate(a);
        lit(g, col, 10, () => { g.fillStyle = col; rrect(g, -46, -178, 92, 150, 8); g.fill(); });
        g.strokeStyle = 'rgba(0,60,30,.55)'; g.lineWidth = 3; rrect(g, -38, -170, 76, 134, 5); g.stroke();
        g.fillStyle = 'rgba(0,60,30,.5)'; ell(g, 0, -104, 22, 28); g.fill();
        write(g, '$', 0, -103, 30, 34, '#eafff0'); g.restore();
      });
    })},
    coin: {aspect: 1, add: true, color: '#ffd36b', tex: T('coin', 256, 256, (g, W, H, col) => {
      glow(g, 128, 128, 124, col, 0.8);
      lit(g, col, 20, () => { const gr = g.createRadialGradient(100, 96, 10, 128, 128, 92); gr.addColorStop(0, '#fff6cf'); gr.addColorStop(0.6, col); gr.addColorStop(1, '#a8741a'); g.fillStyle = gr; ell(g, 128, 128, 90, 90); g.fill(); });
      g.strokeStyle = 'rgba(120,70,0,.6)'; g.lineWidth = 5; ell(g, 128, 128, 74, 74); g.stroke();
      g.strokeStyle = 'rgba(90,50,0,.85)'; g.lineWidth = 9; rrect(g, 84, 104, 56, 34, 17); g.stroke(); rrect(g, 116, 118, 56, 34, 17); g.stroke();   // two chain links
      sparkle(g, [[188, 66, 6], [70, 190, 4]]);
    })},
    watch: {aspect: 0.58, add: false, color: '#e9c46a', tex: T('watch', 150, 256, (g, W, H, col) => {
      glow(g, 75, 128, 112, col, 0.6);
      g.fillStyle = '#3a2c1f'; rrect(g, 50, 8, 50, 86, 10); g.fill(); rrect(g, 50, 162, 50, 86, 10); g.fill();
      lit(g, col, 18, () => { g.fillStyle = col; ell(g, 75, 128, 50, 50); g.fill(); });
      g.fillStyle = '#fffdf5'; ell(g, 75, 128, 38, 38); g.fill();
      g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(75, 128); g.lineTo(75, 102); g.moveTo(75, 128); g.lineTo(94, 138); g.stroke();
      g.fillStyle = col; rrect(g, 124, 120, 12, 16, 4); g.fill(); sparkle(g, [[108, 92, 5]]);
    })},

    // ---------- food and drink ----------
    cocktail: {aspect: 0.78, add: false, color: '#ff8fc8', tex: T('cocktail', 200, 256, (g, W, H, col) => {
      glow(g, 100, 118, 116, col, 0.55);
      g.fillStyle = col; g.globalAlpha = 0.8; poly(g, [[52, 70], [148, 70], [100, 132]]); g.fill(); g.globalAlpha = 1;
      neon(g, '#ffffff', 4, () => { g.beginPath(); g.moveTo(36, 48); g.lineTo(100, 134); g.lineTo(164, 48); g.closePath(); g.moveTo(100, 134); g.lineTo(100, 214); g.moveTo(62, 220); g.lineTo(138, 220); });
      g.strokeStyle = '#d9cfc2'; g.lineWidth = 3; g.beginPath(); g.moveTo(132, 30); g.lineTo(88, 96); g.stroke();
      g.fillStyle = '#8fbf5a'; ell(g, 96, 84, 13, 11, -0.6); g.fill(); g.fillStyle = '#ff3b3b'; ell(g, 100, 80, 4, 4); g.fill();
    })},
    cloche: {aspect: 1.3, add: false, color: '#d9d9e6', tex: T('cloche', 300, 230, (g, W, H, col) => {
      glow(g, 150, 120, 144, col, 0.5);
      lit(g, '#ffffff', 16, () => { const gr = g.createLinearGradient(40, 40, 260, 180); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#c4c4d2'); gr.addColorStop(1, '#8f8fa2'); g.fillStyle = gr; g.beginPath(); g.ellipse(150, 176, 112, 118, 0, Math.PI, 0); g.closePath(); g.fill(); });
      g.fillStyle = '#b3b3c4'; ell(g, 150, 52, 13, 11); g.fill();
      g.fillStyle = '#f4f1ee'; ell(g, 150, 184, 136, 16); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; ell(g, 150, 184, 136, 16); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.ellipse(150, 176, 86, 92, 0, Math.PI * 1.12, Math.PI * 1.36); g.stroke();
      sparkle(g, [[236, 80, 6]]);
    })},
    cake: {aspect: 1.1, add: false, color: '#ff9ec7', tex: T('cake', 256, 232, (g, W, H, col) => {
      glow(g, 128, 124, 124, col, 0.5);
      lit(g, col, 14, () => { g.fillStyle = '#fff3f8'; rrect(g, 44, 132, 168, 76, 12); g.fill(); g.fillStyle = col; rrect(g, 66, 86, 124, 56, 12); g.fill(); });
      g.fillStyle = col; for(let x = 52; x < 204; x += 24){ ell(g, x + 6, 134, 13, 15); g.fill(); }
      g.fillStyle = '#fff3f8'; for(let x = 74; x < 184; x += 22){ ell(g, x + 4, 88, 11, 12); g.fill(); }
      for(let k = 0; k < 9; k++){ const x = 72 + k * 14, y = k % 2 ? 60 : 66; g.fillStyle = k % 2 ? '#7fd3ff' : '#ffe08a'; g.fillRect(x - 2, y, 5, 26); glow(g, x, y - 8, 12, '#ffb347', 0.95); g.fillStyle = '#fff6cf'; ell(g, x, y - 6, 3, 6); g.fill(); }
    })},
    fries: {aspect: 0.78, add: false, color: '#ffcf4a', tex: T('fries', 200, 256, (g, W, H, col) => {
      glow(g, 100, 124, 116, col, 0.55);
      [[58, 40, -0.14], [80, 22, -0.05], [102, 30, 0.04], [124, 18, 0.1], [144, 44, 0.2], [68, 70, -0.2], [114, 56, 0.02], [134, 70, 0.16]].forEach(([x, y, a]) => { g.save(); g.translate(x, y); g.rotate(a); lit(g, col, 8, () => { g.fillStyle = col; rrect(g, -8, 0, 16, 120, 4); g.fill(); }); g.restore(); });
      lit(g, '#ff3b3b', 12, () => { g.fillStyle = '#e63946'; poly(g, [[36, 126], [164, 126], [146, 240], [54, 240]]); g.fill(); });
      g.fillStyle = '#ffffff'; g.globalAlpha = 0.9; ell(g, 100, 186, 22, 22); g.fill(); g.globalAlpha = 1; g.fillStyle = '#e63946'; heartPath(g, 100, 190, 13); g.fill();
    })},
    cupcake: {aspect: 0.78, add: false, color: '#ff9ec7', tex: T('cupcake', 200, 256, (g, W, H, col) => {
      glow(g, 100, 128, 116, col, 0.55);
      lit(g, col, 12, () => { g.fillStyle = '#b98356'; poly(g, [[46, 150], [154, 150], [138, 238], [62, 238]]); g.fill(); });
      g.strokeStyle = 'rgba(70,40,20,.4)'; g.lineWidth = 3; for(let k = 0; k < 6; k++){ g.beginPath(); g.moveTo(58 + k * 17, 152); g.lineTo(68 + k * 14, 236); g.stroke(); }
      g.fillStyle = col; ell(g, 100, 144, 62, 26); g.fill(); ell(g, 100, 112, 48, 24); g.fill(); ell(g, 100, 84, 32, 20); g.fill(); ell(g, 100, 62, 16, 13); g.fill();
      shade(g, 0.3); ell(g, 82, 138, 20, 8, -0.2); g.fill(); ell(g, 86, 106, 14, 6, -0.2); g.fill();
      g.fillStyle = '#e63946'; ell(g, 100, 44, 12, 12); g.fill(); g.strokeStyle = '#4d7a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(100, 34); g.quadraticCurveTo(108, 18, 120, 16); g.stroke();
    })},
    teacup: {aspect: 1.16, add: false, color: '#a8e6cf', tex: T('teacup', 256, 220, (g, W, H, col) => {
      glow(g, 128, 120, 124, col, 0.5);
      neon(g, '#ffffff', 3, () => { g.beginPath(); g.moveTo(98, 78); g.bezierCurveTo(84, 56, 112, 44, 98, 18); g.moveTo(134, 78); g.bezierCurveTo(120, 56, 148, 44, 134, 18); });
      lit(g, col, 14, () => { g.fillStyle = '#fffdf8'; g.beginPath(); g.moveTo(54, 92); g.lineTo(178, 92); g.bezierCurveTo(178, 164, 150, 178, 116, 178); g.bezierCurveTo(82, 178, 54, 164, 54, 92); g.closePath(); g.fill(); });
      g.strokeStyle = '#fffdf8'; g.lineWidth = 10; g.beginPath(); g.arc(186, 122, 22, -1.2, 1.3); g.stroke();
      g.fillStyle = col; ell(g, 116, 94, 58, 9); g.fill();
      g.fillStyle = '#fffdf8'; ell(g, 116, 190, 92, 12); g.fill(); g.strokeStyle = col; g.lineWidth = 3; ell(g, 116, 190, 92, 12); g.stroke();
    })},

    // ---------- objects with a story ----------
    note: {aspect: 1, add: true, color: '#ff8fc8', tex: T('note', 256, 256, (g, W, H, col) => {
      glow(g, 128, 128, 122, col, 0.65);
      neon(g, col, 9, () => { g.beginPath(); g.moveTo(96, 180); g.lineTo(96, 66); g.lineTo(190, 46); g.lineTo(190, 162); });
      neon(g, col, 12, () => { g.beginPath(); g.moveTo(96, 84); g.lineTo(190, 64); });
      lit(g, col, 16, () => { g.fillStyle = '#ffffff'; ell(g, 74, 184, 27, 20, -0.35); g.fill(); ell(g, 168, 166, 27, 20, -0.35); g.fill(); });
    })},
    guitar: {aspect: 0.44, add: false, color: '#d08a45', tex: T('guitar', 140, 320, (g, W, H, col) => {
      glow(g, 70, 200, 120, col, 0.5);
      g.fillStyle = '#5a3a22'; g.fillRect(60, 34, 20, 150); rrect(g, 52, 6, 36, 38, 8); g.fill();
      lit(g, col, 16, () => { g.fillStyle = col; ell(g, 70, 244, 56, 58); g.fill(); ell(g, 70, 176, 42, 40); g.fill(); });
      shade(g, -0.18); g.beginPath(); g.arc(70, 244, 56, -0.4, Math.PI * 0.9); g.arc(70, 244, 44, Math.PI * 0.9, -0.4, true); g.closePath(); g.fill();
      g.fillStyle = '#2a1a10'; ell(g, 70, 214, 17, 17); g.fill(); g.fillStyle = '#3a2416'; g.fillRect(46, 266, 48, 9);
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; [-6, -2, 2, 6].forEach(d => { g.beginPath(); g.moveTo(70 + d, 22); g.lineTo(70 + d, 270); g.stroke(); });
    })},
    mic: {aspect: 0.5, add: false, color: '#c9c9d4', tex: T('mic', 130, 256, (g, W, H, col) => {
      glow(g, 65, 100, 100, col, 0.55);
      g.fillStyle = '#2b2230'; poly(g, [[48, 108], [82, 108], [74, 244], [56, 244]]); g.fill();
      lit(g, col, 16, () => { const gr = g.createRadialGradient(50, 44, 6, 65, 62, 50); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#8f8f9c'); g.fillStyle = gr; ell(g, 65, 62, 44, 48); g.fill(); });
      g.strokeStyle = 'rgba(40,30,50,.45)'; g.lineWidth = 2; for(let k = -3; k <= 3; k++){ g.beginPath(); g.moveTo(65 + k * 13, 20); g.lineTo(65 + k * 13, 104); g.moveTo(24, 62 + k * 13); g.lineTo(106, 62 + k * 13); g.stroke(); }
      g.fillStyle = GOLD; g.fillRect(44, 104, 42, 10);
    })},
    hook: {aspect: 0.62, add: true, color: '#cfd8ff', tex: T('hook', 160, 256, (g, W, H, col) => {
      glow(g, 80, 160, 110, col, 0.5);
      neon(g, col, 3, () => { g.beginPath(); g.moveTo(96, 0); g.lineTo(96, 96); });
      neon(g, '#ffffff', 7, () => { g.beginPath(); g.moveTo(96, 92); g.lineTo(96, 186); g.arc(66, 186, 30, 0, Math.PI); g.lineTo(36, 160); g.moveTo(36, 160); g.lineTo(52, 174); });
      lit(g, '#ff4f8b', 16, () => { g.fillStyle = '#ff4f8b'; heartPath(g, 66, 226, 24); g.fill(); });
    })},
    keyfob: {aspect: 0.7, add: false, color: '#ff3b3b', tex: T('keyfob', 180, 256, (g, W, H, col) => {
      glow(g, 90, 140, 118, col, 0.55);
      g.strokeStyle = '#c9c9d4'; g.lineWidth = 6; ell(g, 74, 44, 24, 24); g.stroke();
      lit(g, col, 16, () => { g.fillStyle = '#23202b'; rrect(g, 30, 66, 96, 164, 34); g.fill(); });
      g.fillStyle = '#4a4656'; ell(g, 78, 112, 20, 20); g.fill(); ell(g, 78, 160, 20, 20); g.fill();
      g.fillStyle = col; ell(g, 78, 204, 14, 14); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(66, 164); g.lineTo(72, 154); g.lineTo(88, 154); g.lineTo(92, 164); g.closePath(); g.moveTo(84, 154); g.lineTo(96, 144); g.stroke();   // a car with its trunk up
      neon(g, col, 4, () => { g.beginPath(); g.arc(128, 150, 18, -0.9, 0.9); g.moveTo(152, 118); g.arc(128, 150, 40, -0.9, 0.9); });
    })},
    tape: {aspect: 4, add: false, color: '#ffd23f', tex: T('tape', 384, 96, (g, W, H, col) => {
      glow(g, 192, 48, 180, col, 0.35);
      g.save(); rrect(g, 8, 24, 368, 48, 6); g.clip();
      g.fillStyle = col; g.fillRect(0, 0, W, H); g.fillStyle = '#1b1320';
      for(let x = -40; x < 420; x += 56){ poly(g, [[x, 72], [x + 28, 72], [x + 60, 24], [x + 32, 24]]); g.fill(); }
      g.restore();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; rrect(g, 8, 24, 368, 48, 6); g.stroke();
    })},
    box: {aspect: 1, add: false, color: '#c77dff', tex: T('box', 256, 256, (g, W, H, col) => {
      glow(g, 128, 132, 124, col, 0.6);
      g.fillStyle = '#1b1320'; poly(g, [[54, 96], [202, 96], [214, 76], [42, 76]]); g.fill();
      glow(g, 106, 86, 12, '#ffe36b', 1); glow(g, 150, 86, 12, '#ffe36b', 1);   // something in there is looking out
      g.fillStyle = '#1b1320'; ell(g, 106, 86, 2.5, 6); g.fill(); ell(g, 150, 86, 2.5, 6); g.fill();
      lit(g, col, 16, () => { g.fillStyle = '#b98356'; rrect(g, 54, 96, 148, 132, 6); g.fill(); });
      g.fillStyle = '#a06f45'; poly(g, [[54, 96], [42, 76], [14, 100], [30, 122]]); g.fill(); poly(g, [[202, 96], [214, 76], [242, 100], [226, 122]]); g.fill();
      lit(g, col, 18, () => write(g, '?', 128, 166, 110, 104, col));
    })},
    trophy: {aspect: 0.78, add: false, color: '#ffd36b', tex: T('trophy', 200, 256, (g, W, H, col) => {
      glow(g, 100, 116, 116, col, 0.65);
      g.strokeStyle = col; g.lineWidth = 10; g.beginPath(); g.arc(48, 82, 26, Math.PI * 0.4, Math.PI * 1.6); g.stroke(); g.beginPath(); g.arc(152, 82, 26, Math.PI * 1.4, Math.PI * 0.6); g.stroke();
      lit(g, col, 18, () => { const gr = g.createLinearGradient(50, 30, 150, 150); gr.addColorStop(0, '#fff6cf'); gr.addColorStop(0.5, col); gr.addColorStop(1, '#a8741a'); g.fillStyle = gr; g.beginPath(); g.moveTo(48, 34); g.lineTo(152, 34); g.bezierCurveTo(152, 116, 128, 146, 100, 148); g.bezierCurveTo(72, 146, 48, 116, 48, 34); g.closePath(); g.fill(); });
      g.fillStyle = col; g.fillRect(90, 146, 20, 46); g.fillStyle = '#5a3a22'; rrect(g, 56, 190, 88, 46, 8); g.fill();
      g.fillStyle = '#fff6cf'; rrect(g, 72, 202, 56, 20, 4); g.fill(); write(g, '#1', 100, 213, 50, 18, '#5a3a22');
      sparkle(g, [[132, 56, 6], [70, 106, 4]]);
    })},
    lamp: {aspect: 0.62, add: true, color: '#ffb347', tex: T('lamp', 160, 256, (g, W, H, col) => {
      glow(g, 80, 138, 124, col, 0.85);
      neon(g, '#d9cfc2', 3, () => { g.beginPath(); g.arc(80, 54, 30, Math.PI, 0); });
      g.fillStyle = '#3a2c1f'; poly(g, [[52, 54], [108, 54], [118, 78], [42, 78]]); g.fill(); rrect(g, 44, 204, 72, 22, 6); g.fill();
      g.strokeStyle = '#d9cfc2'; g.lineWidth = 4; poly(g, [[46, 80], [114, 80], [108, 204], [52, 204]]); g.stroke();
      lit(g, col, 26, () => { const gr = g.createLinearGradient(0, 100, 0, 196); gr.addColorStop(0, '#fff6cf'); gr.addColorStop(1, col); g.fillStyle = gr; g.beginPath(); g.moveTo(80, 100); g.bezierCurveTo(112, 142, 104, 190, 80, 194); g.bezierCurveTo(56, 190, 48, 142, 80, 100); g.closePath(); g.fill(); });
    })},
    cloud: {aspect: 1.5, add: false, color: '#e8d9c3', tex: T('cloud', 320, 214, (g, W, H, col) => {
      glow(g, 160, 112, 150, col, 0.45);
      g.save(); g.shadowColor = col; g.shadowBlur = 26; g.fillStyle = col; g.globalAlpha = 0.9;
      [[84, 128, 46], [128, 98, 56], [186, 92, 62], [236, 122, 48], [160, 138, 58], [208, 142, 44], [112, 144, 42]].forEach(([x, y, r]) => { ell(g, x, y, r, r * 0.86); g.fill(); });
      g.restore();
      g.fillStyle = 'rgba(255,255,255,.38)'; [[118, 84, 30, 18], [182, 72, 36, 20], [226, 108, 22, 13]].forEach(([x, y, rx, ry]) => { ell(g, x, y, rx, ry, -0.15); g.fill(); });
      g.fillStyle = 'rgba(0,0,0,.10)'; ell(g, 160, 166, 88, 14); g.fill();
    })},
    ringlight: {aspect: 1, add: true, color: '#fff3d6', tex: T('ringlight', 256, 256, (g, W, H, col) => {
      glow(g, 128, 112, 126, col, 0.6);
      neon(g, '#8f8f9c', 4, () => { g.beginPath(); g.moveTo(128, 204); g.lineTo(128, 250); g.moveTo(98, 252); g.lineTo(158, 252); });
      neon(g, col, 16, () => { g.beginPath(); g.arc(128, 112, 84, 0, Math.PI * 2); });
      g.fillStyle = 'rgba(20,12,28,.85)'; rrect(g, 108, 76, 40, 72, 8); g.fill(); g.fillStyle = '#ff4f8b'; heartPath(g, 128, 116, 12); g.fill();
    })},
    masks: {aspect: 1.3, add: false, color: '#b9a3ff', tex: T('masks', 320, 246, (g, W, H, col) => {
      glow(g, 160, 123, 154, col, 0.5);
      const mask = (x, y, rot, fill, happy) => { g.save(); g.translate(x, y); g.rotate(rot);
        lit(g, col, 14, () => { g.fillStyle = fill; g.beginPath(); g.moveTo(-62, -70); g.quadraticCurveTo(0, -92, 62, -70); g.quadraticCurveTo(70, 30, 0, 86); g.quadraticCurveTo(-70, 30, -62, -70); g.closePath(); g.fill(); });
        g.fillStyle = '#1b1320';
        [-28, 28].forEach(ex => { g.beginPath(); if(happy){ g.moveTo(ex - 18, -24); g.quadraticCurveTo(ex, -44, ex + 18, -24); g.quadraticCurveTo(ex, -32, ex - 18, -24); } else { g.moveTo(ex - 18, -34); g.quadraticCurveTo(ex, -14, ex + 18, -34); g.quadraticCurveTo(ex, -24, ex - 18, -34); } g.fill(); });
        g.beginPath(); if(happy){ g.moveTo(-34, 18); g.quadraticCurveTo(0, 62, 34, 18); g.quadraticCurveTo(0, 36, -34, 18); } else { g.moveTo(-32, 48); g.quadraticCurveTo(0, 8, 32, 48); g.quadraticCurveTo(0, 30, -32, 48); } g.fill();
        g.restore(); };
      mask(206, 136, 0.16, col, false); mask(112, 112, -0.14, '#fffdf8', true);
    })},
    tear: {aspect: 0.7, add: true, color: '#7fd3ff', tex: T('tear', 160, 230, (g, W, H, col) => {
      glow(g, 80, 136, 100, col, 0.7);
      lit(g, col, 18, () => { const gr = g.createLinearGradient(0, 30, 0, 210); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, col); g.fillStyle = gr; g.beginPath(); g.moveTo(80, 22); g.bezierCurveTo(132, 110, 136, 200, 80, 204); g.bezierCurveTo(24, 200, 28, 110, 80, 22); g.closePath(); g.fill(); });
      g.fillStyle = 'rgba(255,255,255,.85)'; ell(g, 62, 150, 9, 18, 0.3); g.fill();
    })},
    flame: {aspect: 0.78, add: true, color: '#ff4a2e', tex: T('flame', 200, 256, (g, W, H, col) => {
      glow(g, 100, 150, 118, col, 0.85);
      lit(g, col, 24, () => { const gr = g.createLinearGradient(0, 40, 0, 240); gr.addColorStop(0, col); gr.addColorStop(0.55, '#ff9a3c'); gr.addColorStop(1, '#fff0a8'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(100, 30); g.bezierCurveTo(128, 78, 178, 110, 162, 180); g.bezierCurveTo(152, 226, 122, 242, 100, 242); g.bezierCurveTo(78, 242, 48, 226, 38, 180); g.bezierCurveTo(22, 110, 72, 78, 100, 30); g.closePath(); g.fill();
        poly(g, [[62, 96], [44, 50], [84, 84]]); g.fill(); poly(g, [[138, 96], [156, 50], [116, 84]]); g.fill(); });
      g.fillStyle = '#2a0a08'; poly(g, [[66, 150], [94, 162], [68, 168]]); g.fill(); poly(g, [[134, 150], [106, 162], [132, 168]]); g.fill();
      g.strokeStyle = '#2a0a08'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(76, 200); g.quadraticCurveTo(100, 214, 124, 200); g.stroke();
    })},
    badge: {aspect: 0.78, add: false, color: '#ff5a6e', tex: T('badge', 200, 256, (g, W, H, col, label) => {
      glow(g, 100, 150, 116, col, 0.5);
      g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.moveTo(70, 0); g.lineTo(100, 70); g.lineTo(130, 0); g.stroke();
      g.fillStyle = '#c9c9d4'; rrect(g, 88, 62, 24, 22, 5); g.fill();
      lit(g, col, 14, () => { g.fillStyle = '#fffdf8'; rrect(g, 30, 82, 140, 162, 12); g.fill(); });
      g.fillStyle = col; rrect(g, 30, 82, 140, 34, 12); g.fill(); g.fillRect(30, 100, 140, 16);
      write(g, 'HELLO', 100, 100, 110, 18, '#ffffff');
      g.fillStyle = '#d9cfc2'; ell(g, 100, 150, 18, 18); g.fill(); g.beginPath(); g.ellipse(100, 196, 32, 24, 0, Math.PI, 0); g.fill();
      write(g, label || 'STAFF', 100, 218, 124, 22, INK);
    })},
    hand: {aspect: 0.78, add: true, color: '#ff7a7a', tex: T('hand', 200, 256, (g, W, H, col) => {
      glow(g, 100, 136, 118, col, 0.7);
      lit(g, col, 18, () => { g.fillStyle = '#ffffff';
        rrect(g, 50, 122, 104, 110, 34); g.fill();
        [[54, 62, 24, 92], [80, 38, 24, 112], [106, 46, 24, 104], [132, 70, 22, 84]].forEach(([x, y, w, h2]) => { rrect(g, x, y, w, h2, 12); g.fill(); });
        g.save(); g.translate(48, 170); g.rotate(-0.75); rrect(g, -14, -62, 26, 74, 13); g.fill(); g.restore(); });
      g.strokeStyle = col; g.lineWidth = 3; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(72, 176); g.quadraticCurveTo(104, 196, 138, 168); g.stroke(); g.globalAlpha = 1;
    })},
    cologne: {aspect: 0.66, add: false, color: '#ffcf6b', tex: T('cologne', 170, 256, (g, W, H, col) => {
      glow(g, 76, 150, 110, col, 0.55);
      g.fillStyle = GOLD; rrect(g, 52, 34, 44, 32, 6); g.fill(); g.fillStyle = '#c9c9d4'; g.fillRect(62, 66, 24, 18);
      lit(g, col, 16, () => { g.fillStyle = 'rgba(255,255,255,.92)'; rrect(g, 28, 84, 92, 150, 16); g.fill(); });
      g.fillStyle = col; g.globalAlpha = 0.75; rrect(g, 36, 128, 76, 98, 10); g.fill(); g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(40, 96, 10, 120);
      [[118, 40, 9], [140, 28, 6], [136, 54, 7], [158, 44, 5], [154, 18, 4], [122, 18, 5]].forEach(([x, y, r]) => glow(g, x, y, r * 2.4, '#ffffff', 0.9));
    })},
    rose: {aspect: 0.58, add: false, color: '#e63946', tex: T('rose', 150, 256, (g, W, H, col) => {
      glow(g, 75, 84, 96, col, 0.6);
      g.strokeStyle = '#4d7a3a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(75, 110); g.quadraticCurveTo(62, 180, 78, 250); g.stroke();
      g.fillStyle = '#5f9a48'; ell(g, 100, 176, 26, 11, -0.6); g.fill(); ell(g, 46, 204, 24, 10, 0.6); g.fill();
      lit(g, col, 18, () => { g.fillStyle = col; ell(g, 75, 72, 50, 48); g.fill(); });
      g.strokeStyle = 'rgba(90,0,20,.55)'; g.lineWidth = 4; g.beginPath(); for(let a = 0; a < 15; a += 0.2){ const r = 4 + a * 2.8; const x = 75 + Math.cos(a) * r, y = 72 + Math.sin(a) * r * 0.95; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      shade(g, 0.25); ell(g, 56, 52, 14, 8, -0.5); g.fill();
    })},
    book: {aspect: 1.2, add: false, color: '#7fa8ff', tex: T('book', 256, 214, (g, W, H, col) => {
      glow(g, 128, 108, 124, col, 0.5);
      g.fillStyle = '#fffaf2'; rrect(g, 46, 44, 172, 140, 8); g.fill();
      lit(g, col, 14, () => { g.fillStyle = col; rrect(g, 36, 30, 172, 148, 10); g.fill(); });
      shade(g, -0.22); g.fillRect(36, 30, 20, 148);
      g.fillStyle = 'rgba(255,255,255,.85)'; rrect(g, 76, 60, 112, 14, 5); g.fill(); rrect(g, 76, 86, 76, 10, 5); g.fill();
      g.fillStyle = '#ff5a6e'; poly(g, [[170, 30], [190, 30], [190, 78], [180, 66], [170, 78]]); g.fill();
    })},
    paw: {aspect: 1, add: true, color: '#ffc58a', tex: T('paw', 256, 256, (g, W, H, col) => {
      glow(g, 128, 136, 122, col, 0.7);
      lit(g, col, 18, () => { g.fillStyle = '#ffffff'; ell(g, 128, 164, 52, 44); g.fill(); [[66, 106, 20, 26, -0.35], [106, 70, 21, 28, -0.1], [150, 70, 21, 28, 0.1], [190, 106, 20, 26, 0.35]].forEach(([x, y, rx, ry, r]) => { ell(g, x, y, rx, ry, r); g.fill(); }); });
    })},
    star: {aspect: 1, add: true, color: '#fff3b0', tex: T('star', 200, 200, (g, W, H, col) => {
      glow(g, 100, 100, 96, col, 0.75);
      lit(g, col, 18, () => { g.fillStyle = '#ffffff'; g.beginPath(); for(let k = 0; k < 8; k++){ const a = k * Math.PI / 4 - Math.PI / 2, r = k % 2 ? 16 : (k % 4 ? 52 : 82); g.lineTo(100 + Math.cos(a) * r, 100 + Math.sin(a) * r); } g.closePath(); g.fill(); });
    })},
    eye: {aspect: 1.5, add: true, color: '#b06bff', tex: T('eye', 256, 170, (g, W, H, col) => {
      glow(g, 128, 85, 120, col, 0.6);
      lit(g, col, 16, () => { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(20, 85); g.quadraticCurveTo(128, -10, 236, 85); g.quadraticCurveTo(128, 180, 20, 85); g.closePath(); g.fill(); });
      g.fillStyle = col; ell(g, 128, 85, 40, 40); g.fill(); g.fillStyle = '#12091a'; ell(g, 128, 85, 19, 19); g.fill(); g.fillStyle = '#ffffff'; ell(g, 114, 72, 7, 7); g.fill();
      neon(g, col, 3, () => { g.beginPath(); g.moveTo(20, 85); g.quadraticCurveTo(128, -10, 236, 85); g.quadraticCurveTo(128, 180, 20, 85); });
    })}
  };
}
