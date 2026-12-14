// Bestie Route endings: what happens when Amy says yes to a friend who's been there all along.
// These replace the generic green-flag "Date Accepted" message for that friend.
// Written by Amber (Dec 2026); Japanese by Claude.
import {state} from '../state.js';
import {setBackground} from '../assets.js';
import {playScene} from '../dialogueEngine.js';
import {markAchievement} from '../profile.js';

const tx = (en, ja) => state.lang === 'ja' ? ja : en;
const A = (en, ja, extra = {}) => ({character: 'amy', speaker: {en: 'Amy', ja: 'エイミー'}, text: {en, ja}, ...extra});
const M = (en, ja, extra = {}) => ({character: 'malik', speaker: {en: 'Malik', ja: 'マリク'}, text: {en, ja}, ...extra});
const N = (en, ja, extra = {}) => ({speaker: {en: 'Narrator', ja: 'ナレーター'}, text: {en, ja}, ...extra});

// a repaired copy: the original PNG has see-through specks and a halo around her hair
const BLUSH = 'assets/cgs/amy_reactions/amy_reaction_blushing_soft_filled.webp';

export const BESTIE_ENDINGS = {
  malik: {
    bg: 'beachSunset',
    cg: 'assets/cgs/endings/cg_ending_malik_beach_filled.webp',   // repaired copy; the original PNG has see-through specks
    // the card's pictures take turns, newest first (Amber's Dec 13 picture, then the one above)
    cgs: ['test/assets/cgs/endings/cg_ending_malik_beach_lantern.webp', 'assets/cgs/endings/cg_ending_malik_beach_filled.webp'],
    title: {en: 'MALIK — RIGHT HERE ALL ALONG', ja: 'マリク —— ずっとここに'},
    epigraph: {en: 'Sometimes love isn’t someone new entering your life. Sometimes it’s seeing someone familiar in an entirely new light.',
               ja: '恋は、新しい誰かがやってくることだけじゃない。見慣れた誰かを、まったく新しい光で見ることでもある。'},
    achievement: {id: 'bestie_malik', label: {en: 'SECRET BESTIE ENDING', ja: '秘密の親友エンディング'},
      name: {en: 'Right Here All Along', ja: 'ずっとここに'},
      how: {en: 'Complete Malik’s romantic route.', ja: 'マリクの恋愛ルートをクリア。'},
      quip: {en: 'Turns out the supervised beverage was a date.', ja: '監視付きの飲み物は、実はデートだった。'}},
    lines: [
      N('The sun dipped toward the horizon, painting the water gold.', '夕日が水平線へ沈み、海を金色に染めていく。'),
      N('Amy and Malik walked along the beach, their shoulders occasionally brushing.', 'エイミーとマリクは浜辺を歩く。ときどき肩が触れる。'),
      M('So… you finally done fighting for your life on that app?', 'で……あのアプリでの命がけの戦いは、やっと終わった？'),
      A('Please. I’ve been through several wars. I deserve veteran benefits.', 'やめて。何回も戦争をくぐり抜けてきたの。退役軍人手当がほしいくらい。'),
      N('Malik laughed.', 'マリクは笑った。'),
      M('You definitely deserve something.', '確かに、何かはもらうべきだな。'),
      A('A vacation?', '休暇？'),
      M('A real date.', 'ちゃんとしたデート。'),
      A('Obviously.', '当たり前でしょ。'),
      M('With me.', '俺と。'),
      N('Amy stopped walking.', 'エイミーは足を止めた。'),
      N('She turned toward him, waiting for the punchline.', '彼の方を向いて、オチを待つ。'),
      N('It never came.', 'オチは来なかった。'),
      A('Malik.', 'マリク。'),
      M('Amy.', 'エイミー。'),
      A('Be so for real.', '本気で言ってる？'),
      M('Girl, I have never been more for real in my life.', '人生でこんなに本気だったこと、ないよ。'),
      N('For once, Malik looked nervous.', '珍しく、マリクは緊張しているように見えた。'),
      M('I know how you like your food. I know when you’re pretending you’re fine. I know which memes to send when you’re having a bad day. And somehow, I still haven’t figured out how to tell you that I like you.',
        '君の好きな食べ方も知ってる。大丈夫なふりしてる時もわかる。落ち込んでる日にどのミームを送ればいいかも知ってる。なのに、好きだって伝える方法だけは、まだわからなかった。'),
      A('Since when?', 'いつから？'),
      M('Long enough to be embarrassed by this conversation.', 'この会話が恥ずかしくなるくらい前から。'),
      N('Amy laughed softly.', 'エイミーはそっと笑った。'),
      M('But seriously. I didn’t want to make things weird between us. And I never wanted you to feel like being your friend came with conditions.',
        'でもマジで。俺たちの関係を変にしたくなかった。君の友だちでいることに条件がついてるなんて、思わせたくなかったんだ。'),
      N('He looked out toward the ocean.', '彼は海の方を見た。'),
      M('You’re my best friend before anything else. That doesn’t change, whatever you decide.', '何よりもまず、君は俺の親友だ。君がどう決めても、それは変わらない。'),
      N('Amy looked at him.', 'エイミーは彼を見つめた。'),
      N('No grand performance. No impossible promises. No hidden terms and conditions.', '大げさな演出もない。無理な約束もない。隠れた利用規約もない。'),
      N('Just Malik.', 'ただのマリク。'),
      N('The man who had listened to her complaints, checked her receipts, made her laugh when she wanted to cry, and reminded her who she was whenever she started forgetting.',
        '愚痴を聞いてくれて、証拠を一緒に確認してくれて、泣きたい時に笑わせてくれて、自分を見失いかけるたびに、彼女が誰なのかを思い出させてくれた人。'),
      A('You know what’s crazy?', 'ねえ、ヤバいことに気づいた。'),
      M('Knowing you? Could be anything.', '君のことだから、何でもありえるな。'),
      A('I’ve been looking everywhere for somebody who actually gets me.', '本当にわかってくれる人を、ずっとあちこち探してたの。'),
      N('She smiled.', '彼女は微笑んだ。'),
      A('And you’ve been standing right here.', 'そしたら、あなたがずっとここにいた。'),
      N('Malik grinned.', 'マリクはにやりと笑った。'),
      M('So… dinner tomorrow? Seven? Actual restaurant. Reservation and everything.', 'じゃあ……明日ディナー？7時。ちゃんとしたレストラン。予約もして。'),
      A('Look at you. Fully domesticated.', '見てよ。すっかり大人になっちゃって。'),
      M('Don’t start.', 'やめろって。'),
      N('Amy reached for his hand.', 'エイミーは彼の手に手を伸ばした。'),
      A('It’s a date.', 'デートね。'),
      N('He intertwined his fingers with hers.', '彼は指を絡めた。'),
      M('Finally.', 'やっとだ。'),
      A('What was that?', '今なんて？'),
      M('Nothing, beautiful.', 'なんでもないよ、美人さん。'),
      A('Oh, you’re DANGEROUS.', 'ちょっと、あなた危険すぎ。', {cg: BLUSH}),
      N('They laughed as they continued walking along the shore.', '二人は笑いながら、波打ち際を歩き続けた。', {cg: false}),
      N('For the first time in a long time, Amy wasn’t wondering what someone meant, when they would text, or whether she was asking for too much.',
        '久しぶりに、エイミーは考えていなかった。相手の言葉の意味も、いつ連絡が来るかも、自分が求めすぎかどうかも。'),
      N('She was simply happy.', 'ただ、幸せだった。'),
      N('And happiness didn’t require detective work.', 'そして幸せには、探偵みたいな調査はいらなかった。')
    ],
    // saying no keeps the friendship — he told her it wouldn't change, and it doesn't
    decline: {
      title: {en: 'Still Your Best Friend', ja: 'ずっと親友'},
      body: {en: 'Amy tells Malik the truth: she loves him, just not like that. He nods, bumps her shoulder, and asks if she still wants tacos. She does. Nothing between them changes — except now they both know they’ll always say the hard thing to each other.',
             ja: 'エイミーは本当の気持ちを伝える。大好きだけど、そういう意味じゃない。マリクはうなずいて、肩を軽くぶつけて、「まだタコス食べたい？」と聞く。食べたい。二人の間は何も変わらない。ただ、言いにくいことでもちゃんと言い合えるって、お互いわかっただけ。'}
    }
  }
};

export const hasBestieEnding = id => !!BESTIE_ENDINGS[id];

// a LoveLoop notification still on screen from the map has no business over an ending
export const clearPushes = () => document.querySelectorAll('.ll-push').forEach(n => n.remove());

// Plays the confession, then the ending card over the CG. onDone() when the player continues.
export function playBestieEnding(id, onDone){
  const E = BESTIE_ENDINGS[id];
  if(!E){ onDone && onDone(); return; }
  clearPushes();
  setBackground(E.bg);
  playScene(E.lines, {skippable: true, onComplete: () => showEndingCard(E, onDone)});
}

// E.cg is one picture; E.cgs is several that take turns (a slow cross-fade, or tap the picture
// to see the next one sooner). E.achievement is optional.
const SLIDE_EVERY = 6500, SLIDE_FADE = 1700;
export function showEndingCard(E, onDone){
  clearPushes();
  const host = document.getElementById('fxLayer') || document.body;
  const el = document.createElement('div');
  el.className = 'ending-card';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', tx(E.title.en, E.title.ja));
  const cgs = E.cgs && E.cgs.length ? E.cgs : [E.cg];
  const slide = url => `<div class="ending-slide"><div class="ending-cg-bg" style="background-image:url('${url}')"></div><div class="ending-cg" style="background-image:url('${url}')"></div></div>`;
  el.innerHTML = `${cgs.map(slide).join('')}
    <div class="ending-copy">
      <small>${E.kicker ? tx(E.kicker.en, E.kicker.ja) : tx('BESTIE ENDING UNLOCKED', '親友エンディング解放')}</small>
      <h2>${tx(E.title.en, E.title.ja)}</h2>
      <p>${tx(E.epigraph.en, E.epigraph.ja)}</p>
      <button type="button" class="primary ending-continue">${tx('Continue', '続ける')}</button>
    </div>`;
  host.append(el);
  const slides = [...el.querySelectorAll('.ending-slide')];
  let at = 0, timer = null;
  // the next picture fades in on top of the one showing; the old one only lets go once it is covered
  const show = n => {
    const prev = slides[at], next = slides[n];
    if(next === prev) return;
    for(const s of slides) s.style.zIndex = s === next ? 2 : s === prev ? 1 : 0;
    next.classList.add('on');
    setTimeout(() => { if(slides[at] !== prev) prev.classList.remove('on'); }, SLIDE_FADE);
    at = n;
  };
  const advance = () => show((at + 1) % slides.length);
  const restart = () => { clearInterval(timer); if(slides.length > 1) timer = setInterval(advance, SLIDE_EVERY); };
  requestAnimationFrame(() => { el.classList.add('on'); slides[0].classList.add('on'); restart(); });
  if(slides.length > 1) el.addEventListener('click', e => { if(!e.target.closest('.ending-copy')){ advance(); restart(); } });
  if(E.achievement && markAchievement(E.achievement.id)) setTimeout(() => achievementToast(E.achievement), 1800);
  const btn = el.querySelector('.ending-continue');
  setTimeout(() => btn.focus({preventScroll: true}), 2600);
  btn.onclick = () => { clearInterval(timer); el.classList.remove('on'); setTimeout(() => { el.remove(); onDone && onDone(); }, 500); };
}

export function achievementToast(a){
  const t = document.createElement('div');
  t.className = 'achievement-toast';
  t.setAttribute('role', 'status');
  t.innerHTML = `<span class="ach-icon" aria-hidden="true">🏆</span>
    <div><small>${tx(a.label.en, a.label.ja)}</small><b>${tx(a.name.en, a.name.ja)}</b>
    <span>${tx(a.how.en, a.how.ja)}</span><i>${tx(a.quip.en, a.quip.ja)}</i></div>`;
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add('on'));
  setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 600); }, 6500);
}
