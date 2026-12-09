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
# Then shrink it for phones (meshopt; the game's loader decodes it):
#   npx gltfpack -i out.glb -o out.glb -cc -kn -vtf
#
# Output: a GLB with the garment skinned to the same Mixamo skeleton. Register it in
# data/closet3d.js under the closet item's id and the game puts it on her.
import bpy, bmesh, sys, math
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

def finish(obj, out, vertex_color='MATERIAL'):
    obj.parent = rig
    mod = obj.modifiers.new('rig', 'ARMATURE'); mod.object = rig
    bpy.data.objects.remove(body, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True); obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=False,
                              export_skins=True, export_morph=False, export_yup=True, export_apply=False,
                              export_vertex_color=vertex_color, export_image_format='JPEG', export_jpeg_quality=90)
    print('exported', out, 'verts', len(obj.data.vertices))

# ---------------- her Curly Afro ----------------
# A round shell for volume + a few hundred curl clumps that break up the outline and frame her
# face, all wrapped in a tileable coil texture (tools/curl_texture.py) with a matching normal map.
def afro(out):
    import os, tempfile
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from curl_texture import make as make_curls
    from mathutils import Matrix
    import random
    rnd = random.Random(5)
    skull = [v for v in V if v.z > 0.875]
    top = max(v.z for v in V)
    sx = max(abs(v.x) for v in skull)
    face_y = min(v.y for v in skull)            # front of the face (-Y is her front)
    back_y = max(v.y for v in skull)
    C = Vector((0.0, (face_y + back_y) / 2 + 0.016, top - 0.038))
    R = Vector((sx * 1.72, (back_y - face_y) / 2 * 1.42, (top - 0.86) * 1.02))
    zb = 0.858                                    # where the underside starts curling in (around her ears)
    hair_front = top - 0.043

    def in_face(p, margin=0.0):
        fx = abs(p.x) / (sx * 0.98)
        edge = hair_front - 0.075 * fx * fx + margin
        return p.y < face_y + 0.07 and p.z < edge and fx < 1.08 + margin * 4

    def shell_point(d):
        p = Vector((C.x + d.x * R.x, C.y + d.y * R.y, C.z + d.z * R.z))
        n1 = noise.noise(d * 3.0 + Vector((1.7, 0.3, 5.1)))
        p += d * 0.006 * n1
        if p.z < zb:                                 # round underside: curls in toward her neck, no flat hem
            t = min(1.0, (zb - p.z) / 0.05)
            p.z = zb - (zb - p.z) * 0.45
            k = 1.0 - 0.32 * t * t
            p.x = C.x + (p.x - C.x) * k; p.y = C.y + (p.y - C.y) * k
        return p

    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1.0)
    dead = []
    for v in bm.verts:
        p = shell_point(v.co.normalized())
        if in_face(p): dead.append(v)
        v.co = p
    bmesh.ops.delete(bm, geom=dead, context='VERTS')
    edge_pts = [v.co.copy() for v in bm.verts if v.is_boundary]
    for v in bm.verts:
        if v.is_boundary: v.co.y += 0.005; v.co.x *= 0.975

    def clump(c, r, squash=1.0):
        res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r, matrix=Matrix.Translation(c))
        o = Vector((rnd.random() * 9, rnd.random() * 9, rnd.random() * 9))
        out = (c - C).normalized()
        for v in res['verts']:
            q = v.co - c
            q += q.normalized() * r * 0.35 * noise.noise(q / r * 1.6 + o)      # lumpy, not a ball
            q -= out * q.dot(out) * (1 - squash)                                # flatter against the shell
            v.co = c + q

    # curl clumps over the whole afro (more along the outline the camera sees)
    placed = 0
    while placed < 820:
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        if d.z < -0.6: continue
        p = shell_point(d)
        if in_face(p, 0.008): continue
        r = rnd.uniform(0.009, 0.0155)
        clump(p - (p - C).normalized() * r * 0.25, r, 0.62)
        placed += 1
    # softer, smaller curls along the hairline so it frames her face instead of a cut edge
    rnd.shuffle(edge_pts)
    for p in edge_pts[:95]:
        if p.z < 0.85: continue
        r = rnd.uniform(0.0075, 0.0115)
        clump(p + Vector((0, -0.003, -0.002)), r, 0.85)

    me = bpy.data.meshes.new('Amy_Afro'); bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new('Amy_Afro', me); bpy.context.scene.collection.objects.link(obj)
    for p in me.polygons: p.use_smooth = True
    # depth shading: the outer curls catch light, the crevices between them stay dark
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices):
        q = v.co - C
        rn = math.sqrt((q.x / R.x) ** 2 + (q.y / R.y) ** 2 + (q.z / R.z) ** 2)
        a = 0.2 + 0.8 * max(0.0, min(1.0, (rn - 0.96) / 0.12)) ** 0.8
        ca.data[i].color = (a, a, a, 1.0)
    me.color_attributes.active_color = ca
    # UVs: smart-project islands at one shared scale, then tile the coil texture every ~5 cm
    bpy.context.view_layer.objects.active = obj; obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.002, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = me.uv_layers.active.data
    area3d = sum(p.area for p in me.polygons)
    areauv = 0.0
    for p in me.polygons:
        pts = [uv[i].uv for i in p.loop_indices]
        for k in range(1, len(pts) - 1):
            a, b, c = pts[0], pts[k], pts[k + 1]
            areauv += abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2
    k = math.sqrt(area3d / max(areauv, 1e-9)) / 0.05
    for l in uv: l.uv = l.uv * k
    # material: coil texture + normal map, a little sheen in the roughness
    tex_dir = tempfile.mkdtemp()
    cpath, npath = make_curls(tex_dir)
    mat = bpy.data.materials.new('Amy_Afro'); mat.use_nodes = True
    nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
    ci = nt.nodes.new('ShaderNodeTexImage'); ci.image = bpy.data.images.load(cpath); ci.image.name = 'afro_curls_color'
    ni = nt.nodes.new('ShaderNodeTexImage'); ni.image = bpy.data.images.load(npath); ni.image.name = 'afro_curls_normal'
    ni.image.colorspace_settings.name = 'Non-Color'
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 1.0
    nt.links.new(ci.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(ni.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    bsdf.inputs['Roughness'].default_value = 0.52
    bsdf.inputs['Metallic'].default_value = 0.0
    me.materials.append(mat)
    bind_rigid(obj, 'Head')
    finish(obj, out, vertex_color='ACTIVE')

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
