// "Big move" cutscenes: before any special, the attacker gets a short, themed,
// cutscene-style intro that matches their vibe. Layers: themed backdrop with
// spinning rays, a particle storm of their motifs, the character sliding in,
// a manga-style eye close-up, and the move name slamming in.
// Tap to skip. ~2.2 s (The Pattern is slower and heavier: ~2.8 s).
import {state} from '../state.js';
import {hasModel3d, portraitWithin} from './portrait3d.js';
import {motionReduced} from '../settings.js';
import {AudioManager} from '../audioManager.js';
import {eyeStrip} from '../../data/eyeStrips.js';
import {fitStrip} from './vfx.js';

const T = (en, ja) => state.lang === 'ja' ? (ja || en) : en;
const TALK = id => `assets/sprites/clean/talk/${id}.png`;

// Where each character's eyes are in their art (fraction of the image height), measured by hand.
const EYES = {two_am: .165, preference: .17, coworker: .135, house_date: .15, demon: .19, broke_dreamer: .195,
  millionaire: .18, body_bag: .2, dark_humor: .175, old_young: .19, lucien_reservation_mirage: .165,
  roman_industry_mystery: .18, nico_boundary_pusher: .15, blake_disruptor: .15, julian_softboi_savior: .16,
  love_bomber: .205, ivy_mercer: .16, simone_brooks: .185, camila_reyes: .15, normal_fake: .175};

// colors: [main, accent, dark]; motifs: glyphs/words that fly; style: how they move
export const BIG_MOVE_THEMES = {
  amy:        {art: 'assets/sprites/clean/fullbody/amy.png', face: .195, eyeZoom: 3.2, colors: ['#ff5fc4', '#ffd36b', '#2a0a2e'], motifs: ['✦', '♡', '✧', '👑', '💅', '✦'], style: 'rise', title: ['Amy', 'エイミー']},
  goddess:    {art: 'assets/sprites/clean/amy/goddess_amy_v2.webp', face: .2, eyeZoom: 3.4, colors: ['#ffd36b', '#ff9ad5', '#3a1030'], motifs: ['✦', '♡', '☾', '✧', '❀'], style: 'orbit', rays: true, title: ['Goddess Amy', '女神エイミー']},
  two_am:     {colors: ['#5a6cff', '#b28dff', '#070a22'], motifs: ['wyd', 'u up?', '💬', '📱', '🌙', 'come thru', '2:00'], style: 'rain'},
  preference: {colors: ['#d8a541', '#c01f3a', '#1d0c07'], motifs: ['⚔️', '🛡️', '“exotic”', '“preference”', '👑'], style: 'burst'},
  coworker:   {colors: ['#38c6b7', '#9aa7b3', '#0b1b22'], motifs: ['📎', '📊', '☕', '💼', '🔔 Slack', '“quick sync?”'], style: 'rain'},
  house_date: {colors: ['#ff9a4d', '#ffd29a', '#2a1406'], motifs: ['🛋️', '📺', '🍕', '“Netflix?”', '🧾 $0'], style: 'float'},
  demon:      {colors: ['#ff3b2f', '#ff9d2f', '#1a0303'], motifs: ['🔥', '😈', '⛓️', '🔥', '“my demons”'], style: 'rise'},
  broke_dreamer: {colors: ['#ffd23f', '#9b5cff', '#1a0f2e'], motifs: ['💡', '🚀', '📉', '$0', '“my vision”'], style: 'burst'},
  millionaire: {colors: ['#e8c25a', '#2fbf71', '#0d1a0f'], motifs: ['$', '💸', '💎', '🛥️', '$', '“quiet luxury”'], style: 'rain'},
  body_bag:   {colors: ['#b3122e', '#8c8c8c', '#0a0a0c'], motifs: ['🎙️', '📼', '🚨', '🔦', '“so anyway…”'], style: 'flicker'},
  dark_humor: {colors: ['#9b5cff', '#7dff8a', '#120a1a'], motifs: ['💀', '😂', '🃏', '“jk… unless?”'], style: 'burst'},
  old_young:  {colors: ['#c8913f', '#e9d6a6', '#1c1208'], motifs: ['🏆', '🍷', '🎸', '👔', '“mature for your age”'], style: 'float'},
  lucien_reservation_mirage: {colors: ['#8a1538', '#e7c46a', '#16040a'], motifs: ['🍷', '🕯️', '📋', '🔒', '“we’re fully booked”'], style: 'float'},
  roman_industry_mystery: {colors: ['#c0c6d0', '#6b6f7a', '#07080b'], motifs: ['🎬', '🎤', '📸', '🕶️', '“I know people”'], style: 'flash'},
  nico_boundary_pusher: {colors: ['#ff4f9a', '#ff9e3d', '#22060f'], motifs: ['👉', '🙃', '⚠️', '“relax”', '“it’s a joke”'], style: 'burst'},
  blake_disruptor: {colors: ['#3d8bff', '#e8f0ff', '#061228'], motifs: ['📈', '📊', '🚀', '💼', '“disrupt”'], style: 'rise'},
  julian_softboi_savior: {colors: ['#b79cff', '#9fe0b5', '#120f22'], motifs: ['🌿', '📖', '🕊️', '🫶', '“I’m in my healing era”'], style: 'float'},
  love_bomber: {colors: ['#ff2d55', '#ff9ac1', '#24030c'], motifs: ['🌹', '💐', '♥', '💌', '♥', '“soulmate”'], style: 'burst'},
  ivy_mercer: {colors: ['#b8c7ff', '#e9eaff', '#0a0d22'], motifs: ['🌙', '✒️', '🍞', '✨', '“maybe someday”'], style: 'float'},
  simone_brooks: {colors: ['#ffcf3f', '#ff6fb1', '#1f1206'], motifs: ['⭐', '🏳️‍🌈', '📋', '⭐', '“prove it”'], style: 'burst'},
  camila_reyes: {colors: ['#ff8fb1', '#ffd1b0', '#250b14'], motifs: ['📸', '💗', '🤫', '“close friends only”'], style: 'flash'},
  normal_fake: {colors: ['#d9c7a3', '#ff2e3e', '#1a1310'], motifs: ['🙂', '✔️', '🚩', '🚩', '🚩'], style: 'rain', reveal: true},
  // friends (blue), their secret green-flag forms and the green flags (green)
  malik:  {art: 'assets/sprites/clean/fullbody/malik.png', face: .128, eyeZoom: 3, colors: ['#4aa8ff', '#ffd36b', '#06142a'], motifs: ['🛡️', '🚗', '💪', '🔑', '“be so for real”'], style: 'burst', title: ['Malik', 'マリク']},
  min:    {art: 'assets/sprites/clean/fullbody/min.png', face: .12, eyeZoom: 3, colors: ['#7fa8ff', '#d6e2ff', '#0a1022'], motifs: ['…', '👀', '📵', '…', '“…”'], style: 'float', title: ['Min', 'ミン']},
  jade:   {art: 'assets/sprites/clean/fullbody/jade.png', face: .145, eyeZoom: 3, colors: ['#c45cff', '#ffd36b', '#1c0826'], motifs: ['💅', '👑', '✨', '💄', '“stand up”'], style: 'rise', title: ['Jade', 'ジェイド']},
  chloe:  {art: 'assets/sprites/clean/fullbody/chloe.png', face: .165, eyeZoom: 3, colors: ['#ffb347', '#5ac8ff', '#1d1206'], motifs: ['🔍', '📸', '🧾', '📂', '“receipts”'], style: 'rain', title: ['Chloe', 'クロエ']},
  mia:    {art: 'assets/sprites/clean/fullbody/mia.png', face: .168, faceX: .47, eyeZoom: 3, colors: ['#ff6f91', '#ffe0e9', '#250810'], motifs: ['🚫', '✋', 'NO', '🍰', 'NO'], style: 'burst', title: ['Mia', 'ミア']},
  malik_gf: {art: 'assets/sprites/clean/fullbody/malik.png', face: .128, eyeZoom: 3, colors: ['#3fd47a', '#ffd36b', '#062012'], motifs: ['🌅', '💐', '🗓️', '💚', '“I planned it”'], style: 'float', title: ['Malik · Green Flag', 'マリク・グリーンフラッグ']},
  min_gf:   {art: 'assets/sprites/clean/fullbody/min.png', face: .12, eyeZoom: 3, colors: ['#3fd47a', '#9fe6ff', '#041a14'], motifs: ['🐠', '🎟️', '💚', '🫧', '“…I like you.”'], style: 'float', title: ['Min · Green Flag', 'ミン・グリーンフラッグ']},
  mia_gf:   {art: 'assets/sprites/clean/fullbody/mia.png', face: .168, faceX: .47, eyeZoom: 3, colors: ['#3fd47a', '#ffb3c7', '#06200f'], motifs: ['🍰', '☕', '💚', '🍓', '“behave”'], style: 'rise', title: ['Mia · Green Flag', 'ミア・グリーンフラッグ']},
  xavier: {art: 'assets/sprites/clean/fullbody/xavier.png', face: .13, eyeZoom: 3, colors: ['#3fd47a', '#ffe08a', '#061a10'], motifs: ['📚', '🔭', '⭐', '🌌', '“have you read…”'], style: 'orbit', title: ['Xavier', 'ザビエル']},
  james:  {art: 'assets/sprites/clean/fullbody/james.png', face: .13, eyeZoom: 3, colors: ['#3fd47a', '#ffb347', '#120d04'], motifs: ['🍟', '🍿', '🎬', '🚗', '“home safe?”'], style: 'rain', title: ['James', 'ジェームズ']},
  andrew: {art: 'assets/sprites/clean/fullbody/andrew.png', face: .125, eyeZoom: 3, colors: ['#3fd47a', '#c9f27a', '#0a1a06'], motifs: ['🐕', '🌳', '🥤', '🕯️', '“table for two”'], style: 'float', title: ['Andrew', 'アンドリュー']},
  christy: {art: 'assets/sprites/clean/fullbody/christy.png', face: .135, eyeZoom: 3, colors: ['#3fd47a', '#ffc6d9', '#0e1a12'], motifs: ['🌿', '🍵', '🧖‍♀️', '💆‍♀️', '“you deserve this”'], style: 'rise', title: ['Christy', 'クリスティ']},
  algorithm:  {art: 'assets/cutins/bosses/clean/algorithm_neon_cyberpunk_avatar_with_glitch_effects.webp', face: .36, faceX: .5, eyeZoom: 1.6, colors: ['#b04dff', '#29e6ff', '#07020f'], motifs: ['0', '1', '♥', '✕', '✓', '⟲', 'MATCH%'], style: 'glitch'},
  pattern:    {art: 'assets/cutins/bosses/clean/pattern_shadowy_spirit_with_heart_chains.webp', face: .27, faceX: .5, eyeZoom: 1.8, colors: ['#ff2a4f', '#5a0a1e', '#000000'], motifs: ['⛓️', '🖤', '↻', '⛓️', '“you know me”'], style: 'chains', heavy: true}
};

// --- motif particles on a canvas ---
function runParticles(canvas, theme){
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = canvas.width = canvas.clientWidth * dpr, H = canvas.height = canvas.clientHeight * dpr;
  const N = theme.style === 'chains' ? 26 : 46;
  const P = Array.from({length: N}, (_, i) => {
    const g = theme.motifs[i % theme.motifs.length], word = g.length > 3;
    const p = {g, word, s: (word ? 15 : 26 + Math.random() * 30) * dpr, a: Math.random() * Math.PI * 2, spin: (Math.random() - .5) * 2, x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, life: Math.random()};
    switch(theme.style){
      case 'rain': p.y = -Math.random() * H; p.vy = (300 + Math.random() * 500) * dpr; p.vx = -60 * dpr; break;
      case 'rise': p.y = H + Math.random() * H * .6; p.vy = -(220 + Math.random() * 380) * dpr; p.vx = (Math.random() - .5) * 60 * dpr; break;
      case 'burst': case 'flash': { const ang = Math.random() * Math.PI * 2, sp = (260 + Math.random() * 620) * dpr; p.x = W / 2; p.y = H / 2; p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp; break; }
      case 'orbit': p.r = (.18 + Math.random() * .4) * Math.min(W, H); p.w = (Math.random() < .5 ? -1 : 1) * (1.2 + Math.random() * 1.6); break;
      case 'chains': p.x = Math.random() * W; p.y = Math.random() * H; p.vx = (Math.random() - .5) * 40 * dpr; p.vy = (Math.random() - .5) * 40 * dpr; p.s *= 1.4; break;
      default: p.vy = -(40 + Math.random() * 80) * dpr; p.vx = (Math.random() - .5) * 50 * dpr;   // float
    }
    return p;
  });
  let last = performance.now(), raf = 0, t = 0, alive = true;
  const frame = now => {
    if(!alive) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for(const p of P){
      if(theme.style === 'orbit'){ p.a += p.w * dt; p.x = W / 2 + Math.cos(p.a) * p.r * 1.4; p.y = H / 2 + Math.sin(p.a) * p.r * .55; }
      else { p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt; }
      if(theme.style === 'rain' && p.y > H + 40){ p.y = -40; p.x = Math.random() * W * 1.2; }
      if(theme.style === 'rise' && p.y < -40){ p.y = H + 40; p.x = Math.random() * W; }
      let alpha = theme.style === 'burst' || theme.style === 'flash' ? Math.max(0, 1 - t * .55) : .95;
      if(theme.style === 'flicker') alpha = Math.random() < .2 ? .15 : .9;
      if(theme.style === 'chains') alpha = .55 + Math.sin(t * 2 + p.life * 6) * .3;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(p.x, p.y); ctx.rotate(p.word ? 0 : p.a * .4);
      if(p.word){
        ctx.font = `800 ${p.s}px system-ui, sans-serif`;
        const w = ctx.measureText(p.g).width + 18 * dpr, h = p.s + 12 * dpr;
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.strokeStyle = theme.colors[0]; ctx.lineWidth = 2 * dpr;
        ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillText(p.g, 0, 1);
      } else {
        ctx.font = `${p.s}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.shadowColor = theme.colors[0]; ctx.shadowBlur = 14 * dpr;
        ctx.fillStyle = theme.colors[1]; ctx.fillText(p.g, 0, 0);
      }
      ctx.restore();
    }
    if(theme.style === 'glitch' && Math.random() < .35){
      for(let k = 0; k < 4; k++){ ctx.fillStyle = Math.random() < .5 ? 'rgba(255,40,200,.25)' : 'rgba(40,230,255,.22)'; ctx.fillRect(0, Math.random() * H, W, (4 + Math.random() * 30) * dpr); }
    }
    if(theme.style === 'flash' && Math.random() < .08){ ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, 0, W, H); }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { alive = false; cancelAnimationFrame(raf); };
}

// who: 'amy' | 'goddess' | enemy id. side: 'player' | 'enemy'.
// Big-move cutscenes always play in full (tap to skip); only reduced-motion mode shortens them.
const seenThisBattle = new Set();
export function resetBigMoveMemory(){ seenThisBattle.clear(); }

// 3D everywhere (Dec 13, Amber): a character with a 3D model shows the model in the cut-in (a rendered eye-level
// strip and an action-pose figure, js/battle/portrait3d.js); painted art only for characters without one yet.
export function playBigMove(args, done){
  const who = args.who;
  if(!hasModel3d(who)) return showBigMove(args, null, null, done);
  const theme = BIG_MOVE_THEMES[who] || {};
  const opts = {outfit: (who === 'amy') ? state.outfit : null, color: (theme.colors || ['#ff4060'])[0]};
  Promise.all([portraitWithin(who, 'strip', opts, 1800), portraitWithin(who, 'full', opts, 1800)])
    .then(([strip, full]) => showBigMove(args, strip, full, done));
}
function showBigMove({who, side = 'enemy', moveName, characterName, subtitle = ''}, strip3d, full3d, done){
  const key = `${side}|${who}|${moveName}`;
  const calm = motionReduced();
  const short = calm;
  seenThisBattle.add(key);
  const theme = BIG_MOVE_THEMES[who] || {colors: ['#ff4060', '#ffb0c0', '#1a0610'], motifs: ['🚩', '♥', '✕'], style: 'burst'};
  const art = full3d || theme.art || TALK(who);
  const face = theme.face ?? .17;
  const host = document.getElementById('fxLayer') || document.getElementById('stage');
  if(!host || !Element.prototype.animate){ done && done(); return; }
  const [c1, c2, c3] = theme.colors;
  const root = document.createElement('div');
  root.className = `bigmove ${side} style-${theme.style}${theme.heavy ? ' heavy' : ''}${short ? ' short' : ''}${calm ? ' calm' : ''}`;
  root.style.setProperty('--c1', c1); root.style.setProperty('--c2', c2); root.style.setProperty('--c3', c3);
  const title = theme.title ? T(...theme.title) : characterName;
  root.innerHTML = `
    <div class="bm-bg"></div><div class="bm-rays"></div>
    <canvas class="bm-fx"></canvas>
    <div class="bm-panel"><img class="bm-art" alt=""></div>
    <div class="bm-eyes"><div class="bm-eyes-inner"></div></div>
    <div class="bm-name"><small>${title}${subtitle ? ' · ' + subtitle : ''}</small><b data-t=""></b></div>`;
  root.querySelector('.bm-name b').textContent = moveName;
  root.querySelector('.bm-name b').dataset.t = moveName;
  root.querySelector('.bm-art').src = art;
  // Amber's dedicated eye-strip close-up, when the character has one (Goddess Amy uses Amy's)
  const stripUrl = strip3d || eyeStrip(who === 'goddess' ? 'amy' : who, 'special');
  if(stripUrl){
    root.classList.add('has-strip');
    const box = document.createElement('div'); box.className = 'bm-stripbox';
    const st = document.createElement('img'); st.className = 'bm-strip'; st.alt = ''; st.src = stripUrl;
    box.append(st); root.querySelector('.bm-eyes').after(box);
    requestAnimationFrame(() => fitStrip(st, {box, target: .52, fill: 'flash', share: .86, pass: side === 'enemy' ? 'right' : 'left', dur: (parseFloat(root.style.getPropertyValue('--dur')) || 2600) / 1000}));
  }
  const eyes = root.querySelector('.bm-eyes-inner');
  eyes.style.backgroundImage = `url("${art}")`;
  host.append(root);
  // frame the eyes: find the top of the head, then the eyes sit a little below it
  const probe = new Image();
  probe.onload = () => {
    const strip = root.querySelector('.bm-eyes'); if(!strip) return;
    let top = 0, cx = .5;
    try{
      const c = document.createElement('canvas'), h = 160, w = Math.round(h * probe.width / probe.height);
      c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(probe, 0, 0, w, h);
      const a = g.getImageData(0, 0, w, h).data;
      let ty = -1;
      outer: for(let y = 0; y < h; y++){ let n = 0; for(let x = 0; x < w; x++) if(a[(y * w + x) * 4 + 3] > 80 && ++n > 3){ ty = y; break outer; } }
      if(ty >= 0){
        top = ty / h;
        // the head: average x of what is drawn in a band just below the top of the head
        let sx = 0, n = 0; const y1 = Math.min(h, ty + Math.round(h * .07));
        for(let y = ty; y < y1; y++) for(let x = 0; x < w; x++) if(a[(y * w + x) * 4 + 3] > 80){ sx += x; n++; }
        if(n) cx = sx / n / w;
      }
    }catch(e){}
    if(theme.faceX !== undefined) cx = theme.faceX;
    const eyeFrac = theme.face ?? EYES[who] ?? top + .1;
    const bgW = strip.clientWidth * (theme.eyeZoom || 2.0), bgH = bgW * probe.height / probe.width;
    eyes.style.backgroundSize = `${bgW}px ${bgH}px`;
    eyes.style.backgroundPosition = `${strip.clientWidth * .6 - cx * bgW}px ${strip.clientHeight / 2 - eyeFrac * bgH}px`;
  };
  probe.src = art;
  const stop = calm ? () => {} : runParticles(root.querySelector('.bm-fx'), theme);
  const dur = short ? 1000 : (theme.heavy ? 2800 : 2200);
  root.style.setProperty('--dur', dur + 'ms');
  try{ AudioManager.playSfx(side === 'player' ? 'levelup' : 'attack'); }catch(e){}
  setTimeout(() => { try{ AudioManager.playSfx('damage'); }catch(e){} }, dur * .45);
  let ended = false;
  const end = () => {
    if(ended) return; ended = true;
    root.classList.add('out');
    setTimeout(() => { stop(); root.remove(); done && done(); }, 260);
  };
  root.addEventListener('click', end);
  setTimeout(end, dur);
}
