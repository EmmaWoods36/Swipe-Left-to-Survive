// Amber's dedicated eye-strip close-ups (cut-ins). Colour tells the role:
// purple = Amy, blue = her friends (support summons), green = green flags and the
// friends' green forms, red/pink = red flags, violet = the bosses (Algorithm, Pattern). A character with several picks one at random.
// Files live in assets/cutins/eyes/<id>.webp, <id>_2.webp, … (this list mirrors that folder).
export const EYE_STRIPS = {
  amy: ["assets/cutins/eyes/amy.webp", "assets/cutins/eyes/amy_2.webp"],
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
  pattern: ["assets/cutins/eyes/pattern.webp"],
  blake_disruptor: ["assets/cutins/eyes/blake_disruptor.webp", "assets/cutins/eyes/blake_disruptor_2.webp"],
  body_bag: ["assets/cutins/eyes/body_bag.webp", "assets/cutins/eyes/body_bag_2.webp"],
  broke_dreamer: ["assets/cutins/eyes/broke_dreamer.webp"],
  camila_reyes: ["assets/cutins/eyes/camila_reyes.webp", "assets/cutins/eyes/camila_reyes_2.webp"],
  coworker: ["assets/cutins/eyes/coworker.webp"],
  dark_humor: ["assets/cutins/eyes/dark_humor.webp"],
  demon: ["assets/cutins/eyes/demon.webp", "assets/cutins/eyes/demon_2.webp"],
  house_date: ["assets/cutins/eyes/house_date.webp", "assets/cutins/eyes/house_date_2.webp"],
  ivy_mercer: ["assets/cutins/eyes/ivy_mercer.webp", "assets/cutins/eyes/ivy_mercer_2.webp"],
  julian_softboi_savior: ["assets/cutins/eyes/julian_softboi_savior.webp", "assets/cutins/eyes/julian_softboi_savior_2.webp"],
  love_bomber: ["assets/cutins/eyes/love_bomber.webp", "assets/cutins/eyes/love_bomber_2.webp", "assets/cutins/eyes/love_bomber_3.webp"],
  lucien_reservation_mirage: ["assets/cutins/eyes/lucien_reservation_mirage.webp", "assets/cutins/eyes/lucien_reservation_mirage_2.webp"],
  millionaire: ["assets/cutins/eyes/millionaire.webp", "assets/cutins/eyes/millionaire_2.webp"],
  nico_boundary_pusher: ["assets/cutins/eyes/nico_boundary_pusher.webp", "assets/cutins/eyes/nico_boundary_pusher_2.webp"],
  normal_fake: ["assets/cutins/eyes/normal_fake.webp"],
  old_young: ["assets/cutins/eyes/old_young.webp", "assets/cutins/eyes/old_young_2.webp"],
  preference: ["assets/cutins/eyes/preference.webp"],
  roman_industry_mystery: ["assets/cutins/eyes/roman_industry_mystery.webp"],
  simone_brooks: ["assets/cutins/eyes/simone_brooks.webp", "assets/cutins/eyes/simone_brooks_2.webp"],
  two_am: ["assets/cutins/eyes/two_am.webp", "assets/cutins/eyes/two_am_2.webp", "assets/cutins/eyes/two_am_3.webp"]
};
export function eyeStrip(id){
  const set = EYE_STRIPS[id];
  return set && set.length ? set[Math.floor(Math.random() * set.length)] : null;
}
