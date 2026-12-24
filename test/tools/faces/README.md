# Faces and moving hair (Dec 24)
Amber: the 3D faces should match their conversation art, and the long-haired women's hair should move when they fight. (Not Amy, the Pattern or the Algorithm.)

- The eyes and brows are the characters' own, taken from the cut-in strips in `assets/cutins/eyes`. `slts_face_traces.py` holds the outline of each eye, iris and brow, and where they sit on the model.
- `slts_face_paint.py` draws a face flat: clean skin, skin tone nearer the art (`TONE`), eyes, brows, and a new mouth for Mia, Min and Andrew.
- `slts_face_wrap.py <id>` puts it back on the model as `<Name>_Face`: a smooth surface round the eyes in place of the broken one. Writes `ch/<id>.face.glb` (unpacked) and `nf/<id>.glb`.
- `slts_body_hair.py <id> <in.face.glb> <out.glb>` gives hair that is part of the body its own joints (Jade, Chloe, Mia, Ivy, Camila, Christy) and lines the holes it used to cover. The game moves it with `js/battle/hairLocks.js`, switched on by `hairLocks` in `data/characterModels.js`.

To run: work folder in `SLTS_FACE_WORK` with `ch/<id>.raw.glb` (the ORIGINAL `assets/3d/characters/<id>/model.glb` unpacked with `npx gltfpack -noq -kn -km -ke -si 1`), `ang.json`, `cut.json`, and `ras.so` (`gcc -O3 -ffast-math -shared -fPIC ras.c -lm`).
Goddess Amy's afro stays still on purpose.
