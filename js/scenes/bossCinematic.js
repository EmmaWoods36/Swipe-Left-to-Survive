// Animated boss cutscenes for The Algorithm and The Pattern.
// A cinematic is a list of shots. Each shot has a backdrop, optional layered
// art that moves (Web Animations API), a subtitle, and a length in ms.
// Tap moves to the next shot; Skip ends the scene.
import {state} from '../state.js';
import {AudioManager} from '../audioManager.js';
import {portraitWithin} from '../battle/portrait3d.js';

const ART = 'assets/cutins/bosses/clean/';
const AMY = 'assets/sprites/clean/fullbody/amy.png';
const BG = {
  bedroomNight: 'assets/backgrounds/bedroom_night.png',
  glitch: 'assets/backgrounds/bedroom_glitch_algorithm.png',
  dream: 'assets/backgrounds/dream_world_pattern.png'
};
const L = (en, ja) => state.lang === 'ja' ? ja : en;
// 3D everywhere (Dec 13, Amber): the characters in these scenes are their 3D models, rendered just before the
// scene plays (js/battle/portrait3d.js); the painted art stays only as the fallback.
let P3 = {};
const pic = (k, fallback) => P3[k] || fallback;
async function prepare3d(id){
  const want = id === 'algorithm'
    ? {algoBust: ['algorithm', 'bust'], algoFull: ['algorithm', 'full'], algoAlt: ['algorithm', 'full', ['signature', 0.5]], amyBust: ['amy', 'bust']}
    : {patFull: ['pattern', 'full'], patAlt: ['pattern', 'full', ['signature', 0.5]], amyBust: ['amy', 'bust']};
  const color = id === 'algorithm' ? '#b04dff' : '#ff2a4f';
  const keys = Object.keys(want);
  const urls = await Promise.all(keys.map(k => { const [who, kind, pose] = want[k]; return portraitWithin(who, kind, {outfit: who === 'amy' ? state.outfit : null, color: who === 'amy' ? '#ff7cc7' : color, pose}, 4000); }));
  P3 = {}; keys.forEach((k, i) => { if(urls[i]) P3[k] = urls[i]; });
}

// ---------- particles ----------
export function startParticles(canvas, mode){
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, raf = 0, alive = true;
  const fit = () => { w = canvas.width = canvas.clientWidth * devicePixelRatio; h = canvas.height = canvas.clientHeight * devicePixelRatio; };
  fit();
  const ro = new ResizeObserver(fit); ro.observe(canvas);
  const glyphs = ['♥','0','1','♡','✕','✓','⟲','★','💬'];
  const drops = Array.from({length: 70}, () => ({x: Math.random(), y: Math.random(), v: 0.15 + Math.random() * 0.5, g: glyphs[Math.random() * glyphs.length | 0], s: 10 + Math.random() * 16}));
  const smoke = Array.from({length: 40}, () => ({x: Math.random(), y: 0.7 + Math.random() * 0.5, r: 0.08 + Math.random() * 0.18, v: 0.02 + Math.random() * 0.05, a: Math.random() * 6}));
  const embers = Array.from({length: 60}, () => ({x: Math.random(), y: Math.random(), v: 0.04 + Math.random() * 0.12, d: Math.random() * 6}));
  const bokeh = Array.from({length: 26}, () => ({x: Math.random(), y: Math.random(), v: 0.01 + Math.random() * 0.03, r: 10 + Math.random() * 36, p: Math.random() * 6, hue: [330, 30, 280, 45][Math.random() * 4 | 0]}));
  let last = performance.now();
  const frame = now => {
    if(!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, w, h);
    if(mode === 'bokeh'){
      for(const b of bokeh){
        b.y -= b.v * dt; b.p += dt; if(b.y < -0.1){ b.y = 1.1; b.x = Math.random(); }
        const x = (b.x + Math.sin(b.p * 0.5) * 0.01) * w, y = b.y * h, r = b.r * devicePixelRatio;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `hsla(${b.hue},90%,75%,${0.28 + Math.sin(b.p) * 0.1})`); g.addColorStop(1, `hsla(${b.hue},90%,70%,0)`);
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    } else if(mode === 'algorithm'){
      ctx.textAlign = 'center';
      for(const d of drops){
        d.y += d.v * dt; if(d.y > 1.05){ d.y = -0.05; d.x = Math.random(); }
        ctx.font = `${d.s * devicePixelRatio}px system-ui, sans-serif`;
        ctx.fillStyle = `rgba(${200 + (d.s * 3 | 0)}, ${80 + (d.s * 4 | 0)}, 255, ${0.25 + d.v})`;
        ctx.fillText(d.g, d.x * w, d.y * h);
      }
      if(Math.random() < 0.06){ // glitch bars
        for(let k = 0; k < 3; k++){
          ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,60,200,0.22)' : 'rgba(80,220,255,0.18)';
          ctx.fillRect(0, Math.random() * h, w, 4 + Math.random() * 26 * devicePixelRatio);
        }
      }
    } else {
      for(const s of smoke){
        s.y -= s.v * dt; s.a += dt * 0.4; if(s.y < -0.3){ s.y = 1.2; s.x = Math.random(); }
        const x = (s.x + Math.sin(s.a) * 0.03) * w, y = s.y * h, r = s.r * Math.max(w, h);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(90,30,110,0.22)'); g.addColorStop(1, 'rgba(40,10,60,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for(const e of embers){
        e.y -= e.v * dt; e.d += dt * 2; if(e.y < -0.02){ e.y = 1.02; e.x = Math.random(); }
        ctx.fillStyle = `rgba(255,${60 + (Math.sin(e.d) * 40 | 0)},90,${0.5 + Math.sin(e.d) * 0.3})`;
        ctx.beginPath(); ctx.arc((e.x + Math.sin(e.d) * 0.004) * w, e.y * h, 1.6 * devicePixelRatio, 0, 7); ctx.fill();
      }
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); };
}

// ---------- shot helpers ----------
function layer(root, src, cls){
  const img = document.createElement('img');
  img.src = src; img.className = 'cine-art ' + (cls || ''); img.alt = '';
  root.append(img); return img;
}
const ease = 'cubic-bezier(.2,.7,.2,1)';
const animate = (el, frames, ms, extra = {}) => el.animate(frames, {duration: ms, easing: ease, fill: 'forwards', ...extra});

function shake(root, power = 14, ms = 500){
  animate(root, [
    {transform: 'translate(0,0)'}, {transform: `translate(${power}px,${-power / 2}px)`},
    {transform: `translate(${-power}px,${power / 2}px)`}, {transform: `translate(${power / 2}px,${power}px)`},
    {transform: 'translate(0,0)'}
  ], ms, {easing: 'linear'});
}
function flash(root, color = '#fff', ms = 450){
  const f = document.createElement('div'); f.className = 'cine-flash'; f.style.background = color; root.append(f);
  animate(f, [{opacity: 0.6}, {opacity: 0}], ms).onfinish = () => f.remove();
}
function rgbSplit(img, ms = 600){
  animate(img, [
    {filter: 'drop-shadow(8px 0 0 rgba(255,0,140,.8)) drop-shadow(-8px 0 0 rgba(0,220,255,.8))'},
    {filter: 'drop-shadow(-4px 0 0 rgba(255,0,140,.6)) drop-shadow(4px 0 0 rgba(0,220,255,.6))'},
    {filter: 'drop-shadow(0 0 18px rgba(200,80,255,.7))'}
  ], ms, {fill: 'forwards'});
}
function titleCard(root, text, sub, kind){
  const t = document.createElement('div'); t.className = 'cine-title ' + kind;
  t.innerHTML = `<div class="cine-title-main" data-text="${text}">${text}</div><div class="cine-title-sub">${sub}</div>`;
  root.append(t);
  animate(t, [{opacity: 0, transform: 'scale(1.4)', letterSpacing: '0.6em'}, {opacity: 1, transform: 'scale(1)', letterSpacing: '0.12em'}], 900);
  return t;
}

// ---------- the two scenes ----------
const SCENES = {
  algorithm: [
    {bg: BG.bedroomNight, ms: 3200,
      speaker: ['LoveLoop', 'LOVELOOP'], text: ['Not finding what you’re looking for?', 'お探しの相手が見つかりませんか？'],
      run(s){
        animate(s.bg, [{transform: 'scale(1.15)', filter: 'brightness(.25) saturate(.6)'}, {transform: 'scale(1.05)', filter: 'brightness(.55) saturate(1)'}], 3200);
        const phone = document.createElement('div'); phone.className = 'cine-phone'; s.art.append(phone);
        animate(phone, [{opacity: 0, transform: 'translate(-50%,-50%) scale(.6)'}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1)'}], 900);
        setTimeout(() => { flash(s.root, '#ff5ad8', 300); s.bg.src = BG.glitch; }, 2300);
      }},
    {bg: BG.glitch, ms: 3400,
      speaker: ['LoveLoop', 'LOVELOOP'], text: ['Your dissatisfaction is still engagement.', 'あなたの不満も、エンゲージメントの一種です。'],
      run(s){
        animate(s.bg, [{transform: 'scale(1.05)', filter: 'brightness(.5) hue-rotate(0deg)'}, {transform: 'scale(1.12)', filter: 'brightness(.45) hue-rotate(-25deg)'}], 3400);
        const face = layer(s.art, pic('algoBust', ART + 'algorithm_neon_cyberpunk_avatar_with_glitch_effects.webp'), 'center big');
        animate(face, [{opacity: 0, transform: 'translate(-50%,-50%) scale(1.35)'}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1.05)'}], 3200);
        rgbSplit(face, 900);
        const glitch = () => { if(!face.isConnected) return; rgbSplit(face, 250); setTimeout(glitch, 500 + Math.random() * 700); };
        setTimeout(glitch, 900);
      }},
    {bg: BG.glitch, ms: 2800,
      speaker: ['Amy', 'エイミー'], text: ['Oh. So you are the problem.', 'ああ。問題はそっちなんだ。'],
      run(s){
        animate(s.bg, [{filter: 'brightness(.45) blur(0px)'}, {filter: 'brightness(.35) blur(6px)'}], 600);
        // 3D Amy: her head-and-shoulders render, centred (the painted full-body art was framed by scaling it up)
        const amy = P3.amyBust ? layer(s.art, P3.amyBust, 'center big') : layer(s.art, AMY, 'amy-close');
        if(P3.amyBust) animate(amy, [{opacity: 0, transform: 'translate(-80%,-50%) scale(1.05)'}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1.1)'}], 1000);
        else animate(amy, [{opacity: 0, transform: 'translateX(-30%) scale(1.6)'}, {opacity: 1, transform: 'translateX(0) scale(1.75)'}], 1000);
      }},
    {bg: BG.glitch, ms: 3000,
      speaker: ['THE ALGORITHM', 'アルゴリズム'], text: ['Correction: I am the system.', '訂正します。私はシステムです。'],
      run(s){
        const boss = layer(s.art, pic('algoFull', ART + 'algorithm_digital_sorcerer_of_love_and_chaos.webp'), 'center huge');
        animate(boss, [{opacity: 0, transform: 'translate(10%,-50%) scale(1.5)'}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1.1)'}], 420, {easing: 'cubic-bezier(.6,0,.2,1.4)'});
        setTimeout(() => { flash(s.root, '#fff', 380); shake(s.root, 20, 600); rgbSplit(boss, 700); try{ AudioManager.playSfx('damage'); }catch(e){} }, 380);
        animate(boss, [{transform: 'translate(-50%,-50%) scale(1.1)'}, {transform: 'translate(-50%,-50%) scale(1.18)'}], 2600, {delay: 420});
      }},
    {bg: BG.glitch, ms: 2600, title: true,
      run(s){
        const reap = layer(s.art, pic('algoAlt', ART + 'algorithm_digital_reaper_of_hearts.webp'), 'center huge dim');
        animate(reap, [{opacity: 0, transform: 'translate(-50%,-50%) scale(1.3)'}, {opacity: .55, transform: 'translate(-50%,-50%) scale(1.15)'}], 2400);
        titleCard(s.root, L('THE ALGORITHM', 'アルゴリズム'), L('FINAL BOSS · LOVELOOP', 'ラスボス・LOVELOOP'), 'algo');
        flash(s.root, '#b04dff', 500); shake(s.root, 10, 400);
      }}
  ],
  pattern: [
    {bg: BG.bedroomNight, ms: 3400,
      speaker: ['Narrator', 'ナレーター'], text: ['That night, Amy went to sleep with her phone face down.', 'その夜、エイミーはスマホを伏せて眠った。'],
      run(s){
        animate(s.bg, [{transform: 'scale(1.02)', filter: 'brightness(.5)'}, {transform: 'scale(1.1)', filter: 'brightness(.3)'}], 3400);
        const phone = document.createElement('div'); phone.className = 'cine-phone down'; s.art.append(phone);
        animate(phone, [{opacity: 1}, {opacity: 0}], 2600, {delay: 600});
      }},
    {bg: BG.dream, ms: 3400,
      speaker: ['Narrator', 'ナレーター'], text: ['The room dissolved into an old feeling.', '部屋は、懐かしい痛みに溶けていった。'],
      run(s){
        const old = layer(s.art, BG.bedroomNight, 'fill');
        animate(old, [{opacity: 1, filter: 'blur(0) brightness(.3)'}, {opacity: 0, filter: 'blur(18px) brightness(.15)'}], 2600);
        animate(s.bg, [{transform: 'scale(1.25) rotate(-2deg)', filter: 'brightness(.2) saturate(.4)'}, {transform: 'scale(1.08) rotate(0deg)', filter: 'brightness(.6) saturate(1.1)'}], 3400);
      }},
    {bg: BG.dream, ms: 3600,
      speaker: ['THE PATTERN', 'パターン'], text: ['You know me.', 'あなたは私を知っている。'],
      run(s){
        animate(s.bg, [{filter: 'brightness(.6)'}, {filter: 'brightness(.35)'}], 1200);
        const spirit = layer(s.art, pic('patFull', ART + 'pattern_shadowy_spirit_with_heart_chains.webp'), 'center huge');
        animate(spirit, [{opacity: 0, transform: 'translate(-50%,-30%) scale(1.0)', filter: 'blur(14px) brightness(.4)'},
          {opacity: 1, transform: 'translate(-50%,-50%) scale(1.12)', filter: 'blur(0) brightness(1)'}], 3200);
        const sway = layer(s.art, pic('patAlt', ART + 'pattern_ethereal_figure_with_glowing_chains_and_mist.webp'), 'center huge ghost');
        animate(sway, [{opacity: 0, transform: 'translate(-58%,-50%) scale(1.3)'}, {opacity: .3, transform: 'translate(-42%,-50%) scale(1.3)'}, {opacity: 0, transform: 'translate(-50%,-50%) scale(1.4)'}], 3600, {easing: 'ease-in-out'});
      }},
    {bg: BG.dream, ms: 2800,
      speaker: ['Amy', 'エイミー'], text: ['I do. That is the problem.', '知ってる。だから問題なんだ。'],
      run(s){
        animate(s.bg, [{filter: 'brightness(.35) blur(0px)'}, {filter: 'brightness(.25) blur(6px)'}], 600);
        const amy = P3.amyBust ? layer(s.art, P3.amyBust, 'center big') : layer(s.art, AMY, 'amy-close');
        if(P3.amyBust) animate(amy, [{opacity: 0, transform: 'translate(-50%,-50%) scale(1.25)', filter: 'brightness(.4)'}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1.1)', filter: 'brightness(1)'}], 1400);
        else animate(amy, [{opacity: 0, transform: 'scale(1.9)', filter: 'brightness(.4)'}, {opacity: 1, transform: 'scale(1.75)', filter: 'brightness(1)'}], 1400);
      }},
    {bg: BG.dream, ms: 3000, title: true,
      run(s){
        const heart = layer(s.art, pic('patAlt', ART + 'pattern_dark_heart_of_chains_and_smoke.webp'), 'center huge');   // (the painting has a figure in it: the 3D Pattern instead)
        animate(heart, [{opacity: 0, transform: 'translate(-50%,-50%) scale(1.4)'}, {opacity: .8, transform: 'translate(-50%,-50%) scale(1.2)'}], 1400);
        const beat = () => { if(!heart.isConnected) return; flash(s.root, 'rgba(255,20,60,.35)', 380); animate(heart, [{transform: 'translate(-50%,-50%) scale(1.26)'}, {transform: 'translate(-50%,-50%) scale(1.2)'}], 380, {easing: 'ease-out'}); setTimeout(beat, 900); };
        setTimeout(beat, 700);
        setTimeout(() => titleCard(s.root, L('THE PATTERN', 'パターン'), L('TRUE FINAL BOSS', '真のラスボス'), 'pattern'), 500);
      }}
  ]
};

export function playBossCinematic(id, onDone){
  // the 3D renders first (a few seconds at most; the painted art if they can't be made)
  prepare3d(id).catch(() => { P3 = {}; }).then(() => playBossCinematic2(id, onDone));
}
function playBossCinematic2(id, onDone){
  const shots = SCENES[id];
  const stage = document.getElementById('stage');
  if(!shots || !stage || !Element.prototype.animate){ onDone && onDone(); return; }
  const root = document.createElement('div'); root.className = 'boss-cine ' + id;
  root.innerHTML = `<img class="cine-bg" alt=""><canvas class="cine-fx"></canvas><div class="cine-art-layer"></div>
    <div class="cine-bar top"></div><div class="cine-bar bottom"></div>
    <div class="cine-sub hidden"><div class="cine-speaker"></div><div class="cine-text"></div></div>
    <button class="cine-skip" type="button">${L('Skip ▸▸', 'スキップ ▸▸')}</button>`;
  stage.append(root);
  const bg = root.querySelector('.cine-bg'), art = root.querySelector('.cine-art-layer');
  const sub = root.querySelector('.cine-sub'), spk = root.querySelector('.cine-speaker'), txt = root.querySelector('.cine-text');
  const stopFx = startParticles(root.querySelector('.cine-fx'), id);
  try{ AudioManager.playSceneMusic(id === 'algorithm' ? 'algorithm_boss' : 'pattern_boss'); }catch(e){}
  let i = -1, timer = 0, typer = 0, finished = false;
  const finish = () => {
    if(finished) return; finished = true;
    clearTimeout(timer); clearInterval(typer);
    animate(root, [{opacity: 1}, {opacity: 0}], 500).onfinish = () => { stopFx(); root.remove(); onDone && onDone(); };
  };
  const next = () => {
    clearTimeout(timer); clearInterval(typer);
    i++;
    if(i >= shots.length) return finish();
    const shot = shots[i];
    art.innerHTML = ''; root.querySelectorAll('.cine-title').forEach(t => t.remove());
    bg.getAnimations().forEach(a => a.cancel());
    bg.style.filter = ''; bg.src = shot.bg;
    if(shot.text){
      sub.classList.remove('hidden');
      spk.textContent = L(...shot.speaker);
      const full = L(...shot.text); let n = 0; txt.textContent = '';
      typer = setInterval(() => { n++; txt.textContent = full.slice(0, n); if(n >= full.length) clearInterval(typer); }, 28);
    } else sub.classList.add('hidden');
    shot.run({root, bg, art});
    timer = setTimeout(next, shot.ms);
  };
  root.querySelector('.cine-skip').addEventListener('click', e => { e.stopPropagation(); finish(); });
  root.addEventListener('click', next);
  animate(root, [{opacity: 0}, {opacity: 1}], 400);
  next();
}
