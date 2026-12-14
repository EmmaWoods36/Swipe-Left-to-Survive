// Story-mode loss: Amy ends up in a toxic relationship. Black screen, unsettling
// lines type out one by one (different every time), then LoveLoop offers its own
// way out: "Undo last swipe?" Taking it puts her back in her own bed at the start
// of the same day, full HP, with another chance.
// (Dec 14, Amber: this replaces the old "WAKE UP. / WAKE UP, AMY." ending. After a
// loss to The Pattern or The Algorithm her friends reach her first: three messages
// buzz in through the dark, then the same offer.)
//
// The order on screen (Amber, Dec 14): GAME OVER. Amy ended up in a toxic relationship.
// Then something about the person she just lost to. THEN "Undo last swipe?".
// So the last two lines are always about that person (one with their name, one built on
// their own catchphrase from data/redFlags.js), and the last of them stays on screen
// above the offer instead of being wiped when it appears.
import {state} from '../state.js';
import {AudioManager} from '../audioManager.js';
import {RED_FLAGS} from '../../data/redFlags.js';

const L = (en, ja) => state.lang === 'ja' ? ja : en;

const LINES = [
  ['He said it was just a phase.', 'ただの一時期だと彼は言った。'],
  ['Three months later, she stopped seeing her friends.', '三か月後、彼女は友だちに会わなくなった。'],
  ['The group chat went quiet.', 'グループトークは静かになった。'],
  ['“You’re overreacting,” he said. She believed him.', '「大げさだよ」と彼は言った。彼女は信じた。'],
  ['She apologized for things she didn’t do.', '彼女はしていないことまで謝った。'],
  ['Her phone lit up at 2 A.M. She always answered.', '午前2時にスマホが光る。彼女はいつも出た。'],
  ['Six months later, she didn’t recognize her own laugh.', '半年後、自分の笑い声がわからなくなった。'],
  ['“No one else would put up with you.”', '「お前に耐えられるのは俺だけだ」'],
  ['The red flags became wallpaper.', 'レッドフラッグは壁紙になった。'],
  ['She deleted LoveLoop. He reinstalled it for her.', '彼女はLoveLoopを消した。彼が入れ直した。'],
  ['Every “sorry” had a sequel.', 'どの「ごめん」にも続きがあった。'],
  ['Malik texted, “you good?” She left him on read.', 'マリクから「大丈夫？」。彼女は既読スルーした。'],
  ['She stopped wearing the jacket he didn’t like.', '彼が嫌いなジャケットを、彼女は着なくなった。'],
  ['Her boundaries became “suggestions.”', '彼女の境界線は「提案」になった。'],
  ['A year passed. It felt like one long night.', '一年が過ぎた。長い一夜のようだった。']
];
// {N}: who she lost to, by first name (data/callNames.js: "Terrence", not "House Date Economist").
// {he}/{He}: he or she by that person's gender in data/redFlags.js ("they" if it isn't given),
// so Ivy, Simone and Camila are no longer called "he".
const NAMED = [
  ['{N} said {he}’d change.', '{N}は変わると言った。'],
  ['She made {N} her whole personality.', '彼女は{N}を自分のすべてにした。'],
  ['{N} moved in. {He} never paid rent.', '{N}が引っ越してきた。家賃は一度も払わなかった。'],
  ['{N} kept the receipts. Just not the good ones.', '{N}は証拠を取っておいた。都合のいいものだけ。']
];
// Built on the opponent's own catchphrase ({Q}: `quote` in data/redFlags.js), so the last thing on screen is
// unmistakably about the person she just fought.
const QUOTED = [
  ['Every argument ended the same way: “{Q}”', 'どの口げんかも、同じ一言で終わった。「{Q}」'],
  ['“{Q}” It stopped sounding like a red flag.', '「{Q}」それはもう、レッドフラッグに聞こえなくなっていた。'],
  ['A year in, she could hear it coming: “{Q}”', '一年たつころには、言われる前からわかった。「{Q}」']
];
// The catchphrases exist in English only in the data. These Japanese versions are Claude's (Dec 14) and are waiting
// for Amber's eye; a character missing here shows the English phrase inside the Japanese sentence.
const QUOTE_JA = {
  two_am: '今なにしてる？', preference: 'ただの好みだよ。', coworker: '職場で、俺たちすごく通じ合ってるよね。',
  house_date: 'うちのソファがあるのに、なんで出かけるの？', demon: '今はただ、自分の中の悪魔と戦ってるんだ。',
  broke_dreamer: '金欠じゃない。成功する前なだけ。', millionaire: 'お金の話は好きじゃないんだ。', body_bag: '怖がらないで。',
  dark_humor: '冗談も通じないの？', old_young: '年のわりに大人っぽいね。', lucien_reservation_mirage: 'いい店、知ってるんだ。',
  roman_industry_mystery: '仕事のことは、ちょっと言えないんだ。', nico_boundary_pusher: '落ち着けって、ふざけてるだけだよ。',
  blake_disruptor: 'すごく大きなものを作ってるんだ。', julian_softboi_savior: '君の気持ちに寄り添いたいんだ。',
  love_bomber: '俺ほど君を愛せるやつはいない。君は俺のもの。永遠に。', ivy_mercer: '「一貫性」って、重たい言葉だよね。',
  simone_brooks: 'じゃあ、ここにいる資格を証明して。', camila_reyes: '顔が写ってなきゃ、証拠もなし。', normal_fake: '正直すぎるだけだよ。'
};

// Losing to a boss gets its own ending (with an optional illustration Amber can drop in).
const BOSS = {
  algorithm: {
    img: 'assets/gameover/algorithm_loss.png',
    title: ['STUCK IN THE LOOP', 'ループから抜け出せない'],
    sub: ['The Algorithm owns your attention.', 'アルゴリズムがあなたの注意を支配している。'],
    lines: [
      ['You deleted LoveLoop.', 'LoveLoopを削除した。'],
      ['Two days later, you downloaded it again.', '二日後、また入れ直した。'],
      ['Just to check. Just for a minute.', 'ちょっと見るだけ。一分だけ。'],
      ['It was 3 A.M. You were still swiping.', '午前3時。まだスワイプしていた。'],
      ['The Algorithm knew you’d come back. It always knows.', 'アルゴリズムは戻ってくると知っていた。いつだって知っている。']
    ]
  },
  pattern: {
    img: 'assets/gameover/pattern_loss.png',
    title: ['SAME STORY', 'いつもの物語'],
    sub: ['The Pattern won.', 'パターンの勝ち。'],
    lines: [
      ['Different face. Same story.', '顔は違う。話は同じ。'],
      ['You kept choosing what felt familiar, and calling it love.', '慣れた痛みを選び続けて、それを愛と呼んだ。'],
      ['You didn’t believe you deserved better, so you never looked for it.', 'もっといい扱いを受けていいと信じられなかったから、探しもしなかった。'],
      ['The Pattern never had to chase you.', 'パターンは追いかける必要もなかった。'],
      ['You kept walking back to it.', 'あなたが自分から戻っていったから。']
    ]
  }
};

const FRIENDS = [['MALIK', 'マリク', 'you good?', '大丈夫？'], ['JADE', 'ジェイド', 'Answer your phone.', '電話に出て。'], ['CHLOE', 'クロエ', 'We’re outside.', '外にいるよ。']];
// The way out of the game-over screen. slot: the empty element under the last line. friends: boss losses only.
function offerUndo(root, slot, onWake, {friends = false} = {}){
  let gone = false, auto = 0, armed = 0;
  const leave = () => {
    if(gone) return; gone = true; clearTimeout(auto);
    try{ AudioManager.playSfx('swipe'); }catch(e){}
    const card = slot.querySelector('.to-undo');
    if(card){ card.classList.add('done'); card.querySelector('b').textContent = L('Swipe undone.', 'スワイプを取り消しました。'); }
    setTimeout(() => root.classList.add('flash'), 550);
    setTimeout(() => { root.remove(); onWake && onWake(); }, 1250);
  };
  const offer = () => {
    if(gone) return;
    const card = document.createElement('div'); card.className = 'to-undo';
    card.innerHTML = `<small>♥ LOVELOOP</small><b>${L('Undo last swipe?', '最後のスワイプを取り消しますか？')}</b><button type="button">↩ ${L('Undo', '取り消す')}</button>`;
    slot.append(card);
    try{ AudioManager.playSfx('notification'); }catch(e){}
    const btn = card.querySelector('button');
    btn.addEventListener('click', e => { e.stopPropagation(); leave(); });
    // a tap anywhere takes it too (there is no other way on from here), but not a tap still in flight from the lines
    armed = performance.now() + 700;
    root.addEventListener('click', () => { if(performance.now() > armed) leave(); });
    try{ btn.focus({preventScroll: true}); }catch(e){}
    auto = setTimeout(leave, 12000);
  };
  // GAME OVER and the line under it stay on screen above the offer
  if(!friends) return void setTimeout(offer, 600);
  const chat = document.createElement('div'); chat.className = 'to-chat'; slot.append(chat);
  FRIENDS.forEach(([en, ja, textEn, textJa], k) => setTimeout(() => {
    if(gone) return;
    const m = document.createElement('div'); m.className = 'to-msg';
    const who = document.createElement('i'); who.textContent = L(en, ja); m.append(who, L(textEn, textJa)); chat.append(m);
    try{ AudioManager.playSfx('notification'); }catch(e){}
  }, 600 + k * 1100));
  setTimeout(offer, 600 + FRIENDS.length * 1100 + 500);
}

export function playToxicGameOver({enemyName = '', enemyId = '', reason = 'hp'} = {}, onWake){
  if(BOSS[enemyId]) return playBossGameOver(BOSS[enemyId], enemyId, onWake);
  const stage = document.getElementById('stage');
  if(!stage){ onWake && onWake(); return; }
  try{ AudioManager.playSceneMusic('defeat'); }catch(e){}
  // Four lines. Two general ones first (a time-has-passed line, then one more), then the two about the person she just lost to:
  // one with their name, and last one built on their own catchphrase. That last line stays up for the offer.
  const foe = RED_FLAGS[enemyId] || {};
  const he = foe.gender === 'female' ? 'she' : foe.gender === 'male' ? 'he' : 'they', He = he[0].toUpperCase() + he.slice(1);
  // the general lines that say "he" are only for a man
  const general = LINES.filter(([en]) => foe.gender === 'male' || !/\b(he|him|his)\b/i.test(en));
  const pick = list => list[Math.floor(Math.random() * list.length)];
  // The first line is always one where time has passed ("Six months later, she didn't recognize her own laugh."):
  // the beat Amber remembered from her own playthrough (Dec 14). Then one other general line.
  const later = general.filter(([en]) => /^(Three months later|Six months later|A year passed)/.test(en));
  const opener = later.length ? pick(later) : pick(general);
  const pool = [opener, ...general.filter(l => l !== opener).sort(() => Math.random() - .5).slice(0, 1)];
  // enemyName is what people call them ("Terrence"; "the Coworker" has no first name in the story yet), so it gets a
  // capital when it opens the sentence
  const Name = enemyName.charAt(0).toUpperCase() + enemyName.slice(1);
  if(enemyName){ const n = pick(NAMED); pool.push([n[0].replace(/^\{N\}/, Name).replace('{N}', enemyName).replace('{he}', he).replace('{He}', He), n[1].replace('{N}', enemyName)]); }
  if(foe.quote){ const q = pick(QUOTED); pool.push([q[0].replace('{Q}', foe.quote), q[1].replace('{Q}', QUOTE_JA[enemyId] || foe.quote)]); }
  if(reason === 'delusion') pool.unshift(foe.gender === 'male' ? ['She talked herself into him.', '彼女は自分を言いくるめた。'] : ['She talked herself into it.', '彼女は自分を言いくるめた。']);
  const root = document.createElement('div');
  root.className = 'toxic-over';
  root.innerHTML = `<div class="to-title">${L('GAME OVER', 'ゲームオーバー')}</div><div class="to-sub">${L('Amy ended up in a toxic relationship.', 'エイミーは有害な関係に落ちた。')}</div><div class="to-line"></div><div class="to-out"></div>`;
  stage.append(root);
  const lineEl = root.querySelector('.to-line'), wake = root.querySelector('.to-out');
  let i = -1, timer = 0, typing = 0, done = false;
  const type = (text, el, ms = 45) => new Promise(res => {
    let n = 0; el.textContent = ''; clearInterval(typing);
    typing = setInterval(() => { n++; el.textContent = text.slice(0, n); if(n >= text.length){ clearInterval(typing); res(); } }, ms);
  });
  const finish = () => {
    if(done) return; done = true; clearTimeout(timer); clearInterval(typing);
    lineEl.textContent = pool.length ? L(...pool[pool.length - 1]) : '';   // the line about the person stays, in full, above the offer
    root.classList.remove('glitch');
    offerUndo(root, wake, onWake);
  };
  const next = async () => {
    if(done) return;
    i++;
    if(i >= pool.length) return finish();
    root.classList.toggle('glitch', Math.random() < .35);
    await type(L(...pool[i]), lineEl);
    timer = setTimeout(next, 1300);
  };
  root.addEventListener('click', () => { if(done) return; clearTimeout(timer); clearInterval(typing); next(); });
  setTimeout(next, 1500);
}

function playBossGameOver(cfg, id, onWake){
  const stage = document.getElementById('stage');
  if(!stage){ onWake && onWake(); return; }
  try{ AudioManager.playSceneMusic('defeat'); }catch(e){}
  const root = document.createElement('div');
  root.className = `toxic-over boss-${id}`;
  root.innerHTML = `<div class="to-art"><img src="${cfg.img}" alt="" onerror="this.parentNode.classList.add('none')"><div class="to-fallback">${id === 'algorithm' ? '📱⛓️' : '🔁💔'}</div></div>
    <div class="to-title">${L(...cfg.title)}</div><div class="to-sub">${L(...cfg.sub)}</div><div class="to-line"></div><div class="to-out"></div>`;
  stage.append(root);
  const lineEl = root.querySelector('.to-line'), wake = root.querySelector('.to-out');
  let i = -1, timer = 0, typing = 0, done = false;
  const type = text => new Promise(res => { let n = 0; lineEl.textContent = ''; clearInterval(typing);
    typing = setInterval(() => { n++; lineEl.textContent = text.slice(0, n); if(n >= text.length){ clearInterval(typing); res(); } }, 42); });
  const finish = () => {
    if(done) return; done = true; clearTimeout(timer); clearInterval(typing);
    lineEl.textContent = '';
    offerUndo(root, wake, onWake, {friends: true});
  };
  const next = async () => { if(done) return; i++; if(i >= cfg.lines.length) return finish(); root.classList.toggle('glitch', id === 'algorithm' && Math.random() < .5); await type(L(...cfg.lines[i])); timer = setTimeout(next, 1350); };
  root.addEventListener('click', () => { if(done) return; clearTimeout(timer); clearInterval(typing); next(); });
  setTimeout(next, 1800);
}
