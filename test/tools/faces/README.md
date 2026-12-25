# Mia's face (Dec 24)
Amber: keep the shape of her face, bigger and cuter eyes, clean the rest, keep a nose. Approved "for now". Show her a picture before changing any face; the other 26 keep their original faces.

- `miat.py`: her face. Finds the pieces of her original face (`fcm.py`), lays a thin sheet over exactly that outline, and paints clean skin, eyes, brows, nose and lips on it. Writes `ch/mia.touch.glb`.
- then `../hair/slts_body_hair.py mia ch/mia.touch.glb model.glb` for the moving hair.
- `mia.py` is the earlier all-new face that was turned down; `miat.py` only uses its drawing helpers. `paintf.py`, `traces.py`, `artc.py`, `faces.py`, `fl.py` are helpers.

Work folder: `SLTS_WORK`, holding `ch/mia.raw.glb` (the original `assets/3d/characters/mia/model.glb` unpacked with `npx gltfpack -noq -kn -km -ke -si 1`), `ang.json` and `ras.so` (see `../hair/README.md`).
