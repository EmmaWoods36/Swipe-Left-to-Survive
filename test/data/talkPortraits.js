// Torso-up dialogue portraits: Amy on the left, whoever she's talking to on the right, same frame
// and scale, standing on the dialogue box.
//
// Sources (all approved art, nothing generated for this):
//   - Amy, Goddess Amy, Malik, The Pattern: expression sets from Shun's portrait pilot (V4 sheets).
//     Malik's set is color-matched to Amy's (originals in assets/portraits/talk/malik/previous/).
//   - Min, Chloe, Jade, Mia, Eli, Sabrina, Val: their original scene sprite sets, sorted by mood
//     (data/talkPortraitManifest.js, built by tools/build_talk_portraits.py).
//   - Andrew, Xavier, James, Christy: their Dec 13 conversation sets from Amber, ten poses each, sorted
//     by mood (assets/sprites/scenes/green_flags/<id>/v2/, cut out by tools/cut_scene_art.py).
//   - The villains: their one approved conversation image (assets/sprites/clean/talk/), cropped
//     torso-up. That's their neutral; other moods are pending art.
//
// Live in the normal game. ?portraits=off shows the old dialogue layout (for comparison).
// The Pattern and The Algorithm stay hidden behind "?" in dialogue (boss rule in dialogueEngine).
//
// Mood per line: {mood:'angry'} on the line wins; otherwise data/lineMoods.js (tagged by hand);
// otherwise word cues (for new lines); otherwise neutral. A missing mood falls back (angry ->
// determined -> skeptical -> neutral, uncomfortable -> skeptical -> neutral, others -> neutral).
import {state} from '../js/state.js';
import {LINE_MOODS} from './lineMoods.js';
import {TALK_PORTRAIT_MANIFEST} from './talkPortraitManifest.js';
import {NO_FACE} from './talkFaces.js';

// scene images with no face in them (back of the hair, an arm, a torso close-up) can't stand next to
// Amy at her scale, so they're left out of conversations (tools/measure_talk_faces.py lists them)
const hasFace = (id, f) => !(NO_FACE[id] || []).some(n => f.endsWith('/' + n + '.webp'));

const MOODS = ['neutral', 'amused', 'skeptical', 'uncomfortable', 'angry', 'determined'];
const pilot = (id, names = MOODS, alias = {}) => {
  const dir = `assets/portraits/talk/${id}/`;
  const moods = {};
  MOODS.forEach(m => { const f = alias[m] || m; if(names.includes(f)) moods[m] = [dir + f + '.webp']; });
  return {moods, source: 'portrait pilot (V4)'};
};
export const TALK_PORTRAITS = {
  amy: pilot('amy'),
  goddess_amy: pilot('goddess_amy'),
  // Malik: his Dec 11 conversation set (in the manifest) replaced the pilot sheet
  // The Pattern's six are numbered; the boss rule keeps him hidden in dialogue for now
  pattern: {...pilot('pattern', ['expression_01', 'expression_02', 'expression_03', 'expression_04', 'expression_05', 'expression_06'],
    {neutral: 'expression_01', amused: 'expression_02', skeptical: 'expression_03', angry: 'expression_04', uncomfortable: 'expression_05', determined: 'expression_06'}), boss: true},
  ...Object.fromEntries(Object.entries(TALK_PORTRAIT_MANIFEST).map(([id, e]) => [id, {
    moods: Object.fromEntries(Object.entries(e.moods).map(([m, fs]) => [m, fs.filter(f => hasFace(id, f))]).filter(([, fs]) => fs.length)),
    pending: e.pending || [], source: e.source}]))
};

function flag(){
  try{ return new URLSearchParams(location.search).get('portraits'); }catch(e){ return null; }
}
export function talkPortraitActive(id){
  const e = TALK_PORTRAITS[id];
  if(!e || e.boss) return false;
  return flag() !== 'off';
}

// Reads a mood from what the line says (only for lines not in lineMoods.js). A firm boundary
// beats a stray "!". Caps aren't treated as anger: this script uses them for emphasis.
const CUES = [
  ['angry',         /\b(absolutely not|how dare|get out|back off|leave me alone|don'?t touch|i said no|stop it)\b|enough!|!!/i],
  ['determined',    /\b(i choose|i am not|i'?m not (yours|doing|going)|never again|i deserve|my boundar|i'?m done|watch me|not anymore|i won'?t|i will|i can do|let'?s go|stand up|choose myself)\b/i],
  ['uncomfortable', /\b(um+|uh+|ugh|awkward|yikes|oh no|weird|cringe|wait,? what|i mean\.\.\.|sorry)\b|\.\.\.$|…$/i],
  ['skeptical',     /\b(really\?|sure\.|right\.|hm+|suspicious|red flag|uh[- ]huh|is that so|why would|says who|that'?s a lot|interesting\.)/i],
  ['amused',        /\b(lol|lmao|haha+|hehe|cute|funny|joke|laugh|okay okay|stop,? i'?m|dangerous)\b|😂|😭|!$/i]
];
const textOf = line => line && line.text ? (typeof line.text === 'string' ? line.text : line.text.en || '') : '';
export function moodFor(line){
  if(line && line.mood) return line.mood;
  const t = textOf(line);
  const tagged = line && LINE_MOODS[line.character] && LINE_MOODS[line.character][t];
  if(tagged) return tagged;
  for(const [mood, re] of CUES) if(re.test(t)) return mood;
  return 'neutral';
}

const FALLBACK = {angry: ['determined', 'skeptical'], uncomfortable: ['skeptical'], amused: [], skeptical: [], determined: []};
function hash(s){ let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// seed: the line's text, so the same line always shows the same pose (no flicker on reload)
export function talkPortrait(id, mood = 'neutral', seed = ''){
  if(!talkPortraitActive(id)) return null;
  const m = TALK_PORTRAITS[id].moods;
  const pick = [mood, ...(FALLBACK[mood] || []), 'neutral'].find(k => m[k] && m[k].length);
  if(!pick) return null;
  const list = m[pick];
  return list[hash(seed + '|' + id) % list.length];
}
export const moodsMissing = id => MOODS.filter(k => !(TALK_PORTRAITS[id] && TALK_PORTRAITS[id].moods[k]));
// Goddess Amy speaks as Amy's id in scenes; show the goddess portraits while she's transformed
export function amyPortraitId(){ return state.battle && state.battle.goddess ? 'goddess_amy' : 'amy'; }
export const lineText = textOf;
