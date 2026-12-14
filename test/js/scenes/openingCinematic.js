// Animated opening. The story text is the same as the old dialogue version,
// but each line can trigger something on screen: the camera drifts, Amy reacts,
// and her phone shows what the narration is talking about.
// Tap advances (first tap finishes the typing). Skip jumps to the end.
import {state} from '../state.js';
import {AudioManager} from '../audioManager.js';
import {startParticles} from './bossCinematic.js';
import {LOVELOOP_GALLERY} from '../../data/loveLoopGallery.js';

const L = (en, ja) => state.lang === 'ja' ? ja : en;
const BG = {
  sunset: 'assets/backgrounds/apartment_sunset.png',
  night: 'assets/backgrounds/apartment_night.png',
  glitch: 'assets/backgrounds/bg_apartment_glitch_loveloop.png'
};
const FACE = {
  MALIK: 'assets/characters/friends/malik_headshot.png',
  JADE: 'assets/characters/friends/jade_headshot.png',
  CHLOE: 'assets/characters/friends/chloe_headshot.png',
  AMY: 'assets/characters/main/amy_headshot.png'
};
// Dec 13: ChatGPT's prologue art, sent by Amber. Amy's cleaned full-body picture for this scene only (the shared
// assets/sprites/clean/fullbody/amy.png is untouched), Jay's dating profile photo, and (below, in FEED) four
// illustrated thumbnails for the posts she scrolls past.
const AMY_ART = 'test/assets/intro/sprites/amy_prologue_clean.png';
const TWO_AM_PROFILE = 'test/assets/portraits/loveloop/two_am_dec14.webp';   // Amber's Dec 14 photo ("Updated Jay for prologue and dating profile")
// Jay's camera roll: five photos, the first is the one above (ChatGPT's gallery set, Dec 13). His card is about 110 px
// wide and the whole scene moves on with a tap, so there are no buttons to flip them: the card turns to the next
// photo by itself as the story reads his profile, with the same thin bars a LoveLoop card has.
const TWO_AM_ROLL = (LOVELOOP_GALLERY.prologue && LOVELOOP_GALLERY.prologue.two_am) || [TWO_AM_PROFILE];
function jayPhoto(s, i){
  const card = s.screen.querySelector('.sc-profile'), img = card && card.querySelector('img'), u = TWO_AM_ROLL[i];
  if(!img || !u) return;
  img.onerror = () => { img.onerror = null; img.src = TWO_AM_PROFILE; };   // a photo that can't load: back to the first
  img.src = u; anim(img, [{opacity: .35}, {opacity: 1}], 320);
  card.querySelectorAll('.sc-roll i').forEach((b, k) => b.classList.toggle('on', k === i));
}
// Amber (Dec 12-13): no 2D fighters before the 3D ones, and nobody kicks. The stand-off before the fight used Amy's old
// 2D low-stance sprite and Jay's old 2D battle sprite; it now uses the same conversation art as the rest of the scene.
const AMY_FIGHT = AMY_ART;
const TWO_AM_TALK = 'test/assets/sprites/clean/talk_dec14/two_am.png';   // Amber's Dec 14 conversation picture of Jay
const TWO_AM_BATTLE = TWO_AM_TALK;
const ease = 'cubic-bezier(.2,.7,.2,1)';
const anim = (el, frames, ms, extra = {}) => el && el.animate(frames, {duration: ms, easing: ease, fill: 'forwards', ...extra});
const sfx = n => { try{ AudioManager.playSfx(n); }catch(e){} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

// ---------- the stage ----------
function buildStage(mode){
  const stage = document.getElementById('stage');
  const root = document.createElement('div'); root.className = 'story-cine ' + mode;
  root.innerHTML = `
    <div class="sc-cam"><img class="sc-bg" alt=""></div>
    <div class="sc-tint"></div>
    <canvas class="sc-fx"></canvas>
    <div class="sc-world"></div>
    <img class="sc-amy" alt="">
    <div class="sc-phone hidden"><div class="sc-phone-inner">
      <div class="sc-status"><span class="sc-clock">6:04</span><span>▮▮▮ 5G ▭</span></div>
      <div class="sc-screen"></div></div></div>
    <div class="sc-overlay"></div>
    <div class="sc-sub"><div class="sc-speaker"></div><div class="sc-text"></div><div class="sc-next">▸</div></div>
    <button class="sc-skip" type="button">${L('Skip ▸▸', 'スキップ ▸▸')}</button>`;
  stage.append(root);
  const q = s => root.querySelector(s);
  return {root, cam: q('.sc-cam'), bg: q('.sc-bg'), tint: q('.sc-tint'), fx: q('.sc-fx'), world: q('.sc-world'), amy: q('.sc-amy'),
    phone: q('.sc-phone'), screen: q('.sc-screen'), clock: q('.sc-clock'), overlay: q('.sc-overlay'),
    sub: q('.sc-sub'), spk: q('.sc-speaker'), txt: q('.sc-text'), skip: q('.sc-skip')};
}

function setBg(s, url, from = 'scale(1.12)', to = 'scale(1.02)', ms = 9000){
  if(s.bg.getAttribute('src') !== url){
    const old = s.bg.cloneNode(); s.cam.append(old);
    anim(old, [{opacity: 1}, {opacity: 0}], 900).onfinish = () => old.remove();
    s.bg.src = url;
  }
  anim(s.bg, [{transform: from}, {transform: to}], ms, {easing: 'ease-out'});
}
function tint(s, color, ms = 1200){ anim(s.tint, [{background: getComputedStyle(s.tint).background}, {background: color}], ms); }
function buzz(s, n = 3){
  sfx('notification');
  const k = [{transform: 'translate(0,0) rotate(0)'}];
  for(let i = 0; i < n; i++) k.push({transform: 'translate(-4px,1px) rotate(-2deg)'}, {transform: 'translate(4px,-1px) rotate(2deg)'});
  k.push({transform: 'translate(0,0) rotate(0)'});
  s.phone.animate(k, {duration: 90 * (n * 2 + 2), easing: 'linear'});
}
function showPhone(s, on = true){
  if(on === !s.phone.classList.contains('hidden')) return;
  s.phone.classList.toggle('hidden', !on);
  anim(s.phone, on ? [{opacity: 0, transform: 'translateY(40%) rotate(8deg)'}, {opacity: 1, transform: 'translateY(0) rotate(-3deg)'}]
    : [{opacity: 1, transform: 'translateY(0) rotate(-3deg)'}, {opacity: 0, transform: 'translateY(60%) rotate(12deg)'}], 700);
}
function screen(s, cls, html){
  s.screen.className = 'sc-screen ' + cls; s.screen.innerHTML = html;
  anim(s.screen, [{opacity: 0, transform: 'translateY(12px)'}, {opacity: 1, transform: 'none'}], 380);
}
function bubble(s, who, text, mine = false){
  const list = s.screen.querySelector('.sc-chat') || s.screen;
  const b = document.createElement('div'); b.className = 'sc-bubble' + (mine ? ' mine' : '');
  b.innerHTML = (FACE[who] && !mine ? `<img src="${FACE[who]}" alt="">` : '') + `<div><b>${esc(who === 'AMY' ? '' : who)}</b><span>${esc(text)}</span></div>`;
  list.append(b); list.scrollTop = list.scrollHeight;
  anim(b, [{opacity: 0, transform: `translateX(${mine ? 20 : -20}px) scale(.9)`}, {opacity: 1, transform: 'none'}], 350);
  sfx(mine ? 'swipe' : 'notification');
}
function floatText(s, text, cls = ''){
  const t = document.createElement('div'); t.className = 'sc-float ' + cls; t.textContent = text; s.overlay.append(t);
  anim(t, [{opacity: 0, transform: 'translate(-50%,-30%) scale(.9)'}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .25}, {opacity: 0, transform: 'translate(-50%,-70%) scale(1.05)'}], 3000).onfinish = () => t.remove();
}
function heartBurst(s, n = 16){
  for(let i = 0; i < n; i++){
    const h = document.createElement('div'); h.className = 'sc-heart'; h.textContent = Math.random() < .7 ? '♥' : '♡';
    const r = s.phone.getBoundingClientRect(), base = s.root.getBoundingClientRect();
    h.style.left = (r.left - base.left + r.width / 2) + 'px'; h.style.top = (r.top - base.top + r.height * .45) + 'px';
    s.overlay.append(h);
    const a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 160;
    anim(h, [{opacity: 1, transform: 'translate(-50%,-50%) scale(.4)'}, {opacity: 0, transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d - 60}px)) scale(${1 + Math.random()})`}], 1100 + Math.random() * 500).onfinish = () => h.remove();
  }
}
function countUp(s, to){
  const el = s.screen.querySelector('.sc-count'); if(!el) return;
  const from = +el.dataset.n || 0; const t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / 700); el.textContent = Math.round(from + (to - from) * k); if(k < 1) requestAnimationFrame(step); };
  el.dataset.n = to; requestAnimationFrame(step); buzz(s, 2); heartBurst(s, Math.min(30, 6 + to / 5));
}
function amyIn(s, src = AMY_ART, cls = ''){
  s.amy.src = src; s.amy.className = 'sc-amy ' + cls;
  anim(s.amy, [{opacity: 0, transform: 'translateY(6%)'}, {opacity: 1, transform: 'none'}], 900);
}
function amyBounce(s, y = -3){ anim(s.amy, [{transform: 'none'}, {transform: `translateY(${y}%)`}, {transform: 'none'}], 450, {fill: 'none'}); }

// ---------- what happens on each line (keyed by the English text) ----------
// [emoji, caption, Japanese caption, picture, how far down the picture the frame centres (%)]. The emoji tile stays
// underneath, so a post whose picture fails to load still reads.
const FEED = [['🍝', 'Recipe: 5-minute pasta', '5分パスタ', 'test/assets/intro/feed/five_minute_pasta.webp', 50], ['💄', 'Soft glam in 60 seconds', '60秒ソフトグラム', 'test/assets/intro/feed/soft_glam.webp', 45],
  ['🐶', 'Dog wearing shoes', '靴を履いた犬', 'test/assets/intro/feed/dog_in_shoes.webp', 58], ['😭', 'crying in my car about Brandon', 'ブランドンのことで車で泣く', 'test/assets/intro/feed/breakup_vlog.webp', 44]];
const feedCard = ([e, en, ja, art, focus]) => `<div class="sc-card"><div class="sc-thumb"><div class="sc-emoji">${e}</div><img src="${art}" alt="" style="object-position:50% ${focus}%" onerror="this.remove()"></div><span>${L(en, ja)}</span></div>`;
const PRE_CUES = [
  ['The city outside', s => { setBg(s, BG.sunset, 'scale(1.3) translate(6%,4%)', 'scale(1.08) translate(0,0)', 7000); tint(s, 'rgba(40,10,40,.15)'); }],
  ['She sat cross-legged', s => { amyIn(s); showPhone(s); screen(s, 'home', `<div class="sc-big">${L('No new messages', '新着メッセージなし')}</div>`); }],
  ['There was not.', s => { anim(s.cam, [{transform: 'scale(1)'}, {transform: 'scale(1.04)'}], 800); }],
  ['Not on her phone.', s => screen(s, 'home', `<div class="sc-big">0</div><div class="sc-small">${L('notifications', '件の通知')}</div>`)],
  ['Not in her DMs.', s => screen(s, 'list', `<div class="sc-title">${L('Messages', 'メッセージ')}</div><div class="sc-empty">${L('Nothing here yet', 'まだ何もありません')} ☁️</div>`)],
  ['graveyard', s => screen(s, 'list', `<div class="sc-title">${L('Chats', 'トーク')}</div>
      <div class="sc-row grey">🪦 <span>${L('“we should catch up sometime”', '「今度また会おうよ」')}</span><i>2y</i></div>
      <div class="sc-row grey">🪦 <span>${L('“lol same”', '「わかる笑」')}</span><i>14mo</i></div>
      <div class="sc-row grey">🪦 <span>${L('“haha we should!!”', '「ぜひ！！」')}</span><i>9mo</i></div>`)],
  ['subscription renewal', s => screen(s, 'chat', `<div class="sc-title">${L('Him', 'あいつ')} 🙄</div><div class="sc-chat"></div>`) || setTimeout(() => { bubble(s, 'HIM', 'wyd'); setTimeout(() => bubble(s, 'HIM', 'wyd'), 500); setTimeout(() => bubble(s, 'HIM', 'wyd'), 1000); }, 200)],
  ['Amy stared at the ceiling.', s => { showPhone(s, false); anim(s.bg, [{transform: 'scale(1.08)'}, {transform: 'scale(1.16) translateY(5%)'}], 2400); tint(s, 'rgba(25,8,40,.45)'); }],
  ['A year?', s => floatText(s, L('1 year?', '1年？'))],
  ['Longer.', s => floatText(s, L('…longer.', '……もっと前。'))],
  ['Almost two years', s => floatText(s, L('~730 days', '約730日'), 'big')],
  ['invasive species', s => floatText(s, '⚠ ' + L('almost-relationship spotted', '“ほぼ恋愛”を発見'), 'warn')],
  ['A buzz lit up her phone.', s => { tint(s, 'rgba(40,10,40,.15)'); anim(s.bg, [{transform: 'scale(1.16) translateY(5%)'}, {transform: 'scale(1.05)'}], 900); showPhone(s); screen(s, 'chat', `<div class="sc-title">${L('The Group Chat', 'グループトーク')} 💅</div><div class="sc-chat"></div>`); buzz(s, 4); }],
  ['Amy rolled her eyes.', s => amyBounce(s, -1.5)],
  ['But she smiled.', s => { amyBounce(s, -3); floatText(s, '♥', 'heart'); }],
  ['Instead, she scrolled.', s => screen(s, 'feed', `<div class="sc-feed">${[...FEED, ...FEED].map(feedCard).join('')}</div>`)],
  ['Then an ad slid', s => { const ad = document.createElement('div'); ad.className = 'sc-ad'; ad.innerHTML = `<div class="sc-logo">♥</div><b>LoveLoop</b><span>${L('Meet someone who matches your energy.', 'あなたの波長に合う人と出会おう。')}</span><em>${L('Sponsored', '広告')}</em>`; s.screen.append(ad); anim(ad, [{transform: 'translateY(110%)'}, {transform: 'none'}], 600, {easing: 'cubic-bezier(.2,1.4,.4,1)'}); sfx('swipe'); s.screen.querySelector('.sc-feed')?.classList.add('slow'); }],
  ['She did not.', s => s.screen.querySelector('.sc-feed')?.classList.add('stopped')],
  ['The app store opened.', s => screen(s, 'store', `<div class="sc-appicon">♥</div><div class="sc-appname">LoveLoop</div><div class="sc-small">${L('Dating · Find your loop', 'マッチング')}</div>
      <div class="sc-stars">★★★★★ <span>4.9 · 2.1M</span></div><button class="sc-get">${L('GET', '入手')}</button>
      <div class="sc-review">“${L('Life changing!!! Totally real review!!!', '人生変わりました!!! 本物のレビューです!!!')}”</div>`)],
  ['download button', s => { anim(s.phone, [{transform: 'rotate(-3deg) scale(1)'}, {transform: 'rotate(0deg) scale(1.18)'}], 1400); s.screen.querySelector('.sc-get')?.classList.add('glow'); }],
  ['She tapped.', s => { const g = s.screen.querySelector('.sc-get'); if(g){ g.classList.add('pressed'); g.textContent = ''; } sfx('click'); setTimeout(() => { sfx('match'); heartBurst(s, 24); s.root.classList.add('pinkflash'); }, 700); }]
];
const AFTER_CUES = [
  ['Profile complete.', s => { setBg(s, BG.night, 'scale(1.1)', 'scale(1.03)', 8000); tint(s, 'rgba(60,10,70,.25)'); amyIn(s); showPhone(s);
    screen(s, 'profile', `<img class="sc-pfp" src="${FACE.AMY}" alt=""><div class="sc-appname">${esc(state.playerName || 'Amy')}</div><div class="sc-small">${L('Profile complete ✓', 'プロフィール完成 ✓')}</div>`); sfx('levelup'); }],
  ['For three seconds', s => { s.screen.classList.add('quiet'); anim(s.cam, [{transform: 'scale(1)'}, {transform: 'scale(1.05)'}], 3000); }],
  ['started buzzing', s => { screen(s, 'likes', `<div class="sc-heartbig">♥</div><div class="sc-count" data-n="0">0</div><div class="sc-small">${L('new likes', '件の新しい「いいね」')}</div>`); buzz(s, 5); }],
  ['You have 5 new likes', s => countUp(s, 5)],
  ['You have 18 new likes', s => countUp(s, 18)],
  ['You have 43 new likes', s => countUp(s, 43)],
  ['You have 96 new likes', s => { countUp(s, 96); anim(s.cam, [{transform: 'scale(1.05)'}, {transform: 'scale(1.1)'}], 600); }],
  ['Amy sat up.', s => amyBounce(s, -5)],
  ['Her phone kept buzzing', s => buzz(s, 6)],
  ['That’s suspicious', s => floatText(s, '🤨', 'emoji')],
  ['A profile card slid', s => { screen(s, 'match', `<div class="sc-profile photo"><img src="${TWO_AM_PROFILE}" alt="" onerror="this.onerror=null;this.src='${TWO_AM_TALK}';this.parentNode.classList.remove('photo')"><div class="sc-roll" aria-hidden="true">${TWO_AM_ROLL.map((_, k) => `<i${k ? '' : ' class="on"'}></i>`).join('')}</div><div class="sc-pname">${L('Jay', 'ジェイ')}, 29</div><div class="sc-bio"></div></div>
      <div class="sc-swipe"><span class="no">✕</span><span class="yes">♥</span></div>`); sfx('swipe'); }],
  ['Bio:', s => { jayPhoto(s, 1); const b = s.screen.querySelector('.sc-bio'); if(b) b.textContent = L('Bio:', '自己紹介:'); }],
  ['Not on here much', s => { jayPhoto(s, 2); const b = s.screen.querySelector('.sc-bio'); if(b) b.textContent = L('not on here much · just seeing what’s out there · no drama · come over?', 'あんまり見てない・様子見・面倒なの無理・来る？'); }],
  ['Match now?', s => { jayPhoto(s, 3); s.screen.querySelector('.sc-swipe')?.classList.add('ask'); }],
  ['Amy should have swiped left', s => { jayPhoto(s, 4); const no = s.screen.querySelector('.no'); no && anim(no, [{transform: 'scale(1)'}, {transform: 'scale(1.25)'}, {transform: 'scale(1)'}], 700); }],
  ['She tapped.', s => { const y = s.screen.querySelector('.yes'); y && anim(y, [{transform: 'scale(1)'}, {transform: 'scale(.8)'}, {transform: 'scale(1.3)'}], 400); sfx('click'); }],
  ['IT’S A MATCH', s => { sfx('match'); heartBurst(s, 40); s.root.classList.add('pinkflash'); setTimeout(() => s.root.classList.remove('pinkflash'), 900);
    const t = document.createElement('div'); t.className = 'sc-match'; t.textContent = L('IT’S A MATCH!', 'マッチしました！'); s.overlay.append(t);
    anim(t, [{opacity: 0, transform: 'translate(-50%,-50%) scale(2.2) rotate(-8deg)'}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', offset: .2}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1.05) rotate(-4deg)', offset: .8}, {opacity: 0, transform: 'translate(-50%,-50%) scale(1.1) rotate(-4deg)'}], 2600).onfinish = () => t.remove();
    setTimeout(() => screen(s, 'chat', `<div class="sc-title"><img src="${TWO_AM_PROFILE}" alt="" onerror="this.onerror=null;this.src='${TWO_AM_TALK}'"> ${L('Jay', 'ジェイ')}</div><div class="sc-chat"></div>`), 700); }],
  ['Amy looked at the clock.', s => { tint(s, 'rgba(20,0,50,.55)'); s.clock.textContent = '2:00'; const c = document.createElement('div'); c.className = 'sc-bigclock'; c.innerHTML = '<span>1:59</span>'; s.overlay.append(c);
    anim(c, [{opacity: 0}, {opacity: 1, offset: .15}, {opacity: 1, offset: .85}, {opacity: 0}], 2800).onfinish = () => c.remove();
    setTimeout(() => { const sp = c.querySelector('span'); if(sp){ sp.textContent = '2:00 AM'; anim(sp, [{transform: 'rotateX(90deg)'}, {transform: 'none'}], 350); } }, 900); }],
  ['Keep the conversation going', s => { const n = document.createElement('div'); n.className = 'sc-banner'; n.textContent = 'LoveLoop · ' + L('Keep the conversation going to stay visible.', '会話を続けると表示されやすくなります。'); s.screen.append(n); anim(n, [{transform: 'translateY(-120%)'}, {transform: 'none'}], 400); sfx('notification'); }],
  ['Amy leaned back.', s => anim(s.amy, [{transform: 'none'}, {transform: 'translateX(-3%) rotate(-2deg)'}], 800)],
  ['The audacity with read receipts', s => floatText(s, L('Read 2:01 AM ✓✓', '既読 2:01 ✓✓'), 'warn')],
  // Amber (Dec 13): the glitched apartment is only for the Algorithm. Jay's fight is in her own apartment at night,
  // so the arena opens in that room, with the soft lights of the scene before it instead of the Algorithm's glitch.
  ['the couch became an arena', s => { showPhone(s, false); setBg(s, BG.night, 'scale(1.2) rotate(-1deg)', 'scale(1.04)', 2500); s.root.classList.add('arena'); s.stopFx(); s.stopFx = startParticles(s.fx, 'bokeh'); anim(s.amy, [{opacity: 1}, {opacity: 0}], 400); sfx('damage');
    const ring = document.createElement('div'); ring.className = 'sc-ring'; s.world.append(ring); anim(ring, [{opacity: 0, transform: 'translateX(-50%) rotateX(72deg) scale(.3)'}, {opacity: 1, transform: 'translateX(-50%) rotateX(72deg) scale(1)'}], 1200); }],
  ['status effects', s => { [['📩 ×47', L('Unread: −5 Peace', '未読：平穏 −5')], ['👀', L('Seen: Anxiety +10', '既読：不安 +10')], ['🔕', L('Muted: Self-respect ↑', 'ミュート：自尊心 ↑')]].forEach(([i, t], k) => {
      const c = document.createElement('div'); c.className = 'sc-status-chip'; c.innerHTML = `<b>${i}</b> ${esc(t)}`; c.style.top = (18 + k * 11) + '%'; s.world.append(c);
      anim(c, [{opacity: 0, transform: 'translateX(-40px)'}, {opacity: 1, transform: 'none'}], 500, {delay: k * 220}); }); }],
  ['typing bubble', s => { const t = document.createElement('div'); t.className = 'sc-typing'; t.innerHTML = '<i></i><i></i><i></i>'; s.world.append(t); anim(t, [{opacity: 0, transform: 'translate(-50%,0) scale(.5)'}, {opacity: 1, transform: 'translate(-50%,0) scale(1)'}], 500); }],
  ['much worse than a bad match', s => { s.world.querySelector('.sc-typing')?.remove(); const e = document.createElement('img'); e.className = 'sc-enemy'; e.src = TWO_AM_BATTLE; s.world.append(e);
    anim(e, [{opacity: 0, filter: 'brightness(0) blur(10px)', transform: 'translateY(8%)'}, {opacity: 1, filter: 'brightness(.25) blur(2px)', transform: 'none'}], 1600); }],
  ['A familiar enemy.', s => { const e = s.world.querySelector('.sc-enemy'); anim(e, [{filter: 'brightness(.25) blur(2px)'}, {filter: 'brightness(1) blur(0) drop-shadow(0 0 24px rgba(255,60,120,.7))'}], 700); s.root.classList.add('shake'); setTimeout(() => s.root.classList.remove('shake'), 500); sfx('damage'); }],
  ['THE 2 A.M. SUMMONER', s => { s.world.querySelectorAll('.sc-status-chip').forEach(c => anim(c, [{opacity: 1}, {opacity: 0}], 300)); }],
  ['You picked the wrong', s => { s.amy.src = AMY_FIGHT; s.amy.className = 'sc-amy fight'; anim(s.amy, [{opacity: 0, transform: 'translateX(-20%)'}, {opacity: 1, transform: 'none'}], 500, {easing: 'cubic-bezier(.2,1.3,.4,1)'}); sfx('attack'); }],
  ['BATTLE START', s => { const t = document.createElement('div'); t.className = 'sc-match battle'; t.textContent = L('BATTLE START', 'バトル開始'); s.overlay.append(t);
    anim(t, [{opacity: 0, transform: 'translate(-50%,-50%) scale(2)'}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1)'}], 450); s.root.classList.add('pinkflash'); sfx('levelup'); }]
];

// Lines that are chat messages appear as bubbles on the phone.
const CHAT_SPEAKERS = {pre: ['MALIK', 'JADE', 'CHLOE', 'AMY'], after: ['JAY', 'AMY']};

export function playOpeningCinematic(part, lines, onDone){
  if(!document.getElementById('stage') || !Element.prototype.animate) return false;
  const s = buildStage(part);
  (part === 'pre' ? [AMY_ART, ...FEED.map(f => f[3])] : [AMY_ART, ...TWO_AM_ROLL, TWO_AM_TALK]).forEach(u => { new Image().src = u; });
  s.stopFx = startParticles(s.fx, 'bokeh');
  const cues = part === 'pre' ? PRE_CUES : AFTER_CUES;
  const used = new Set();
  let i = -1, typing = 0, full = '', finished = false;
  const finish = () => {
    if(finished) return; finished = true; clearInterval(typing);
    anim(s.root, [{opacity: 1}, {opacity: 0}], 450).onfinish = () => { s.stopFx(); s.root.remove(); onDone && onDone(); };
  };
  const show = () => {
    const line = lines[i];
    const en = line.text.en || '', spk = line.speaker.en || '';
    // run the first unused cue whose key appears in this line
    cues.forEach(([key, fn], k) => { if(!used.has(k) && en.includes(key)){ used.add(k); try{ fn(s); }catch(e){ console.warn('cue', key, e); } } });
    const isChat = CHAT_SPEAKERS[part].includes(spk) && s.screen.querySelector('.sc-chat') && !s.phone.classList.contains('hidden');
    if(isChat) bubble(s, spk === 'JAY' ? '' : spk, L(en, line.text.ja).replace(/^[“「]|[”」]$/g, ''), spk === 'AMY');
    s.spk.textContent = spk === 'Narrator' ? '' : L(spk, line.speaker.ja || spk);
    s.sub.className = 'sc-sub ' + (spk === 'Narrator' ? 'narrator' : spk === 'System' ? 'system' : spk === 'AMY' ? 'amy' : 'other');
    full = L(en, line.text.ja || en); let n = 0; s.txt.textContent = '';
    clearInterval(typing);
    typing = setInterval(() => { n += 2; s.txt.textContent = full.slice(0, n); if(n >= full.length){ clearInterval(typing); typing = 0; } }, 22);
  };
  const next = () => {
    if(finished) return;
    if(typing){ clearInterval(typing); typing = 0; s.txt.textContent = full; return; }
    s.root.classList.remove('pinkflash');
    s.overlay.querySelectorAll('.sc-float,.sc-match,.sc-bigclock').forEach(e => e.remove());
    i++;
    if(i >= lines.length) return finish();
    show();
  };
  s.skip.addEventListener('click', e => { e.stopPropagation(); finish(); });
  s.root.addEventListener('click', next);
  s.root.tabIndex = 0;
  s.root.addEventListener('keydown', e => { if(e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); next(); } });
  anim(s.root, [{opacity: 0}, {opacity: 1}], 500);
  s.root.focus({preventScroll: true});
  next();
  return true;
}
