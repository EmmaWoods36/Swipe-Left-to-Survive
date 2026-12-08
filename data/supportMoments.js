// What actually happens when a support does their signature move: something funny,
// unhinged, but relatable, shown as one of the chaotic pop-ups. {E} = who gets hit.
const M = (icon, app, hl, en, ja) => ({icon, app, hl, t: [en, ja]});
export const SUPPORT_MOMENTS = {
  min: [
    M('👀', ['Min', 'ミン'], ['SIDE-EYE', '横目'], 'Min side-eyed {E} so hard their phone dropped to 1%.', 'ミンの横目が強すぎて、{E}のスマホの電池が1%に。'),
    M('🤫', ['Min', 'ミン'], ['…', '…'], 'Min said nothing for nine full seconds. {E} started apologizing to no one.', 'ミンは9秒間無言。{E}が誰にともなく謝り始めた。'),
    M('📵', ['Min', 'ミン'], ['LEFT ON READ', '既読スルー'], 'Min left {E} on read. In person. To their face.', 'ミンは{E}を既読スルーした。対面で。'),
    M('🧾', ['Min', 'ミン'], ['ONE WORD', '一言'], 'Min typed “ok.” with a period. {E} felt that in their spine.', 'ミンが「ok.」とピリオド付きで送信。{E}は背筋が凍った。')],
  malik: [
    M('🎙️', ['Malik', 'マリク'], ['REALITY CHECK', '現実チェック'], 'Malik read {E}’s texts out loud in a nature-documentary voice.', 'マリクが{E}のメッセージを動物ドキュメンタリーの声で朗読した。'),
    M('🤨', ['Malik', 'マリク'], ['BE SO FOR REAL', 'マジで言ってる？'], 'Malik asked “be so for real” and waited. {E} could not be so for real.', 'マリク「マジで言ってる？」。{E}はマジで言えなかった。'),
    M('📊', ['Malik', 'マリク'], ['PIE CHART', '円グラフ'], 'Malik pulled up a pie chart of {E}’s excuses. It was all one slice.', 'マリクが{E}の言い訳の円グラフを出した。全部同じ一切れ。')],
  jade: [
    M('💅', ['Jade', 'ジェイド'], ['GIRL. STAND UP.', '立ちな'], 'Jade fixed Amy’s edges mid-fight. The shine blinded {E}.', 'ジェイドが戦闘中にエイミーのエッジを整えた。輝きで{E}の目がくらんだ。'),
    M('👑', ['Jade', 'ジェイド'], ['HYPE WOMAN', '盛り上げ担当'], 'Jade hyped Amy up so loud the whole room clapped. {E} clapped too, confused.', 'ジェイドの全力応援で会場が拍手。{E}もつられて拍手した。'),
    M('🪞', ['Jade', 'ジェイド'], ['MIRROR', '鏡'], 'Jade handed Amy a mirror: “Look who you’re wasting this face on.”', 'ジェイドが鏡を渡した。「この顔を誰に無駄遣いしてんの」')],
  chloe: [
    M('🧾', ['Chloe', 'クロエ'], ['RECEIPTS', '証拠提出'], 'Chloe AirDropped 47 screenshots to everyone within 30 feet.', 'クロエが半径10m全員に47枚のスクショをAirDropした。'),
    M('🕵️‍♀️', ['Chloe', 'クロエ'], ['FBI MODE', 'FBIモード'], 'Chloe found {E}’s 2014 Tumblr. It was worse than anyone thought.', 'クロエが{E}の2014年のTumblrを発掘。想像以上にヤバかった。'),
    M('📌', ['Chloe', 'クロエ'], ['RED STRING', '赤い糸'], 'Chloe brought a corkboard with red string. It all connects to {E}.', 'クロエがコルクボードと赤い糸を持参。全部{E}につながってた。')],
  mia: [
    M('🍵', ['Mia', 'ミア'], ['SOFT RESET', 'ソフトリセット'], 'Mia put on lo-fi beats and handed Amy a matcha. {E} felt judged by the ambiance.', 'ミアがローファイを流して抹茶を渡した。{E}は空気に裁かれた気がした。'),
    M('🚫', ['Mia', 'ミア'], ['NO.', 'ダメ。'], 'Mia said “No.” Just “No.” {E} took 12 damage and a moment of reflection.', 'ミアは「ダメ」とだけ言った。{E}は12ダメージと反省の時間を受けた。'),
    M('🧸', ['Mia', 'ミア'], ['BLOCKED', 'ブロック'], 'Mia blocked {E} on Amy’s phone. And her own. And her mom’s.', 'ミアが{E}をエイミーのスマホでブロック。自分のでも。お母さんのでも。')]
};
// Arcade: red flags call another red flag as their wingman. {W} = the wingman.
export const WINGMAN_MOMENTS = [
  M('🍻', ['Wingman', 'ウィングマン'], ['WINGMAN', 'ウィングマン'], '{W} showed up uninvited and explained crypto to {E} for six minutes.', '{W}が呼ばれてもないのに現れ、{E}に6分間仮想通貨を語った。'),
  M('📸', ['Wingman', 'ウィングマン'], ['SOFT LAUNCH', 'ソフトローンチ'], '{W} posted a blurry pic of {E} with the caption “mine 🔒”.', '{W}が{E}のブレた写真を「俺の🔒」で投稿した。'),
  M('🚩', ['Wingman', 'ウィングマン'], ['RED FLAG PARADE', 'レッドフラッグ行進'], '{W} vouched for their friend. The vouching was the red flag.', '{W}が友達を保証した。その保証こそがレッドフラッグ。'),
  M('📞', ['Wingman', 'ウィングマン'], ['“u up?”', '「起きてる？」'], '{W} called {E} at 2 a.m. on speaker, on purpose.', '{W}が深夜2時、わざとスピーカーで{E}に電話した。')];
export function pickMoment(list){ return list[Math.floor(Math.random() * list.length)]; }
