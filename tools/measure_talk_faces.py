# Measure where the face is in every dialogue portrait, so the game can draw everyone at Amy's
# scale and at a natural height next to her (data/talkFraming.js uses the result).
#   python3 tools/measure_talk_faces.py
# Reads assets/portraits/talk/<id>/*.webp (never changes them), writes data/talkFaces.js.
#
# How: the eye line and chin of each character's neutral portrait were measured by hand (REF below,
# in pixels of that file). Every other expression of the same character is found by matching that
# face (scaled 0.6x to 1.55x) in the image, so a portrait that was drawn further away or closer
# still gets its own numbers. Each result was checked by eye on a contact sheet (Dec 11 2026).
# NO_FACE: scene images in a set that show no face (back of the hair, an arm, a torso close-up).
# They can't be fitted to Amy's scale, so the portrait build leaves them out of conversations.
import os, glob, json
import numpy as np, cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TALK = os.path.join(ROOT, 'assets/portraits/talk')

# id: (reference file, eye line y, chin y, face centre x)  -- hand-measured, pixels of the reference file
REF = {
    'amy':     ('neutral.webp',    276, 364, 267),
    'malik':   ('neutral_04.webp', 152, 248, 230),   # Dec 11 set
    'james':   ('neutral_02.webp', 302, 412, 264),   # Dec 13 set (was neutral.webp 126, 207)
    'xavier':  ('neutral_01.webp', 180, 274, 340),   # Dec 13 set (was neutral.webp 140, 213)
    'christy': ('neutral_01.webp', 178, 268, 350),   # Dec 13 set (was neutral.webp 139, 211)
    'andrew':  ('neutral_02.webp', 229, 327, 393),   # Dec 13 set (was neutral.webp 125, 219)
    'val':     ('neutral_01.webp', 218, 299, 400),   # Dec 11 set
    'sabrina': ('neutral_02.webp', 212, 300, 370),   # Dec 11 set
    'eli':     ('neutral_01.webp', 172, 270, 330),   # Dec 11 set
    'min':     ('neutral_06.webp', 258, 350, 255),   # Dec 11 set
    'chloe':   ('neutral_03.webp', 315, 405, 302),
    'jade':    ('neutral_03.webp', 221, 305, 355),
    'mia':     ('neutral_02.webp', 287, 368, 311),
}
NO_FACE = {
    'chloe': ['amused_01', 'amused_14', 'neutral_04', 'uncomfortable_26'],
    'jade': ['uncomfortable_25'],
}

# Sets that the portrait build brings to one head size (Dec 11 v2 sets): the face sits the same
# distance below the top of the hair in every pose, which is steadier than template matching
# when the head turns or tilts.
BY_HAIRLINE = {'malik', 'min', 'sabrina', 'eli', 'val', 'xavier', 'james', 'andrew', 'christy'}

def hair_top(path):
    a = np.array(Image.open(path).convert('RGBA'))[..., 3] > 40
    rows = np.where(a.any(1))[0]
    return int(rows[0]) if len(rows) else 0

def gray(path):
    a = np.array(Image.open(path).convert('RGBA')).astype(np.float32)
    al = a[..., 3:4] / 255
    rgb = a[..., :3] * al + 128 * (1 - al)
    return cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2GRAY)

# The four green flags keep their old single portrait (neutral.webp) in the folder, unused, next to
# the Dec 13 set. Only the portraits the build lists for them are measured.
_m = open(os.path.join(ROOT, 'data/talkPortraitManifest.js')).read()
MANIFEST = json.loads(_m[_m.index('{'):_m.rindex('}') + 1])
LISTED_ONLY = {'xavier', 'james', 'andrew', 'christy'}
def listed(cid):
    return {os.path.basename(f)[:-5] for fs in MANIFEST[cid]['moods'].values() for f in fs}

out = {}
for cid, (ref, eye, chin, cx) in REF.items():
    d = os.path.join(TALK, cid)
    g = gray(os.path.join(d, ref))
    ec = chin - eye
    if cx is None:   # centre of the drawing across the face rows
        a = np.array(Image.open(os.path.join(d, ref)).convert('RGBA'))[eye:chin, :, 3]
        cols = np.where(a.max(0) > 40)[0]; cx = (cols[0] + cols[-1]) / 2
    t0, t1 = int(eye - 0.9 * ec), int(chin + 0.05 * ec)
    l0, l1 = int(cx - 0.8 * ec), int(cx + 0.8 * ec)
    T = g[max(0, t0):t1, max(0, l0):l1]
    files = {}
    for f in sorted(glob.glob(os.path.join(d, '*.webp'))):
        name = os.path.basename(f)[:-5]
        if name in NO_FACE.get(cid, []): continue
        if cid in LISTED_ONLY and name not in listed(cid): continue
        H = Image.open(f).height
        if os.path.basename(f) == ref:
            files[name] = [round(eye / H, 4), round(chin / H, 4)]; continue
        if cid in BY_HAIRLINE:
            top0 = hair_top(os.path.join(d, ref)); Hr = Image.open(os.path.join(d, ref)).height
            k = H / Hr; e2 = hair_top(f) + (eye - top0) * k
            files[name] = [round(e2 / H, 4), round((e2 + ec * k) / H, 4)]; continue
        G = gray(f)[:int(H * .6)]; best = (-1, 1, (0, 0))   # faces are in the top part of every portrait
        for s in np.arange(0.6, 1.55, 0.025):
            Ts = cv2.resize(T, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
            if Ts.shape[0] >= G.shape[0] or Ts.shape[1] >= G.shape[1]: continue
            _, v, _, p = cv2.minMaxLoc(cv2.matchTemplate(G, Ts, cv2.TM_CCOEFF_NORMED))
            if v > best[0]: best = (v, s, p)
        v, s, p = best
        e2 = p[1] + (eye - max(0, t0)) * s
        files[name] = [round(e2 / H, 4), round((e2 + ec * s) / H, 4)]
    out[cid] = files
    print(cid, len(files), 'portraits')

# Eye line and chin delivered WITH the art, not measured here (files in a subfolder this script doesn't scan).
# amy *_long: her Dec 13 head-to-boots set, assets/portraits/talk/amy/extended/ (ChatGPT's anchor file; checked against
# her busts by lining the two up at the eyes and chin). Her bust rows above stay: 'neutral' is still the ruler everyone
# is sized by (data/talkFraming.js pins the same numbers).
HANDED = {'amy': {"neutral_long": [0.1725, 0.2344], "amused_long": [0.1569, 0.2129], "angry_long": [0.1699, 0.2305], "determined_long": [0.1686, 0.2292], "skeptical_long": [0.1693, 0.2253], "uncomfortable_long": [0.1641, 0.2175]}}
# The two bosses' Dec 13 conversation sets (assets/portraits/talk/bosses/<id>/): read by eye from ruled close-ups on
# Dec 14. The Algorithm has no face to match (an LED mask in a hood: "eye" is the LED eyes, "chin" the bottom of the
# hood's opening). data/talkFraming.js does not size the bosses from these rows (see LOOM there); they are here so the
# table has every portrait the game shows.
HANDED['algorithm'] = {"neutral": [0.375, 0.455], "smug": [0.315, 0.4], "menacing": [0.44, 0.53], "upset": [0.385, 0.49], "defeated": [0.47, 0.52], "triumphant": [0.305, 0.41]}
HANDED['pattern'] = {"neutral": [0.335, 0.405], "smug": [0.29, 0.36], "menacing": [0.395, 0.465], "upset": [0.295, 0.37], "defeated": [0.375, 0.44], "triumphant": [0.285, 0.35]}
# Jay's Dec 14 conversation picture (assets/portraits/talk/two_am_dec14/neutral.webp, 532x900): eye line y=129 (his head
# tilts: eyes at 116 and 142), chin y=207. He is drawn to mid-thigh, not torso-up like the other villains, so without a
# measured face he came out small next to Amy. With one he is drawn at her scale, like the friends and green flags.
HANDED['two_am'] = {"neutral": [0.1433, 0.23]}
for cid, rows in HANDED.items(): out.setdefault(cid, {}).update(rows)

body = ',\n'.join(' %s: {%s}' % (json.dumps(cid), ', '.join('%s: %s' % (json.dumps(n), json.dumps(v)) for n, v in files.items()))
                  for cid, files in out.items())
js = ("// Generated by tools/measure_talk_faces.py. Do not edit by hand.\n"
      "// [eye line, chin] of each dialogue portrait (by file name), as fractions of the image height.\n"
      "export const TALK_FACES = {\n" + body + "\n};\n"
      "export const NO_FACE = " + json.dumps(NO_FACE) + ";\n")
open(os.path.join(ROOT, 'data/talkFaces.js'), 'w').write(js)
print('wrote data/talkFaces.js')
