# Tileable coily-hair textures (color + normal map) for Amy's afro.
#   python3 tools/curl_texture.py <out_dir>       -> afro_curls_color.png, afro_curls_normal.png
# Thousands of little spiral coils, layered, each with a dark body, a warm-brown rim and a
# thin highlight; the normal map comes from the same strokes so the coils catch light in 3D.
import sys, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

def make(out_dir, size=1024, seed=11, coils=2600):
    S = size * 2                      # draw at 2x, downsample for clean edges
    rng = np.random.default_rng(seed)
    col = Image.new('RGB', (S, S), (14, 8, 6))
    hgt = Image.new('L', (S, S), 0)
    dc, dh = ImageDraw.Draw(col), ImageDraw.Draw(hgt)

    def spiral(cx, cy):
        r_out = rng.uniform(26, 58)
        r_in = r_out * rng.uniform(0.15, 0.35)
        turns = rng.uniform(1.3, 2.4)
        a0 = rng.uniform(0, 2 * math.pi)
        rot = rng.uniform(0, 2 * math.pi)
        stretch = rng.uniform(1.0, 1.5)      # coils read a little springy/elongated
        steps = int(36 * turns)
        pts = []
        for i in range(steps + 1):
            t = i / steps
            a = a0 + t * turns * 2 * math.pi
            r = r_in + (r_out - r_in) * t
            x, y = math.cos(a) * r, math.sin(a) * r * stretch
            pts.append((cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot)))
        return pts, r_out

    for k in range(coils):
        cx, cy = rng.uniform(0, S), rng.uniform(0, S)
        pts, r = spiral(cx, cy)
        w = max(6, int(r * rng.uniform(0.30, 0.42)))
        tone = rng.uniform(0.0, 1.0)
        body = tuple(int(v) for v in np.array([24, 13, 9]) + tone * np.array([18, 10, 6]))
        rim = tuple(int(v) for v in np.array([44, 25, 15]) + tone * np.array([30, 16, 9]))
        hi = tuple(int(v) for v in np.array([92, 58, 36]) + tone * np.array([40, 24, 14]))
        lift = int(120 + 135 * (k / coils))          # later coils sit on top
        for ox in (-S, 0, S):                         # wrap so the tile repeats seamlessly
            for oy in (-S, 0, S):
                if not (-r * 2 < cx + ox < S + r * 2 and -r * 2 < cy + oy < S + r * 2): continue
                P = [(x + ox, y + oy) for x, y in pts]
                dc.line(P, fill=(8, 5, 4), width=w + 4, joint='curve')          # contact shadow
                dc.line(P, fill=body, width=w, joint='curve')
                dc.line([(x - w * 0.12, y - w * 0.12) for x, y in P], fill=rim, width=max(2, int(w * 0.55)), joint='curve')
                dc.line([(x - w * 0.2, y - w * 0.2) for x, y in P], fill=hi, width=max(1, int(w * 0.18)), joint='curve')
                dh.line(P, fill=max(0, lift - 90), width=w + 4, joint='curve')
                dh.line(P, fill=lift, width=w, joint='curve')
    col = col.filter(ImageFilter.GaussianBlur(0.8)).resize((size, size), Image.LANCZOS)
    h = np.asarray(hgt.filter(ImageFilter.GaussianBlur(3.2)).resize((size, size), Image.LANCZOS), dtype=np.float32) / 255.0
    # normal map (tangent space, OpenGL / glTF convention: +Y up)
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5
    k = 9.0
    n = np.dstack([-gx * k, gy * k, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    nrm = Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8), 'RGB')
    os.makedirs(out_dir, exist_ok=True)
    cp, np_ = os.path.join(out_dir, 'afro_curls_color.png'), os.path.join(out_dir, 'afro_curls_normal.png')
    col.save(cp); nrm.save(np_)
    return cp, np_

if __name__ == '__main__':
    print(make(sys.argv[1] if len(sys.argv) > 1 else '.'))
