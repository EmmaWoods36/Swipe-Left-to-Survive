#!/bin/sh
# Tripo garment export (FBX, ~5M faces) -> phone-sized GLB (~60k triangles) with its texture, without Blender
# (Blender needs ~5.5 GB to import one of these). Then fit it with tools/fit_amy_garment.py.
#   sh tools/garment_from_tripo.sh <tripo.fbx> <out.glb> [ratio]     ratio defaults to 0.012 (ruffly pieces: 0.025)
set -e
python3 "$(dirname "$0")/fbx2glb.py" "$1" /tmp/_garment_raw.glb
npx --yes gltfpack -i /tmp/_garment_raw.glb -o "$2" -si "${3:-0.012}" -sv -noq
rm -f /tmp/_garment_raw.glb
