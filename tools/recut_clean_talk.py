# Re-cut older conversation portraits whose white-background originals are gone, so they get the same
# soft, clean outline as the Dec 11 sets (Amber, Dec 12: Christy, Andrew, Xavier and James).
#
#   python3 tools/recut_clean_talk.py christy andrew xavier james
#
# Input: assets/sprites/clean/talk/<id>.png, an earlier cut-out (RGBA) with white chunks left on it and
# stair-stepped edges. It is laid back onto white, which rebuilds the picture the artist drew (every
# edge pixel becomes the mix of figure and white it was), and the leftover white chunks simply become
# part of that white. Then the same steps as tools/cut_scene_art.py: background found, white gaps in
# hair removed, and every outline pixel given its real share of figure (matte_edges).
# The old file is kept in assets/sprites/clean/talk/previous_dec12/ the first time; the new one
# replaces it, and tools/build_talk_portraits.py <ids> rebuilds the portraits from it.
#
# A pixel that was fully solid in the old cut-out is never turned into background unless it is a
# small light chunk sitting on the outline: a white shirt sleeve or a cream cardigan that touches
# the edge stays, however light it is.
import os, sys, shutil
import numpy as np, cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets/sprites/clean/talk')
KEEP = os.path.join(SRC, 'previous_dec12')

_cut = open(os.path.join(ROOT, 'tools/cut_scene_art.py')).read()
_ns = {'np': np, 'cv2': cv2}
exec(_cut[_cut.index('def smear('):_cut.index('seen, files = set(), []')], _ns)
matte_edges = _ns['matte_edges']

WHITE = 250.0          # the white the art was drawn on

def despeckle(a):
    """Speckle noise baked into the solid art by an older clean-up (black, white and green dots by
    Xavier's glasses hinge and along James's sleeve): where many pixels close together each differ
    sharply from their neighbourhood, those pixels are filled back in from the ones around them.
    A lone sharp detail (an eye highlight, an earring) isn't dense enough to count."""
    rgb = np.ascontiguousarray(a[..., :3])
    med = cv2.medianBlur(rgb, 5)
    out = np.abs(rgb.astype(np.int16) - med.astype(np.int16)).max(2) > 70
    out &= a[..., 3] > 128
    dens = cv2.blur(out.astype(np.float32), (9, 9))
    zone = cv2.dilate((dens > .18).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
    fix = cv2.dilate((out & zone).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & (a[..., 3] > 0)
    if fix.any():
        bgr = np.ascontiguousarray(rgb[..., ::-1])
        rgb = cv2.inpaint(bgr, fix.astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)[..., ::-1]
        print(f'   speckles repaired: {int(fix.sum())} px')
    b = a.copy(); b[..., :3] = rgb
    return b

def recut(im):
    a = despeckle(np.array(im.convert('RGBA'))).astype(np.float32)
    al = a[..., 3] / 255
    O = a[..., :3] * al[..., None] + WHITE * (1 - al[..., None])          # back onto white
    mx, mn = O.max(2), O.min(2)
    lum = O @ np.float32([.3, .59, .11])
    light = (mx - mn < 26) & (mn > 196)
    solid = a[..., 3] >= 250
    # background: light pixels that weren't solid before, joined to what was already transparent
    cand = (light & ~solid) | (a[..., 3] < 8)
    k, lab = cv2.connectedComponents(cand.astype(np.uint8), connectivity=8)
    clear = np.unique(lab[(a[..., 3] < 8) & (lab > 0)])
    bg = np.isin(lab, clear) & (lab > 0)
    # white chunks left on the outline: small light pieces, even solid ones, touching the background
    for _ in range(2):
        k2, lab2, st2, _c = cv2.connectedComponentsWithStats((light & ~bg).astype(np.uint8), connectivity=8)
        near = cv2.dilate(bg.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
        add = np.zeros_like(bg)
        for i in range(1, k2):
            if st2[i, 4] > 600: continue                   # a sleeve or a top, not a chunk
            m = lab2 == i
            if (m & near).any() and lum[m].mean() > 232: add |= m
        if not add.any(): break
        bg |= add
    # white flecks caught between strands along the outline (Christy's hair, the edge of Xavier's
    # glasses): light pixels within 12 px of the background where the drawing around them is dark.
    # Light areas that are part of the drawing (a cream top, a white sleeve) have light all round.
    band = cv2.dilate(bg.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))).astype(bool) & ~bg
    known = ~light & ~bg
    kw = cv2.GaussianBlur(known.astype(np.float32), (0, 0), 4)
    around = cv2.GaussianBlur(lum * known, (0, 0), 4) / np.maximum(kw, 1e-4)
    fleck = band & light & (kw > .15) & (around < 140)
    bg |= fleck
    # white gaps between hair strands near the outline (same rule as cut_scene_art.py)
    nearer = cv2.dilate(bg.astype(np.uint8), np.ones((81, 81), np.uint8)).astype(bool)
    k3, lab3, st3, _c = cv2.connectedComponentsWithStats((light & ~bg).astype(np.uint8), connectivity=8)
    for i in range(1, k3):
        if not 12 <= st3[i, 4] <= 3000: continue
        x, y, w, h = st3[i, :4]
        if not nearer[y:y + h, x:x + w].any(): continue
        m = lab3 == i
        if lum[m].mean() < 236: continue
        ring = cv2.dilate(m.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool) & ~m & ~bg
        if ring.any() and np.median(lum[ring]) < 110: bg |= m
    rgb, alpha = matte_edges(np.clip(O, 0, 255).astype(np.uint8), ~bg)
    # never more opaque than the old cut-out where it was clearly background (alpha 0 there before)
    alpha = np.where(a[..., 3] < 8, np.minimum(alpha, 0), alpha).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, alpha]), 'RGBA')

if __name__ == '__main__':
    os.makedirs(KEEP, exist_ok=True)
    for cid in sys.argv[1:]:
        f = os.path.join(SRC, cid + '.png'); keep = os.path.join(KEEP, cid + '.png')
        if not os.path.exists(keep): shutil.copy2(f, keep)
        recut(Image.open(keep)).save(f)                  # always from the kept original
        print('re-cut', cid)
