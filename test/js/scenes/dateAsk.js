// Asking Amy out, as a normal conversation. (Story Mode rules, from Amber and Shun:)
// - Hanging out with a friend is just hanging out: no battle, no romance, not a date.
// - After The Pattern, green flags (Andrew, Xavier, James, Christy) can ask Amy out in
//   conversation. Only if she says yes does their date start, with the friendly green-flag
//   "battle". Saying no changes nothing.
// - Secret routes (Malik, Min, Mia; four canon romances + code + replay, then The Pattern) are a
//   separate, clearly romantic opt-in. Saying no keeps the friendship exactly as it was.
// Each person asks at most once a day, so hangouts don't turn into a sales pitch.
import {state, autosave} from '../state.js';
import {playScene} from '../dialogueEngine.js';
import {GREEN_FLAGS} from '../../data/greenFlags.js';
import {isGreenFlagUnlocked} from '../routes/unlocks.js';

const NAMES = {amy:['Amy','エイミー'], andrew:['Andrew','アンドリュー'], xavier:['Xavier','ザビエル'], james:['James','ジェームズ'],
  christy:['Christy','クリスティ'], malik:['Malik','マリク'], min:['Min','ミン'], mia:['Mia','ミア']};
const say = (who, en, ja, mood) => ({character: who, speaker: {en: NAMES[who][0], ja: NAMES[who][1]}, text: {en, ja}, ...(mood ? {mood} : {})});

const YES_GREEN = {id: 'yes', en: 'I’d like that.', ja: 'うん、行きたい。'};
const NO_GREEN = {id: 'no', en: 'Not right now.', ja: '今はやめておく。'};
const YES_BESTIE = {id: 'yes', en: 'Yes, a real date 💕', ja: 'うん、ちゃんとしたデートで 💕'};
const NO_BESTIE = {id: 'no', en: 'You’re my best friend.', ja: 'あなたは私の親友だよ。'};

// ask: the question (ends in the choice). no: their answer when Amy says no.
const ASKS = {
  andrew: {
    ask: [say('andrew', 'Biscuit, give us a second.', 'ビスケット、ちょっと待ってて。'),
      say('andrew', 'Amy, I’d like to take you to dinner. A real date. No pressure either way.', 'エイミー、夕食に誘いたい。ちゃんとしたデートとして。どちらでもプレッシャーはないよ。')],
    no: [say('andrew', 'No worries at all. Biscuit and I will be around.', '全然大丈夫。ビスケットと僕はいつもこの辺にいるから。')]
  },
  xavier: {
    ask: [say('xavier', 'No pressure. I just thought you might like the stars.', 'プレッシャーはないよ。ただ、星が好きかと思って。'),
      say('xavier', 'There’s a planetarium night on Friday. Would you go with me? As a date.', '金曜にプラネタリウムの夜があるんだ。一緒に行かない？デートとして。')],
    no: [say('xavier', 'Understood. The offer doesn’t expire. Neither does your library card.', 'わかった。誘いに期限はないよ。君の図書カードにもね。')]
  },
  james: {
    ask: [say('james', 'You okay? Actually okay?', '大丈夫？本当に？'),
      say('james', 'If you are… want to see a movie with me sometime? Like a date.', 'もし大丈夫なら……今度一緒に映画でもどう？デートとして。')],
    no: [say('james', 'All good. Your fries don’t depend on your answer.', '全然いいよ。君のポテトは返事に関係ないから。')]
  },
  christy: {
    ask: [say('christy', 'Today can be a day for resting instead of solving someone else’s mystery.', '今日は誰かの謎を解く日じゃなくて、休む日でもいいんだよ。'),
      say('christy', 'Spa day with me? As a date, if you want one.', '私とスパに行かない？よかったら、デートとして。')],
    no: [say('christy', 'Of course. “Not now” is a full answer.', 'もちろん。「今はやめておく」で十分な答えだよ。')]
  },
  malik: {
    ask: [say('malik', 'Okay. I’ve been your hype man for every bad date.', 'あのさ。最悪なデートのたびに、ずっと君の応援団やってきたじゃん。'),
      say('malik', 'I’d like to be the good one. Would you go on a real date with me?', '今度は、いいデートの相手になりたい。俺と本当のデートに行ってくれる？')],
    no: [say('malik', 'Okay. For real, okay. Still your best friend. Still judging every guy you match with.', 'わかった。ほんとに大丈夫。これからも親友。これからも君のマッチ相手は全員審査する。')]
  },
  min: {
    ask: [say('min', '…Amy.', '……エイミー。'),
      say('min', 'I like you. Not as a friend. Would you go on a date with me?', '好きだ。友達としてじゃなく。俺とデートしてくれないか？')],
    no: [say('min', '…Okay. Nothing changes. I’ll still save you a seat at the library.', '……わかった。何も変わらない。図書館の席は、これからも取っておく。')]
  },
  mia: {
    ask: [say('mia', 'Okay, I’m just gonna say it.', 'よし、もう言っちゃうね。'),
      say('mia', 'I like you. Like, date-you like you. Dinner, then dessert. A real date?', 'あなたが好き。デートしたいって意味で。夕食とデザート。ちゃんとしたデート、どう？')],
    no: [say('mia', 'Okay! Still your best friend. Still feeding you after every bad date.', 'わかった！これからも親友。悪いデートのあとは、これからも私がごはん作るから。')]
  }
};

// Can this person ask Amy out right now?
// Canon green flags: in an ordinary visit, after The Pattern. Secret routes (Malik, Min, Mia):
// never from a casual hangout ("Talk to Friends" stays a hangout); only from their own route beat
// (bestieBeatFor), which exists only in an unlocked replay. See secretRoutesOpen in unlocks.js.
export function canAskOut(id, {beat = false} = {}){
  const gf = GREEN_FLAGS[id], a = ASKS[id];
  if(!gf || !a || !state.unlocked?.postPattern || !isGreenFlagUnlocked(gf)) return false;
  if(gf.requires === 'bestieRoutes' && !beat) return false;
  if(id === 'andrew' && !state.andrewNameKnown) return false;
  if(['james', 'xavier', 'christy'].includes(id) && !state[`${id}NameKnown`]) return false;
  return (state.askedOutDay || {})[id] !== state.day;
}

// Secret-route story beats: one place each, shown as its own button (never the hangout button)
const BEAT_AT = {malik: 'beach', min: 'library', mia: 'park'};
const BEAT_LABEL = {
  malik: ['💌 Malik asked you to meet him here', '💌 マリクがここで会いたいって'],
  min: ['💌 Min saved you a seat', '💌 ミンが席を取っておいてくれた'],
  mia: ['💌 Mia is waiting by the fountain', '💌 ミアが噴水のそばで待ってる']
};
// {id, label:[en,ja]} for the secret-route beat at this place, or null
export function bestieBeatFor(place){
  const id = Object.keys(BEAT_AT).find(k => BEAT_AT[k] === place);
  return id && canAskOut(id, {beat: true}) ? {id, label: BEAT_LABEL[id]} : null;
}

// Plays the ask as a conversation. Yes starts their date (the friendly green-flag battle);
// no plays their answer and then calls onDecline (which shows the normal hangout result).
export function askOut(id, onDecline){
  const a = ASKS[id], bestie = GREEN_FLAGS[id]?.requires === 'bestieRoutes';
  state.askedOutDay = {...(state.askedOutDay || {}), [id]: state.day};
  autosave();
  // Amy stays on screen and reacts before the question (her portrait only shows when she speaks)
  const lines = [a.ask[0], say('amy', 'Oh?', 'え？', 'amused'), ...a.ask.slice(1)];
  lines[lines.length - 1] = {...lines[lines.length - 1], choices: bestie ? [YES_BESTIE, NO_BESTIE] : [YES_GREEN, NO_GREEN]};
  playScene(lines, {normalNpc: true, skippable: true, onComplete: ({choice} = {}) => {
    if(choice === 'yes') return import('../battle/battleEngine.js').then(m => m.startGreenFlagBattle(id));
    playScene(a.no, {normalNpc: true, skippable: true, onComplete: () => onDecline && onDecline()});
  }});
}
