// 3D-rendered sprite sets (Higgsfield combat atlases, sliced by tools/slice_atlas.py).
// Each set: 12 poses on identical canvases (so one scale per character; a knocked-down pose
// stays short). They replace a character's art ONLY when approved, or when previewed with
//   ?sprites=amy,min        or   ?sprites=all
// Otherwise the original sprites are used. Raw atlases: assets/3d/atlases/.
// Approved by Amber (Dec 8): every character with an atlas. 'cutin' = the stance cropped tight
// to the figure, for cut-in banners (the full pose canvases have too much empty space there).
export const POSES = ['idle_front', 'stance', 'side', 'back', 'punch', 'kick', 'guard', 'dodge', 'hit', 'defeat', 'victory', 'special'];

export const RENDERED_SPRITES = {
  amy:   {status: 'approved', dir: 'assets/3d/sprites/amy/'},
  min:   {status: 'approved', dir: 'assets/3d/sprites/min/'},
  chloe: {status: 'approved', dir: 'assets/3d/sprites/chloe/'},
  mia:   {status: 'approved', dir: 'assets/3d/sprites/mia/'},
  malik: {status: 'approved', dir: 'assets/3d/sprites/malik/'},
  jade:  {status: 'approved', dir: 'assets/3d/sprites/jade/'},
  // Visual quality pilot (Dec 9): in for review ONLY — the game keeps the current art until Amber
  // approves. Preview: ?sprites=goddess_amy,two_am,pattern  (or ?sprites=all)
  goddess_amy: {status: 'review', dir: 'assets/3d/sprites/goddess_amy/'},
  two_am:      {status: 'review', dir: 'assets/3d/sprites/two_am/'},
  pattern:     {status: 'review', dir: 'assets/3d/sprites/pattern/', single: 'neutral.webp'}   // one neutral pose so far
};

// Amy's existing move/pose names → the matching rendered pose
const AMY_MOVE_POSE = {'Phone Punch': 'punch', 'Kick of Discernment': 'kick', 'Boundary Slash': 'dodge', 'Check Receipts': 'guard', 'Girl, Stand Up!': 'special', hurt: 'hit', victory: 'victory', defeat: 'defeat', idle: 'stance'};

function previewed(){
  try{ return (new URLSearchParams(location.search).get('sprites') || '').split(',').map(s => s.trim()).filter(Boolean); }catch(e){ return []; }
}
export function renderedActive(id){
  const e = RENDERED_SPRITES[id]; if(!e) return false;
  if(e.status === 'approved') return true;
  const p = previewed(); return p.includes('all') || p.includes(id);
}
export const renderedArt = (id, pose = 'stance') => {
  if(!renderedActive(id)) return null;
  const e = RENDERED_SPRITES[id];
  if(e.single) return pose === 'cutin' ? null : e.dir + e.single;   // one-pose sets: same art for every pose, no cut-in crop
  return e.dir + pose + '.webp';
};
export const hasRenderedPoses = id => renderedActive(id) && !RENDERED_SPRITES[id].single;

// The pose for a move: Amy by name; anyone else by what kind of move it is in their kit
export function renderedPoseFor(id, key, fighter = null){
  if(!renderedActive(id)) return null;
  if(key === 'hurt' || key === 'hit') return renderedArt(id, 'hit');
  if(key === 'victory' || key === 'defeat' || key === 'idle') return renderedArt(id, AMY_MOVE_POSE[key]);
  if((id === 'amy' || id === 'goddess_amy') && AMY_MOVE_POSE[key]) return renderedArt(id, AMY_MOVE_POSE[key]);
  const moves = (fighter && fighter.moves) || [];
  const m = moves.find(x => x.name === key || x.ja === key);
  if(!m) return renderedArt(id, key === 'big' ? 'special' : 'punch');
  if(m.kind === 'big') return renderedArt(id, 'special');
  if(m.kind === 'guard') return renderedArt(id, 'guard');
  if(m.kind === 'heal') return renderedArt(id, 'victory');
  const attacks = moves.filter(x => x.kind === 'attack');
  return renderedArt(id, attacks.indexOf(m) % 2 ? 'kick' : 'punch');
}
