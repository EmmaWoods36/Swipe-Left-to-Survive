Faces (Dec 26). clean.py is the kit; people.py has one recipe per person (ethan.py, reggie.py, miap.py + miachin.py are their own).
toon() in clean.py draws the big animated eyes, copied from the eye cut-ins.
Order: people.py (Mia: miap.py, miachin.py, miajaw.py) -> keys.sh (moving hair -> expr.py shape keys -> slim.py 3072 -> gltfpack).
expr.py: shape keys Happy, Excited, Hurt, Defeated, Shocked, Triumphant (Neutral is the face at rest). marks.json holds where each person's eyes, brows and mouth are.
Which move shows which face: KEY_FACE and KEY_MIX in js/battle/models3d.js.
