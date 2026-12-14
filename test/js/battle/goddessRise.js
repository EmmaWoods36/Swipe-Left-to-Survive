// Goddess Amy's transformation, staged as a short film (Amber, Dec 12: "make Amy's transformation to
// Goddess Amy cooler and more theatrical"). It plays over the battle, with or without the 3D stage:
//
//   0.0 s  the world stops: black bars close in, the room drains of colour, a heartbeat
//          "I know this feeling."
//   1.3 s  The Pattern's chains close around her      "And I am not choosing it again."
//   2.6 s  the chains crack and shatter; a rune circle opens under her feet, gold light climbs her,
//          and a ball of light grows around her (the camera keeps her whole body in frame)
//   3.4 s  the 3D stage's own pillar starts and she rises inside the ball (onShatter)
//   4.0 s  the ball fills with light until she disappears into it
//   4.9 s  white-out (the stage's flash and model swap happen under it)
//   5.1 s  the reveal: her portrait with a halo, GODDESS AMY in gold, one line of what changed,
//          petals falling
//   7.9 s  back to the fight
//
// Tap, click, Enter, Space or Escape skips to the end. Reduced-motion mode plays the words and the
// title card only (about 3 s), without shaking, flashing or particles.
import {state} from '../state.js';
import {motionReduced} from '../settings.js';
import {AudioManager} from '../audioManager.js';
import {stage3d} from './stage3d.js';

const T = (en, ja) => state.lang === 'ja' ? ja : en;
const PORTRAIT = 'assets/portraits/talk/goddess_amy/determined.webp';

// ---- sound, made on the spot (no new files): heartbeat, chains snapping, a rising chord, a chime
function audio(){
  try{
    if(!AudioManager._initialized) AudioManager.init();
    const ctx = AudioManager._sfxContext;
    if(!ctx || AudioManager._isMuted) return null;
    if(ctx.state === 'suspended') ctx.resume();
    return {ctx, vol: AudioManager._sfxVolume ?? .6};
  }catch(e){ return null; }
}
function heartbeat(at = 0){
  const a = audio(); if(!a) return;
  const {ctx, vol} = a;
  [0, .22].forEach((d, i) => {
    const t = ctx.currentTime + at + d, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(38, t + .18);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * (i ? .55 : .8), t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .28);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .3);
  });
}
function shatter(){
  const a = audio(); if(!a) return;
  const {ctx, vol} = a, t = ctx.currentTime, n = ctx.sampleRate * .9;
  const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for(let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) * (Math.random() < .02 ? 3 : 1);
  const s = ctx.createBufferSource(); s.buffer = buf;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
  const g = ctx.createGain(); g.gain.value = vol * .55;
  s.connect(hp).connect(g).connect(ctx.destination); s.start(t);
  // a low impact under it
  const o = ctx.createOscillator(), og = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(30, t + .5);
  og.gain.setValueAtTime(vol * .7, t); og.gain.exponentialRampToValueAtTime(.001, t + .6);
  o.connect(og).connect(ctx.destination); o.start(t); o.stop(t + .65);
}
function swell(seconds = 1.6){
  const a = audio(); if(!a) return;
  const {ctx, vol} = a, t = ctx.currentTime;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(5200, t + seconds);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * .22, t + seconds); g.gain.exponentialRampToValueAtTime(.001, t + seconds + 1.4);
  lp.connect(g).connect(ctx.destination);
  [261.6, 329.6, 392, 523.3, 659.3].forEach((f, i) => {          // C major, opening upward
    const o = ctx.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'triangle';
    o.frequency.setValueAtTime(f / 2, t); o.frequency.exponentialRampToValueAtTime(f, t + seconds);
    o.detune.value = (i - 2) * 6; o.connect(lp); o.start(t); o.stop(t + seconds + 1.5);
  });
}
function chime(){
  const a = audio(); if(!a) return;
  const {ctx, vol} = a;
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
    const t = ctx.currentTime + i * .07, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * .18, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + 1.6);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.7);
  });
}

// ---- where Amy is on screen (the 3D stage moves its camera, so this is asked every frame)
function amyPoint(host, frac){
  const r = host.getBoundingClientRect();
  const p = stage3d.screenPoint && stage3d.screenPoint('amy', frac);
  if(p) return {x: p.x - r.left, y: p.y - r.top};
  const el = document.querySelector('#amyFighter img') || document.getElementById('amyFighter');
  if(el){ const e = el.getBoundingClientRect(); if(e.width) return {x: e.left - r.left + e.width / 2, y: e.top - r.top + e.height * (1 - frac)}; }
  return {x: r.width * .28, y: r.height * (.85 - frac * .5)};
}

// ---- the canvas: chains, cracks and shards, the rune circle, rising light, petals
function chainsPath(ctx, cx, cy, W, H, k, t){
  // six chains swing in from the edges and close around her
  ctx.save(); ctx.lineCap = 'round';
  for(let i = 0; i < 6; i++){
    const ang = i / 6 * Math.PI * 2 + .35, R = Math.hypot(W, H) * .6;
    const sx = cx + Math.cos(ang) * R, sy = cy + Math.sin(ang) * R;
    const ex = cx + Math.cos(ang + .9) * 60 * (1 - k * .4), ey = cy + Math.sin(ang + .9) * 90 * (1 - k * .4);
    const mx = (sx + ex) / 2 + Math.cos(ang + Math.PI / 2) * 140, my = (sy + ey) / 2 + Math.sin(ang + Math.PI / 2) * 140;
    const reach = Math.min(1, k * 1.15);
    const links = 22;
    for(let j = 0; j < links * reach; j++){
      const u = j / links, a = 1 - u;
      const x = a * a * sx + 2 * a * u * mx + u * u * ex, y = a * a * sy + 2 * a * u * my + u * u * ey;
      const u2 = Math.min(1, u + .01), a2 = 1 - u2;
      const dx = (a2 * a2 * sx + 2 * a2 * u2 * mx + u2 * u2 * ex) - x, dy = (a2 * a2 * sy + 2 * a2 * u2 * my + u2 * u2 * ey) - y;
      const rot = Math.atan2(dy, dx) + (j % 2 ? Math.PI / 2 : 0);
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.strokeStyle = `rgba(${140 + 60 * Math.sin(t * 6 + j)}, 10, 40, .92)`; ctx.lineWidth = 5;
      ctx.shadowColor = '#ff2a4f'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(0, 0, 17, 9, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}
function rune(ctx, x, y, s, t, alpha){
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .32); ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#ffd77a'; ctx.shadowColor = '#ffb3e6'; ctx.shadowBlur = 18; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, s * .82, 0, Math.PI * 2); ctx.stroke();
  ctx.rotate(t * .9);
  ctx.beginPath();                                   // a six-pointed star
  for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; ctx.lineTo(Math.cos(a) * s * .8, Math.sin(a) * s * .8); ctx.lineTo(Math.cos(a + Math.PI / 6) * s * .42, Math.sin(a + Math.PI / 6) * s * .42); }
  ctx.closePath(); ctx.stroke();
  ctx.rotate(-t * 1.8);
  ctx.font = `${Math.round(s * .16)}px serif`; ctx.fillStyle = '#ffe6a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const glyphs = '✦♡☾✧❀✦♡☾✧❀✦♡';
  for(let i = 0; i < glyphs.length; i++){ const a = i / glyphs.length * Math.PI * 2; ctx.fillText(glyphs[i], Math.cos(a) * s * .91, Math.sin(a) * s * .91); }
  ctx.restore();
}

export function playGoddessRise({onShatter} = {}, done){
  const host = document.getElementById('fxLayer') || document.getElementById('stage');
  const stage = document.getElementById('stage');
  const calm = motionReduced();
  if(!host){ onShatter && onShatter(); done && done(); return; }
  const root = document.createElement('div');
  root.className = 'goddess-rise' + (calm ? ' calm' : '');
  root.innerHTML = `
    <div class="gr-bar top"></div><div class="gr-bar bottom"></div>
    <canvas class="gr-fx"></canvas>
    <div class="gr-line" data-n="1"></div><div class="gr-line" data-n="2"></div>
    <div class="gr-white"></div>
    <div class="gr-card">
      <div class="gr-halo"></div>
      <img class="gr-portrait" alt="">
      <div class="gr-title"><b></b><small></small></div>
    </div>
    <div class="gr-skip"></div>`;
  root.querySelector('.gr-line[data-n="1"]').textContent = T('“I know this feeling.”', '「この感覚、知ってる」');
  root.querySelector('.gr-line[data-n="2"]').textContent = T('“And I am not choosing it again.”', '「そして、もう二度と選ばない」');
  const title = root.querySelector('.gr-title b');
  title.innerHTML = [...T('GODDESS AMY', '女神エイミー')].map((ch, i) => `<span style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  root.querySelector('.gr-title small').textContent = T('She stopped abandoning herself.', '彼女は、自分を見捨てるのをやめた。');
  root.querySelector('.gr-skip').textContent = T('Tap to skip', 'タップでスキップ');
  root.querySelector('.gr-portrait').src = PORTRAIT;
  host.append(root);
  stage && stage.classList.add('goddess-dim');

  const canvas = root.querySelector('.gr-fx'), ctx = canvas.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  const size = () => { canvas.width = root.clientWidth * dpr; canvas.height = root.clientHeight * dpr; };
  size();

  const SHATTER = calm ? .25 : 2.6, WHITE = calm ? 1.0 : 4.9, REVEAL = calm ? 1.1 : 5.1, OUT = calm ? 3.0 : 7.9, END = OUT + .45;
  const STAGE = calm ? SHATTER : WHITE - 1.5;          // the 3D stage flashes 1.5 s after it starts
  const shards = [], motes = [], petals = [];
  let t0 = performance.now(), raf = 0, ended = false, shattered = false, revealed = false, whited = false;
  const timers = [];
  const at = (s, fn) => timers.push(setTimeout(fn, s * 1000));

  let staged = false;
  const doStage = () => { if(staged) return; staged = true; onShatter && onShatter(); };
  const doShatter = () => {
    if(shattered) return; shattered = true;
    if(calm){ doStage(); return; }
    shatter(); swell(1.5);
    root.classList.add('shake');
    const p = amyPoint(root, .55);
    for(let i = 0; i < 90; i++){
      const a = Math.random() * Math.PI * 2, sp = 300 + Math.random() * 900;
      shards.push({x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 200, r: Math.random() * 6, vr: (Math.random() - .5) * 14,
        s: 6 + Math.random() * 18, c: Math.random() < .55 ? '#9b1030' : (Math.random() < .5 ? '#ffd2e6' : '#ffffff'), life: 0});
    }
  };
  if(!calm){
    heartbeat(.05); heartbeat(1.15); heartbeat(2.05);
    at(.35, () => root.classList.add('l1'));
    at(1.35, () => root.classList.add('l2'));
  } else {
    at(.05, () => root.classList.add('l1', 'l2'));
  }
  at(SHATTER, doShatter);
  at(STAGE, doStage);
  if(!calm) at(SHATTER + .9, () => root.classList.add('lfade'));   // the words have been read; make room for the circle
  at(WHITE, () => { whited = true; if(!calm){ root.classList.add('white'); chime(); } });
  at(REVEAL, () => { revealed = true; root.classList.add('reveal'); if(calm) chime(); });
  at(OUT, () => root.classList.add('out'));
  at(END, () => finish());

  function finish(){
    if(ended) return; ended = true;
    timers.forEach(clearTimeout); cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey, true); removeEventListener('resize', size);
    stage && stage.classList.remove('goddess-dim');
    root.remove();
    done && done();
  }
  function skip(){
    if(ended) return;
    doShatter(); doStage();                              // the stage still swaps her in
    timers.forEach(clearTimeout); timers.length = 0;
    root.classList.add('reveal', 'out');
    at(.35, finish);
  }
  const onKey = e => { if(['Enter', ' ', 'Escape'].includes(e.key)){ e.preventDefault(); e.stopPropagation(); skip(); } };
  root.addEventListener('click', skip);
  addEventListener('keydown', onKey, true);
  addEventListener('resize', size);

  let last = t0;
  const frame = () => {
    const now = performance.now();                    // its own clock, not the frame timestamp
    if(ended) return;
    const t = Math.max(0, (now - t0) / 1000), dt = Math.min(.05, (now - last) / 1000); last = now;
    const W = canvas.width / dpr, H = canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if(!calm){
      const feet = amyPoint(root, 0), mid = amyPoint(root, .55);
      // the chains, closing in until they shatter
      if(!shattered) chainsPath(ctx, mid.x, mid.y, W, H, Math.min(1, t / 2.4), t);
      // shards
      for(const s of shards){
        s.life += dt; s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt;
        const a = Math.max(0, 1 - s.life / 1.4); if(!a) continue;
        ctx.save(); ctx.globalAlpha = a; ctx.translate(s.x, s.y); ctx.rotate(s.r); ctx.fillStyle = s.c;
        ctx.beginPath(); ctx.moveTo(0, -s.s); ctx.lineTo(s.s * .55, s.s * .4); ctx.lineTo(-s.s * .45, s.s * .5); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      // the rune circle and the gold light climbing her, from the shatter to the white-out
      if(shattered && !revealed){
        const k = Math.max(0, Math.min(1, (t - SHATTER) / .6));
        const head = amyPoint(root, 1);
        // she stands in the circle: at her feet (kept just above the bottom bar if the camera cuts them off)
        const fy = Math.min(feet.y, H * .86);
        const bodyH = Math.max(80, fy - head.y);
        const cx = feet.x, cy = fy - bodyH * .5;
        rune(ctx, cx, fy - bodyH * .04, Math.max(110, bodyH * .56) * (0.55 + k * .45), t, k);
        // the light column behind her
        ctx.save(); ctx.translate(cx, cy * .6); ctx.scale(1, 7);
        const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, 95);
        cg.addColorStop(0, `rgba(255,236,190,${.4 * k})`); cg.addColorStop(.45, `rgba(255,200,140,${.18 * k})`); cg.addColorStop(1, 'rgba(255,180,220,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, 95, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        // the ball of light: grows around her, a bright rim, streaks circling it, and it fills with light
        // in the last moments so she disappears into it right before the white-out
        const g1 = Math.max(0, Math.min(1, (t - SHATTER - .2) / 1.4)), ease = 1 - Math.pow(1 - g1, 3);
        const fill = Math.max(0, Math.min(1, (t - (WHITE - .9)) / .9));
        const R = bodyH * .66 * ease * (1 + Math.sin(t * 9) * .012);
        if(R > 4){
          const og = ctx.createRadialGradient(cx, cy, R * .05, cx, cy, R * 1.25);
          og.addColorStop(0, `rgba(255,250,235,${.10 + fill * .85})`);
          og.addColorStop(.62, `rgba(255,226,180,${.12 + fill * .7})`);
          og.addColorStop(.8, `rgba(255,214,160,${.55 + fill * .4})`);
          og.addColorStop(.86, `rgba(255,190,230,${.35 + fill * .4})`);
          og.addColorStop(1, 'rgba(255,170,220,0)');
          ctx.fillStyle = og; ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2); ctx.fill();
          ctx.save(); ctx.strokeStyle = `rgba(255,246,220,${.85 * ease})`; ctx.lineWidth = 3; ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 24;
          ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
          for(let i = 0; i < 3; i++){                     // light circling the sphere
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * (1.6 + i * .7) + i * 2.1); ctx.scale(1, .28 + i * .12);
            ctx.strokeStyle = `rgba(255,255,255,${.7 * ease})`; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, R * .97, -.9, .9); ctx.stroke(); ctx.restore();
          }
          ctx.restore();
        }
        for(let i = 0; i < 6; i++) motes.push({a: Math.random() * Math.PI * 2, r: 40 + Math.random() * 90, y: 0, vy: 160 + Math.random() * 260, w: (Math.random() < .5 ? -1 : 1) * (2 + Math.random() * 3), s: 2 + Math.random() * 4, life: 0, fy});
      }
      for(const m of motes){
        m.life += dt; m.y += m.vy * dt; m.a += m.w * dt; m.r *= 1 - dt * .35;
        const x = feet.x + Math.cos(m.a) * m.r, y = (m.fy ?? feet.y) - m.y, al = Math.max(0, 1 - m.life / 1.6);
        if(!al || revealed) continue;
        ctx.globalAlpha = al; ctx.fillStyle = m.s > 4 ? '#ffffff' : '#ffd77a'; ctx.shadowColor = '#ffcf6b'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(x, y, m.s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      // petals over the reveal
      if(revealed){
        if(petals.length < 70 && Math.random() < .8) petals.push({x: Math.random() * W, y: -20, vy: 60 + Math.random() * 90, vx: -20 + Math.random() * 40, r: Math.random() * 6, vr: (Math.random() - .5) * 3, s: 5 + Math.random() * 7, c: Math.random() < .6 ? '#ffb3d9' : '#ffd77a'});
        for(const p of petals){
          p.y += p.vy * dt; p.x += p.vx * dt + Math.sin(t * 2 + p.r) * .6; p.r += p.vr * dt;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.globalAlpha = .9;
          ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
      }
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}
