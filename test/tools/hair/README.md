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
