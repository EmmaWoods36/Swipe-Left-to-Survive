import {CLOSET_ITEMS} from '../../data/closetManifest.js';

// the profile (js/profile.js, kept across New Games) remembers who was ever beaten. Read directly so this file
// doesn't pull in state.js (the wardrobe tests run it outside a browser).
function everBeaten(id){
  try{ const p = JSON.parse(globalThis.localStorage?.getItem('slts_profile_v1') || 'null'); return !!(p && Array.isArray(p.beaten) && p.beaten.includes(id)); }
  catch(e){ return false; }
}

const slots = {hair:'hair',tops:'top',bottoms:'bottom',dresses:'dress',full_outfits:'full',swimwear:'swim',outerwear:'outerwear',shoes:'shoes'};
export function outfitItems(outfit){
  return Object.values(outfit || {}).flat().filter(item => item?.id);
}
export function ownsItem(state,item){
  // Amy's own outfit pieces: regular ones are hers from the start, Goddess ones once the Pattern is beaten
  // (this save, or any earlier clear: the profile remembers it across New Games)
  if(item.unlock === 'pattern') return !!(state.defeated?.has?.('pattern') || everBeaten('pattern'));
  if(item.ownedFromStart) return true;
  return !!(item.ownedByDefault || state.ownedClothes?.includes(item.id));
}
export function initializeWardrobe(state){
  state.outfit ||= {accessories:[]};
  // Preserve clothes from older saves before replacing an equipped item.
  state.ownedClothes = [...new Set([...(state.ownedClothes || []),...outfitItems(state.outfit).map(i=>i.id)])];
  if(!outfitItems(state.outfit).length && !Object.keys(state.outfit.removed || {}).length){   // a fresh/old save, not a deliberate strip-down
    for(const item of CLOSET_ITEMS.filter(i=>i.ownedByDefault)) state.outfit = equipItem(state.outfit,item);
  }
  if(!state.outfit.hair){
    const hair = CLOSET_ITEMS.find(i=>i.category==='hair' && i.ownedByDefault);
    if(hair) state.outfit = equipItem(state.outfit,hair);
  }
}
// Taking a slot piece off on purpose (UAT Dec 13: clicking "Wearing" on the cardigan did nothing). The slot is
// emptied AND remembered in outfit.removed, so 3D Amy uses the modular dress-up base instead of regular Amy (whose
// everyday cardigan, top, jeans and boots are baked in), and an old save that simply never set a slot isn't
// mistaken for a deliberate removal. Hair can't be taken off (the base under it is bald).
export function slotOf(item){ return slots[item && item.category]; }
export function canRemove(item){ const s = slotOf(item); return !!s && s !== 'hair'; }
export function unequipItem(outfit,item){
  const slot = slotOf(item); if(!slot || slot === 'hair') return outfit;
  const next = {...outfit,accessories:[...(outfit.accessories || [])],removed:{...(outfit.removed || {})}};
  if(next[slot] && next[slot].id === item.id){ next[slot] = null; next.removed[slot] = true; }
  return next;
}
export function equipItem(outfit,item){
  const next = {...outfit,accessories:[...(outfit.accessories || [])]};
  const slot = slots[item.category];
  if(slot && next.removed && next.removed[slot]){ next.removed = {...next.removed}; delete next.removed[slot]; }
  if(!slot){
    const selected = next.accessories.some(i=>i.id===item.id);
    next.accessories = next.accessories.filter(i=>i.category!==item.category);
    if(!selected) next.accessories.push(item);
  }else{
    if(['top','bottom'].includes(slot)) next.full=next.dress=next.swim=null;
    if(['full','dress','swim'].includes(slot)) next.full=next.dress=next.swim=next.top=next.bottom=null;
    next[slot] = item;
  }
  return next;
}
export function purchaseItem(state,item){
  if(ownsItem(state,item)) return 'owned';
  if(state.funds < item.price) return 'insufficient';
  state.funds -= item.price;
  state.ownedClothes = [...(state.ownedClothes || []),item.id];
  return 'purchased';
}
