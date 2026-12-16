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

Purple Ombré Passion Twists (`amy_hair_018_purple_twists.glb`):

    strip: flood=1 grow=6 back_keep=1 skin_match=9 sheets=0.0015 min_piece=900
    fit:   up=y yaw=180 s=0.235 top=0.93 pin=0.023,0.579,-0.308,-0.001,0.816,0.079 deep=1.19 dz=0.0245
           clear_front=0.04 body_cut=0.006 body_cut_back=0.012 shred=0.18 shred_r=0.012 shred_rounds=3 teeth=12
           lift=0.3 clear_body=1 over=<cardigan> long_front=1 drape=1 nape_down=0.772 front_raise=0.002

Half-Up Waves with Bangs (`amy_hair_019_half_up_waves.glb`):

    strip: flood=1 grow=6 back_keep=1 skin_match=9 skin_low=0.40 sheets=0.0008 sheets_below=0.40 sheets_max=40 min_piece=900
    fit:   up=y yaw=180 s=0.30 top=0.93 pin=-0.013,0.77,-0.316,-0.001,0.872,0.083 clear_front=0.04 brow=0.85
           shred=0.3 teeth=12 lift=0.3 clear_body=1 over=<cardigan> long_front=1 drape=1 nape_down=0.772 tone=1.35,0.8

`<cardigan>` is the full path of `assets/3d/characters/amy/parts/amy_cardigan_v1.glb`.

What went wrong on the way, so it is not repeated:

- Matching "skin colour" too loosely eats the pale highlights of glossy hair and leaves straight-edged holes. They are
  invisible in a dim viewer (black liner behind black hair) and obvious under the game's lights. Check in the game.
- Hair fitted to her bare body sits inside her cardigan. `over=` makes it clear the cardigan too.
- Blending head into back by height tears long hair at the nape when she bows her head. `drape=1` makes the lengths
  follow the skin under them instead.
- A model painted "black" with broad pale highlights reads as grey hair in the game. `tone=` darkens the paint.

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

## Hair models that will fit well

- Complete all the way round, including the back of the head. Three of the first five (long wavy, braided,
  dreadlocks) had a top and two side curtains and nothing behind.
- One hairstyle per file, facing forward, symmetric unless the style is meant to lean.
- A cap that reaches the hairline all round (forehead, over the ears, nape).

Needs numpy, scipy, opencv-python.
