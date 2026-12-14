// LoveLoop: the dating app at the heart of story mode.
//
// - Discover: read detailed profiles, swipe left (pass) or right (like).
//   Everyone on LoveLoop is a red flag, but their profiles never say so.
// - 3 likes a day (LoveLoop Gold, a promo-code cheat, makes it unlimited).
//   Every like is a match: "It's a Match!" buzzes in.
// - Matches: a match is not a date. Pick who to go on a date with; the date
//   turns into the battle.
// - "Let Amy Swipe": she thumbs through profiles herself until she lands on
//   someone she'd actually swipe right on.
// - When everyone has been swiped on: "There's no one new around you."
//   Once Evan (the last match) is beaten, the only option left is to delete
//   the app: that's The Algorithm.
// - LoveLoop nags you to open it, and won't let you go to bed without a date
//   if one was possible (unless you have LoveLoop Gold).
import {state, advanceGameMinutes, TIME_COSTS, isDayZeroSleepLocked, formatClockTime, autosave} from '../state.js';
import {tx} from '../localization.js';
import {clearStage, renderHud, showMessage} from '../screens.js';
import {playScene} from '../dialogueEngine.js';
import {EVAN_DATES, EVAN_REVEAL, EVAN_AFTER, EVAN_DATE_BG, EVAN_DATE_PLACES, RECAPS} from '../../data/evanDates.js';
import {setBackground} from '../assets.js';
import {AudioManager} from '../audioManager.js';
import {RED_FLAGS, STORY_ORDER, GIRL_RED_FLAGS} from '../../data/redFlags.js';
import {callName} from '../../data/callNames.js';
import {LOVELOOP_PROFILES, LL_NAGS, LL_DATE_NAGS, LL_OPTIONAL_DATE_NAGS} from '../../data/loveLoopProfiles.js';
import {LOVELOOP_GALLERY} from '../../data/loveLoopGallery.js';
import {artId, talkArt, isRetired} from '../../data/artAlias.js';
import {HEIGHTS_CM} from '../../data/characterHeights.js';
import {getLocationBg} from '../../data/locations.js';

const L = p => Array.isArray(p) ? (state.lang === 'ja' ? (p[1] ?? p[0]) : p[0]) : (p ?? '');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fill = s => s.replace(/\{N\}/g, state.playerName || 'Amy');
export const DAILY_LIKES = 3;
const LAST = 'normal_fake';   // Evan, the guy who seems normal: never in the deck. He shows up when Amy tries to delete the app.
// house_date (Terrence, who only ever wants to stay in) is photographed at his own place. It used 'apartment', which is
// Amy's living room (Amber, Dec 13: "In Amy's apartment??").
const PHOTO_SPOTS = {preference:'restaurant', house_date:'villainApartment', demon:'bar', broke_dreamer:'bar', millionaire:'restaurant', body_bag:'park', dark_humor:'bar', old_young:'beach', lucien_reservation_mirage:'restaurant', roman_industry_mystery:'bar', nico_boundary_pusher:'beach', blake_disruptor:'beachsideCafe', julian_softboi_savior:'beachsideCafe', love_bomber:'park', normal_fake:'park', ivy_mercer:'library', simone_brooks:'beachsideCafe', camila_reyes:'beach'};

let routes = {};
export function configureLoveLoop(r){ routes = r || {}; }

// ---------- state ----------
export function ll(){
  if(!state.ll) state.ll = {day: state.day, likes: 0, passed: [], matches: [], datedDay: -1, gold: false, dnd: false};
  const s = state.ll;
  if(s.day !== state.day){ s.day = state.day; s.likes = 0; s.passed = []; }
  if(!s.evan) s.evan = {met: false, dates: [], lastDay: -1};
  if(!s.evanAt) s.evanAt = 7 + Math.floor(Math.random() * 3);   // Amy hits her limit after 7–9 dates
  s.matches = (s.matches || []).filter(id => !state.defeated.has(id) && !isRetired(id));   // a save that had matched Roman lets him go (data/artAlias.js)
  return s;
}
function storyIds(){
  const order = STORY_ORDER.slice();
  if(state.preference === 'guys_and_girls') order.splice(3, 0, ...GIRL_RED_FLAGS);
  return order.filter(id => LOVELOOP_PROFILES[id]);
}
// Everyone still on the app you haven't matched with or beaten
function pool(){
  const s = ll();
  return storyIds().filter(id => id !== LAST && !state.defeated.has(id) && !s.matches.includes(id));
}
// Red-flag dates Amy has survived (not counting Evan)
export function datesWon(){ return storyIds().filter(id => id !== LAST && state.defeated.has(id)).length; }
const evanReady = () => datesWon() >= ll().evanAt || pool().length === 0;
// After the third date the mask is off: if Amy lost that fight, Evan stays as a REMATCH
// (any time, any day: the second chance the nightmare promised). Winning removes him.
const evanNeedsRematch = () => { const e = ll().evan; return e.met && !state.defeated.has(LAST) && e.dates.length >= 3; };
const evanDateToday = () => { const e = ll().evan; return e.met && !state.defeated.has(LAST) && (evanNeedsRematch() || e.lastDay !== state.day); };
export function deck(){ const s = ll(); return pool().filter(id => !s.passed.includes(id)); }
export function likesLeft(){ const s = ll(); return s.gold ? Infinity : Math.max(0, DAILY_LIKES - s.likes); }
export function pendingMatches(){ return ll().matches.slice(); }
export function datedToday(){ return ll().datedDay === state.day; }
// A date is still possible today if you have a match waiting, or can still like someone
export function dateStillPossible(){ return pendingMatches().filter(id => id !== LAST).length > 0 || evanDateToday() || (likesLeft() > 0 && deck().length > 0); }
const allDone = () => !storyIds().some(id => !state.defeated.has(id));

const nameOf = id => L(LOVELOOP_PROFILES[id]?.name) || callName(RED_FLAGS[id], state.lang) || id;   // a human name, never the fight title
// Dec 13: ChatGPT's dating profile photos (sent by Amber): one lit 4:5 photo per profile, used only inside LoveLoop
// (swipe card, recap, match, chat list, profile sheet). Conversation, battle and HUD art are unchanged. A profile with
// no photo, or whose photo fails to load, shows the old cut-out over a location backdrop.
const PROFILE_PHOTOS = new Set(['preference', 'house_date', 'demon', 'broke_dreamer', 'millionaire', 'body_bag', 'dark_humor', 'old_young', 'lucien_reservation_mirage',
  'roman_industry_mystery', 'nico_boundary_pusher', 'blake_disruptor', 'julian_softboi_savior', 'love_bomber', 'normal_fake', 'ivy_mercer', 'simone_brooks', 'camila_reyes']);
const cutoutOf = id => talkArt(id);
const hasPhoto = id => PROFILE_PHOTOS.has(id);
const photoOf = id => hasPhoto(id) ? `test/assets/portraits/loveloop/${artId(id, 'photo')}.webp` : cutoutOf(id);
// ---- five photos per profile (Dec 13) ----
// The cover stays the picture everywhere else (match circles, chat rows, the recap). On a profile card the player can
// flip through all five with the round buttons at the sides; thin bars along the top show which one is up. Flipping
// is only looking: it never likes or passes, and a new card always opens on the cover.
const galleryOf = id => (LOVELOOP_GALLERY.profiles[id] || []);
const photoLabel = (i, n) => tx(`Photo ${i + 1} of ${n}`, `写真 ${i + 1} / ${n}`);
function galleryControls(id){
  const n = galleryOf(id).length; if(n < 2) return '';
  return `<div class="ll-gal" data-ll-gal role="group" aria-label="${tx('Profile photos','プロフィール写真')}">
      <div class="ll-gal-bars" aria-hidden="true">${galleryOf(id).map((_, k) => `<i${k ? '' : ' class="on"'}></i>`).join('')}</div>
      <button type="button" data-ll-step="-1" aria-label="${tx('Previous photo','前の写真')}"><span aria-hidden="true">‹</span></button>
      <span class="ll-gal-count" role="status">${photoLabel(0, n)}</span>
      <button type="button" data-ll-step="1" aria-label="${tx('Next photo','次の写真')}"><span aria-hidden="true">›</span></button></div>`;
}
function showPhoto(ph, i){
  const id = ph.dataset.llGallery, list = galleryOf(id), img = ph.querySelector('img');
  if(!img || !list.length) return;
  ph.dataset.llI = String(i);
  img.classList.add('ll-real');
  // a photo that can't load: back to the cover; a cover that can't load: the old cut-out
  img.onerror = () => { img.onerror = null; if(i) showPhoto(ph, 0); else { img.classList.remove('ll-real'); img.src = cutoutOf(id); } };
  img.src = list[i];
  ph.querySelectorAll('.ll-gal-bars i').forEach((b, k) => b.classList.toggle('on', k === i));
  const c = ph.querySelector('.ll-gal-count'); if(c) c.textContent = photoLabel(i, list.length);
  if(list.length > 1) new Image().src = list[(i + 1) % list.length];   // only the next one is fetched ahead
}
function flipPhoto(ph, step){
  const n = ph ? galleryOf(ph.dataset.llGallery).length : 0;
  if(n > 1) showPhoto(ph, ((Number(ph.dataset.llI) || 0) + step + n) % n);
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ll-step]'); if(!b) return;
  e.preventDefault(); e.stopPropagation();
  flipPhoto(b.closest('.ll-photo[data-ll-gallery]'), Number(b.dataset.llStep));
});
const photoImg = (id, attrs = '') => `<img src="${photoOf(id)}" alt=""${attrs}${hasPhoto(id) ? ` class="ll-real" onerror="this.onerror=null;this.classList.remove('ll-real');this.src='${cutoutOf(id)}'"` : ''}>`;
const bgOf = id => getLocationBg(PHOTO_SPOTS[id] || 'park', 'day') || getLocationBg(PHOTO_SPOTS[id] || 'park', 'night') || '';
function heightStr(id){
  const cm = HEIGHTS_CM[id]; if(!cm) return '';
  if(state.lang === 'ja') return `${cm}cm`;
  const inch = Math.round(cm / 2.54); return `${Math.floor(inch / 12)}'${inch % 12}"`;
}

// ---------- app shell ----------
let preloaded = false;
function preload(){
  if(preloaded) return; preloaded = true;
  storyIds().forEach(id => { new Image().src = photoOf(id); const bg = bgOf(id); if(bg) new Image().src = bg; });
}
let tab = 'discover', root = null, onClose = null;

// Language switch: redraw the same tab (and the date confirmation, if it was open), not Discover
export function redrawLoveLoop(){
  const c = openConfirm;
  openLoveLoop({tab});
  if(c && pendingMatches().includes(c)) confirmDate(c);
}

export function openLoveLoop(opts = {}){
  // Day 0: the 2 A.M. Summoner is the prologue, not a LoveLoop match.
  if(isDayZeroSleepLocked()) return import('../battle/battleEngine.js').then(m => m.startBattle('two_am'));
  onClose = opts.onClose || onClose || routes.showApartment || routes.showMap;
  tab = opts.tab || 'discover';
  state.screen = 'loveloop';
  preload();
  clearStage(); setBackground('loveLoop'); renderHud();
  const layer = document.getElementById('screenLayer');
  layer.innerHTML = `<div class="ll-wrap"><div class="ll-phone" id="llPhone">
    <header class="ll-top"><button class="ll-x" id="llClose" aria-label="Close">‹</button><div class="ll-logo">Love<b>Loop</b></div><button class="ll-gear" id="llGear" aria-label="Settings">⚙</button></header>
    <nav class="ll-tabs"><button data-t="discover">${tx('Discover','さがす')}</button><button data-t="matches">${tx('Matches','マッチ')}<i id="llBadge"></i></button></nav>
    <div class="ll-body" id="llBody"></div>
  </div></div>`;
  root = document.getElementById('llPhone');
  root.querySelector('#llClose').onclick = closeApp;
  root.querySelector('#llGear').onclick = showSettings;
  root.querySelectorAll('.ll-tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
  render();
  if(opts.focus && tab === 'matches' && pendingMatches().includes(opts.focus)){
    const row = body().querySelector(`.ll-date[data-id="${opts.focus}"]`)?.closest('.ll-row');
    if(row){ row.classList.add('focus'); row.scrollIntoView({block: 'nearest'}); }
    confirmDate(opts.focus);
  }
  // After 7–9 dates of nonsense, Amy is DONE (once a day until she acts on it)
  const s = ll();
  if(evanReady() && !s.evan.met && !state.defeated.has(LAST) && s.debatedDay !== state.day){ s.debatedDay = state.day; setTimeout(showDebate, 450); }
}
function closeApp(){ autosave(); (onClose || routes.showMap)?.(); }

function render(){
  if(!root) return;
  root.querySelectorAll('.ll-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  const n = pendingMatches().length, badge = root.querySelector('#llBadge');
  badge.textContent = n || ''; badge.style.display = n ? '' : 'none';
  if(tab === 'matches') renderMatches(); else renderDiscover();
}
const body = () => root.querySelector('#llBody');

// ---------- Discover ----------
function likesChip(){
  const left = likesLeft();
  return left === Infinity ? `<span class="ll-likes gold">♾ ${tx('LoveLoop Gold','LoveLoop Gold')}</span>`
    : `<span class="ll-likes">${'♥'.repeat(left)}${'♡'.repeat(DAILY_LIKES - left)} ${tx(`${left} like${left===1?'':'s'} left today`,`今日のいいね 残り${left}`)}</span>`;
}

function renderDiscover(){
  const d = deck(), b = body();
  if(!d.length) return renderEmpty();
  const id = d[0];
  b.innerHTML = `<div class="ll-status">${likesChip()}<button class="ll-auto" id="llAuto">👍 ${tx('Let Amy swipe','エイミーに任せる')}</button></div>
    <div class="ll-stack"><article class="ll-card" id="llCard">${profileHtml(id)}</article></div>
    <div class="ll-actions"><button class="ll-no" id="llNo" aria-label="Pass">✕</button><button class="ll-yes" id="llYes" aria-label="Like">♥</button></div>`;
  b.querySelector('#llNo').onclick = () => swipe(id, false);
  b.querySelector('#llYes').onclick = () => swipe(id, true);
  b.querySelector('#llAuto').onclick = autoSwipe;
  if(likesLeft() <= 0){ b.querySelector('#llYes').classList.add('dim'); b.querySelector('#llAuto').classList.add('dim'); }
  enableDrag(b.querySelector('#llCard'), id);
}

function profileHtml(id){
  const p = LOVELOOP_PROFILES[id];
  const prompts = p.prompts.map(([q, a]) => `<div class="ll-prompt"><small>${esc(L(q))}</small><p>${esc(fill(L(a)))}</p></div>`).join('');
  const tags = p.tags.map(t => `<span>${esc(L(t))}</span>`).join('');
  return `<div class="ll-photo"${galleryOf(id).length > 1 ? ` data-ll-gallery="${id}" data-ll-i="0"` : ''} style="background-image:url('${bgOf(id)}')">${photoImg(id, ' draggable="false"')}${galleryControls(id)}${id === LAST ? `<div class="ll-badge">💚 ${tx('98% compatible','相性98%')}</div>` : ''}
      <div class="ll-stamp like">${tx('LIKE','いいね')}</div><div class="ll-stamp nope">${tx('NOPE','ナシ')}</div>
      <div class="ll-name"><b>${esc(L(p.name))}</b> <span>${p.age}</span><small>💼 ${esc(L(p.job))}</small><small>📍 ${tx(`${p.miles} ${p.miles===1?'mile':'miles'} away`,`${Math.round(p.miles*1.6)}km先`)} · 📏 ${heightStr(id)}</small></div>
      <div class="ll-more">${tx('scroll to read','スクロールして読む')} ⌄</div></div>
    <div class="ll-info">
      <p class="ll-bio">${esc(fill(L(p.bio)))}</p>
      <div class="ll-looking">${tx('Looking for','探しているもの')}: <b>${esc(L(p.looking))}</b></div>
      ${prompts}
      <div class="ll-tags">${tags}</div>
      <div class="ll-report">${tx('Report · Block','通報・ブロック')}</div>
    </div>`;
}

function renderEmpty(){
  const b = body(), s = ll();
  if(pool().length === 0 && !pendingMatches().length && (state.defeated.has(LAST) || !ll().evan.met)){
    // Nobody left. The only move left is to delete the app: The Algorithm.
    const gone = state.defeated.has('algorithm');
    b.innerHTML = `<div class="ll-empty"><div class="ll-radar"><span>📡</span></div>
      <h3>${gone ? tx('LoveLoop was deleted.','LoveLoopは削除された。') : tx('There’s no one new around you.','近くに新しい人はいません。')}</h3>
      <p>${gone ? tx('…and yet, here it is again. You re-downloaded it. The cycle continues.','…なのに、またここにある。入れ直したんだ。サイクルは続く。') : tx('Try expanding your distance, or check back later. New people join every day! 💘','距離を広げるか、あとでまた見てみて。毎日新しい人が登録してるよ！💘')}</p>
      ${gone ? '' : `<button class="ll-delete" id="llDel">🗑 ${tx('Delete LoveLoop','LoveLoopを削除する')}</button>`}</div>`;
    const del = b.querySelector('#llDel');
    if(del) del.onclick = deleteFlow;
    return;
  }
  const hasMatches = pendingMatches().length > 0;
  b.innerHTML = `<div class="ll-empty"><div class="ll-radar"><span>💘</span></div>
    <h3>${tx('You’ve seen everyone in your area.','近くの人はすべて見ました。')}</h3>
    <p>${tx('Check back tomorrow, new people join every day!','明日また来てね。毎日新しい人が登録してるよ！')}</p>
    ${hasMatches ? `<button class="ll-go" id="llToMatches">💬 ${tx('See your matches','マッチを見る')}</button>` : ''}</div>`;
  const m = b.querySelector('#llToMatches'); if(m) m.onclick = () => { tab = 'matches'; render(); };
}

function outOfLikes(){
  const b = body();
  const sheet = document.createElement('div'); sheet.className = 'll-sheet';
  sheet.innerHTML = `<div class="ll-sheet-card"><div class="ll-big">💔</div><h3>${tx('You’re out of likes!','いいねがなくなりました！')}</h3>
    <p>${tx('Your likes reset tomorrow. Can’t wait? Upgrade to <b>LoveLoop Gold</b> for unlimited likes, see who likes you, and more! (Promo codes accepted in Settings.)','いいねは明日リセットされます。待てない？<b>LoveLoop Gold</b>にアップグレードすれば、いいね無制限、あなたにいいねした人も見られる！（プロモコードは設定から）')}</p>
    <button class="ll-go" id="llOk">${tx('Maybe later','あとで')}</button></div>`;
  b.append(sheet); sheet.querySelector('#llOk').onclick = () => sheet.remove();
  buzz();
}

function swipe(id, like){
  if(like && likesLeft() <= 0) return outOfLikes();
  const card = body().querySelector('#llCard');
  const s = ll();
  if(like){ s.likes++; if(!s.matches.includes(id)) s.matches.push(id); }
  else if(!s.passed.includes(id)) s.passed.push(id);
  try{ AudioManager.playSfx(like ? 'notification' : 'click'); }catch(e){}
  if(card){ card.classList.add(like ? 'fly-right' : 'fly-left'); card.querySelector(`.ll-stamp.${like ? 'like' : 'nope'}`).style.opacity = 1; }
  autosave();
  setTimeout(() => like ? showMatch(id) : render(), 380);
}

// keyboard: ← nope, → like (same as the buttons; ignored while typing in a field)
// With a photo button focused the arrows flip photos instead. A held-down key, a key with Ctrl/Alt/Cmd, or a key
// pressed while a sheet or the match screen covers the card never votes.
window.addEventListener('keydown', e => {
  if(state.screen !== 'loveloop' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
  if(e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const galBtn = document.activeElement?.closest?.('[data-ll-step]');
  if(galBtn){ e.preventDefault(); if(!e.repeat) flipPhoto(galBtn.closest('.ll-photo[data-ll-gallery]'), e.key === 'ArrowLeft' ? -1 : 1); return; }
  if(e.repeat || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('.ll-sheet,.ll-match,.ll-auto-ov')) return;
  const k = e.key === 'ArrowLeft' ? '#llNo' : e.key === 'ArrowRight' ? '#llYes' : null;
  const btn = k && document.querySelector(k);
  if(btn){ e.preventDefault(); btn.click(); }
});

function enableDrag(card, id){
  const photo = card.querySelector('.ll-photo');
  let x0 = null, y0 = 0, dx = 0, dragging = false;
  photo.addEventListener('pointerdown', e => { if(e.target.closest('[data-ll-gal] button')) return;   // a photo button is not the start of a swipe
    x0 = e.clientX; y0 = e.clientY; dx = 0; dragging = false; });
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  function move(e){
    if(x0 == null || !card.isConnected) return;
    dx = e.clientX - x0;
    if(!dragging && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - y0)){ dragging = true; photo.setPointerCapture?.(e.pointerId); }
    if(!dragging) return;
    card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
    card.querySelector('.ll-stamp.like').style.opacity = Math.max(0, dx / 110);
    card.querySelector('.ll-stamp.nope').style.opacity = Math.max(0, -dx / 110);
  }
  function up(){
    if(x0 == null) return; x0 = null;
    if(!card.isConnected){ window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); return; }
    if(dragging && Math.abs(dx) > 100){ window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); card.style.transform = ''; return swipe(id, dx > 0); }
    card.style.transition = 'transform .25s'; card.style.transform = '';
    card.querySelectorAll('.ll-stamp').forEach(s => s.style.opacity = 0);
    setTimeout(() => card.style.transition = '', 260);
  }
}

// Amy thumbs through profiles until she lands on someone she'd swipe right on
function autoSwipe(){
  if(likesLeft() <= 0) return outOfLikes();
  const d = deck(); if(!d.length) return;
  const target = d[0];
  const blur = storyIds().filter(id => id !== target).sort(() => Math.random() - .5).slice(0, 5);
  const b = body();
  const ov = document.createElement('div'); ov.className = 'll-auto-ov';
  ov.innerHTML = `<div class="ll-auto-label">👍 ${tx('Amy is swiping…','エイミーがスワイプ中…')}</div><div class="ll-auto-stack"></div>`;
  b.append(ov);
  const stack = ov.querySelector('.ll-auto-stack');
  const seq = [...blur, target];
  let i = 0;
  const step = () => {
    const id = seq[i], last = i === seq.length - 1;
    const c = document.createElement('div'); c.className = 'll-mini';
    c.innerHTML = `<div class="ll-mini-photo" style="background-image:url('${bgOf(id)}')">${photoImg(id)}</div><b>${esc(nameOf(id))}, ${LOVELOOP_PROFILES[id].age}</b><div class="ll-stamp ${last ? 'like' : 'nope'}">${last ? tx('LIKE','いいね') : tx('NOPE','ナシ')}</div>`;
    stack.append(c);
    const wait = last ? 900 : Math.max(170, 420 - i * 60);
    setTimeout(() => { c.querySelector('.ll-stamp').style.opacity = 1; try{ AudioManager.playSfx('click'); }catch(e){} }, wait * .45);
    setTimeout(() => {
      c.classList.add(last ? 'fly-right' : 'fly-left');
      if(last){
        const s = ll(); s.likes++; if(!s.matches.includes(target)) s.matches.push(target); autosave();
        setTimeout(() => { ov.remove(); showMatch(target); }, 380);
      } else { setTimeout(() => c.remove(), 400); i++; step(); }
    }, wait);
  };
  step();
}

function buzz(){
  try{ navigator.vibrate && navigator.vibrate([90, 60, 90]); }catch(e){}
  root?.animate([{transform:'translateX(0)'},{transform:'translateX(-6px) rotate(-.6deg)'},{transform:'translateX(6px) rotate(.6deg)'},{transform:'translateX(-4px)'},{transform:'translateX(0)'}], {duration: 380});
}

function showMatch(id){
  render();
  buzz();
  try{ AudioManager.playSfx('notification'); setTimeout(() => AudioManager.playSfx('levelup'), 200); }catch(e){}
  const ov = document.createElement('div'); ov.className = 'll-match';
  ov.innerHTML = `<div class="ll-match-buzz">📳 ${tx('Bzzt! You have a new match!','ブブッ！新しいマッチです！')}</div>
    <h2>${tx('It’s a Match!','マッチしました！')}</h2>
    <p>${tx(`You and ${esc(nameOf(id))} liked each other.`,`${esc(nameOf(id))}とお互いにいいねしました。`)}</p>
    <div class="ll-match-pics"><div class="ll-circle me"><img src="assets/characters/main/amy_headshot.png" alt=""></div><div class="ll-heart">♥</div><div class="ll-circle">${photoImg(id)}</div></div>
    <div class="ll-bubble">${esc(fill(L(LOVELOOP_PROFILES[id].opener)))}</div>
    <button class="ll-go" id="llDateNow">📅 ${tx('Ask them out','デートに誘う')}</button>
    <button class="ll-ghost" id="llKeep">${tx('Keep swiping','スワイプを続ける')}</button>`;
  root.append(ov);
  ov.querySelector('#llDateNow').onclick = () => { ov.remove(); confirmDate(id); };
  ov.querySelector('#llKeep').onclick = () => { ov.remove(); render(); };
  // hearts
  for(let k = 0; k < 18; k++){
    const h = document.createElement('i'); h.className = 'll-float'; h.textContent = ['♥','💘','💕'][k % 3];
    h.style.left = (Math.random() * 100) + '%'; h.style.animationDelay = (Math.random() * 1.2) + 's'; h.style.fontSize = (14 + Math.random() * 22) + 'px';
    ov.append(h);
  }
}

// ---------- Matches ----------
function renderMatches(){
  const m = pendingMatches(), b = body();
  if(!m.length && !evanDateToday() && !(ll().evan.met && !state.defeated.has(LAST))){
    b.innerHTML = `<div class="ll-empty"><div class="ll-radar"><span>💬</span></div><h3>${tx('No matches yet','まだマッチはありません')}</h3><p>${tx('Start swiping! Your perfect match could be one swipe away. 💘','スワイプしよう！運命の人はあとひとスワイプ先かも。💘')}</p><button class="ll-go" id="llToDisc">${tx('Start swiping','スワイプする')}</button></div>`;
    b.querySelector('#llToDisc').onclick = () => { tab = 'discover'; render(); };
    return;
  }
  b.innerHTML = `<div class="ll-mhead">${tx('A match isn’t a date. Pick who you’re actually meeting.','マッチ＝デートじゃない。実際に会う人を選ぼう。')}</div>` + evanRow() + m.filter(id => id !== LAST).map(id => `
    <div class="ll-row"><div class="ll-circle sm">${photoImg(id)}</div>
      <div class="ll-row-txt" data-id="${id}"><b>${esc(nameOf(id))}</b><p>${esc(fill(L(LOVELOOP_PROFILES[id].opener)))}</p></div>
      <button class="ll-date" data-id="${id}">📅 ${tx('Date','デート')}</button></div>`).join('');
  b.querySelectorAll('.ll-date').forEach(x => x.onclick = () => confirmDate(x.dataset.id));
  b.querySelectorAll('.ll-row-txt[data-id]').forEach(x => x.onclick = () => showProfileSheet(x.dataset.id));
  b.querySelectorAll('.ll-evan-go').forEach(x => x.onclick = () => goEvanDate(x.dataset.loc));
  b.querySelectorAll('.ll-evan-rematch').forEach(x => x.onclick = () => goEvanRematch());
}

function showProfileSheet(id){
  const sheet = document.createElement('div'); sheet.className = 'll-sheet scroll';
  sheet.innerHTML = `<div class="ll-sheet-card wide"><article class="ll-card static">${profileHtml(id)}</article><button class="ll-go" id="llD">📅 ${tx('Go on a date','デートに行く')}</button><button class="ll-ghost" id="llB">${tx('Back','戻る')}</button></div>`;
  body().append(sheet);
  sheet.querySelector('#llB').onclick = () => sheet.remove();
  sheet.querySelector('#llD').onclick = () => { sheet.remove(); confirmDate(id); };
}

let openConfirm = null;   // the date-confirmation sheet that's open, so a language switch can bring it back
function confirmDate(id){
  openConfirm = id;
  const sheet = document.createElement('div'); sheet.className = 'll-sheet';
  sheet.innerHTML = `<div class="ll-sheet-card"><div class="ll-circle">${photoImg(id)}</div>
    <h3>${tx(`Date with ${esc(nameOf(id))}?`,`${esc(nameOf(id))}とデートする？`)}</h3>
    <p>${tx(`It’s ${formatClockTime()}. The date starts now and takes about 2 hours. Make sure your fit is cute and your boundaries are charged.`,`今は${formatClockTime()}。デートは今すぐ始まって約2時間。コーデはかわいく、境界線はフル充電で。`)}</p>
    ${dateRuleActive() ? '' : `<p class="ll-optional">${state.defeated.has(LAST) ? tx('Optional: the story doesn’t need any more dates. Only if you want to.','自由参加：ストーリーにもうデートは必要ありません。行きたい時だけ。') : tx('Optional: LOVELOOP GOLD means no date is required today.','自由参加：LOVELOOP GOLD中は今日のデートは必須じゃありません。')}</p>`}
    <button class="ll-go" id="llGoDate">💘 ${tx('Let’s go','行こう')}</button><button class="ll-ghost" id="llNot">${tx('Not yet','まだ')}</button></div>`;
  body().append(sheet);
  sheet.querySelector('#llNot').onclick = () => { openConfirm = null; sheet.remove(); };
  sheet.querySelector('#llGoDate').onclick = () => { openConfirm = null; goOnDate(id); };
}

function goOnDate(id){
  const s = ll(); s.datedDay = state.day;
  advanceGameMinutes(TIME_COSTS.longDateBattle);
  state.screen = 'date'; autosave();
  import('../battle/battleEngine.js').then(m => m.startBattle(id));
}

// ---------- Settings: preference + promo codes (the cheats) ----------
function showSettings(){
  const s = ll();
  const sheet = document.createElement('div'); sheet.className = 'll-sheet';
  sheet.innerHTML = `<div class="ll-sheet-card"><h3>⚙ ${tx('Settings','設定')}</h3>
    <label class="ll-lab">${tx('Show me','表示する相手')}</label>
    <div class="ll-seg"><button data-p="guys">${tx('Guys','男性')}</button><button data-p="guys_and_girls">${tx('Guys and girls','男性と女性')}</button></div>
    <label class="ll-lab">${tx('Promo code','プロモコード')}</label>
    <div class="ll-promo"><input id="llCode" autocomplete="off" placeholder="${tx('Enter code','コードを入力')}"><button id="llRedeem">${tx('Redeem','使う')}</button></div>
    <p class="ll-promo-msg" id="llMsg">${s.gold ? '♾ ' + tx('LoveLoop Gold is active.','LoveLoop Gold 有効中。') : ''}${s.dnd ? '<br>🔕 ' + tx('Notifications are muted.','通知はミュート中。') : ''}</p>
    ${evanReady() || state.defeated.has(LAST) ? `<button class="ll-delete" id="llDelS">🗑 ${tx('Delete LoveLoop','LoveLoopを削除する')}</button>` : ''}
    <button class="ll-ghost" id="llDone">${tx('Done','完了')}</button></div>`;
  body().append(sheet);
  const dl = sheet.querySelector('#llDelS'); if(dl) dl.onclick = () => { sheet.remove(); deleteFlow(); };
  const seg = sheet.querySelectorAll('.ll-seg button');
  const mark = () => seg.forEach(b => b.classList.toggle('on', b.dataset.p === state.preference));
  seg.forEach(b => b.onclick = () => { state.preference = b.dataset.p; mark(); autosave(); });
  mark();
  sheet.querySelector('#llRedeem').onclick = async () => {
    const {applyCheat} = await import('../routes/unlocks.js');
    const r = applyCheat(sheet.querySelector('#llCode').value);
    sheet.querySelector('#llMsg').innerHTML = (r.ok ? '✅ ' : '❌ ') + esc(state.lang === 'ja' && r.ja ? r.ja : r.message);
    if(r.ok) try{ AudioManager.playSfx('levelup'); }catch(e){}
  };
  sheet.querySelector('#llDone').onclick = () => { sheet.remove(); render(); };
}

// ---------- Nags ----------
let lastNag = 0;
export function maybeNag(force = false){
  if(isDayZeroSleepLocked() || state.battle || state.scene || state.dialogueActive || state.submenu) return;
  if(['title','splash','loveloop','closet','boutique','fittingRoom'].includes(state.screen)) return;
  const s = ll();
  if(s.dnd) return;
  const now = Date.now();
  if(!force && now - lastNag < 70000) return;
  const m = pendingMatches().filter(id => id !== LAST);
  const required = dateRuleActive();
  let text = null, who = null;
  if(m.length && (!datedToday() || Math.random() < .5)){
    const list = required ? LL_DATE_NAGS : LL_OPTIONAL_DATE_NAGS;
    who = m[Math.floor(Math.random() * m.length)];
    text = L(list[Math.floor(Math.random() * list.length)]).replace('{M}', nameOf(who));
  } else if(required && likesLeft() > 0 && deck().length){
    // the guilt-trip nudges only while dating is actually required
    text = fill(L(LL_NAGS[Math.floor(Math.random() * LL_NAGS.length)]));
  }
  if(!text) return;
  lastNag = now;
  showPush(text, who);
}

export function showPush(text, matchId = null){
  document.querySelectorAll('.ll-push').forEach(n => n.remove());
  const n = document.createElement('button'); n.type = 'button'; n.className = 'll-push';
  n.innerHTML = `<span class="ll-push-icon">♥</span><span class="ll-push-txt"><small>LOVELOOP · ${tx('now','たった今')}</small>${esc(text)}</span>`;
  document.getElementById('stage').append(n);
  try{ AudioManager.playSfx('notification'); }catch(e){}
  // A notification about a match opens that match's date sheet directly, not the whole list
  n.onclick = () => { n.remove(); const back = currentBack(); openLoveLoop({onClose: back, tab: pendingMatches().length ? 'matches' : 'discover', focus: matchId}); };
  setTimeout(() => n.classList.add('out'), 5200);
  setTimeout(() => n.remove(), 5600);
}
function currentBack(){ return state.screen === 'apartment' ? routes.showApartment : routes.showMap; }

// ---------- The daily rule ----------
// From Day 1 (after the prologue) until LoveLoop gets deleted (Evan beaten), Amy can't close a
// day until she has actually gone on at least one date today. Going counts, whatever happens
// there (setting a boundary and leaving included); a match alone doesn't. The only bypass is
// the LOVELOOP GOLD promo code (the designated cheat). After Evan, the app is on its way out
// and the story (The Algorithm, The Pattern, post-game) no longer depends on dating.
export function dateRuleActive(){ return !isDayZeroSleepLocked() && !state.defeated.has(LAST) && !ll().gold; }
export function dateRuleMet(){ return !dateRuleActive() || datedToday(); }
// someone Amy could go out with right now, without matching anyone new
function eligibleDates(){ return pendingMatches().filter(id => id !== LAST).length > 0 || evanDateToday(); }
// No one to date yet: make sure Discover can still produce a match today.
function keepDiscoverOpen(){
  const s = ll();
  if(deck().length === 0 && s.passed.length) s.passed = [];                     // people she passed on come back around
  if(deck().length > 0 && likesLeft() <= 0) s.likes = Math.max(0, DAILY_LIKES - 1); // and one more like, on the house
}

const NAGS = [
  {t: ['No date today? 🥺', '今日はデートなし？🥺'],
   wait: (n) => [`You haven’t gone on a single date today. ${n} is literally waiting for you.`, `今日はまだ一度もデートしてないよ。${n}が本当に待ってる。`],
   none: ['You haven’t gone on a single date today. Love doesn’t find you in bed. (Well. Not like that.)', '今日はまだ一度もデートしてないよ。恋はベッドの中では見つからない。（まあ、そういう意味じゃなくて。）']},
  {t: ['Are you sure? 👀', '本当にいいの？👀'],
   wait: (n) => [`LoveLoop has detected a bedtime with zero dates in it. Concerning. ${n} already picked out an outfit.`, `LoveLoopは「デートゼロの就寝」を検知しました。心配です。${n}はもう服まで選んでるのに。`],
   none: ['LoveLoop has detected a bedtime with zero dates in it. Concerning. Your future situationship is out there, swiping.', 'LoveLoopは「デートゼロの就寝」を検知しました。心配です。未来の曖昧な関係の相手は、今もスワイプしてる。']},
  {t: ['Why don’t you want to go on a date?', 'なんでデートしたくないの？'],
   wait: (n) => [`Is it us? Is it ${n}? Is it the red flags? You can tell us. (We will keep asking.)`, `私たちのせい？${n}のせい？レッドフラッグのせい？話してくれていいよ。（聞き続けるけど。）`],
   none: ['Is it us? Is it the red flags? You can tell us. (We will keep asking.)', '私たちのせい？レッドフラッグのせい？話してくれていいよ。（聞き続けるけど。）']},
  {t: ['We’re just worried about you.', 'ただ心配なだけ。'],
   wait: (n) => [`Other users went on 2.4 dates today. ${n} has refreshed your profile 11 times. Just saying.`, `他のユーザーは今日平均2.4回デートしました。${n}はあなたのプロフィールを11回更新してます。念のため。`],
   none: ['Other users went on 2.4 dates today. Just saying. No pressure. (Some pressure.)', '他のユーザーは今日平均2.4回デートしました。念のため。プレッシャーはないよ。（ちょっとある。）']}
];

// Bedtime check. Returns true if Amy may sleep; otherwise shows LoveLoop's nag (escalating
// each time she tries tonight) with Open LoveLoop or back to the evening — no "sleep anyway".
export function sleepGate(onOpen){
  if(dateRuleMet()) return true;
  const s = ll();
  if(!s.nag || s.nag.day !== state.day) s.nag = {day: state.day, n: 0};
  const k = Math.min(s.nag.n, NAGS.length - 1);
  s.nag.n++; autosave();                                           // the count survives a reload
  const hasDate = eligibleDates();
  if(!hasDate) keepDiscoverOpen();
  const m = pendingMatches().filter(id => id !== LAST);
  const who = m.length ? nameOf(m[0]) : (evanDateToday() ? nameOf(LAST) : '');
  const nag = NAGS[k];
  const body = hasDate ? nag.wait(esc(who)) : nag.none;
  const ov = document.createElement('div'); ov.className = 'll-bedtime' + (k >= 2 ? ' nosy' : '');
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', tx(nag.t[0], nag.t[1]));
  ov.innerHTML = `<div class="ll-bed-card"><div class="ll-push-icon big">♥</div><small>LOVELOOP${s.nag.n > 1 ? ` · ${tx(`attempt ${s.nag.n}`, `${s.nag.n}回目`)}` : ''}</small>
    <h3>${tx(nag.t[0], nag.t[1])}</h3>
    <p>${tx(body[0], body[1])}</p>
    <p class="ll-bed-rule">${tx('LoveLoop won’t let you end the day without going on at least one date.', 'LoveLoopは、1回もデートしないまま一日を終わらせてくれない。')}</p>
    <button class="ll-go" id="llBedOpen">♥ ${hasDate ? tx('Open LoveLoop — see today’s dates', 'LoveLoopを開く — 今日のデート') : tx('Open LoveLoop — find a match', 'LoveLoopを開く — マッチを探す')}</button>
    <button class="ll-ghost" id="llBedBack">${tx('Not yet — back to my evening', 'まだ — 夜に戻る')}</button></div>`;
  document.getElementById('screenLayer').append(ov);
  ov.querySelector('#llBedBack').onclick = () => ov.remove();
  ov.querySelector('#llBedOpen').onclick = () => { ov.remove(); (onOpen || (() => openLoveLoop({tab: hasDate ? 'matches' : 'discover'})))(); };
  setTimeout(() => ov.querySelector('#llBedOpen')?.focus({preventScroll: true}), 60);
  try{ AudioManager.playSfx('notification'); }catch(e){}
  return false;
}

// ---------- Evan: the guy who seems normal ----------
function showDebate(){
  if(!root || !root.isConnected) return;
  const beaten = storyIds().filter(id => id !== LAST && state.defeated.has(id) && RECAPS[id]).sort(() => Math.random() - .5).slice(0, 3);
  const n = datesWon();
  const list = beaten.map(id => `<li>${esc(L(RECAPS[id]))}</li>`).join('');
  const sheet = document.createElement('div'); sheet.className = 'll-sheet';
  sheet.innerHTML = `<div class="ll-sheet-card ll-debate"><div class="ll-big">😮‍💨</div>
    <h3>${tx(`${n} dates. ${n} red flags.`,`デート${n}回。レッドフラッグ${n}本。`)}</h3>
    <p>${tx('Amy stares at the little heart icon. She’s been on dates with:','エイミーは小さなハートのアイコンを見つめる。今までのデート相手：')}</p>
    <ul>${list}</ul>
    <p><i>${tx('“I’m so tired. Maybe I should just… delete it.”','「もう疲れた。いっそ……消しちゃおうかな」')}</i></p>
    <button class="ll-delete" id="llDebDel">🗑 ${tx('Delete LoveLoop','LoveLoopを削除する')}</button>
    <button class="ll-ghost" id="llDebKeep">${tx('…one more swipe','……あとひとスワイプだけ')}</button></div>`;
  body().append(sheet);
  sheet.querySelector('#llDebKeep').onclick = () => sheet.remove();
  sheet.querySelector('#llDebDel').onclick = () => { sheet.remove(); deleteFlow(); };
}

function deleteFlow(){
  const s = ll();
  if(state.defeated.has(LAST)){
    // Evan's beaten. Deleting for real: The Algorithm doesn't let go that easily.
    return import('../battle/battleEngine.js').then(m => m.startBattle('algorithm'));
  }
  if(s.evan.met){
    showPush(tx('Evan: Deleting the app? Good 🙂 You won’t need it anymore.','エヴァン：アプリ消すの？いいね🙂 もう必要ないもんね。'));
    if(evanNeedsRematch()){   // the fight isn't finished: point Amy at it instead of a dead end
      const sheet = document.createElement('div'); sheet.className = 'll-sheet';
      sheet.innerHTML = `<div class="ll-sheet-card"><div class="ll-big">🙂</div><h3>${tx('Not yet.','まだ。')}</h3>
        <p>${tx('Evan isn’t done with you. Finish it first, then delete.','エヴァンはまだ終わってない。先に決着をつけてから削除しよう。')}</p>
        <button class="ll-delete" id="llRematch">⚔ ${tx('Rematch Evan','エヴァンと再戦')}</button><button class="ll-ghost" id="llRmNo">${tx('Later','あとで')}</button></div>`;
      body().append(sheet);
      sheet.querySelector('#llRmNo').onclick = () => sheet.remove();
      sheet.querySelector('#llRematch').onclick = () => { sheet.remove(); goEvanRematch(); };
    }
    return;
  }
  const sheet = document.createElement('div'); sheet.className = 'll-sheet';
  sheet.innerHTML = `<div class="ll-sheet-card"><div class="ll-big">🗑</div><h3>${tx('Delete LoveLoop?','LoveLoopを削除しますか？')}</h3>
    <p>${tx('Your matches, messages and Love Score™ will be lost forever. 💔','マッチ、メッセージ、ラブスコア™はすべて失われます。💔')}</p>
    <button class="ll-delete" id="llDelYes">${tx('Delete','削除')}</button><button class="ll-ghost" id="llDelNo">${tx('Cancel','キャンセル')}</button></div>`;
  body().append(sheet);
  sheet.querySelector('#llDelNo').onclick = () => sheet.remove();
  sheet.querySelector('#llDelYes').onclick = () => {
    const card = sheet.querySelector('.ll-sheet-card');
    card.innerHTML = `<div class="ll-big">🗑</div><h3>${tx('Deleting LoveLoop…','LoveLoopを削除中…')}</h3><div class="ll-bar"><i></i></div>`;
    setTimeout(() => { sheet.remove(); evanIntercept(); }, 2100);
  };
}

// Right as she hits delete: a new like. He looks like a green flag.
function evanIntercept(){
  buzz();
  try{ AudioManager.playSfx('notification'); }catch(e){}
  const ov = document.createElement('div'); ov.className = 'll-sheet scroll ll-evan';
  ov.innerHTML = `<div class="ll-sheet-card wide"><div class="ll-wait">✋ ${tx('WAIT! Someone new just liked you.','待って！新しい人があなたにいいねしました。')}</div>
    <article class="ll-card static">${profileHtml(LAST)}</article>
    <div class="ll-evan-btns"><button class="ll-no" id="llEvNo">✕</button><button class="ll-yes" id="llEvYes">♥</button></div>
    <p class="ll-evan-note" id="llEvNote"></p></div>`;
  body().append(ov);
  ov.querySelector('#llEvNo').onclick = () => {
    ov.querySelector('#llEvNote').textContent = tx('Amy’s thumb hovers over the ✕… but he seems so normal. Hobbies. A dog. A mom he calls. One date can’t hurt.','エイミーの親指が✕の上で止まる……でも、すごく普通そう。趣味も、犬も、母親との電話も。1回くらいデートしても大丈夫。');
    ov.querySelector('#llEvNo').disabled = true; ov.querySelector('#llEvNo').classList.add('dim');
  };
  ov.querySelector('#llEvYes').onclick = () => {
    const s = ll(); s.evan.met = true; if(!s.matches.includes(LAST)) s.matches.push(LAST); autosave();
    ov.remove(); showMatch(LAST);
    const go = root.querySelector('#llDateNow');
    if(go){ go.textContent = tx('💚 Pick a date with Evan','💚 エヴァンとのデートを選ぶ'); go.onclick = () => { root.querySelector('.ll-match')?.remove(); tab = 'matches'; render(); }; }
  };
}

function evanRow(){
  const e = ll().evan;
  if(!e.met || state.defeated.has(LAST)) return '';
  if(evanNeedsRematch()){
    const loc = e.dates[e.dates.length - 1];
    return `<div class="ll-row ll-row-evan"><div class="ll-circle sm">${photoImg(LAST)}</div>
      <div class="ll-row-txt" data-id="${LAST}"><b>Evan 🚩</b><p>${tx('Unfinished business · “You’ll come back. You always do 🙂”','決着がまだ ·「戻ってくるでしょ。いつもそう🙂」')}</p></div></div>
      <div class="ll-evan-places"><button class="ll-evan-rematch">⚔ ${tx('Rematch','再戦')} · ${EVAN_DATE_PLACES[loc][2]} ${esc(L(EVAN_DATE_PLACES[loc]))}</button></div>`;
  }
  const left = Object.keys(EVAN_DATE_PLACES).filter(k => !e.dates.includes(k));
  const today = e.lastDay === state.day;
  const btns = today ? `<div class="ll-evan-wait">${tx('“Can’t wait to see you again 🙂” (one date a day)','「また会えるの楽しみ🙂」（デートは1日1回）')}</div>`
    : left.map(k => `<button class="ll-evan-go" data-loc="${k}">${EVAN_DATE_PLACES[k][2]} ${esc(L(EVAN_DATE_PLACES[k]))}</button>`).join('');
  return `<div class="ll-row ll-row-evan"><div class="ll-circle sm">${photoImg(LAST)}</div>
    <div class="ll-row-txt" data-id="${LAST}"><b>Evan 💚</b><p>${tx(`Date ${e.dates.length + 1} of 3`,`デート ${e.dates.length + 1}/3`)} · ${esc(fill(L(LOVELOOP_PROFILES[LAST].opener)))}</p></div></div>
    <div class="ll-evan-places">${btns}</div>`;
}

// Rematch after losing the third-date fight: same place, the mask already off, no date
// scene again and no date counted again. Rewards only come from the one win.
function goEvanRematch(){
  const e = ll().evan;
  if(!evanNeedsRematch()) return;
  const loc = e.dates[e.dates.length - 1];
  e.lastDay = state.day; ll().datedDay = state.day;
  advanceGameMinutes(TIME_COSTS.longMealOrDate);
  autosave();
  state.screen = 'date';
  clearStage(); setBackground(EVAN_DATE_BG[loc]); renderHud();
  try{ AudioManager.playSceneMusic(loc === 'bar' ? 'bar' : loc === 'beach' ? 'beach' : 'restaurant'); }catch(err){}
  playScene([
    {character: LAST, speaker: {en: 'Evan', ja: 'エヴァン'}, text: {en: 'You came back. 🙂 I knew you would.', ja: '戻ってきたね。🙂 わかってたよ。'}},
    {character: 'amy', speaker: {en: 'Amy', ja: 'エイミー'}, text: {en: 'I came back to finish this. Not you. This.', ja: '終わらせに来たの。あなたじゃない。これを。'}}
  ], {skippable: true, onComplete: () => import('../battle/battleEngine.js').then(m => m.startBattleRaw(LAST, {bgKey: EVAN_DATE_BG[loc]}))});
}

function goEvanDate(loc){
  const s = ll(), e = s.evan;
  if(e.lastDay === state.day || e.dates.includes(loc) || e.dates.length >= 3) return;
  s.datedDay = state.day; e.lastDay = state.day;
  advanceGameMinutes(TIME_COSTS.longMealOrDate);
  autosave();
  const n = e.dates.length + 1;
  state.screen = 'date';
  clearStage(); setBackground(EVAN_DATE_BG[loc]); renderHud();
  try{ AudioManager.playSceneMusic(loc === 'bar' ? 'bar' : loc === 'beach' ? 'beach' : 'restaurant'); }catch(err){}
  const lines = n >= 3 ? [...EVAN_DATES[loc], ...EVAN_REVEAL] : EVAN_DATES[loc];
  playScene(lines, {skippable: true, onComplete: () => {
    e.dates.push(loc); autosave();
    if(n >= 3){
      // Mask off. The date becomes the battle, right where they are.
      return import('../battle/battleEngine.js').then(m => m.startBattleRaw(LAST, {bgKey: EVAN_DATE_BG[loc]}));
    }
    showMessage(tx(`Date ${n} with Evan`,`エヴァンとのデート ${n}回目`), L(EVAN_AFTER[n]), [
      {label: tx('Back to Map','マップへ戻る'), className: 'primary', onClick: () => routes.showMap?.()}
    ]);
  }});
}
