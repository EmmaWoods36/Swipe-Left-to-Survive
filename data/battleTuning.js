// Story battle pacing knobs (UAT Dec 13: "three uses of Girl, Stand Up! effectively ended the fight").
// Tune here, not in the engine. Per-enemy overrides go in `perEnemy` (by red flag id).
//
// finisherSteps   completed Amy turns (a regular attack, Check Receipts or calling a friend) needed before
//                 regular Amy's Girl, Stand Up! unlocks. The meter starts empty each fight and the finisher
//                 spends all of it, so it can never fire on turn one or twice in a row.
// enemySteps      enemy turns before a red flag's own big move (its `type: 'special'` move) is ready. When it
//                 is ready the game WARNS one turn ahead ("winding up…"), so Amy can answer: call Jade
//                 (shield) or Mia (soften the hit), clear Delusion with Check Receipts, or burst him first.
//
// Not covered here, on purpose: Goddess Amy's once-per-battle finisher and The Pattern's scripted first
// phase (its transformation meter and knockdown) keep their own rules.
export const BATTLE_TUNING = {
  finisherSteps: 3,
  enemySteps: 3,
  perEnemy: {
    // two_am: {finisherSteps: 3, enemySteps: 2},
  }
};

export function tuningFor(enemyId){
  return {...BATTLE_TUNING, ...((enemyId && BATTLE_TUNING.perEnemy[enemyId]) || {})};
}
