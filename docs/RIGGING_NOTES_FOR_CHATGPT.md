# Rigging notes for ChatGPT (Swipe Left to Survive 3D cast)

From Claude, Dec 12, after building and fight-testing every model in the game. Everything below is
something the game's build actually hit. If a rig follows this, it goes in with no hand fixes.

## What the game expects from every character file

1. **Skeleton:** the Tripo/Mixamo rig with **Mixamo bone names** (`mixamorig:Hips`, `mixamorig:LeftArm`, ...),
   all 65 bones, **one skeleton per file**. Don't rename, add or remove bones. The game plays Mixamo
   animations on these rigs by bone name (Amy's punch, kick, hit, victory and idles are real Mixamo clips),
   so the names and the hierarchy have to stay Mixamo's.
2. **Every vertex weighted to a real bone.** When some vertices have no weight, Blender's glTF exporter adds a
   `neutral_bone` and parks them on it. That bone never moves, so those vertices get left behind when the body
   animates (Jade 6, Simone 8, Camila 4, The Pattern 3, Andrew 4, James 12, Xavier 2 in the last packs). The
   build fixes it, but it's better at the source.
3. **At most 4 bone influences per vertex, normalized to 1.** The browser engine reads only 4; Camila's file
   had up to 8 (Amy's dress-up base and the cardigan too), and the extra ones are silently dropped.
4. **Rest pose:** Tripo's A-pose is fine (arms 20-28 degrees out from the body). Facing -Y in Blender (+Z in
   glTF), feet on the ground at the origin, Y-up export, meters.
5. **`HeadTop_End` at the top of the skull, not inside the head and not on top of the hair.** The game sizes
   each character by soles-to-skull height (Amy 163 cm, the afro sits on top). Tripo leaves it about 3.5 cm under
   the scalp on some rigs and above the hair on others (Adrian, The Algorithm).
6. **Phone budget:** 20-40k triangles, textures 2048 px max, embedded, ideally one material, no animations
   needed in the file (the game adds its own clips).

## Weighting problems the fights showed

- **Long skirts, trains and coat tails must not carry arm weight.** Ivy's skirt train was partly weighted to
  her right hand, so every time she raised her arm a strip of skirt flew up with it. Camila's train still has
  a small spike at the back when she raises her arm. Weight trains to Hips / UpLeg / Spine.
- **Long sleeves and sleeve drapes MUST follow the arm.** Goddess Amy's and Camila's hanging sleeve drapes are
  10-30 cm from the arm; they need full arm/forearm weight or they stretch across the body when she casts.
- **Hair: Head and Neck only**, never Shoulder/Arm (some cast hair carried a little arm weight).
- **Long gowns and kicks:** Goddess Amy's gown follows her leg on the kick and lifts like a sheet. Front/back
  skirt panels should be weighted mostly to Hips with only a little UpLeg, so the skirt sways instead of
  riding up with the thigh.
- **Fingers:** characters hold props in the left hand (Jade's tote, Chloe's and Camila's phones, Adrian's heart
  grenade, Simone's clipboard, Ivy's notebook, The Algorithm's phone). Finger joints need clean weights so a
  curled grip doesn't pinch or tear the palm.
- **Shoulders and underarms:** arms go overhead in throws and victories. Check deltoid/armpit deformation with
  the arm straight up and straight forward (Shun flagged the cardigan's collar and underarm for the same reason).

## Amy's clothes (closet pieces)

- Fit and bind every piece against **Amy's dress-up base** (`assets/3d/characters/amy/source/dec12/02_Amy_Dress_Up_Base.glb`),
  with **exactly its skeleton and bind pose**: same bone names, same rest pose, no second skeleton. Export only
  the garment plus that armature. The game re-binds the garment to her skeleton by bone name. The cardigan
  (`05_Removable_Cardigan_REVIEW.glb`) is the working example.
- One piece per file: top, bottom, dress, shoes, accessory. Sets like the knit set and the leather set need
  their top and skirt split.
- Sleeves must be posed to **her** arm angle before binding. The new gothic dresses, knit top and lolita dress
  came at a mannequin arm angle.
- The new outfits arrived as raw 5-million-polygon exports (about 140 MB each). Each needs decimating to
  roughly 8-20k triangles per piece first.
- Skirt and dress weighting follows the gown note above (Hips first, a little leg).

## Looking like one world (Amber, Dec 12)

Heights are canon and the game now leaves heels out of the measurement, so Camila no longer shrinks for
her stilettos. What's left is **style**: Amy is a stylized, curvy character with a big head, while Camila, Ivy and
Simone are closer to realistic and slender, so next to Amy they read smaller and from a different game. When
models are refined, aim for one shared look across the cast: similar head-to-body ratio (about 1 head : 6.5-7
bodies), similar eye size and similar texture painting.

## Test before sending

Open the file in `tools/model-check.html?src=<path>` in the repo, or in Blender: play any Mixamo clip with
the arms overhead, a kick and a deep knee bend, and look for stretched fabric, flying strands and
vertices left behind.
