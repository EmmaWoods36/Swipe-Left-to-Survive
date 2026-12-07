import {state,clamp,autosave} from '../state.js';
import {tx} from '../localization.js';
import {clearStage,setActions,renderHud,showMap,showMessage} from '../screens.js';
import {setBackground,imageWithFallback,Asset} from '../assets.js';
import {RED_FLAGS,STORY_ORDER,GIRL_RED_FLAGS} from '../../data/redFlags.js';
import {GREEN_FLAGS} from '../../data/greenFlags.js';
import {syncAmyHp,enemyBarCount,hpForBars,renderHealthBar} from './healthBars.js';
import {popFx,playVsIntro,playSpecialCutin,screenShake,popEnemyVfx,getCutinPath} from './vfx.js';
import {supportMenu,useSupport} from './supports.js';
import {playBossCutscene} from '../scenes/bossScenes.js';
import {hasPreBattleScene,playPreBattleScene,hasPostDefeatScene,playPostDefeatScene} from '../scenes/redFlagScenes.js';
import {AudioManager} from '../audioManager.js';

let onMapHandlers = {};

// Portrait art and battle art serve different UI roles. Several red flags already
// have dedicated standing/full-body combat sprites in the repository; route those
// here instead of stretching their profile headshots into the fighter slot.
const VERIFIED_BATTLE_SPRITES = Object.freeze({
  dark_humor: ['assets/sprites/enemies/red_flag_guys/dark_humor_guy/dark_humor_guy_derrick_normal_standing.png'],
  normal_fake: ['assets/sprites/enemies/red_flag_guys/normal_fake/guy_who_seems_normal_evan_normal_standing.png'],
  love_bomber: ['assets/sprites/enemies/red_flag_guys/love_bomber/adrian_vale_battle_standing.png'],
  lucien_reservation_mirage: [
    'assets/characters/villains/lucien_moreau_battle_standing.png',
    'assets/characters/villains/lucien_moreau_standing_phone.png',
    'assets/characters/villains/lucien_moreau_fullbody.png'
  ],
  blake_disruptor: ['assets/characters/villains/blake_sterling_standing_tablet.png'],
  julian_softboi_savior: [
    'assets/characters/villains/julian_cross_standing_book.png',
    'assets/characters/villains/julian_cross_softboi_fullbody.png'
  ],
  nico_boundary_pusher: ['assets/characters/villains/nico_hart_battle_standing.png'],
  ivy_mercer: ['assets/characters/villains/girl_red_flags/ivy_mercer_battle_standing.png'],
  simone_brooks: ['assets/sprites/enemies/red_flag_girls/Simone_Brooks/simone_neutral_standing.png'],
  camila_reyes: ['assets/sprites/enemies/red_flag_girls/Camila_Reyes/camila_neutral_standing.png'],
  // Standing sprites picked by hand from each enemy's sprite folder (the profile headshots were filling the fighter slot)
  two_am: ['assets/sprites/enemies/red_flag_guys/two_am/jay_2am_summoner_FE9C0592.png'],
  preference: ['assets/sprites/enemies/red_flag_guys/preference_paladin/connor_preference_77400485.png'],
  coworker: ['assets/sprites/enemies/red_flag_guys/coworker/coworker_4E5C4890.png'],
  house_date: ['assets/sprites/enemies/red_flag_guys/house_date/terrence_house_date_943016B7.png'],
  demon: ['assets/sprites/enemies/red_flag_guys/demon/dante_demon_fighter_7921664B.png'],
  broke_dreamer: ['assets/sprites/enemies/red_flag_guys/broke_dreamer/joey_broke_dreamer_51D18BC4.png'],
  millionaire: ['assets/sprites/enemies/red_flag_guys/millionaire/marquis_millionaire_2378372E.png'],
  body_bag: ['assets/sprites/enemies/red_flag_guys/body_bag/reggie_body_bag_7AEFAC2A.png'],
  old_young: ['assets/sprites/enemies/red_flag_guys/old_young/victor_young_F2B9995E.png'],
  roman_industry_mystery: ['assets/sprites/enemies/red_flag_guys/roman_vega/roman_vega_F0C64DF4.png'],
  algorithm: ['assets/sprites/enemies/bosses/the_algorithm/algorithm_idle.png'],
  pattern: ['assets/sprites/enemies/bosses/the_pattern/pattern_idle.png'],
});

function enemyPortrait(enemy){
  return enemy?.portrait || enemy?.sprite;
}

function enemyBattleSprite(enemy){
  return enemy?.battleSprite || VERIFIED_BATTLE_SPRITES[enemy?.id] || enemy?.sprite;
}

// Attack pose sprites — shown briefly when enemy attacks
const ATTACK_SPRITES = {
  love_bomber: 'assets/sprites/enemies/red_flag_guys/love_bomber/adrian_vale_attack.png',
  algorithm: 'assets/sprites/enemies/bosses/the_algorithm/algorithm_attack.png',
  pattern: 'assets/sprites/enemies/bosses/the_pattern/pattern_attack_chain.png'
};

function swapEnemyAttackPose(enemyId, duration=800){
  const el = document.getElementById('enemyFighter');
  if(!el) return;
  const attackSprite = ATTACK_SPRITES[enemyId];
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

export function startBattleRaw(id){
  const enemy = RED_FLAGS[id];
  if(!enemy) return;
  // Play boss music for algorithm/pattern, regular battle music otherwise
  if(id === 'algorithm') AudioManager.playSceneMusic('algorithm_boss');
  else if(id === 'pattern') AudioManager.playSceneMusic('pattern_boss');
  else AudioManager.playSceneMusic('battle');
  syncAmyHp();
  const enemyBars = enemyBarCount(enemy);
  const enemyMaxHp = hpForBars(enemyBars);
  const battle = {
    type:'redFlag', enemy, enemyBars, enemyMaxHp, enemyHp:enemyMaxHp, turn:'amy', patternClarity:0,
    log: message => setBattleLog(message)
  };
  state.battle = battle;
  playVsIntro({
    playerName:'Amy', enemyName:state.lang==='ja'?enemy.jaName:enemy.name,
    enemySub:state.lang==='ja'?enemy.jaClassName:enemy.className,
    playerImg:Asset.portraits.amy,
    enemyImg:enemyPortrait(enemy)
  }, ()=>renderBattle());
}

export function startGreenFlagBattle(id){
  const gf = GREEN_FLAGS[id]; if(!gf) return;
  clearStage(); setBackground(gf.bg || 'beach');
  const bars = gf.bars || 3;
  state.battle = {type:'greenFlag', enemy:gf, enemyBars:bars, enemyMaxHp:hpForBars(bars), enemyHp:hpForBars(bars), turn:'amy', log:setBattleLog};
  renderBattle({green:true});
  setBattleLog(tx(`${gf.name} appears. Amy’s usual moves suddenly feel extremely unserious.`,`${gf.jaName}が現れた。エイミーのいつもの技が急にすごく場違いに感じる。`));
}

function renderBattle({green=false}={}){
  const b = state.battle; if(!b) return;
  clearStage(); setBackground(b.enemy.bg || 'battle'); state.screen = 'battle';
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
  document.getElementById('amyFighter').append(imageWithFallback(Asset.sprites.amy.idle, 'Amy'));
  document.getElementById('enemyFighter').append(imageWithFallback(enemyBattleSprite(b.enemy), name));
  setBattleLog(green ? tx('Green flag encounter. This is not a trauma boss rush.','グリーンフラッグ遭遇。これはトラウマボスラッシュではない。') : tx(`${name} appeared.`,`${name}が現れた。`));
  updateBattleUi();
  green ? setGreenActions() : setAmyActions();
  renderHud();
}

function setBattleLog(msg){ const log=document.getElementById('battleLog'); if(log) log.textContent = msg; }
function updateBattleUi(){
  const b = state.battle; if(!b) return;
  renderHealthBar(document.getElementById('amyHpCard'), {name:'Amy', hp:state.amyHp, maxHp:state.amyMaxHp, bars:state.amyBars});
  renderHealthBar(document.getElementById('enemyHpCard'), {name:state.lang==='ja'?(b.enemy.jaName||b.enemy.name):b.enemy.name, hp:b.enemyHp, maxHp:b.enemyMaxHp, bars:b.enemyBars});
  renderHud();
}

function setAmyActions(){
  const b = state.battle;
  // The 2AM Summoner is the mandatory Day 0 prologue — Amy cannot Block/Leave
  // her way out of it, since Sleep is gated on actually resolving this fight.
  const isMandatoryPrologue = b && b.enemy && b.enemy.id === 'two_am' && state.day === 0;
  const actions = [
    {label:tx('Boundary Slash','境界線スラッシュ'), onClick:()=>amyAttack({name:'Boundary Slash',damage:18,type:'normal'})},
    {label:tx('Phone Punch','スマホパンチ'), onClick:()=>amyAttack({name:'Phone Punch',damage:13+Math.floor(state.clarity/12),type:'normal'})},
    {label:tx('Kick of Discernment','見極めキック'), onClick:()=>amyAttack({name:'Kick of Discernment',damage:16+Math.floor(state.selfRespect/18),type:'normal'})},
    {label:tx('Check Receipts','証拠確認'), onClick:()=>amyAttack({name:'Check Receipts',damage:14+state.redFlagData*3,type:'normal'})},
    {label:tx('Call Friend','友だちを呼ぶ'), onClick:setSupportActions},
    {label:tx('Girl, Stand Up!','立ち上がれ！'), className:'primary', onClick:()=>amyAttack({name:'Girl, Stand Up!',damage:28+Math.floor(state.selfRespect/8),type:'special'})},
    ...(isMandatoryPrologue ? [] : [{label:tx('Block / Leave','ブロックして離れる'), className:'danger wide', onClick:escapeBattle}])
  ];
  setActions(actions);
}

function setSupportActions(){
  const actions = supportMenu().map(x=>({label:x.label,onClick:()=>useSupport(x.id,state.battle, afterAmyAction)}));
  actions.push({label:tx('Back','戻る'), onClick:setAmyActions, className:'wide'});
  setActions(actions);
}

function amyAttack(move){
  const b = state.battle; if(!b) return;
  const perform = ()=>{
    let damage = move.damage;
    if(b.enemy.id === 'pattern' && !state.unlocked.patternTransform){
      const floor = Math.ceil(b.enemyMaxHp * .8);
      damage = Math.min(damage, Math.max(0, b.enemyHp - floor));
      b.patternClarity = Math.min(100, (b.patternClarity||0)+18);
      if(b.enemyHp <= floor || damage <= 0){
        setBattleLog(tx('Amy’s attack landed… and The Pattern remembered how to survive it.','エイミーの攻撃は当たった……でも、パターンは生き残り方を覚えていた。'));
      }
    }
    if(move.name === 'Girl, Stand Up!' && b.enemy.id === 'pattern' && !state.unlocked.patternTransform){
      setBattleLog(tx('The words echo, but Amy has not transformed yet.','言葉は響いた。でもエイミーはまだ変身していない。'));
      return afterAmyAction();
    }
    b.enemyHp = Math.max(0, b.enemyHp - Math.max(0, damage));
    state.selfRespect = clamp(state.selfRespect+2); state.clarity = clamp(state.clarity+1);
    AudioManager.playSfx('attack');
    popFx(move.name); screenShake(); updateBattleUi();
    if(b.enemyHp <= 0) return winBattle();
    if(b.enemy.id === 'pattern' && b.patternClarity >= 100 && !state.unlocked.patternTransform){
      return unlockPatternTransform();
    }
    afterAmyAction();
  };
  if(move.type === 'special') playSpecialCutin(move.name,'player',perform, move.vfx||null, getCutinPath('amy')); else perform();
}

function unlockPatternTransform(){
  state.unlocked.patternTransform = true;
  state.amyHp = state.amyMaxHp;
  setBattleLog(tx('Amy recognizes the feeling. This is not fate. This is The Pattern. Goddess Mode awakens.','エイミーはその感覚に気づく。これは運命じゃない。これはパターン。女神モードが目覚める。'));
  popFx(tx('GODDESS MODE','女神モード'));
  setActions([{label:tx('Transform and Break the Pattern','変身してパターンを壊す'),className:'primary wide',onClick:()=>{
    const b=state.battle; b.enemyHp=0; winBattle();
  }}]);
}

function afterAmyAction(){
  const b=state.battle; if(!b || b.enemyHp<=0) return;
  setActions([]);
  setTimeout(()=>{ if(state.battle) enemyTurn(); }, 700);
}

function enemyTurn(){
  const b=state.battle; if(!b) return;
  const atk = b.enemy.moves[Math.floor(Math.random()*b.enemy.moves.length)];
  swapEnemyAttackPose(b.enemy.id, atk.type==='special' ? 1200 : 700);
  const run = ()=>{
    let dmg = atk.damage;
    if(b.enemy.id === 'algorithm') dmg += 3;
    if(b.enemy.id === 'pattern') dmg += state.unlocked.patternTransform ? -4 : 7;
    state.amyHp = Math.max(0, state.amyHp - Math.max(1,dmg));
    state.delusion = clamp(state.delusion + (atk.delusion||0));
    state.peace = clamp(state.peace - Math.floor(dmg/2));
    AudioManager.playSfx('damage');
    const moveName = state.lang==='ja'?(atk.jaName||atk.name):atk.name;
    popFx(moveName); popEnemyVfx(b.enemy.id, atk.name); screenShake();
    setBattleLog(atk.text || `${b.enemy.name} attacked.`);
    updateBattleUi();
    if(state.amyHp<=0 || state.delusion>=100) return gameOver();
    setActions([]);
    setTimeout(()=>{ if(state.battle) setAmyActions(); }, 600);
  };
  if(atk.type==='special') playSpecialCutin(state.lang==='ja'?(atk.jaName||atk.name):atk.name,'enemy',run, atk.fx||null, getCutinPath(b.enemy.id)); else run();
}

function winBattle(){
  const b=state.battle; if(!b) return;
  const id = b.enemy.id;
  if(b.type === 'redFlag') state.defeated.add(id);
  if(id === 'normal_fake') state.unlocked.algorithm = true;
  if(id === 'algorithm') state.unlocked.pattern = true;
  if(id === 'pattern') state.unlocked.postPattern = true;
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
  autosave();
  syncAmyHp({healOnWin:true});
  AudioManager.playSceneMusic('victory');
  AudioManager.playSfx('levelup');
  popFx(tx('VICTORY','勝利'));
  updateBattleUi();
  const name = state.lang==='ja'?(b.enemy.jaName||b.enemy.name):b.enemy.name;
  state.battle = null;
  if(hasPostDefeatScene(id)){
    return playPostDefeatScene(id, () => showVictoryMessage(name));
  }
  showVictoryMessage(name);
}

function showVictoryMessage(name){
  showMessage(tx('Victory','勝利'), tx(`${name} was defeated. Amy gained clarity, receipts, and self-respect.`,`${name}を倒した。エイミーはクラリティ、証拠、自尊心を手に入れた。`), [
    {label:tx('Back to Map','マップへ戻る'), className:'primary', onClick:()=>{ AudioManager.playSceneMusic('city_map'); showMap(onMapHandlers); }},
    ...(state.defeated.has('normal_fake')?[{label:tx('Give Up on LoveLoop','LoveLoopをやめる'), className:'danger', onClick:()=>startBattle('algorithm')}]:[]),
    ...(state.defeated.has('algorithm')?[{label:tx('Go to Sleep — Major Cutscene','眠る — 重要なカットシーン'), className:'danger', onClick:()=>startBattle('pattern')}]:[])
  ]);
}

function gameOver(){
  state.battle = null;
  AudioManager.playSceneMusic('defeat');
  AudioManager.playSfx('damage');
  showMessage(tx('Match Made in Hell','地獄のマッチ'), tx('Amy needs to regroup. This is not the end; this is a reload with better boundaries.','エイミーは立て直す必要がある。終わりではない。もっと強い境界線でリロードするだけ。'), [
    {label:tx('Back to Map','マップへ戻る'), onClick:()=>{ AudioManager.playSceneMusic('city_map'); showMap(onMapHandlers); }, className:'primary'}
  ]);
}

function escapeBattle(){
  AudioManager.playSceneMusic('city_map');
  showMessage(tx('Blocked and Left','ブロックして離脱'), tx('Amy chose peace over unnecessary labor. Valid.','エイミーは不要な労働より平和を選んだ。正しい。'), [
    {label:tx('Back to Map','マップへ戻る'), onClick:()=>showMap(onMapHandlers), className:'primary'}
  ]);
}

function setGreenActions(){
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
    showMessage(accepted?tx('Date Accepted','デート承諾'):tx('Date Rejected Kindly','やさしく断った'), accepted?tx('Amy accepts because she wants to, not because she has to.','エイミーは、そうしたいから受ける。義務だからではない。'):tx('Amy says no and nothing explodes. Growth.','エイミーは断る。何も爆発しない。成長。'), [{label:tx('Back to Map','マップへ戻る'),onClick:()=>showMap(onMapHandlers),className:'primary'}]);
  }
}
