// The story's ending: after Goddess Amy beats The Pattern. A quiet self-love follow-through
// instead of the generic victory box, then the Choose Yourself card and what's unlocked now.
// Draft by Claude for Amber to revise (Dec 2026).
import {state, sleepUntilMorning, autosave} from '../state.js';
import {setBackground} from '../assets.js';
import {playScene} from '../dialogueEngine.js';
import {showEndingCard, clearPushes} from './bestieEndings.js';
import {showMessage} from '../screens.js';

const tx = (en, ja) => state.lang === 'ja' ? ja : en;
const A = (en, ja, extra = {}) => ({character: 'amy', speaker: {en: 'Amy', ja: 'エイミー'}, text: {en, ja}, ...extra});
const N = (en, ja, extra = {}) => ({speaker: {en: 'Narrator', ja: 'ナレーター'}, text: {en, ja}, ...extra});

// repaired copies (the original PNGs have see-through specks); originals kept
const SLEEP = 'assets/cgs/story/cg_story_sleep_next_day_filled.webp';
// Amber's Dec 13 pictures: the mirrors, then the same couch and phone one last time
const MIRRORS = 'test/assets/cgs/story/cg_story_pattern_mirrors.webp';
const TAKEOUT = 'test/assets/cgs/story/cg_story_ending_takeout.webp';
const SCROLLING = 'test/assets/cgs/story/cg_story_ending_scrolling.webp';
const LOUNGING = 'test/assets/cgs/story/cg_story_ending_lounging.webp';
const DELETE_APP = 'test/assets/cgs/story/cg_story_ending_delete_loveloop.webp';

export const STORY_ENDING = {
  cg: 'assets/cgs/endings/cg_ending_choose_yourself_beach_filled.webp',
  kicker: {en: 'STORY COMPLETE', ja: 'ストーリー完結'},
  title: {en: 'CHOOSE YOURSELF', ja: '自分を選ぶ'},
  epigraph: {en: 'The right person doesn’t complete you. You were never incomplete.', ja: '運命の人は、あなたを完成させない。あなたは最初から、欠けてなんかいなかった。'},
  achievement: {id: 'story_clear', label: {en: 'STORY COMPLETE', ja: 'ストーリー完結'},
    name: {en: 'Choose Yourself', ja: '自分を選ぶ'},
    how: {en: 'Beat The Pattern.', ja: 'パターンを倒す。'},
    quip: {en: 'Deleted the app. Kept the girl.', ja: 'アプリは消した。自分は残した。'}},
  lines: [
    N('The Pattern came apart the way old habits do — slowly, then all at once.', 'パターンは、古い癖のようにほどけていった。ゆっくりと、そして一気に。'),
    A('I know you. I used to think you were love.', 'あなたを知ってる。ずっと、あなたが愛だと思ってた。', {cg: MIRRORS}),
    A('You were just familiar.', 'ただ、見慣れていただけ。'),
    N('The chains went quiet.', '鎖は静かになった。', {cg: false}),
    // five new lines for the four couch pictures (draft by Claude, Dec 14, for Amber to revise)
    N('Home. Same couch, same takeout, same phone waiting in her hand.', '家。いつものソファ、いつものテイクアウト、手の中で待っているいつものスマホ。', {cg: TAKEOUT, cgFit: 'whole'}),
    N('LoveLoop had new profiles ready for her. It always did.', 'LoveLoopは新しいプロフィールを用意していた。いつだってそうだった。', {cg: SCROLLING, cgFit: 'whole'}),
    A('Huh. I’m not even curious.', 'あれ。もう、気にもならない。', {cg: LOUNGING, cgFit: 'whole'}),
    N('Delete “LoveLoop”?', '「LoveLoop」を削除しますか？', {cg: DELETE_APP, cgFit: 'whole'}),
    A('Delete.', '削除。'),
    N('That night, Amy went to sleep with her phone face down. Again.', 'その夜、エイミーはスマホを伏せて眠った。また。', {cg: SLEEP}),
    N('This time, nothing came for her in the dark.', '今度は、暗闇の中から何も来なかった。'),
    N('She woke up to sunlight and zero notifications.', '目が覚めると、日差しと、通知ゼロの朝。', {cg: false, bg: 'bedroomDay'}),
    A('No app. No algorithm. No pattern.', 'アプリもない。アルゴリズムもない。パターンもない。'),
    A('Just me. And honestly? She’s kind of great.', 'ただの私。正直に言うと？　結構いい感じじゃない。'),
    N('She made her coffee exactly how she likes it, answered the group chat, and didn’t check who had viewed her profile.', '好きな通りにコーヒーを淹れて、グループチャットに返信して、誰がプロフィールを見たかは確認しなかった。'),
    N('For the first time in a long time, the person she was trying hardest to impress was herself.', '久しぶりに、一番喜ばせたい相手は、自分自身だった。'),
    N('Love could find her later. It knew where she lived.', '恋は後から見つけに来ればいい。どこに住んでるかは知ってるはず。')
  ]
};

// onDone: back to the map after the "what's unlocked" note
export function playStoryEnding(onDone){
  clearPushes();
  setBackground('pattern');
  playScene(STORY_ENDING.lines, {skippable: true, onComplete: () => { sleepUntilMorning(); autosave(); showEndingCard(STORY_ENDING, () => {
    showMessage(tx('The city is still here', '街はまだここにある'),
      tx('The story is complete — but Amy’s life isn’t over.\n• Versus (Arcade) is unlocked from the title screen, including online matches.\n• Green flags around the city might ask Amy to hang out now. No pressure.\n• Your friends, the Date Fit Studio and the boutique are all still open.',
         'ストーリーは完結。でもエイミーの人生は続く。\n• タイトル画面からバーサス（アーケード）が解放。オンライン対戦も。\n• 街のグリーンフラッグたちが、エイミーを誘ってくるかも。プレッシャーはなし。\n• 友だち、デートコーデスタジオ、ブティックはこれからも開いてる。'),
      [{label: tx('Back to the City', '街へ戻る'), className: 'primary', onClick: onDone}]);
  }); }});   // she slept through it: the ending lands on the next morning
}
