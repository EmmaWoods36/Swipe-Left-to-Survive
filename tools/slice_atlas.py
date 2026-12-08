# Slice a 4x3 rendered-sprite atlas into 12 pose images on identical canvases.
# Pixels are assigned to a cell by connected component (so a kick or an effect that
# crosses a cell line stays with its own pose). Originals are never modified.
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
POSES = ['idle_front','stance','side','back','punch','kick','guard','dodge','hit','defeat','victory','special']
src, outdir, cid = sys.argv[1:4]
im = Image.open(src).convert('RGBA'); a = np.array(im); H, W = a.shape[:2]
cw, ch = W / 4, H / 3
mask = a[..., 3] > 8
lab, n = ndi.label(mask, structure=np.ones((3, 3)))
objs = ndi.find_objects(lab); sizes = ndi.sum(mask, lab, range(1, n + 1))
cy, cx = zip(*ndi.center_of_mass(mask, lab, range(1, n + 1))) if n else ([], [])
cells = {i: [] for i in range(12)}
for k in range(n):
    if sizes[k] < 6: continue
    c = min(3, int(cx[k] // cw)); r = min(2, int(cy[k] // ch))
    cells[r * 4 + c].append(k + 1)
PAD = 70
CW, CH = int(cw + 2 * PAD), int(ch + 2 * PAD)
report = {}
for i in range(12):
    r, c = divmod(i, 4)
    x0, y0 = int(c * cw) - PAD, int(r * ch) - PAD
    keep = np.isin(lab, cells[i])
    out = np.zeros((CH, CW, 4), np.uint8)
    sx0, sy0 = max(0, x0), max(0, y0); sx1, sy1 = min(W, x0 + CW), min(H, y0 + CH)
    sub = a[sy0:sy1, sx0:sx1].copy(); sub[~keep[sy0:sy1, sx0:sx1]] = 0
    out[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = sub
    ys, xs = np.where(out[..., 3] > 8)
    touches = bool(len(xs) and (xs.min() == 0 or ys.min() == 0 or xs.max() == CW - 1 or ys.max() == CH - 1))
    report[POSES[i]] = {'components': len(cells[i]), 'bbox': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None, 'clipped': touches}
    Image.fromarray(out).save(f'{outdir}/{POSES[i]}.webp', 'WEBP', quality=92, method=6)
print(json.dumps({'id': cid, 'canvas': [CW, CH], 'poses': report}))
