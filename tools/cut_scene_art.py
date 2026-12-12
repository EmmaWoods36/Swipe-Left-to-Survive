# Cut out new conversation art that arrived on a white or baked-checkerboard background.
#   python3 tools/cut_scene_art.py <folder of PNGs> <group> <id>
# Writes assets/sprites/scenes/<group>/<id>/v2/<id>_v2_NN.png (RGBA), numbered in file-name
# order after removing exact duplicates (ZIPs from the phone often carry "name 2.PNG" copies).
# The originals are never changed. tools/build_talk_portraits.py then trims, cleans and sizes them.
#
# Background = light, nearly grey pixels connected to the top, left or right edge. The bottom edge
# is never used as a seed: these are waist-up crops, so a white shirt or hoodie touches the bottom
# and must not be mistaken for background. Enclosed pockets of flat white or checkerboard (between
# an arm and the body, between fingers) are background too: drawn whites (a shirt, eye whites) are
# shaded, the leftover background is flat.
import sys, os, glob, hashlib
import numpy as np, cv2
from PIL import Image

src, group, cid = sys.argv[1:4]
# optional 4th argument: how far (px) from the outside a white pocket may sit and still count as
# background. 7 by default; Val's ponytail has white showing between strands further in (Shun's
# UAT, Dec 11: "white remnants around her hair against the darker Restaurant backdrop"), so 45.
REACH = int(sys.argv[4]) if len(sys.argv) > 4 else 7
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(ROOT, f'assets/sprites/scenes/{group}/{cid}/v2')
os.makedirs(out, exist_ok=True)

# (x, y) points, in source pixels, inside leftover background that the automatic pass can't reach
BG_POINTS = {'sabrina': {1: [(850, 1500)], 2: [(885, 1500)]},
             'min': {9: [(665, 158)]}}   # white inside a loop of hair

seen, files = set(), []
for f in sorted(glob.glob(os.path.join(src, '**', '*.[pP][nN][gG]'), recursive=True)):
    h = hashlib.md5(open(f, 'rb').read()).hexdigest()
    if h in seen: continue
    seen.add(h); files.append(f)

for n, f in enumerate(files, 1):
    rgb = np.array(Image.open(f).convert('RGB'))
    mx, mn = rgb.max(2).astype(int), rgb.min(2).astype(int)
    cand = ((mx - mn < (30 if REACH > 7 else 22)) & (mn > (182 if REACH > 7 else 190))).astype(np.uint8)
    k, lab = cv2.connectedComponents(cand, connectivity=8)
    seeds = set(np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1]]))) - {0}
    # hand-checked background pockets that touch only the bottom edge (a white wedge between
    # Sabrina's skirt and arm, Dec 11). Not automatic: Min's white T-shirt looks the same to a rule.
    for x, y in BG_POINTS.get(cid, {}).get(n, []):
        if lab[y, x]: seeds.add(int(lab[y, x]))
    bg = np.isin(lab, list(seeds))
    # white pockets that sit right against the outline (background showing between hair strands
    # or between an arm and the body) are background too; eye whites and teeth never touch it
    stats = np.bincount(lab.ravel())
    for _ in range(3):
        near = cv2.dilate(bg.astype(np.uint8), np.ones((REACH, REACH), np.uint8)).astype(bool)
        touch = set(np.unique(lab[near & ~bg & (lab > 0)])) - seeds
        add = [i for i in touch if stats[i] < 20000]
        if not add: break
        seeds |= set(add); bg = np.isin(lab, list(seeds))
    # enclosed pockets of flat white / light checker, however far in (Amber, Dec 11: white wedges
    # between Eli's and Val's arms and bodies). Shaded whites (Min's T-shirt) are far less flat.
    # (judged on strict white so a pocket that touches pale skin or a pale sleeve still counts)
    lum = rgb.astype(np.float32) @ np.float32([.3, .59, .11])
    strict = ((mx - mn < 14) & (mn > 200) & ~bg).astype(np.uint8)
    k2, lab2, st2, _ = cv2.connectedComponentsWithStats(strict, connectivity=8)
    pockets = np.zeros_like(bg)
    for i in range(1, k2):
        if st2[i, 4] < 150: continue
        m = lab2 == i; L = lum[m]
        if L.mean() > 236 and L.std() < 7:
            pockets |= m; print(f'   pocket at {tuple(st2[i, :2])}: {st2[i, 4]} px')
    bg = bg | pockets
    # take one more pixel off the outline (it carries the white of the old background), then soften
    bg = cv2.dilate(bg.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1).astype(bool)
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    # Un-mix the white from the outline (hair strands drawn over white leave a pale halo):
    # in a 5px band, take the true colour from just inside the figure and work out how much of
    # each pixel was white, then set its colour to the figure's and its opacity to the rest.
    solid = alpha > 0
    band = solid & ~cv2.erode(solid.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=5).astype(bool)
    bgr = np.ascontiguousarray(rgb[..., ::-1])
    fg = cv2.inpaint(bgr, band.astype(np.uint8) * 255, 4, cv2.INPAINT_TELEA)[..., ::-1].astype(np.float32)
    obs = rgb.astype(np.float32)
    denom = np.maximum(255 - fg, 1)
    a_est = np.clip(((255 - obs) / denom).mean(2), 0, 1)
    usable = band & (fg.max(2) < 215)          # can't un-mix white from a white shirt
    alpha = alpha.astype(np.float32)
    alpha[usable] = np.minimum(alpha[usable], a_est[usable] * 255)
    rgb = rgb.copy(); rgb[usable] = np.clip(fg[usable], 0, 255).astype(np.uint8)
    alpha = cv2.GaussianBlur(alpha.astype(np.uint8), (3, 3), 0)
    Image.fromarray(np.dstack([rgb, alpha]), 'RGBA').save(os.path.join(out, f'{cid}_v2_{n:02d}.png'))
    print(f'{cid}_v2_{n:02d}.png  <-  {os.path.basename(f)}  bg {bg.mean():.2f}')
