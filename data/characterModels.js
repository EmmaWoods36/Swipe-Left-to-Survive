// 3D character registry: one entry per character.
//
// A character uses a 3D model in battle ONLY when its entry has status:'approved'
// and a glb path. Everyone else keeps their current 2D art, which stays the
// fallback forever (it's also what shows while a model is still loading, or if a
// model fails to load). Nothing here deletes or edits the 2D art.
//
// To preview a model in a real fight before approving it, open the game with
//   ?model=<characterId>:<path-or-registry-key>
// e.g. ?model=amy:assets/models/amy/amy.glb   (several: ?model=amy:...,love_bomber:...)
// See docs/3D_PIPELINE.md for what each GLB must contain.
//
// Entry fields (all optional except glb when approved):
//   status     'pending' | 'review' | 'approved'
//   glb        path to the rigged .glb (meters, Y-up, facing +Z, feet at origin)
//   clips      { action: 'ClipNameInTheGLB' } for actions the auto-matcher can't guess.
//              Actions: idle, attack, attack2, special, guard, heal, hit, victory, defeat, transform, walk, talk
//   expressions { name: { MorphTargetName: weight, ... } }
//              Names: neutral, happy, smug, angry, hurt, shocked, sad, determined
//   palettes   [ { name, materials: { MaterialName: '#hex' } } ]  (index 0 = default look)
//   yaw        extra turn (radians) if the model doesn't face +Z
//   headBone   bone name for close-ups if it isn't called *Head*
//   parts      true if this model accepts modular closet parts (Amy)

export const CHARACTER_MODELS = {
  // Amy and her transformation
  // Draft v1 (Dec 2026): image-to-3D mesh + proof-of-concept auto-rig. In review, NOT approved:
  // the game keeps Amy's 2D art. Preview: ?model=amy:amy_draft_v1
  amy:          {status: 'pending', glb: null, parts: true},
  goddess_amy:  {status: 'pending', glb: null},

  // friends (summons) and their green-flag forms
  malik: {status: 'pending', glb: null}, min: {status: 'pending', glb: null}, jade: {status: 'pending', glb: null},
  chloe: {status: 'pending', glb: null}, mia: {status: 'pending', glb: null},

  // green flags
  xavier: {status: 'pending', glb: null}, james: {status: 'pending', glb: null},
  andrew: {status: 'pending', glb: null}, christy: {status: 'pending', glb: null},

  // red flags
  two_am: {status: 'pending', glb: null}, preference: {status: 'pending', glb: null}, coworker: {status: 'pending', glb: null},
  house_date: {status: 'pending', glb: null}, demon: {status: 'pending', glb: null}, broke_dreamer: {status: 'pending', glb: null},
  millionaire: {status: 'pending', glb: null}, body_bag: {status: 'pending', glb: null}, dark_humor: {status: 'pending', glb: null},
  old_young: {status: 'pending', glb: null}, lucien_reservation_mirage: {status: 'pending', glb: null},
  roman_industry_mystery: {status: 'pending', glb: null}, nico_boundary_pusher: {status: 'pending', glb: null},
  blake_disruptor: {status: 'pending', glb: null}, julian_softboi_savior: {status: 'pending', glb: null},
  love_bomber: {status: 'pending', glb: null}, normal_fake: {status: 'pending', glb: null},
  ivy_mercer: {status: 'pending', glb: null}, simone_brooks: {status: 'pending', glb: null}, camila_reyes: {status: 'pending', glb: null},

  // bosses
  algorithm: {status: 'pending', glb: null},
  pattern:   {status: 'pending', glb: null}
};

// Development fixtures: open-licensed test models used ONLY to prove the pipeline.
// They are never assigned to a character unless you ask for one with ?model=.
export const DEV_MODELS = {
  amy_draft_v1: {
    glb: 'assets/models/amy/drafts/amy_draft_v1_autorig.glb',   // tools/autorig_blender.py on the Higgsfield/ChatGPT mesh
    clips: {idle: 'Idle', attack: 'Punch', attack2: 'Kick', special: 'Special', guard: 'Guard', heal: 'Victory', hit: 'Hit', victory: 'Victory', defeat: 'Defeat', transform: 'Transform'}
  },
  _test_robot: {
    glb: 'assets/models/_dev/RobotExpressive.glb',   // CC0, Tomás Laulhé (Quaternius), via three.js examples
    clips: {idle: 'Idle', attack: 'Punch', attack2: 'Punch', special: 'Jump', guard: 'No', heal: 'Yes', hit: 'No', victory: 'Dance', defeat: 'Death', transform: 'ThumbsUp', walk: 'Walking', talk: 'Wave'},
    expressions: {neutral: {}, happy: {Surprised: 0.25}, smug: {Angry: 0.2}, angry: {Angry: 1}, hurt: {Sad: 0.8}, shocked: {Surprised: 1}, sad: {Sad: 1}, determined: {Angry: 0.5}},
    palettes: [{name: 'Default'}, {name: 'Alt', materials: {Main: '#2fb7ff', Grey: '#3a3f5c'}}]
  }
};

function overrides(){
  try{
    const q = new URLSearchParams(location.search).get('model');
    if(!q) return {};
    return Object.fromEntries(q.split(',').map(p => p.split(':')).filter(p => p.length >= 2).map(([id, ...rest]) => [id.trim(), rest.join(':').trim()]));
  }catch(e){ return {}; }
}

// Photo studio: may use a draft that isn't approved for battle yet (Amber's call: 3D Amy in photos)
export const STUDIO_DRAFTS = {amy: 'amy_draft_v1'};
export function studioModelFor(id){
  const m = modelFor(id); if(m) return m;
  const d = STUDIO_DRAFTS[id];
  return d && DEV_MODELS[d] ? {...DEV_MODELS[d], id, draft: true} : null;
}

// The model entry a fight should use for this character, or null (= keep 2D art)
export function modelFor(id){
  if(!id) return null;
  const o = overrides()[id];
  if(o){
    if(DEV_MODELS[o]) return {...DEV_MODELS[o], id, preview: true};
    if(CHARACTER_MODELS[o]?.glb) return {...CHARACTER_MODELS[o], id, preview: true};
    return {...(CHARACTER_MODELS[id] || {}), glb: o, id, preview: true};
  }
  const e = CHARACTER_MODELS[id];
  return e && e.status === 'approved' && e.glb ? {...e, id} : null;
}
