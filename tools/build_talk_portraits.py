# Build the dialogue portrait sets from art Amber already approved (no new art).
#   python3 tools/build_talk_portraits.py
# Reads (never changes):
#   assets/sprites/scenes/friends/<id>/*.png   friends' hip-up expression sets (Min, Chloe, Jade, Mia)
#   assets/sprites/scenes/npcs/<id>/*.png      Eli, Sabrina, Val
#   assets/sprites/clean/talk/<id>.png         one approved conversation image per villain/green flag
# Writes assets/portraits/talk/<id>/<name>.webp (trimmed, bottom-aligned on one canvas per character,
# so changing expression never makes anyone jump) and data/talkPortraitManifest.js.
# Amy, Goddess Amy and The Pattern already have expression sets (Shun's portrait pilot) and
# are kept as they are.
import os, json, glob
import numpy as np, cv2
from scipy import ndimage
from PIL import Image
import sys as _sys; _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clean_edges import clean_edges, touch_up_dark_edges, TOUCH_UP

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/portraits/talk')
MAXH = 900          # web size
TORSO = 1.0         # keep the whole approved image: the dialogue box covers the legs, and the game needs the
                    # torso below the waist so a taller person can stand higher than Amy without floating (Amber, Dec 11)

# mood -> scene numbers, picked by looking at each image (expression + body language)
SETS = {
  # v2 = the Dec 11 conversation sets from Amber (assets/sprites/scenes/<group>/<id>/v2/, cut out
  # by tools/cut_scene_art.py). The older scene numbers stay in the folder, unused.
  'min': ('friends', {
    'neutral': [5, 6, 7, 8, 9, 14, 15, 16], 'amused': [3, 12, 13], 'skeptical': [4, 11],
    'uncomfortable': [2, 10], 'determined': [1]}, 'v2'),
  'malik': ('friends', {
    'neutral': [4, 5], 'amused': [1, 3], 'skeptical': [7, 8], 'uncomfortable': [2, 6],
    'angry': [9], 'determined': [10]}, 'v2'),
  'chloe': ('friends', {
    'neutral': [3, 4, 5, 8, 24], 'amused': [1, 2, 7, 13, 14, 15, 20, 22, 23, 25], 'skeptical': [6, 12, 16],
    'uncomfortable': [11, 19, 26], 'angry': [9, 18], 'determined': [10, 17, 21]}),
  'jade': ('friends', {
    'neutral': [3, 6, 7, 17, 18, 19, 21], 'amused': [8, 11], 'skeptical': [1, 4, 5, 14, 15, 16, 20, 22],
    'uncomfortable': [13, 23, 25], 'angry': [2, 24], 'determined': [9, 10, 12, 26]}),
  'mia': ('friends', {
    'neutral': [2, 4, 6, 15, 20, 21, 25, 26, 30], 'amused': [7, 16, 17, 19, 22, 23, 27], 'skeptical': [1, 11, 24, 29],
    'uncomfortable': [3, 5, 8, 12, 13, 14, 18, 28], 'determined': [9, 10]}),
  'eli': ('npcs', {'neutral': [1, 3, 4], 'amused': [5], 'uncomfortable': [2]}, 'v2'),
  'sabrina': ('npcs', {'neutral': [2, 3, 4, 5], 'amused': [1, 8], 'skeptical': [6], 'uncomfortable': [7]}, 'v2'),
  'val': ('npcs', {'neutral': [1, 5, 7], 'amused': [2, 6], 'skeptical': [4], 'uncomfortable': [3]}, 'v2'),
  # Dec 13 conversation sets from Amber for the four green flags (ten poses each; before this each had
  # one image). Moods picked by looking at each face and gesture. No angry pose in any of the four.
  # Besides the six usual moods there are three that only a tagged line asks for (data/lineMoods.js), so a
  # wave, a startled face or a worried one never turns up on a line it doesn't fit:
  #   greeting (a wave), surprised, concerned. talkPortraits.js falls back from them to the usual moods.
  'xavier': ('green_flags', {'neutral': [1, 2, 3], 'amused': [4, 10], 'skeptical': [5],
    'uncomfortable': [6], 'determined': [7], 'surprised': [8], 'concerned': [9]}, 'v2'),
  'james': ('green_flags', {'neutral': [1, 2, 3, 4], 'amused': [5, 6], 'skeptical': [8],
    'uncomfortable': [7], 'surprised': [9], 'concerned': [10]}, 'v2'),
  'andrew': ('green_flags', {'neutral': [2, 3, 4], 'amused': [5, 6], 'skeptical': [8],
    'uncomfortable': [7], 'greeting': [1], 'surprised': [9], 'concerned': [10]}, 'v2'),
  'christy': ('green_flags', {'neutral': [1, 2, 3, 4, 10], 'amused': [5, 6], 'skeptical': [7],
    'uncomfortable': [8], 'determined': [9]}, 'v2'),
}
# one approved image each: shown as their neutral; other moods pending (need art)
# (Andrew, Xavier, James and Christy left this list on Dec 13: they have sets above now)
SINGLES = ['love_bomber', 'normal_fake', 'two_am', 'preference', 'coworker', 'house_date', 'demon', 'broke_dreamer',
           'millionaire', 'body_bag', 'dark_humor', 'old_young', 'lucien_reservation_mirage', 'roman_industry_mystery',
           'nico_boundary_pusher', 'blake_disruptor', 'julian_softboi_savior', 'ivy_mercer', 'simone_brooks', 'camila_reyes']
# per-character torso share when the default cuts in a bad place
# Where the clean/talk image is a different person from the approved character (art audit,
# Dec 11 2026), the approved headshot is the conversation art instead. These are already
# torso-up, so nothing is cut. The wrong talk images stay where they are, unused.
SOURCE_OVERRIDE = {
    'old_young': 'assets/characters/villains/victor_old_young_girl_headshot.png',      # talk image was a young dark-haired man
    'millionaire': 'assets/characters/villains/marquis_low_key_millionaire_headshot.png', # talk image had no shades/fur coat
    'broke_dreamer': 'assets/characters/villains/joey_broke_balladeer_headshot.png',   # talk image had no beanie/plaid
}
# per-character cut, if the whole image ever needs trimming (none now: framing is done in data/talkFraming.js)
TORSO_OVERRIDE = {}
# characters whose cutouts have a light halo (Shun's UAT: Christy's bob, James's shirt edge, Xavier's glasses/hand)
DEFRINGE = {}   # was Christy 3, James 2, Xavier 1 for their old single cut-outs; the Dec 13 sets are cut clean (tools/cut_scene_art.py)

def clean(im, cid):
    """Fix cutout faults in the built copy (sources stay untouched):
    - baked-in checkerboard (a fake-transparency pattern painted into the art, e.g. Val between arm and waist)
    - specks: tiny opaque islands off the body, and pinholes inside it
    - light fringe/halo on the outline (only for DEFRINGE characters)"""
    a = np.array(im).astype(np.int16); rgb, al = a[..., :3], a[..., 3]
    mx, mn = rgb.max(2), rgb.min(2)
    # checkerboard: very light neutral pixels in two near-identical tones laid out in regular squares
    # (Val's is ~246/252 - too subtle for a colour test alone, so the square pattern is what identifies it)
    neutral = (mx - mn < 12) & (mn > 228) & (al > 200)
    lab, n = ndimage.label(neutral, structure=np.ones((3, 3)))
    g = rgb[..., 1]
    for i in range(1, n + 1):
        m = lab == i; area = int(m.sum())
        if area < 150: continue
        ys, xs = np.nonzero(m); sub = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        hi = ndimage.median_filter((g[ys.min():ys.max() + 1, xs.min():xs.max() + 1] >= np.median(g[m])).astype(np.uint8), size=5) > 0
        runs = []
        for r in range(0, sub.shape[0], 3):
            row, h, L, prev, rr = sub[r], hi[r], 0, None, []
            for c in range(sub.shape[1]):
                if not row[c]:
                    if prev is not None and L: rr.append(L)
                    prev, L = None, 0; continue
                if h[c] == prev: L += 1
                else:
                    if prev is not None and L: rr.append(L)
                    prev, L = h[c], 1
            runs += rr[1:-1]          # runs cut by the region's own edge don't count
        if len(runs) >= 20:
            runs = np.array(runs); med = np.median(runs)
            if med >= 8 and (np.abs(runs - med) <= max(2, med * .2)).mean() >= .55:
                al[ndimage.binary_dilation(m, iterations=2) & (mx - mn < 30) & (mn > 200)] = 0
    # specks off the body
    solid = al > 20; lab, n = ndimage.label(solid, structure=np.ones((3, 3)))
    if n > 1:
        sizes = ndimage.sum(solid, lab, range(1, n + 1)); keep = sizes.max()
        for i, sz in enumerate(sizes, 1):
            if sz < min(600, keep * .002): al[lab == i] = 0
    # pinholes inside the body: small transparent pockets that don't reach the canvas edge
    holes = al < 128; lab, n = ndimage.label(holes)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    fill = np.zeros_like(holes)
    for i in range(1, n + 1):
        if i in edge: continue
        m = lab == i
        if m.sum() < 12: fill |= m   # specks only - bigger pockets can be real gaps (fingers, arm and waist)
    if fill.any():
        bgr = np.ascontiguousarray(rgb[..., ::-1].astype(np.uint8))
        rgb = cv2.inpaint(bgr, fill.astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)[..., ::-1].astype(np.int16)
        al[fill] = 255
    # edge repair (DEFRINGE characters): close pinholes along the outline and repaint dark leftover-background
    # specks in the outline band from their neighbours (James's shirt edge, Xavier's hand and glasses)
    if DEFRINGE.get(cid):
        solid = al > 128; closed = ndimage.binary_closing(solid, structure=np.ones((3, 3)), iterations=3)
        band = closed & ~ndimage.binary_erosion(closed, iterations=6)
        L = rgb.mean(2).astype(np.uint8); med = cv2.medianBlur(L, 5).astype(np.int16)
        speck = band & solid & (L < med * .55) & (med > 120)
        fix = (closed & ~solid) | speck
        if fix.any():
            bgr = np.ascontiguousarray(rgb[..., ::-1].astype(np.uint8))
            rgb = cv2.inpaint(bgr, fix.astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)[..., ::-1].astype(np.int16)
            al[closed & ~solid] = 255
        # see-through flecks inside the outline band: if the neighbourhood is solid, so is the pixel
        amed = cv2.medianBlur(np.clip(al, 0, 255).astype(np.uint8), 5).astype(np.int16)
        firm = band & (amed > 200) & (al < 230)
        if firm.any():
            bgr = np.ascontiguousarray(rgb[..., ::-1].astype(np.uint8))
            rgb = cv2.inpaint(bgr, (firm & (al < 120)).astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)[..., ::-1].astype(np.int16)
            al[firm] = 255
    # light fringe: peel outline pixels that are pale and grey
    for _ in range(DEFRINGE.get(cid, 0)):
        inside = al > 20; border = inside & ~ndimage.binary_erosion(inside)
        pale = (rgb.min(2) > 165) & (rgb.max(2) - rgb.min(2) < 45)
        al[border & pale] = 0
        al[border & ~pale] = (al[border & ~pale] * .75).astype(np.int16)
    out = np.dstack([rgb, al]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def trim(im):
    a = im.split()[3].point(lambda v: 255 if v > 10 else 0)
    return im.crop(a.getbbox())

def head_width(im):
    # width of the head: the alpha span ~6-10% of the way down from the top of the hair.
    # Only the run of pixels under the top of the hair counts: a raised hand beside the head (a wave,
    # a finger pointing up, a hand at the glasses) is a separate run and must not widen the head.
    a = np.array(im.split()[3]) > 40; H = a.shape[0]
    top = np.nonzero(a[:max(4, int(H * .02))].any(0))[0]
    cx = int(np.median(top)) if len(top) else a.shape[1] // 2
    ws = []
    for r in range(int(H * .06), int(H * .10)):
        row = a[r]
        if not row.any(): continue
        if not row[cx]: cx2 = int(np.nonzero(row)[0][np.argmin(np.abs(np.nonzero(row)[0] - cx))])
        else: cx2 = cx
        l = cx2
        while l > 0 and row[l - 1]: l -= 1
        r2 = cx2
        while r2 < len(row) - 1 and row[r2 + 1]: r2 += 1
        ws.append(r2 - l)
    return float(np.median(ws)) if ws else None

# Scales fixed by hand, per source pose, for sets whose outlines changed after their framing was
# approved. Sabrina (Dec 11): her outlines are soft now and keep faint strands above the bun, which
# moved the measure above enough to resize different poses; these are the scales she was approved at.
# Poses not listed under a pinned set keep their size.
SCALE_PIN = {'sabrina': {'04': 253 / 237, '05': 253 / 227, '08': 253 / 268},
             # the other Dec 11 sets, re-cut the same way on Dec 12: their approved scales (an empty
             # entry means no pose was resized)
             'min': {'01': 0.8645, '04': 0.926, '05': 1.1082, '08': 1.1192, '11': 0.9286, '14': 0.9013},
             'malik': {'01': 0.9088},
             'eli': {'01': 1.09, '03': 1.0936},
             'val': {},
             }

def same_scale(items, cid=None):
    # the art in one set comes on different canvases (Sabrina's: two sizes), which drew her
    # smaller in some poses; scale each so the head is the set's usual size
    pin = SCALE_PIN.get(cid)
    ws = [head_width(i) for _, i in items]; ref = float(np.median([w for w in ws if w]))
    out = []
    for (name, im), w in zip(items, ws):
        k = (pin.get(name[-2:], 1) if pin is not None else (ref / w if w else 1))
        if abs(k - 1) > .06: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        out.append((name, im))
    return out

# hand-checked leftover checkerboard that isn't flat enough for the rule below, as (x, y) points in
# the finished portrait: the light component under each point is removed
POCKET_POINTS = {'body_bag': {'neutral': [(390, 450)]},
    # Val: background between her hair and neck, between hair ends, and under her arm (Dec 11 touch-up)
    'val': {'amused_02': [(274, 304), (260, 317), (272, 294), (276, 302), (271, 308), (262, 318)],
            'neutral_05': [(278, 304), (277, 294), (279, 302)],
            'skeptical_04': [(291, 305), (294, 315), (279, 331), (293, 307), (280, 333)],
            'amused_06': [(285, 307), (289, 306), (282, 321), (175, 590), (213, 608)],
            'neutral_07': [(306, 326), (303, 335), (293, 342), (307, 324), (304, 338), (294, 345)],
            'uncomfortable_03': [(307, 330), (293, 339), (473, 591), (307, 322), (305, 330), (294, 343)]}}
    # (Dec 12: the second point list per pose is the thin slivers left between her hair and neck after the re-cut)

def drop_flat_pockets(c, cid=None, name=None):
    """Flat white / light checker left inside the figure (through a cup handle, between an arm and
    the coat) is old background: shaded whites in the drawing are never this flat."""
    a = np.array(c); rgb = a[..., :3].astype(np.float32); mx, mn = rgb.max(2), rgb.min(2)
    w = ((a[..., 3] > 128) & (mn > 200) & (mx - mn < 14)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(w, connectivity=8)
    lum = rgb @ np.float32([.3, .59, .11]); kill = np.zeros(w.shape, bool)
    for i in range(1, n):
        if st[i, 4] < 150: continue
        m = lab == i; L = lum[m]
        if L.mean() > 236 and L.std() < 7: kill |= m
    pts = POCKET_POINTS.get(cid, {}).get(name, [])
    if pts:
        loose = ((a[..., 3] > 100) & (mn > 175) & (mx - mn < 35)).astype(np.uint8)
        _, lab3 = cv2.connectedComponents(loose, connectivity=8)
        for x, y in pts:
            if lab3[y, x]: kill |= lab3 == lab3[y, x]
    if not kill.any(): return c
    kill = cv2.dilate(kill.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    # soft edge: the new outline gets a 1 px feather instead of a stair-stepped cut
    soft = cv2.GaussianBlur(kill.astype(np.float32), (5, 5), 1.0)
    a[..., 3] = np.where(kill, 0, a[..., 3] * (1 - soft)).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')

def write_set(cid, items):
    """items: list of (name, RGBA image already cropped). Bottom-align on one canvas, save webp."""
    W = max(i.width for _, i in items); H = max(i.height for _, i in items)
    pad = 12
    os.makedirs(os.path.join(OUT, cid), exist_ok=True)
    k = min(1.0, MAXH / (H + pad))
    files = {}
    for name, im in items:
        c = Image.new('RGBA', (W + 2 * pad, H + pad), (0, 0, 0, 0))
        c.paste(im, ((W + 2 * pad - im.width) // 2, H + pad - im.height))
        if k < 1: c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
        c = clean_edges(drop_flat_pockets(c, cid, name))    # no white pockets, no light rim around the outline (tools/clean_edges.py)
        if cid in TOUCH_UP: c = touch_up_dark_edges(c, *TOUCH_UP[cid])   # dark hair that still showed a pale edge
        p = os.path.join(OUT, cid, name + '.webp'); c.save(p, 'WEBP', quality=86, method=6)
        files[name] = os.path.relpath(p, ROOT)
    return files

import sys, re as _re
# python3 tools/build_talk_portraits.py old_young millionaire  -> rebuild only those, keep the rest of the manifest
ONLY = set(sys.argv[1:])
manifest = {}
if ONLY:
    _old = open(os.path.join(ROOT, 'data/talkPortraitManifest.js')).read()
    manifest = json.loads(_old[_old.index('{'):_old.rindex('}') + 1])
for cid, (group, moods, *ver) in SETS.items():
    if ONLY and cid not in ONLY: continue
    v2 = ver and ver[0] == 'v2'
    src = os.path.join(ROOT, f'assets/sprites/scenes/{group}/{cid}' + ('/v2' if v2 else ''))
    items, mood_files = [], {}
    for mood, nums in moods.items():
        for n in nums:
            f = os.path.join(src, f'{cid}_v2_{n:02d}.png' if v2 else f'{cid}_scene_{n:02d}.png')
            items.append((f'{mood}_{n:02d}', trim(clean(Image.open(f).convert('RGBA'), cid))))
    if v2: items = same_scale(items, cid)
    files = write_set(cid, items)
    for mood, nums in moods.items():
        mood_files[mood] = [files[f'{mood}_{n:02d}'] for n in nums]
    manifest[cid] = {'source': os.path.relpath(src, ROOT) + '/', 'moods': mood_files}

for cid in SINGLES:
    if ONLY and cid not in ONLY: continue
    rel = SOURCE_OVERRIDE.get(cid, f'assets/sprites/clean/talk/{cid}.png')
    f = os.path.join(ROOT, rel)
    im = trim(clean(Image.open(f).convert('RGBA'), cid))
    keep = 1.0 if cid in SOURCE_OVERRIDE else TORSO_OVERRIDE.get(cid, TORSO)
    im = im.crop((0, 0, im.width, round(im.height * keep)))
    im = trim(im)   # arms/props below the cut no longer widen it
    files = write_set(cid, [('neutral', im)])
    manifest[cid] = {'source': rel, 'moods': {'neutral': [files['neutral']]}, 'pending': ['amused', 'skeptical', 'uncomfortable', 'angry', 'determined']}

js = ('// Generated by tools/build_talk_portraits.py from Amber\'s approved art. Do not edit by hand.\n'
      '// moods: which portrait files show for each mood; pending: moods with no art yet (neutral shows).\n'
      'export const TALK_PORTRAIT_MANIFEST = ' + json.dumps(manifest, indent=1) + ';\n')
open(os.path.join(ROOT, 'data/talkPortraitManifest.js'), 'w').write(js)
print('built', len(manifest), 'characters')
