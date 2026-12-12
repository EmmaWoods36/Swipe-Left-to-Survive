# Bring a character's 3D export into the game in one step.
#
#   python3 tools/import_character_model.py <path/to/Ethan_Parker.fbx>     (or .glb)
#
# 1. Works out which character it is from the file name (MODEL_FILES in data/characterModels.js,
#    e.g. Ethan_Parker -> coworker), or from a file named after the id itself (coworker.fbx).
# 2. Keeps the original untouched in assets/3d/characters/<id>/source/ (an FBX's .fbm texture
#    folder is copied with it).
# 3. Builds the game file named in the registry (assets/3d/characters/coworker/Ethan_Parker.glb) with
#    tools/build_cast_model.py (Amy's base: tools/build_amy_base.py): web-sized textures, the cast's move
#    set (Idle, Blast, Cast, Throw, Dismiss, Flourish, Guard, Hit, Victory, Defeat; no kicks), any hand
#    prop listed for the character there, skull-top bone, Y-up, feet at the origin. Needs a
#    Mixamo-named skeleton (Tripo's auto-rig gives one) and headless Blender (`pip install bpy`).
# 4. Prints how to preview it in a real fight. It isn't used in battles until the registry entry
#    says status: 'approved' (the 2D art stays until then, and is the fallback after).
import os, re, sys, shutil, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG = os.path.join(ROOT, 'data/characterModels.js')

def registry():
    src = open(REG, encoding='utf-8').read()
    block = src[src.index('export const MODEL_FILES'):].split('};')[0]
    files = dict(re.findall(r"(\w+):\s*'(\w+)'", re.sub(r'//[^\n]*', '', block)))
    glbs = dict(re.findall(r"^\s*(\w+):\s*\{[^\n]*?glb:\s*'([^']+)'", src, re.M))
    return files, glbs

def main():
    if len(sys.argv) < 2: sys.exit(__doc__ if False else 'usage: python3 tools/import_character_model.py <export.fbx|glb>')
    path = os.path.abspath(sys.argv[1])
    if not os.path.exists(path): sys.exit(f'not found: {path}')
    stem, ext = os.path.splitext(os.path.basename(path))
    if ext.lower() not in ('.fbx', '.glb', '.gltf'): sys.exit('expected an .fbx or .glb export')
    files, glbs = registry()
    cid = files.get(stem) or (stem if stem in glbs else None)
    if not cid: sys.exit(f'"{stem}" isn\'t a known character file. Add it to MODEL_FILES in data/characterModels.js '
                         f'(e.g.  {stem}: \'<character id>\',) or name the file after the id.')
    out = os.path.join(ROOT, glbs[cid])
    src_dir = os.path.join(ROOT, 'assets/3d/characters', cid, 'source')
    os.makedirs(src_dir, exist_ok=True)
    kept = os.path.join(src_dir, os.path.basename(path))
    if os.path.abspath(kept) != path: shutil.copy2(path, kept)
    fbm = os.path.splitext(path)[0] + '.fbm'
    if os.path.isdir(fbm) and not os.path.isdir(os.path.splitext(kept)[0] + '.fbm'):
        shutil.copytree(fbm, os.path.splitext(kept)[0] + '.fbm')
    print(f'{stem} -> {cid}\n  original kept: {os.path.relpath(kept, ROOT)}\n  building:      {os.path.relpath(out, ROOT)}')
    if os.path.exists(out):
        prev = os.path.join(os.path.dirname(out), 'previous'); os.makedirs(prev, exist_ok=True)
        shutil.copy2(out, os.path.join(prev, os.path.basename(out)))
        print(f'  (the previous build is kept in {os.path.relpath(prev, ROOT)}/)')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    name = (stem[4:] if stem.startswith('The_') else stem).split('_')[0] if stem in files else cid
    # Amy's dress-up base keeps its own builder; everyone else gets the cast build (their own moves, hand prop)
    if cid == 'amy': cmd = [sys.executable, os.path.join(ROOT, 'tools/build_amy_base.py'), kept, out, name]
    else: cmd = [sys.executable, os.path.join(ROOT, 'tools/build_cast_model.py'), kept, out, cid]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode or not os.path.exists(out):
        print(r.stdout[-1500:], r.stderr[-2500:])
        sys.exit('build failed (see above). A skeleton that isn\'t Mixamo-named is the usual cause.')
    for line in r.stdout.splitlines():
        if line.startswith(('height', 'unweighted', 'exported', 'prop ', 'far-from', 'neutral')): print('  ' + line)
    rel = os.path.relpath(out, ROOT)
    print(f'\nPreview in a real fight (nothing saved):  index.html?model={cid}:{rel}')
    print(f'Check budget/rig/clips:                    tools/model-check.html?src=../{rel}&id={cid}')
    print(f"Use it in battles: set status: 'approved' on {cid} in data/characterModels.js")

if __name__ == '__main__':
    main()
