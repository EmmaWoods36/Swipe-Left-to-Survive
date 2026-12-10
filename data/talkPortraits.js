// Torso-up dialogue portraits with expressions (Shun's portrait pilot, cut from the SLTS V4 sheets).
// Files: assets/portraits/talk/<id>/<mood>.webp, trimmed and bottom-aligned on one frame per
// character so switching moods never makes them jump. Malik's set is color-matched to Amy's
// (+10% contrast, -10% brightness, +8% saturation; his sheet rendered paler) — originals in malik/previous/.
//
// In for REVIEW: the game keeps today's dialogue look until Amber approves. Preview with
//   ?sprites=portraits      (or ?sprites=all)
// To switch a character on for everyone, set its status to 'approved'.
//
// Mood per line: a line can say {mood:'angry'}; otherwise data/lineMoods.js (every current Amy and
// Malik line, tagged by hand); otherwise word cues (for new lines); otherwise neutral.
import {state} from '../js/state.js';
import {LINE_MOODS} from './lineMoods.js';

const MOODS = ['neutral', 'amused', 'skeptical', 'uncomfortable', 'angry', 'determined'];
export const TALK_PORTRAITS = {
  amy:         {status: 'review', dir: 'assets/portraits/talk/amy/', moods: MOODS},
  goddess_amy: {status: 'review', dir: 'assets/portraits/talk/goddess_amy/', moods: MOODS},
  // Malik's sheet has "concerned" where the others have "uncomfortable"
  malik:       {status: 'review', dir: 'assets/portraits/talk/malik/', moods: ['neutral', 'amused', 'skeptical', 'concerned', 'angry', 'determined'], alias: {uncomfortable: 'concerned'}},
  // The Pattern's six are numbered (their exact reading still needs Amber's eye); 04 bares its teeth.
  // He has no dialogue lines in the story yet, so these are ready for when he does.
  pattern:     {status: 'review', dir: 'assets/portraits/talk/pattern/', moods: ['expression_01', 'expression_02', 'expression_03', 'expression_04', 'expression_05', 'expression_06'],
                alias: {neutral: 'expression_01', angry: 'expression_04', determined: 'expression_06', skeptical: 'expression_03', amused: 'expression_02', uncomfortable: 'expression_05'}}
};

function previewList(){
  try{ return (new URLSearchParams(location.search).get('sprites') || '').split(',').map(s => s.trim()); }catch(e){ return []; }
}
export function talkPortraitActive(id){
  const e = TALK_PORTRAITS[id];
  if(!e) return false;
  if(e.status === 'approved') return true;
  const p = previewList();
  return p.includes('portraits') || p.includes('all') || p.includes(id + '_portraits');
}

// Reads a mood from what the line says. Order matters: a firm boundary beats a stray "!".
const CUES = [
  ['angry',         /\b(absolutely not|how dare|get out|back off|leave me alone|don'?t touch|i said no|stop it)\b|enough!|!!/i],
  ['determined',    /\b(i choose|i am not|i'?m not (yours|doing|going)|never again|i deserve|my boundar|i'?m done|watch me|not anymore|i won'?t|i will|i can do|let'?s go|stand up|choose myself)\b/i],
  ['uncomfortable', /\b(um+|uh+|ugh|awkward|yikes|oh no|weird|cringe|wait,? what|i mean\.\.\.|sorry)\b|\.\.\.$|…$/i],
  ['skeptical',     /\b(really\?|sure\.|right\.|hm+|suspicious|red flag|uh[- ]huh|is that so|why would|says who|that'?s a lot|interesting\.)/i],
  ['amused',        /\b(lol|lmao|haha+|hehe|cute|funny|joke|laugh|okay okay|stop,? i'?m|dangerous)\b|😂|😭|!$/i]
];
export function moodFor(line){
  if(line && line.mood) return line.mood;
  const t = line && line.text ? (typeof line.text === 'string' ? line.text : line.text.en || '') : '';
  const tagged = line && LINE_MOODS[line.character] && LINE_MOODS[line.character][t];
  if(tagged) return tagged;
  for(const [mood, re] of CUES) if(re.test(t)) return mood;
  return 'neutral';
}

export function talkPortrait(id, mood = 'neutral'){
  if(!talkPortraitActive(id)) return null;
  const e = TALK_PORTRAITS[id];
  let m = (e.alias && e.alias[mood]) || mood;
  if(!e.moods.includes(m)) m = (e.alias && e.alias.neutral) || 'neutral';
  return e.dir + m + '.webp';
}
// Goddess Amy speaks as Amy's id in scenes; show the goddess portraits while she's transformed
export function amyPortraitId(){ return state.battle && state.battle.goddess ? 'goddess_amy' : 'amy'; }
