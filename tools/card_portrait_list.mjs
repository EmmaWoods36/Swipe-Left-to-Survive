// Lists, for every fighter on the Versus pick screen, the neutral conversation picture and its face measurements.
// Used by tools/build_card_portraits.py:  node tools/card_portrait_list.mjs | python3 tools/build_card_portraits.py
import {TALK_PORTRAIT_MANIFEST} from '../data/talkPortraitManifest.js';
import {TALK_FACES, NO_FACE} from '../data/talkFaces.js';
import {VILLAIN_TALK_SETS} from '../data/villainTalkSets.js';
import {VERSUS_ROSTER} from '../data/versusRoster.js';
const base = f => f.replace(/\.webp$/, '').split('/').pop();
// Which neutral picture a card shows when the first one listed is not the best (both are the pictures that were measured by hand).
const PICK = {james: 'neutral_02', min: 'neutral_06'};
// Card-only face readings [eye, chin] in pixels of the picture, with the picture's height. The conversation numbers for
// these five are a little off (checked Dec 14 with the lines drawn over the pictures: the chin line sat below the chin
// for Amy, James, Min and Christy, and through Malik's smile). In conversation everyone is fitted to Amy's numbers and
// those sizes are the ones Amber approved, so they stay as they are; a row of cards side by side needs the true ones.
// Jade, Chloe and Mia are drawn with bigger heads and much bigger hair than the men, so at the same eye-to-chin size
// their hair ran off the top of the card. A little smaller, just for the card.
const CARD_SCALE = {jade: 0.86, chloe: 0.86, mia: 0.86};
const CARD_ROW = {amy: [276, 352, 657], james: [302, 398, 900], min: [258, 343, 900], malik: [152, 262, 900], christy: [178, 262, 900]};
const out = [];
for (const f of VERSUS_ROSTER) {
  const id = f.base || f.id; if (out.some(o => o.id === id)) continue;
  let src = null;
  if (id === 'amy') src = 'assets/portraits/talk/amy/neutral.webp';
  else if (f.group === 'boss') src = `assets/portraits/talk/bosses/${id}/neutral.webp`;
  else if (VILLAIN_TALK_SETS[id]) src = VILLAIN_TALK_SETS[id].neutral;
  else { const list = (TALK_PORTRAIT_MANIFEST[id]?.moods.neutral || []).filter(p => TALK_FACES[id]?.[base(p)] && !(NO_FACE[id] || []).includes(base(p))); src = list.find(p => base(p) === PICK[id]) || list[0] || null; }
  const c = CARD_ROW[id];
  const row = c ? [c[0] / c[2], c[1] / c[2]] : src && TALK_FACES[id]?.[base(src)];
  out.push({id, group: f.group, src, eye: row?.[0], chin: row?.[1], scale: CARD_SCALE[id] || 1});
}
console.log(JSON.stringify(out));
