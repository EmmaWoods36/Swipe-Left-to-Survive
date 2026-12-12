# Clean the outline of conversation portraits: the thin light rim left from the white (or grey
# checkerboard) background the art was drawn on, which makes a character look like a paper cut-out
# laid on the backdrop (Amber, Dec 11: "white around the edges of her hair ... like you just threw
# paper on top of the background").
#
#   python3 tools/clean_edges.py amy goddess_amy pattern   # clean these sets in place
#   (build_talk_portraits.py runs the same clean on every portrait it builds, so only the pilot
#   sets that the build doesn't make, and files from elsewhere, need this by hand. Run it once:
#   a second run finds little left, but there's no reason to.)
#
# For each pixel near the outline, the true colour is taken from just inside the drawing; whatever
# part of the pixel is lighter than that, towards white, is treated as leftover background: it is
# taken out of the opacity, and the colour set back to the drawing's. Light details that belong to
# the drawing (a cream collar, a highlight) match the colour just inside them and are left alone.
import os, sys, glob, shutil
import numpy as np, cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TALK = os.path.join(ROOT, 'assets/portraits/talk')
BAND = 8          # px from the outline that are checked (curly hair traps white deeper in)

def clean_edges(im):
    a = np.array(im.convert('RGBA'))
    rgb = a[..., :3].astype(np.float32); al = a[..., 3].astype(np.float32)
    inside = (al > 8).astype(np.uint8)
    dist = cv2.distanceTransform(inside, cv2.DIST_L2, 3)
    band = (inside > 0) & (dist <= BAND)
    if not band.any(): return im
    bgr = np.ascontiguousarray(a[..., 2::-1])
    # only the drawing's interior is trusted: the band and the transparent area (whose hidden colour
    # is often white) are both filled in from it
    unknown = (band | (inside == 0)).astype(np.uint8) * 255
    fg = cv2.inpaint(bgr, unknown, 6, cv2.INPAINT_TELEA)[..., ::-1].astype(np.float32)
    lum = lambda c: c[..., 0] * .3 + c[..., 1] * .59 + c[..., 2] * .11
    lighter = lum(rgb) - lum(fg)
    sat = rgb.max(2) - rgb.min(2)
    # share of white in each pixel: (observed - true) / (white - true), per channel, averaged
    t = np.clip((rgb - fg) / np.maximum(255 - fg, 8), 0, 1).mean(2)
    # leftover background is grey-white; a drawn highlight carries the colour of what it lights
    grey = sat < 18 + .08 * rgb.max(2)
    near = band & (dist <= 2.5)
    t = np.where((near & (lighter > 10)) | (band & grey & (lighter > 25)), t, 0)
    t = np.where(band & (dist <= 1.5) & (lighter > 28), 1.0, t)      # outermost: clearly lighter = background
    # in the outer 2-3 px the white is taken out of the opacity; deeper in, the pixel is solid
    # drawing, so it only gets the drawing's colour back
    al2 = np.where(near, al * (1 - t), al)
    col = np.where((t > .12)[..., None], fg + (rgb - fg) * (1 - np.clip(t * 1.6, 0, 1))[..., None], rgb)
    out = np.dstack([np.clip(col, 0, 255), np.clip(al2, 0, 255)]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def touch_up_dark_edges(im, depth=6, tol=0):
    """A second, targeted pass for dark hair (Shun's UAT, Dec 11: a thin pale edge was still on
    Amy's outer curls and on a few strands of Val's ponytail against the dark spa and restaurant).
    Only where the drawing just inside is dark (hair, a black shirt): within `depth` px of the outline,
    whatever a pixel has that is lighter than the drawing behind it is pulled back down to it, fully
    in the outer 3 px and less further in. Opacity isn't touched, and light areas (skin, a cream
    collar) are skipped, so this is safe only for the sets it's asked for."""
    a = np.array(im.convert('RGBA'))
    rgb = a[..., :3].astype(np.float32); al = a[..., 3]
    inside = (al > 4).astype(np.uint8)
    dist = cv2.distanceTransform(inside, cv2.DIST_L2, 3)
    band = (inside > 0) & (dist <= depth)
    if not band.any(): return im
    unknown = (band | (inside == 0)).astype(np.uint8) * 255
    fg = cv2.inpaint(np.ascontiguousarray(a[..., 2::-1]), unknown, 8, cv2.INPAINT_TELEA)[..., ::-1].astype(np.float32)
    lum = lambda c: c[..., 0] * .3 + c[..., 1] * .59 + c[..., 2] * .11
    dark = lum(fg) < 110
    k = np.clip((depth + 1 - dist) / (depth * .55), .55, 1)    # 1 in the outer ~half, ~.55 at depth
    k = np.where(band & dark, k, 0)[..., None]
    col = rgb - np.maximum(rgb - fg - tol, 0) * k              # tol: texture this much lighter stays
    out = a.copy(); out[..., :3] = np.clip(col, 0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

# sets that get the targeted pass too (the build applies it to the ones it makes; amy is a pilot set)
TOUCH_UP = {'amy': (11, 6), 'val': (6, 4), 'christy': (12, 4), 'xavier': (7, 4)}      # id: (depth px, tolerance)

if __name__ == '__main__' and sys.argv[1:2] == ['--touch-up']:
    # python3 tools/clean_edges.py --touch-up amy   (in place; first copy kept in previous_touchup/<id>/)
    for cid in sys.argv[2:]:
        keep = os.path.join(TALK, 'previous_touchup', cid)
        for f in sorted(glob.glob(os.path.join(TALK, cid, '*.webp'))):
            if not os.path.exists(os.path.join(keep, os.path.basename(f))):
                os.makedirs(keep, exist_ok=True); shutil.copy2(f, keep)
            src = os.path.join(keep, os.path.basename(f))        # always from the pre-touch-up copy
            touch_up_dark_edges(Image.open(src), *TOUCH_UP.get(cid, (6, 4))).save(f, 'WEBP', quality=90, method=6)
        print('touched up', cid)
    sys.exit()

if __name__ == '__main__':
    # Cleans the current files in place, so a set rebuilt by build_talk_portraits.py (which already
    # cleans) isn't reverted. The first copy of each file goes to previous_edges/<id>/ beforehand.
    ids = sys.argv[1:] or sorted(d for d in os.listdir(TALK) if os.path.isdir(os.path.join(TALK, d)) and not d.startswith('previous'))
    for cid in ids:
        files = sorted(glob.glob(os.path.join(TALK, cid, '*.webp')))
        if not files: continue
        keep = os.path.join(TALK, 'previous_edges', cid)
        for f in files:
            if not os.path.exists(os.path.join(keep, os.path.basename(f))):
                os.makedirs(keep, exist_ok=True); shutil.copy2(f, keep)
            clean_edges(Image.open(f)).save(f, 'WEBP', quality=90, method=6)
        print(cid, len(files))
