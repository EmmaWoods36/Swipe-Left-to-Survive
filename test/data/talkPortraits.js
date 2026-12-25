// Torso-up dialogue portraits: Amy on the left, whoever she's talking to on the right, same frame
// and scale, standing on the dialogue box.
//
// Sources (all approved art, nothing generated for this):
//   - Amy, Goddess Amy, Malik, The Pattern: expression sets from Shun's portrait pilot (V4 sheets).
//     Amy's are shown in their Dec 13 head-to-boots versions (test/assets/portraits/talk/amy/soft/).
//     Malik's set is color-matched to Amy's (originals in assets/portraits/talk/malik/previous/).
//   - Min, Chloe, Jade, Mia, Eli, Sabrina, Val: their original scene sprite sets, sorted by mood
//     (data/talkPortraitManifest.js, built by tools/build_talk_portraits.py).
//   - Andrew, Xavier, James, Christy: their Dec 13 conversation sets from Amber, ten poses each, sorted
//     by mood (assets/sprites/scenes/green_flags/<id>/v2/, cut out by tools/cut_scene_art.py).
//   - The villains: their Dec 14 conversation sets from Amber (ChatGPT's art), six pictures each: neutral, smug,
//     menacing, upset, defeated, triumphant (data/villainTalkSets.js, assets/portraits/talk_additions/<id>/).
//     Before that each had one picture, cropped from assets/sprites/clean/talk/.
//
// Live in the normal game. ?portraits=off shows the old dialogue layout (for comparison).
// The Pattern and The Algorithm stay hidden behind "?" in ordinary dialogue (boss rule in dialogueEngine); their own
// conversations (js/scenes/bossTalk.js) show their Dec 13 sets.
//
// Mood per line: {mood:'angry'} on the line wins; otherwise data/lineMoods.js (tagged by hand);
// otherwise word cues (for new lines); otherwise neutral. A missing mood falls back (angry ->
// determined -> skeptical -> neutral, uncomfortable -> skeptical -> neutral, others -> neutral).
import {state} from '../js/state.js';
import {LINE_MOODS} from './lineMoods.js';
import {TALK_PORTRAIT_MANIFEST} from './talkPortraitManifest.js';
import {NO_FACE} from './talkFaces.js';
import {VILLAIN_TALK_SETS, VILLAIN_MOOD_ALIAS, VILLAIN_LINE_MOODS} from './villainTalkSets.js';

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
// Dec 13: Amy's six pictures redrawn head to boots (ChatGPT, sent by Amber: "Amy needs bigger sprites... that also
// cover more of the screen like everybody else"). Same six moods, same faces at the same size; the rest of her now
// continues behind the dialogue box the way everyone else's does. Her old busts stay where they were: they are the
// fallback if a long picture fails to load, and the fight screen's health card still crops its little face from them.
// Dec 24: "take out the paper hair" (Amber). The same twelve pictures with the soft afro from her prologue picture instead
// of the coils that looked like rolled paper; faces and clothes unchanged (test/tools/portraits/amy_soft_afro.py). The
// old ones are still in assets/portraits/talk/amy/, unused.
const AMY_SOFT = 'test/assets/portraits/talk/amy/soft/';
const AMY_BUSTS = {moods: Object.fromEntries(MOODS.map(m => [m, [`${AMY_SOFT}${m}.webp`]]))};
const amyLong = () => ({moods: Object.fromEntries(MOODS.map(m => [m, [`${AMY_SOFT}${m}_long.webp`]])), source: 'extended set (Dec 13), soft afro (Dec 24)'});
// A boss set has its own six moods. ChatGPT's notes with the art say how the usual six map onto them
// (amused -> smug, skeptical -> smug, uncomfortable -> upset, angry -> menacing); defeated and triumphant are only for
// the lines after a fight is decided.
const BOSS_MOODS = ['neutral', 'smug', 'menacing', 'upset', 'defeated', 'triumphant'];
const BOSS_ALIAS = {amused: 'smug', skeptical: 'smug', uncomfortable: 'upset', angry: 'menacing', determined: 'menacing'};
function bossMoods(path){
  const moods = Object.fromEntries(BOSS_MOODS.map(m => [m, [path(m)]]));
  for(const [m, as] of Object.entries(BOSS_ALIAS)) moods[m] = moods[as];
  return moods;
}
export const TALK_PORTRAITS = {
  amy: amyLong(),
  goddess_amy: pilot('goddess_amy'),
  // Malik: his Dec 11 conversation set (in the manifest) replaced the pilot sheet
  // The two bosses: their Dec 13 conversation sets (ChatGPT, sent by Amber), six pictures each. Only boss conversations
  // show them (bossPortrait below, js/scenes/bossTalk.js); anywhere else in dialogue they are still the "?" box.
  // The Pattern's older six from the portrait pilot stay on disk (assets/portraits/talk/pattern/expression_0N.webp).
  algorithm: {moods: bossMoods(m => `test/assets/portraits/talk/bosses/algorithm/${m}.webp`), boss: true, source: 'boss conversation set (Dec 13)'},
  pattern: {moods: bossMoods(m => `test/assets/portraits/talk/bosses/pattern/${m}.webp`), boss: true, source: 'boss conversation set (Dec 13)'},
  ...Object.fromEntries(Object.entries(TALK_PORTRAIT_MANIFEST).map(([id, e]) => [id, {
    moods: Object.fromEntries(Object.entries(e.moods).map(([m, fs]) => [m, fs.filter(f => hasFace(id, f))]).filter(([, fs]) => fs.length)),
    pending: e.pending || [], source: e.source}])),
  // The villains: their own six, plus the game's usual moods pointed at the nearest of them (amused and skeptical ->
  // smug, uncomfortable -> upset, angry -> menacing). No "determined": that shows neutral. These replace the single
  // neutral picture each had in the manifest above.
  ...Object.fromEntries(Object.entries(VILLAIN_TALK_SETS).map(([id, set]) => {
    const moods = Object.fromEntries(Object.entries(set).map(([m, f]) => [m, [f]]));
    for(const [m, as] of Object.entries(VILLAIN_MOOD_ALIAS)) if(moods[as]) moods[m] = moods[as];
    return [id, {moods, pending: [], source: 'villain conversation set (Dec 14)', villain: true}];
  }))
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
  const tagged = line && ((LINE_MOODS[line.character] && LINE_MOODS[line.character][t]) || (VILLAIN_LINE_MOODS[line.character] && VILLAIN_LINE_MOODS[line.character][t]));
  if(tagged) return tagged;
  for(const [mood, re] of CUES) if(re.test(t)) return mood;
  return 'neutral';
}

// greeting, surprised and concerned exist only in some sets (the Dec 13 green-flag sets) and only tagged lines ask for
// them; a character without one shows the nearest usual mood instead.
const FALLBACK = {angry: ['determined', 'skeptical'], uncomfortable: ['skeptical'], amused: [], skeptical: [], determined: [],
  greeting: ['amused'], surprised: ['uncomfortable', 'skeptical'], concerned: ['uncomfortable', 'skeptical']};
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
// A boss's conversation picture. Bosses are left out of talkPortrait() on purpose (they stay "?" in ordinary dialogue),
// so boss conversations ask here.
export function bossPortrait(id, mood = 'neutral'){
  const e = TALK_PORTRAITS[id];
  if(!e || !e.boss) return null;
  return (e.moods[mood] || e.moods.neutral)[0];
}
// The bust-only version of a portrait, where one exists: what to show if the long picture can't load
export function talkPortraitFallback(src){
  const m = /\/(?:extended|soft)\/(\w+)_long\.webp$/.exec(src || '');
  return m && AMY_BUSTS.moods[m[1]] ? AMY_BUSTS.moods[m[1]][0] : null;
}
// A portrait for a small face crop (the fight screen's health cards): Amy's bust, not her head-to-boots picture
export function talkBust(id, mood = 'neutral', seed = ''){
  if(id === 'amy' && talkPortraitActive(id)){ const m = AMY_BUSTS.moods; return (m[mood] || m.neutral || [null])[0]; }
  return talkPortrait(id, mood, seed);
}
export const moodsMissing = id => MOODS.filter(k => !(TALK_PORTRAITS[id] && TALK_PORTRAITS[id].moods[k]));
// Goddess Amy speaks as Amy's id in scenes; show the goddess portraits while she's transformed
export function amyPortraitId(){ return state.battle && state.battle.goddess ? 'goddess_amy' : 'amy'; }
export const lineText = textOf;
