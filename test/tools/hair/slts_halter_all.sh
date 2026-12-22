# New halter straps for the pieces that have one: bash slts_halter_all.sh <work folder>
T=$(cd "$(dirname "$0")" && pwd); R=$T/../../..; IN=$R/assets/3d/characters/amy/parts; OUT=$R/test/assets/3d/characters/amy/parts; cd "$1" || exit 1
un(){ npx gltfpack -i "$1" -o "$2" -noq -kn -km -ke -si 1 >/dev/null 2>&1; }
[ -f base.raw.glb ] || un $R/assets/3d/characters/amy/amy_dressup_v2.glb base.raw.glb
while read -r n o; do [ -z "$n" ] && continue; un $IN/amy3d_$n.glb h.raw.glb; echo "== $n"; python3 $T/slts_halter.py h.raw.glb base.raw.glb h.glb $o && npx gltfpack -i h.glb -o $OUT/amy3d_$n.glb -cc -kn -km -vtf -ke >/dev/null 2>&1; done <<'L'
top_red_draped_halter cut=.742 cz=-.007 sx=.050 sy=.752 sz=.010
top_red_shimmer_halter cut=.742 cz=-.007 sx=.050 sy=.752 sz=.010
dress_red_ruched cut=.742 all=1 sx=.066 sy=.733 sz=.040 lift=30 rough=.35 metal=.3 dark=.6
L
