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

## Not done yet

- 3D closet *screen* (waits for Amy's base body + separate clothing parts).
- Move visuals for the rest of the red flags, friends and green flags (they keep today's 2D effects).
- Blink / lip-sync, reduced-motion toggle on the title screen (it's in the HUD), real-phone performance test.
- Paid mesh generation: none spent (handoff: needs Amber's approval).
