# The whole closet, from the Dec 13 pieces (assets/3d/characters/amy/parts) into test/assets (Dec 22): bash slts_closet_all.sh <work folder> [name]
# piece | mending options (slts_uv_mend.py) | what follows: line <options> (slts_lining.py), skirt, halter, lolita, shoes <depth>, or nothing.   Needs pip install trimesh embreex
T=$(cd "$(dirname "$0")" && pwd); R=$T/../../..; IN=$R/assets/3d/characters/amy/parts; OUT=$R/test/assets/3d/characters/amy/parts; cd "$1" || exit 1
un(){ npx gltfpack -i "$1" -o "$2" -noq -kn -km -ke -si 1 >/dev/null 2>&1; }; pk(){ npx gltfpack -i "$1" -o $OUT/amy3d_$2.glb -cc -kn -km -vtf -ke >/dev/null 2>&1; }
[ -f base.raw.glb ] || un $R/assets/3d/characters/amy/amy_dressup_v2.glb base.raw.glb
# her outline first (the new pieces are made on it)
W=$T/_work; if [ ! -f $W/body_v3.npy ]; then un $IN/amy3d_top_lilac_puffer_top.glb p.raw.glb; python3 $T/slts_lining.py p.raw.glb base.raw.glb b.glb - /tmp/m.json >/dev/null; un $R/test/assets/3d/characters/amy/amy_dressup_v3.glb v3.raw.glb; python3 $T/slts_body_v3.py base.raw.glb v3.raw.glb; fi
while IFS='|' read -r n m k o; do [ -z "$n" ] && continue; [ -z "$2" ] || [[ $n == *$2* ]] || continue; echo "== $n"
  case $k in rebuild) python3 $T/slts_rebuild.py $o base.raw.glb a.glb $OUT/amy3d_$n.mask.json; pk a.glb $n; continue;; esac
  un $IN/amy3d_$n.glb p.raw.glb; python3 $T/slts_uv_mend.py p.raw.glb a.glb $m; M=$IN/amy3d_$n.mask.json
  case $k in
    line) python3 $T/slts_lining.py a.glb base.raw.glb b.glb $M $OUT/amy3d_$n.mask.json $o;;
    skirt) python3 $T/slts_skirts.py a.glb base.raw.glb b.glb $o;;
    halter) python3 $T/slts_halter.py a.glb base.raw.glb b.glb $o;;
    lolita) python3 $T/slts_lolita_back.py a.glb base.raw.glb b.glb $o; if [[ $n == *pink* ]]; then mv b.glb a.glb; python3 $T/slts_lining.py a.glb base.raw.glb b.glb $M $OUT/amy3d_$n.mask.json hem=.6 sleeves=0; else python3 $T/slts_lolita_mask.py; fi;;
    shoes) python3 $T/slts_shoes.py a.glb $OUT/amy3d_$n.mask.json $o; cp a.glb b.glb;;
    *) cp a.glb b.glb;; esac
  pk b.glb $n; done <<'L'
top_pink_varsity_cargo_layered_jacket|one=1|line|
top_pink_velour_tracksuit_hoodie|light=1 fleck=4 one=1|line|
top_black_purple_track_set_track_jacket|one=1|line|
top_lavender_zip_hoodie|fleck=2.5 one=1|line|
top_satin_bow_blouse|lift=.8 one=1|line|
top_casual_black_layered_jacket|one=1|line|
top_pink_varsity_pleats_layered_jacket||line|
top_lilac_puffer_top|one=1|line|
top_knit_crop|one=1|line|reach=.085 most=.06
top_black_leather_jacket_top||line|sleeves=0
bottom_denim_shorts|light=1 fleck=3.5 spare=.545 one=1||
bottom_formal_trousers|one=1 iron=.30,.52||
bottom_lavender_sweatpants|light=1 fleck=3 one=1 iron=.27,.52||
bottom_black_purple_track_set_leggings|one=1||
dress_lolita_pink_long|one=1|line|hem=.6 sleeves=0
dress_cream_knit|one=1|line|hem=.6
dress_purple_satin|light=1 fleck=3 one=1|line|hem=.6 sleeves=0
dress_gold_gown|one=1||
dress_gothic_01|||
dress_gothic_02|||
dress_gothic_03|||
dress_purple_evening|||
top_black_leather_harness_top|||
bottom_brown_pencil_skirt|||
bottom_knit_skirt|one=1||
bottom_pink_pencil|one=1||
bottom_pink_varsity_pleats_skirt|one=1|skirt|paint=1 band=.030 shorts=.452
bottom_school_pleated_skirt|one=1|skirt|band=.018 shorts=.452
bottom_black_leather_harness_skirt||skirt|shorts=.460
bottom_black_leather_jacket_skirt_shorts||skirt|shorts=.455
bottom_red_tie_mini_skirt||skirt|shorts=.474
top_red_draped_halter||halter|cut=.742 cz=-.007 sx=.050 sy=.752 sz=.010
dress_red_ruched||halter|cut=.742 all=1 sx=.066 sy=.733 sz=.040 lift=30 rough=.35 metal=.3 dark=.6
dress_lolita_bw||lolita|
dress_lolita_pink|one=1|lolita|cloth=pink yb=.515 low=.535 wide=.06
shoes_black_purple_track_set_sneakers||shoes|.014
shoes_denim_set_footwear||shoes|.016
shoes_pink_varsity_pleats_sneakers||shoes|.003
shoes_school_uniform_footwear||shoes|.014
shoes_pink_high_heels|||
bottom_pink_velour_tracksuit_joggers||rebuild|joggers
bottom_pink_varsity_cargo_pants||rebuild|cargos
top_pink_varsity_jacket||rebuild|varsity
top_formal_blouse||rebuild|blouse
top_school_cardigan_top||rebuild|school
L
