# Build the dialogue portrait sets from art Amber already approved (no new art).
#   python3 tools/build_talk_portraits.py
# Reads (never changes):
#   assets/sprites/scenes/friends/<id>/*.png   friends' hip-up expression sets (Min, Chloe, Jade, Mia)
#   assets/sprites/scenes/npcs/<id>/*.png      Eli, Sabrina, Val
#   assets/sprites/clean/talk/<id>.png         one approved conversation image per villain/green flag
# Writes assets/portraits/talk/<id>/<name>.webp (trimmed, bottom-aligned on one canvas per character,
# so changing expression never makes anyone jump) and data/talkPortraitManifest.js.
# Amy, Goddess Amy, Malik and The Pattern already have expression sets (Shun's portrait pilot) and
# are kept as they are.
import os, json, glob
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/portraits/talk')
MAXH = 900          # web size
TORSO = 0.60        # three-quarter-body talk art: keep head to hips (~60% of the figure)

# mood -> scene numbers, picked by looking at each image (expression + body language)
SETS = {
  'min': ('friends', {
    'neutral': [31, 33, 34, 36, 39], 'amused': [35, 43, 45], 'skeptical': [32, 37, 42, 44],
    'uncomfortable': [40, 41], 'determined': [38]}),
  'chloe': ('friends', {
    'neutral': [3, 4, 5, 8, 24], 'amused': [1, 2, 7, 13, 14, 15, 20, 22, 23, 25], 'skeptical': [6, 12, 16],
    'uncomfortable': [11, 19, 26], 'angry': [9, 18], 'determined': [10, 17, 21]}),
  'jade': ('friends', {
    'neutral': [3, 6, 7, 17, 18, 19, 21], 'amused': [8, 11], 'skeptical': [1, 4, 5, 14, 15, 16, 20, 22],
    'uncomfortable': [13, 23, 25], 'angry': [2, 24], 'determined': [9, 10, 12, 26]}),
  'mia': ('friends', {
    'neutral': [2, 4, 6, 15, 20, 21, 25, 26, 30], 'amused': [7, 16, 17, 19, 22, 23, 27], 'skeptical': [1, 11, 24, 29],
    'uncomfortable': [3, 5, 8, 12, 13, 14, 18, 28], 'determined': [9, 10]}),
  'eli': ('npcs', {'neutral': [1, 3, 4, 5, 6, 7, 8, 9], 'uncomfortable': [2]}),
  'sabrina': ('npcs', {'neutral': [2, 3, 4, 6, 9, 10], 'amused': [1, 5, 7, 8, 11]}),
  'val': ('npcs', {'neutral': [1, 2, 3, 5, 6, 7, 8, 10], 'skeptical': [4], 'amused': [9]}),
}
# one approved image each: shown as their neutral; other moods pending (need art)
SINGLES = ['andrew', 'xavier', 'james', 'christy',
           'love_bomber', 'normal_fake', 'two_am', 'preference', 'coworker', 'house_date', 'demon', 'broke_dreamer',
           'millionaire', 'body_bag', 'dark_humor', 'old_young', 'lucien_reservation_mirage', 'roman_industry_mystery',
           'nico_boundary_pusher', 'blake_disruptor', 'julian_softboi_savior', 'ivy_mercer', 'simone_brooks', 'camila_reyes']
# per-character torso share when the default cuts in a bad place
TORSO_OVERRIDE = {}
# Where the clean/talk image is a different person from the approved character (art audit,
# Dec 11 2026), the approved headshot is the conversation art instead. These are already
# torso-up, so nothing is cut. The wrong talk images stay where they are, unused.
SOURCE_OVERRIDE = {
    'old_young': 'assets/characters/villains/victor_old_young_girl_headshot.png',      # talk image was a young dark-haired man
    'millionaire': 'assets/characters/villains/marquis_low_key_millionaire_headshot.png', # talk image had no shades/fur coat
    'broke_dreamer': 'assets/characters/villains/joey_broke_balladeer_headshot.png',   # talk image had no beanie/plaid
}

def trim(im):
    a = im.split()[3].point(lambda v: 255 if v > 10 else 0)
    return im.crop(a.getbbox())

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
for cid, (group, moods) in SETS.items():
    if ONLY and cid not in ONLY: continue
    src = os.path.join(ROOT, f'assets/sprites/scenes/{group}/{cid}')
    items, mood_files = [], {}
    for mood, nums in moods.items():
        for n in nums:
            f = os.path.join(src, f'{cid}_scene_{n:02d}.png')
            items.append((f'{mood}_{n:02d}', trim(Image.open(f).convert('RGBA'))))
    files = write_set(cid, items)
    for mood, nums in moods.items():
        mood_files[mood] = [files[f'{mood}_{n:02d}'] for n in nums]
    manifest[cid] = {'source': f'assets/sprites/scenes/{group}/{cid}/', 'moods': mood_files}

for cid in SINGLES:
    if ONLY and cid not in ONLY: continue
    rel = SOURCE_OVERRIDE.get(cid, f'assets/sprites/clean/talk/{cid}.png')
    f = os.path.join(ROOT, rel)
    im = trim(Image.open(f).convert('RGBA'))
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
