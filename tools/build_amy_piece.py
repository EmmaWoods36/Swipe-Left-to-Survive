# Bring a closet piece that is ALREADY skinned to Amy's dress-up skeleton into the game
# (headless Blender: `pip install bpy`).
#
#   python3 tools/build_amy_piece.py <piece.glb> <out.glb>
#
# For pieces Shun fits and binds in Blender against Amy's dress-up base (the Dec 12 cardigan is the
# first). It goes through the same glTF import/export as the base itself, so the bone frames match
# and the game re-binds it to her skeleton by bone name (no second skeleton). Textures are sized for
# phones (2048 px JPEG), skinning is limited to the 4 bone influences the game reads, no animations.
# Pieces that are NOT rigged yet use tools/make_closet_part.py garment instead.
import bpy, sys
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
src, out = args[:2]
TEX = 2048
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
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
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=False, export_skins=True, export_morph=False,
                          export_yup=True, export_apply=False, export_image_format='JPEG', export_jpeg_quality=88)
print('exported', out)
