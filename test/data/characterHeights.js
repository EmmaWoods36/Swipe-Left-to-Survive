// Real-world heights in centimetres, so every character is drawn on one scale.
// Amy is 5'4" (163 cm). Everyone human stays within 1–2 standard deviations of
// the average for their gender (women ~162 cm ± 7 → 148–176 cm, 4'10"–5'9";
// men ~175 cm ± 7.5 → 160–190 cm, 5'3"–6'3").
// The bosses are not human: The Algorithm is about 7'6", The Pattern about 10'.
// Big enough to be "oh no", not so big the fight stops making sense.
// Rule (agreed with Amber): these are BODY heights. Hair, crowns, heels, auras,
// tendrils and effects add to how big someone looks, never to their body
// (see EXTRA_CM below). Goddess Amy grows to 9' when she transforms: eye level
// with The Pattern (an equal), while The Pattern stays the biggest thing she
// has ever faced.
export const HEIGHTS_CM = {
  amy: 163,                  // 5'4"
  goddess_amy: 274,          // 9'0" once transformed (grows from 5'4" during the transformation)

  // friends
  malik: 183, min: 175, jade: 170, chloe: 160, mia: 157,

  // the people who work where Amy goes: no height given yet, so the average for their gender
  // (the rule above) until Amber says otherwise
  val: 162, sabrina: 162, eli: 175, cherise: 162, cameron: 175,

  // green flags
  xavier: 185, james: 181, andrew: 178, christy: 165,

  // red flags (men)
  two_am: 180, preference: 185, house_date: 178, demon: 176, broke_dreamer: 172,
  millionaire: 188, coworker: 179, body_bag: 174, dark_humor: 177, old_young: 182,
  lucien_reservation_mirage: 186, roman_industry_mystery: 181, nico_boundary_pusher: 184,
  blake_disruptor: 189, julian_softboi_savior: 171, love_bomber: 183, normal_fake: 178,

  // red flags (women)
  ivy_mercer: 168, simone_brooks: 166, camila_reyes: 158,

  // bosses
  algorithm: 229,           // 7'6"
  pattern: 305              // 10'
};

// What the drawing has above the head / under the feet beyond the body itself
// (the game measures the whole drawing, so these are added on top of the body).
export const EXTRA_CM = {
  amy: 10,                   // afro
  goddess_amy: 35,           // afro + crown + heels, scaled up with her
  pattern: 18                // the halo of chains above its head
};

export const AVERAGE_CM = 172;
export function heightCm(id){ return HEIGHTS_CM[id] || AVERAGE_CM; }
// height of the drawing from feet to the top of the hair
export function drawnHeightCm(id){ return heightCm(id) + (EXTRA_CM[id] || 0); }
