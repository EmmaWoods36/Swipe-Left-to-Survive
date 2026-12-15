// VERSUS MODE: unlocked after finishing the story once.
// Pick a fighter, pick a CPU opponent, fight in the 2.5D stage.
// Hype builds as you hit and get hit; a full Hype meter unlocks your BIG MOVE
// (with its cutscene). "Life Happens" drops random real-life interruptions on both sides.
import {state} from '../state.js';
import {supportPoses} from '../../data/supportPoses.js';
import {tx} from '../localization.js';
import {clearStage, setActions, renderHud, button} from '../screens.js';
import {setBackground, Asset} from '../assets.js';
import {renderHealthBar, hpForBars, isLowHp} from '../battle/healthBars.js';
import {talkArt} from '../../data/artAlias.js';
import {popFx, playVsIntro, screenShake, showLifeNotification, playSupportCutin} from '../battle/vfx.js';
import {FRIENDS} from '../../data/characters.js';
import {SUPPORT_MOMENTS, WINGMAN_MOMENTS, pickMoment} from '../../data/supportMoments.js';
import {mountStage3D, stage3d, disposeStage3D, preloadFighters, showDizzy} from '../battle/stage3d.js';
import {playBigMove, resetBigMoveMemory} from '../battle/bigMove.js';
import {AudioManager} from '../audioManager.js';
import {drawnHeightCm} from '../../data/characterHeights.js';
import {VERSUS_ROSTER, ROSTER_BY_ID, VERSUS_HP, fighterArt, CARD_FRAMES} from '../../data/versusRoster.js';
import {CARD_PORTRAITS} from '../../data/cardPortraits.js';
import {ART_GRADE} from '../../data/artFit.js';
import {renderedArt, renderedPoseFor} from '../../data/renderedSprites.js';
import {hasClearedGame, hasFought, hasGreenForm, hasBeaten} from '../profile.js';
import {GHOST_ART, ghostLine, GHOST_LINES} from '../battle/ghosting.js';
import {eyeStrip} from '../../data/eyeStrips.js';
import {findMatch, cancelSearch, blockPeer} from '../online/matchmaking.js';
import {mountChat, unmountChat, chatNote} from '../online/chat.js';
import {myId, isLocalNet} from '../online/net.js';

const L = (en, ja) => state.lang === 'ja' ? (ja || en) : en;
const fname = f => L(f.name, f.ja) + (f.tag ? ` (${L(...f.tag)})` : '');
const screenLayer = () => document.getElementById('screenLayer');
// Dice. Offline: Math.random. Online: one seeded sequence both players roll in the same order,
// so the two screens agree on every hit, ghost and life event without sending the results.
let rng = null;
function R(){
  if(!rng) return Math.random();
  rng.s = (rng.s + 0x6D2B79F5) | 0;
  let t = rng.s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const rand = (a, b) => a + Math.floor(R() * (b - a + 1));
let backToTitle = () => {};

// ---------------- unlocks ----------------
export function isUnlocked(f){
  if(f.group === 'amy' || f.group === 'friend') return true;
  if(f.group === 'greenForm') return hasGreenForm(f.base);
  if(f.group === 'boss') return hasBeaten(f.id);          // The Algorithm / The Pattern: beat them first
  return hasFought(f.id);          // green flags and red flags you fought in the story
}
function lockHint(f){
  if(f.group === 'greenForm') return L('Battle them as a green flag', 'グリーンフラッグとして戦うと解放');
  if(f.group === 'boss') return L('Beat them in story mode', 'ストーリーで倒すと解放');
  return L('Fight them in story mode', 'ストーリーで戦うと解放');
}

// ---------------- select screen ----------------
const sel = {p1: null, p2: null, events: true, cpu: 1};
// CPU handicap: how tough the computer opponent is
const CPU_LEVELS = [
  {en: 'Easy', ja: 'イージー', hp: 110, dmg: .7, smart: 0, hype: .8},
  {en: 'Normal', ja: 'ノーマル', hp: 150, dmg: 1, smart: 1, hype: 1},
  {en: 'Hard', ja: 'ハード', hp: 180, dmg: 1.2, smart: 2, hype: 1.25},
  {en: 'Brutal', ja: '鬼畜', hp: 220, dmg: 1.4, smart: 3, hype: 1.5}
];

export function showVersus({onExit} = {}){
  if(onExit) backToTitle = onExit;
  clearStage();
  state.screen = 'versusSelect';
  document.body.classList.remove('in-battle');
  setBackground('pattern');
  try{ AudioManager.playSceneMusic('title'); }catch(e){}
  if(!hasClearedGame()){
    screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
      <h2>🔒 ${L('Versus', 'バーサス')}</h2>
      <p>${L('Finish the story once to unlock Versus mode.', 'ストーリーを一度クリアするとバーサスモードが解放されます。')}</p>
      <div id="vsLockedBtns" class="menu-grid"></div></section></div>`;
    document.getElementById('vsLockedBtns').append(button(L('Back', '戻る'), () => backToTitle(), 'primary'));
    return;
  }
  renderSelect();
}

function card(f){
  const open = isUnlocked(f);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `vsel-card g-${f.group}${open ? '' : ' locked'}${sel.p1 === f.id ? ' p1' : ''}${sel.p2 === f.id ? ' p2' : ''}`;
  // Every card shows the fighter's neutral conversation picture, placed by the face (data/cardPortraits.js), so the
  // whole line-up is one kind of picture at one head size (Amber, Dec 14: "Why would you do a mix?"). The old pictures
  // (3D renders, full-body and action drawings) are only the fallback for a fighter with no conversation picture.
  const cp = CARD_PORTRAITS[f.id] || CARD_PORTRAITS[f.base];
  const g = ART_GRADE[f.base || f.id];   // the same colour correction the character has in conversation
  const talk = (f.group === 'red' || f.group === 'boss') ? talkArt(f.id) : fighterArt(f);
  const fr = CARD_FRAMES[talk];
  const art = cp
    ? `<img class="vsel-card-img${g ? ' graded' : ''}" src="${cp.src}" alt="" draggable="false" style="height:${cp.h}%;top:${cp.t}%;left:${cp.l}%${g ? `;--gb:${g[0]};--gs:${g[1]};--gc:${g[2]}` : ''}">`
    : `<span class="vsel-card-art" style="background-image:url('${talk}')${fr ? `;background-size:${fr.size};background-position:${fr.pos}` : ''}"></span>`;
  b.innerHTML = `${art}
    <span class="vsel-card-name">${open ? fname(f) : '???'}</span>
    ${open ? '' : `<span class="vsel-card-lock">🔒 ${lockHint(f)}</span>`}
    ${sel.p1 === f.id ? '<span class="vsel-badge">P1</span>' : ''}${sel.p2 === f.id ? '<span class="vsel-badge cpu">CPU</span>' : ''}`;
  if(open) b.onclick = () => {
    if(!sel.p1 || (sel.p1 && sel.p2)){ sel.p1 = f.id; sel.p2 = null; }
    else sel.p2 = f.id;
    try{ AudioManager.playSfx('click'); }catch(e){}
    renderSelect();
  };
  return b;
}

function renderSelect(){
  const groups = [
    ['amy friend greenForm', L('Amy & Friends', 'エイミーと友だち')],
    ['green', L('Green Flags', 'グリーンフラッグ')],
    ['red', L('Red Flags', 'レッドフラッグ')],
    ['boss', L('Bosses', 'ボス')]
  ];
  // Secret-route forms (Malik, Min, Mia as green flags) aren't shown at all until unlocked, so the
  // select screen never hints that the secret exists (no locked tile, no count)
  const shown = VERSUS_ROSTER.filter(f => f.group !== 'greenForm' || isUnlocked(f));
  const unlocked = shown.filter(isUnlocked).length;
  const step = !sel.p1 ? L('Choose your fighter', 'キャラクターを選択') : !sel.p2 ? L('Choose a CPU opponent — or Find Match to fight a real person', 'CPUの相手を選ぶ — またはオンライン対戦で本物の相手と') : L('Ready?', '準備はいい？');
  screenLayer().innerHTML = `<div class="vs-select">
    <header class="vs-head">
      <h2>VERSUS</h2>
      <p class="vs-step">${step}</p>
      <p class="vs-count">${unlocked}/${shown.length} ${L('unlocked', '解放済み')}</p>
    </header>
    <div class="vs-groups"></div>
    <footer class="vs-foot">
      <div class="vs-matchup">${sel.p1 ? fname(ROSTER_BY_ID[sel.p1]) : '—'} <b>VS</b> ${sel.p2 ? fname(ROSTER_BY_ID[sel.p2]) : '—'}</div>
      <div class="vs-foot-btns"></div>
    </footer></div>`;
  const wrap = screenLayer().querySelector('.vs-groups');
  for(const [gs, label] of groups){
    const list = shown.filter(f => gs.split(' ').includes(f.group));
    const sec = document.createElement('section');
    sec.innerHTML = `<h3>${label}</h3><div class="vs-grid"></div>`;
    list.forEach(f => sec.querySelector('.vs-grid').append(card(f)));
    wrap.append(sec);
  }
  const btns = screenLayer().querySelector('.vs-foot-btns');
  btns.append(button(L('Back', '戻る'), () => backToTitle()));
  btns.append(button(`${L('Life Happens', 'ハプニング')}: ${sel.events ? 'ON' : 'OFF'}`, () => { sel.events = !sel.events; renderSelect(); }, sel.events ? 'events-on' : ''));
  const lv = CPU_LEVELS[sel.cpu];
  btns.append(button(`CPU: ${L(lv.en, lv.ja)}`, () => { sel.cpu = (sel.cpu + 1) % CPU_LEVELS.length; renderSelect(); }, 'cpu-level lv' + sel.cpu));
  if(sel.p1 && !sel.p2) btns.append(button(L('Random opponent', 'ランダム'), () => {
    const pool = VERSUS_ROSTER.filter(f => isUnlocked(f) && f.id !== sel.p1); sel.p2 = (pool[rand(0, pool.length - 1)] || ROSTER_BY_ID.amy).id; renderSelect();
  }));
  if(sel.p1 && sel.p2) btns.append(button(L('FIGHT!', 'ファイト！'), () => startVersus(sel.p1, sel.p2, sel.events, sel.cpu), 'primary'));
  // online: only your fighter is needed — the other person brings theirs
  if(sel.p1) btns.append(button(`🌐 ${L('Find Match', 'オンライン対戦')}`, () => openFindMatch(sel.p1), 'online-btn'));
}

// ---------------- the fight ----------------
let V = null;

const AMY_ART = 'assets/sprites/clean/amy/';
const AMY_POSE = {'Phone Punch': 'amy_punch.png', 'Kick of Discernment': 'amy_high_kick.png', 'Boundary Slash': 'amy_special_boundary_flag.png',
  'Check Receipts': 'amy_energy_blast.png', 'Girl, Stand Up!': 'amy_ultimate_girl_stand_up.png', hurt: 'amy_hurt.png', victory: 'amy_victory.png'};

function fighterEl(i){ return document.getElementById(i === 0 ? 'amyFighter' : 'enemyFighter'); }
function pose(i, key, ms = 900){
  const p = V.p[i];
  if(p.ghost) return;   // a ghost has no poses
  const img = fighterEl(i)?.querySelector('img'); if(!img) return;
  const rendered = !p.f.base && renderedPoseFor(p.f.id, key, p.f);
  if(rendered) img.src = rendered;
  else if(p.f.id === 'amy' && AMY_POSE[key]) img.src = AMY_ART + AMY_POSE[key];
  else return;
  clearTimeout(p.poseT);
  if(ms) p.poseT = setTimeout(() => { const im = fighterEl(i)?.querySelector('img'); if(im) im.src = fighterArt(p.f); }, ms);
}

export function startVersus(id1, id2, events = true, cpu = 1, online = null){
  resetBigMoveMemory();
  const f1 = ROSTER_BY_ID[id1], f2 = ROSTER_BY_ID[id2];
  const bars = Math.max(1, Math.round(VERSUS_HP / hpForBars(1)));
  // online: no CPU handicap, both sides start even
  const lv = online ? {en: 'Online', ja: 'オンライン', hp: VERSUS_HP, dmg: 1, smart: 0, hype: 1} : (CPU_LEVELS[cpu] || CPU_LEVELS[1]);
  rng = online ? {s: online.seed | 0} : null;
  if(!online && O) leaveOnline();
  V = {events, cpu, lv, online, n: 0, turn: 0, round: 0, busy: false, doubleNext: false,
    p: [f1, f2].map((f, i) => {
      const max = i === 1 ? lv.hp : VERSUS_HP;
      return {f, hp: max, max, bars: Math.max(1, Math.round(max / hpForBars(1))), hype: 0, guard: false, heals: 2, supports: 1, dmg: i === 1 ? lv.dmg : 1, hypeK: i === 1 ? lv.hype : 1};
    })};
  clearStage(); state.screen = 'versus';
  setBackground(f2.home || 'battle');
  document.body.classList.add('in-battle');
  screenLayer().innerHTML = `
    <div class="battle-layout versus">
      <div class="battle-bars"><div id="amyHpCard" class="hp-card"></div><div id="enemyHpCard" class="hp-card"></div></div>
      <div class="fighter-row"><div id="amyFighter" class="fighter"></div><div id="enemyFighter" class="fighter"></div></div>
      <div class="battle-actions"><div id="battleLog" class="battle-log"></div><div id="battleButtons" class="battle-buttons"></div></div>
    </div>`;
  [0, 1].forEach(i => {
    const img = document.createElement('img'); img.alt = fname(V.p[i].f); img.src = fighterArt(V.p[i].f);
    fighterEl(i).append(img);
  });
  fighterEl(1).classList.add(f2.group === 'red' ? 'villain' : 'green');
  const bgUrl = (Asset.backgrounds[f2.home || 'battle'] || Asset.backgrounds.battle)[0];
  mountStage3D({stage: document.getElementById('stage'), bgUrl, amyEl: fighterEl(0), enemyEl: fighterEl(1),
    enemyColor: f2.color || '#ff4060', amyHeight: drawnHeightCm(f1.base || f1.id) / 100, enemyHeight: drawnHeightCm(f2.base || f2.id) / 100,
    amyFlip: (f1.group === 'red' || f1.group === 'boss') && !renderedArt(f1.id), enemyFlip: f2.id === 'amy' || (!f2.base && !!renderedArt(f2.id)),   // rendered sets all face right heavy: !!f2.heavy, amyHeavy: !!f1.heavy,
    amyId: f1.base || f1.id, enemyId: f2.base || f2.id,
    enemyPalette: (f1.base || f1.id) === (f2.base || f2.id) ? 1 : 0});   // mirror match: player 2 wears the alternate colors
  updateUi();
  log(`${fname(f1)} ${L('vs', '対')} ${fname(f2)} · ${online ? `${L('Online', 'オンライン')} · ${online.theirTag}` : `CPU ${L(lv.en, lv.ja)}`}`);
  setActions([]);
  playVsIntro({hold: preloadFighters([f1.base || f1.id, f2.base || f2.id], state.outfit), playerName: fname(f1), enemyName: fname(f2), enemySub: online ? online.theirTag : f2.className ? L(f2.className, f2.jaClassName) : f2.id === 'amy' ? L('Main Character', '主人公') : (f2.group === 'red' ? 'Red Flag' : f2.group === 'friend' ? L('Bestie', '親友') : L('Green Flag', 'グリーンフラッグ')),
    playerImg: fighterArt(f1), playerArt: f1.group === 'red' ? talkArt(f1.id) : (!f1.base && renderedArt(f1.id, 'cutin')) || fighterArt(f1),
    enemyImg: fighterArt(f2), enemyArt: f2.group === 'red' ? talkArt(f2.id) : (!f2.base && renderedArt(f2.id, 'cutin')) || fighterArt(f2),
    // same facing rule as the fight itself, so the two always face each other
    playerFlip: (f1.group === 'red' || f1.group === 'boss') && !renderedArt(f1.id), enemyFlip: f2.group !== 'red' && f2.group !== 'boss',   // player 2 faces left: red-flag talk art already does, everyone else's art faces right
    playerStrip: eyeStrip(f1.id, 'vs'), enemyStrip: eyeStrip(f2.id, 'vs'), playerSub: online ? L('You', 'あなた') : L('Player 1', 'プレイヤー1'),
    enemyColor: f2.color || '#ff3f6c'}, () => (online && !online.host) ? remoteTurn() : playerTurn());   // online: the host moves first
}

function log(msg){ const el = document.getElementById('battleLog'); if(el) el.textContent = msg; }
function updateUi(){
  if(!V) return;
  [0, 1].forEach(i => {
    const p = V.p[i], card = document.getElementById(i === 0 ? 'amyHpCard' : 'enemyHpCard'); if(!card) return;
    renderHealthBar(card, {name: fname(p.f), hp: Math.max(0, p.hp), maxHp: p.max, bars: p.bars});
    showDizzy(i === 0 ? 'amy' : 'enemy', isLowHp(p.hp));   // nearly out (6 HP or less): stars swirl round the head, and a sway
    const h = Math.min(100, Math.round(p.hype));
    card.insertAdjacentHTML('beforeend', `<div class="hype-meter${h >= 100 ? ' full' : ''}"><span>${L('Hype', 'ハイプ')}</span><div><i style="width:${h}%"></i></div><b>${h >= 100 ? L('BIG MOVE!', '必殺技！') : h}</b></div>`);
  });
  renderHud();
}

// Arcade supports: one call per fighter per match. Friends (and Amy, green flags) call a
// friend; red flags call another red flag as their wingman. The support flashes across the
// screen, shows up on the caller's side with the swirlies, does their thing, then vanishes.
const FRIEND_IDS = ['malik', 'min', 'jade', 'chloe', 'mia'];
const isRed = f => f.group === 'red' || f.group === 'boss';
function pickSupport(me){
  if(isRed(me.f)){
    const pool = VERSUS_ROSTER.filter(x => x.group === 'red' && x.id !== me.f.id);
    const w = pool[Math.floor(R() * pool.length)];
    return {id: w.id, name: fname(w), shortName: L(w.name, w.ja), art: fighterArt(w), wingman: true};
  }
  const ids = FRIEND_IDS.filter(x => x !== (me.f.base || me.f.id));
  const id = ids[Math.floor(R() * ids.length)], f = FRIENDS[id];
  return {id, name: L(f.name, f.jaName), shortName: L(f.name, f.jaName), art: renderedArt(id) || `assets/sprites/clean/fullbody/${id}.png`, wingman: false};
}
function callSupport(i){
  if(!V || V.busy) return;
  const me = V.p[i], them = V.p[1 - i];
  if(me.supports <= 0) return;
  V.busy = true; setActions([]); me.supports--;
  const sup = pickSupport(me), side = i === 0 ? 'amy' : 'enemy';
  playSupportCutin({name: sup.name, art: sup.art, strip: eyeStrip(sup.id, 'vs'), side: i === 0 ? 'player' : 'enemy',
    title: sup.wingman ? L('Wingman', 'ウィングマン') : L('Support Summon', 'サポート召喚')}, () => {
    if(!V) return;
    const poses = !sup.wingman && supportPoses(sup.id);
    stage3d.summon(poses ? poses[0] : sup.art, sup.wingman ? '#ff4d7a' : '#4aa8ff', 5.4, {side, id: sup.id, strikeUrl: poses && poses[1]});
    setTimeout(() => {
      if(!V) return;
      stage3d.summonStrike();
      setTimeout(() => {
        if(!V) return;
        let dmg = 14; if(them.ghost) dmg = 7;
        them.hp = Math.max(0, them.hp - dmg);
        pose(1 - i, 'hurt', 650); popFx(`−${dmg}`); screenShake(); updateUi();
        const mo = sup.wingman ? pickMoment(WINGMAN_MOMENTS) : pickMoment(SUPPORT_MOMENTS[sup.id]);
        const text = L(...mo.t).replace(/\{E\}/g, fname(them.f)).replace(/\{W\}/g, sup.shortName);
        log(text);
        showLifeNotification({icon: mo.icon, app: sup.shortName, hl: L(...mo.hl), text, tone: 'wild'}, () => after(i));
      }, 260);
    }, 1400);
  });
}

// Arcade: anyone can ghost, Amy included. All hell breaks loose.
function ghostAway(j){
  const p = V.p[j]; p.ghost = R() < .5 ? 2 : 1;   // own turns skipped before returning
  clearTimeout(p.poseT);
  const img = fighterEl(j)?.querySelector('img'); if(img) img.src = GHOST_ART;
  popFx(L('👻 GHOSTED', '👻 ゴースト')); screenShake();
  log(ghostLine('leave', fname(p.f), state.lang === 'ja'));
}
// returns true when the ghost used up this turn
function ghostTurn(i){
  const p = V.p[i]; if(!p.ghost) return false;
  p.ghost--;
  if(p.ghost > 0){ log(ghostLine('silence', fname(p.f), state.lang === 'ja')); setTimeout(() => after(i), 900); return true; }
  const img = fighterEl(i)?.querySelector('img'); if(img) img.src = fighterArt(p.f);
  p.hype = Math.min(100, p.hype + 35);   // back like nothing happened, and hyped about it
  popFx(L('Back.', '戻ってきた。')); log(ghostLine('back', fname(p.f), state.lang === 'ja')); updateUi();
  return false;
}

function playerTurn(){
  if(!V) return;
  V.turn = 0; V.busy = false;
  if(ghostTurn(0)) return;
  const p = V.p[0];
  const acts = p.f.moves.map((m, k) => ({label: L(m.name, m.ja) + (m.kind === 'heal' ? ` (${p.heals})` : ''), disabled: m.kind === 'heal' && p.heals <= 0,
    onClick: () => { if(V.busy) return; sendMove({k}); act(0, m); }}));
  acts.push({label: `📞 ${isRed(p.f) ? L('Wingman', 'ウィングマン') : L('Support', 'サポート')} (${p.supports})`, disabled: p.supports <= 0, onClick: () => { if(V.busy) return; sendMove({k: 'sup'}); callSupport(0); }});
  acts.push({label: `★ ${L(p.f.big.name, p.f.big.ja)}`, className: 'primary wide' + (p.hype >= 100 ? ' ready' : ''), disabled: p.hype < 100, onClick: () => { if(V.busy) return; sendMove({k: 'big'}); act(0, p.f.big); }});
  setActions(acts);
}

function act(i, m){
  if(!V || V.busy) return;
  V.busy = true; setActions([]);
  const me = V.p[i], them = V.p[1 - i];
  const side = i === 0 ? 'amy' : 'enemy', otherSide = i === 0 ? 'enemy' : 'amy';
  const name = L(m.name, m.ja);
  const hit = (power, big = false) => {
    let dmg = Math.round((power + rand(-2, 3)) * me.dmg);
    if(V.doubleNext){ dmg *= 2; V.doubleNext = false; }
    if(them.guard){ dmg = Math.round(dmg / 2); them.guard = false; }
    if(them.ghost){ dmg = Math.round(dmg / 2); setTimeout(() => popFx(L(...GHOST_LINES.hitGhost)), 380); }
    them.hp = Math.max(0, them.hp - dmg);
    me.hype = big ? 0 : Math.min(100, me.hype + 20 * me.hypeK);
    them.hype = Math.min(100, them.hype + 12 * them.hypeK);
    pose(1 - i, 'hurt', 650);
    popFx(`${name} −${dmg}`); screenShake();
    log(L(`${fname(me.f)} used ${m.name}! ${fname(them.f)} takes ${dmg}.`, `${fname(me.f)}の${m.ja || m.name}！ ${fname(them.f)}に${dmg}ダメージ。`));
    updateUi();
  };
  if(m.kind === 'big'){
    playBigMove({who: me.f.id, side: i === 0 ? 'player' : 'enemy', moveName: name, characterName: fname(me.f), subtitle: L('Big Move', '必殺技')}, () => {
      pose(i, 'Girl, Stand Up!', 1100);
      stage3d.special(side, m.name);
      setTimeout(() => { hit(m.power, true); stage3d.hit(otherSide); after(i); }, 450);
    });
    return;
  }
  if(m.kind === 'attack'){ pose(i, m.name, 900); stage3d.attack(side, m.name); setTimeout(() => { hit(m.power); after(i); }, 260); return; }
  if(m.kind === 'guard'){ stage3d.guard(side, m.name); me.guard = true; me.hype = Math.min(100, me.hype + 15); popFx(name); log(L(`${fname(me.f)} uses ${m.name}. The next hit is halved.`, `${fname(me.f)}の${m.ja}。次のダメージ半減。`)); updateUi(); after(i); return; }
  if(m.kind === 'heal'){ stage3d.guard(side, m.name); me.hp = Math.min(me.max, me.hp + m.power); me.heals--; me.hype = Math.min(100, me.hype + 10); popFx(`${name} +${m.power}`); log(L(`${fname(me.f)} uses ${m.name} and recovers ${m.power}.`, `${fname(me.f)}の${m.ja}。${m.power}回復。`)); updateUi(); after(i); return; }
}

// Online, each player sees themself as p[0]. 'Canonical' sides are fixed for both screens
// (host = 0, guest = 1), so every roll that picks a side means the same person on both.
const canon = i => (V && V.online && !V.online.host) ? 1 - i : i;

function after(i){
  if(!V) return;
  const loser = V.p.findIndex(p => p.hp <= 0);
  if(loser >= 0) return setTimeout(() => finish(1 - loser), 700);
  V.n++;   // turn counter, identical on both screens online
  const c = canon(i);
  if(c === 1) V.round++;
  const next = () => (i === 0 ? setTimeout(V.online ? remoteTurn : cpuTurn, 900) : setTimeout(playerTurn, 500));
  if(V.events && !V.p.some(p => p.ghost) && R() < .1){ const j = canon(R() < .5 ? 0 : 1); if(V.p[j].hp > 0){ setTimeout(() => { if(V){ ghostAway(j); setTimeout(next, 1000); } }, 600); return; } }
  if(V.events && c === 1 && R() < .45) setTimeout(() => lifeEvent(next), 650);   // something happens most rounds
  else next();
}

function cpuTurn(){
  if(!V) return;
  V.turn = 1; V.busy = false;
  if(ghostTurn(1)) return;
  const me = V.p[1];
  let m;
  if(me.supports > 0 && me.hp < me.max * .6 && Math.random() < .35) return callSupport(1);
  if(me.hype >= 100) m = me.f.big;
  else {
    const heal = me.f.moves.find(x => x.kind === 'heal'), guard = me.f.moves.find(x => x.kind === 'guard');
    const attacks = me.f.moves.filter(x => x.kind === 'attack');
    const smart = V.lv.smart, foe = V.p[0];
    const strongest = attacks.reduce((a, b) => b.power > a.power ? b : a, attacks[0]);
    if(smart >= 1 && heal && me.heals > 0 && me.hp < me.max * .4 && Math.random() < (smart >= 2 ? .85 : .5)) m = heal;
    else if(smart >= 2 && guard && foe.hype >= 100 && Math.random() < .7) m = guard;   // sees your big move coming
    else if(smart >= 1 && guard && Math.random() < .12) m = guard;
    else if(smart >= 3 || (smart >= 2 && Math.random() < .5)) m = strongest;
    else m = attacks[rand(0, attacks.length - 1)];
  }
  act(1, m);
}

// ---------------- life happens (random events) ----------------
// Real-life interruptions that land like phone notifications. No labels, just mess.
const EVENTS = [
  {app: ['LoveLoop', 'LoveLoop'], hl:['NOTIFICATION FLOOD!','通知の洪水！'], tone:'bad', icon: '💘', t: ['47 new likes. Nobody asked. Everyone takes 8.', '「いいね」47件。誰も頼んでない。全員に8ダメージ。'], fx: v => v.p.forEach(p => p.hp = Math.max(1, p.hp - 8))},
  {app: ['Group Chat', 'グループトーク'], hl:['THE GROUP CHAT PULLED UP!','グルチャ参戦！'], tone:'good', icon: '💬', t: ['The group chat is SCREAMING for {X}. +40 Hype.', 'グルチャが{X}を全力応援。ハイプ+40。'], fx: (v, x) => { x.hype = Math.min(100, x.hype + 40); }},
  {app: ['Unknown Number', '不明な番号'], hl:['THE EX TEXTED!','元恋人から連絡！'], tone:'bad', icon: '📵', t: ['“hey stranger” — {X}’s ex. Guard broken, −10 HP.', '「久しぶり」— {X}の元恋人。ガード解除、HP−10。'], fx: (v, x) => { x.guard = false; x.hp = Math.max(1, x.hp - 10); }},
  {app: ['Astrology App', '星占いアプリ'], hl:['MERCURY RETROGRADE!','水星逆行！'], tone:'wild', icon: '🪐', t: ['Mercury is in retrograde. Hype meters swap.', '水星逆行中。ハイプゲージが入れ替わる。'], fx: v => { const h = v.p[0].hype; v.p[0].hype = v.p[1].hype; v.p[1].hype = h; }},
  {app: ['Uber Eats', 'Uber Eats'], hl:['FOOD’S HERE!','ごはん到着！'], tone:'good', icon: '🍰', t: ['Dessert arrived for both of you somehow. Everyone heals 12.', 'なぜか二人分のデザートが届いた。全員12回復。'], fx: v => v.p.forEach(p => p.hp = Math.min(p.max, p.hp + 12))},
  {app: ['For You', 'おすすめ'], hl:['GOING VIRAL!','バズった！'], tone:'wild', icon: '📈', t: ['This fight is going viral. The next hit deals double.', 'この試合がバズってる。次の一撃は2倍。'], fx: v => { v.doubleNext = true; }},
  {app: ['Messages', 'メッセージ'], hl:['LEFT ON READ!','既読スルー！'], tone:'wild', icon: '👀', t: ['{X} got left on read. −25 Hype.', '{X}は既読スルーされた。ハイプ−25。'], fx: (v, x) => { x.hype = Math.max(0, x.hype - 25); }},
  {app: ['The Waiter', '店員'], hl:['THE CHECK!','お会計！'], tone:'bad', icon: '🧾', t: ['The check lands in front of {X}. −12 HP.', '伝票が{X}の前に置かれた。HP−12。'], fx: (v, x) => { x.hp = Math.max(1, x.hp - 12); }},
  {app: ['Mom', 'ママ'], hl:['MOM’S CALLING!','ママから着信！'], tone:'wild', icon: '📞', t: ['Mom is calling. Both of you instinctively behave. Guards up.', 'ママから着信。二人とも反射的にいい子に。ガード態勢。'], fx: v => v.p.forEach(p => p.guard = true)},
  {app: ['Instagram', 'Instagram'], hl:['EXPOSED!','バレた！'], tone:'wild', icon: '💔', t: ['{X}’s situationship just soft-launched someone else. Somehow freeing: +20 HP, +20 Hype.', '{X}の曖昧な相手が別の人をほのめかし投稿。なぜか解放感：HP+20、ハイプ+20。'], fx: (v, x) => { x.hp = Math.min(x.max, x.hp + 20); x.hype = Math.min(100, x.hype + 20); }},
  {app: ['Spotify', 'Spotify'], hl:['THE BREAKUP SONG!','失恋ソング！'], tone:'wild', icon: '🎵', t: ['Shuffle plays {X}’s breakup song. −15 Hype, but +10 HP from the cry.', 'シャッフルで{X}の失恋ソング。ハイプ−15、でも泣いてHP+10。'], fx: (v, x) => { x.hype = Math.max(0, x.hype - 15); x.hp = Math.min(x.max, x.hp + 10); }},
  {app: ['Therapist', 'セラピスト'], hl:['THERAPY VOICE NOTE!','セラピーのボイスメモ！'], tone:'good', icon: '🛋️', t: ['A voice note: “What would you tell a friend?” {X} gains clarity. +30 Hype.', 'ボイスメモ：「友だちならなんて言う？」{X}に気づき。ハイプ+30。'], fx: (v, x) => { x.hype = Math.min(100, x.hype + 30); }},
  {app: ['Landlord', '大家'], hl:['RENT IS DUE!','家賃の期限！'], tone:'bad', icon: '🏠', t: ['Rent is due. Everyone loses 6 HP and their composure.', '家賃の期限。全員HP−6、平常心も失う。'], fx: v => v.p.forEach(p => { p.hp = Math.max(1, p.hp - 6); p.guard = false; })}
];
function lifeEvent(done){
  if(!V) return;
  const e = EVENTS[rand(0, EVENTS.length - 1)], x = V.p[canon(rand(0, 1))];
  e.fx(V, x);
  const text = L(...e.t).replace('{X}', fname(x.f));
  log(text); updateUi();
  showLifeNotification({icon: e.icon, app: L(...e.app), text, hl: L(...e.hl), tone: e.tone}, () => { const loser = V && V.p.findIndex(p => p.hp <= 0); if(V && loser >= 0) finish(1 - loser); else done(); });
}

// ---------------- result ----------------
function finish(w){
  if(!V || V.over) return;
  V.over = true;
  if(V.online) return finishOnline(w);
  const win = V.p[w], lose = V.p[1 - w];
  stage3d.defeat(w === 0 ? 'enemy' : 'amy');
  pose(w, 'victory', 0);
  setActions([]);
  const ids = [V.p[0].f.id, V.p[1].f.id], events = V.events;
  setTimeout(() => {
    const host = document.getElementById('fxLayer');
    const r = document.createElement('div'); r.className = 'vs-result';
    r.innerHTML = `<div class="vs-result-card"><small>${w === 0 ? L('YOU WIN', 'あなたの勝ち') : L('CPU WINS', 'CPUの勝ち')}</small>
      <h2>${fname(win.f)} ${L('WINS!', 'の勝利！')}</h2><p>${fname(lose.f)} ${L('has been swiped left.', 'は左スワイプされた。')}</p><div class="menu-grid"></div></div>`;
    host.append(r);
    const g = r.querySelector('.menu-grid');
    const go = fn => () => { r.remove(); fn(); };
    const cpu = V.cpu;
    // Play again (same two) or a new match (keep your fighter, random new opponent)
    g.append(button(L('Rematch', '再戦'), go(() => startVersus(ids[0], ids[1], events, cpu)), 'primary'));
    g.append(button(L('New Match', '新しい対戦'), go(() => {
      const pool = VERSUS_ROSTER.filter(f => isUnlocked(f) && f.id !== ids[0] && f.id !== ids[1]);
      const next = (pool[rand(0, pool.length - 1)] || ROSTER_BY_ID[ids[1]]).id;
      V = null; disposeStage3D(); startVersus(ids[0], next, events, cpu);
    })));
    g.append(button(L('Change Fighters', 'キャラ変更'), go(() => { V = null; disposeStage3D(); sel.p2 = null; showVersus(); })));
    g.append(button(L('Title', 'タイトル'), go(() => { V = null; disposeStage3D(); backToTitle(); })));
  }, 1400);
}

// ---------------- online PvP ----------------
// One live connection (O) per opponent; it survives rematches and ends when either of you
// leaves. Each player sees themself as P1. The host's moves carry the true state of the fight
// (HP, hype, ghosts, dice position); the guest adopts it, so the screens can't drift apart.
let O = null;

async function openFindMatch(fighterId){
  const host = document.getElementById('fxLayer');
  host.querySelector('.pvp-search')?.remove();
  const ov = document.createElement('div');
  ov.className = 'pvp-search';
  ov.innerHTML = `<div class="pvp-search-card" role="dialog" aria-label="${L('Finding a match', 'マッチング中')}">
    <div class="pvp-radar" aria-hidden="true"><i></i><i></i><span>🌐</span></div>
    <h2>${L('Finding someone to fight…', '対戦相手を探しています…')}</h2>
    <p class="pvp-status" aria-live="polite"></p><p class="pvp-time">0:00</p>
    <p class="pvp-hint" hidden></p>
    <div class="menu-grid"></div></div>`;
  host.append(ov);
  const status = ov.querySelector('.pvp-status'), timeEl = ov.querySelector('.pvp-time'), hint = ov.querySelector('.pvp-hint'), btns = ov.querySelector('.menu-grid');
  const STATUS = {lobby: L('Joining the lobby…', 'ロビーに接続中…'), searching: L(`Fighting as ${fname(ROSTER_BY_ID[fighterId])}. Waiting for another player…`, `${fname(ROSTER_BY_ID[fighterId])}で参戦。相手を待っています…`), connecting: L('Found someone! Connecting…', '相手が見つかった！接続中…')};
  const t0 = Date.now();
  let cpuOffered = false;
  const tick = setInterval(() => {
    const e = Math.floor((Date.now() - t0) / 1000);
    timeEl.textContent = `${Math.floor(e / 60)}:${String(e % 60).padStart(2, '0')}`;
    if(e >= 45 && !cpuOffered){
      cpuOffered = true; hint.hidden = false;
      hint.textContent = L('Nobody else may be searching right now. Keep waiting, or fight the CPU.', '今は他に探している人がいないかも。待つか、CPUと戦う？');
      btns.prepend(button(L('Fight the CPU instead', 'CPUと戦う'), () => { cancelSearch(); close(); }, ''));
    }
  }, 1000);
  const close = () => { clearInterval(tick); ov.remove(); };
  btns.append(button(L('Cancel', 'キャンセル'), () => { cancelSearch(); close(); }, 'primary'));
  try{ AudioManager.playSfx('click'); }catch(e){}

  const id = await myId();
  const myTag = `${L(ROSTER_BY_ID[fighterId].name, ROSTER_BY_ID[fighterId].ja)} · #${id.slice(0, 4).toUpperCase()}`;
  findMatch({fighter: fighterId, tag: myTag,
    onStatus: st => { status.textContent = STATUS[st] || ''; },
    onMatch: m => { status.textContent = L('Connected! Setting up the fight…', '接続完了！試合を準備中…'); beginOnline(m, fighterId, myTag, close); },
    onFail: () => {
      status.textContent = L('Couldn’t reach the matchmaking network. Check your connection and try again.', 'マッチングに接続できませんでした。接続を確認してもう一度。');
      btns.prepend(button(L('Try again', 'もう一度'), () => { close(); openFindMatch(fighterId); }, ''));
    }});
}

function beginOnline({room, peer, host, them}, myFighter, myTag, closeSearch){
  leaveOnline();
  const theirTag = them?.tag || L('Player', 'プレイヤー');
  O = {room, peer, host, myFighter, theirFighter: ROSTER_BY_ID[them?.fighter] ? them.fighter : 'amy', myTag, theirTag,
    events: sel.events, queue: [], rematch: {me: false, them: false}, left: false, started: false, closeSearch};
  const [sendStart, onStart] = room.makeAction('start');
  const [sendMv, onMv] = room.makeAction('move');
  const [sendRe, onRe] = room.makeAction('rematch');
  Object.assign(O, {sendStart, sendMv, sendRe});
  onMv((d, from) => { if(!O || from !== O.peer || !d) return; O.queue.push(d); pump(); });
  onStart((d, from) => {
    if(!O || from !== O.peer || !d) return;
    if(d.ready){ if(O.host && !O.started) hostStart(); return; }
    if(!O.host) launch(d);
  });
  onRe((d, from) => {
    if(!O || from !== O.peer) return;
    O.rematch.them = !!d?.want;
    if(O.rematch.them) chatNote(L(`${O.theirTag} wants a rematch.`, `${O.theirTag}が再戦を希望。`));
    updateRematchUi();
    if(O.host && O.rematch.me && O.rematch.them) hostStart();
  });
  room.onPeerLeave(id => { if(O && id === O.peer) opponentLeft(); });
  mountChat({room, peer, myTag, theirTag, onBlock: () => {
    blockPeer(peer); leaveOnline(); V = null; disposeStage3D(); document.getElementById('fxLayer').querySelector('.vs-result')?.remove();
    showVersus();
  }});
  // The guest says it's ready (repeating until the setup arrives); the host then deals the match.
  if(!host){
    let tries = 0;
    const ping = () => { if(!O || O.started || tries++ > 12) return; sendStart({ready: true}, peer); setTimeout(ping, 1500); };
    ping();
    setTimeout(() => { if(O && !O.started){ closeSearch?.(); leaveOnline(); showVersus(); } }, 22000);
  }
}

function hostStart(){
  if(!O) return;
  const d = {seed: (Math.random() * 2 ** 31) | 0, events: O.events, hostFighter: O.myFighter, guestFighter: O.theirFighter};
  O.sendStart(d, O.peer);
  launch(d);
}

function launch(d){
  if(!O) return;
  O.started = true; O.queue = []; O.rematch = {me: false, them: false};
  O.closeSearch?.(); O.closeSearch = null;
  document.getElementById('fxLayer').querySelector('.vs-result')?.remove();
  const mine = O.host ? d.hostFighter : d.guestFighter, theirs = O.host ? d.guestFighter : d.hostFighter;
  O.theirFighter = theirs;
  V = null; disposeStage3D();
  startVersus(mine, theirs, d.events !== false, 1, {host: O.host, seed: d.seed, theirTag: O.theirTag});
}

// your move goes out with the state of the fight as you saw it when you made it
function sendMove(x){
  if(!V?.online || !O) return;
  O.sendMv({...x, n: V.n, s: snap()}, O.peer);
}
function snap(){
  const order = O.host ? [0, 1] : [1, 0];   // canonical: host first
  return {r: rng.s, d: V.doubleNext ? 1 : 0, p: order.map(i => { const p = V.p[i]; return [p.hp, Math.round(p.hype * 100) / 100, p.guard ? 1 : 0, p.heals, p.supports, p.ghost || 0]; })};
}
function applySnap(s){
  const mine = JSON.stringify(snap());
  if(mine === JSON.stringify(s)) return;
  window.__pvpDesyncs = (window.__pvpDesyncs || 0) + 1;   // shouldn't happen; the host's copy wins
  rng.s = s.r; V.doubleNext = !!s.d;
  [1, 0].forEach((i, k) => {
    const p = V.p[i], a = s.p[k];
    const wasGhost = !!p.ghost;
    [p.hp, p.hype] = [a[0], a[1]]; p.guard = !!a[2]; p.heals = a[3]; p.supports = a[4]; p.ghost = a[5] || 0;
    if(wasGhost !== !!p.ghost){ const img = fighterEl(i)?.querySelector('img'); if(img) img.src = p.ghost ? GHOST_ART : fighterArt(p.f); }
  });
  updateUi();
}

// The other person's turn: wait for their move (or skip if they're ghosted, same as on their screen)
function remoteTurn(){
  if(!V || !O) return;
  V.turn = 1; V.busy = false;
  if(ghostTurn(1)) return;
  setActions([]);
  log(L(`${O.theirTag} is choosing…`, `${O.theirTag}が考え中…`));
  clearTimeout(O.wait);
  O.wait = setTimeout(() => {
    if(!V || !O || V.turn !== 1 || V.busy || V.over) return;
    log(L(`Still waiting on ${O.theirTag}…`, `${O.theirTag}を待っています…`));
    setActions([{label: L('Leave match', '試合を抜ける'), onClick: () => { leaveOnline(); V = null; disposeStage3D(); showVersus(); }}]);
  }, 60000);
  pump();
}
function pump(){
  if(!V || !O || V.over || V.turn !== 1 || V.busy) return;
  O.queue = O.queue.filter(d => d.n >= V.n);
  const k = O.queue.findIndex(d => d.n === V.n);
  if(k < 0) return;
  const [d] = O.queue.splice(k, 1);
  clearTimeout(O.wait);
  if(!O.host && d.s) applySnap(d.s);
  const p = V.p[1];
  if(d.k === 'sup') callSupport(1);
  else if(d.k === 'big') act(1, p.f.big);
  else if(p.f.moves[d.k]) act(1, p.f.moves[d.k]);
}

function finishOnline(w, forfeit = false){
  clearTimeout(O?.wait);
  const win = V.p[w], lose = V.p[1 - w];
  if(!forfeit){ stage3d.defeat(w === 0 ? 'enemy' : 'amy'); pose(w, 'victory', 0); }
  setActions([]);
  setTimeout(() => {
    const host = document.getElementById('fxLayer');
    host.querySelector('.vs-result')?.remove();
    const r = document.createElement('div'); r.className = 'vs-result';
    r.innerHTML = `<div class="vs-result-card"><small>${w === 0 ? L('YOU WIN', 'あなたの勝ち') : L('YOU LOSE', 'あなたの負け')}</small>
      <h2>${fname(win.f)} ${L('WINS!', 'の勝利！')}</h2>
      <p>${forfeit ? L(`${O?.theirTag || 'They'} left the match. Win by forfeit.`, `${O?.theirTag || '相手'}が退出。不戦勝。`) : `${fname(lose.f)} ${L('has been swiped left.', 'は左スワイプされた。')}`}</p>
      <p class="vs-rematch-note" aria-live="polite"></p><div class="menu-grid"></div></div>`;
    host.append(r);
    const g = r.querySelector('.menu-grid');
    const out = fn => () => { r.remove(); const f = O?.myFighter; leaveOnline(); V = null; disposeStage3D(); fn(f); };
    const re = button(L('Rematch', '再戦'), () => {
      if(!O || O.left) return;
      O.rematch.me = !O.rematch.me;
      O.sendRe({want: O.rematch.me}, O.peer);
      updateRematchUi();
      if(O.host && O.rematch.me && O.rematch.them) hostStart();
    }, 'primary vs-rematch');
    g.append(re);
    g.append(button(L('Find New Match', '新しい相手を探す'), out(f => openFindMatch(f || sel.p1))));
    g.append(button(L('Change Fighter', 'キャラ変更'), out(() => { sel.p2 = null; showVersus(); })));
    g.append(button(L('Title', 'タイトル'), out(() => backToTitle())));
    updateRematchUi();
  }, forfeit ? 300 : 1400);
}
function updateRematchUi(){
  const b = document.querySelector('.vs-result .vs-rematch'), note = document.querySelector('.vs-result .vs-rematch-note');
  if(!b || !O) return;
  if(O.left){ b.disabled = true; b.textContent = L('Rematch', '再戦'); note.textContent = L(`${O.theirTag} left.`, `${O.theirTag}は退出しました。`); return; }
  b.textContent = O.rematch.me ? L('Rematch requested ✓ (tap to cancel)', '再戦リクエスト済み ✓（取消）') : O.rematch.them ? L('Rematch? They’re in!', '再戦する？相手はOK！') : L('Rematch', '再戦');
  b.classList.toggle('ready', O.rematch.them && !O.rematch.me);
  note.textContent = O.rematch.me && !O.rematch.them ? L(`Waiting for ${O.theirTag}…`, `${O.theirTag}を待っています…`) : O.rematch.them && !O.rematch.me ? L(`${O.theirTag} wants a rematch.`, `${O.theirTag}が再戦を希望。`) : '';
}

function opponentLeft(){
  if(!O || O.left) return;
  O.left = true;
  chatNote(L(`${O.theirTag} left.`, `${O.theirTag}が退出しました。`));
  if(V && V.online && !V.over){ V.over = true; finishOnline(0, true); }
  else updateRematchUi();
}

function leaveOnline(){
  if(!O) return;
  clearTimeout(O.wait);
  try{ O.room.leave(); }catch(e){}
  unmountChat();
  O = null; rng = null;
}
// debug readout for testing online sync (harmless in normal play)
window.__pvp = () => ({n: V?.n, turn: V?.turn, busy: V?.busy, over: V?.over, q: O?.queue.map(d => d.n), hp: V?.p.map(p => p.hp), ghost: V?.p.map(p => p.ghost || 0), rng: rng?.s});
