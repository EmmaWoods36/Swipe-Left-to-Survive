import {renderedArt} from './renderedSprites.js';
import {artId, isRetired} from './artAlias.js';
// Versus mode roster: everyone you can play as, their moves and how they unlock.
// Moves: kind 'attack' (damage), 'guard' (halves the next hit, builds hype),
// 'heal' (restores HP, twice per fight). Every fighter has one BIG MOVE that
// needs a full Hype meter and opens with their big-move cutscene.
//
// Unlock rules (Amber):
//  - Versus unlocks after you finish the story once.
//  - Amy and her friends are always playable.
//  - Green flags and red flags unlock only if you fought them in the story.
//  - Friends who are secret green flags (Malik, Min, Mia) unlock their
//    green-flag form only if you battled them as a green flag.
//  - The Algorithm and The Pattern unlock once you have beaten them.
import {RED_FLAGS} from './redFlags.js';

const M = (name, ja, kind, power, text = '') => ({name, ja, kind, power, text});

export const VERSUS_HP = 150;

const FIXED = [
  {id: 'amy', name: 'Amy', ja: 'エイミー', group: 'amy', art: 'assets/sprites/clean/amy/amy_idle.png', home: 'battle', color: '#ff7cc7',
    poses: true,
    moves: [M('Phone Punch', 'フォンパンチ', 'attack', 12), M('Kick of Discernment', '見極めキック', 'attack', 16),
      M('Boundary Slash', '境界線スラッシュ', 'attack', 20), M('Check Receipts', '証拠チェック', 'guard', 0)],
    big: M('Girl, Stand Up!', '立ち上がれ！', 'big', 46)},

  // friends: always playable
  {id: 'malik', name: 'Malik', ja: 'マリク', group: 'friend', color: '#4aa8ff', home: 'beachSunset',
    moves: [M('Be So For Real', 'マジで言ってる？', 'attack', 13), M('Reality Check', '現実チェック', 'attack', 17),
      M('Walk You to Your Car', '車まで送る', 'guard', 0), M('Bro Code Breaker', 'ブロコード破り', 'attack', 20)],
    big: M('Pull Up Energy', '迎えに行くエナジー', 'big', 45)},
  {id: 'min', name: 'Min', ja: 'ミン', group: 'friend', color: '#4aa8ff', home: 'cafe',
    moves: [M('Silent Side-Eye', '無言の横目', 'attack', 13), M('Read, No Reply', '既読スルー', 'attack', 16),
      M('Quiet Presence', '静かな存在感', 'heal', 18), M('One-Word Truth', '一言の真実', 'attack', 20)],
    big: M('The Long Pause', '長すぎる沈黙', 'big', 45)},
  {id: 'jade', name: 'Jade', ja: 'ジェイド', group: 'friend', color: '#4aa8ff', home: 'mallBg',
    moves: [M('Edges Laid', 'エッジ完璧', 'attack', 12), M('Read for Filth', '容赦ない指摘', 'attack', 18),
      M('Hype Woman', '最強の盛り上げ役', 'heal', 18), M('Main Character Walk', '主人公ウォーク', 'attack', 20)],
    big: M('Stand Up, Sis', '立ちな、シス', 'big', 46)},
  {id: 'chloe', name: 'Chloe', ja: 'クロエ', group: 'friend', color: '#4aa8ff', home: 'libraryDay',
    moves: [M('Screenshot', 'スクショ', 'attack', 12), M('Deep Search', '徹底調査', 'attack', 16),
      M('Group Chat Alert', 'グルチャ警報', 'guard', 0), M('Timeline Audit', 'タイムライン監査', 'attack', 20)],
    big: M('I Found Receipts', '証拠、見つけた', 'big', 45)},
  {id: 'mia', name: 'Mia', ja: 'ミア', group: 'friend', color: '#4aa8ff', home: 'cafe',
    moves: [M('No.', 'ダメ。', 'attack', 14), M('Absolutely Not', '絶対ムリ', 'attack', 18),
      M('Boundary Wall', '境界線の壁', 'guard', 0), M('Snack Break', 'おやつ休憩', 'heal', 18)],
    big: M('NO (Final Answer)', 'ダメ（最終回答）', 'big', 46)},

  // secret green-flag forms of friends: unlock by battling them as green flags
  {id: 'malik_gf', base: 'malik', name: 'Malik', ja: 'マリク', tag: ['Green Flag', 'グリーンフラッグ'], group: 'greenForm', color: '#3fd47a', home: 'beachSunset',
    moves: [M('Remembered Your Order', '注文を覚えてる', 'attack', 13), M('Shows Up On Time', '時間通りに来る', 'guard', 0),
      M('Plans the Whole Day', '一日まるごとプラン', 'attack', 18), M('Holds Your Bag', 'バッグを持つ', 'heal', 18)],
    big: M('Real Date Courage', '本気デートの勇気', 'big', 46)},
  {id: 'min_gf', base: 'min', name: 'Min', ja: 'ミン', tag: ['Green Flag', 'グリーンフラッグ'], group: 'greenForm', color: '#3fd47a', home: 'cafe',
    moves: [M('Remembers Everything', '全部覚えてる', 'attack', 13), M('Texts Back Instantly', '即レス', 'attack', 17),
      M('Soft Spot', 'やわらかい本音', 'heal', 18), M('Aquarium Tickets', '水族館のチケット', 'attack', 19)],
    big: M('Quiet Confession', '静かな告白', 'big', 46)},
  {id: 'mia_gf', base: 'mia', name: 'Mia', ja: 'ミア', tag: ['Green Flag', 'グリーンフラッグ'], group: 'greenForm', color: '#3fd47a', home: 'cafe',
    moves: [M('Behave', 'いい子にして', 'attack', 15), M('Matching Order', 'おそろいの注文', 'attack', 18),
      M('Saved You Dessert', 'デザート取っておいた', 'heal', 18), M('Corner Booth', '角のボックス席', 'guard', 0)],
    big: M('Behave for Dessert', 'いい子にしたらデザート', 'big', 46)},

  // green flags: unlock by fighting them in the story
  {id: 'xavier', name: 'Xavier', ja: 'ザビエル', group: 'green', color: '#3fd47a', home: 'libraryDay',
    moves: [M('Thoughtful Recommendation', '気の利いたおすすめ', 'attack', 13), M('Annotated Margins', '余白の書き込み', 'attack', 16),
      M('Quiet Study Date', '静かな勉強デート', 'heal', 18), M('Due Date Reminder', '返却日リマインド', 'attack', 19)],
    big: M('Planetarium Night', 'プラネタリウムの夜', 'big', 45)},
  {id: 'james', name: 'James', ja: 'ジェームズ', group: 'green', color: '#3fd47a', home: 'barNight',
    moves: [M('Fries and Follow-Through', 'ポテトと有言実行', 'attack', 13), M('Texts When Home', '帰宅連絡', 'attack', 16),
      M('Designated Driver', '送迎担当', 'guard', 0), M('Bar Trivia Sweep', 'クイズ総なめ', 'attack', 20)],
    big: M('Movie Night Marathon', '映画マラソンの夜', 'big', 45)},
  {id: 'andrew', name: 'Andrew', ja: 'アンドリュー', group: 'green', color: '#3fd47a', home: 'parkSunset',
    moves: [M('Steady Pace', 'ちょうどいいペース', 'attack', 12), M('Sunday Jog', '日曜ジョグ', 'attack', 17),
      M('Extra Water Bottle', '予備の水', 'heal', 18), M('Dog Park Charm', 'ドッグパークの魅力', 'attack', 19)],
    big: M('A Reservation That Exists', 'ちゃんと存在する予約', 'big', 46)},
  {id: 'christy', name: 'Christy', ja: 'クリスティ', group: 'green', color: '#3fd47a', home: 'cafe',   // the Beachside Café is her place (Amber)
    moves: [M('Spa Date Invitation', 'スパデートのお誘い', 'attack', 13), M('Honest Compliment', '正直なほめ言葉', 'attack', 18),
      M('Herbal Tea Calm', 'ハーブティーの落ち着き', 'guard', 0), M('Face Mask Truce', 'パック休戦', 'heal', 18)],
    big: M('Full Spa Day', '丸一日スパ', 'big', 46)}
];

// red flags: built from their story data (bosses excluded)
const BOSS_IDS = ['algorithm', 'pattern'];
const RED = Object.values(RED_FLAGS)
  .filter(e => !isRetired(e.id))   // Roman Vega is out of play (data/artAlias.js)
  .map(e => {
    const boss = BOSS_IDS.includes(e.id);
    const normals = (e.moves || []).filter(a => a.type !== 'special' && !a.ghost);
    const special = (e.moves || []).find(a => a.type === 'special') || {name: 'Red Flag Rush', jaName: 'レッドフラッグ・ラッシュ'};
    const extra = e.id === 'pattern' ? {name: 'The Old Song Plays', jaName: 'あの歌が流れる'} : e.id === 'algorithm' ? {name: 'Doomscroll', jaName: '無限スクロール'} : {name: 'Mixed Signals', jaName: '曖昧なシグナル'};
    const a1 = normals[0] || extra, a2 = normals[1] || (a1 === extra ? {name: 'Mixed Signals', jaName: '曖昧なシグナル'} : extra);
    return {id: e.id, name: e.name, ja: e.jaName, className: e.className, jaClassName: e.jaClassName, group: boss ? 'boss' : 'red', color: boss ? '#a14dff' : '#ff4060',
      home: e.bg || 'battle', flip: true, heavy: e.id === 'pattern',
      moves: [M(a1.name, a1.jaName || a1.name, 'attack', 13), M(a2.name, a2.jaName || a2.name, 'attack', 17),
        boss ? M(e.id === 'pattern' ? 'Familiar Feeling' : 'Shadowban', e.id === 'pattern' ? '懐かしい感覚' : 'シャドウバン', 'guard', 0) : M('Deflect Accountability', '責任転嫁', 'guard', 0),
        boss ? M(e.id === 'pattern' ? 'Rewrite the Memory' : 'Push Notification', e.id === 'pattern' ? '記憶の書き換え' : 'プッシュ通知', 'heal', 18) : M('“I’ve Been Going Through a Lot”', '「最近いろいろあって」', 'heal', 18)],
      big: M(special.name, special.jaName || special.name, 'big', 45)};
  });

export const VERSUS_ROSTER = [...FIXED, ...RED.filter(f => f.group === 'red'), ...RED.filter(f => f.group === 'boss')];
export const ROSTER_BY_ID = Object.fromEntries(VERSUS_ROSTER.map(f => [f.id, f]));

// How a picture is framed on a pick-screen card when the usual framing does not suit it. The usual framing (css: 230%
// of the card's width, top of the picture near the top of the card) assumes a 1024x1536 picture with the figure standing
// in the middle third. Andrew's is cut tight round him (467x1426), so the same rule zoomed in more than twice as far:
// Amber, Dec 14: "he's too damn close to the camera... way too close to the screen compared to everybody else."
// size 106% makes his figure exactly as tall on the card as Xavier's, James's and Christy's; -4% puts the top of his
// hair where theirs is.
export const CARD_FRAMES = {
  'assets/sprites/clean/fullbody/andrew.png': {size: '106% auto', pos: '50% -4%'},
  // Jay's Dec 14 picture is a tall three-quarter figure (1044x1507); the other red flags' are wide full-body poses
  // (1024x749), and their rule (150% of the card's width) turned him into a close-up. 68% gives him a head the size of theirs.
  'test/assets/sprites/clean/talk_dec14/two_am.png': {size: '68% auto', pos: '50% 16%'}
};
export function fighterArt(f){
  const id = f.base || f.id;
  if(!f.base && renderedArt(id)) return renderedArt(id);   // previewed/approved 3D-rendered set
  if(f.art) return f.art;
  if(f.group === 'red' || f.group === 'boss') return `assets/sprites/clean/battle/${artId(id, 'battle')}.png`;
  return `assets/sprites/clean/fullbody/${id}.png`;
}
