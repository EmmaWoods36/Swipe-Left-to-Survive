# Swipe Left to Survive · 3D character pipeline

The battle stage is already a real Three.js 3D scene. 3D characters plug into it
**one character at a time**. Every character keeps its 2D art as the fallback:
it shows while the model loads, if the model fails, and for every character that
hasn't been approved yet. Nothing in this pipeline edits or deletes 2D art.

## What's built

| Piece | File | Status |
|---|---|---|
| Character registry (status, GLB path, clip names, expressions, palettes) | `data/characterModels.js` | Ready. All characters `pending` (2D). |
| Model loader, canon-height scaling, animation, expressions, palettes, head tracking, outfit parts | `js/battle/models3d.js` | Ready, tested with a CC0 robot. |
| Battle stage integration (2D card until a model loads, pose art drives animations, close-ups) | `js/battle/stage3d.js` | Ready. Fights without models are unchanged. |
| Goddess Amy swap (3D Amy grows into a 3D Goddess; 2D Goddess art if there's no Goddess model) | `js/battle/stage3d.js` → `transform()` | Ready. |
| Versus alternate colors (mirror matches; 2D art keeps skin tones untouched) | `stage3d.js` `hueCard()`, `ModelFighter.setPalette()` | Live for 2D now. |
| 3D closet parts keyed by the existing closet item ids | `data/closet3d.js` | Ready, empty until parts exist. |
| Mobile quality tiers (pixel ratio, antialias, particles, texture filtering) | `QUALITY` in `models3d.js` | Live. `?quality=low` / `?quality=high` to force. |
| Approval page | `tools/model-check.html` | Ready. |

**Not built yet, on purpose:** a 3D closet *screen*. The 2D paper doll stays the
closet until 3D Amy and her first clothing parts exist, so nothing working gets
swapped for a placeholder.

## From Higgsfield reference to approved character

1. **Reference sheet** (Higgsfield / ChatGPT, from the repo art): front, side and
   back views, neutral A-pose or T-pose, arms away from the body, full body,
   plain background. Keep the canon outfit.
2. **Mesh**: image-to-3D (e.g. Meshy, Tripo, Rodin) or an artist. Higgsfield
   images are references, not meshes.
3. **Rig**: auto-rig on a standard humanoid skeleton (Mixamo or AccuRIG). Bone
   names like `Hips, Spine, Neck, Head, LeftArm, RightUpLeg...` (a `mixamorig:`
   prefix is fine).
4. **Animations** (on that rig): see the list below.
5. **Export GLB** and compress: `gltfpack -i in.glb -o out.glb -cc` (meshopt; the
   game decodes it).
6. **Check it**: open `tools/model-check.html?src=../assets/models/amy/amy.glb&id=amy`
   (or drop the file on the page). Green = within budget.
7. **Preview in a real fight**: open the game with
   `?model=amy:assets/models/amy/amy.glb`. Only you see it; nothing is saved.
8. **Approve**: in `data/characterModels.js` set `status: 'approved'` and the
   `glb` path (paste the "Registry entry" the check page prints).

## What every character GLB needs

- **Units / orientation**: meters, Y-up, character faces **+Z**, feet at the origin.
  Any scale is fine: the game scales every model to its canon height from
  `data/characterHeights.js` (hair included), so Amy is always 5'4".
- **One skeleton**, standard humanoid bone names. A bone named `Head` (used for close-ups).
- **Budget (phones)**: about 25–40k triangles (70k max), textures 2048 px max
  (1024 is plenty for most), up to 6 materials, under 80 bones, under 8 MB.
- **Materials named by what they are**: `Skin`, `Hair`, `Top`, `Jacket`,
  `Jeans`, `Boots`, `Accessory`... Versus palettes recolor by material name, and
  **skin must be its own material** so alternate colors never touch skin.
- **Animation clips** (names can be anything; map them in the registry if the
  auto-matcher can't guess):
  `idle` (loop), `attack`, `attack2` (kick), `special`, `guard`, `heal`, `hit`,
  `victory`, `defeat`, `transform` (Amy), `talk` (loop, optional), `walk` (optional).
- **Expressions** (morph targets / blendshapes, optional but needed for facial
  close-ups): `neutral, happy, smug, angry, hurt, shocked, sad, determined`, or
  ARKit-style shapes mapped in the registry (`expressions: {angry: {browDownLeft: 1, ...}}`).
  Without them, close-ups still work, and the 2D big-move eye strips stay.

## Amy specifically

- **Base body** (`assets/models/amy/amy.glb`): body, face, hair and her default
  outfit as separate meshes (e.g. `Amy_Hair`, `Amy_Top`, `Amy_Jeans`, `Amy_Boots`),
  `parts: true` in the registry.
- **Goddess Amy** (`goddess_amy.glb`): its own model, ideally on the same rig. The
  game grows Amy from 5'4" into the Goddess's 9' during the transformation.
- **Closet parts**: each clothing item, hairstyle, shoe or accessory is its own
  GLB **skinned to Amy's skeleton** (same bone names), or a rigid prop with a bone
  to attach to. Register it in `data/closet3d.js` under the **same item id** the
  2D closet uses, with `hides` listing base meshes it covers. Purchases, saves
  and Soft Life Funds prices don't change.

## Folder layout

```
assets/models/<characterId>/<characterId>.glb
assets/models/amy/parts/<closetItemId>.glb
assets/models/_dev/        test fixtures only (CC0 robot), never assigned to a character
```

## Safety rails

- 2D art is never modified by this pipeline; cards are hidden, not removed.
- Models load per fight and are cached; cloned materials are freed after each fight.
- If a GLB fails to load, the console says why and the 2D card stays.
