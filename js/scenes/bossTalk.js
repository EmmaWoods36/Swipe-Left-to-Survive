// Boss conversations: The Algorithm and The Pattern talk before, during and after their fights (Amber, Dec 14).
// The lines are in data/bossTalk.js; the look (dark screen, the shape, the reveal) is the conversation box's boss
// mode in js/dialogueEngine.js and css/game.css.
import {playScene} from '../dialogueEngine.js';
import {state} from '../state.js';
import {BOSS_TALK} from '../../data/bossTalk.js';

export const hasBossTalk = (id, key) => !!(BOSS_TALK[id] && BOSS_TALK[id][key] && BOSS_TALK[id][key].length);

// Play one of a boss's scenes ('intro' | 'lastWords' | 'gloat'), or the given lines (a taunt). onDone always runs.
export function playBossTalk(id, key, onDone, lines = null){
  const ls = lines || (BOSS_TALK[id] && BOSS_TALK[id][key]);
  if(!ls || !ls.length){ onDone && onDone(); return; }
  playScene(ls, {boss: id, skippable: true, onComplete: () => { onDone && onDone(); }});
}

// The taunt this fight has earned after the boss's move, or null (always null for anyone who isn't a boss).
// b is the battle. What has been said is kept on it as plain lists, so a saved fight still loads.
export function nextBossTaunt(b){
  const set = b && b.enemy && BOSS_TALK[b.enemy.id];
  if(!set || !set.taunts) return null;
  const said = b.taunts || (b.taunts = []);
  b.bossTurns = (b.bossTurns || 0) + 1;
  const c = {boss: b.enemyMaxHp ? b.enemyHp / b.enemyMaxHp : 1, amy: state.amyMaxHp ? state.amyHp / state.amyMaxHp : 1,
    transformed: !!b.patternTransformed, down: !!b.knockedDown, turns: b.bossTurns};
  const rested = !b.lastTauntTurn || b.bossTurns - b.lastTauntTurn >= 2;
  const t = set.taunts.find(t => !said.includes(t.key) && (t.urgent || rested) && t.when(c));
  if(!t) return null;
  said.push(t.key); b.lastTauntTurn = b.bossTurns;
  return t;
}
