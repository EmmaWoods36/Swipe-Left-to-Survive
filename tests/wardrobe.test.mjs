import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOSET_ITEMS} from '../data/closetManifest.js';
import {initializeWardrobe,equipItem,unequipItem,purchaseItem,ownsItem,outfitItems} from '../js/closet/outfit.js';

const newState = () => ({outfit:{accessories:[]},ownedClothes:[],funds:100000});
const paidHair = CLOSET_ITEMS.find(i=>i.category==='hair' && !i.ownedByDefault);

test('trying on an item cannot mutate the worn outfit or funds',()=>{
  const state=newState(); initializeWardrobe(state);
  const before=structuredClone(state);
  const preview=equipItem(state.outfit,paidHair);
  assert.equal(preview.hair.id,paidHair.id);
  assert.deepEqual(state,before);
  assert.equal(ownsItem(state,paidHair),false);
});

test('buying adds ownership once without equipping the item',()=>{
  const state=newState(); initializeWardrobe(state);
  const worn=structuredClone(state.outfit);
  assert.equal(purchaseItem(state,paidHair),'purchased');
  assert.equal(state.funds,100000-paidHair.price);
  assert.deepEqual(state.outfit,worn);
  assert.equal(purchaseItem(state,paidHair),'owned');
  assert.equal(state.funds,100000-paidHair.price);
  assert.deepEqual(state.ownedClothes,[paidHair.id]);
});

test('insufficient funds do not change ownership or balance',()=>{
  const state=newState(); state.funds=0;
  assert.equal(purchaseItem(state,paidHair),'insufficient');
  assert.equal(state.funds,0);
  assert.deepEqual(state.ownedClothes,[]);
});

test('old equipped items remain owned and missing hair does not reset clothes',()=>{
  const state=newState();
  const dress=CLOSET_ITEMS.find(i=>i.category==='dresses');
  state.outfit=equipItem(state.outfit,dress);
  initializeWardrobe(state);
  assert.equal(state.outfit.dress.id,dress.id);
  assert.ok(state.outfit.hair);
  assert.ok(state.ownedClothes.includes(dress.id));
  initializeWardrobe(state);
  assert.equal(state.outfit.dress.id,dress.id);
});

test('full outfits replace separates and accessories can be removed',()=>{
  let outfit={accessories:[]};
  const find=category=>CLOSET_ITEMS.find(i=>i.category===category);
  outfit=equipItem(outfit,find('tops'));
  outfit=equipItem(outfit,find('bottoms'));
  outfit=equipItem(outfit,find('full_outfits'));
  assert.equal(outfit.top,null); assert.equal(outfit.bottom,null);
  const earrings=find('earrings');
  outfit=equipItem(outfit,earrings);
  assert.ok(outfitItems(outfit).some(i=>i.id===earrings.id));
  outfit=equipItem(outfit,earrings);
  assert.ok(!outfitItems(outfit).some(i=>i.id===earrings.id));
});

// Dec 13: what Amber expects of the store and the closet
const byId = id => CLOSET_ITEMS.find(i=>i.id===id);
const REGULAR = ['amy_hair_001','amy_tops_009','amy_outerwear_001','amy_bottoms_001','amy_shoes_011'];

test('a new game has every piece of her regular outfit on, the top included',()=>{
  const state=newState(); initializeWardrobe(state);
  const worn=outfitItems(state.outfit).map(i=>i.id);
  for(const id of REGULAR) assert.ok(worn.includes(id),id+' should be on');
  assert.equal(worn.length,REGULAR.length);
  for(const id of REGULAR) assert.ok(ownsItem(state,byId(id)),id+' should be hers');
});

test('a save made before the fix gets its top back, unless she took it off herself',()=>{
  const old=newState();
  for(const id of ['amy_hair_001','amy_outerwear_001','amy_bottoms_001','amy_shoes_011']) old.outfit=equipItem(old.outfit,byId(id));
  assert.equal(old.outfit.top,undefined);
  initializeWardrobe(old);
  assert.equal(old.outfit.top.id,'amy_tops_009');
  const bare=newState(); initializeWardrobe(bare);
  bare.outfit=unequipItem(bare.outfit,byId('amy_tops_009'));
  initializeWardrobe(bare);
  assert.equal(bare.outfit.top,null);
  assert.equal(bare.outfit.removed.top,true);
});

test('a dress, then a top: her bottoms come back instead of leaving her in her underwear',()=>{
  const state=newState(); initializeWardrobe(state);
  const dress=byId('amy3d_dress_red_ruched'), crop=byId('amy3d_top_knit_crop'), skirt=byId('amy3d_bottom_knit_skirt');
  let look=equipItem(state.outfit,dress);
  assert.equal(look.top,null); assert.equal(look.bottom,null); assert.equal(look.dress.id,dress.id);
  look=equipItem(look,crop);
  assert.equal(look.dress,null); assert.equal(look.top.id,crop.id);
  assert.equal(look.bottom.id,'amy_bottoms_001');          // what she wore before the dress
  assert.equal(look.under,undefined);
  // the piece she wore before the dress comes back, not always the jeans
  let other=equipItem(equipItem(state.outfit,skirt),dress);
  other=equipItem(other,crop);
  assert.equal(other.bottom.id,skirt.id);
  // and a bottom after a dress brings the top back
  let third=equipItem(equipItem(state.outfit,dress),skirt);
  assert.equal(third.top.id,'amy_tops_009'); assert.equal(third.bottom.id,skirt.id);
});

test('taking a dress off puts her separates back on; a second dress keeps them remembered',()=>{
  const state=newState(); initializeWardrobe(state);
  const red=byId('amy3d_dress_red_ruched'), gold=byId('amy3d_dress_gold_gown');
  let look=equipItem(equipItem(state.outfit,red),gold);
  assert.equal(look.dress.id,gold.id);
  look=unequipItem(look,gold);
  assert.equal(look.dress,null);
  assert.equal(look.top.id,'amy_tops_009'); assert.equal(look.bottom.id,'amy_bottoms_001');
  assert.deepEqual(outfitItems(look).map(i=>i.id).sort(),[...REGULAR].sort());
});

test('a half she took off on purpose stays off after a dress',()=>{
  const state=newState(); initializeWardrobe(state);
  let look=unequipItem(state.outfit,byId('amy_bottoms_001'));
  look=equipItem(look,byId('amy3d_dress_red_ruched'));
  look=equipItem(look,byId('amy3d_top_knit_crop'));
  assert.equal(look.bottom,null);
});

test('a new top or a dress replaces her top half, cardigan included; her own top keeps it',()=>{
  const state=newState(); initializeWardrobe(state);
  const crop=byId('amy3d_top_knit_crop'), dress=byId('amy3d_dress_red_ruched'), cardigan='amy_outerwear_001';
  assert.equal(state.outfit.outerwear.id,cardigan);
  let look=equipItem(state.outfit,crop);
  assert.equal(look.outerwear,null); assert.equal(look.removed.outerwear,true);
  assert.equal(look.top.id,crop.id); assert.equal(look.bottom.id,'amy_bottoms_001');
  assert.equal(state.outfit.outerwear.id,cardigan);                       // trying on never changes what she wears
  look=equipItem(look,byId(cardigan));                                    // she can put it back on
  assert.equal(look.outerwear.id,cardigan); assert.equal(look.removed.outerwear,undefined);
  let own=equipItem(state.outfit,byId('amy_tops_009'));                   // her everyday top keeps the cardigan
  assert.equal(own.outerwear.id,cardigan);
  let inDress=equipItem(state.outfit,dress);
  assert.equal(inDress.outerwear,null); assert.equal(inDress.top,null); assert.equal(inDress.bottom,null);
  const back=unequipItem(inDress,dress);                                  // dress off: everything she had on returns
  assert.deepEqual(outfitItems(back).map(i=>i.id).sort(),[...REGULAR].sort());
  assert.equal(back.removed.outerwear,undefined);
  const bottoms=equipItem(state.outfit,byId('amy3d_bottom_knit_skirt'));  // a skirt leaves the top half alone
  assert.equal(bottoms.outerwear.id,cardigan); assert.equal(bottoms.top.id,'amy_tops_009');
});
