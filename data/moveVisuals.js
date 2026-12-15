// Per-move 3D visuals (handoff: "for each action define animation clip, start/impact/recovery
// markers, prop anchors, independent VFX, camera cue, audio cue and safe fallback").
//
// Keyed by character id, then the EXACT existing move name (data/versusRoster.js,
// data/redFlags.js, the battle engine). Names are never renamed here. Visuals are cosmetic:
// battle math and the order of events stay exactly as the engine already runs them.
//
// Fields
//   clip      shared clip library name (punch, kick, cast, throw, guard, dodge, signature, ultimate...);
//             the cast's punch is an open-palm blast and its kick is a dismissive wave, never a kick
//   markers   seconds from the start of the move: start (props leave the hand), impact (flight time after
//             start: projectiles land / hit reaction),
//             recovery (props clear, camera returns)
//   prop      an independent 3D effect model from assets/3d/vfx/ (never baked into a body):
//             file, mode (throw | lob | plant | wave | orbit | trap | rise), anchor (hand | chest |
//             ground | overhead | target), size (stage units, longest side), count, color tint
//   vfx       extra effects: impact (hex color for the hit burst), trail ('arc' sweep), glow
//   camera    'push' (punch-in) | 'shake' | 'closeUp' (skipped in reduced-motion mode)
//   audio     optional extra sound cue (the engine already plays the move's own sounds)
//   fallback  what plays when a part is missing: 'pose' = the existing 2D pose art + burst
//   guard     overrides used when the same move is a guard (e.g. Check Receipts in Versus)

import {EXTRA_MOVE_VISUALS, SHARED_MOVE_VISUALS, SUPPORT_PROPS} from './moveVisualsExtra.js';

const AMY_PINK = '#ff4fa3', BOUNDARY = '#7fd3ff', GOLD = '#ffd36b';

// Dec 14 (Amber: "each playable character should probably have 5 props. 4 for regular moves and the 5th one is their
// big move"): in a character's Versus set every move has its own prop. The props are drawn in js/battle/props*.js.
export const MOVE_VISUALS = {
  amy: {
    'Phone Punch': {clip: 'punch', markers: {start: 0, impact: 0.18, recovery: 0.6},
      prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.5, count: 2},
      vfx: {impact: AMY_PINK}, camera: 'push', fallback: 'pose'},
    // Amber (Dec 12): Amy's Kick of Discernment stays a real kick, the one kick in the game. Everyone else's
    // 'kick' clip is the Dismiss.
    'Kick of Discernment': {clip: 'kick', markers: {start: 0, impact: 0.2, recovery: 0.9}, prop: {file: 'magnifier', mode: 'trap', anchor: 'target', size: 1.0, still: true},
      vfx: {trail: 'arc', impact: AMY_PINK}, camera: 'shake', fallback: 'pose'},
    'Boundary Slash': {clip: 'cast', markers: {start: 0, impact: 0.3, recovery: 1.2},
      prop: {file: 'boundary_flag', mode: 'plant', anchor: 'ground', size: 1.3},
      also: {file: 'boundary_barrier', mode: 'wave', size: 1.5, color: BOUNDARY},
      vfx: {impact: BOUNDARY}, camera: 'push', fallback: 'pose'},
    'Check Receipts': {clip: 'cast', markers: {start: 0, impact: 0.28, recovery: 0.8},
      prop: {file: 'receipts_projectile', mode: 'throw', anchor: 'hand', size: 0.55, count: 6},
      vfx: {impact: '#fff3c4'}, fallback: 'pose',
      guard: {clip: 'guard', prop: {file: 'receipts_projectile', mode: 'orbit', anchor: 'chest', size: 0.36, count: 4}}},
    'Girl, Stand Up!': {clip: 'ultimate', markers: {start: 0, impact: 0.5, recovery: 1.6},
      prop: {file: 'crown', mode: 'hold', anchor: 'head', size: 0.42, still: true},   // Dec 14: her big move's own prop (the flag stays Boundary Slash's)
      also: {file: 'boundary_barrier', mode: 'wave', size: 2.2, color: AMY_PINK},
      vfx: {impact: AMY_PINK}, camera: 'closeUp', fallback: 'pose'}
  },

  // Goddess Amy: her own seven effect files stay the reference for her look; until her model
  // and kit exist, her moves reuse Amy's visuals in gold.
  goddess_amy: {inherit: 'amy', tint: GOLD},

  two_am: {
    'wyd': {clip: 'punch', markers: {impact: 0.2}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.3}, vfx: {impact: '#9fb4ff'}},
  },

  love_bomber: {
    'Compliment Pop': {clip: 'throw', markers: {start: 0.36, impact: 0.3}, prop: {file: 'balloon', mode: 'throw', anchor: 'hand', size: 0.8, count: 2, still: true}, vfx: {impact: '#ff7aa8'}},
    'Bouquet Barrage': {clip: 'throw', markers: {start: 0.36, impact: 0.3}, prop: {file: 'bouquet', mode: 'throw', anchor: 'hand', size: 0.75, count: 4, still: true}, vfx: {impact: '#ff3b6b'}, camera: 'shake'},
    'Constant Contact': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.3, count: 4, color: '#ff7aa8'}, vfx: {impact: '#ff7aa8'}},
    'Grand Gesture Trap': {clip: 'cast', markers: {impact: 0.5}, prop: {file: 'love_bomb', mode: 'trap', anchor: 'target', size: 1.1}, vfx: {impact: '#ff3b6b'}, camera: 'push'},
    'Future Fake Grenade': {clip: 'throw', markers: {start: 0.36, impact: 0.5, recovery: 1.2}, prop: {file: 'ring', mode: 'lob', anchor: 'hand', size: 0.8, count: 2, still: true}, vfx: {impact: '#ff3b6b'}, camera: 'shake'},
    'Love Bomb Airstrike': {clip: 'signature', markers: {impact: 0.6, recovery: 1.2}, prop: {file: 'love_bomb', mode: 'lob', anchor: 'overhead', size: 0.65, count: 5}, vfx: {impact: '#ff3b6b'}, camera: 'shake'}
  },

  // The friends and red-flag girls from Amber's approved 3D set (Dec 12). Clips come from their own move set:
  // punch = open-palm blast, kick = the Dismiss ("talk to the hand"), throw = overhand toss, signature = Flourish.
  jade: {
    'Edges Laid': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'comb', mode: 'throw', anchor: 'hand', size: 0.5, count: 2}, vfx: {impact: '#c98bff'}},
    'Read for Filth': {clip: 'kick', markers: {impact: 0.3}, prop: {file: 'scroll', mode: 'throw', anchor: 'hand', size: 0.9, still: true}, vfx: {impact: '#c98bff'}, camera: 'push'},
    'Main Character Walk': {clip: 'cast', markers: {impact: 0.45}, prop: {file: 'heel', mode: 'throw', anchor: 'hand', size: 0.6, count: 2}, vfx: {impact: '#c98bff', trail: 'arc'}, camera: 'shake'},
    'Stand Up, Sis': {clip: 'signature', markers: {impact: 0.9, recovery: 1.6}, prop: {file: 'spotlight', mode: 'trap', anchor: 'target', size: 2.0, still: true}, also: {file: 'boundary_barrier', mode: 'wave', size: 1.8, color: '#c98bff'}, vfx: {impact: '#c98bff'}, camera: 'closeUp'}
  },
  chloe: {
    'Screenshot': {clip: 'throw', markers: {start: 0.36, impact: 0.3}, prop: {file: 'camera', mode: 'throw', anchor: 'hand', size: 0.7, still: true}, vfx: {impact: '#ff8fc8'}},
    'Deep Search': {clip: 'cast', markers: {impact: 0.45}, prop: {file: 'magnifier', mode: 'swarm', size: 0.6, count: 3, still: true}, vfx: {impact: '#7fd3ff'}},
    'Group Chat Alert': {clip: 'guard', prop: {file: 'phone_projectile', mode: 'orbit', anchor: 'chest', size: 0.26, count: 3, color: '#ff8fc8'}},
    'Timeline Audit': {clip: 'throw', markers: {start: 0.36, impact: 0.3}, prop: {file: 'calendar', mode: 'throw', anchor: 'hand', size: 0.75, count: 2, still: true}, vfx: {impact: '#fff3c4'}},
    'I Found Receipts': {clip: 'signature', markers: {impact: 0.9, recovery: 1.6}, prop: {file: 'receipts_projectile', mode: 'throw', anchor: 'hand', size: 0.45, count: 8}, vfx: {impact: '#fff3c4'}, camera: 'closeUp'}
  },
  simone_brooks: {
    'Are You Actually Queer?': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'clipboard', mode: 'throw', anchor: 'hand', size: 0.8, count: 2, still: true}, vfx: {impact: '#ff5fa8'}},
    'Straight Girl Energy': {clip: 'kick', markers: {impact: 0.3}, prop: {file: 'stamp', mode: 'throw', anchor: 'hand', size: 0.85, still: true, label: ['DENIED', '却下']}, vfx: {impact: '#ff5fa8'}},
    'Gold-Star Shield': {clip: 'guard', prop: {file: 'goldstar', mode: 'hold', anchor: 'front', size: 1.0, still: true}},
    'Prove It Pressure': {clip: 'cast', markers: {impact: 0.45}, prop: {file: 'gavel', mode: 'throw', anchor: 'hand', size: 0.8, still: true}, vfx: {impact: '#ff5fa8'}, camera: 'push'},
    'Queer Enough Trial': {clip: 'signature', markers: {impact: 0.9, recovery: 1.5}, prop: {file: 'scale', mode: 'trap', anchor: 'target', size: 1.4, still: true}, also: {file: 'boundary_barrier', mode: 'wave', size: 1.8, color: '#ffd36b'}, vfx: {impact: '#ffd36b'}, camera: 'shake'}
  },
  camila_reyes: {
    'Soft Launch Blur': {clip: 'throw', markers: {start: 0.36, impact: 0.3}, prop: {file: 'polaroid', mode: 'throw', anchor: 'hand', size: 0.65, count: 3}, vfx: {impact: '#ff9ec7'}},
    'Vibe Check Trap': {clip: 'cast', markers: {impact: 0.5}, prop: {file: 'discoball', mode: 'trap', anchor: 'target', size: 1.3, still: true}, vfx: {impact: '#ff9ec7'}},
    'No Labels Glitter Bomb': {clip: 'throw', markers: {start: 0.36, impact: 0.3}, prop: {file: 'love_bomb', mode: 'lob', anchor: 'hand', size: 0.45, color: '#ffb8e0'}, vfx: {impact: '#ffb8e0'}, camera: 'shake'},
    'Attention Refill': {clip: 'victory', prop: {file: 'lipstick', mode: 'hold', anchor: 'side', size: 0.9, still: true}},
    'Close Friends Confusion': {clip: 'signature', markers: {impact: 0.9, recovery: 1.5}, prop: {file: 'phone_projectile', mode: 'orbit', anchor: 'target', size: 0.3, count: 5, color: '#5ad18b'}, vfx: {impact: '#5ad18b'}, camera: 'shake'}
  },
  ivy_mercer: {
    'Midnight Poem': {clip: 'throw', markers: {start: 0.36, impact: 0.3}, prop: {file: 'quill', mode: 'throw', anchor: 'hand', size: 0.8, count: 3, color: '#b9a3ff'}, vfx: {impact: '#b9a3ff'}},
    'Three-Day Silence': {clip: 'kick', markers: {impact: 0.35}, prop: {file: 'tumbleweed', mode: 'wave', size: 1.1}, vfx: {impact: '#6b5a8f'}},
    'Almost Vulnerable': {clip: 'cast', markers: {impact: 0.45}, prop: {file: 'tear', mode: 'throw', anchor: 'hand', size: 0.45, count: 2, still: true}, vfx: {impact: '#b9a3ff'}},
    'Read Receipt Ritual': {clip: 'throw', markers: {start: 0.36, impact: 0.3}, prop: {file: 'receipts_projectile', mode: 'orbit', anchor: 'target', size: 0.35, count: 5, color: '#b9a3ff'}, vfx: {impact: '#b9a3ff'}},
    'Breadcrumb Moon': {clip: 'signature', markers: {impact: 0.9, recovery: 1.5}, prop: {file: 'moon', mode: 'trap', anchor: 'target', size: 1.5, still: true}, also: {file: 'receipts_projectile', mode: 'throw', anchor: 'hand', size: 0.3, count: 8, color: '#d8c8ff'}, vfx: {impact: '#d8c8ff'}, camera: 'shake'}
  },

  // Evan (Amber, Dec 13): his 3D model is "just a guy". The mask and the purple lightning are added here, never
  // baked into him. The mask floats at the side of his head (his 2D art) and flies at Amy on his moves.
  normal_fake: {
    'Good Guy Mask': {clip: 'cast', markers: {impact: 0.32, recovery: 0.9}, prop: {file: 'evan_mask', mode: 'throw', anchor: 'hand', size: 0.42}, vfx: {impact: '#d24bff'}, camera: 'push'},
    // his special: a giant mask rises behind him in dark purple power and floats over to Amy (vfx3d.js giantMask).
    // He doesn't pose for it (Amber Dec 13): 'kick' is his small Dismiss wave, like it's nothing.
    'Advanced Threat Reveal': {clip: 'kick', markers: {impact: 2.3, recovery: 2.9}, giantMask: {size: 2.0}, vfx: {impact: '#8f3dff'}},
    'My Ex Was Crazy': {clip: 'punch', markers: {impact: 0.22}, prop: {file: 'evan_mask', mode: 'throw', anchor: 'hand', size: 0.34, count: 2}, vfx: {impact: '#d24bff'}},
    'Brutal Honesty': {clip: 'cast', markers: {impact: 0.3}, prop: {file: 'evan_mask', mode: 'throw', anchor: 'hand', size: 0.38}, vfx: {impact: '#ff2e3e'}, camera: 'shake'},
    "You're Overthinking It": {clip: 'cast', markers: {impact: 0.3}, prop: {file: 'evan_mask', mode: 'orbit', anchor: 'target', size: 0.3, count: 3}, vfx: {impact: '#d24bff'}},
    ambient: [
      {kind: 'headProp', file: 'evan_mask', size: 0.24, offset: [0.21, 0.03, 0.1], modelOnly: true},
      {kind: 'lightning', color: '#8f3dff', bolts: 3, density: 0.75, modelOnly: true}
    ]
  },

  algorithm: {
    '99+ Likes': {clip: 'cast', markers: {impact: 0.28}, prop: {file: 'like', mode: 'throw', anchor: 'hand', size: 0.6, count: 3, still: true}, vfx: {impact: '#b06bff'}},
    'Doomscroll': {clip: 'cast', markers: {impact: 0.32}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.3, count: 4, color: '#5ad1ff'}, vfx: {impact: '#5ad1ff'}, camera: 'shake'},
    'Engagement Trap': {clip: 'cast', markers: {impact: 0.6, recovery: 1.1}, prop: {file: 'mousetrap', mode: 'trap', anchor: 'target', size: 1.5}, also: {file: 'algorithm_halo', mode: 'trap', anchor: 'target', size: 1.3}, vfx: {impact: '#b06bff'}, camera: 'push'},
    'Shadowban': {clip: 'guard', prop: {file: 'algorithm_halo', mode: 'orbit', anchor: 'chest', size: 1.2}},
    'Push Notification': {clip: 'cast', prop: {file: 'bell', mode: 'orbit', anchor: 'chest', size: 0.55, count: 3, still: true}},
    // independent of the body: only shown when The Algorithm is a 3D model (his 2D art draws its own halo)
    ambient: {file: 'algorithm_halo', anchor: 'overhead', size: 1.1, spin: 0.6, modelOnly: true}
  },

  pattern: {
    'Familiar Ache': {clip: 'cast', markers: {impact: 0.4, recovery: 1.1}, prop: {file: 'brokenheart', mode: 'throw', anchor: 'hand', size: 0.95, still: true}, also: {file: 'pattern_chain', mode: 'rise', anchor: 'target', size: 1.6, count: 3, color: '#ff3b5c'}, vfx: {impact: '#ff3b5c'}, camera: 'shake'},
    'The Old Song Plays': {clip: 'cast', markers: {impact: 0.45, recovery: 1.2}, prop: {file: 'musicbox', mode: 'trap', anchor: 'target', size: 1.2, still: true}, also: {file: 'note', mode: 'swarm', size: 0.5, count: 4, color: '#ff3b5c'}, vfx: {impact: '#ff3b5c'}, camera: 'shake'},
    'Choose the Old Wound': {clip: 'signature', markers: {impact: 0.5, recovery: 1.3}, prop: {file: 'pattern_chain', mode: 'rise', anchor: 'target', size: 2, count: 5, color: '#ff3b5c'}, vfx: {impact: '#ff3b5c'}, camera: 'shake'},
    'Familiar Feeling': {clip: 'guard', prop: {file: 'mirror', mode: 'hold', anchor: 'front', size: 1.5, still: true, color: '#ff3b5c'}},
    'Rewrite the Memory': {clip: 'cast', prop: {file: 'eraser', mode: 'orbit', anchor: 'chest', size: 0.55, count: 2, still: true}},
    ambient: {file: 'pattern_chain', anchor: 'overhead', size: 1.2, spin: 0.35, ring: 6, modelOnly: true}
  }
};

// Dec 14: everyone else's moves, and the moves of the characters above that this table doesn't list, are in
// data/moveVisualsExtra.js. No move is in both files.
for(const [id, moves] of Object.entries(EXTRA_MOVE_VISUALS)){
  const mine = MOVE_VISUALS[id] || {};
  for(const name of Object.keys(moves)) if(mine[name]) throw new Error(`move visuals: "${name}" (${id}) is in both data/moveVisuals.js and data/moveVisualsExtra.js`);
  MOVE_VISUALS[id] = {...mine, ...moves};
}

// The visuals for a move, or null (then the existing 2D pose + burst plays, as today)
export function moveVisualFor(charId, moveName, kind = 'attack'){
  let table = MOVE_VISUALS[charId], tint = null;
  if(table && table.inherit){ tint = table.tint; table = MOVE_VISUALS[table.inherit]; }
  const spec = (table && table[moveName]) || SHARED_MOVE_VISUALS[moveName];   // Dec 14: the Versus moves every red flag shares
  if(!spec || moveName === 'ambient') return null;
  let out = kind === 'guard' && spec.guard ? {...spec, ...spec.guard} : spec;
  if(tint) out = {...out, prop: out.prop && {...out.prop, color: tint}, also: out.also && {...out.also, color: tint}, vfx: {...(out.vfx || {}), impact: tint}};
  return out;
}
export function ambientFor(charId){ return (MOVE_VISUALS[charId] && MOVE_VISUALS[charId].ambient) || null; }

// What a friend throws when Amy calls them: their two support props, taken in turn (null for anyone without)
const supportTurn = {};
export function supportVisualFor(id){
  const set = SUPPORT_PROPS[id];
  if(!set) return null;
  const k = supportTurn[id] = ((supportTurn[id] ?? -1) + 1) % set.length;
  return {markers: {impact: 0.22}, prop: {mode: 'throw', anchor: 'hand', ...set[k]}};
}
