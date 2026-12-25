// Modular 3D closet: which GLB piece each closet item becomes on 3D Amy.
//
// Keys are the SAME item ids the 2D closet already uses (data/closetManifest.js),
// so purchases, saves and Soft Life Funds prices carry over unchanged. Until an
// item has a part here, 3D Amy simply wears her base outfit for that slot and the
// 2D paper doll keeps working exactly as it does now.
//
// Each part:
//   glb    path to a GLB exported on Amy's skeleton (same bone names), or a rigid prop
//   hides  names of base-body meshes this piece covers (e.g. the base top under a jacket)
//   bone   for rigid props (earrings, bags, glasses): the bone to attach to, e.g. 'Head'
//
// Example (when the files exist):
//   'top_pink_heart_crop': {glb: 'assets/3d/characters/amy/parts/top_pink_heart_crop.glb', hides: ['Amy_Top']},
//   'acc_gold_hoops':      {glb: 'assets/3d/characters/amy/parts/acc_gold_hoops.glb', bone: 'Head'},
//   snug   Dec 14 (Amber: "a lot of the skirts should be smaller. They're way too big on her"). Every piece is already
//          narrowed with the dress-up body to regular Amy's measurements (js/battle/bodyFit.js); a piece that still
//          hangs wide after that gets this much more of the same (1.5 = half as much again).
//   under  Dec 22: colour of the piece, given to what little of her bra (dress, top) or briefs (dress, bottom) shows under it
//   canonical  true for pieces of Amy's own everyday outfit: regular Amy already wears them, so wearing only
//              canonical pieces keeps regular Amy; anything else switches her to the dress-up base + pieces
import {DEV_MODELS} from './characterModels.js';

// Heels tip her feet onto the balls and lift her 1 cm while they're worn (ChatGPT's heels fit data,
// Amy_Heels_Attachment_Pose.json: joint-local XYZW deltas composed after the animation; models3d.js equipPart).
const HEELS_POSE = {liftY: 0.01, rotations: {
  'mixamorig:LeftFoot': [-0.10945858, 0, 0.11176111, 0.98768836], 'mixamorig:LeftToeBase': [0.14090118, 0, 0, 0.99002367],
  'mixamorig:RightFoot': [-0.06687081, 0, 0.16025598, 0.98480773], 'mixamorig:RightToeBase': [0.15643442, 0, 0, 0.98768836],
}};

export const CLOSET_PARTS = {
  // her default hair; tools/make_closet_part.py afro (worn by the older bald base; the Dec 12 base has its own)
  amy_hair_001: {glb: 'assets/3d/characters/amy/parts/amy_hair_001_afro.glb'},
  // Dec 15: styles from Crown & Coil, fitted from Amber's Tripo hair models (test/tools/hair/slts_fit_amy_hair.py). Each file is the
  // hair plus its roots (her scalp inside the hairline in the hair's colour). They are worn on BALD_HEAD, see below.
  // sway: the hair moves (models3d.js _sway). onTop: long hair is drawn over the cardigan where the two meet.
  amy_hair_012: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_012_big_afro.glb', sway: 1},
  amy_hair_016: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_016_ponytail.glb', sway: 1, locks: {kind: 'loose'}, onTop: 3000},
  // locks: Dec 21, hair with joints of its own (test/tools/hair/slts_hair_rig.py), moved by js/battle/hairLocks.js as the Calamity
  // War locs are. 'locks': every loc or braid by itself. 'loose': hair that isn't braided. 'rope': a few thick braids or a braided tail.
  // Dec 15 (evening): two more from Amber's second batch of Tripo models. These came fused to a mannequin head and bust;
  // test/tools/hair/slts_hair_strip.py takes the mannequin out before the fitter runs (recipes in test/tools/hair/README.md)
  amy_hair_018: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_018_purple_twists.glb', sway: 1, locks: {kind: 'rope'}, onTop: 3000},
  amy_hair_019: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_019_half_up_waves.glb', sway: 1, locks: {kind: 'loose'}, onTop: 3000},
  amy_hair_020: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_020_low_braid.glb', sway: 1, locks: {kind: 'rope'}},
  amy_hair_021: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_021_silk_press.glb', sway: 1, locks: {kind: 'loose'}, onTop: 3000},
  amy_hair_022: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_022_loose_waves.glb', sway: 1, locks: {kind: 'loose'}, onTop: 3000},
  amy_hair_023: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_023_straight_fringe.glb', sway: 1, locks: {kind: 'loose'}, onTop: 3000},
  amy_hair_024: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_024_long_middle_part.glb', sway: 1, locks: {kind: 'loose'}, onTop: 3000},
  // Dec 16: ten more styles from Amber's pack of 13 hair-only models (the other three replaced 019, 021 and 024);
  // test/tools/hair/slts_hair_pack13.py makes the working copies, recipes are in test/tools/hair/slts_hair_recipes.py
  amy_hair_025: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_025_down_waves_bangs.glb', sway: 1, locks: {kind: 'loose'}, onTop: 3000},
  amy_hair_026: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_026_half_up_locs.glb', sway: 1, locks: {kind: 'locks'}, onTop: 3000},
  amy_hair_027: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_027_loose_locs.glb', sway: 1, locks: {kind: 'locks'}, onTop: 3000},
  amy_hair_028: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_028_fulani_braids.glb', sway: 1, locks: {kind: 'locks'}, onTop: 3000},
  amy_hair_029: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_029_twist_out.glb', sway: 1, locks: {kind: 'locks'}},
  amy_hair_030: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_030_pink_curly_bob.glb', sway: 1, locks: {kind: 'loose'}},
  amy_hair_031: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_031_high_puff.glb', sway: 1},
  amy_hair_032: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_032_twin_puffs.glb', sway: 1},
  amy_hair_033: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_033_bantu_knots.glb', sway: 1},
  amy_hair_034: {glb: 'test/assets/3d/characters/amy/parts/amy_hair_034_cornrows_ponytail.glb', sway: 1, locks: {kind: 'rope'}, onTop: 3000},
  // Dec 12: her cardigan, separated and rebuilt by Shun (source/dec12/05_...); tools/build_amy_piece.py
  // Dec 22: its body rebuilt, sleeves kept (test/tools/hair/slts_cardigan.py)
  amy_outerwear_001: {glb: 'test/assets/3d/characters/amy/parts/amy_cardigan_v2.glb', canonical: true},
  // her everyday top, jeans and boots are baked into regular Amy; on the dress-up base (e.g. after she takes the
  // cardigan off) the 2D defaults are shown with her own 3D pieces
  amy_tops_009: {glb: 'assets/3d/characters/amy/parts/amy3d_top_regular_pink_top.glb', mask: 'assets/3d/characters/amy/parts/amy3d_top_regular_pink_top.mask.json', canonical: true},
  amy_bottoms_001: {glb: 'assets/3d/characters/amy/parts/amy3d_bottom_regular_belted_jeans.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_regular_belted_jeans.mask.json', canonical: true},
  amy_shoes_011: {glb: 'assets/3d/characters/amy/parts/amy3d_shoes_regular_pink_boots.glb', mask: 'assets/3d/characters/amy/parts/amy3d_shoes_regular_pink_boots.mask.json', canonical: true},
  // Dec 13: first auto-fitted (tools/fit_amy_garment.py), now the Blender fits from the latest wardrobe handoff
  amy3d_top_knit_crop:     {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_knit_crop.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_knit_crop.mask.json', under: '#e4d8c2'},
  amy3d_bottom_knit_skirt: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_knit_skirt.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_knit_skirt.mask.json', snug: 1.6, legs: true, under: '#e4d8c2'},
  amy3d_dress_red_ruched:  {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_red_ruched.glb', mask: 'assets/3d/characters/amy/parts/amy3d_dress_red_ruched.mask.json', legs: true, snug: 1.6, under: '#5c0a20'},
  amy3d_dress_gold_gown:   {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_gold_gown.glb', mask: 'assets/3d/characters/amy/parts/amy3d_dress_gold_gown.mask.json', legs: true, under: '#c98a50'},
  // Dec 13: Wardrobe Pack 01, fitted in Blender on the dress-up base (tools/build_amy_piece.py --compress)
  amy3d_dress_gothic_01: {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_gothic_01.glb', mask: 'assets/3d/characters/amy/parts/amy3d_dress_gothic_01.mask.json', legs: true, under: '#121114'},
  amy3d_dress_gothic_02: {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_gothic_02.glb', mask: 'assets/3d/characters/amy/parts/amy3d_dress_gothic_02.mask.json', legs: true, under: '#121114'},
  amy3d_dress_gothic_03: {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_gothic_03.glb', mask: 'assets/3d/characters/amy/parts/amy3d_dress_gothic_03.mask.json', legs: true, under: '#121114'},
  amy3d_dress_lolita_bw: {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_lolita_bw.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_dress_lolita_bw.mask.json', legs: true, under: '#17161a'},
  amy3d_dress_lolita_pink: {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_lolita_pink.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_dress_lolita_pink.mask.json', legs: true, under: '#e9a9b0'},
  amy3d_bottom_pink_pencil: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_pink_pencil.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_pink_pencil.mask.json', legs: true, under: '#b96a72'},
  // Dec 13: latest wardrobe handoff (tools/build_amy_piece.py --compress)
  amy3d_top_black_leather_harness_top: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_black_leather_harness_top.glb', mask: 'assets/3d/characters/amy/parts/amy3d_top_black_leather_harness_top.mask.json', under: '#1b1a1d'},
  amy3d_top_black_leather_jacket_top: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_black_leather_jacket_top.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_black_leather_jacket_top.mask.json', under: '#1b1a1d'},
  amy3d_top_black_purple_track_set_track_jacket: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_black_purple_track_set_track_jacket.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_black_purple_track_set_track_jacket.mask.json', under: '#8b5cc4'},
  amy3d_top_casual_black_layered_jacket: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_casual_black_layered_jacket.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_casual_black_layered_jacket.mask.json', under: '#e6e6ea'},
  amy3d_top_formal_blouse: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_formal_blouse.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_formal_blouse.mask.json', under: '#dccfb8'},
  amy3d_top_lavender_zip_hoodie: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_lavender_zip_hoodie.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_lavender_zip_hoodie.mask.json', under: '#bda6dc'},
  amy3d_top_lilac_puffer_top: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_lilac_puffer_top.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_lilac_puffer_top.mask.json', under: '#f0b9cc'},
  amy3d_top_pink_varsity_cargo_layered_jacket: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_pink_varsity_cargo_layered_jacket.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_pink_varsity_cargo_layered_jacket.mask.json', under: '#ecebea'},
  amy3d_top_pink_varsity_jacket: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_pink_varsity_jacket.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_pink_varsity_jacket.mask.json', under: '#f2a9c4'},
  amy3d_top_pink_varsity_pleats_layered_jacket: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_pink_varsity_pleats_layered_jacket.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_pink_varsity_pleats_layered_jacket.mask.json', under: '#f0ecea'},
  amy3d_top_pink_velour_tracksuit_hoodie: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_pink_velour_tracksuit_hoodie.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_pink_velour_tracksuit_hoodie.mask.json', under: '#e2a3a8'},
  amy3d_top_red_draped_halter: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_red_draped_halter.glb', mask: 'assets/3d/characters/amy/parts/amy3d_top_red_draped_halter.mask.json', under: '#8a0f36'},
  amy3d_top_red_shimmer_halter: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_red_shimmer_halter.glb', mask: 'assets/3d/characters/amy/parts/amy3d_top_red_shimmer_halter.mask.json', under: '#6d0f26'},
  amy3d_top_satin_bow_blouse: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_satin_bow_blouse.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_satin_bow_blouse.mask.json', under: '#cfccc0'},
  amy3d_top_school_cardigan_top: {glb: 'test/assets/3d/characters/amy/parts/amy3d_top_school_cardigan_top.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_top_school_cardigan_top.mask.json', under: '#efe3cf'},
  amy3d_bottom_black_leather_harness_skirt: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_black_leather_harness_skirt.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_black_leather_harness_skirt.mask.json', legs: true, under: '#1b1a1d'},
  amy3d_bottom_black_leather_jacket_skirt_shorts: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_black_leather_jacket_skirt_shorts.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_black_leather_jacket_skirt_shorts.mask.json', legs: true, under: '#1b1a1d'},
  amy3d_bottom_black_purple_track_set_leggings: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_black_purple_track_set_leggings.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_black_purple_track_set_leggings.mask.json', under: '#141216'},
  amy3d_bottom_brown_pencil_skirt: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_brown_pencil_skirt.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_brown_pencil_skirt.mask.json', snug: 1.35, legs: true, under: '#241614'},
  amy3d_bottom_denim_shorts: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_denim_shorts.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_denim_shorts.mask.json', under: '#2b3b5c'},
  amy3d_bottom_formal_trousers: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_formal_trousers.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_formal_trousers.mask.json', under: '#3a2519'},
  amy3d_bottom_lavender_sweatpants: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_lavender_sweatpants.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_lavender_sweatpants.mask.json', under: '#bda6dc'},
  amy3d_bottom_pink_varsity_cargo_pants: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_pink_varsity_cargo_pants.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_bottom_pink_varsity_cargo_pants.mask.json', under: '#e793a4'},
  amy3d_bottom_pink_varsity_pleats_skirt: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_pink_varsity_pleats_skirt.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_pink_varsity_pleats_skirt.mask.json', legs: true, under: '#e8a9c4'},
  amy3d_bottom_pink_velour_tracksuit_joggers: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_pink_velour_tracksuit_joggers.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_bottom_pink_velour_tracksuit_joggers.mask.json', under: '#dba0a4'},
  amy3d_bottom_red_tie_mini_skirt: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_red_tie_mini_skirt.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_red_tie_mini_skirt.mask.json', legs: true, under: '#8a0f36'},
  amy3d_bottom_red_shimmer_mini: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_red_shimmer_mini.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_red_shimmer_mini.mask.json', legs: true, under: '#6d0f26'},
  amy3d_bottom_school_pleated_skirt: {glb: 'test/assets/3d/characters/amy/parts/amy3d_bottom_school_pleated_skirt.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_school_pleated_skirt.mask.json', legs: true, under: '#d0c0a4'},
  amy3d_dress_cream_knit: {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_cream_knit.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_dress_cream_knit.mask.json', legs: true, under: '#e4d8c2'},
  amy3d_dress_lolita_pink_long: {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_lolita_pink_long.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_dress_lolita_pink_long.mask.json', legs: true, under: '#e9a9b0'},
  amy3d_dress_purple_evening: {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_purple_evening.glb', mask: 'assets/3d/characters/amy/parts/amy3d_dress_purple_evening.mask.json', legs: true, under: '#23092b'},
  amy3d_dress_purple_satin: {glb: 'test/assets/3d/characters/amy/parts/amy3d_dress_purple_satin.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_dress_purple_satin.mask.json', legs: true, under: '#b199d6'},
  amy3d_shoes_black_purple_track_set_sneakers: {glb: 'test/assets/3d/characters/amy/parts/amy3d_shoes_black_purple_track_set_sneakers.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_shoes_black_purple_track_set_sneakers.mask.json'},
  amy3d_shoes_denim_set_footwear: {glb: 'test/assets/3d/characters/amy/parts/amy3d_shoes_denim_set_footwear.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_shoes_denim_set_footwear.mask.json'},
  amy3d_shoes_pink_high_heels: {glb: 'test/assets/3d/characters/amy/parts/amy3d_shoes_pink_high_heels.glb', mask: 'assets/3d/characters/amy/parts/amy3d_shoes_pink_high_heels.mask.json', pose: HEELS_POSE},
  amy3d_shoes_pink_varsity_pleats_sneakers: {glb: 'test/assets/3d/characters/amy/parts/amy3d_shoes_pink_varsity_pleats_sneakers.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_shoes_pink_varsity_pleats_sneakers.mask.json'},
  amy3d_shoes_school_uniform_footwear: {glb: 'test/assets/3d/characters/amy/parts/amy3d_shoes_school_uniform_footwear.glb', mask: 'test/assets/3d/characters/amy/parts/amy3d_shoes_school_uniform_footwear.mask.json'},
  // Dec 13: Amy's own outfits, piece by piece (ChatGPT Part B)
  amy3d_shoes_regular_pink_boots: {glb: 'assets/3d/characters/amy/parts/amy3d_shoes_regular_pink_boots.glb', mask: 'assets/3d/characters/amy/parts/amy3d_shoes_regular_pink_boots.mask.json'},
  amy3d_shoes_goddess_gold_boots: {glb: 'assets/3d/characters/amy/parts/amy3d_shoes_goddess_gold_boots.glb', mask: 'assets/3d/characters/amy/parts/amy3d_shoes_goddess_gold_boots.mask.json'},
  amy3d_bottom_regular_belted_jeans: {glb: 'assets/3d/characters/amy/parts/amy3d_bottom_regular_belted_jeans.glb', mask: 'assets/3d/characters/amy/parts/amy3d_bottom_regular_belted_jeans.mask.json'},
  amy3d_hat_goddess_crown: {glb: 'assets/3d/characters/amy/parts/amy3d_hat_goddess_crown.glb', mask: 'assets/3d/characters/amy/parts/amy3d_hat_goddess_crown.mask.json'},
  amy3d_goddess_sleeve_drapes: {glb: 'assets/3d/characters/amy/parts/amy3d_goddess_sleeve_drapes.glb', mask: 'assets/3d/characters/amy/parts/amy3d_goddess_sleeve_drapes.mask.json', flutter: 0.035},
  amy3d_top_regular_pink_top: {glb: 'assets/3d/characters/amy/parts/amy3d_top_regular_pink_top.glb', mask: 'assets/3d/characters/amy/parts/amy3d_top_regular_pink_top.mask.json'},
  amy3d_top_goddess_jeweled_bodice: {glb: 'assets/3d/characters/amy/parts/amy3d_top_goddess_jeweled_bodice.glb', mask: 'assets/3d/characters/amy/parts/amy3d_top_goddess_jeweled_bodice.mask.json'},
};
// The dress-up base is bald, so if her current hairstyle has no 3D piece yet she keeps this one.
export const BASE_HAIR = 'amy_hair_001';
// Dec 15: the Dec 12 dress-up base has no head under its baked afro: its head piece (Amy_Body_1) is a face, her earrings
// and the afro, with no skull, ears or nape. So a different hairstyle had nothing to sit on. While one is worn, this
// piece stands in for Amy_Body_1: her own face (same paint, edge cleaned just above the brows) on a full head (skull,
// ears and nape fitted from the older bald base, skin tone matched to hers) with clean gold hoops.
// Built by test/tools/hair/slts_build_amy_head.py (see the README there).
export const BALD_HEAD = {glb: 'test/assets/3d/characters/amy/parts/amy_head_bald.glb', hides: ['Amy_Body_1']};

// Dec 12 (Amber): the 2D-only clothes are hidden from the shop and the closet; a whole new 3D collection is
// replacing them, piece by piece. Nothing is deleted: the items, prices and saves stay in closetManifest.js,
// and setting this to true brings the 2D-only pieces back.
export const SHOW_2D_ONLY_CLOTHES = false;
export function hasPiece3d(id){ return !!(CLOSET_PARTS[id] && CLOSET_PARTS[id].glb); }
// Whether an item shows in the shop / closet lists
// supersededBy: a duplicate of another closet item (Amy's regular 3D top/jeans/boots ARE her default pieces now)
export function wardrobeVisible(item){ return !item.supersededBy && (SHOW_2D_ONLY_CLOTHES || hasPiece3d(item.id)); }

export const CLOSET_SLOTS = ['hair', 'top', 'bottom', 'dress', 'full', 'swim', 'outerwear', 'shoes', 'accessories'];

// Whether the outfit has a 3D piece that ISN'T part of Amy's everyday look (then she needs the dress-up base)
export function wearsNonCanonical3d(outfit){
  for(const slot of CLOSET_SLOTS){
    const v = outfit && outfit[slot];
    for(const item of (Array.isArray(v) ? v : (v ? [v] : [])))
      if(item && item.id !== BASE_HAIR && hasPiece3d(item.id) && !CLOSET_PARTS[item.id].canonical) return true;
  }
  return false;
}
// The model to show for Amy in this outfit: regular Amy (everyday outfit baked in) unless she's wearing
// something else from the 3D closet, then the dress-up base that the pieces go on
// (also when she has deliberately taken off a piece regular Amy has baked in: outfit.removed, set by the closet)
const BAKED_SLOTS = ['outerwear', 'top', 'bottom', 'shoes'];
export function removedBaked(outfit){ const r = outfit && outfit.removed; return !!r && BAKED_SLOTS.some(s => r[s]); }
// Only her hairstyle differs from her everyday look: everything else she has on is what regular Amy wears
function onlyHairDiffers(outfit){ return !removedBaked(outfit) && !wearsNonCanonical3d({...outfit, hair: null}); }
export function dressedEntry(entry, outfit){
  if(!entry || !entry.dressUp || !DEV_MODELS[entry.dressUp] || !(wearsNonCanonical3d(outfit) || removedBaked(outfit))) return entry;
  return {...entry, ...DEV_MODELS[onlyHairDiffers(outfit) ? 'amy_everyday_hair' : entry.dressUp], dressUp: null};
}

// The parts to put on for an outfit (only items that already have a 3D piece)
export function partsForOutfit(outfit, {keepHair = true, hairBaked = false, clothesBaked = false} = {}){
  if(hairBaked) keepHair = false;
  const out = [];
  if(!outfit) outfit = {};
  for(const slot of CLOSET_SLOTS){
    if(clothesBaked && slot !== 'hair') continue;   // her everyday clothes are part of this model
    const v = outfit[slot];
    const items = Array.isArray(v) ? v : (v ? [v] : []);
    items.forEach((item, i) => {
      const part = item && CLOSET_PARTS[item.id];
      if(hairBaked && item.id === BASE_HAIR) return;   // the base already has her afro
      // a hair colour chosen at the salon rides along with the hair piece (js/closet/hairColor.js re-paints it)
      const tinted = slot === 'hair' && part && outfit.hairColor && outfit.hairColor !== 'original' ? {...part, tint: outfit.hairColor} : part;
      if(part && part.glb) out.push({slot: slot === 'accessories' ? `acc:${item.category || i}` : slot, item, part: tinted});
    });
  }
  // her everyday look has the pink top under the cardigan even when the save's top slot is empty (the default
  // full-outfit/jeans order leaves it empty): show it unless she took her top off on purpose or wears a dress
  const rm = outfit.removed || {};
  if(!clothesBaked && !outfit.top && !outfit.dress && !outfit.full && !outfit.swim && !rm.top && CLOSET_PARTS.amy_tops_009)
    out.push({slot: 'top', item: {id: 'amy_tops_009'}, part: CLOSET_PARTS.amy_tops_009, stand_in: true});
  if(keepHair && !out.some(p => p.slot === 'hair') && CLOSET_PARTS[BASE_HAIR])
    out.push({slot: 'hair', item: {id: BASE_HAIR}, part: CLOSET_PARTS[BASE_HAIR], stand_in: true});
  // any hairstyle other than the afro baked into the base goes on the bald head piece (first, so the hair lands on it)
  if(hairBaked && out.some(p => p.slot === 'hair')) out.unshift({slot: 'head', item: {id: 'amy_head_bald'}, part: BALD_HEAD, stand_in: true});
  return out;
}

// Which equipped pieces 3D Amy can't show yet (for honest notes in the Studio)
export function missing3d(outfit){
  const out = [];
  for(const slot of CLOSET_SLOTS){
    const v = outfit && outfit[slot];
    (Array.isArray(v) ? v : (v ? [v] : [])).forEach(item => { if(item && !CLOSET_PARTS[item.id]) out.push(item); });
  }
  return out;
}
