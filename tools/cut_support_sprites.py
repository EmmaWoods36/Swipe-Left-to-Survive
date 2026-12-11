# Cut out the friends' support-summon poses (Dec 11 set from Amber): full-body casting poses
# with soft magic swirls, drawn on white / baked checkerboard.
#   python3 tools/cut_support_sprites.py <folder> <out folder> <name1,name2,...>
# Names are given in file-name order (after removing duplicates).
# The figure is cut out solid; the swirls and sparkles around it keep their colour but lose
# the white behind them (white-to-alpha), so the glow sits on any background.
import sys, os, glob, hashlib
import numpy as np, cv2
from PIL import Image

# reuse the checkerboard/speck cleaner from the portrait build (only its function definitions)
_b = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_talk_portraits.py')).read()
from scipy import ndimage
_ns = {'np': np, 'cv2': cv2, 'ndimage': ndimage, 'Image': Image}
exec(_b[_b.index('def clean('):_b.index('def trim(')], _ns)
_ns['DEFRINGE'] = {}
clean = _ns['clean']

src, out, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
os.makedirs(out, exist_ok=True)
seen, files = set(), []
for f in sorted(glob.glob(os.path.join(src, '**', '*.[pP][nN][gG]'), recursive=True)):
    h = hashlib.md5(open(f, 'rb').read()).hexdigest()
    if h not in seen: seen.add(h); files.append(f)
assert len(files) == len(names), (len(files), len(names))

for f, name in zip(files, names):
    rgb = np.array(Image.open(f).convert('RGB')); H, W = rgb.shape[:2]
    mx, mn = rgb.max(2).astype(int), rgb.min(2).astype(int)
    # the figure: darker or strongly coloured pixels, joined up, holes filled
    body = ((mn < 175) | ((mx - mn) > 90)).astype(np.uint8)
    body = cv2.morphologyEx(body, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    k, lab, stats, _ = cv2.connectedComponentsWithStats(body, connectivity=8)
    big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    fig = (lab == big).astype(np.uint8)
    ff = fig.copy(); m = np.zeros((H + 2, W + 2), np.uint8); cv2.floodFill(ff, m, (0, 0), 1)
    fig = (fig | (1 - ff)).astype(bool)                  # fill holes (white shirt inside the jacket)
    fig = cv2.erode(fig.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    # everything else: white-to-alpha (how much of the pixel is not white)
    a = 255 - mn
    a = np.clip((a - 10) * 255 / 245, 0, 255)
    a[((mx - mn) < 14) & (mn > 180)] = 0          # white and the grey squares of a baked checkerboard
    c = rgb.astype(np.float32)
    af = np.maximum(a, 1)[..., None] / 255
    unmixed = np.clip((c - 255 * (1 - af)) / af, 0, 255)
    alpha = np.where(fig, 255, a).astype(np.float32)
    col = np.where(fig[..., None], c, unmixed)
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
    im = Image.fromarray(np.dstack([col.astype(np.uint8), alpha.astype(np.uint8)]), 'RGBA')
    im = clean(im, name)    # baked checkerboard pockets the hole-fill made solid (between Malik's legs)
    im.save(os.path.join(out, name + '.png'))
    print(name, '<-', os.path.basename(f), 'figure', round(float(fig.mean()), 2))
