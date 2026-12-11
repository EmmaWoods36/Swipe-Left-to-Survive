// The friends' support-summon poses (Amber, Dec 11): two casting poses each, cut out by
// tools/cut_support_sprites.py from her set (originals unchanged). When a friend is called,
// they appear in one pose and switch to the other as they strike.
export const SUPPORT_POSES = {
  chloe: ['assets/sprites/support/chloe_1.webp', 'assets/sprites/support/chloe_2.webp'],
  jade:  ['assets/sprites/support/jade_1.webp', 'assets/sprites/support/jade_2.webp'],
  malik: ['assets/sprites/support/malik_1.webp', 'assets/sprites/support/malik_2.webp'],
  mia:   ['assets/sprites/support/mia_1.webp', 'assets/sprites/support/mia_2.webp'],
  min:   ['assets/sprites/support/min_1.webp', 'assets/sprites/support/min_2.webp']
};
// [appear, strike] in a random order, or null when the friend has no support poses
export function supportPoses(id){
  const p = SUPPORT_POSES[id]; if(!p) return null;
  return Math.random() < .5 ? [p[0], p[1]] : [p[1], p[0]];
}
