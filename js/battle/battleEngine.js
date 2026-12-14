import {state,clamp,autosave} from '../state.js';
import {tuningFor} from '../../data/battleTuning.js';
import {markRomance} from '../profile.js';
import {callName} from '../../data/callNames.js';
import {tx} from '../localization.js';
import {clearStage,setActions,renderHud,showMap,showMessage} from '../screens.js';
import {setBackground,imageWithFallback,Asset} from '../assets.js';
import {RED_FLAGS,STORY_ORDER,GIRL_RED_FLAGS,GHOST_PRONE} from '../../data/redFlags.js';
import {GREEN_FLAGS} from '../../data/greenFlags.js';
import {syncAmyHp,enemyBarCount,hpForBars,renderHealthBar,isLowHp} from './healthBars.js';
import {moveCallout,popFx,playVsIntro,playSpecialCutin,screenShake,getCutinPath,showLifeNotification,playMoveFx,enemyVfxPath,moveColor} from './vfx.js';
import {supportMenu,useSupport} from './supports.js';
import {playBossCutscene} from '../scenes/bossScenes.js';
import {playBossTalk, hasBossTalk, nextBossTaunt} from '../scenes/bossTalk.js';
import {hasPreBattleScene,playPreBattleScene,hasPostDefeatScene,playPostDefeatScene} from '../scenes/redFlagScenes.js';
import {playGoddessRise} from './goddessRise.js';
import {AudioManager} from '../audioManager.js';
import {mountStage3D,stage3d,preloadFighters,showDizzy} from './stage3d.js';
import {playBigMove, resetBigMoveMemory} from './bigMove.js';
import {renderedArt, renderedPoseFor, hasRenderedPoses} from '../../data/renderedSprites.js';
import {playToxicGameOver} from '../scenes/toxicGameOver.js';
import {markFought, markGreenForm, markCleared, markBeaten} from '../profile.js';
import {BESTIE_ENDINGS, playBestieEnding} from '../scenes/bestieEndings.js';
import {hasDateEnding, playDateEnding} from '../scenes/dateEndings.js';
import {artId, talkArt} from '../../data/artAlias.js';
import {playStoryEnding} from '../scenes/storyEnding.js';
import {heightCm, drawnHeightCm} from '../../data/characterHeights.js';
import {GHOST_ART, ghostLine, GHOST_LINES} from './ghosting.js';
import {eyeStrip} from '../../data/eyeStrips.js';
import {applyPrep} from '../prep.js';
import {getLocationBg, getDaypartFromClock} from '../../data/locations.js';

let onMapHandlers = {};

// Portrait art and battle art serve different UI roles. Several red flags already
// have dedicated standing/full-body combat sprites in the repository; route those
// here instead of stretching their profile headshots into the fighter slot.
const VERIFIED_BATTLE_SPRITES = Object.freeze({
  // Cleaned full-body sprites: transparent, one scale, feet on the same floor line (assets/sprites/clean/battle)
  algorithm: ['assets/sprites/clean/battle/algorithm.png'],
  blake_disruptor: ['assets/sprites/clean/battle/blake_disruptor.png'],
  body_bag: ['assets/sprites/clean/battle/body_bag.png'],
  broke_dreamer: ['assets/sprites/clean/battle/broke_dreamer.png'],
  camila_reyes: ['assets/sprites/clean/battle/camila_reyes.png'],
  coworker: ['assets/sprites/clean/battle/coworker.png'],
  dark_humor: ['assets/sprites/clean/battle/dark_humor.png'],
  demon: ['assets/sprites/clean/battle/demon.png'],
  house_date: ['assets/sprites/clean/battle/house_date.png'],
  ivy_mercer: ['assets/sprites/clean/battle/ivy_mercer.png'],
  julian_softboi_savior: ['assets/sprites/clean/battle/julian_softboi_savior.png'],
  love_bomber: ['assets/sprites/clean/battle/love_bomber.png'],
  lucien_reservation_mirage: ['assets/sprites/clean/battle/lucien_reservation_mirage.png'],
  millionaire: ['assets/sprites/clean/battle/millionaire.png'],
  nico_boundary_pusher: ['assets/sprites/clean/battle/roman_industry_mystery.png'],   // Nico's drawings are filed under Roman's name (data/artAlias.js)
  normal_fake: ['assets/sprites/clean/battle/normal_fake.png'],
  old_young: ['assets/sprites/clean/battle/old_young.png'],
  pattern: ['assets/sprites/clean/battle/pattern.png'],
  preference: ['assets/sprites/clean/battle/preference.png'],
  roman_industry_mystery: ['assets/sprites/clean/battle/roman_industry_mystery.png'],
  simone_brooks: ['assets/sprites/clean/battle/simone_brooks.png'],
  two_am: ['assets/sprites/clean/battle/two_am.png'],
});

function enemyPortrait(enemy){
  return enemy?.portrait || enemy?.sprite;
}

// Last resort when every drawing of a fighter fails to load (new art not uploaded yet, a bad
// path, a flaky connection): a plain silhouette, so the fight never shows an empty spot.
const SILHOUETTE = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="1000" viewBox="0 0 400 1000"><g fill="#2a1630" stroke="#ff7cc7" stroke-width="6" stroke-opacity=".55"><circle cx="200" cy="130" r="78"/><path d="M110 240h180c30 0 52 24 52 54v250c0 18-14 32-32 32h-14l-12 400h-70l-14-330-14 330h-70l-12-400h-14c-18 0-32-14-32-32V294c0-30 22-54 52-54z"/></g></svg>`);
function enemyBattleSprite(enemy){
  const id = enemy?.id;
  const main = enemy && GREEN_FLAGS[id] ? [`assets/sprites/clean/fullbody/${id}.png`, ...(enemy.sprite||[])]
    : enemy?.battleSprite || VERIFIED_BATTLE_SPRITES[id] || enemy?.sprite;
  const rendered = renderedArt(id, 'stance');   // a rendered set only when approved or previewed (?sprites=)
  const list = [rendered, ...(Array.isArray(main) ? main : [main])].filter(Boolean);
  return [...new Set([...list, `assets/sprites/clean/battle/previous/${artId(id, 'battle')}.png`, `assets/sprites/clean/fullbody/${id}.png`, SILHOUETTE])];
}

// Attack pose sprites — shown briefly when enemy attacks
const ATTACK_SPRITES = {
  love_bomber: 'assets/sprites/clean/battle/love_bomber_attack.png',
  nico_boundary_pusher: 'assets/sprites/clean/battle/nico_boundary_pusher_attack.webp',   // Amber's attack pose
  algorithm: 'assets/cutins/bosses/clean/algorithm_neon_rogue_with_digital_heart_attack.webp',
  pattern: 'assets/cutins/bosses/clean/pattern_shadowed_heart_of_chains_and_fire.webp'
};

function swapEnemyAttackPose(enemyId, duration=800, move=null){
  const el = document.getElementById('enemyFighter');
  if(!el) return;
  const b = state.battle;
  const attackSprite = (hasRenderedPoses(enemyId) && move && renderedPoseFor(enemyId, move.name, b && b.enemy)) || ATTACK_SPRITES[enemyId];
  if(!attackSprite) return;
  const original = el.innerHTML;
  const name = el.querySelector('img')?.alt || 'Enemy';
  el.innerHTML = '';
  el.append(imageWithFallback(attackSprite, name + ' Attack'));
  setTimeout(()=>{
    if(!state.battle) return;
    el.innerHTML = original;
  }, duration);
}

export function configureBattleRoutes(handlers){ onMapHandlers = handlers || {}; }

export function nextRedFlagId(){
  const order = getStoryOrder();
  return order.find(id => !state.defeated.has(id)) || 'normal_fake';
}

function getStoryOrder(){
  const order = STORY_ORDER.slice();
  if(state.preference === 'guys_and_girls'){
    order.splice(Math.max(3, order.indexOf('coworker')+1), 0, ...GIRL_RED_FLAGS);
  }
  return [...new Set(order)];
}

export function startNextBattle(){ startBattle(nextRedFlagId()); }

export function startBattle(id){
  if(id === 'algorithm' || id === 'pattern') return playBossCutscene(id);
  if(hasPreBattleScene(id)) return playPreBattleScene(id, () => startBattleRaw(id));
  startBattleRaw(id);
}

const SERIOUS_FIGHTS = new Set(['body_bag', 'normal_fake', 'dark_humor']);

// ---- pacing: Amy's Finisher meter and the enemy's big-move warning (data/battleTuning.js) ----
// Every fight starts both meters empty (a retry is a new fight object, so it resets too).
function freshPacing(enemyId){
  const t = tuningFor(enemyId);
  return {finisher: 0, finisherSteps: t.finisherSteps, enemyCharge: 0, enemySteps: t.enemySteps, enemyPrimed: null, amyTurns: 0};
}
// one step per COMPLETED eligible turn (regular attack, Check Receipts, calling a friend); never from the finisher
function chargeFinisher(b){
  if(!b || b.goddess || (b.enemy && b.enemy.id === 'pattern')) return;   // Goddess / Pattern have their own rules
  b.amyTurns = (b.amyTurns || 0) + 1;
  const steps = b.finisherSteps || 3, before = b.finisher || 0;
  b.finisher = Math.min(steps, before + 1);
  updateBattleUi();
  if(b.finisher >= steps && before < steps) setTimeout(()=>{ if(state.battle === b) popFx(tx('✦ FINISHER READY ✦','✦ フィニッシャー準備完了 ✦')); }, 650);
}
const finisherReady = b => !!b && (b.finisher || 0) >= (b.finisherSteps || 3);
const pips = (n, of) => '◆'.repeat(Math.min(n, of)) + '◇'.repeat(Math.max(0, of - n));

export function startBattleRaw(id, {bgKey=null}={}){
  resetBigMoveMemory();
  markFought(id);   // Versus mode: anyone you've fought becomes playable
  const enemy = RED_FLAGS[id];
  if(!enemy) return;
  // Boss themes for the Algorithm and the Pattern. The serious battle track only for the genuinely
  // unsettling ones (True Crime Date, Evan, Derrick); every other fight gets fun music — the game doesn't
  // take itself seriously.
  if(id === 'algorithm') AudioManager.playSceneMusic('algorithm_boss');
  else if(id === 'pattern') AudioManager.playSceneMusic('pattern_boss');
  else AudioManager.playSceneMusic(SERIOUS_FIGHTS.has(enemy.base || id) ? 'battle_serious' : 'battle_fun');
  const hpSync = syncAmyHp() || {};
  state.delusion = 0;   // delusion is pressure inside one fight; it used to carry over and cause instant losses
  const enemyBars = enemyBarCount(enemy);
  const enemyMaxHp = hpForBars(enemyBars);
  const battle = {
    type:'redFlag', enemy, enemyBars, enemyMaxHp, enemyHp:enemyMaxHp, turn:'amy', patternClarity:0, bgKey,
    log: message => setBattleLog(message),
    ...freshPacing(id)
  };
  state.battle = battle;
  const prepLines = applyPrep(battle);   // what Amy's afternoon set up (friends, quiet time)
  if(hpSync.secondWind) prepLines.unshift(tx(`Second wind: Amy pulled herself up to ${state.amyHp}/${state.amyMaxHp} HP (fights never start below 40%).`,`セカンドウインド：エイミーはHP ${state.amyHp}/${state.amyMaxHp}まで持ち直した（戦闘開始時は最低40%）。`));
  else if(state.amyHp < state.amyMaxHp * .5) prepLines.unshift(tx(`⚠ Amy starts this fight at ${state.amyHp}/${state.amyMaxHp} HP. (Food heals; sleep restores half.)`,`⚠ エイミーはHP ${state.amyHp}/${state.amyMaxHp}でこの戦闘に入る。（食事で回復、睡眠で半分回復）`));
  const modelsLoading = preloadFighters(['amy', enemy.id, ...(enemy.id === 'pattern' ? ['goddess_amy'] : [])], state.outfit);
  playVsIntro({
    hold: modelsLoading,
    playerName:tx('Amy','エイミー'), enemyName:state.lang==='ja'?enemy.jaName:enemy.name,
    enemySub:state.lang==='ja'?enemy.jaClassName:enemy.className,
    playerImg:Asset.portraits.amy, playerArt: renderedArt('amy', 'cutin') || undefined,
    enemyImg:enemyPortrait(enemy),
    enemyArt:talkArt(enemy.id),
    enemyFlip: false,  // VS is top/bottom now: talk art already faces left, toward Amy's side
    playerStrip: eyeStrip('amy', 'vs'), enemyStrip: eyeStrip(enemy.id, 'vs'),
    enemyColor: (enemy.id==='algorithm'||enemy.id==='pattern') ? '#a14dff' : '#ff3f6c'
  }, ()=>{
    renderBattle();
    if(prepLines.length) setTimeout(()=>{ if(state.battle === battle){ setBattleLog(prepLines.join('  ·  ')); if(battle.delusionMult || battle.shield || battle.softenNextHit || battle.boostNext) popFx(tx('PREPARED','準備OK')); } }, 700);
  });
}

export function startGreenFlagBattle(id){
  const gf = GREEN_FLAGS[id]; if(!gf) return;
  markFought(id); if(gf.requires === 'bestieRoutes') markGreenForm(id);   // secret green-flag friends unlock their green-flag form
  // their own place, at the current time of day (renderBattle sets it; the old key lookup would
  // load the apartment for a location-only key like the Beachside Café and could land over it)
  clearStage(); if(!getLocationBg(gf.bg, getDaypartFromClock(state.clockMinutes))) setBackground(gf.bg || 'beach');
  const bars = gf.bars || 3;
  state.battle = {type:'greenFlag', enemy:gf, enemyBars:bars, enemyMaxHp:hpForBars(bars), enemyHp:hpForBars(bars), turn:'amy', log:setBattleLog, ...freshPacing(gf.id)};
  renderBattle({green:true});
  setBattleLog(tx(`${gf.name} appears. Amy’s usual moves suddenly feel extremely unserious.`,`${gf.jaName}が現れた。エイミーのいつもの技が急にすごく場違いに感じる。`));
}

function renderBattle({green=false}={}){
  const b = state.battle; if(!b) return;
  // venues (restaurant, bar...) are set below for the current time of day; the old key lookup
  // doesn't know them and would load the apartment a moment later, over the venue
  const bgK = b.bgKey || b.enemy.bg || 'battle';
  clearStage(); if(!getLocationBg(bgK, getDaypartFromClock(state.clockMinutes))) setBackground(bgK); state.screen = 'battle'; document.body.classList.add('in-battle');
  const name = state.lang==='ja'?(b.enemy.jaName||b.enemy.name):b.enemy.name;
  document.getElementById('screenLayer').innerHTML = `
    <div class="battle-layout">
      <div class="battle-bars"><div id="amyHpCard" class="hp-card"></div><div id="enemyHpCard" class="hp-card"></div></div>
      <div class="fighter-row">
        <div id="amyFighter" class="fighter"></div>
        <div id="enemyFighter" class="fighter"></div>
      </div>
      <div class="battle-actions">
        <div id="battleLog" class="battle-log"></div>
        <div id="battleButtons" class="battle-buttons"></div>
      </div>
    </div>`;
  document.getElementById('amyFighter').append(imageWithFallback(renderedArt('amy') ? [renderedArt('amy'), ...[].concat(Asset.sprites.amy.idle)] : Asset.sprites.amy.idle, 'Amy'));
  document.getElementById('enemyFighter').classList.add(b.type==='greenFlag'?'green':'villain');
  document.getElementById('enemyFighter').append(imageWithFallback(enemyBattleSprite(b.enemy), name));
  // 2.5D stage: the room becomes 3D and the fighters stand in it (flat battle stays as the fallback)
  // Use this fight's own background. (Reading what is on screen raced the image load,
  // so a fight could open in the previous room, e.g. The Pattern in The Algorithm's bedroom.)
  const bgKey = b.bgKey || b.enemy.bg || 'battle';
  // a plain location key (beach, park…) follows the time of day; named ones (beachSunset) don't
  const daypartBg = getLocationBg(bgKey, getDaypartFromClock(state.clockMinutes));
  if(daypartBg) document.getElementById('sceneBg').style.backgroundImage = `url('${daypartBg}')`;
  const bgUrl = daypartBg || (Asset.backgrounds[bgKey] || [])[0]
    || (getComputedStyle(document.getElementById('sceneBg')).backgroundImage.match(/url\(["']?(.*?)["']?\)/)||[])[1];
  if(bgUrl) mountStage3D({stage: document.getElementById('stage'), bgUrl, amyEl: document.getElementById('amyFighter'), enemyEl: document.getElementById('enemyFighter'), enemyColor: b.type==='greenFlag' ? '#4ee875' : '#ff4060', amyHeight: drawnHeightCm('amy')/100, enemyHeight: drawnHeightCm(b.enemy.id)/100, heavy: b.enemy.id==='pattern', amyId: 'amy', enemyId: b.enemy.id, amyOutfit: state.outfit});
  setBattleLog(green ? tx('Green flag encounter. This is not a trauma boss rush.','グリーンフラッグ遭遇。これはトラウマボスラッシュではない。') : tx(`${name} appeared.`,`${name}が現れた。`));
  updateBattleUi();
  green ? setGreenActions() : setAmyActions();
  renderHud();
}

// A friend's assist result stays pinned above the next lines (the enemy's reply) for a few seconds,
// so what Malik actually did isn't overwritten before anyone can read it.
function setBattleLog(msg){
  const log=document.getElementById('battleLog'); if(!log) return;
  const k = state.battle && state.battle.keepLog;
  if(k && Date.now() < k.until){
    log.replaceChildren();
    const kept=document.createElement('div'); kept.className='log-kept'; kept.textContent=k.text;
    const cur=document.createElement('div'); cur.textContent=msg;
    log.append(kept, cur);
  } else { if(state.battle) state.battle.keepLog=null; log.textContent = msg; }
}
function updateBattleUi(){
  const b = state.battle; if(!b) return;
  renderHealthBar(document.getElementById('amyHpCard'), {name:tx('Amy','エイミー'), hp:state.amyHp, maxHp:state.amyMaxHp, bars:state.amyBars});
  renderHealthBar(document.getElementById('enemyHpCard'), {name:state.lang==='ja'?(b.enemy.jaName||b.enemy.name):b.enemy.name, hp:b.enemyHp, maxHp:b.enemyMaxHp, bars:b.enemyBars});
  // nearly out (6 HP or less): stars swirl round the head and a sway (Amber, Dec 14). Not on a date: nobody is losing there.
  const fight = b.type !== 'greenFlag';
  showDizzy('amy', fight && isLowHp(state.amyHp));
  showDizzy('enemy', fight && isLowHp(b.enemyHp));
  const card = document.getElementById('amyHpCard');
  if(card){
    const d = Math.round(state.delusion||0);
    card.insertAdjacentHTML('beforeend', `<div class="delusion-meter${d>=70?' danger':''}" title="${tx('At 100, Amy talks herself into him and the fight is lost.','100になると、エイミーは自分を言いくるめてしまい負けになる。')}"><span>${tx('Delusion','妄想')}</span><div><i style="width:${Math.min(100,d)}%"></i></div><b>${d}</b></div>`);
    // Finisher meter (Versus Hype look): regular Amy, not Goddess / The Pattern
    if(!b.goddess && b.enemy.id !== 'pattern' && b.finisherSteps){
      const n = b.finisher || 0, of = b.finisherSteps, full = n >= of;
      card.insertAdjacentHTML('beforeend', `<div class="hype-meter finisher-meter${full ? ' full' : ''}" title="${tx('Fills one step per completed attack, Check Receipts or friend call. Girl, Stand Up! spends all of it.','攻撃・証拠確認・友だち呼び出しを1回終えるごとに1段階。「立ち上がれ！」で全部使う。')}"><span>${tx('Finisher','フィニッシャー')}</span><div><i style="width:${Math.round(n / of * 100)}%"></i></div><b>${full ? tx('READY ★','準備完了 ★') : `${pips(n, of)} ${n}/${of}`}</b></div>`);
    }
    // The Pattern: before Amy transforms, every attack helps her remember herself. Show it.
    if(b.enemy.id === 'pattern' && !b.patternTransformed){
      const c = Math.round(b.patternClarity || 0), hits = Math.round(c / PATTERN_STEP);
      card.insertAdjacentHTML('beforeend', `<div class="transform-meter" title="${tx('Each attack fills this. The last step only comes after The Pattern puts her down.','攻撃するたびに溜まる。最後の一歩は、パターンに倒されたあとにだけ来る。')}"><span>✨ ${tx('Remembering herself','自分を思い出す')}</span><div><i style="width:${c}%"></i></div><b>${hits}/8</b></div>`);
    }
  }
  // the enemy's big move builds up where Amy can see it
  const ecard = document.getElementById('enemyHpCard');
  const special = ecard && (b.enemy.moves || []).find(m => m.type === 'special' && !m.ghost);
  if(special && !(b.enemy.id === 'pattern' && !b.patternTransformed) && b.enemySteps){
    const n = b.enemyPrimed ? b.enemySteps : (b.enemyCharge || 0), primed = !!b.enemyPrimed;
    const nm = state.lang === 'ja' ? (special.jaName || special.name) : special.name;
    ecard.insertAdjacentHTML('beforeend', `<div class="hype-meter enemy-big${primed ? ' full warn' : ''}"><span>${primed ? '⚠' : ''} ${nm}</span><div><i style="width:${Math.round(n / b.enemySteps * 100)}%"></i></div><b>${primed ? tx('NEXT TURN','次のターン') : `${n}/${b.enemySteps}`}</b></div>`);
  }
  renderHud();
}

// Which button set is on screen, so a language switch can redraw it in place.
let actionsFn = null;
export function refreshBattleLanguage(){
  if(!state.battle) return;
  updateBattleUi();
  const box = document.getElementById('battleButtons');
  if(actionsFn && box && box.children.length) actionsFn();
  const amyName = document.querySelector('#amyFighter img'); if(amyName) amyName.alt = 'Amy';
}

function setAmyActions(){
  actionsFn = setAmyActions;
  const b = state.battle;
  // The 2AM Summoner is the mandatory Day 0 prologue — Amy cannot Block/Leave
  // her way out of it, since Sleep is gated on actually resolving this fight.
  const isMandatoryPrologue = b && b.enemy && b.enemy.id === 'two_am' && state.day === 0;
  const punch = 13+Math.floor(state.clarity/12), kick = 16+Math.floor(state.selfRespect/18), receipts = 14+state.redFlagData*3, stand = 28+Math.floor(state.selfRespect/8);
  const gc = Math.round(state.groupChat||0);
  const actions = [
    {label:tx('Boundary Slash','境界線スラッシュ'), sub:tx('18 dmg · steady','18ダメージ・安定'), onClick:()=>amyAttack({name:'Boundary Slash',damage:18,type:'normal'})},
    {label:tx('Phone Punch','スマホパンチ'), sub:tx(`${punch} dmg · grows with Clarity`,`${punch}ダメージ・クラリティで強化`), onClick:()=>amyAttack({name:'Phone Punch',damage:punch,type:'normal'})},
    {label:tx('Kick of Discernment','見極めキック'), sub:tx(`${kick} dmg · grows with Self-Respect`,`${kick}ダメージ・自尊心で強化`), onClick:()=>amyAttack({name:'Kick of Discernment',damage:kick,type:'normal'})},
    {label:tx('Check Receipts','証拠確認'), sub:tx(`${receipts} dmg · Delusion −15`,`${receipts}ダメージ・妄想−15`), onClick:()=>amyAttack({name:'Check Receipts',damage:receipts,type:'normal'})},
    b && b.enemy.id === 'pattern'
      ? {label:tx('Call Friend · No Signal','友だちを呼ぶ・圏外'), sub:tx('This one is hers alone','これは彼女ひとりの戦い'), disabled:true, onClick:()=>{}}   // this one is hers alone
      : {label:tx('Call Friend','友だちを呼ぶ'), sub:tx(`Costs 10 Group Chat (have ${gc})`,`グルチャ10消費（現在${gc}）`), onClick:setSupportActions},
    // Against The Pattern this only works once Amy has transformed — say so instead of promising damage
    (b && b.enemy.id === 'pattern' && !b.patternTransformed)
      ? {label:tx('Girl, Stand Up!','立ち上がれ！'), sub:tx(`Locked · she has to remember herself first (${Math.round((b.patternClarity||0)/PATTERN_STEP)}/8)`,`ロック中・まず自分を思い出す（${Math.round((b.patternClarity||0)/PATTERN_STEP)}/8）`), className:'primary', disabled:true, onClick:()=>{}}
      : finisherReady(b)
        ? {label:tx('★ Girl, Stand Up! · READY','★ 立ち上がれ！・準備完了'), sub:tx(`Finisher ${pips(b.finisherSteps, b.finisherSteps)} · ${stand} dmg · uses the whole meter`,`フィニッシャー ${pips(b.finisherSteps, b.finisherSteps)}・${stand}ダメージ・ゲージを全部使う`), className:'primary ready', onClick:()=>{ b.finisher = 0; amyAttack({name:'Girl, Stand Up!',damage:stand,type:'special'}); }}
        : {label:tx('🔒 Girl, Stand Up!','🔒 立ち上がれ！'), sub:tx(`Finisher ${pips(b ? b.finisher||0 : 0, b ? b.finisherSteps||3 : 3)} · ${(b ? b.finisherSteps||3 : 3) - (b ? b.finisher||0 : 0)} more turn${(b ? b.finisherSteps||3 : 3) - (b ? b.finisher||0 : 0) === 1 ? '' : 's'} of attacks, receipts or friends`,`フィニッシャー ${pips(b ? b.finisher||0 : 0, b ? b.finisherSteps||3 : 3)}・あと${(b ? b.finisherSteps||3 : 3) - (b ? b.finisher||0 : 0)}ターン（攻撃・証拠・友だち）`), className:'primary', disabled:true, onClick:()=>{}},
    ...(isMandatoryPrologue ? [] : [{label:tx('Block / Leave','ブロックして離れる'), sub:tx('End the date now · no win, no loss','今すぐ終わらせる・勝ちも負けもなし'), className:'danger wide', onClick:escapeBattle}])
  ];
  setActions(actions);
}

function setSupportActions(){
  actionsFn = setSupportActions;
  const low = state.groupChat < 10;
  if(low) setBattleLog(tx(`Group Chat Meter is ${Math.round(state.groupChat)}/100. Calling a friend needs 10.`,`グルチャゲージは${Math.round(state.groupChat)}/100。友だちを呼ぶには10必要。`));
  const actions = supportMenu().map(x=>({label:x.label, disabled:low, onClick:()=>{
    const b = state.battle; if(!b) return;
    // controls stay visible (disabled) so the fight never looks stalled while the friend is on screen
    setActions([{label:tx(`💬 ${x.name} is on it…`,`💬 ${x.name}が対応中…`), disabled:true, className:'wide'}]);
    useSupport(x.id, b, ok=>{
      if(!state.battle) return;
      if(ok === false) return setSupportActions();      // meter too low: stay on the menu
      chargeFinisher(b);                                // calling a friend is a full turn: it builds the Finisher meter
      updateBattleUi();
      if(b.enemyHp <= 0) return winBattle();           // a friend's hit can finish the fight
      afterAmyAction();
    });
  }}));
  actions.push({label:tx('Back','戻る'), onClick:setAmyActions, className:'wide'});
  setActions(actions);
}

// --- Amy's animation: each move shows its own pose, then she returns to her stance ---
const AMY_ART = 'assets/sprites/clean/amy/';
const AMY_POSES = {
  'Boundary Slash': AMY_ART+'amy_special_boundary_flag.png',
  'Phone Punch': AMY_ART+'amy_punch.png',
  'Kick of Discernment': AMY_ART+'amy_high_kick.png',
  'Check Receipts': AMY_ART+'amy_energy_blast.png',
  'Girl, Stand Up!': AMY_ART+'amy_ultimate_girl_stand_up.png',
  hurt: AMY_ART+'amy_hurt.png', victory: AMY_ART+'amy_victory.png', defeat: AMY_ART+'amy_defeat.png'
};
const GODDESS_ART = AMY_ART+'goddess_amy_v2.webp';            // Amber's new Goddess art (old goddess_amy.png kept)
const GODDESS_DEFEAT_ART = AMY_ART+'goddess_amy_defeat.webp';
let amyPoseTimer = 0;
const goddessArt = () => renderedArt('goddess_amy', 'stance') || GODDESS_ART;   // rendered set only if approved/previewed
function amyIdleArt(){ return state.battle && state.battle.goddess ? goddessArt() : (renderedArt('amy') || AMY_ART+'amy_idle.png'); }
function amyPose(key, ms=900){
  const img = document.querySelector('#amyFighter img'); if(!img) return;
  const goddess = state.battle && state.battle.goddess;
  const goddessPoses = goddess && hasRenderedPoses('goddess_amy');
  // Goddess Amy keeps her form (no pose set). Only defeat has Goddess art; her win used to swap in regular
  // Amy's victory pose, jeans and all (UAT Dec 12, The Pattern's last hit)
  if(goddess && !goddessPoses && key !== 'defeat') return;
  const url = goddessPoses ? renderedPoseFor('goddess_amy', key)
    : goddess && key === 'defeat' ? GODDESS_DEFEAT_ART : (renderedPoseFor('amy', key) || AMY_POSES[key]); if(!url) return;
  img.src = url;
  clearTimeout(amyPoseTimer);
  if(ms) amyPoseTimer = setTimeout(()=>{ const i=document.querySelector('#amyFighter img'); if(i) i.src = amyIdleArt(); }, ms);
}

// The Pattern, phase one: eight steps of remembering, each with its own line.
const PATTERN_STEP = 12.5;
const PATTERN_STRUGGLE = [
  ['Amy swings. The Pattern doesn’t even move. “You know me.”','エイミーが打ち込む。パターンは微動だにしない。「私を知ってるでしょう」'],
  ['It lands, and it doesn’t matter. The Pattern smiles with his face. With all of their faces.','当たった。でも意味がない。パターンは彼の顔で笑う。彼ら全員の顔で。'],
  ['Every move she has, it has already seen. It has worn this hurt before.','彼女の技はすべて、もう見られている。この痛みを、パターンは前にも着ていた。'],
  ['She reaches for her phone. No signal. No group chat. Just her and the loop.','スマホに手を伸ばす。圏外。グルチャもない。彼女とループだけ。'],
  ['“You always come back,” it says. And she always has.','「あなたはいつも戻ってくる」とパターンは言う。そして彼女は、いつも戻ってきた。'],
  ['Her arms are heavy. The hits barely mark it now.','腕が重い。もう攻撃はほとんど効かない。'],
  ['She’s still swinging. She doesn’t know why yet.','それでも彼女は打ち続ける。理由は、まだわからない。']
];
const PATTERN_HELD = ['Something is right there, just out of reach. She hasn’t hit bottom yet.','何かがすぐそこにある。でも、まだ届かない。彼女はまだ底に着いていない。'];
const PATTERN_RISE = ['On her knees, Amy laughs, once. She does know this feeling. That’s the whole point.','膝をついたまま、エイミーは一度だけ笑う。この感覚を、彼女は知っている。だからこそ。'];

function amyAttack(move){
  const b = state.battle; if(!b) return;
  setActions([]);   // no double actions while a move (or its cut-in) plays
  const perform = ()=>{
    let damage = move.damage;
    let patternLine = null;
    if(b.enemy.id === 'pattern' && !b.patternTransformed){
      // Phase one is a struggle, not a speed bump (Amber, Dec 12: "she shouldn't immediately transform…
      // she's landing blows and she can't do anything… even that fight is supposed to be a journey").
      // Her hits barely mark it, nobody answers her call, and she only remembers who she is after The
      // Pattern has put her on her knees: the meter stops one step short until then.
      const floor = Math.ceil(b.enemyMaxHp * .9);
      damage = Math.min(damage, Math.max(0, b.enemyHp - floor));
      const cap = b.knockedDown ? 100 : 100 - PATTERN_STEP;
      b.patternClarity = Math.min(cap, (b.patternClarity||0) + PATTERN_STEP);
      const step = Math.round(b.patternClarity / PATTERN_STEP);
      patternLine = b.patternClarity >= 100 ? PATTERN_RISE
        : (b.patternClarity >= 100 - PATTERN_STEP && !b.knockedDown && step === Math.round((100 - PATTERN_STEP) / PATTERN_STEP) && b.heldAtCap) ? PATTERN_HELD
        : PATTERN_STRUGGLE[Math.min(PATTERN_STRUGGLE.length - 1, step - 1)];
      if(b.patternClarity >= 100 - PATTERN_STEP && !b.knockedDown) b.heldAtCap = true;
      setBattleLog(tx(...patternLine));
    }
    if(move.name === 'Girl, Stand Up!' && b.enemy.id === 'pattern' && !b.patternTransformed){
      setBattleLog(tx('The words echo, but Amy has not transformed yet.','言葉は響いた。でもエイミーはまだ変身していない。'));
      if(b.patternClarity >= 100) return unlockPatternTransform();
      return afterAmyAction();
    }
    if(b.boostNext){ damage = Math.round(damage * b.boostNext); b.boostNext = 0; }   // a life event set this up
    if(b.ghost){ damage = Math.round(damage * .5); setTimeout(()=>popFx(tx(...GHOST_LINES.hitGhost)), 420); }   // you can't fully hit someone who isn't there
    b.enemyHp = Math.max(0, b.enemyHp - Math.max(0, damage));
    if(move.name === 'Check Receipts' && (state.delusion||0) > 0){   // receipts are the counter to delusion
      state.delusion = Math.max(0, state.delusion - 15);
      setTimeout(()=>popFx(tx('Delusion −15','妄想 −15')), 450);
    }
    state.selfRespect = clamp(state.selfRespect+2); state.clarity = clamp(state.clarity+1);
    AudioManager.playSfx('attack');
    amyPose(move.name, 950);
    playMoveFx('amy', state.lang==='ja' ? ({'Boundary Slash':'境界線スラッシュ','Phone Punch':'スマホパンチ','Kick of Discernment':'見極めキック','Check Receipts':'証拠確認','Girl, Stand Up!':'立ち上がれ！'}[move.name] || move.name) : move.name, {vfxPath: move.vfx || null, color: moveColor('amy', move.name, '#ff7cc7')}); screenShake(); stage3d.attack('amy', move.name); updateBattleUi();
    const mn = state.lang==='ja' ? ({'Boundary Slash':'境界線スラッシュ','Phone Punch':'スマホパンチ','Kick of Discernment':'見極めキック','Check Receipts':'証拠確認','Girl, Stand Up!':'立ち上がれ！'}[move.name] || move.name) : move.name;
    if(damage > 0 && !patternLine) setBattleLog(tx(`Amy · ${mn} → −${damage} HP`,`エイミー・${mn} → −${damage} HP`));
    if(move.type !== 'special') chargeFinisher(b);   // a completed regular turn builds the Finisher meter
    if(b.enemyHp <= 0) return winBattle();
    if(b.enemy.id === 'pattern' && b.patternClarity >= 100 && !b.patternTransformed){
      return unlockPatternTransform();
    }
    afterAmyAction();
  };
  if(move.type === 'special') stage3d.special('amy', move.name);
  const AMY_MOVE_JA = {'Girl, Stand Up!':'立ち上がれ！'};
  if(move.type === 'special') playBigMove({who: b.goddess ? 'goddess' : 'amy', side:'player', moveName: state.lang==='ja' ? (AMY_MOVE_JA[move.name]||move.name) : move.name, characterName:tx('Amy','エイミー'), subtitle: tx('Big Move','必殺技')}, perform);
  else perform();
}

function unlockPatternTransform(){
  state.unlocked.patternTransform = true;
  if(state.battle) state.battle.patternTransformed = true;
  state.amyHp = state.amyMaxHp;
  state.delusion = 0;   // the transformation is clarity
  setBattleLog(tx('Amy recognizes the feeling. This is not fate. This is The Pattern. Goddess Mode awakens.','エイミーはその感覚に気づく。これは運命じゃない。これはパターン。女神モードが目覚める。'));
  popFx(tx('GODDESS MODE','女神モード'));
  setActions([{label:tx('Transform','変身する'),className:'primary wide',onClick:transformToGoddess}]);
}

function transformToGoddess(){
  const b=state.battle; if(!b) return;
  setActions([]);
  setBattleLog(tx('“I know this feeling. And I am not choosing it again.”','「この感覚、知ってる。そして、もう二度と選ばない」'));
  // the film (goddessRise.js) runs over the stage; at its shatter the 3D stage starts its own pillar,
  // flash and model swap. The fight resumes when both are done.
  let stageDone = false, filmDone = false, swapped = false;
  const swap = ()=>{
    if(swapped || !state.battle) return; swapped = true;
    b.goddess = true;
    const img = document.querySelector('#amyFighter img'); if(img) img.src = goddessArt();
    updateBattleUi();
  };
  const resume = ()=>{
    if(!stageDone || !filmDone || !state.battle) return;
    swap();
    setBattleLog(tx('Amy remembered who she was. Not because she stopped wanting love. Because she stopped abandoning herself for it.','エイミーは、自分が誰なのかを思い出した。愛を欲しがらなくなったからじゃない。愛のために、自分を捨てるのをやめたからだ。'));
    setTimeout(()=>{ if(state.battle && state.battle.goddess) setBattleLog(tx('Goddess Amy stands where the old wound used to be. Now break The Pattern.','古い傷があった場所に、女神エイミーが立つ。さあ、パターンを壊して。')); }, 4200);
    setGoddessActions();
  };
  playGoddessRise({onShatter: ()=> stage3d.transform(goddessArt(), ()=>{ stageDone = true; swap(); resume(); })},
    ()=>{ filmDone = true; resume(); });
}

const GODDESS_FX = 'assets/effects/amy/goddess/';
function setGoddessActions(){
  actionsFn = setGoddessActions;
  setActions([
    {label:tx('Name the Pattern','パターンに名前をつける'), onClick:()=>amyAttack({name:tx('Name the Pattern','パターンに名前をつける'),damage:26,type:'normal',vfx:GODDESS_FX+'goddess_amy_fx_01_name_the_pattern.png'})},
    {label:tx('Block and Delete','ブロックして削除'), onClick:()=>amyAttack({name:tx('Block and Delete','ブロックして削除'),damage:30,type:'normal',vfx:GODDESS_FX+'goddess_amy_fx_06_block_and_delete.png'})},
    {label:tx('That’s Not Love','それは愛じゃない'), onClick:()=>amyAttack({name:tx('That’s Not Love','それは愛じゃない'),damage:34,type:'normal',vfx:GODDESS_FX+'goddess_amy_fx_04_thats_not_love.png'})},
    {label:tx('Choose Myself','自分を選ぶ'), onClick:()=>{ setActions([]); state.amyHp=Math.min(state.amyMaxHp,state.amyHp+20); state.delusion=Math.max(0,(state.delusion||0)-30); playMoveFx('amy', tx('Choose Myself','自分を選ぶ'),{vfxPath:GODDESS_FX+'goddess_amy_fx_05_choose_myself.png', color:'#ffd27a', self:true}); updateBattleUi(); afterAmyAction(); }},
    {label:tx('I Know This Feeling','この感覚、知ってる'), onClick:()=>{ state.delusion=Math.max(0,(state.delusion||0)-20); amyAttack({name:tx('I Know This Feeling','この感覚、知ってる'),damage:22,type:'normal',vfx:GODDESS_FX+'goddess_amy_fx_03_i_know_this_feeling.png'}); }},
    {label:tx('No More Maybe','もう「たぶん」はいらない'), className:'primary', onClick:()=>amyAttack({name:tx('No More Maybe','もう「たぶん」はいらない'),damage:45,type:'special',vfx:GODDESS_FX+'goddess_amy_fx_02_no_more_maybe.png'})},
    // the finisher: once per battle, a radiant burst that shatters The Pattern
    ...(state.battle && !state.battle.goddessFinisherUsed ? [{label:tx('Girl, Stand Up! — Finisher','立ち上がれ！ — フィニッシャー'), className:'primary wide', onClick:()=>{ state.battle.goddessFinisherUsed=true; amyAttack({name:tx('Girl, Stand Up!','立ち上がれ！'),damage:60,type:'special',vfx:GODDESS_FX+'goddess_amy_fx_07_girl_stand_up_finisher.png'}); }}] : [])
  ]);
}

function afterAmyAction(){
  const b=state.battle; if(!b || b.enemyHp<=0) return;
  setActions([]);
  setTimeout(()=>{ if(state.battle) enemyTurn(); }, 700);
}

// Enemy delusion values were tuned too high for the 100 cap: bosses could not be beaten.
const DELUSION_RATE = 0.5;

// Pronouns from the fighter's gender (Dec 13, Amber: Camila is a girl, but it said "he's back")
function pron(e){ const g = e && e.gender; return g === 'female' ? {he:'she', He:'She', him:'her', his:'her', their:'her'} : g === 'boss' ? {he:'it', He:'It', him:'it', his:'its', their:'its'} : {he:'he', He:'He', him:'him', his:'his', their:'his'}; }
const withPron = (text, e) => { const p = pron(e); return text.replace(/\{(he|He|him|his|their)\}/g, (_, k) => p[k]); };
// ---------------- ghosting (red flags only in story mode) ----------------
const enemyDisplayName = b => state.lang==='ja' ? (b.enemy.jaName||b.enemy.name) : b.enemy.name;
const backToAmy = ()=>{ if(state.battle) (state.battle.goddess ? setGoddessActions() : setAmyActions()); };
function canGhost(b){ return b.type === 'redFlag' && b.enemy.id !== 'pattern' && (b.ghosts||0) < (GHOST_PRONE.has(b.enemy.id) ? 3 : 2) && b.enemyHp > 0; }
function startGhost(b){
  b.ghosts = (b.ghosts||0) + 1;
  b.ghost = Math.random() < .5 ? 2 : 1;        // Amy's turns until he comes back
  const el = document.getElementById('enemyFighter');
  if(el){ b.ghostRestore = el.innerHTML; el.innerHTML = ''; el.append(imageWithFallback(GHOST_ART, 'ghost')); }
  AudioManager.playSfx('special');
  popFx(tx('👻 GHOSTED','👻 ゴースト'));
  setBattleLog(ghostLine('leave', enemyDisplayName(b), state.lang==='ja'));
  setActions([]); setTimeout(backToAmy, 900);
}
function ghostTurn(b){
  b.ghost--;
  if(b.ghost > 0){ setBattleLog(ghostLine('silence', enemyDisplayName(b), state.lang==='ja')); setActions([]); return setTimeout(backToAmy, 900); }
  const el = document.getElementById('enemyFighter');
  if(el && b.ghostRestore){ el.innerHTML = b.ghostRestore; b.ghostRestore = null; }
  popFx(tx(withPron('{He}’s back.', b.enemy),'戻ってきた。'));
  setBattleLog(ghostLine('back', enemyDisplayName(b), state.lang==='ja'));
  b.ghostReturn = true;                         // comes back swinging
  setTimeout(()=>{ if(state.battle === b) enemyTurn(); }, 1100);
}

// Enemy move choice. Red flags pick at random among their own regular moves, so each date keeps its own rotation;
// their big move (type 'special') builds up over enemySteps turns, is announced one turn ahead, then fires.
// The Pattern's first phase keeps its scripted, unannounced pressure (it has to put Amy on her knees).
function pickEnemyMove(b){
  const moves = b.enemy.moves || [];
  const special = moves.find(m => m.type === 'special' && !m.ghost);
  const scripted = b.enemy.id === 'pattern' && !b.patternTransformed;
  if(scripted || !special) return moves[Math.floor(Math.random() * moves.length)];
  if(b.enemyPrimed){ const m = b.enemyPrimed; b.enemyPrimed = null; b.enemyCharge = 0; return m; }
  const normals = moves.filter(m => m !== special);
  const m = normals[Math.floor(Math.random() * normals.length)] || special;
  b.enemyCharge = Math.min(b.enemySteps || 3, (b.enemyCharge || 0) + 1);
  if(b.enemyCharge >= (b.enemySteps || 3)){
    b.enemyPrimed = special;   // warn now; it lands on his next turn
    const nm = state.lang === 'ja' ? (special.jaName || special.name) : special.name, who = state.lang === 'ja' ? (b.enemy.jaName || b.enemy.name) : b.enemy.name;
    b.primeLine = tx(`⚠ ${who} is winding up ${nm} — it lands next turn. Call a friend, clear your Delusion, or end this first.`,`⚠ ${who}が「${nm}」の準備中 — 次のターンに来る。友だちを呼ぶ、妄想を減らす、それとも先に終わらせる？`);
  }
  return m;
}

function enemyTurn(){
  const b=state.battle; if(!b) return;
  if(b.ghost) return ghostTurn(b);
  if(!b.ghostReturn && canGhost(b) && Math.random() < (GHOST_PRONE.has(b.enemy.id) ? .24 : .13)) return startGhost(b);
  let atk = pickEnemyMove(b);
  if(atk.ghost){                                   // a move that IS ghosting (Ghost Mode, Ghosting King)
    if(!b.ghostReturn && canGhost(b)){ popFx(state.lang==='ja'?(atk.jaName||atk.name):atk.name); return startGhost(b); }
    atk = b.enemy.moves.find(x => !x.ghost && x.type !== 'special') || b.enemy.moves[0];
  }
  swapEnemyAttackPose(b.enemy.id, atk.type==='special' ? 1200 : 700, atk);
  const run = ()=>{
    let dmg = atk.damage;
    if(b.enemy.id === 'algorithm') dmg += 3;
    if(b.enemy.id === 'pattern') dmg += b.patternTransformed ? -4 : 3;
    if(b.ghostReturn){ dmg = Math.round(dmg * 1.25); b.ghostReturn = false; }
    if(b.softenNextHit){ dmg = Math.round(dmg * (1 - b.softenNextHit)); b.softenNextHit = 0; }   // prep: composure / Mia
    if(b.shield){ const absorbed = Math.min(b.shield, dmg); b.shield -= absorbed; dmg -= absorbed; if(absorbed) setTimeout(()=>popFx(tx(`🛡 −${absorbed}`,`🛡 −${absorbed}`)), 300); }   // prep: Jade
    state.amyHp = Math.max(0, state.amyHp - Math.max(dmg > 0 ? 1 : 0, dmg));
    // Before Amy transforms, The Pattern can knock her down but not out: the first phase is
    // where the player learns the transformation, and losing there teaches nothing.
    let knockedDown = false;
    if(b.enemy.id === 'pattern' && !b.patternTransformed){
      if(state.amyHp <= 0){ state.amyHp = 1; knockedDown = true; b.knockedDown = true; }
      if((state.delusion||0) >= 100) state.delusion = 95;
    }
    if(atk.selfHeal){ b.enemyHp = Math.min(b.enemyMaxHp, b.enemyHp + atk.selfHeal); setTimeout(()=>popFx(`+${atk.selfHeal}`), 380); }
    state.delusion = clamp(state.delusion + Math.round((atk.delusion||0) * DELUSION_RATE * (b.goddess ? 0.5 : 1) * (b.delusionMult || 1)));
    // phase one of The Pattern can't be lost to Delusion either: the cap used to run before this line, so a
    // long struggle could still end in "Same story" before she ever transformed (UAT Dec 12)
    if(b.enemy.id === 'pattern' && !b.patternTransformed && state.delusion >= 100) state.delusion = 95;
    state.peace = clamp(state.peace - Math.floor(dmg/2));
    AudioManager.playSfx('damage');
    const moveName = state.lang==='ja'?(atk.jaName||atk.name):atk.name;
    playMoveFx('enemy', moveName, {vfxPath: enemyVfxPath(b.enemy.id, atk.name), color: moveColor(b.enemy.id, atk.name, b.type==='greenFlag' ? '#4ee875' : '#ff4f6d')}); screenShake(); stage3d.attack('enemy', atk.name); setTimeout(()=>amyPose('hurt', 700), 160);
    setBattleLog(`${atk.text || `${b.enemy.name} attacked.`}  (${tx('Amy','エイミー')} −${Math.max(0,dmg)} HP)`);
    if(b.primeLine){ const line = b.primeLine; b.primeLine = null; setTimeout(()=>{ if(state.battle === b){ setBattleLog(line); popFx(tx('⚠ BIG MOVE NEXT TURN','⚠ 次のターンに大技')); } }, 900); }
    updateBattleUi();
    if(knockedDown){ setTimeout(()=>popFx(tx('Down… not out.','倒れても……終わらない。')), 500); setBattleLog(tx('Amy hits her knees. The Pattern waits for her to stay down. She doesn’t.','エイミーは膝をつく。パターンは彼女が立ち上がらないのを待つ。でも彼女は立ち上がる。')); }
    if(state.amyHp<=0 || state.delusion>=100) return gameOver(state.amyHp>0 ? 'delusion' : 'hp');
    setActions([]);
    // readable hand-back after the enemy's move: a small cue over Amy once her hit reaction has played
    const back = ()=>{ if(state.battle){ (state.battle.goddess ? setGoddessActions() : setAmyActions()); moveCallout(tx('Your turn','あなたのターン'), 'amy', '#7fd3ff'); } };
    // life happens mid-fight (not during The Pattern: that one stays serious)
    // The Algorithm and The Pattern talk during their fights (Dec 14; data/bossTalk.js). null for everyone else.
    const taunt = nextBossTaunt(b);
    if(taunt) setTimeout(()=>{ if(state.battle === b) playBossTalk(b.enemy.id, null, back, taunt.lines); }, atk.type === 'special' ? 1500 : 1100);
    else if(b.enemy.id !== 'pattern' && Math.random() < .38) setTimeout(()=>storyLifeEvent(back), 700);
    else setTimeout(back, atk.type === 'special' ? 1300 : 800);
  };
  if(atk.type==='special') stage3d.special('enemy', atk.name);
  if(atk.type==='special') playBigMove({who: b.enemy.id, side:'enemy', moveName: state.lang==='ja'?(atk.jaName||atk.name):atk.name,
    characterName: state.lang==='ja'?(b.enemy.jaName||b.enemy.name):b.enemy.name, subtitle: state.lang==='ja'?(b.enemy.jaClassName||b.enemy.className):b.enemy.className}, run);
  else run();
}

// ---------------- life happens (random interruptions in story fights) ----------------
const STORY_EVENTS = [
  {app:['LoveLoop','LoveLoop'], hl:['NOTIFICATION FLOOD!','通知の洪水！'], tone:'bad', icon:'💘', t:['{E} just got 47 new likes and got cocky. Amy’s next hit does +50%.','{E}に「いいね」47件、調子に乗った。エイミーの次の一撃+50%。'], fx:b=>{ b.boostNext = 1.5; }},
  {app:['Group Chat','グループトーク'], hl:['THE GROUP CHAT PULLED UP!','グルチャ参戦！'], tone:'good', icon:'💬', t:['The group chat is SCREAMING for Amy. Group Chat +20, Delusion −10.','グルチャがエイミーを全力応援。グルチャ+20、妄想−10。'], fx:()=>{ state.groupChat = clamp((state.groupChat||0)+20); state.delusion = Math.max(0,(state.delusion||0)-10); }},
  {app:['Unknown Number','不明な番号'], hl:['THE EX TEXTED!','元恋人から連絡！'], tone:'bad', icon:'📵', t:['“hey stranger” — Amy’s ex. Delusion +10.','「久しぶり」— エイミーの元恋人。妄想+10。'], fx:()=>{ state.delusion = clamp((state.delusion||0)+10); }},
  {app:['Uber Eats','Uber Eats'], hl:['FOOD’S HERE!','ごはん到着！'], tone:'good', icon:'🍜', t:['Amy’s comfort food arrived mid-fight. +15 HP.','戦闘中に癒しごはんが届いた。HP+15。'], fx:()=>{ state.amyHp = Math.min(state.amyMaxHp, state.amyHp+15); }},
  {app:['Mom','ママ'], hl:['MOM’S CALLING!','ママから着信！'], tone:'wild', icon:'📞', t:['{E}’s mom is calling. {He} panics and drops {his} phone on {his} foot. −10 HP.','{E}の母から着信。慌ててスマホを足に落とす。HP−10。'], fx:b=>{ b.enemyHp = Math.max(0, b.enemyHp-10); }},
  {app:['The Waiter','店員'], hl:['THE CHECK!','お会計！'], tone:'bad', icon:'🧾', t:['The check lands in front of {E}. {He} suddenly has to “use the bathroom.” −12 HP.','伝票が{E}の前に。急に「トイレに行かなきゃ」。HP−12。'], fx:b=>{ b.enemyHp = Math.max(0, b.enemyHp-12); }},
  {app:['Messages','メッセージ'], hl:['LEFT ON READ!','既読スルー！'], tone:'wild', icon:'👀', t:['{E} left Amy on read. Honestly? Clarifying. Delusion −12.','{E}がエイミーを既読スルー。正直、目が覚めた。妄想−12。'], fx:()=>{ state.delusion = Math.max(0,(state.delusion||0)-12); }},
  {app:['Spotify','Spotify'], hl:['THE BREAKUP SONG!','失恋ソング！'], tone:'wild', icon:'🎵', t:['Shuffle plays Amy’s breakup song. Delusion +6, but now she’s mad: next hit +50%.','シャッフルで失恋ソング。妄想+6、でも怒りで次の一撃+50%。'], fx:b=>{ state.delusion = clamp((state.delusion||0)+6); b.boostNext = 1.5; }},
  {app:['Therapist','セラピスト'], hl:['THERAPY VOICE NOTE!','セラピーのボイスメモ！'], tone:'good', icon:'🛋️', t:['Voice note: “What would you tell a friend?” Delusion −20.','ボイスメモ：「友だちならなんて言う？」妄想−20。'], fx:()=>{ state.delusion = Math.max(0,(state.delusion||0)-20); }},
  {app:['Instagram','Instagram'], hl:['EXPOSED!','バレた！'], tone:'wild', icon:'📸', t:['{E}’s OTHER situationship just posted {him}. Exposed: −15 HP.','{E}の“別の”曖昧な相手が{E}を投稿。バレた：HP−15。'], fx:b=>{ b.enemyHp = Math.max(0, b.enemyHp-15); }},
  {app:['Landlord','大家'], hl:['RENT IS DUE!','家賃の期限！'], tone:'bad', icon:'🏠', t:['Rent is due. Everybody takes 6.','家賃の期限。全員6ダメージ。'], fx:b=>{ b.enemyHp = Math.max(0, b.enemyHp-6); state.amyHp = Math.max(1, state.amyHp-6); }},
  {app:['Astrology App','星占いアプリ'], hl:['MERCURY RETROGRADE!','水星逆行！'], tone:'wild', icon:'🪐', t:['Mercury retrograde: {E} sent “u up?” to {their} boss. −10 HP.','水星逆行：{E}が上司に「起きてる？」と誤爆。HP−10。'], fx:b=>{ b.enemyHp = Math.max(0, b.enemyHp-10); }}
];
function storyLifeEvent(back){
  const b = state.battle; if(!b) return;
  const e = STORY_EVENTS[Math.floor(Math.random()*STORY_EVENTS.length)];
  e.fx(b);
  const name = callName(b.enemy, state.lang);   // "Derrick" in the joke, not the all-caps battle title
  const text = withPron(tx(...e.t).replace(/\{E\}/g, name), b.enemy);
  setBattleLog(text); updateBattleUi();
  showLifeNotification({icon:e.icon, app:tx(...e.app), text, hl:tx(...e.hl), tone:e.tone}, ()=>{
    if(!state.battle) return;
    if(state.battle.enemyHp <= 0) return winBattle();
    if(state.delusion >= 100) return gameOver('delusion');
    back();
  });
}

function winBattle(){
  const b=state.battle; if(!b) return;
  const id = b.enemy.id;
  if(b.type === 'redFlag'){ state.defeated.add(id); markBeaten(id); }   // beating The Algorithm / The Pattern unlocks them in Versus
  if(id === 'normal_fake') state.unlocked.algorithm = true;
  if(id === 'algorithm') state.unlocked.pattern = true;
  if(id === 'pattern'){ state.unlocked.postPattern = true; markCleared(); }   // finishing the story unlocks Versus
  // Coworker canon event: mark battle completed, return to normal Office Things
  if(id === 'coworker'){
    if(!state.coworkerEvent) state.coworkerEvent = {};
    state.coworkerEvent.battleCompleted = true;
  }
  // Unlock coworker event after 3 battles defeated
  if(!state.coworkerEvent) state.coworkerEvent = {};
  if(!state.coworkerEvent.battleCompleted && state.defeated.size >= 3 && !state.coworkerEvent.unlocked){
    state.coworkerEvent.unlocked = true;
  }
  const hpWas = state.amyHp, maxWas = state.amyMaxHp;
  syncAmyHp({healOnWin:true});
  const heal = {hp: state.amyHp - hpWas, max: state.amyMaxHp - maxWas};   // shown on the victory screen, nothing hidden
  autosave();
  AudioManager.playSceneMusic('victory');
  AudioManager.playSfx('levelup');
  popFx(tx('VICTORY','勝利'));
  updateBattleUi();
  const name = state.lang==='ja'?(b.enemy.jaName||b.enemy.name):b.enemy.name;
  setActions([]);
  amyPose('victory', 0); stage3d.defeat('enemy');
  state.battle = null;
  setTimeout(()=>{
    const go = ()=>{
      // The Pattern is the end of the story: its own ending, not the generic victory box
      if(id === 'pattern'){ clearStage(); state.screen = 'ending'; return playStoryEnding(() => showMap(onMapHandlers)); }
      if(hasPostDefeatScene(id)) return playPostDefeatScene(id, () => showVictoryMessage(name, heal));
      showVictoryMessage(name, heal);
    };
    // a beaten boss gets his last words first (Dec 14; data/bossTalk.js)
    if(hasBossTalk(id, 'lastWords')) return playBossTalk(id, 'lastWords', go);
    go();
  }, 1600);
}

function showVictoryMessage(name, heal = {hp: 0, max: 0}){
  const healLine = (heal.max > 0 ? tx(`\nMax HP +${heal.max}. `,`\n最大HP+${heal.max}。`) : '\n') +
    (heal.hp > 0
      ? tx(`Victory heal: HP +${heal.hp} (${state.amyHp}/${state.amyMaxHp}).`,`勝利の回復：HP+${heal.hp}（${state.amyHp}/${state.amyMaxHp}）。`)
      : tx(`HP full (${state.amyHp}/${state.amyMaxHp}).`,`HP満タン（${state.amyHp}/${state.amyMaxHp}）。`));
  showMessage(tx('Victory','勝利'), tx(`${name} was defeated. Amy gained clarity, receipts, and self-respect.`,`${name}を倒した。エイミーはクラリティ、証拠、自尊心を手に入れた。`) + healLine, [
    {label:tx('Back to Map','マップへ戻る'), className:'primary', onClick:()=>{ AudioManager.playSceneMusic('city_map'); showMap(onMapHandlers); }},
    ...(state.defeated.has('normal_fake') && !state.defeated.has('algorithm')?[{label:tx('Give Up on LoveLoop','LoveLoopをやめる'), className:'danger', onClick:()=>startBattle('algorithm')}]:[]),
    ...(state.defeated.has('algorithm') && !state.defeated.has('pattern')?[{label:tx('Go to Sleep — Major Cutscene','眠る — 重要なカットシーン'), className:'danger', onClick:()=>startBattle('pattern')}]:[])
  ]);
}

function gameOver(reason='hp'){
  // The game-over lines use the person's own name ("Terrence said he'd change."), not the battle title
  // ("House Date Economist"): Amber, Dec 14. data/callNames.js is the game's table of what people are called.
  const enemyName = state.battle ? callName(state.battle.enemy, state.lang) : '';
  const enemyId = state.battle ? state.battle.enemy.id : '';
  state.battle = null;
  setActions([]);
  AudioManager.playSfx('damage');
  // Amy ends up in a toxic relationship... then LoveLoop's "Undo last swipe?" puts her back at the start of the same day.
  // A boss has one thing to say first (Dec 14; data/bossTalk.js).
  const over = fn => hasBossTalk(enemyId, 'gloat') ? playBossTalk(enemyId, 'gloat', fn) : fn();
  over(() => playToxicGameOver({enemyName, enemyId, reason}, () => {
    state.clockMinutes = 8 * 60;              // morning of the same day
    // Fair checkpoint: back to how she woke up this morning (never below 60%), not a free full heal
    state.amyHp = Math.min(state.amyMaxHp, Math.max(state.morningHp ?? state.amyMaxHp, Math.round(state.amyMaxHp * 0.6))); state.delusion = 0;
    autosave && autosave();
    AudioManager.playSceneMusic('city_map');
    // Bosses are reached through menus (LoveLoop ⚙ → Delete for The Algorithm), so after a
    // boss loss offer the rematch right here instead of making the player hunt for it.
    const boss = enemyId === 'algorithm' || enemyId === 'pattern';
    const bossName = enemyId === 'algorithm' ? tx('The Algorithm','アルゴリズム') : tx('The Pattern','パターン');
    showMessage(tx('Swipe undone.','スワイプを取り消した。'), tx('Amy is back in her own bed, on the morning of the same day. Second chance. Her boundaries are right where she left them.','エイミーは自分のベッドに戻っていた。同じ日の朝。もう一度チャンスがある。境界線は置いた場所にちゃんとある。') + `\nHP ${state.amyHp}/${state.amyMaxHp} · ${tx('8:00 AM','午前8時')}` + (boss ? `\n${tx(`Eat, rest or see a friend first if you want — ${bossName} will be waiting.`,`先に食事や休憩、友だちに会ってもいい。${bossName}は待っている。`)}` : ''), [
      ...(boss ? [{label:tx(`Face ${bossName} again`,`${bossName}にもう一度挑む`), onClick:()=>startBattle(enemyId), className:'danger'}] : []),
      {label:tx('Get Up','起きる'), onClick:()=>showMap(onMapHandlers), className:'primary'}
    ]);
  }));
}
function titleCase(s){ return s.toLowerCase().replace(/(^|\s|-)([a-z])/g, (m, p, c) => p + c.toUpperCase()).replace(/\bA\.m\./i,'A.M.'); }

function escapeBattle(){
  state.battle = null;   // the fight is over: it must not resume from a save
  autosave();
  AudioManager.playSceneMusic('city_map');
  showMessage(tx('Blocked and Left','ブロックして離脱'), tx('Amy chose peace over unnecessary labor. Valid.','エイミーは不要な労働より平和を選んだ。正しい。'), [
    {label:tx('Back to Map','マップへ戻る'), onClick:()=>showMap(onMapHandlers), className:'primary'}
  ]);
}

function setGreenActions(){
  actionsFn = setGreenActions;
  const b=state.battle;
  setActions([
    {label:tx('Try Boundary Slash','境界線スラッシュを試す'), onClick:()=>greenAttack(4)},
    {label:tx('Try Check Receipts','証拠確認を試す'), onClick:()=>greenAttack(3)},
    {label:tx('Accept Date Invitation','デートの誘いを受ける'), className:'green', onClick:()=>greenEnd(true)},
    {label:tx('Reject Kindly','やさしく断る'), onClick:()=>greenEnd(false)}
  ]);
  updateBattleUi();
  function greenAttack(dmg){
    b.enemyHp = Math.max(1, b.enemyHp - dmg);
    state.peace = clamp(state.peace+8);
    setBattleLog(tx('Amy attacks. The green flag energy absorbs almost everything. She is knocked back by basic kindness.','エイミーが攻撃する。グリーンフラッグの力がほとんど吸収する。普通のやさしさで押し返される。'));
    popFx(tx('NO REAL DAMAGE','ほぼ無傷'));
    updateBattleUi();
  }
  function greenEnd(accepted){
    state.battle=null;
    if(accepted) markRomance(b.enemy.id);   // a canon romance is complete when Amy accepts their date (profile, survives a replay)
    autosave();
    // Bestie Routes get their own ending instead of the generic green-flag message
    const bestie = BESTIE_ENDINGS[b.enemy.id];
    if(bestie && accepted){
      clearStage(); state.screen = 'ending';
      playBestieEnding(b.enemy.id, () => showMap(onMapHandlers));
      return;
    }
    if(bestie && !accepted && bestie.decline){
      showMessage(tx(bestie.decline.title.en, bestie.decline.title.ja), tx(bestie.decline.body.en, bestie.decline.body.ja),
        [{label:tx('Back to Map','マップへ戻る'),onClick:()=>showMap(onMapHandlers),className:'primary'}]);
      return;
    }
    // a date with pictures ends on the ending card (same words as the box below, over their pictures)
    if(accepted && hasDateEnding(b.enemy.id)){
      const who = b.enemy;
      clearStage(); state.screen = 'ending';
      playDateEnding(who, () => showMap(onMapHandlers));
      return;
    }
    showMessage(accepted?tx('Date Accepted','デート承諾'):tx('Date Rejected Kindly','やさしく断った'), accepted?tx(`Amy accepts because she wants to, not because she has to. It’s a date, not a contract: no labels, no pressure, no one rushing anything. ${b.enemy.name} texts to make sure she got home okay. That’s it. That’s the whole thing.`,`エイミーは、そうしたいから受ける。義務だからではない。デートは契約じゃない。ラベルもプレッシャーも、急かす人もいない。${b.enemy.jaName||b.enemy.name}は無事に帰れたか確認のメッセージをくれる。それだけ。それで全部。`):tx('Amy says no and nothing explodes. Growth.','エイミーは断る。何も爆発しない。成長。'), [{label:tx('Back to Map','マップへ戻る'),onClick:()=>showMap(onMapHandlers),className:'primary'}]);
  }
}
