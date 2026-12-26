// 3D character registry: one entry per character.
//
// A character uses a 3D model in battle ONLY when its entry has status:'approved'
// and a glb path. Everyone else keeps their current 2D art, which stays the
// fallback forever (it's also what shows while a model is still loading, or if a
// model fails to load). Nothing here deletes or edits the 2D art.
//
// To preview a model in a real fight before approving it, open the game with
//   ?model=<characterId>:<path-or-registry-key>
// e.g. ?model=amy:assets/3d/characters/amy/model.glb   (several: ?model=amy:...,love_bomber:...)
// See docs/3D_PIPELINE.md for what each GLB must contain.
//
// Entry fields (all optional except glb when approved):
//   status     'pending' | 'review' | 'approved'
//   glb        path to the rigged .glb (meters, Y-up, facing +Z, feet at origin)
//   clips      { clip: 'ClipNameInTheGLB' } for clips the auto-matcher can't guess. Shared library:
//              idle, walk, run, talk, guard, hit_reaction, dodge, punch, kick, cast, victory, defeat
//              + signature, ultimate, transform (character-specific)
//   expressions { name: { MorphTargetName: weight, ... } }
//              neutral, smile, laugh, surprised, annoyed, angry, sad, concerned, embarrassed,
//              disgusted, determined, smirk
//   skullFrac  where the skull ends as a fraction of the model's full height, if the file has no
//              HeadTop_End bone (body height is measured soles to skull: no afro, heels, crown, halo)
//   palettes   [ { name, materials: { MaterialName: '#hex' } } ]  (index 0 = default look)
//   yaw        extra turn (radians) if the model doesn't face +Z
//   headBone   bone name for close-ups if it isn't called *Head*
//   parts      true if this model accepts modular closet parts (Amy)
//   mechanicsTest  true for test rigs sent for mechanics only (Amber: not appearance approvals); never approve as is
//   props      true if the model carries its own hand prop (nodes named Prop_*, parented to the left hand)

// The clip names tools/build_amy_base.py keys on every Tripo/Mixamo build (Amy and the cast alike).
const CLIPS = {idle: 'Idle', punch: 'Punch', kick: 'Kick', cast: 'Special', signature: 'Special', ultimate: 'Special', guard: 'Guard', hit_reaction: 'Hit', victory: 'Victory', defeat: 'Defeat', transform: 'Transform'};
// The cast's own move set (tools/build_cast_model.py): nobody kicks or boxes. They blast from an open palm,
// throw things, wave people off and pose. 'kick' plays the Dismiss ("talk to the hand"), never a kick.
const CAST_CLIPS = {idle: 'Idle', punch: 'Blast', kick: 'Dismiss', cast: 'Cast', throw: 'Throw', signature: 'Flourish', ultimate: 'Flourish', transform: 'Flourish', guard: 'Guard', hit_reaction: 'Hit', victory: 'Victory', defeat: 'Defeat'};
// Amy (and Goddess Amy): the same set, plus her own straight Punch, a REAL Kick (Kick of Discernment stays a
// kick, Amber's call) and the held "main character" Transform pose.
// 'pose' = her moe picture pose (Studio "Chill" and where her victory ends); in battle she idles in a ready stance.
const AMY_CLIPS = {...CAST_CLIPS, punch: 'Punch', kick: 'Kick', transform: 'Transform', pose: 'Pose'};

// Dec 12: Amber's approved eight (rebuilt the same day with tools/build_cast_model.py: their own moves, a
// prop in the left hand, arms down when standing) (Jade, Chloe, Adrian Vale, Simone Brooks, Camila Reyes, Ivy Mercer, The Pattern,
// The Algorithm) are built into model.glb in their folders and set to 'review': a test build, previewed with
// ?model=<id>:<id>, still 2D in normal play until each is approved.
export const CHARACTER_MODELS = {
  // Generated from docs/handoff/3d/roster_manifest.json (36 entries). Heights come from
  // data/characterHeights.js; Eli, Sabrina and Val have proposed (not canon) heights only.
  // pilot: the first models to test before the whole cast (Amy, Goddess Amy, The Pattern, Malik).
  // Dec 12: Amber's staging handoff (assets/3d/characters/amy/source/dec12/README.txt). Regular Amy has her
  // everyday outfit (cardigan, pink top, jeans, pink boots) baked in, so she wears no closet parts; once the
  // closet has her in anything else in 3D, fights and the Studio switch to the dress-up base + those pieces
  // (dressUp). 'review' = preview with ?model=amy:amy (and goddess_amy:goddess_amy) until Amber approves.
  amy: {name: "Amy", group: 'hero', status: 'approved', glb: 'test/assets/3d/characters/amy/model.glb', reference: 'assets/3d/references/amy/front.png', pilot: true, clips: AMY_CLIPS, dressUp: 'amy_dressup_v2', chinUp: true},
  goddess_amy: {name: "Goddess Amy", group: 'transformation', status: 'approved', glb: 'test/assets/3d/characters/goddess_amy/model.glb', reference: 'assets/3d/references/goddess_amy/front.png', pilot: true, clips: AMY_CLIPS},
  malik: {name: "Malik", group: 'friends', status: 'approved', glb: 'test/assets/3d/characters/malik/model.glb', clips: CAST_CLIPS, reference: 'assets/3d/references/malik/front.png', pilot: true},   // Dec 13: Amber's Tripo model (Malik.zip), tools/build_cast_model.py
  min: {name: "Min", group: 'friends', status: 'approved', glb: 'test/assets/3d/characters/min/model.glb', clips: CAST_CLIPS, mechanicsTest: true},
  jade: {name: "Jade", group: 'friends', status: 'approved', glb: 'test/assets/3d/characters/jade/model.glb', clips: CAST_CLIPS, hairLocks: {kind: 'loose'}, props: true},
  chloe: {name: "Chloe", group: 'friends', status: 'approved', glb: 'test/assets/3d/characters/chloe/model.glb', clips: CAST_CLIPS, hairLocks: {kind: 'loose'}, props: true, skullMarkerFix: 0.948},
  mia: {name: "Mia", group: 'friends', status: 'approved', glb: 'test/assets/3d/characters/mia/model.glb', clips: CAST_CLIPS, hairLocks: {kind: 'loose'}, mechanicsTest: true, skullMarkerFix: 0.968},
  xavier: {name: "Xavier", group: 'green_flags', status: 'approved', glb: 'test/assets/3d/characters/xavier/model.glb', clips: CAST_CLIPS, mechanicsTest: true},
  james: {name: "James", group: 'green_flags', status: 'approved', glb: 'test/assets/3d/characters/james/model.glb', clips: CAST_CLIPS, mechanicsTest: true},
  andrew: {name: "Andrew", group: 'green_flags', status: 'approved', glb: 'test/assets/3d/characters/andrew/model.glb', clips: CAST_CLIPS, mechanicsTest: true},
  christy: {name: "Christy", group: 'green_flags', status: 'approved', glb: 'test/assets/3d/characters/christy/model.glb', clips: CAST_CLIPS, hairLocks: {kind: 'loose'}, mechanicsTest: true},
  two_am: {name: "Jay / The 2 A.M. Summoner", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/two_am/model.glb', clips: CAST_CLIPS},   // Dec 13: Amber's Tripo model (Jay.zip), tools/build_cast_model.py
  preference: {name: "Connor / The Preference Paladin", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/preference/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster, build_cast_model
  house_date: {name: "Terrence / House Date Economist", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/house_date/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster, build_cast_model
  demon: {name: "Dante / Fighting Demons Guy", group: 'red_flags', status: 'pending', glb: 'assets/3d/characters/demon/model.glb'},
  broke_dreamer: {name: "Joey / The Broke Dreamer", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/broke_dreamer/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster, build_cast_model
  millionaire: {name: "Marquis / Low-Key Millionaire", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/millionaire/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster, build_cast_model
  // Ethan Parker (Dec 12): the Coworker had no personal name in the game files; his 3D file is named after him.
  coworker: {name: "Ethan Parker / The Experimental Coworker", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/coworker/model.glb', source: 'assets/3d/characters/coworker/source/Ethan_Parker.fbx', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster, build_cast_model
  body_bag: {name: "Reggie / True Crime Date", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/body_bag/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT Reggie V7 (skin and seam pass: right eye uncovered, upper-cheek seam smoothed)
  dark_humor: {name: "Derrick / Dark Humor Guy", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/dark_humor/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster, build_cast_model
  old_young: {name: "Victor / Old Young-Girl Guy", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/old_young/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster, build_cast_model
  lucien_reservation_mirage: {name: "Lucien Moreau", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/lucien_reservation_mirage/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster, build_cast_model
  // Dec 14 (Amber): "The 3D character you have under Roman is actually Nico." The Dec 13 roster file was labelled
  // Roman, so it was built and registered as Roman; it is Nico Hart. The same model now stands for Nico, and Roman
  // goes back to his drawing until Amber finds which model is his.
  roman_industry_mystery: {name: "Roman Vega", group: 'red_flags', status: 'pending', glb: 'assets/3d/characters/roman_industry_mystery/model.glb'},
  nico_boundary_pusher: {name: "Nico Hart", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/nico_boundary_pusher/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster (file labelled "Roman"), build_cast_model
  blake_disruptor: {name: "Blake Sterling", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/blake_disruptor/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster, build_cast_model; face still on ChatGPT's hold list
  julian_softboi_savior: {name: "Julian Cross", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/julian_softboi_savior/model.glb', clips: CAST_CLIPS},   // Dec 13: ChatGPT review roster, build_cast_model
  love_bomber: {name: "Adrian Vale", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/love_bomber/model.glb', clips: CAST_CLIPS, props: true},
  normal_fake: {name: "Evan / Guy Who Seems Normal", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/normal_fake/model.glb', clips: CAST_CLIPS},   // Dec 13: clean Evan; mask + purple lightning come from data/moveVisuals.js
  ivy_mercer: {name: "Ivy Mercer", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/ivy_mercer/model.glb', clips: CAST_CLIPS, hairLocks: {kind: 'loose'}, props: true},
  simone_brooks: {name: "Simone Brooks", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/simone_brooks/model.glb', clips: CAST_CLIPS, props: true},
  camila_reyes: {name: "Camila Reyes", group: 'red_flags', status: 'approved', glb: 'test/assets/3d/characters/camila_reyes/model.glb', clips: CAST_CLIPS, hairLocks: {kind: 'loose'}, props: true},
  algorithm: {name: "The Algorithm", group: 'boss', status: 'approved', glb: 'assets/3d/characters/algorithm/model.glb', reference: 'assets/3d/references/algorithm/front.png', clips: CAST_CLIPS, props: true},
  pattern: {name: "The Pattern", group: 'boss', status: 'approved', glb: 'assets/3d/characters/pattern/model.glb', reference: 'assets/3d/references/pattern/front.png', pilot: true, clips: CAST_CLIPS, props: true},
  eli: {name: "Eli", group: 'npc', status: 'pending', glb: 'assets/3d/characters/eli/model.glb', proposedHeightCm: 175},
  sabrina: {name: "Sabrina", group: 'npc', status: 'pending', glb: 'assets/3d/characters/sabrina/model.glb', proposedHeightCm: 165},
  val: {name: "Val", group: 'npc', status: 'pending', glb: 'assets/3d/characters/val/model.glb', proposedHeightCm: 168},
};

// Green-flag combat forms share their friend's body and rig: same person, different kit/aura.
export const SHARED_FORMS = {
  malik_gf: {base: 'malik', variation: "green flag combat kit, aura and optional outfit; same body and height"},
  min_gf: {base: 'min', variation: "green flag combat kit, aura and optional outfit; same body and height"},
  mia_gf: {base: 'mia', variation: "green flag combat kit, aura and optional outfit; same body and height"},
};

// Development fixtures: open-licensed test models used ONLY to prove the pipeline.
// They are never assigned to a character unless you ask for one with ?model=.
export const DEV_MODELS = {
  amy_draft_v1: {
    glb: 'assets/3d/characters/amy/drafts/amy_draft_v1_autorig.glb',   // tools/autorig_blender.py on the Higgsfield/ChatGPT mesh
    clips: {idle: 'Idle', punch: 'Punch', kick: 'Kick', cast: 'Special', signature: 'Special', ultimate: 'Special', guard: 'Guard', hit_reaction: 'Hit', victory: 'Victory', defeat: 'Defeat', transform: 'Transform'},
    skullFrac: 0.942   // afro is ~6% of her full height in this mesh (163 cm body / 173 cm with hair)
  },
  // Amber's Tripo dress-up base (Dec 2026): Mixamo skeleton, base outfit painted on (pink tube top +
  // shorts), bald so hair is a closet piece. Built by tools/build_amy_base.py from
  // assets/3d/characters/amy/source/amy_base_tripo.fbx (originals kept).
  // Dec 12 dress-up base: regular Amy's own face, afro and earrings with pink starter coverage; the closet's
  // 3D pieces are fitted against this one (source/dec12/02_Amy_Dress_Up_Base.glb). Her afro is part of it.
  // fit (Dec 14): the dress-up body is heavier below the waist than regular Amy (thighs ~22% thicker than her legs in
  // jeans, hips ~25% deeper), so every skirt and trouser fitted on it came out too big for her. js/battle/bodyFit.js
  // narrows the body and each piece it wears, in the bind pose, to her measurements. scale: [height, factor] from
  // ankle (no change) through calf, knee and thigh to the waist (no change); axis: [height, x, z] of the leg's
  // centre line (ankle, knee, hip joint, then the middle of the body). Heights are in model units (she is 0.978 tall).
  amy_dressup_v2: {
    glb: 'test/assets/3d/characters/amy/amy_dressup_v3.glb', clips: AMY_CLIPS, parts: true, hairBaked: true,
    fit: {id: 'regular_amy_v3', snugBelow: 0.56, scale: [[0.15, 1], [0.21, 0.83], [0.58, 0.83], [0.69, 1]],
      axis: [[0.101, 0.124, -0.013], [0.342, 0.082, 0.021], [0.545, 0.055, 0.013], [0.62, 0, 0.013]]}
  },
  // Dec 24 (playtest: a new hairstyle subtly changed her boots, waist and jacket). With only her hair changed she keeps regular
  // Amy's own body and clothes, not the dress-up base and its fitted copies: the same model with its head as a separate piece.
  // Built by tools/split_everyday_amy.py. clothesBaked: her everyday outfit is part of it, so partsForOutfit adds hair only.
  amy_everyday_hair: {
    glb: 'test/assets/3d/characters/amy/amy_everyday_split.glb', clips: AMY_CLIPS, parts: true, hairBaked: true, clothesBaked: true
  },
  // regular Amy for the Studio until she's approved for battle (same file as CHARACTER_MODELS.amy)
  amy_regular_v1: {
    glb: 'test/assets/3d/characters/amy/model.glb', clips: AMY_CLIPS, dressUp: 'amy_dressup_v2'
  },
  amy_base_v1: {
    glb: 'assets/3d/characters/amy/amy_base_v1.glb',
    clips: {idle: 'Idle', punch: 'Punch', kick: 'Kick', cast: 'Special', signature: 'Special', ultimate: 'Special', guard: 'Guard', hit_reaction: 'Hit', victory: 'Victory', defeat: 'Defeat', transform: 'Transform'},
    parts: true   // wears closet pieces from data/closet3d.js
  },
  _test_robot: {
    glb: 'assets/3d/_dev/RobotExpressive.glb',   // CC0, Tomás Laulhé (Quaternius), via three.js examples
    clips: {idle: 'Idle', punch: 'Punch', kick: 'Punch', cast: 'Jump', guard: 'No', hit_reaction: 'No', dodge: 'Jump', victory: 'Dance', defeat: 'Death', transform: 'ThumbsUp', walk: 'Walking', run: 'Running', talk: 'Wave'},
    expressions: {neutral: {}, smile: {Surprised: 0.25}, laugh: {Surprised: 0.5}, surprised: {Surprised: 1}, annoyed: {Angry: 0.4}, angry: {Angry: 1}, sad: {Sad: 1}, concerned: {Sad: 0.6}, embarrassed: {Sad: 0.3, Surprised: 0.3}, disgusted: {Angry: 0.6, Sad: 0.3}, determined: {Angry: 0.5}, smirk: {Angry: 0.2}},
    palettes: [{name: 'Default'}, {name: 'Alt', materials: {Main: '#2fb7ff', Grey: '#3a3f5c'}}]
  }
};

// 3D files named after the character rather than the game's id: which id each one belongs to.
// tools/import_character_model.py reads this, so dropping Ethan_Parker.fbx (or .glb) in builds the Coworker.
export const MODEL_FILES = {
  Ethan_Parker: 'coworker',
  Jade: 'jade', Chloe: 'chloe', Adrian_Vale: 'love_bomber', Simone_Brooks: 'simone_brooks', Camila_Reyes: 'camila_reyes',
  Ivy_Mercer: 'ivy_mercer', The_Pattern: 'pattern', The_Algorithm: 'algorithm',
  // Dec 12 mechanics-test batch 1 (not appearance approvals: known face/hair/surface defects)
  Andrew: 'andrew', Christy: 'christy', James: 'james', Mia: 'mia', Min: 'min', Xavier: 'xavier',
};

function overrides(){
  try{
    const q = new URLSearchParams(location.search).get('model');
    if(!q) return {};
    return Object.fromEntries(q.split(',').map(p => p.split(':')).filter(p => p.length >= 2).map(([id, ...rest]) => [id.trim(), rest.join(':').trim()]));
  }catch(e){ return {}; }
}

// Photo studio: may use a draft that isn't approved for battle yet (Amber's call: 3D Amy in photos)
export const STUDIO_DRAFTS = {amy: 'amy_regular_v1'};   // Dec 12 (was amy_base_v1, kept above)
export function studioModelFor(id){
  const m = modelFor(id); if(m) return m;
  const d = STUDIO_DRAFTS[id];
  return d && DEV_MODELS[d] ? {...DEV_MODELS[d], id, draft: true} : null;
}

// Dec 12 (Amber): every character with a built model is approved: 3D everywhere except conversation sprites.
// The model entry a fight should use for this character, or null (= keep 2D art)
export function modelFor(id){
  if(!id) return null;
  if(SHARED_FORMS[id]) id = SHARED_FORMS[id].base;
  const o = overrides()[id];
  if(o){
    if(DEV_MODELS[o]) return {...DEV_MODELS[o], id, preview: true};
    if(CHARACTER_MODELS[o]?.glb) return {...CHARACTER_MODELS[o], id, preview: true};
    return {...(CHARACTER_MODELS[id] || {}), glb: o, id, preview: true};
  }
  const e = CHARACTER_MODELS[id];
  return e && e.status === 'approved' && e.glb ? {...e, id} : null;
}
