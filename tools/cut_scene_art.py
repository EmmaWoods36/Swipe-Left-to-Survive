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
BG_POINTS = {'sabrina': {1: [(850, 1500)], 2: [(885, 1500)], 7: [(163, 1337)], 8: [(566, 130)]},   # 7: inside a bracelet; 8: between strands on top
             'min': {9: [(665, 158)]},   # white inside a loop of hair
             # Dec 13 green-flag sets: their baked checkerboard has more contrast than the Dec 11 art, so the
             # flat-pocket rule misses it. Each point is inside a pocket looked at on a contact sheet: the gap
             # between an arm and the body, between Xavier's raised hand and his neck, slivers in Christy's bob.
             'xavier': {1: [(846, 1072)], 2: [(327, 1052)], 3: [(807, 1082)], 4: [(856, 1204)], 6: [(860, 1144)], 7: [(836, 1051)], 8: [(438, 450), (817, 1061)], 10: [(442, 519), (846, 1084)]},
             'james': {7: [(741, 1187)], 9: [(793, 1060), (199, 1437)]},
             'andrew': {1: [(204, 694)], 2: [(295, 1064)], 5: [(850, 1061), (607, 52)], 6: [(305, 1435)], 7: [(281, 1444)]},
             'christy': {1: [(324, 402), (782, 356)], 2: [(782, 296), (798, 316), (798, 331), (789, 387), (369, 483)], 3: [(322, 414), (773, 283), (788, 302), (788, 320), (327, 346)], 4: [(417, 398), (846, 268), (426, 362)], 5: [(293, 383), (289, 457), (758, 293), (774, 330), (294, 426), (316, 482)], 6: [(314, 305), (502, 527), (769, 305), (782, 340), (344, 494), (770, 393), (308, 422)], 7: [(288, 433), (752, 270), (779, 395), (775, 411), (506, 517)], 8: [(306, 400), (344, 460), (768, 295), (780, 308), (776, 311), (773, 312), (772, 354)], 9: [(316, 421), (772, 300), (330, 336), (352, 480)], 10: [(736, 301), (260, 434), (720, 275), (273, 350), (266, 361)]},
             }

# (lightest channel, mean brightness) a spot between hair strands must reach to count as background.
# Christy's Dec 13 art: the checkerboard between the strands of her bob is greyer than the Dec 11 white.
HAIR_GAP = {'christy': (185, 205)}

def smear(img, known, sigma):
    """Average of the known pixels around each pixel (normalised blur): a colour estimate that
    never borrows from the unknown side."""
    k = known.astype(np.float32)
    w = cv2.GaussianBlur(k, (0, 0), sigma)
    v = cv2.GaussianBlur(img * k[..., None], (0, 0), sigma)
    return v / np.maximum(w, 1e-4)[..., None], w

def matte_edges(rgb, fg_mask, R=3):
    """Soft, clean outline (Amber, Dec 11: "the edges around her hand and arm look a bit jagged",
    and a pale rim). The art was drawn on white, so every pixel on the outline is a mix of the
    figure's colour and that white. Within R px either side of the hard outline, the figure's colour
    is taken from just inside, the background's from just outside, and each pixel gets the opacity
    that mix implies and the figure's colour. That keeps the artist's own anti-aliasing (and the
    fine hair strands), instead of a stair-stepped cut with white left on it.
    Where the figure itself is near-white (a cream top against white) the mix can't be told apart,
    so those stretches keep the hard outline, softened by a pixel."""
    O = rgb.astype(np.float32)
    hard = fg_mask.astype(np.uint8)
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * R + 1, 2 * R + 1))
    U = (cv2.dilate(hard, ker) > 0) & ~(cv2.erode(hard, ker) > 0)     # the uncertain strip
    K_fg = fg_mask & ~U
    K_bg = ~fg_mask & ~U
    F, wf = smear(O, K_fg, 2.5)
    F2, _ = smear(O, K_fg, 8); F = np.where((wf < .02)[..., None], F2, F)
    B, wb = smear(O, K_bg, 4)
    B2, _ = smear(O, K_bg, 14); B = np.where((wb < .02)[..., None], B2, B)
    B = np.where((B.min(2) < 200)[..., None], 250, B)                  # background is near-white
    d = F - B
    dd = (d * d).sum(2)
    a = np.clip(((O - B) * d).sum(2) / np.maximum(dd, 1), 0, 1)
    contrast = np.sqrt(dd) > 60                                        # figure clearly darker than white
    alpha = np.where(fg_mask, 1.0, 0.0).astype(np.float32)
    soft_hard = cv2.GaussianBlur(alpha, (3, 3), 0)
    use = U & contrast
    alpha = np.where(U & ~contrast, soft_hard, alpha)
    alpha = np.where(use, a, alpha)
    alpha[alpha < .04] = 0
    # colour: un-mixed where the pixel is mostly figure, the figure's own colour where it's faint
    un = B + (O - B) / np.maximum(a, .05)[..., None]
    s = np.clip((a - .35) / .4, 0, 1)[..., None]
    col = np.where(use[..., None], np.clip(un, 0, 255) * s + F * (1 - s), O)
    # light figure edges (cream top) still lose the white of the old background on their last pixel
    return np.clip(col, 0, 255).astype(np.uint8), np.clip(alpha * 255, 0, 255).astype(np.uint8)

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
    # white showing through gaps between hair strands near the outline (Amber, Dec 11: "there's
    # still a little white in Sabrina's hair"): small white spots with dark hair all round them,
    # within 40 px of the background. Eye whites sit further in; a white nail tip or a cream trim
    # has skin or fabric round it, not hair.
    near = cv2.dilate(bg.astype(np.uint8), np.ones((81, 81), np.uint8)).astype(bool)
    gap_min, gap_lum = HAIR_GAP.get(cid, (200, 236))
    spot = ((mx - mn < 25) & (mn > gap_min) & ~bg).astype(np.uint8)
    k3, lab3, st3, _ = cv2.connectedComponentsWithStats(spot, connectivity=8)
    for i in range(1, k3):
        if not 12 <= st3[i, 4] <= 3000: continue
        x, y, w, h = st3[i, :4]
        if not near[y:y + h, x:x + w].any(): continue
        m = lab3 == i
        if lum[m].mean() < gap_lum: continue
        ring = cv2.dilate(m.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool) & ~m & ~bg
        if ring.any() and np.median(lum[ring]) < 110:
            bg |= m; print(f'   hair gap at {(int(x), int(y))}: {st3[i, 4]} px')
    rgb, alpha = matte_edges(rgb, ~bg)
    Image.fromarray(np.dstack([rgb, alpha]), 'RGBA').save(os.path.join(out, f'{cid}_v2_{n:02d}.png'))
    print(f'{cid}_v2_{n:02d}.png  <-  {os.path.basename(f)}  bg {bg.mean():.2f}')
