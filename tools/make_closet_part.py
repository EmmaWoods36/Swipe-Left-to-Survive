# Make 3D closet pieces that fit Amy's dress-up base (headless Blender: `pip install bpy`).
#
#   python3 tools/make_closet_part.py afro <out.glb>
#       builds her Curly Afro (closet item amy_hair_001) around the base's head
#
#   python3 tools/make_closet_part.py garment <garment.glb|.fbx|.obj> <out.glb> [--bone Head] [--push 0.003]
#       turns a clothing mesh into a closet piece. The garment must already sit on Amy in her
#       rest pose (same size/position as assets/3d/characters/amy/source/amy_base_tripo.fbx:
#       import both into Blender, fit the garment, export just the garment).
#       Default: each vertex copies the skin weights of the nearest point on her body, so the
#       piece bends with her (tops, pants, dresses, shoes).
#       --bone Head: rigid piece that follows one bone (hats, earrings, glasses, hair).
#       --push: nudge the garment outward by this many meters so skin can't poke through.
#
# Output: a GLB with the garment skinned to the same Mixamo skeleton. Register it in
# data/closet3d.js under the closet item's id and the game puts it on her.
import bpy, bmesh, sys
from mathutils import Vector, noise

BASE = 'assets/3d/characters/amy/source/amy_base_tripo.fbx'
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
mode = args[0]

def opt(name, default=None):
    return args[args.index(name) + 1] if name in args else default

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=BASE)
rig = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
body = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
rig.name = 'Amy_Rig'
V = [body.matrix_world @ v.co for v in body.data.vertices]

# Tripo's HeadTop_End sits ~3.5 cm under her scalp; the game measures her height to it (soles to
# skull), so put it on the actual top of her head. It's an end bone with no skin weights.
def fix_head_top(arm_obj, top_z):
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode='EDIT')
    b = arm_obj.data.edit_bones['mixamorig:HeadTop_End']
    inv = arm_obj.matrix_world.inverted()
    head = arm_obj.matrix_world @ b.head
    b.head = inv @ head.__class__((head.x, head.y, top_z))
    b.tail = inv @ head.__class__((head.x, head.y, top_z + 0.03))
    bpy.ops.object.mode_set(mode='OBJECT')
fix_head_top(rig, max(v.z for v in V))   # same rig as amy_base_v1.glb

def bind_rigid(obj, bone):
    obj.vertex_groups.clear()
    g = obj.vertex_groups.new(name='mixamorig:' + bone)
    g.add(range(len(obj.data.vertices)), 1.0, 'REPLACE')

def bind_like_body(obj):
    obj.vertex_groups.clear()
    for g in body.vertex_groups: obj.vertex_groups.new(name=g.name)
    m = obj.modifiers.new('weights', 'DATA_TRANSFER')
    m.object = body; m.use_vert_data = True
    m.data_types_verts = {'VGROUP_WEIGHTS'}
    m.vert_mapping = 'POLYINTERP_NEAREST'
    m.layers_vgroup_select_src = 'ALL'; m.layers_vgroup_select_dst = 'NAME'
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=m.name)

def finish(obj, out):
    obj.parent = rig
    mod = obj.modifiers.new('rig', 'ARMATURE'); mod.object = rig
    bpy.data.objects.remove(body, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True); obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=False,
                              export_skins=True, export_morph=False, export_yup=True, export_apply=False,
                              export_vertex_color='MATERIAL', export_image_format='JPEG')
    print('exported', out, 'verts', len(obj.data.vertices))

# ---------------- her Curly Afro ----------------
def afro(out):
    # skull from the body mesh (above the jaw)
    skull = [v for v in V if v.z > 0.875]
    top = max(v.z for v in V)
    sx = max(abs(v.x) for v in skull)
    face_y = min(v.y for v in skull)            # front of the face (-Y is her front)
    back_y = max(v.y for v in skull)
    # big round afro: ~1.8x the skull's width, rising well above it, reaching ear level at the sides
    cx, cy, cz = 0.0, (face_y + back_y) / 2 + 0.018, top - 0.035
    rx, ry, rz = sx * 1.78, (back_y - face_y) / 2 * 1.42, (top - 0.86) * 0.95
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1.0)
    shade = bm.verts.layers.float.new('shade')
    hair_front = top - 0.050                     # hairline height at the middle of the forehead
    dead = []
    for v in bm.verts:
        d = v.co.normalized()
        p = Vector((cx + d.x * rx, cy + d.y * ry, cz + d.z * rz))
        # curls: big clumps + small coils (noise along the surface)
        n1 = noise.noise(d * 3.2 + Vector((1.7, 0.3, 5.1)))
        n2 = noise.noise(d * 11.0 + Vector((4.2, 9.1, 0.7)))
        n3 = noise.noise(d * 26.0)
        n4 = noise.noise(d * 48.0 + Vector((2.0, 0.0, 3.0)))
        bump = 0.010 * n1 + 0.0065 * abs(n2) + 0.0025 * n3
        p += d * bump
        # a face-shaped opening: the hairline frames her forehead and the sides of her face
        fx = abs(p.x) / (sx * 0.98)
        edge = hair_front - 0.075 * fx * fx           # hairline drops toward the temples
        if p.y < face_y + 0.07 and p.z < edge and fx < 1.08:
            dead.append(v)
        # underneath: tuck in at the nape so it doesn't float off her neck
        if p.z < 0.865: p.z = 0.865 + (p.z - 0.865) * 0.25
        v.co = p
        v[shade] = 0.45 + 0.6 * bump / 0.019 + 0.35 * n4
    bmesh.ops.delete(bm, geom=dead, context='VERTS')
    # roll the cut edge inward so the opening reads as a hairline, not a hole
    for v in bm.verts:
        if v.is_boundary:
            v.co.y += 0.006; v.co.x *= 0.97
    me = bpy.data.meshes.new('Amy_Afro'); bm.to_mesh(me)
    shades = [v[shade] for v in bm.verts]
    bm.free()
    obj = bpy.data.objects.new('Amy_Afro', me); bpy.context.scene.collection.objects.link(obj)
    for p in me.polygons: p.use_smooth = True
    # color: deep espresso with warmer brown on the curl tips, darker in the gaps
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    dark, tip = Vector((0.006, 0.0032, 0.0022)), Vector((0.058, 0.026, 0.013))
    for i, s in enumerate(shades):
        t = max(0.0, min(1.0, s)) ** 1.6
        c = dark.lerp(tip, t)
        ca.data[i].color = (c.x, c.y, c.z, 1.0)
    mat = bpy.data.materials.new('Amy_Afro'); mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    col = mat.node_tree.nodes.new('ShaderNodeVertexColor'); col.layer_name = 'Col'
    mat.node_tree.links.new(col.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.58
    bsdf.inputs['Metallic'].default_value = 0.0
    me.materials.append(mat)
    bind_rigid(obj, 'Head')
    finish(obj, out)

def garment(src, out):
    ext = src.lower().rsplit('.', 1)[-1]
    before = set(bpy.context.scene.objects)
    if ext in ('glb', 'gltf'): bpy.ops.import_scene.gltf(filepath=src)
    elif ext == 'fbx': bpy.ops.import_scene.fbx(filepath=src)
    elif ext == 'obj': bpy.ops.wm.obj_import(filepath=src)
    else: raise SystemExit('garment must be .glb, .fbx or .obj')
    new = [o for o in bpy.context.scene.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH']
    for o in new:
        if o.type == 'ARMATURE': bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.modifiers.clear(); o.parent = None; o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1: bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    push = float(opt('--push', 0) or 0)
    if push:
        for v in obj.data.vertices: v.co += v.normal * push
    bone = opt('--bone')
    if bone: bind_rigid(obj, bone)
    else: bind_like_body(obj)
    finish(obj, out)

if mode == 'afro': afro(args[1])
elif mode == 'garment': garment(args[1], args[2])
else: raise SystemExit(__doc__ if '__doc__' in globals() else 'usage: afro <out.glb> | garment <in> <out.glb>')
