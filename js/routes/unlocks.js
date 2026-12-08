import {state} from '../state.js';

export function applyCheat(code){
  const normalized = String(code||'').trim().toUpperCase();
  if(normalized === 'BESTIE ROUTES'){
    state.unlocked.bestieRoutes = true;
    return {ok:true, message:'BESTIE ROUTES unlocked: Malik, Min, and Mia.', ja:'親友ルート解放：マリク、ミン、ミア。'};
  }
  if(normalized === 'LOVELOOP GOLD'){
    if(!state.ll) state.ll = {day: state.day, likes: 0, passed: [], matches: [], datedDay: -1};
    state.ll.gold = true;
    return {ok:true, message:'LoveLoop Gold unlocked: unlimited likes, and LoveLoop stops guilt-tripping you at bedtime.', ja:'LoveLoop Gold解放：いいね無制限。寝る前の罪悪感攻撃もなし。'};
  }
  if(normalized === 'DO NOT DISTURB'){
    if(!state.ll) state.ll = {day: state.day, likes: 0, passed: [], matches: [], datedDay: -1};
    state.ll.dnd = !state.ll.dnd;
    return {ok:true, message: state.ll.dnd ? 'LoveLoop notifications muted. Peace +∞.' : 'LoveLoop notifications are back. Sorry.', ja: state.ll.dnd ? 'LoveLoopの通知をミュート。ピース+∞。' : 'LoveLoopの通知が戻った。ごめん。'};
  }
  if(normalized === 'I LEARNED MY LESSON'){
    state.unlocked.peacefulReplay = true;
    return {ok:true, message:'Peaceful replay unlocked.'};
  }
  return {ok:false, message:'That code isn’t valid.', ja:'そのコードは無効です。'};
}

export function isGreenFlagUnlocked(gf){
  if(!gf.requires) return true;
  return !!state.unlocked[gf.requires];
}
