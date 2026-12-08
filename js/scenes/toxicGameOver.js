// Story-mode loss: Amy ends up in a toxic relationship. Black screen, unsettling
// lines type out one by one (different every time), then WAKE UP. She wakes in
// her own bed at the start of the same day, full HP: it was a nightmare, and she
// gets another chance.
import {state} from '../state.js';
import {AudioManager} from '../audioManager.js';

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
const NAMED = [
  ['{N} said he’d change.', '{N}は変わると言った。'],
  ['She made {N} her whole personality.', '彼女は{N}を自分のすべてにした。'],
  ['{N} moved in. He never paid rent.', '{N}が引っ越してきた。家賃は一度も払わなかった。'],
  ['{N} kept the receipts. Just not the good ones.', '{N}は証拠を取っておいた。都合のいいものだけ。']
];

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

export function playToxicGameOver({enemyName = '', enemyId = '', reason = 'hp'} = {}, onWake){
  if(BOSS[enemyId]) return playBossGameOver(BOSS[enemyId], enemyId, onWake);
  const stage = document.getElementById('stage');
  if(!stage){ onWake && onWake(); return; }
  try{ AudioManager.playSceneMusic('defeat'); }catch(e){}
  // pick 4 lines: one names him, the rest are random, in random order
  const pool = [...LINES].sort(() => Math.random() - .5).slice(0, 3);
  if(enemyName){ const n = NAMED[Math.floor(Math.random() * NAMED.length)]; pool.splice(1, 0, [n[0].replace('{N}', enemyName), n[1].replace('{N}', enemyName)]); }
  if(reason === 'delusion') pool.unshift(['She talked herself into him.', '彼女は自分を言いくるめた。']);
  const root = document.createElement('div');
  root.className = 'toxic-over';
  root.innerHTML = `<div class="to-title">${L('GAME OVER', 'ゲームオーバー')}</div><div class="to-sub">${L('Amy ended up in a toxic relationship.', 'エイミーは有害な関係に落ちた。')}</div><div class="to-line"></div><div class="to-wake"></div>`;
  stage.append(root);
  const lineEl = root.querySelector('.to-line'), wake = root.querySelector('.to-wake');
  let i = -1, timer = 0, typing = 0, done = false;
  const type = (text, el, ms = 45) => new Promise(res => {
    let n = 0; el.textContent = ''; clearInterval(typing);
    typing = setInterval(() => { n++; el.textContent = text.slice(0, n); if(n >= text.length){ clearInterval(typing); res(); } }, ms);
  });
  const finish = () => {
    if(done) return; done = true; clearTimeout(timer); clearInterval(typing);
    lineEl.textContent = ''; root.classList.add('waking');
    wake.textContent = L('WAKE UP.', '起きて。');
    try{ AudioManager.playSfx('damage'); }catch(e){}
    setTimeout(() => { wake.textContent = L('WAKE UP, AMY.', '起きて、エイミー。'); root.classList.add('waking2'); }, 1100);
    setTimeout(() => { root.classList.add('flash'); }, 2200);
    setTimeout(() => { root.remove(); onWake && onWake(); }, 2900);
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
    <div class="to-title">${L(...cfg.title)}</div><div class="to-sub">${L(...cfg.sub)}</div><div class="to-line"></div><div class="to-wake"></div>`;
  stage.append(root);
  const lineEl = root.querySelector('.to-line'), wake = root.querySelector('.to-wake');
  let i = -1, timer = 0, typing = 0, done = false;
  const type = text => new Promise(res => { let n = 0; lineEl.textContent = ''; clearInterval(typing);
    typing = setInterval(() => { n++; lineEl.textContent = text.slice(0, n); if(n >= text.length){ clearInterval(typing); res(); } }, 42); });
  const finish = () => {
    if(done) return; done = true; clearTimeout(timer); clearInterval(typing);
    lineEl.textContent = ''; root.classList.add('waking');
    wake.textContent = L('WAKE UP.', '起きて。');
    try{ AudioManager.playSfx('damage'); }catch(e){}
    setTimeout(() => { wake.textContent = L('WAKE UP, AMY.', '起きて、エイミー。'); root.classList.add('waking2'); }, 1100);
    setTimeout(() => root.classList.add('flash'), 2200);
    setTimeout(() => { root.remove(); onWake && onWake(); }, 2900);
  };
  const next = async () => { if(done) return; i++; if(i >= cfg.lines.length) return finish(); root.classList.toggle('glitch', id === 'algorithm' && Math.random() < .5); await type(L(...cfg.lines[i])); timer = setTimeout(next, 1350); };
  root.addEventListener('click', () => { if(done) return; clearTimeout(timer); clearInterval(typing); next(); });
  setTimeout(next, 1800);
}
