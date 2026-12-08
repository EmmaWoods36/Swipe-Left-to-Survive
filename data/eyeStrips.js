// Amber's eye-strip cut-ins. Colour tells the role: purple/pink = Amy, blue = friends,
// green = green flags (and the friends' green forms), crimson = red flags, digital purple =
// The Algorithm, dark purple with crimson = The Pattern.
// Files live in assets/cutins/eyes/. Naming:
//   <id>.webp, <id>_2.webp …            general strips (used anywhere, one picked at random)
//   <id>_vs.webp / <id>_special.webp     role strips: the VS intro vs. the special/finishing move
// Character ids are the canonical ones (two_am = Jay, preference = Connor, …).
export const EYE_STRIPS = {
  min: ["assets/cutins/eyes/min.webp"],
  malik: ["assets/cutins/eyes/malik.webp"],
  mia: ["assets/cutins/eyes/mia.webp"],
  jade: ["assets/cutins/eyes/jade.webp"],
  chloe: ["assets/cutins/eyes/chloe.webp"],
  xavier: ["assets/cutins/eyes/xavier.webp", "assets/cutins/eyes/xavier_2.webp"],
  andrew: ["assets/cutins/eyes/andrew.webp", "assets/cutins/eyes/andrew_2.webp"],
  christy: ["assets/cutins/eyes/christy.webp", "assets/cutins/eyes/christy_2.webp"],
  james: ["assets/cutins/eyes/james.webp", "assets/cutins/eyes/james_2.webp"],
  malik_gf: ["assets/cutins/eyes/malik_gf.webp", "assets/cutins/eyes/malik_gf_2.webp", "assets/cutins/eyes/malik_gf_3.webp"],
  min_gf: ["assets/cutins/eyes/min_gf.webp", "assets/cutins/eyes/min_gf_2.webp"],
  mia_gf: ["assets/cutins/eyes/mia_gf.webp", "assets/cutins/eyes/mia_gf_2.webp"],
  algorithm: ["assets/cutins/eyes/algorithm.webp", "assets/cutins/eyes/algorithm_2.webp", "assets/cutins/eyes/algorithm_3.webp"],
  blake_disruptor: ["assets/cutins/eyes/blake_disruptor.webp", "assets/cutins/eyes/blake_disruptor_2.webp"],
  body_bag: ["assets/cutins/eyes/body_bag.webp", "assets/cutins/eyes/body_bag_2.webp"],
  broke_dreamer: ["assets/cutins/eyes/broke_dreamer.webp"],
  camila_reyes: ["assets/cutins/eyes/camila_reyes.webp", "assets/cutins/eyes/camila_reyes_2.webp"],
  coworker: ["assets/cutins/eyes/coworker.webp"],
  dark_humor: ["assets/cutins/eyes/dark_humor.webp"],
  demon: ["assets/cutins/eyes/demon.webp", "assets/cutins/eyes/demon_2.webp"],
  house_date: ["assets/cutins/eyes/house_date.webp", "assets/cutins/eyes/house_date_2.webp"],
  ivy_mercer: ["assets/cutins/eyes/ivy_mercer.webp"],
  julian_softboi_savior: ["assets/cutins/eyes/julian_softboi_savior.webp", "assets/cutins/eyes/julian_softboi_savior_2.webp"],
  love_bomber: ["assets/cutins/eyes/love_bomber.webp", "assets/cutins/eyes/love_bomber_2.webp", "assets/cutins/eyes/love_bomber_3.webp"],
  lucien_reservation_mirage: ["assets/cutins/eyes/lucien_reservation_mirage.webp", "assets/cutins/eyes/lucien_reservation_mirage_2.webp"],
  millionaire: ["assets/cutins/eyes/millionaire.webp", "assets/cutins/eyes/millionaire_2.webp"],
  nico_boundary_pusher: ["assets/cutins/eyes/nico_boundary_pusher.webp", "assets/cutins/eyes/nico_boundary_pusher_2.webp"],
  normal_fake: ["assets/cutins/eyes/normal_fake.webp"],
  old_young: ["assets/cutins/eyes/old_young.webp", "assets/cutins/eyes/old_young_2.webp"],
  preference: ["assets/cutins/eyes/preference.webp"],
  roman_industry_mystery: ["assets/cutins/eyes/roman_industry_mystery.webp"],
  two_am: ["assets/cutins/eyes/two_am.webp", "assets/cutins/eyes/two_am_2.webp", "assets/cutins/eyes/two_am_3.webp"]
};
export const EYE_STRIP_ROLES = {
  amy: {"special": ["assets/cutins/eyes/amy_special.webp"], "vs": ["assets/cutins/eyes/amy_vs.webp"]},
  pattern: {"special": ["assets/cutins/eyes/pattern_special.webp"], "vs": ["assets/cutins/eyes/pattern_vs.webp"]},
  // Amber's proper sets (Dec 2026): Ivy's special is Breadcrumb Moon (the dotted heart trail);
  // Simone's special is the Queer Enough Trial (scales + courthouse). Old guesses are in eyes/previous/.
  ivy_mercer: {"special": ["assets/cutins/eyes/ivy_mercer_special.webp"], "vs": ["assets/cutins/eyes/ivy_mercer_vs.webp"]},
  simone_brooks: {"special": ["assets/cutins/eyes/simone_brooks_special.webp"], "vs": ["assets/cutins/eyes/simone_brooks_vs.webp"]}
};
const pick = a => a[Math.floor(Math.random() * a.length)];
// role: 'vs' (VS screen, summon flash) or 'special' (big move, signature move flash)
export function eyeStrip(id, role = null){
  const r = EYE_STRIP_ROLES[id];
  if(r && role && r[role] && r[role].length) return pick(r[role]);
  const set = EYE_STRIPS[id];
  if(set && set.length) return pick(set);
  if(r){ const any = [...(r.vs || []), ...(r.special || [])]; if(any.length) return pick(any); }
  return null;
}

// Which way the face in each strip looks (from the viewer): 'R' right, 'F' straight ahead,
// anything not listed looks LEFT. The VS screen uses this so the two fighters always face
// each other: player 1 (top) is mirrored if they look left, player 2 (bottom) if they look right.
const FACING = {
  amy_vs: 'R', amy_special: 'F', andrew_2: 'R', camila_reyes: 'F', chloe: 'F',
  christy: 'R', christy_2: 'R', james: 'R', james_2: 'R',
  malik: 'F', malik_gf: 'F', malik_gf_3: 'R', mia: 'F', min: 'R', pattern_vs: 'F',
  simone_brooks_vs: 'F', two_am_2: 'R', two_am_3: 'R', xavier_2: 'R', jade: 'R', mia_gf_2: 'F'
};
export function stripFacing(url){
  const m = /([a-z0-9_]+)\.webp$/.exec(url || '');
  return (m && FACING[m[1]]) || 'L';
}
