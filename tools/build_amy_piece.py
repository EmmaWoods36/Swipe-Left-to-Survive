# Bring a closet piece that is ALREADY skinned to Amy's dress-up skeleton into the game
# (headless Blender: `pip install bpy`).
#
#   python3 tools/build_amy_piece.py <piece.glb> <out.glb> [--compress] [--morphs]
#
# --compress  meshopt-compress the result with gltfpack (via npx) so a heavy scan downloads small. Dec 13:
#             ChatGPT's Gothic/Lolita fits are 80k-270k triangles (28-33 MB each); compressed they are ~7 MB
#             at full detail, and the game's loader already decodes meshopt. Simplifying them does NOT work:
#             Tripo's UVs are cut along nearly every edge, so gltfpack only reduces them with -sa, which
#             scrambles the texture, and Blender's Decimate barely touches them.
#
# For pieces Shun fits and binds in Blender against Amy's dress-up base (the Dec 12 cardigan is the
# first). It goes through the same glTF import/export as the base itself, so the bone frames match
# and the game re-binds it to her skeleton by bone name (no second skeleton). Textures are sized for
# phones (2048 px JPEG), skinning is limited to the 4 bone influences the game reads, no animations.
# Pieces that are NOT rigged yet use tools/make_closet_part.py garment instead.
import bpy, sys
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
src, out = args[:2]
COMPRESS = '--compress' in args
# --morphs keeps the piece's corrective shape keys (e.g. Moe_Drape / Moe_Clearance, driven by the game in the Studio pose)
MORPHS = '--morphs' in args
TEX = 2048
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
# a bone-display Icosphere rides along in some Blender exports: not part of the garment
for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name.startswith('Icosphere')]:
    bpy.data.objects.remove(o, do_unlink=True)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for m in meshes:
    for p in m.data.polygons: p.use_smooth = True
for img in bpy.data.images:
    if img.size[0] == 0: _ = img.pixels[0]
    if max(img.size) > TEX:
        k = TEX / max(img.size)
        img.scale(max(1, round(img.size[0] * k)), max(1, round(img.size[1] * k)))
    img.file_format = 'JPEG'
tris = sum(len(p.vertices) - 2 for m in meshes for p in m.data.polygons)
print('piece', [m.name for m in meshes], 'tris', tris)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=False, export_skins=True, export_morph=MORPHS,
                          export_yup=True, export_apply=False, export_image_format='JPEG', export_jpeg_quality=88)
print('exported', out)
if COMPRESS:
    import os, subprocess
    tmp = out + '.raw.glb'; os.replace(out, tmp)
    subprocess.run(['npx', '--yes', 'gltfpack', '-i', tmp, '-o', out, '-cc', '-kn'] + (['-ke'] if MORPHS else []), check=True); os.remove(tmp)
    print('compressed', out, os.path.getsize(out) // 1024, 'KB')
