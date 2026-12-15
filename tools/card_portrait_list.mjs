// Lists, for every fighter on the Versus pick screen, the conversation picture their card shows and where the face is in it.
// Used by tools/build_card_portraits.py:  node tools/card_portrait_list.mjs | python3 tools/build_card_portraits.py
//
// Which picture (Amber, Dec 14 2026): "they should be facing the gamer, like head on"; green flags "happy or neutral";
// "villains can look menacing". So each fighter's card shows the most forward-facing picture in their own set:
//   - Amy, her friends and the green flags: a happy or calm one. Malik, Min and Mia as green flags get their happiest.
//   - the villains: their menacing picture, which in almost every set is the one that looks straight out at you.
//     Derrick and Reggie use "upset" instead (their menacing is turned away; upset is head-on).
//   - Jade, Xavier, James, Simone, Camila, Blake and Evan have no head-on picture in their sets; theirs is the least turned.
// [picture, eye line px, chin px, picture height px, size on the card]. The numbers were read off each chosen picture
// with a pixel ruler on Dec 14. For a lowered head (most menacing pictures) the eye line is where the eyes are in that
// picture and the eye-to-chin distance is the character's usual one, so a bowed head is not blown up to fill the card.
// Size: the same idea as HEAD_FIT in data/artFit.js, the other way round. Wide, big-eyed faces (Amy, Jade, Chloe, Mia,
// Christy) are a little smaller on the card and in-between ones (Andrew, Malik, Camila, Ivy) slightly, so that every
// face covers about the same area as the narrow, realistic ones.
import {TALK_FACES} from '../data/talkFaces.js';
import {VERSUS_ROSTER} from '../data/versusRoster.js';
const T = 'assets/portraits/talk/', A = 'assets/portraits/talk_additions/';
const CARDS = {
  amy:      [T + 'amy/neutral.webp', 276, 352, 657, 0.92],
  malik:    [T + 'malik/determined_10.webp', 205, 311, 900, 0.95],
  malik_gf: [T + 'malik/determined_10.webp', 205, 311, 900, 0.95],
  min:      [T + 'min/neutral_15.webp', 245, 322, 900],
  min_gf:   [T + 'min/amused_12.webp', 249, 327, 900],
  jade:     [T + 'jade/neutral_17.webp', 247, 329, 900, 0.88],
  chloe:    [T + 'chloe/amused_15.webp', 306, 387, 900, 0.88],
  mia:      [T + 'mia/neutral_30.webp', 229, 308, 900, 0.88],
  mia_gf:   [T + 'mia/determined_10.webp', 242, 321, 900, 0.88],
  xavier:   [T + 'xavier/neutral_02.webp', 190, 274, 900],
  james:    [T + 'james/amused_05.webp', 306, 402, 900],
  andrew:   [T + 'andrew/amused_05.webp', 243, 341, 900, 0.95],
  christy:  [T + 'christy/determined_09.webp', 203, 287, 900, 0.92],
  two_am:                    [A + 'two_am/menacing.webp', 222, 314, 720],
  preference:                [A + 'preference/menacing.webp', 235, 316, 720],
  coworker:                  [A + 'coworker/menacing.webp', 222, 294, 720],
  house_date:                [A + 'house_date/menacing.webp', 222, 300, 720],
  demon:                     [A + 'demon/menacing.webp', 234, 313, 720],
  broke_dreamer:             [A + 'broke_dreamer/menacing.webp', 224, 306, 720],
  millionaire:               [A + 'millionaire/menacing.webp', 310, 400, 720],
  body_bag:                  [A + 'body_bag/upset.webp', 198, 276, 720],
  dark_humor:                [A + 'dark_humor/upset.webp', 124, 196, 720],
  old_young:                 [A + 'old_young/menacing.webp', 285, 367, 720],
  lucien_reservation_mirage: [A + 'lucien_reservation_mirage/menacing.webp', 187, 251, 720],
  nico_boundary_pusher:      [A + 'nico_boundary_pusher/menacing.webp', 215, 286, 720],
  blake_disruptor:           [A + 'blake_disruptor/menacing.webp', 179, 249, 720],
  julian_softboi_savior:     [A + 'julian_softboi_savior/menacing.webp', 192, 267, 720],
  love_bomber:               [A + 'love_bomber/menacing.webp', 220, 299, 720],
  ivy_mercer:                [A + 'ivy_mercer/menacing.webp', 181, 256, 720, 0.98],
  simone_brooks:             [A + 'simone_brooks/menacing.webp', 208, 274, 720],
  camila_reyes:              [A + 'camila_reyes/menacing.webp', 208, 291, 720, 0.95],
  normal_fake:               [A + 'normal_fake/menacing.webp', 173, 243, 720]
};
const out = [];
for (const f of VERSUS_ROSTER) {
  if (out.some(o => o.id === f.id)) continue;
  const c = CARDS[f.id];
  if (c) { out.push({id: f.id, src: c[0], eye: c[1] / c[3], chin: c[2] / c[3], scale: c[4] || 1}); continue; }
  if (f.group === 'boss') { const row = TALK_FACES[f.id].neutral; out.push({id: f.id, src: `${T}bosses/${f.id}/neutral.webp`, eye: row[0], chin: row[1], scale: 1}); continue; }
  throw new Error('no card picture chosen for ' + f.id);
}
console.log(JSON.stringify(out));
