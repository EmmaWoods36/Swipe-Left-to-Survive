// THE CITY IS THE PREPARATION LAYER.
// What Amy does with her afternoon carries into the next fight. Each kind of activity has
// one job, and each has a daily cap so nothing can be farmed:
//   Food     -> HP now. Cheap food is useful; the fancy meal heals more but is a choice.
//               Two healing meals a day; after that she's full.
//   Friends  -> Group Chat meter + one support effect for the NEXT fight (one per day).
//   Quiet    -> Composure for the next fight: Delusion builds slower and the first hit
//               lands softer. Reading, a walk, the beach. Doesn't stack, doesn't heal.
//   Work     -> Soft Life Funds for daylight (handled at the office).
// Sleep is partial recovery (+50% max HP). A lost fight retries from the morning.
import {state} from './state.js';
import {tx} from './localization.js';

const MEALS_PER_DAY = 2;

export function prep(){
  if(!state.prep) state.prep = {day: -1, meals: 0, friend: false, quiet: false, buffs: {}};
  const p = state.prep;
  if(p.day !== state.day){ p.day = state.day; p.meals = 0; p.friend = false; p.quiet = false; }
  if(!p.buffs) p.buffs = {};
  return p;
}

const pct = n => Math.round(state.amyMaxHp * n);
const tierOf = price => price <= 120 ? .15 : price <= 400 ? .25 : .4;
// Drinks (Amber, Dec 14: "cafe drinks should restore HP, but not as much as restaurant food. Only a little bit").
// A drink gives 5% of her max HP, a third of the smallest meal. It doesn't use up one of her two healing meals; the
// first three drinks of the day heal, so tea can't stand in for dinner.
const DRINK_HP = .05, DRINKS_PER_DAY = 3;
export const drinkTag = () => `+${Math.round(DRINK_HP * 100)}% HP`;
export function sip(){
  const p = prep();
  if(p.drinksDay !== state.day){ p.drinksDay = state.day; p.drinks = 0; }
  if(p.drinks >= DRINKS_PER_DAY) return tx('Refreshing, but drinks won’t heal any more today.', 'おいしいけれど、今日はもう飲み物では回復しない。');
  const before = state.amyHp;
  state.amyHp = Math.min(state.amyMaxHp, state.amyHp + pct(DRINK_HP));
  p.drinks++;
  return tx(`HP +${state.amyHp - before} (${state.amyHp}/${state.amyMaxHp}).`, `HP +${state.amyHp - before}（${state.amyHp}/${state.amyMaxHp}）。`);
}
// Shown on menu buttons so the choice is clear before paying.
export const foodTag = price => `+${Math.round(tierOf(price) * 100)}% HP${tierOf(price) >= .4 ? ' · ' + tx('Peace','ピース') : ''}`;

// Food: heal by how much of a meal it is. Returns a line to show the player.
export function eat(price){
  const p = prep();
  if(p.meals >= MEALS_PER_DAY) return tx('Amy’s full. Food won’t heal any more today.', 'エイミーはお腹いっぱい。今日はこれ以上食べても回復しない。');
  const tier = tierOf(price);
  const before = state.amyHp;
  state.amyHp = Math.min(state.amyMaxHp, state.amyHp + pct(tier));
  p.meals++;
  if(tier >= .4) state.peace = Math.min(100, (state.peace || 50) + 10);
  const healed = state.amyHp - before;
  const left = MEALS_PER_DAY - p.meals;
  return tx(`HP +${healed} (${state.amyHp}/${state.amyMaxHp}).${tier >= .4 ? ' Peace +10.' : ''} ${left ? `${left} more healing meal today.` : 'That’s her last healing meal today.'}`,
            `HP +${healed}（${state.amyHp}/${state.amyMaxHp}）。${tier >= .4 ? 'ピース+10。' : ''}${left ? `今日はあと${left}回、食事で回復できる。` : '今日、食事で回復できるのはこれが最後。'}`);
}

// What each friend sets up for the next fight (Malik's anti-Delusion role is the model).
export const FRIEND_PREP = {
  malik: {icon: '🧠', t: ['Malik’s reality check: next fight, Delusion builds 40% slower.', 'マリクの現実チェック：次の戦闘は妄想のたまり方が40%遅い。']},
  min:   {icon: '👀', t: ['Min’s side-eye training: Amy’s first attack next fight hits 25% harder.', 'ミンの横目トレーニング：次の戦闘の最初の攻撃が25%アップ。']},
  jade:  {icon: '💅', t: ['Jade hyped her up: next fight starts with a +10% max HP shield.', 'ジェイドの全力応援：次の戦闘は最大HPの10%分のシールド付き。']},
  chloe: {icon: '🧾', t: ['Chloe pulled receipts in advance: next fight starts with +2 receipts.', 'クロエが先に証拠集め：次の戦闘は証拠+2から。']},
  mia:   {icon: '🍵', t: ['Mia’s soft reset: next fight, the first hit Amy takes is halved.', 'ミアのソフトリセット：次の戦闘で最初に受けるダメージが半分。']}
};

export function hangOut(friendId){
  const p = prep(), f = FRIEND_PREP[friendId];
  if(!f) return null;
  if(p.friend) return tx('Good talk. (Friend prep is once a day; the next fight is already set up.)', 'いい話ができた。（友達の準備は1日1回。次の戦闘の準備はもう済んでる。）');
  p.friend = true;
  state.groupChat = Math.min(100, (state.groupChat || 0) + 15);
  p.buffs.friend = friendId;
  return tx(`Group Chat +15. ${f.t[0]}`, `グルチャ+15。${f.t[1]}`);
}

// Quiet time: composure for the next fight. Non-stacking, once a day.
export function quietTime(){
  const p = prep();
  if(p.quiet) return tx('Nice and quiet. (Composure is once a day.)', '静かでいい時間。（落ち着きの効果は1日1回。）');
  p.quiet = true;
  const had = !!p.buffs.composed;
  p.buffs.composed = true;
  return had ? tx('Still composed for the next fight (it doesn’t stack).', '次の戦闘に向けてまだ落ち着いている（重ならない）。')
             : tx('Composed: next fight, Delusion builds 20% slower and the first hit lands 30% softer.', '落ち着いた：次の戦闘は妄想のたまり方が20%遅く、最初の被ダメージ30%ダウン。');
}

// Short labels for the HUD so the player can see what's set up.
export function prepChips(){
  const b = prep().buffs, out = [];
  if(b.friend && FRIEND_PREP[b.friend]) out.push(FRIEND_PREP[b.friend].icon);
  if(b.composed) out.push('🧘');
  return out;
}

// Called when a story fight starts: applies and clears what the afternoon set up.
// Returns lines for the battle log.
export function applyPrep(battle){
  const p = prep(), b = p.buffs, lines = [];
  if(b.composed){
    battle.delusionMult = Math.min(battle.delusionMult || 1, .8);
    battle.softenNextHit = Math.max(battle.softenNextHit || 0, .3);
    lines.push(tx('🧘 Composed: Delusion builds slower, first hit softened.', '🧘 落ち着き：妄想がたまりにくく、最初の被ダメージ軽減。'));
  }
  if(b.friend){
    const id = b.friend;
    if(id === 'malik') battle.delusionMult = Math.min(battle.delusionMult || 1, .6);
    if(id === 'min') battle.boostNext = Math.max(battle.boostNext || 0, 1.25);
    if(id === 'jade') battle.shield = (battle.shield || 0) + pct(.1);
    if(id === 'chloe') state.redFlagData = (state.redFlagData || 0) + 2;
    if(id === 'mia') battle.softenNextHit = Math.max(battle.softenNextHit || 0, .5);
    if(FRIEND_PREP[id]) lines.push(`${FRIEND_PREP[id].icon} ${tx(...FRIEND_PREP[id].t)}`);
  }
  p.buffs = {};
  return lines;
}
