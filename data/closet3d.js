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
//   canonical  true for pieces of Amy's own everyday outfit: regular Amy already wears them, so wearing only
//              canonical pieces keeps regular Amy; anything else switches her to the dress-up base + pieces
import {DEV_MODELS} from './characterModels.js';

export const CLOSET_PARTS = {
  // her default hair; tools/make_closet_part.py afro (worn by the older bald base; the Dec 12 base has its own)
  amy_hair_001: {glb: 'assets/3d/characters/amy/parts/amy_hair_001_afro.glb'},
  // Dec 12: her cardigan, separated and rebuilt by Shun (source/dec12/05_...); tools/build_amy_piece.py
  amy_outerwear_001: {glb: 'assets/3d/characters/amy/parts/amy_cardigan_v1.glb', canonical: true},
  // Dec 13: Amber's Tripo outfits, split and fitted to the dress-up base automatically (tools/fit_amy_garment.py)
  amy3d_top_knit_crop:     {glb: 'assets/3d/characters/amy/parts/amy3d_top_knit_crop.glb'},
  amy3d_bottom_knit_skirt: {glb: 'assets/3d/characters/amy/parts/amy3d_bottom_knit_skirt.glb'},
  amy3d_dress_red_ruched:  {glb: 'assets/3d/characters/amy/parts/amy3d_dress_red_ruched.glb'},
  amy3d_dress_gold_gown:   {glb: 'assets/3d/characters/amy/parts/amy3d_dress_gold_gown.glb'},
  // Dec 13: Wardrobe Pack 01, fitted in Blender on the dress-up base (tools/build_amy_piece.py --compress)
  amy3d_dress_gothic_01: {glb: 'assets/3d/characters/amy/parts/amy3d_dress_gothic_01.glb'},
  amy3d_dress_gothic_02: {glb: 'assets/3d/characters/amy/parts/amy3d_dress_gothic_02.glb'},
  amy3d_dress_gothic_03: {glb: 'assets/3d/characters/amy/parts/amy3d_dress_gothic_03.glb'},
  amy3d_dress_lolita_bw: {glb: 'assets/3d/characters/amy/parts/amy3d_dress_lolita_bw.glb'},
  amy3d_dress_lolita_pink: {glb: 'assets/3d/characters/amy/parts/amy3d_dress_lolita_pink.glb'},
  amy3d_bottom_pink_pencil: {glb: 'assets/3d/characters/amy/parts/amy3d_bottom_pink_pencil.glb'},
};
// The dress-up base is bald, so if her current hairstyle has no 3D piece yet she keeps this one.
export const BASE_HAIR = 'amy_hair_001';

// Dec 12 (Amber): the 2D-only clothes are hidden from the shop and the closet; a whole new 3D collection is
// replacing them, piece by piece. Nothing is deleted: the items, prices and saves stay in closetManifest.js,
// and setting this to true brings the 2D-only pieces back.
export const SHOW_2D_ONLY_CLOTHES = false;
export function hasPiece3d(id){ return !!(CLOSET_PARTS[id] && CLOSET_PARTS[id].glb); }
// Whether an item shows in the shop / closet lists
export function wardrobeVisible(item){ return SHOW_2D_ONLY_CLOTHES || hasPiece3d(item.id); }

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
export function dressedEntry(entry, outfit){
  if(!entry || !entry.dressUp || !DEV_MODELS[entry.dressUp] || !wearsNonCanonical3d(outfit)) return entry;
  return {...entry, ...DEV_MODELS[entry.dressUp], dressUp: null};
}

// The parts to put on for an outfit (only items that already have a 3D piece)
export function partsForOutfit(outfit, {keepHair = true, hairBaked = false} = {}){
  if(hairBaked) keepHair = false;
  const out = [];
  if(!outfit) outfit = {};
  for(const slot of CLOSET_SLOTS){
    const v = outfit[slot];
    const items = Array.isArray(v) ? v : (v ? [v] : []);
    items.forEach((item, i) => {
      const part = item && CLOSET_PARTS[item.id];
      if(hairBaked && item.id === BASE_HAIR) return;   // the base already has her afro
      if(part && part.glb) out.push({slot: slot === 'accessories' ? `acc:${item.category || i}` : slot, item, part});
    });
  }
  if(keepHair && !out.some(p => p.slot === 'hair') && CLOSET_PARTS[BASE_HAIR])
    out.push({slot: 'hair', item: {id: BASE_HAIR}, part: CLOSET_PARTS[BASE_HAIR], stand_in: true});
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
