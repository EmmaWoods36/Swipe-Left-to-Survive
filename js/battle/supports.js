import {state,clamp} from '../state.js';
import {SCENE_SPRITES} from '../../data/sceneSprites.js';
import {eyeStrip} from '../../data/eyeStrips.js';
import {renderedArt} from '../../data/renderedSprites.js';
import {tx} from '../localization.js';
import {FRIENDS} from '../../data/characters.js';
import {playSupportCutin, popFx} from './vfx.js';
import {stage3d} from './stage3d.js';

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
// Amber: the cut-in plays when a friend is summoned and before their FIRST move of the
// fight; after that their moves go straight to the hit (no repeat cut-ins every time).
function summonSequence(id, friend, move, line, hit, {glitch=false, onFail=null, battle=null}={}){
  const name = state.lang==='ja' ? friend.jaName : friend.name;
  const seen = battle ? (battle.supportMoveCutins = battle.supportMoveCutins || new Set()) : new Set();
  const firstMove = !seen.has(id);
  playSupportCutin({name, art: friendCutin(id), strip: eyeStrip(id), title: glitch ? tx('Connecting… ⚠','接続中… ⚠') : tx('Support Summon','サポート召喚'), glitch}, ()=>{
    stage3d.summon(friendArt(id), glitch ? '#b04dff' : '#4aa8ff', onFail ? 2.2 : 5.2, {glitch});
    if(onFail) return setTimeout(onFail, 1500);
    const strike = ()=>{ stage3d.summonStrike(); setTimeout(hit, 260); };
    if(!firstMove) return setTimeout(()=>{ popFx(move); strike(); }, 700);
    seen.add(id);
    setTimeout(()=>{
      playSupportCutin({name, art: friendCutin(id), strip: eyeStrip(id), title: move, line, glitch}, strike);
    }, 700);
  });
}

export function supportMenu(){
  return Object.values(FRIENDS).map(f => ({id:f.id, label:`${tx('Call','呼ぶ')} ${state.lang==='ja'?f.jaName:f.name}`}));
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
  summonSequence(id, friend, move, friend.line, ()=>{
    let damage = 12;
    if(battle.enemy.id === 'algorithm') damage = 6;
    if(id === 'chloe') state.redFlagData += 1;
    if(id === 'min') state.clarity = clamp(state.clarity + 12);
    if(id === 'malik'){ state.selfRespect = clamp(state.selfRespect + 12); state.delusion = Math.max(0, (state.delusion||0) - 20); }
    if(id === 'jade') state.selfRespect = clamp(state.selfRespect + 14);
    if(id === 'mia') state.peace = clamp(state.peace + 10);
    battle.enemyHp = Math.max(0, battle.enemyHp - damage);
    battle.log(tx(`${friend.name}: ${friend.line}`,`${friend.jaName}: ${friend.line}`));
    popFx(id==='min'?'SIDE-EYE':id==='chloe'?'RECEIPTS':id==='jade'?'STAND UP':'SUPPORT');
    done&&done(true);
  }, {glitch, battle, onFail: fail ? ()=>{
    state.groupChat = clamp(state.groupChat + 10);   // refunded: it never sent
    battle.log(tx(`⚠ Message failed to send. ${friend.name} glitched out of existence. (Group Chat refunded.)`,`⚠ 送信に失敗しました。${friend.jaName}はバグって消えた。（グルチャ返却）`));
    popFx(tx('FAILED TO SEND','送信失敗'));
    done&&done(true);
  } : null});
}
