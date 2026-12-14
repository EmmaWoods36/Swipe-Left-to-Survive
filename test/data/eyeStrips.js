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
  body_bag: ["assets/cutins/eyes/body_bag.webp", "test/assets/cutins/eyes_dec14/body_bag_2_fixed.webp"],   // _2 had the same holes as Jay's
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
  // Jay (Dec 14): red versions of his two purple/blue strips and a repaired copy of the red one whose
  // background had holes in it. Purple is Amy, blue is her friends, red flags are red.
  two_am: ["test/assets/cutins/eyes_dec14/two_am_fixed.webp", "test/assets/cutins/eyes_dec14/two_am_2_red.webp", "test/assets/cutins/eyes_dec14/two_am_3_red.webp"]
};
export const EYE_STRIP_ROLES = {
  amy: {"special": ["assets/cutins/eyes/amy_special.webp"], "vs": ["assets/cutins/eyes/amy_vs.webp"]},
  pattern: {"special": ["assets/cutins/eyes/pattern_special.webp"], "vs": ["assets/cutins/eyes/pattern_vs.webp"]},
  // Amber's proper sets (Dec 2026): Ivy's special is Breadcrumb Moon (the dotted heart trail);
  // Simone's special is the Queer Enough Trial (scales + courthouse). Old guesses are in eyes/previous/.
  ivy_mercer: {"special": ["assets/cutins/eyes/ivy_mercer_special.webp"], "vs": ["assets/cutins/eyes/ivy_mercer_vs.webp"]},
  simone_brooks: {"special": ["assets/cutins/eyes/simone_brooks_special.webp"], "vs": ["assets/cutins/eyes/simone_brooks_vs.webp"]},
  // Jay: the phone picture is his VS picture (Amber: "that's a good image for him"); the close-ups are for Come Thru
  two_am: {"special": ["test/assets/cutins/eyes_dec14/two_am_fixed.webp", "test/assets/cutins/eyes_dec14/two_am_2_red.webp"], "vs": ["test/assets/cutins/eyes_dec14/two_am_3_red.webp"]}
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

// Which way each strip FACES, from the viewer: the way the head is turned (where the nose points),
// not where the eyes glance. 'R' right, 'F' square to the camera, anything not listed faces LEFT.
// Amber, Dec 14: "they should never be facing the same direction" - a head turned left with the
// eyes cut back to the right still reads as facing left, so the old table (which went by the
// eyes) flipped those the wrong way. Checked strip by strip against the drawings on Dec 14.
// The VS screen, the support cut-in and the big-move cut-in all use this: whoever is on the
// left / top is mirrored if they face left, whoever is on the right / bottom if they face right.
const FACING = {
  amy_vs: 'R', jade: 'R', malik: 'R', min: 'R',
  two_am_3: 'R', two_am_3_red: 'R',          // Jay, turned to the phone on his right
  amy_special: 'F', pattern_vs: 'F', simone_brooks_vs: 'F'
};
export function stripFacing(url){
  const m = /([a-z0-9_]+)\.webp$/.exec(url || '');
  return (m && FACING[m[1]]) || 'L';
}

// How steeply each strip's ribbon rises to the right, in degrees (measured from its outline).
// Mirroring a strip flips that slant the other way, so a mirrored strip is turned back by
// twice this much to run the same way as everyone else's.
const SLANT = {"algorithm": 4.5, "algorithm_2": 5.8, "algorithm_3": 5.0, "amy_special": 1.4, "amy_vs": -0.1, "andrew": 6.8, "andrew_2": 3.7, "blake_disruptor": 2.3, "blake_disruptor_2": 4.3, "body_bag": 1.9, "body_bag_2": 4.3, "broke_dreamer": 5.1, "camila_reyes": 1.4, "camila_reyes_2": 7.0, "chloe": 6.9, "christy": 6.1, "christy_2": 5.7, "coworker": 3.8, "dark_humor": 4.1, "demon": 4.9, "demon_2": 2.6, "house_date": 2.1, "house_date_2": 4.4, "ivy_mercer": 4.9, "ivy_mercer_special": 5.6, "ivy_mercer_vs": 5.5, "jade": 2.6, "james": 5.5, "james_2": 2.8, "julian_softboi_savior": 2.9, "julian_softboi_savior_2": 4.6, "love_bomber": 2.8, "love_bomber_2": 2.4, "love_bomber_3": 2.9, "lucien_reservation_mirage": 4.3, "lucien_reservation_mirage_2": 4.3, "malik": 5.6, "malik_gf": 5.8, "malik_gf_2": 1.4, "malik_gf_3": 4.8, "mia": 5.1, "mia_gf": 8.3, "mia_gf_2": 6.4, "millionaire": 4.0, "millionaire_2": 3.0, "min": 6.3, "min_gf": 6.9, "min_gf_2": 5.3, "nico_boundary_pusher": 2.6, "nico_boundary_pusher_2": 4.9, "normal_fake": 4.7, "old_young": 4.2, "old_young_2": 5.5, "pattern_special": 6.8, "pattern_vs": 4.9, "preference": 4.3, "roman_industry_mystery": 5.1, "simone_brooks_special": 6.6, "simone_brooks_vs": 6.4, "two_am": 4.6, "two_am_2": 2.5, "two_am_3": 6.0, "xavier": 6.8, "xavier_2": 4.4, "two_am_fixed": 4.6, "two_am_2_red": 2.5, "two_am_3_red": 6.0, "body_bag_2_fixed": 4.3};
export function stripSlant(url){ const m=/([a-z0-9_]+)\.webp$/.exec(url||''); return (m&&SLANT[m[1]])||0; }
