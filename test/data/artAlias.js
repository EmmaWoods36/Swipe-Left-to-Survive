// Cast corrections, kept in one place (Amber, Dec 14 2026).
//
// 1. Whose pictures a character uses, when they are filed under another name.
//    - Nico Hart: "'Roman' is Nico." The wavy-haired man in the black jacket is Nico. His
//      conversation drawing, fight drawing and dating photos were all filed under
//      roman_industry_mystery, so Nico uses that folder's pictures. (His 3D model, his headshot,
//      his attack pose and his eye strips were already this man.) Nothing was moved or
//      overwritten: the pictures that used to show as Nico, a different man, are still on disk.
//    - Jay (two_am): Amber's Dec 14 pictures, "Updated Jay for prologue and dating profile".
//      New files, so his earlier pictures are still on disk too. (His new dating photo is named
//      outright in data/loveLoopGallery.js and js/scenes/openingCinematic.js: he has no LoveLoop
//      profile of his own, so nothing looks it up by id.)
//    kind: 'talk'   assets/sprites/clean/talk/<id>.png        conversation drawing (also the VS
//                                                              screen, big-move cut-in, Versus cards)
//          'battle' assets/sprites/clean/battle/<id>.png      2D fight drawing
//          'photo'  assets/portraits/loveloop/<id>.webp       dating profile photo
//    Conversation portraits (data/talkPortraitManifest.js), dating galleries
//    (data/loveLoopGallery.js) and the fight tables list their files outright; those entries
//    were pointed at the same pictures by hand.
const ART = {
  nico_boundary_pusher: {talk: 'roman_industry_mystery', battle: 'roman_industry_mystery', photo: 'roman_industry_mystery'},
  two_am: {talk: 'two_am_dec14'}
};
export const artId = (id, kind) => (ART[id] && ART[id][kind]) || id;

// A conversation drawing that lives outside the shared folder, by art id. Jay's new one has a folder
// of its own so that the test-copy builder (tools/make_test_area.py) carries just that file and
// leaves everyone else's drawings where the live game has them.
const TALK_FILE = {two_am_dec14: 'test/assets/sprites/clean/talk_dec14/two_am.png'};
// The conversation drawing for a character: use this instead of building the path by hand.
export function talkArt(id){
  const a = artId(id, 'talk');
  return TALK_FILE[a] || `assets/sprites/clean/talk/${a}.png`;
}

// 2. Out of play. "I don't think there is a Roman. I think there was a name change at some point
//    in development, because there are only 21 villains." Roman Vega (Industry Mystery) is not in
//    the story order, not on LoveLoop, not in Versus and not in the photo studio. His record,
//    lines, moves and effects are all still in the files: take his id off this list and he is back
//    (he would need pictures of his own, since the ones he had are Nico's).
export const RETIRED = ['roman_industry_mystery'];
export const isRetired = id => RETIRED.includes(id);
