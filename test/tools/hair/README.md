# Amy's hair for the closet and Crown & Coil

Made Dec 15 2026. These build the 3D hair pieces in `test/assets/3d/characters/amy/parts/`.

## Why there is a head piece

The Dec 12 dress-up base (`assets/3d/characters/amy/amy_dressup_v2.glb`) has no head under its baked afro. Its head
part is a face, her earrings and the afro; there is no skull, no ears and no back of the neck. Any other hairstyle had
nothing to sit on. `amy_head_bald.glb` stands in for that part while a different hairstyle is worn: her own face (same
paint, edge cleaned just above the brows) on a full head taken from the older bald base
(`assets/3d/characters/amy/amy_base_v1.glb`), skin tone matched to hers, with clean gold hoops.

## Build order

    python3 slts_build_amy_head.py <out.glb> scale=0.90
    python3 slts_fit_amy_hair.py <hair.glb> <out.glb> up=y|z yaw=<deg> s=<scale> top=<y> ...
    npx gltfpack -i <out.glb> -o <final.glb> -cc -kn -vtf

The head must be built first: the hair fitter reads the head's shape from `_work/`.
`<hair.glb>` is a Tripo model converted with `tools/fbx2glb.py` and reduced with `npx gltfpack -si 0.0125 -sv -noq`
(the reducer stops at about 110,000 triangles on these models; forcing it lower with `-sa` wrecks the texture).

## The two pieces made so far

Voluminous Afro (`amy_hair_012_big_afro.glb`):

    up=z yaw=0 s=0.25 top=0.9925 cz=-0.004 cap_bright=70

Wavy High Ponytail (`amy_hair_016_ponytail.glb`):

    up=y yaw=37 s=0.45 wide=0.93 deep=1.12 top=0.985 cz=-0.035 cx=0.006 hug=0.3
    straighten=1 tail_len=0.86 tail_thick=0.7 tail_from=0.002,0.95,-0.045

## Models that come fused to a mannequin (second batch, Dec 15 evening)

Tripo's second batch has hair all the way round, but each model is one piece with a mannequin head and bust inside it.
`slts_hair_strip.py` takes the mannequin out first; the fitter then clears what is left from in front of her face,
throat and chest and trims the cut edge.

    python3 slts_hair_strip.py <model_60k.glb> <hair_only.glb> flood=1 grow=6 back_keep=1 skin_match=9 ...
    python3 slts_fit_amy_hair.py <hair_only.glb> <out.glb> up=y yaw=180 pin=<mannequin nose>,<her nose> ...

`slts_hair_strip.py ... report` lists the model's colour groups; a normal run prints where the mannequin's nose was,
which is the first three numbers of `pin=`. `<model_60k.glb>` here is the model reduced to about 60,000 triangles.

The recipes for all seven styles from that batch are in `slts_hair_recipes.py` (one entry each: the source model, the
options for `slts_hair_strip.py`, the options for `slts_fit_amy_hair.py`). They rebuild the shipped files exactly.

| Style | File | Notes |
|---|---|---|
| Passion Twists | `amy_hair_018_purple_twists.glb` | front-to-back stretch for her fuller forehead; buried ends cut |
| Half-Up Waves with Bangs | `amy_hair_019_half_up_waves.glb` | glossy: no "grow" step, no skin matching on the head; paint darkened |
| Single Low Braid | `amy_hair_020_low_braid.glb` | no second layer (it would double the braid) |
| Silk Press | `amy_hair_021_silk_press.glb` | brown hair on a brown mannequin: coarse smooth sheets removed |
| Loose Waves | `amy_hair_022_loose_waves.glb` | chin found by tracing the face profile (its face is painted dark) |
| Sleek Straight with Bangs | `amy_hair_023_straight_fringe.glb` | what lies behind the fringe is removed |
| Long Middle Part | `amy_hair_024_long_middle_part.glb` | no mannequin; open back closed with `wrap=90,-90` |

Placing a model: the mannequin's chin goes to her chin (y 0.779) and the top of the hair to just above her crown, which
also gives the scale: `s = (0.926 - 0.779) / (model top - model chin)`. The mannequin's nose or brow is not reliable.

What went wrong on the way, so it is not repeated:

- Matching "skin colour" too loosely eats the pale highlights of glossy hair and leaves straight-edged holes. They are
  invisible in a dim viewer (black liner behind black hair) and obvious under the game's lights. Check in the game.
- Hair fitted to her bare body sits inside her cardigan. `over=` makes it clear the cardigan too.
- Blending head into back by height tears long hair at the nape when she bows her head. `drape=1` makes the lengths
  follow the skin under them instead.
- A model painted "black" with broad pale highlights reads as grey hair in the game. `tone=` darkens the paint.
- The "grow" step (picking up look-alike shards near the mannequin) ate a third of the hair by one ear on the glossy
  half-up waves: pale highlights look like pale skin. Use `grow=0` on glossy hair.
- Lengths that end up inside her cardigan get pushed out flat into panels on her shoulders. `body_cut` (measured from
  the cardigan when `over=` is given) cuts them where they meet her instead.
- A smooth area made of a few huge triangles is mannequin body whatever its colour: `coarse=8` removes those.

## Dec 16: the lining, lace fronts, sway

- **The lining** (material `Amy_Hair_Roots`): her scalp inside the hairline, so no bald skin shows under the hair. It now
  takes the colour of the hair above each spot with faint strand streaks, and fades out over a centimetre at the hairline
  through its vertex alpha (the material is blended). `back_liner=1` carries it down the middle of her back under long,
  dense hair. The first version was one flat near-black with a hard, jagged edge.
- **Lace fronts** (`lace=chroma,lightness`, `lace_cut=1`): the model's own scalp colour along a parting is repainted in
  her skin tone; the lace strip along the front hairline is removed so her own forehead shows. Only use `lace` on a model
  that really has lace: on ordinary black hair it turned warm highlights into orange specks.
- **Sway**: the fitter stores how much each point of the hair moves (0 on her scalp, 1 at the style's own ends) in the
  alpha of the hair's vertex colour (the colour is white). `js/battle/models3d.js` `_sway` reads it; hair pieces are
  switched on with `sway: 1` in `data/closet3d.js`. `sway=<x>` scales it for one style, `sway_out` for hair that stands
  off her head.
- **`onTop`** in `data/closet3d.js`: long hair is drawn as if a little nearer, so her cardigan does not show through it
  in patches when she moves.
- `front_len=<height>` (`front_len_z`): end the front lengths at this height (thin leftovers read as straps).
- All nine pieces are in `slts_hair_recipes.py` now, the afro and the ponytail included.

## What the fitter's options do

| Option | What it does |
|---|---|
| `up`, `yaw` | Turn the model upright and to face forward |
| `s`, `wide`, `deep` | Size, and separate width and depth |
| `top`, `cx`, `cz` | Where the hair's highest point and middle go |
| `hug` | Press the hair around the head onto her real head shape (0.3 = keep 30% of the stand-off) |
| `straighten`, `tail_len`, `tail_thick` | Bring a ponytail to the middle of her back, shorten and slim it, rest it on her back |
| `tail_from` | The tie: hair hanging clear of the head follows the head only near it, then her back |
| `cap_bright` | Tone down pale paint inside a hollow wig |
| `liner` (on by default) | Add the roots: her scalp inside the hairline in the hair's colour |
| `sec=<file.jpg>` | Draw cross-sections of the hair against her head, for placing by eye |
| `pin=sx,sy,sz,tx,ty,tz` | Put one point of the model (its mannequin's nose) on one point of her (her nose) |
| `clear_front`, `brow` | Remove mannequin leftovers from in front of her face (below the brows), throat and chest |
| `body_cut`, `body_cut_back` | Cut off lengths buried deeper than this in her body, in front and behind |
| `shred`, `teeth` | Remove shredded strands and trim the ragged cut edge; floating ends go too |
| `lift` | Bring hair that ends up inside her head (her forehead is fuller) out onto it |
| `clear_body`, `over=<glb>` | Move lengths off her skin, and off the clothes given (her cardigan) |
| `drape=1`, `long_front=1` | Long hair worn down: below her ears it follows the skin under it, front lengths included |
| `nape_down=<y>` | Line the back of her neck in hair colour too, down to this height |
| `tone=gamma,scale` | Darken the paint |
| `fuller=scale,degrees` | A second layer of the same hair, a little larger, each side turned away from her face: denser hair, same strands |
| `wrap=degrees,...` | For a model with no back: side lengths copied round her head to hang down her back |
| `behind_fringe=<m>` | Remove what lies further than this behind the outermost hair over her forehead (mannequin forehead) |
| `low_gap=<m>` | Extra clearance behind her below the shoulder blades (her idle stance arches her back) |

## Hair models that will fit well

- Complete all the way round, including the back of the head. Three of the first five (long wavy, braided,
  dreadlocks) had a top and two side curtains and nothing behind.
- One hairstyle per file, facing forward, symmetric unless the style is meant to lean.
- A cap that reaches the hairline all round (forehead, over the ears, nape).

Needs numpy, scipy, opencv-python.

## Dec 16, second pass: her forehead, and holes in the hair

Amber marked up the nine-style sheet: yellow = "skin consistency issue" on her forehead (seven styles), black = hair to
fill in, orange = the gap between the big afro and her left cheek.

**Forehead (`slts_build_amy_head.py`, section 7b; every style shares the head piece).** Measured, not guessed:

- her face's top edge stood 0.7 to 1.6 mm in front of the skull piece just above it: a ledge that caught the light as a
  jagged line. The skull is now raised to meet her face along the join (30th percentile of the step nearby, minus
  0.15 mm), easing back to its own shape over 2.2 cm. Only what is drawn moves; `head_geometry.npz` is unchanged, so no
  hair piece needs refitting;
- skull points that lay level with or in front of her face where her face covers them are tucked 0.25 mm behind it;
- a 2.5 mm flap runs on from her face's upper edge, sloping 3 mm inward: here and there the skull did not reach in under
  her face, and the hole showed as a pale "tooth" between her brows. Now skin shows through any such crack;
- the old head has its own eyebrows painted a little higher than hers: they were a dark smear above each of her brows.
  The front of the skull is repainted as plain smooth skin (per point: the lighter 60% of the old paint within 1.6 cm,
  averaged, then rasterised into the texture), which also removes the tone steps between its texture islands;
- "clean skin" beside the join now means value > 100, not > 70: the soft edges of her brows had counted as skin;
- tone: her face's paint is lifted over its top 8 mm and the skull shaded down over 2 cm, to meet in between;
- shading normals across her forehead are a smooth field (4 mm Gaussian, her face's edge included): the old skull's
  coarse mesh and brow-ridge crease showed as pale blocky bars above her brows;
- a dark speck between her brows (the tip of a painted afro curl) is filled with skin in the same pass that spreads
  skin over the texels outside the kept part of her face picture. (Filling it first drew afro paint into it.)

Not fixed: her cheeks beside her ears are painted in shadow (the afro's). Only her forehead was asked for.

**Hair (`slts_fit_amy_hair.py`).**

- `membrane=<mm2>[,<dist>]`: removes huge smooth triangles lying on her skull. The ponytail had 286 of them (251 cm2)
  bridging a bare part of the head: a flat shiny patch with no strands.
- `mirror_fill=<gap>` with `mirror_y`, `mirror_near`, `mirror_front`: the style mirrored left to right, kept only where
  the style itself has no hair within the gap (plus a rim). Without `mirror_near` it gave the ponytail two tails.
- `spin_fill` is in the file and is NOT used: turning copies of the cap round her head filled the hole with shards.
- `combed=<ridge mm>[,<lift mm>]` + `combed_to=x,y,z`: where the lining is the only cover on her head it becomes combed
  hair (finer mesh, raised, ridges running towards the tie, the hair's own colour). Ponytail only.
- `hug_side=<mm left>,<mm right>`: draws the hair beside her face in towards her cheeks. Big afro: 11, 2 (its opening
  left 13 to 15 mm on her left against 6 to 7 on her right).
- Mirror fill on the silk press, straight, long and twists was tried and taken out again: no clear gain, and the
  Dec 16 pack of 13 hair-only models replaces most of those styles. Their recipes and files are as in `ed730f3`
  (rebuilt with the changed fitter: identical files).
- Holes down the back of long styles in the game that are not there in the rest pose come from her idle stance: her
  cardigan's shoulder blade moves out through the hair. Still to do: measure the clearance in the posed model.

## Dec 16, third pass: the pack of 13 hair-only models, and hair that follows her cardigan

`Amy_Complete_13_Hair_Styles_For_Claude.zip`: 13 generated models, **hair only** (no mannequin to strip), whole backs.
Six have extra "Rear Hair Reconstruction" nodes; a few have small "Marked seam overlap" patches in a second material
with no picture.

- `slts_hair_pack13.py <key>=<glb> ...` makes a working copy the fitter can read: every node placed and merged into one
  mesh, the 8192 px picture reduced to 2048, a colour per point painted into the picture, reduced to about 110k
  triangles. The seam-overlap patches are left out (counted in its output).
- Placement without a chin to pin: scale from the head cavity (inner half-width at head level against her skull's
  59 mm + 4), the model's top about 2 cm above her skull. The first guess for the silk press (s 0.39, from a wrong
  cavity reading) gave a mane wider than her shoulders; 0.30 is right. Long middle part: 0.42.
- `drop_grey=<min value>,<max saturation>`: these models are shells whose inside is painted flat grey. Pressed against
  her back the grey came through in shiny flecks and showed as a sheet beside her cheek. Grey triangles that form a
  sheet are removed (long middle part: 27% of the model's area); pale specks stay as highlights.
- Fitted so far, replacing the old models of the same styles: `long13` -> amy_hair_024 (Long Middle Part), `silk13` ->
  amy_hair_021 (Silk Press, now a black side-part silk press). The old recipes `long` and `silk` are still in the file.

**Holes down the back in the game that are not in the rest pose.** `slts_hair_cover.py`-style maps showed the hair
covering her whole back in the rest pose. In her idle stance her cardigan came out through it.

- `drape_over=1` (with `over=<cardigan>`): behind her, where the hair lies within 2.5 cm of her cardigan, it takes the
  CARDIGAN's bone weights instead of her skin's. The cardigan's back is carried 35 to 50% by her upper arms; hair that
  only followed her spine was left behind. Now it moves with the cardigan in every stance. On: twists, half-up waves,
  loose waves, straight, long13, silk13. Checked in idle and mid-punch.
- Gotcha that cost an hour: the cardigan's bones are named `mixamorig:Spine2`, the hair's `Spine2`. With no match every
  cardigan weight was zero, and the first "fix" was an accident of weight smoothing.
- `pose_fix=<file>` is in the fitter and NOT used. It moves hair out by a shortfall measured on the game's posed model;
  the measurement overstates (it takes the cardigan's thickness as a neighbourhood maximum) and the result was a stiff
  cape with a shelf at her nape.

## Dec 16, afternoon: the other 11 models of the pack

All 13 of the pack are now on Amy in the test area. Three replace older models of the same style (019 Half-Up Waves
with Bangs, 021 Silk Press, 024 Long Middle Part); ten are new salon items, 025 to 034 (names, prices and chair times
are placeholders).

- `slts_hair_settle.py <working copy>`: first placement without a mannequin. It tries 72 starting sizes and heights,
  lets each settle on her scalp by the fitter's own `auto=` rule, and keeps the one that ends closest. That fit hugs
  the scalp: right for cornrows, knots and puffs (used at x1.03 to x1.05), too small for hair that stands off the head
  (waves, twist out, bob: x1.1 to x1.2, scaled about the middle of her head). The factor is by eye, one render each.
  Two were corrected after looking: Half-Up Waves from 0.40 down to 0.35 (a mane, fringe over her eyes); Half-Up Locs
  moved forward and down 9 and 7 mm (hairline too far back).
- Two earlier tries at finding her head inside the model (inner width slice by slice; biggest empty ball) were
  unreliable on long hair and are not used: `slts_hair_cavity.py` and `slts_hair_place.py` stay out of the repo.
- `scalp_skin=<min value>,<max saturation>[,<mm>[,<shade>]]`: cornrows, slicked edges and puffs come with the scalp
  between the rows painted pale grey; on Amy that was white lines on her head. Pale colourless texels on triangles
  lying within 8 mm of her skull take her skin tone x0.85. The same grey further out is a highlight and stays.
  On: Fulani braids, high puff, cornrows ponytail.
- Twin puffs have a skin-coloured (not grey) scalp plate: `lace=9,70,96,50,30 lace_cut=1`, a darker scalp tone,
  because the plate between the two puffs is wide and read as bald patches in her full skin tone.
- Checked: all 11 in idle from three sides; six of them mid-punch front and back; salon flow and colours.
- Known: Half-Up Waves' front lengths lie flat and black on her cardigan; the "Marked seam overlap" patches of the
  rebuilt-back models are left out; sway on the puffs and knots has not been looked at in motion.

## Dec 16, evening: Amber's marks on the new styles

Orange = "fit issue compared with original style" (Half-Up Locs, Loose Locs, Fulani Braids), yellow = "needs better
blending to skin" (Cornrows), black = "fill in her hair" (High Puff, Twin Puffs).

- **The settled size was too small for three of them.** `slts_hair_settle.py` looks only at her crown and the back of
  her head. With long hair all round, the cap settled small and its front ended 2 to 3 cm INSIDE her forehead. On the
  Fulani braids her forehead came up through the front rows and they showed as blotches; on the locs the hair started
  far back. `scan()` in the same file lists bigger sizes with how deep the hair goes into her head. Now: Fulani 0.400
  (was 0.291), Half-Up Locs 0.410 (0.325), Loose Locs 0.345 (0.273). The braids and locs are longer for it.
- `deep_in=0.06` on the caps: hair buried in her head is lifted out to lie on it, not deleted (the default deletes
  anything more than 15 mm in, which punched holes in a cap).
- I had also run `drop_grey` on the Fulani braids: it removed the pale scalp between the front rows. Taken off.
- `front_pull=<deg>`: turns the front of the hair forward about the middle of her head so the hairline slides down her
  forehead. Half-Up Locs: 5.
- `body_cut_top=1`: the tops of her shoulders count as front for `body_cut`. At the bigger sizes the lengths hang
  straight down through her shoulders, and pushing them out made flat dark panels lying on them (it was not the
  draw-on-top setting: turning that off changed nothing). Now those lengths end where they meet her shoulders.
- `scalp_cut=<y>` (with `scalp_skin`): removes the model's scalp plate where it runs on over her forehead and temples,
  so her own skin runs up to the braids. Cornrows: 0.893, with the plate's tone at her full skin tone and `fade=0.005`.
- High Puff and Twin Puffs: the pale or skin-coloured scalp paint is now hair (`cap_bright`), not skin. Twin Puffs keep
  their front strip, trimmed with `hairline=0.872`, so the hairline comes lower.

## Dec 21: Seating the cap (`slts_hair_seat.py`)

Amber: Half-Up Long Locs "doesn't sit on her head". The model was made round a bigger, differently shaped head: at the size
where its front clears her forehead, its crown floats 3 to 4 cm over her skull and its front juts out like a visor. No
size fixes that. This step runs AFTER the fitter, on the finished piece (unpack it and `amy_head_bald.glb` first):

    npx gltfpack -i <piece>.glb -o <piece>.raw.glb -noq -kn -km -ke -si 1
    python3 slts_hair_seat.py <piece>.raw.glb <out>.glb amy_head_bald.raw.glb <options>
    npx gltfpack -i <out>.glb -o <piece>.glb -cc -kn -vtf

It measures, in every direction from the middle of her head, how far the inside of the hair is from her skull, and moves
the hair in by that much. Below `y0`..`y1` nothing moves, so the lengths keep their fit. Run it once per fitted piece, not twice.

- Half-Up Locs (026), first pass only, see below: `drop=22 thick=.9 spike=.878 armpit=.75 armz=-.045 loose=150 lining=.785`
- Half-Up Waves (019): `y0=.79 y1=.84 thick=.85 armpit=.768 armz=-.035 armx=.066 rag=.005 loose=250 lining=.785`

`drop` = degrees the front and sides turn down her forehead; `thick` = how much of the hair's own thickness is kept;
`spike` = shortens the one lock in the middle of her forehead; `armpit`/`armz`/`armx` = cuts scraps in front of and on her
shoulders; `rag` = uneven cut; `loose` = removes small pieces left floating; `lining` = where the scalp lining ends.
If 019 or 026 is ever refitted with its recipe, this step has to be run again.

## Dec 21, second pass: ponytail, temples, face, movement

- **Half-Up Locs** (Amber: her ponytail "looks deflated", the locs "smushed upwards", "more locks being pulled into the ponytail").
  Pulling everything toward the middle of her head had squeezed the ponytail and the lengths. `slts_seat_half_up_locs.py`: only the
  cap is seated; the ponytail and the locs behind it move down in one piece and ease off along their length, the ponytail is 12%
  fuller, and the front locs are repeated round the tie down to her hairline at both temples.
- **Face**: `slts_paint_face.py`. The hard edge on her cheeks, the dark patch at her temples and the cut-off brows are repainted on
  the head unrolled flat, then put back into both pictures of the head. Brow shape: the `key` table (degrees from the middle,
  height, thickness). The head piece in the game is the painted one: after `slts_build_amy_head.py` run this again.
- **Scraps**: `slts_hair_trim.py`. Down Waves (025): y .70, z -.035. Fulani (028): y .755, z -.035.
- Known: Long Middle Part, Down Waves and Fulani still have flat black panels where the lengths meet her shoulders (in the models).

## Dec 21, third pass: every lock has its own joints

Amber on the second pass's movement: "psychotic", "a big bubble on someone's head just bopping around"; each loc should have its own
rigging, like the Calamity War characters, and hair that isn't braided should move like hair that isn't braided. `hairStrands.js`
(offsets in the shader, neighbours tied together, crown included) is gone.

- `slts_hair_rig.py` finds the locks in the fused models (grooves that run along a strand separate two locks), cuts them apart and
  gives each a chain of joints from the scalp, named as in Calamity War (`SM_Hair_TrueLoc_NN_KK`). `slts_hair_rig_all.sh` has the
  options per style. Kinds: `locks` (026, 027, 028, 029: 81 to 84 chains), `loose` (8 to 18 soft sections), `rope` (018, 020, 034).
- `js/battle/hairLocks.js` moves them: Semuda's loose-loc solver (Calamity War, `semudaDanglingLocs.js`), plus lengths that hang when
  she bows. The crown has no joints, so it cannot move.
- Two causes of flailing found by measuring: her moves start and end with her head jumping at about 30 m/s for four frames (the hair
  is carried along with that part, `carry`), and her arms flicking the hair (now a soft nudge).
- Cost: about 0.6 ms a frame for 80 locs on the build machine.

## Dec 22: chin up, and the cardigan

- Her standing clip drops her head 54 degrees every few seconds, on both her models. `_chinUp` in `js/battle/models3d.js` eases that to
  16 at most while that clip plays (`chinUp` on Amy in `data/characterModels.js`). Fight moves are unchanged.
- `slts_cardigan.py` rebuilt the closet cardigan's body (`amy_cardigan_v2.glb`): torn edges, pale back panel and skin showing through are
  gone; sleeves, hearts and cuffs are the old ones. Regular Amy's model (default afro and everyday clothes) has the old cardigan built in.

## Dec 22: the skirts, and regular Amy's cardigan

- `js/battle/skirtLegs.js` keeps her legs inside a skirt: it measures her legs once, and any skirt point that lands inside one is moved
  out to just over the skin. On for all nine skirts (`legs: true` in `data/closet3d.js`).
- `slts_skirts.py` / `slts_skirts_all.sh` edit eight skirts (all but brown pencil): repaint blotchy cloth, waistbands on varsity and
  preppy, matching shorts under the minis, six gold buttons on the knit. The old files are still in the closet folder.
- `slts_default_cardigan.py` repaints the back of regular Amy's cardigan (it was hot pink with a buckle painted on). Picture only.
- Known: small nicks in the cloth of knit, pink pencil and varsity, and a ragged strip by the knit's slit in the victory pose, are in the models.

## Dec 22: the doll's underlayer

- `slts_underlayer.py` makes `amy_dressup_v3.glb` from v2: the painted tube top and shorts are now a small strapless bra and low briefs, with
  skin painted over the rest, and the tube top's sculpted folds are smoothed off her waist. Points and triangles keep their order, so body masks still fit.
- `under` on a piece in `data/closet3d.js` colours the bra (dress, top) or briefs (dress, bottom) to match it (`_underColor` in `js/battle/models3d.js`).
- The black and white lolita dress was torn open at the back. `slts_lolita_back.py` cuts that out and makes a new back, frill, sash, bow and
  sleeve frills; `slts_lolita_mask.py` shows the skin the old sleeves and skirt used to hide. Known: on a full kick her standing leg cuts
  through the front of the skirt.
- `slts_halter.py` / `slts_halter_all.sh`: the straps of the two red halter tops and the red ruched dress went round the outside of her hair. New ones
  lie on her neck, under it. Known: the ruched dress's back edge still comes through the Long Middle Part hair.

## Dec 22: the whole closet

`slts_closet_all.sh <work folder> [name]` makes every piece again from the Dec 13 files. Needs `pip install trimesh embreex`.

- `slts_uv_mend.py`: the blocky, speckled cloth was not the pictures. In the fitted pieces every small patch had shrunk to a pinprick of its
  picture. This stretches each patch back over it, smooths the faceted light, recolours stray flecks, and can stop drawing the inside of
  the cloth where it is pressed through the outside (`one=1`). `iron=` evens the back of trouser legs.
- `slts_lining.py`: a lining just under the cloth, in its colours, moving as her body does, closes holes; the skin beneath is hidden.
- `slts_rebuild.py`: new varsity jacket, cargos and velour joggers, and (Amber: "still patchy") formal blouse and school cardigan, made on her outline.
  The cardigan's knit is a repeat cut from its own picture (`cloth/cable_knit.jpg`). The old shapes were too far gone.
- `slts_lolita_back.py` also does the short pink dress. `slts_shoes.py` hides skin inside closed shoes. Shoes are two meshes, not one.
- All dresses have `legs: true` now. The shimmer pieces, regular pink top, jeans, boots and Goddess pieces were not changed.
- Known: the knit crop has a gap at the back of the cuffs; white varsity sneakers are rough at the heel; velour hoodie and
  Goddess boots are still rough; shop thumbnails show the old pictures.

## Moving hair for the other women (Dec 24)
`slts_body_hair.py <id> <in.raw.glb> <out.glb>`: Jade, Chloe, Mia, Ivy, Camila, Christy. Their hair is part of the body, so the loose part is given joints of its own; the face and everything on the skull stay exactly as made.
In = the original `assets/3d/characters/<id>/model.glb` unpacked (`npx gltfpack -noq -kn -km -ke -si 1`). Needs `ras.so` in `SLTS_WORK` (`gcc -O3 -ffast-math -shared -fPIC slts_body_hair_ras.c -o ras.so -lm`). Switched on by `hairLocks` in `data/characterModels.js`; moved by `js/battle/hairLocks.js`.
The repainted faces of the same day were taken back out: Amber liked the originals better. Don't redo them.
