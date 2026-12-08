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
export const CLOSET_PARTS = {};

export const CLOSET_SLOTS = ['hair', 'top', 'bottom', 'dress', 'full', 'swim', 'outerwear', 'shoes', 'accessories'];

// The parts to put on for an outfit (only items that already have a 3D piece)
export function partsForOutfit(outfit){
  const out = [];
  if(!outfit) return out;
  for(const slot of CLOSET_SLOTS){
    const v = outfit[slot];
    const items = Array.isArray(v) ? v : (v ? [v] : []);
    items.forEach((item, i) => {
      const part = item && CLOSET_PARTS[item.id];
      if(part && part.glb) out.push({slot: slot === 'accessories' ? `acc:${item.category || i}` : slot, item, part});
    });
  }
  return out;
}
