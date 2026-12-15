import {CLOSET_ITEMS} from '../../data/closetManifest.js';

// the profile (js/profile.js, kept across New Games) remembers who was ever beaten. Read directly so this file
// doesn't pull in state.js (the wardrobe tests run it outside a browser).
function everBeaten(id){
  try{ const p = JSON.parse(globalThis.localStorage?.getItem('slts_profile_v1') || 'null'); return !!(p && Array.isArray(p.beaten) && p.beaten.includes(id)); }
  catch(e){ return false; }
}

const slots = {hair:'hair',tops:'top',bottoms:'bottom',dresses:'dress',full_outfits:'full',swimwear:'swim',outerwear:'outerwear',shoes:'shoes'};
const ONE_PIECE = ['full','dress','swim'];   // these replace a top and a bottom together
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
  // Her everyday top. The starting pieces go on in manifest order, and an older hidden full outfit in that list
  // empties the top slot before the jeans replace it in turn, so a new game (and every save made that way) had
  // no top in its outfit. 3D Amy still showed the pink top (closet3d.js stands it in), so the closet offered
  // "Wear" on a top she was visibly wearing (Amber, Dec 13: her regular outfit should show as already on).
  const o = state.outfit;
  if(!o.top && !o.dress && !o.full && !o.swim && !(o.removed || {}).top){
    const top = everydayPiece('top');
    if(top) state.outfit = equipItem(o,top);
  }
}
// Amy's own everyday piece for a slot: hers from the start, and not a hidden older duplicate
function everydayPiece(slot){ return CLOSET_ITEMS.find(i=>slots[i.category]===slot && i.ownedByDefault && !i.supersededBy) || null; }
// Puts the top or the bottom back on when a one-piece comes off: what she wore before it (outfit.under), else her
// own everyday piece. Stays empty only if she took that half off on purpose (outfit.removed).
function backOn(next,slot){
  if(next[slot] || (next.removed && next.removed[slot])) return;
  next[slot] = (next.under && next.under[slot]) || everydayPiece(slot);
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
  if(next[slot] && next[slot].id === item.id){
    next[slot] = null;
    // out of a dress: back into her separates (a dress isn't part of regular Amy, so there is nothing to remember
    // as "taken off", and with no separates the closet said "Wear" on jeans regular Amy was shown wearing)
    if(ONE_PIECE.includes(slot)){
      backOn(next,'top'); backOn(next,'bottom');
      if(next.under && next.under.outerwear && !next.outerwear){ next.outerwear = next.under.outerwear; delete next.removed.outerwear; }   // and the jacket the dress replaced
      delete next.under;
    }
    else next.removed[slot] = true;
  }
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
    // A different top, or a dress, replaces what she has on her top half, the jacket over it included (Amber, Dec 13:
    // "if she's trying on clothes it should replace the current outfit"; a tried-on crop top was drawn over her
    // cardigan). Her own everyday top keeps the cardigan, which was made for it. The jacket is marked as taken off,
    // so regular Amy (cardigan baked in) isn't shown by mistake; she can put it back on from Outerwear.
    const everydayTop = everydayPiece('top');
    if((slot==='top' || ONE_PIECE.includes(slot)) && next.outerwear && !(slot==='top' && everydayTop && item.id===everydayTop.id)){
      if(ONE_PIECE.includes(slot)) next.under = {...(next.under || {}),outerwear:next.outerwear};
      next.outerwear = null; next.removed = {...(next.removed || {}),outerwear:true};
    }
    if(['top','bottom'].includes(slot)){
      const onePiece = next.full || next.dress || next.swim;
      next.full=next.dress=next.swim=null;
      // a top (or a bottom) replacing a dress: the other half goes back on with it. Before this, trying a dress and
      // then a top in the fitting room left her in her underwear.
      if(onePiece) backOn(next,slot==='top'?'bottom':'top');
      delete next.under;
    }
    if(ONE_PIECE.includes(slot)){
      if(next.top || next.bottom) next.under = {...(next.under || {}),top:next.top || null,bottom:next.bottom || null};   // what goes back on after it
      next.full=next.dress=next.swim=next.top=next.bottom=null;
    }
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
