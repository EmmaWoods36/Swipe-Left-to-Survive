// Date endings: when Amy accepts a date, the plain "Date Accepted" box becomes the ending card
// over that person's picture. The words on the card are the ones the box already said; only the
// place names in the titles are new (taken from the pictures).
// Malik has his own full ending in bestieEndings.js. The story's ending is in storyEnding.js.
import {state} from '../state.js';
import {showEndingCard} from './bestieEndings.js';

const tx = (en, ja) => state.lang === 'ja' ? ja : en;

// One picture per person: the ones Amber kept on Dec 14, from every picture each of them had.
// (The card can still take turns between several: give showEndingCard a `cgs` list.)
// Full paths, written out: the test-copy builder looks for them literally.
export const DATE_ENDINGS = {
  min:     {place: {en: 'THE AQUARIUM', ja: '水族館'},              cg: 'test/assets/cgs/endings/cg_ending_min_aquarium_jellyfish.webp'},
  mia:     {place: {en: 'THE BEACHSIDE CAFE', ja: '海辺のカフェ'},  cg: 'test/assets/cgs/endings/cg_ending_mia_beach_cafe_sunset.webp'},
  andrew:  {place: {en: 'DINNER', ja: 'ディナー'},                  cg: 'test/assets/cgs/endings/cg_ending_andrew_dinner_black_blazer.webp'},
  james:   {place: {en: 'MOVIE NIGHT', ja: '映画の夜'},             cg: 'test/assets/cgs/endings/cg_ending_james_movie_casual.webp'},
  christy: {place: {en: 'SPA DAY', ja: 'スパの日'},                 cg: 'assets/cgs/endings/cg_ending_christy_spa.jpg'},
  xavier:  {place: {en: 'PLANETARIUM NIGHT', ja: 'プラネタリウムの夜'}, cg: 'assets/cgs/endings/cg_ending_xavier_planetarium.jpg'}
};

export const hasDateEnding = id => !!DATE_ENDINGS[id];

// who: the green-flag record ({id, name, jaName}). onDone() when the player continues.
export function playDateEnding(who, onDone){
  const E = DATE_ENDINGS[who && who.id];
  if(!E){ onDone && onDone(); return; }
  const ja = who.jaName || who.name;
  showEndingCard({
    cg: E.cg,
    kicker: {en: 'DATE ACCEPTED', ja: 'デート承諾'},
    title: {en: `${who.name.toUpperCase()} — ${E.place.en}`, ja: `${ja} —— ${E.place.ja}`},
    epigraph: {
      en: `Amy accepts because she wants to, not because she has to. It’s a date, not a contract: no labels, no pressure, no one rushing anything. ${who.name} texts to make sure she got home okay. That’s it. That’s the whole thing.`,
      ja: `エイミーは、そうしたいから受ける。義務だからではない。デートは契約じゃない。ラベルもプレッシャーも、急かす人もいない。${ja}は無事に帰れたか確認のメッセージをくれる。それだけ。それで全部。`
    }
  }, onDone);
}
