import {state} from '../state.js';

export function applyCheat(code){
  const normalized = String(code||'').trim().toUpperCase();
  if(normalized === 'BESTIE ROUTES'){
    state.unlocked.bestieRoutes = true;
    // the routes themselves only open once the story is cleared — say so, or the code looks broken
    return state.unlocked.postPattern
      ? {ok:true, message:'BESTIE ROUTES unlocked: Malik, Min, and Mia. Hang out with them in the city to start a route.', ja:'親友ルート解放：マリク、ミン、ミア。街で一緒に過ごすとルートが始まる。'}
      : {ok:true, message:'BESTIE ROUTES saved: Malik, Min, and Mia. Their routes open after you clear the story (beat The Pattern), then hang out with them in the city.', ja:'親友ルートを登録：マリク、ミン、ミア。ストーリークリア（The Pattern撃破）後、街で一緒に過ごすとルートが始まる。'};
  }
  if(normalized === 'LOVELOOP GOLD'){
    if(!state.ll) state.ll = {day: state.day, likes: 0, passed: [], matches: [], datedDay: -1};
    state.ll.gold = true;
    return {ok:true, message:'LoveLoop Gold unlocked (cheat): unlimited likes, and you can end the day without going on a date.', ja:'LoveLoop Gold解放（チート）：いいね無制限。デートしなくても一日を終われる。'};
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
