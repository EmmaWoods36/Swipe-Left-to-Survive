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

## Hair models that will fit well

- Complete all the way round, including the back of the head. Three of the first five (long wavy, braided,
  dreadlocks) had a top and two side curtains and nothing behind.
- One hairstyle per file, facing forward, symmetric unless the style is meant to lean.
- A cap that reaches the hairline all round (forehead, over the ears, nape).

Needs numpy, scipy, opencv-python.
