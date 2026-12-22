# Joints for every moving hairstyle, with the options used. Run in a folder holding amy_head_bald.raw.glb and rig/<piece>.raw.glb (each piece as
# in commit 832bfde, before it had joints, unpacked): bash slts_hair_rig_all.sh [part of a name]
T=$(cd "$(dirname "$0")" && pwd); R=$T/../../..; P=$R/test/assets/3d/characters/amy/parts
go(){ f=$1; shift; echo "== $f"; python3 $T/slts_hair_rig.py rig/$f.raw.glb amy_head_bald.raw.glb rig/$f.out.glb "$@" && npx gltfpack -i rig/$f.out.glb -o $P/$f.glb -cc -kn -vtf -ke >/dev/null 2>&1; }
while read -r l; do [ -z "$1" ] || [[ "$l" == *"$1"* ]] || continue; [ -n "$l" ] && go $l; done <<'L'
amy_hair_026_half_up_locs locks root=.86 root_back=.91
amy_hair_027_loose_locs locks root=.87 root_back=.88
amy_hair_028_fulani_braids locks root=.86 root_back=.88
amy_hair_029_twist_out locks root=.875 long=.02 min=160 seg=.03
amy_hair_018_purple_twists rope root=.845 n=11 seg=.035
amy_hair_020_low_braid rope root=.80 n=4 seg=.035 skin0=.012 skin=.02
amy_hair_034_cornrows_ponytail rope root=.80 n=3 seg=.03 skin0=.012 skin=.02
amy_hair_016_ponytail loose root=.84 root_back=.95 n=8 skin0=.012 skin=.024 pull=1
amy_hair_019_half_up_waves loose root=.85 n=16
amy_hair_021_silk_press loose root=.85 n=16
amy_hair_022_loose_waves loose root=.85 n=16 seg=.035
amy_hair_023_straight_fringe loose root=.85 n=16
amy_hair_024_long_middle_part loose root=.85 n=18
amy_hair_025_down_waves_bangs loose root=.85 n=18
amy_hair_030_pink_curly_bob loose root=.85 n=14 seg=.03 crumb=500
L
