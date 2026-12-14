import {state} from '../state.js';
import {armSecretRoutes, secretRoutesArmed} from '../profile.js';

export function applyCheat(code){
  const normalized = String(code||'').trim().toUpperCase();
  if(normalized === 'BESTIE ROUTES'){
    // Secret: only takes after all four canon romances are complete, and only opens on a replay.
    // Before that it's just an invalid code: nothing hints that the secret exists.
    if(!armSecretRoutes()) return {ok:false, message:'That code isn’t valid.', ja:'そのコードは無効です。'};
    return {ok:true, message:'Code accepted. Something will be different on your next playthrough: start a New Game from the title screen.', ja:'コードを受け付けました。次のプレイで何かが変わる。タイトル画面から「はじめから」を選んでね。'};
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

// Secret routes are open only in a replay started after the code was accepted with all four canon
// romances complete (state.secretReplay is set by New Game; an old save's bestieRoutes flag from the
// previous cheat no longer opens anything). In that replay they still wait for The Pattern.
export function secretRoutesOpen(){
  return !!state.secretReplay && secretRoutesArmed() && !!state.unlocked?.postPattern;
}
export function isGreenFlagUnlocked(gf){
  if(!gf.requires) return true;
  if(gf.requires === 'bestieRoutes') return secretRoutesOpen();
  return !!state.unlocked[gf.requires];
}
