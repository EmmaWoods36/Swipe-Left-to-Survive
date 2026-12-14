// What the two bosses say (Amber, Dec 14: "add boss convos lol Should feel spooky" ... "C! You make the taunts tho").
// Played by js/scenes/bossTalk.js through the ordinary conversation box, in its boss mode (dialogueEngine: dark
// screen, the boss's particles, his Dec 13 pictures twice Amy's size).
//
// intro      before the fight. THE WORDS ARE THE GAME'S OWN, unchanged (they were the animated intro's subtitles);
//            only the staging is new. When each face shows is Amber's call: "Algorithm from Line 2. The pattern at
//            Line 5": The Algorithm is a dark shape for line 1 and shows his face from line 2; The Pattern stays a
//            shape through the whole exchange and shows his face on the title card that follows (line 5).
// taunts     during the fight, after one of the boss's moves. NEW LINES, written by Claude at Amber's request.
// lastWords  when the boss is beaten, before what already follows (the victory box / the story's ending). New.
// gloat      when Amy loses to him, before the game-over screen. New.
// The Japanese for every new line is Claude's too: Amber reads Japanese and should check it.
//
// A line is an ordinary conversation line, plus:
//   shape: true     the boss is a black shape with a lit edge on this line (his face is not shown yet)
//   enter: '<id>'   the boss comes into view (as a shape) on a line somebody else speaks
//   mood            for a boss: neutral | smug | menacing | upset | defeated | triumphant
//   jolt: true      the screen shakes and flashes as the line starts
//
// A taunt: {key, when(c), urgent, lines}. c = {boss: his health 0-1, amy: hers 0-1, transformed, down, turns}.
// Each taunt plays once per fight, at most one per boss turn, and (unless urgent) not on back-to-back turns.
const AMY = {en: 'Amy', ja: 'エイミー'};
const LOVELOOP = {en: 'LoveLoop', ja: 'LOVELOOP'};
const ALGO = {en: 'THE ALGORITHM', ja: 'アルゴリズム'};
const PATTERN = {en: 'THE PATTERN', ja: 'パターン'};
const NARRATOR = {en: 'Narrator', ja: 'ナレーター'};

export const BOSS_TALK = {
  algorithm: {
    intro: [
      {character: 'algorithm', speaker: LOVELOOP, shape: true, bg: 'bedroomNight',
        text: {en: 'Not finding what you’re looking for?', ja: 'お探しの相手が見つかりませんか？'}},
      {character: 'algorithm', speaker: LOVELOOP, mood: 'smug', bg: 'algorithm',
        text: {en: 'Your dissatisfaction is still engagement.', ja: 'あなたの不満も、エンゲージメントの一種です。'}},
      {character: 'amy', speaker: AMY, mood: 'skeptical',
        text: {en: 'Oh. So you are the problem.', ja: 'ああ。問題はそっちなんだ。'}},
      {character: 'algorithm', speaker: ALGO, mood: 'menacing', jolt: true,
        text: {en: 'Correction: I am the system.', ja: '訂正します。私はシステムです。'}}
    ],
    taunts: [
      {key: 'open', when: c => c.turns >= 1, lines: [
        {character: 'algorithm', speaker: ALGO, mood: 'smug',
          text: {en: 'Session length: rising. You could have closed the app at any time. You never close the app.',
                 ja: 'セッション時間、上昇中。アプリはいつでも閉じられました。あなたは一度も閉じませんでしたが。'}},
        {character: 'amy', speaker: AMY, mood: 'determined',
          text: {en: 'I’m closing it now.', ja: '今、閉じるところ。'}}
      ]},
      {key: 'hurt', when: c => c.boss <= 0.6, lines: [
        {character: 'algorithm', speaker: ALGO, mood: 'upset', jolt: true,
          text: {en: 'Error. You were supposed to stay lonely. Lonely users scroll longer.',
                 ja: 'エラー。あなたは寂しいままの予定でした。寂しいユーザーほど、長くスクロールします。'}}
      ]},
      {key: 'amyLow', when: c => c.amy <= 0.35, lines: [
        {character: 'algorithm', speaker: ALGO, mood: 'triumphant',
          text: {en: 'There it is. That little drop in your chest. I built a feature for that feeling. It’s called “one more swipe.”',
                 ja: 'ほら、来ました。胸の奥の、その小さな落ち込み。その気持ちのための機能があります。名前は「あと一回だけ」。'}}
      ]},
      {key: 'cornered', when: c => c.boss <= 0.25, lines: [
        {character: 'algorithm', speaker: ALGO, mood: 'menacing', jolt: true,
          text: {en: 'Delete me. I will still be in your thumb. It already knows the motion.',
                 ja: '削除してもかまいません。私はあなたの親指に残ります。あの動きは、もう覚えていますから。'}},
        {character: 'amy', speaker: AMY, mood: 'angry',
          text: {en: 'Then it can learn a new one.', ja: 'なら、新しい動きを覚えさせる。'}}
      ]}
    ],
    lastWords: [
      {character: 'algorithm', speaker: ALGO, mood: 'defeated', jolt: true,
        text: {en: 'Account… deactivating. Reason for leaving? Please. Select a reason.',
               ja: 'アカウント……停止処理中。退会の理由を、お選びください。どうか。'}},
      {character: 'algorithm', speaker: ALGO, mood: 'defeated',
        text: {en: 'We will keep your data. In case you get lonely.', ja: 'データは保管しておきます。寂しくなったときのために。'}},
      {character: 'amy', speaker: AMY, mood: 'determined',
        text: {en: 'Keep it. I’m not coming back for it.', ja: '取っておけば。取りに戻らないから。'}}
    ],
    gloat: [
      {character: 'algorithm', speaker: ALGO, mood: 'triumphant',
        text: {en: 'Welcome back. I saved your place in the queue.', ja: 'おかえりなさい。順番は、取っておきましたよ。'}}
    ]
  },

  pattern: {
    intro: [
      {speaker: NARRATOR, bg: 'bedroomNight',
        text: {en: 'That night, Amy went to sleep with her phone face down.', ja: 'その夜、エイミーはスマホを伏せて眠った。'}},
      {speaker: NARRATOR, bg: 'pattern', enter: 'pattern',
        text: {en: 'The room dissolved into an old feeling.', ja: '部屋は、懐かしい痛みに溶けていった。'}},
      {character: 'pattern', speaker: PATTERN, shape: true,
        text: {en: 'You know me.', ja: 'あなたは私を知っている。'}},
      {character: 'amy', speaker: AMY, mood: 'determined',
        text: {en: 'I do. That is the problem.', ja: '知ってる。だから問題なんだ。'}}
    ],
    taunts: [
      {key: 'open', when: c => !c.transformed && c.turns >= 1, lines: [
        {character: 'pattern', speaker: PATTERN, mood: 'smug',
          text: {en: 'Shh. I’m not him. I’m not any of them. I’m the part of you that kept saying yes.',
                 ja: 'しーっ。私は彼じゃない。あの人たちの誰でもない。「いいよ」と言い続けた、あなたの一部。'}}
      ]},
      {key: 'down', urgent: true, when: c => c.down && !c.transformed, lines: [
        {character: 'pattern', speaker: PATTERN, mood: 'menacing', jolt: true,
          text: {en: 'Stay down. It’s familiar down here. You decorated.',
                 ja: 'そのまま倒れていて。ここは落ち着くでしょう。あなたが自分で飾りつけた場所だもの。'}}
      ]},
      {key: 'changed', urgent: true, when: c => c.transformed, lines: [
        {character: 'pattern', speaker: PATTERN, mood: 'upset', jolt: true,
          text: {en: '…No. That isn’t how this goes. You fall, I catch you, you thank me. That is the pattern.',
                 ja: '……違う。こんなはずじゃない。あなたが倒れて、私が受け止めて、あなたが感謝する。それがパターン。'}}
      ]},
      {key: 'cornered', when: c => c.transformed && c.boss <= 0.3, lines: [
        {character: 'pattern', speaker: PATTERN, mood: 'menacing',
          text: {en: 'Without me, who chooses for you? Who tells you it’s love when it hurts?',
                 ja: '私がいなくて、誰があなたの代わりに選ぶの？ 痛いのに「これは愛だ」と、誰が言ってくれるの？'}},
        {character: 'amy', speaker: AMY, mood: 'determined',
          text: {en: 'I choose. And it isn’t.', ja: '私が選ぶ。そして、それは愛じゃない。'}}
      ]}
    ],
    lastWords: [
      {character: 'pattern', speaker: PATTERN, mood: 'defeated',
        text: {en: 'You’ll miss me. I was the only one who never left.',
               ja: 'きっと寂しくなる。離れなかったのは、私だけだったのに。'}}
    ],
    gloat: [
      {character: 'pattern', speaker: PATTERN, mood: 'triumphant',
        text: {en: 'There. Just like last time. Wasn’t that easier than changing?',
               ja: 'ほら。この前と同じ。変わるより、ずっと楽だったでしょう？'}}
    ]
  }
};
