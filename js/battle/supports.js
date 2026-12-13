import {state,clamp} from '../state.js';
import {supportPoses} from '../../data/supportPoses.js';
import {SCENE_SPRITES} from '../../data/sceneSprites.js';
import {eyeStrip} from '../../data/eyeStrips.js';
import {hasModel3d, portraitWithin} from './portrait3d.js';
import {renderedArt} from '../../data/renderedSprites.js';
import {tx} from '../localization.js';
import {FRIENDS} from '../../data/characters.js';
import {playSupportCutin, popFx, showLifeNotification} from './vfx.js';
import {SUPPORT_MOMENTS, pickMoment} from '../../data/supportMoments.js';
import {stage3d} from './stage3d.js';
import {callName} from '../../data/callNames.js';

const SUPPORT_MOVES = {
  malik: ['Reality Check', '現実チェック'], min: ['Silent Side-Eye', '無言の横目'], jade: ['Girl, Stand Up', '立ちな'],
  chloe: ['Receipts', '証拠提出'], mia: ['Soft Reset', 'ソフトリセット']
};
const friendArt = id => renderedArt(id) || `assets/sprites/clean/fullbody/${id}.png`;
// Cut-in banners use Amber's dedicated close-up cut-outs (the friends' expression art),
// a different expression each time; falls back to the rendered crop, then full-body art.
const friendCutin = id => {
  const set = SCENE_SPRITES[id];
  if(set && set.length) return set[Math.floor(Math.random() * set.length)];
  return renderedArt(id, 'cutin') || `assets/sprites/clean/fullbody/${id}.png`;
};
// Summon cut-in -> friend appears with the blue aura -> move cut-in -> the hit.
// Against The Algorithm the connection glitches: the friend flickers in RGB static, and
// sometimes the summon fails to send entirely (onFail).
// Story mode: the friend's cut-in flashes across the screen, they appear with the blue
// swirlies, their move cut-in flashes, something funny/unhinged/relatable happens (a chaos
// pop-up) and it hits the red flag. Then they're gone. Every summon, every friend.
function summonSequence(id, friend, move, line, hit, opts={}){
  // 3D everywhere (Dec 13): a friend with a 3D model flashes in as the model (2D strip only as the fallback)
  if(hasModel3d(id)) return portraitWithin(id, 'strip', {color: opts.glitch ? '#b04dff' : '#4aa8ff'}, 1500).then(s3 => summonSequence2(id, friend, move, line, hit, opts, s3));
  summonSequence2(id, friend, move, line, hit, opts, null);
}
function summonSequence2(id, friend, move, line, hit, {glitch=false, onFail=null}={}, strip3d=null){
  const name = state.lang==='ja' ? friend.jaName : friend.name;
  playSupportCutin({name, art: friendCutin(id), strip: strip3d || eyeStrip(id, 'vs'), title: glitch ? tx('Connecting… ⚠','接続中… ⚠') : tx('Support Summon','サポート召喚'), glitch}, ()=>{
    const poses = supportPoses(id);   // Amber's support-summon poses; else the battle sprite
    stage3d.summon(poses ? poses[0] : friendArt(id), glitch ? '#b04dff' : '#4aa8ff', onFail ? 2.2 : 6.2, {glitch, id, strikeUrl: poses && poses[1]});
    if(onFail) return setTimeout(onFail, 1500);
    setTimeout(()=>{
      playSupportCutin({name, art: friendCutin(id), strip: strip3d || eyeStrip(id, 'special'), title: move, line, glitch}, ()=>{
        stage3d.summonStrike();
        setTimeout(hit, 260);
      });
    }, 700);
  });
}

export function supportMenu(){
  return Object.values(FRIENDS).map(f => ({id:f.id, name:state.lang==='ja'?f.jaName:f.name, label:`${tx('Call','呼ぶ')} ${state.lang==='ja'?f.jaName:f.name}`}));
}

export function useSupport(id, battle, done){
  const friend = FRIENDS[id];
  if(!friend || !battle) return;
  if(state.groupChat < 10){
    battle.log(tx('Group Chat Meter too low.','グルチャゲージが足りない。'));
    return done&&done(false);
  }
  if(battle.enemy.id === 'pattern'){        // no summons in The Pattern: this one is hers alone
    battle.log(tx('No signal. Your friends can’t reach you here. This one is yours.','圏外。ここには友だちの声も届かない。これはあなたの戦い。'));
    return done&&done(false);
  }
  if(battle.enemy.id === 'normal_fake' && battle.enemyHp > battle.enemyMaxHp - 50){
    battle.log(tx(`${friend.name}: I don’t know, Amy… he seems like a good guy.`,`${friend.jaName}: うーん、エイミー……いい人そうに見えるけど。`));
    state.groupChat = clamp(state.groupChat - 4);
    return done&&done(true);
  }
  state.groupChat = clamp(state.groupChat - 10);
  const move = SUPPORT_MOVES[id] ? tx(...SUPPORT_MOVES[id]) : tx('Support','サポート');
  const glitch = battle.enemy.id === 'algorithm';
  const fail = glitch && Math.random() < .35;
  // The joke is picked first so the cut-in doesn't say the same line again right before it
  const mo = pickMoment(SUPPORT_MOMENTS[id] || SUPPORT_MOMENTS.mia);
  const enemyName = callName(battle.enemy, state.lang);          // "Derrick", not the all-caps battle title
  const joke = tx(...mo.t).replace(/\{E\}/g, enemyName);
  const line = state.lang === 'ja' ? '' : friend.line;
  const repeats = line && (joke.toLowerCase().includes(line.toLowerCase().replace(/[.…]+$/, '')) || tx(...mo.hl).toLowerCase() === line.toLowerCase().replace(/[.…]+$/, ''));
  summonSequence(id, friend, move, repeats || line === '...' ? '' : line, ()=>{
    let damage = 12;
    if(battle.enemy.id === 'algorithm') damage = 6;
    const before = {hp: Math.round(battle.enemyHp), sr: Math.round(state.selfRespect||0), del: Math.round(state.delusion||0), cl: Math.round(state.clarity||0), peace: Math.round(state.peace||0)};
    if(id === 'chloe') state.redFlagData += 1;
    if(id === 'min') state.clarity = clamp(state.clarity + 12);
    if(id === 'malik'){ state.selfRespect = clamp(state.selfRespect + 12); state.delusion = Math.max(0, (state.delusion||0) - 20); }
    if(id === 'jade') state.selfRespect = clamp(state.selfRespect + 14);
    if(id === 'mia') state.peace = clamp(state.peace + 10);
    battle.enemyHp = Math.max(0, battle.enemyHp - damage);
    popFx(`−${damage}`);
    // What the friend actually did, in numbers, so it's readable before the enemy's reply
    const fx = [tx(`${enemyName} ${before.hp} → ${Math.round(battle.enemyHp)} HP`,`${enemyName} HP ${before.hp} → ${Math.round(battle.enemyHp)}`)];
    const d = (now, was, en, ja) => { const v = Math.round(now) - was; if(v) fx.push(tx(`${en} ${v > 0 ? '+' : '−'}${Math.abs(v)}`,`${ja} ${v > 0 ? '+' : '−'}${Math.abs(v)}`)); };
    d(state.selfRespect||0, before.sr, 'Self-Respect', '自尊心'); d(state.delusion||0, before.del, 'Delusion', '妄想');
    d(state.clarity||0, before.cl, 'Clarity', 'クラリティ'); d(state.peace||0, before.peace, 'Peace', 'ピース');
    if(id === 'chloe') fx.push(tx('Red Flag Data +1','レッドフラッグデータ +1'));
    fx.push(tx('Group Chat −10','グルチャ −10'));
    const name = state.lang === 'ja' ? friend.jaName : friend.name;
    const result = `${name}: ${fx.join(' · ')}`;
    battle.keepLog = {text: result, until: Date.now() + 12000};   // stays visible above the enemy's reply
    battle.log(joke);
    showLifeNotification({icon: mo.icon, app: tx(...mo.app), hl: tx(...mo.hl), text: joke, result: fx.join(' · '), tone: 'wild'}, ()=> done&&done(true));
  }, {glitch, onFail: fail ? ()=>{
    state.groupChat = clamp(state.groupChat + 10);   // refunded: it never sent
    battle.log(tx(`⚠ Message failed to send. ${friend.name} glitched out of existence. (Group Chat refunded.)`,`⚠ 送信に失敗しました。${friend.jaName}はバグって消えた。（グルチャ返却）`));
    popFx(tx('FAILED TO SEND','送信失敗'));
    done&&done(true);
  } : null});
}
