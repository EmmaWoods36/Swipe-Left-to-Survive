# Every skirt as it was on Dec 21 (assets/3d/characters/amy/parts), touched up into test/assets: bash slts_skirts_all.sh <work folder> [name]
T=$(cd "$(dirname "$0")" && pwd); R=$T/../../..; IN=$R/assets/3d/characters/amy/parts; OUT=$R/test/assets/3d/characters/amy/parts; cd "$1" || exit 1
un(){ npx gltfpack -i "$1" -o "$2" -noq -kn -km -ke -si 1 >/dev/null 2>&1; }
[ -f base.raw.glb ] || un $R/assets/3d/characters/amy/amy_dressup_v2.glb base.raw.glb
while read -r n o; do [ -z "$n" ] && continue; [ -z "$2" ] || [[ $n == *$2* ]] || continue; un $IN/amy3d_bottom_$n.glb s.raw.glb; echo "== $n"; python3 $T/slts_skirts.py s.raw.glb base.raw.glb s.glb $o && npx gltfpack -i s.glb -o $OUT/amy3d_bottom_$n.glb -cc -kn -km -vtf -ke >/dev/null 2>&1; done <<'L'
knit_skirt paint=1 keep_gold=1 buttons=6 ribs=84
pink_pencil paint=1
pink_varsity_pleats_skirt paint=1 band=.030 shorts=.452
school_pleated_skirt paint=1 band=.018 shorts=.452
black_leather_harness_skirt shorts=.460
black_leather_jacket_skirt_shorts shorts=.455
red_tie_mini_skirt shorts=.474
red_shimmer_mini shorts=.474
L
