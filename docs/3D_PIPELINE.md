# Swipe Left to Survive · 3D pipeline (implements docs/handoff/3d/CLAUDE_HANDOFF.md)

This is a visual/runtime migration, not a story or mechanics rewrite. Routes, LoveLoop,
save keys, battle math, unlocks, localization, dialogue, companion flow, closet purchases
and Soft Life Funds are untouched. **Every character keeps its approved 2D art as the
fallback**; nothing here edits, trims or deletes it. No generated output is canon until
Amber approves it.

## Status

| Handoff item | Where | Status |
|---|---|---|
| Character loader keyed by game ids, assets as data | `data/characterModels.js` (36 entries from `roster_manifest.json` + 3 shared green forms) | Done. All `pending` → 2D. |
| GLB loading, lazy per scene, released on scene change, 2D fallback on failure | `js/battle/models3d.js`, `js/battle/stage3d.js` | Done |
| One scale for everyone, soles-to-skull body height (no afro/heels/crown/halo), same camera and floor | `ModelFighter` height basis | Done: `HeadTop_End` bone → `skullFrac` → drawn-height fallback |
| Shared humanoid clip library + signatures | `BASE_CLIPS` in `models3d.js` | Done: idle, walk, run, talk, guard, hit_reaction, dodge, punch, kick, cast, victory, defeat, + signature, ultimate, transform |
| Per-move clip, start/impact/recovery markers, prop anchors, independent VFX, camera cue, audio cue, fallback | `data/moveVisuals.js` + `js/battle/vfx3d.js` | Done for Amy, Goddess Amy (gold, inherits Amy), 2 A.M., Love Bomber, The Algorithm, The Pattern. Uses the 7 VFX Starter models. Other characters keep today's 2D pose + burst. |
| Visual playback never changes outcomes | engine event order unchanged; stage only reacts | Done |
| Reduced-motion mode; no forced long cinematics on repeats | `js/settings.js` (✨/🍃 in the HUD), `bigMove.js` | Done: full cutscene once per battle, short after; reduced = short, no shakes/swoops/sprays |
| Facial expressions | `EXPRESSIONS` in `models3d.js` | Done (morph targets): neutral, smile, laugh, surprised, annoyed, angry, sad, concerned, embarrassed, disgusted, determined, smirk |
| Cinematic close-ups | `stage3d.closeUp()` | Done (works on 2D too) |
| Versus palettes without touching face/skin/body/hair | `ModelFighter.setPalette()` (by material name), 2D: `hueCard()` | Done; 2D protects skin tones and low-saturation hair |
| Goddess Amy transforms through animation | `stage3d.transform()` | Done (model swap + growth; 2D Goddess if no model) |
| Pattern custom rig; chain halo and smoke independent | `customRig: true`; `ambient` chain ring in `moveVisuals.js` | Ready (ring shows only on a 3D Pattern; his 2D art draws its own) |
| 3D closet: one body + skinned parts, item ids as state | `data/closet3d.js`, `ModelFighter.equipPart()` | Ready, empty until parts exist. Paper doll stays. |
| Photo flow (dress-up, companion/solo, location, camera, Polaroid, gallery) | `js/photo/dateFitStudio.js` | Done (3D studio; "Wear my outfit" uses the paper doll) |
| Mobile | `QUALITY` tiers, meshopt decoding | Done; real-phone test pending |
| Approval tool | `tools/model-check.html` | Done |

## Pilot (handoff: test before switching the cast)

Amy · Goddess Amy · The Pattern · Malik (`pilot: true`). References are stored at
`assets/3d/references/<id>/front.png` for these plus The Algorithm. Amy draft v1 (image-to-3D,
auto-rigged here) is preview-only: `?model=amy:amy_draft_v1`.

## Files

```
assets/3d/characters/<id>/model.glb          approved model (none yet)
assets/3d/characters/amy/drafts/             Amy draft v1 (static + auto-rig)
assets/3d/characters/amy/parts/<itemId>.glb  closet parts (none yet)
assets/3d/references/<id>/front.png          reference renders (not meshes)
assets/3d/vfx/*.glb                          VFX Starter props (phone, receipts, flag, barrier, love bomb, halo, chain)
assets/3d/_dev/                              CC0 test robot, never assigned to a character
docs/handoff/3d/                             the handoff, roster CSV and manifest
```

## What a character GLB needs

- Meters (any consistent scale is fine; the game measures), Y-up, faces **+Z**, origin at the soles.
- Standard humanoid rig (Mixamo-style names). A `HeadTop_End` bone (or set `skullFrac`) so hair, crowns and heels sit on top of the canon body height.
- Separate hair, outfit and prop meshes where feasible; named materials (`Skin` its own material).
- Clips from the shared library (names can differ; map them under `clips`).
- Morph targets for the 12 expressions (or ARKit shapes mapped under `expressions`), blink/lip-sync if feasible.
- Phones: about 25–40k triangles (70k max), textures ≤ 2048 px, ≤ 6 materials, < 80 bones, < 8 MB, meshopt-compressed (`gltfpack -cc`).
- AI single meshes need retopology, rig cleanup and facial morphs before they count as production-ready.

## Review flow

1. `tools/model-check.html?src=../assets/3d/characters/<id>/model.glb&id=<id>`: budget, rig, height basis, clips, expressions, palettes.
2. In a real fight: `?model=<id>:assets/3d/characters/<id>/model.glb` (nothing saved).
3. Approve: `status: 'approved'` in `data/characterModels.js`. Revert = set it back; the 2D art takes over again.

## Amy's dress-up base (Dec 2026)

- Source (untouched): `assets/3d/characters/amy/source/amy_base_tripo.fbx` + `.fbm/` textures — Amber's Tripo export,
  Mixamo skeleton (65 bones incl. fingers), base outfit painted on (pink tube top + shorts), bald on purpose.
- Game file: `assets/3d/characters/amy/amy_base_v1.glb`, built with
  `python3 tools/build_amy_base.py assets/3d/characters/amy/source/amy_base_tripo.fbx assets/3d/characters/amy/amy_base_v1.glb`
  (`pip install bpy` gives headless Blender). Adds the clip set (Idle, Punch, Kick, Special, Guard, Hit, Victory, Defeat,
  Transform), 2K textures, moves `HeadTop_End` onto her scalp so height = soles to skull, and gives the 2 unweighted
  eye vertices in the Tripo export their neighbor's weights (they streaked off her head when she moved).
- Used by the Photo Studio (`STUDIO_DRAFTS.amy = 'amy_base_v1'`). Battle Amy stays 2D until `amy` is approved; preview a
  fight with `?model=amy:amy_base_v1`. The older draft (`amy_draft_v1`) is still registered.

### Closet pieces
- `python3 tools/make_closet_part.py garment <fitted_garment.glb|fbx|obj> <out.glb> [--bone Head] [--push 0.003]`
  The garment has to be fitted on her rest pose first (import the source FBX + the garment into Blender, line it up, export
  the garment alone). The script copies her skin weights onto it (or pins it to one bone) and exports it on her skeleton.
- Register it in `data/closet3d.js` under the closet item's id. Studio and battle put it on automatically.
- Shrink every piece for phones: `npx gltfpack -i out.glb -o out.glb -cc -kn -vtf` (meshopt; the loader decodes it).
- Built so far: `amy_hair_001` Curly Afro (`make_closet_part.py afro`: round shell + ~900 curl clumps + tileable coil
  texture/normal map from `tools/curl_texture.py`, 1.4 MB packed). If her current hairstyle has no 3D piece, she keeps
  the afro rather than going bald; the Studio says so.

## Other characters' exports (Dec 2026)

- `python3 tools/import_character_model.py <export.fbx|glb>` brings one in: it finds the character from the file name,
  keeps the original in `assets/3d/characters/<id>/source/`, builds the game GLB named in the registry with
  `tools/build_amy_base.py` (same clip set, 2K textures, skull-top bone; needs a Mixamo-named skeleton, which Tripo's
  auto-rig gives), and prints the preview link. Battles keep the 2D art until the entry is `status: 'approved'`.
- File names that aren't the game id are mapped in `MODEL_FILES` (`data/characterModels.js`).
  **The Coworker is Ethan Parker**: `Ethan_Parker.fbx` / `.glb` -> id `coworker` ->
  `assets/3d/characters/coworker/Ethan_Parker.glb`. Preview: `index.html?model=coworker:coworker`.
  Checked with a stand-in export (removed again): recognised as the Coworker, built in ~4 s, loaded into his office fight.

## Amber's approved eight (Dec 12, test build)

Jade, Chloe, Adrian Vale (`love_bomber`), Simone Brooks, Camila Reyes, Ivy Mercer, The Pattern, The Algorithm came in as
reviewed GLBs (Tripo rig with Mixamo names, 65 bones, ~17-20k triangles, one material, textures embedded, no clips),
19-49 MB each. Checksums matched the handoff's `export_verification.json`.

- Built with `tools/build_amy_base.py` into `assets/3d/characters/<id>/model.glb` (1.9-3.1 MB each): textures resized to
  2048 px JPEG (no repaint, no colour/skin/eye/lighting/height changes), the game's clip set keyed, 4 bone influences
  per vertex (Camila's file had up to 8; three.js only reads 4), vertices parked on the exporter's `neutral_bone`
  (Jade 6, Simone 8, Camila 4, Pattern 3) given their nearest neighbour's weights so they move with the body. The
  `neutral_bone` joint itself is kept.
- Status `review`: still 2D in normal play. Preview in a real fight with `?model=<id>:<id>`; approve per character.
- QA done: identity against each portrait, rest pose, idle, punch, kick, special, hit, defeat, victory (model check,
  three-quarter view) and a Versus fight vs Amy at gameplay distance for all eight; no errors.
- The 19-49 MB originals are not in the repo (250 MB in all); Amber keeps them in
  `SLTS2_Approved_8_Models_For_Claude.zip`. Rebuild any of them with `tools/import_character_model.py <file>`.
- Boss aura, fractured-heart glow, phantoms/echoes stay game-side effects (as before).

## The cast's own moves and props (Dec 12, same day)

Amber: nobody kicks or boxes in this game, it's unhinged, not violent: they throw things and fire blasts.
`tools/build_cast_model.py <export> <out.glb> <id>` (used by `tools/import_character_model.py` for everyone but
Amy's dress-up base) builds:

- **Moves:** Idle (arms down, not Tripo's A-shape; weight on one hip; breathing), Blast (open palm shoved forward),
  Cast (both palms), Throw (overhand, releases ~0.4 s in), Dismiss ("talk to the hand", plays for `kick`), Flourish
  (signature/ultimate), Guard (forearms up, hands open), Hit (hand to chest), Victory (hand on hip), Defeat (knees).
  Arms are posed by hand targets solved per body (two-bone IK in the build), so hand-on-hip lands on each hip.
  Registry clip map: `CAST_CLIPS`.
- **Hand props** (left hand, `Prop_*` nodes parented to the hand bone): Jade's tote, Chloe's and Camila's phones,
  Adrian's heart grenade (from `vfx/love_bomb.glb`), Simone's gold-star clipboard, Ivy's moon notebook, the
  Algorithm's glowing phone. The Pattern keeps only its game-side chains (handoff: no new boss designs).
- **Clean-up:** vertices more than ~7 cm from an arm lose that arm's weight (Ivy's skirt train used to fly up with
  her arm).
- **Move visuals** (`data/moveVisuals.js`): every move of the six people now has a clip and, where it fits, a thrown
  prop. `markers.start` is new: when props leave the hand; the hit lands at start + impact.
- Mocap is the next step up: these rigs use Mixamo names, so Mixamo clips (Amber has an account) can replace the
  hand-keyed ones.

## Amy (Dec 12 staging handoff) and mechanics test rigs

Source files and Shun's README: `assets/3d/characters/amy/source/dec12/` (Goddess: `goddess_amy/source/`).
All built with `tools/build_cast_model.py` (ids `amy`, `amy_dressup`, `goddess_amy`); Amy's family gets the cast
moves plus her own straight **Punch**, a **real Kick** (Kick of Discernment, Amber's call) and a held **Transform**
("main character") pose; clip map `AMY_CLIPS`. Her afro and Goddess's crown sit above the skull, so their skull
marker is scaled up from Tripo's HeadTop_End (96.4% of scalp height on her bald base) instead of the hair top.

- `amy/model.glb` = 01 Regular Amy (cardigan, pink top, jeans, pink boots baked in). Battle + Studio default.
- `amy/amy_dressup_v2.glb` = 02 dress-up base (her face, afro, earrings, pink starter coverage). Closet pieces fit
  this one. `dressedEntry()` in `data/closet3d.js` switches Amy to it when she wears any 3D piece that isn't part of
  her everyday look (`canonical`); then the pieces go on (her afro is baked in: `hairBaked`).
- `amy/parts/amy_cardigan_v1.glb` = 05, Shun's separated cardigan, via `tools/build_amy_piece.py` (already skinned
  to 02's skeleton; same import/export so the bone frames match). It is closet item `amy_outerwear_001` (her
  canonical cardigan, now owned from the start).
- `goddess_amy/model.glb` = 04. Her long sleeve drapes keep their arm weights (`LONG_SLEEVES`).
- 03 (older bald doll) not integrated; `amy_base_v1` stays as it was.
- Status `review`: preview with `?model=amy:amy,goddess_amy:goddess_amy`. Battle lighting: a 3D fighter now gets a
  weak version of its colored floor light (at full strength it washed 3D Amy out to pale lavender).
- Mechanics test batch 1 (Andrew, Christy, James, Mia, Min, Xavier): built the same way, `review` +
  `mechanicsTest: true`. Not appearance approvals (Amber/Shun: known face, hair and surface defects).

## Amy's 3D collection: generated outfits, fitted automatically (Dec 13)

Amber generates outfits in Tripo (FBX, ~5M faces, garment only, on a generic mannequin). Pipeline:
1. `sh tools/garment_from_tripo.sh <tripo.fbx> <garment.glb>`: reads the FBX directly (`tools/fbx2glb.py`, numpy) and
   simplifies with gltfpack to ~60k triangles, keeping the texture mapping. Blender would need 5.5 of the 7 GB.
2. `python3 tools/fit_amy_garment.py <garment.glb> <out_prefix> --names top,skirt --ease 0.012 [--marks ...]`:
   splits at gaps into pieces, lines up bust/waist/hips with Amy's dress-up base (girth profile; `--marks` sets
   them by hand, as garment heights 0..1, when a design confuses it, e.g. a halter's ring or drawstring ties),
   scales below the hips to HER leg (she has a short torso and long legs next to the mannequin, so hems land at
   the same point of the leg), fits every height slice outline-to-outline by angle, turns sleeves to her arm
   angle, pushes cloth out of her skin (sharing each push with the cloth's other side so the lining never shows
   through), copies her skin weights (skirt hems blend hips and both legs). Output is bound to her skeleton.
3. `npx gltfpack -i out.glb -o assets/3d/characters/amy/parts/amy3d_<id>.glb -cc -kn`, a thumbnail in
   `assets/dressup/3d/`, an item in `data/closetManifest.js` (`only3d: true`, `overlay: null`) and a part in
   `data/closet3d.js`.
First four (Dec 13): knit crop top + knit midi skirt (auto), red ruched halter mini (`--marks bust=0.68,waist=0.53,
hip=0.38`), gold evening gown (`--marks bust=0.87,waist=0.75,hip=0.58`). Known limits: long or full skirts twist in
deep leg poses (no cloth sim); sleeves bunch when her arms cross; low necklines can show the base's pink layer;
trousers (two legs) are not handled yet; the 2D paper doll can't show 3D-only pieces (they show in the Studio and
in battle).

## 3D fighters, 2D cut-ins (Dec 13, Amber)

The fighting and posing is 3D; the cut-ins (VS screen, big moves, friend summons, boss cinematics) and the
conversation sprites stay Amber's 2D art, on purpose. On the battlefield a character with a 3D model never shows
as 2D: the card stays hidden while the model loads (during the VS screen), the 3D ghost is preloaded, and with a
Goddess model 3D Amy holds until the 3D Goddess swaps in. The 2D card only appears if a model fails to load.
The models start loading when the battle starts (`preloadFighters`), and the VS screen stays up until they're in
(at least 3.2 s, at most 12 s; a tap skips only once they're loaded), so the fight opens with both fighters there.
Malik's model is built and approved (Malik.zip).

## Not done yet

- 3D closet *screen* (waits for Amy's base body + separate clothing parts).
- Move visuals for the rest of the red flags, friends and green flags (they keep today's 2D effects).
- Blink / lip-sync, reduced-motion toggle on the title screen (it's in the HUD), real-phone performance test.
- Paid mesh generation: none spent (handoff: needs Amber's approval).

## Dec 13: ChatGPT weight pass (SLTS2_Approved_Eight_and_Amy_Weight_Pass.zip)
Rebuilt with `tools/build_cast_model.py` from the zip's GLBs: jade, simone_brooks, camila_reyes, ivy_mercer,
algorithm, pattern, amy (01), amy_dressup_v2 (02), goddess_amy (04). Chloe and Adrian rebuilt byte-identical
(the zip says they were unchanged), so the build is deterministic. Diff against the previous game files: only
JOINTS_0/WEIGHTS_0 changed (positions, normals, textures, clips identical). Sources are not committed (270 MB).
The 21-model review roster (SLTS2_Review_Roster_With_Latest_Hair.zip) is NOT in the game yet: awaiting Amber.

## Dec 13: Wardrobe Pack 01 (Amy_Wardrobe_01_Gothic_Lolita_and_Pencil_Skirt.zip)
Five Gothic/Lolita dresses + pink pencil skirt, fitted and bound to the reweighted 02 dress-up base in Blender
(garment-only GLBs). Built with `tools/build_amy_piece.py <piece> <out> --compress` into
`assets/3d/characters/amy/parts/amy3d_*`. They are 84k-268k triangles; compressed (meshopt) they are 1.9-6.9 MB
at full detail. Simplifying them breaks the texture (Tripo UVs are cut along almost every edge), so they ship
at full detail. Thumbnails rendered garment-only (transparent, 512 px) into `assets/dressup/3d/`. On the shop shelf.
Known: skin-weighted, no cloth sim, so skirts follow a raised leg (Studio moe pose) and the pencil skirt bulges.

## Dec 13: latest wardrobe handoff (Amy_Claude_Latest_{Dresses,Clothing_Separates,Shoes_and_Accessories}.zip)
46 items. Pack 01's five dresses were byte-identical to the hem repairs (already in). 40 built with
`build_amy_piece.py --compress`: 35 new `amy3d_*` items (tops, bottoms, dresses, shoes) plus five replacements of
the auto-fitted pieces (knit top/skirt, red ruched = red cocktail, gold gown = real-slit gold, pink pencil = tailored).
Heels: `pose` on the closet part (`HEELS_POSE` in data/closet3d.js) = ChatGPT's foot/toe deltas + 1 cm lift,
composed after the animation every frame (`equipPart` / `update` in js/battle/models3d.js); checked: heel tip
reaches the floor with it, floats without it.
Not in yet: the beige handbag (needs a hand socket + finger-grip override and stowing in duo poses/combat), the
pencil skirt's optional pose corrections, and the optional pants coverage mask.

## Dec 13: body masks (skin stays under the clothes)
`tools/body_mask.py <garment source.glb> <parts/id.mask.json>`: in the shared bind pose, every body vertex of
amy_dressup_v2.glb casts five rays (normal + four 25-degree tilts); covered only if all five hit the garment within
18 cm; the covered set is shrunk one ring so hems/necklines/cuffs never open a gap. Output is a per-primitive
triangle bitset (matched in the game by vertex/triangle count). `mask:` on each CLOSET_PARTS entry;
`equipPart` fetches it and `_applyMasks` rebuilds the body index from the union of worn masks (the body mesh gets its
own geometry copy first). Sources for every piece: run it on the uncompressed Blender GLB, not the built part.
Checked in the Studio moe pose: brown pencil skirt, satin bow blouse and purple satin gown no longer show skin patches.

## Dec 13: ChatGPT priority quality pass (lilac puffer, red sequin halter + mini, pink varsity jacket, cream & pink
varsity set, pink cargo pants). Rebuilt (`--compress`, `--morphs` for the two with corrective shape keys) and
re-masked. Moe_* shape keys (Moe_Drape, Moe_Clearance) are driven by models3d.js: eased to 1 while the clip named
"Pose" plays, back to 0 otherwise (checked: 0 idle, 1 in the pose, 0 after). Seat_* stay 0 (no matching seat motion).

## Dec 13: ChatGPT batch (11 zips): replacements for the red sequin halter + mini (round discs), both pink varsity
jackets (repainted; vertex colours COLOR_0 kept), lavender sweatpants (hip seam), preppy socks & Mary Janes, track
sneakers, brown trousers, black jacket & tee, satin bow blouse, velour joggers. New: Amy's belted ripped jeans
(regular, closet from the start), Goddess crown (hats) and Goddess arm drapes (goddess), both unlocked by the Pattern.
All rebuilt with build_amy_piece --compress (--morphs for the mini) and re-masked. The checkpoint zip was proofs only.
