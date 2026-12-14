// What people call each opponent in conversation, for jokes and battle text.
// The all-caps battle titles (e.g. "DERRICK, DARK HUMOR GUY") stay on the HP cards and VS screen.
// Taken from the speaker names in the pre-battle scenes (js/scenes/redFlagScenes.js).
// The Experimental Coworker is Ethan Parker (Amber, Dec 14: "His name is literally Ethan Parker"). He was "the Coworker"
// here and "Coworker" in his scenes until then.
export const CALL_NAMES = {
  love_bomber: ['Adrian', 'エイドリアン'], two_am: ['Jay', 'ジェイ'], preference: ['Connor', 'コナー'],
  coworker: ['Ethan', 'イーサン'], house_date: ['Terrence', 'テレンス'], demon: ['Dante', 'ダンテ'],
  broke_dreamer: ['Joey', 'ジョーイ'], millionaire: ['Marquis', 'マーカス'], body_bag: ['Reggie', 'レジー'],
  dark_humor: ['Derrick', 'デリック'], old_young: ['Victor', 'ヴィクター'], lucien_reservation_mirage: ['Lucien', 'ルシアン'],
  roman_industry_mystery: ['Roman', 'ローマン'], nico_boundary_pusher: ['Nico', 'ニコ'], blake_disruptor: ['Blake', 'ブレイク'],
  julian_softboi_savior: ['Julian', 'ジュリアン'], normal_fake: ['Evan', 'エヴァン'], ivy_mercer: ['Ivy', 'アイヴィー'],
  simone_brooks: ['Simone', 'シモーヌ'], camila_reyes: ['Camila', 'カミラ'],
  algorithm: ['The Algorithm', 'アルゴリズム'], pattern: ['The Pattern', 'パターン']
};
// enemy: a RED_FLAGS / GREEN_FLAGS / friend entry. Falls back to its own name.
export function callName(enemy, lang = 'en'){
  if(!enemy) return '';
  const c = CALL_NAMES[enemy.id];
  if(c) return lang === 'ja' ? c[1] : c[0];
  return lang === 'ja' ? (enemy.jaName || enemy.name) : enemy.name;
}
