# Build 3D Amy's dress-up base for the game (headless Blender: `pip install bpy`, then
#   python3 tools/build_amy_base.py <tripo_export.fbx|glb> <out.glb> [NamePrefix]
# Any other character's Tripo export (Mixamo skeleton) builds the same way; use
# tools/import_character_model.py for those, which picks the character from the file name.
#
# Input: Amber's Tripo export (Mixamo-named skeleton, base outfit painted on: pink tube top
# and shorts). The original FBX and textures stay untouched in
# assets/3d/characters/amy/source/. This script:
#   1. imports the FBX, names the mesh/material so closet parts can refer to them,
#   2. sizes the 4K textures for the web (2K JPEG; the 4K originals are kept in source/),
#   3. keys the game's clip set on her rig (same clip names as the draft: Idle, Punch,
#      Kick, Special, Guard, Hit, Victory, Defeat, Transform), used for Studio poses and,
#      once she's approved, battle,
#   4. exports a skinned GLB (Y-up, feet at the origin, facing +Z).
#
# Clothing for the closet is made against THIS file's skeleton: see tools/make_closet_part.py.
import bpy, sys, math
from mathutils import Vector, Quaternion

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
src, out = args[:2]
# optional third argument: the name prefix for the rig, mesh and material (default Amy). Other characters'
# Tripo exports go through this same script via tools/import_character_model.py (e.g. Ethan for the Coworker).
NAME = args[2] if len(args) > 2 else 'Amy'
TEX = 2048

bpy.ops.wm.read_factory_settings(use_empty=True)
if src.lower().endswith(('.glb', '.gltf')): bpy.ops.import_scene.gltf(filepath=src)
else: bpy.ops.import_scene.fbx(filepath=src)
arm_obj = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
mesh = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
arm_obj.name = f'{NAME}_Rig'
mesh.name = f'{NAME}_Body'; mesh.data.name = f'{NAME}_Body'
for p in mesh.data.polygons: p.use_smooth = True
mat = mesh.data.materials[0]; mat.name = f'{NAME}_Skin'

# Tripo left a couple of vertices (by her left eye) with no skin weights; unweighted vertices
# collapse toward the origin when she moves (a thin line shooting off her head in Defeat).
# Give each the weights of its nearest weighted neighbor.
from mathutils import kdtree
# Blender's glTF exporter parks vertices that had no weight on an extra 'neutral_bone' joint, which
# never moves, so they'd stay behind while the body animates. Treat them as unweighted (the bone
# itself is kept, so the joint list still matches the delivered file).
NEUTRAL = mesh.vertex_groups.get('neutral_bone')
if NEUTRAL:
    parked = [v.index for v in mesh.data.vertices if any(g.group == NEUTRAL.index for g in v.groups)]
    NEUTRAL.remove(parked)
    print('neutral_bone vertices:', len(parked))
weighted = [v for v in mesh.data.vertices if any(g.weight > 0.001 for g in v.groups)]
kd = kdtree.KDTree(len(weighted))
for i, v in enumerate(weighted): kd.insert(v.co, i)
kd.balance()
fixed = 0
for v in mesh.data.vertices:
    if any(g.weight > 0.001 for g in v.groups): continue
    src = weighted[kd.find(v.co)[1]]
    for g in src.groups: mesh.vertex_groups[g.group].add([v.index], g.weight, 'REPLACE')
    fixed += 1
print('unweighted vertices fixed:', fixed)

# web-sized textures (JPEG keeps the GLB small; the 4K sources stay in the repo)
for img in bpy.data.images:
    if img.size[0] == 0: _ = img.pixels[0]   # force-load so the size is known
    if max(img.size) > TEX:
        k = TEX / max(img.size)
        img.scale(max(1, round(img.size[0] * k)), max(1, round(img.size[1] * k)))
    img.file_format = 'JPEG'

H = max((mesh.matrix_world @ v.co).z for v in mesh.data.vertices) - min((mesh.matrix_world @ v.co).z for v in mesh.data.vertices)
print('height', round(H, 4), 'verts', len(mesh.data.vertices))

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

fix_head_top(arm_obj, max((mesh.matrix_world @ v.co).z for v in mesh.data.vertices))

# ---------- clips ----------
FPS = 30
bpy.context.scene.render.fps = FPS
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode='POSE')
pb = arm_obj.pose.bones
P_ = 'mixamorig:'
def B(n): return P_ + n
def rest3(name): return arm_obj.data.bones[B(name)].matrix_local.to_3x3()
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))

def rot(name, *turns):
    """Turns about armature-space axes (Z up, -Y = her front, +X = her left), applied in order,
    expressed as the bone's local rotation (relative to its parent, as an animator would key it)."""
    q = Quaternion()
    for axis, deg in turns: q = Quaternion(axis, math.radians(deg)) @ q
    M = rest3(name)
    return (M.inverted() @ q.to_matrix() @ M).to_quaternion()

def hips(v):
    """Hip offset given in armature space (x left, -y front, z up), as the bone's local location."""
    return rest3('Hips').inverted() @ Vector(v)

# hands: fingers curl toward the palm (palms face her thighs in the rest pose)
FINGERS = ('Index', 'Middle', 'Ring', 'Pinky')
def hand(side, curl=1.0, thumb=1.0):
    s = 1 if side == 'Left' else -1
    d = {}
    for f in FINGERS:
        for j, deg in ((1, 62), (2, 85), (3, 55)):
            d[f'{side}Hand{f}{j}'] = rot(f'{side}Hand{f}{j}', (Y, s * deg * curl))
    d[f'{side}HandThumb1'] = rot(f'{side}HandThumb1', (Z, -s * 25 * thumb), (Y, s * 10 * thumb))
    d[f'{side}HandThumb2'] = rot(f'{side}HandThumb2', (Y, s * 35 * thumb))
    d[f'{side}HandThumb3'] = rot(f'{side}HandThumb3', (Y, s * 30 * thumb))
    return d
FISTS = {**hand('Left'), **hand('Right')}
SOFT = {**hand('Left', 0.28, 0.3), **hand('Right', 0.28, 0.3)}
OPEN = {**hand('Left', 0.06, 0.1), **hand('Right', 0.06, 0.1)}

def key_pose(frame, pose, off=(0, 0, 0)):
    for b in pb:
        b.rotation_mode = 'QUATERNION'
        short = b.name[len(P_):] if b.name.startswith(P_) else b.name
        b.rotation_quaternion = pose.get(short, Quaternion())
        b.keyframe_insert('rotation_quaternion', frame=frame)
    pb[B('Hips')].location = hips(off)
    pb[B('Hips')].keyframe_insert('location', frame=frame)

def action(name, keys):
    act = bpy.data.actions.new(name)
    arm_obj.animation_data_create(); arm_obj.animation_data.action = act
    for f, pose, off in keys: key_pose(f, pose, off)
    tr = arm_obj.animation_data.nla_tracks.new(); tr.name = name
    tr.strips.new(name, int(keys[0][0]), act)
    arm_obj.animation_data.action = None
    return act

def P(*bases, **kw):
    d = {}
    for b in bases: d.update(b)
    d.update(kw); return d

h = H / 0.976   # all distances below were tuned on the 0.976-tall export

# relaxed standing: arms settle against her sides, slight hip shift, soft hands
relaxed = P(SOFT,
    LeftArm=rot('LeftArm', (Y, 6), (X, -4)), RightArm=rot('RightArm', (Y, -6), (X, -4)),
    LeftForeArm=rot('LeftForeArm', (X, -12)), RightForeArm=rot('RightForeArm', (X, -12)),
    Spine=rot('Spine', (Y, -2)), Spine1=rot('Spine1', (Y, 1.5)), Head=rot('Head', (Y, 3), (X, -2)),
    LeftUpLeg=rot('LeftUpLeg', (Y, -2)), RightUpLeg=rot('RightUpLeg', (Y, 4), (X, -4)), RightLeg=rot('RightLeg', (X, 8)))
breathe = P(relaxed, Spine2=rot('Spine2', (X, -2.5)), Head=rot('Head', (Y, 3), (X, -3.5)),
    LeftArm=rot('LeftArm', (Y, 4), (X, -4)), RightArm=rot('RightArm', (Y, -4), (X, -4)))

# fighting stance: fists up, elbows in, slightly bladed, knees soft
stance = P(FISTS,
    LeftArm=rot('LeftArm', (Y, 8), (X, -28)), RightArm=rot('RightArm', (Y, -8), (X, -20)),
    LeftForeArm=rot('LeftForeArm', (X, -112), (Z, -18)), RightForeArm=rot('RightForeArm', (X, -105), (Z, 18)),
    LeftHand=rot('LeftHand', (Z, -15)), RightHand=rot('RightHand', (Z, 15)),
    Spine1=rot('Spine1', (Z, -10), (X, 4)), Head=rot('Head', (Z, 8), (X, 4)),
    LeftUpLeg=rot('LeftUpLeg', (X, -14)), LeftLeg=rot('LeftLeg', (X, 22)),
    RightUpLeg=rot('RightUpLeg', (X, 10)), RightLeg=rot('RightLeg', (X, 18)))
S0 = (0, 0, -0.018 * h)
stance_b = P(stance, Spine2=rot('Spine2', (X, 3)))

action('Idle', [(1, relaxed, (0, 0, 0)), (40, breathe, (0, 0, 0.003 * h)), (80, relaxed, (0, 0, 0))])
action('Punch', [(1, stance, S0),
    (6, P(stance, Spine1=rot('Spine1', (Z, 14), (X, 4)), RightArm=rot('RightArm', (Y, -8), (X, -12)), RightForeArm=rot('RightForeArm', (X, -120))), (0, 0.012 * h, -0.02 * h)),
    (11, P(stance, Spine1=rot('Spine1', (Z, -30), (X, 6)), RightArm=rot('RightArm', (X, -86), (Z, 16)), RightForeArm=rot('RightForeArm', (X, -6)), RightHand=Quaternion()), (0, -0.04 * h, -0.025 * h)),
    (22, stance, S0)])
action('Kick', [(1, stance, S0),
    (8, P(stance, RightUpLeg=rot('RightUpLeg', (X, -70)), RightLeg=rot('RightLeg', (X, 95)), Spine1=rot('Spine1', (Z, -10), (X, -4))), (0, 0, 0.01 * h)),
    (13, P(stance, RightUpLeg=rot('RightUpLeg', (X, -88)), RightLeg=rot('RightLeg', (X, 4)), RightFoot=rot('RightFoot', (X, 25)), Spine1=rot('Spine1', (Z, -10), (X, -14)), LeftLeg=rot('LeftLeg', (X, 10))), (0, 0.02 * h, 0.0)),
    (26, stance, S0)])
action('Special', [(1, stance, S0),
    (12, P(OPEN, LeftArm=rot('LeftArm', (Y, -58), (X, -10)), RightArm=rot('RightArm', (Y, 58), (X, -10)), LeftForeArm=rot('LeftForeArm', (X, -30)), RightForeArm=rot('RightForeArm', (X, -30)), Head=rot('Head', (X, -10)), Spine2=rot('Spine2', (X, -6))), (0, 0, 0.01 * h)),
    (22, P(OPEN, LeftArm=rot('LeftArm', (X, -80), (Y, -10)), RightArm=rot('RightArm', (X, -80), (Y, 10)), LeftHand=rot('LeftHand', (X, -60)), RightHand=rot('RightHand', (X, -60)), Spine1=rot('Spine1', (X, 6)), LeftUpLeg=rot('LeftUpLeg', (X, -16)), LeftLeg=rot('LeftLeg', (X, 24))), (0, -0.04 * h, -0.02 * h)),
    (40, stance, S0)])
action('Hit', [(1, stance, S0),
    (4, P(stance, Spine1=rot('Spine1', (X, -16)), Spine2=rot('Spine2', (X, -10)), Head=rot('Head', (X, -18), (Z, 10))), (0, 0.04 * h, -0.01 * h)),
    (16, stance, S0)])
action('Guard', [(1, stance, S0),
    (6, P(stance, LeftArm=rot('LeftArm', (X, -48), (Y, 14)), RightArm=rot('RightArm', (X, -48), (Y, -14)), LeftForeArm=rot('LeftForeArm', (X, -125), (Z, -40)), RightForeArm=rot('RightForeArm', (X, -125), (Z, 40)),
       Head=rot('Head', (X, 12)), Spine1=rot('Spine1', (X, 8)), LeftUpLeg=rot('LeftUpLeg', (X, -10), (Z, 8)), RightUpLeg=rot('RightUpLeg', (X, -6), (Z, -6))), (0, 0.01 * h, -0.025 * h)),
    (18, stance, S0)])
# Victory ends on a cheerful one-arm-up with the other hand on her hip (Studio "Yay!")
action('Victory', [(1, relaxed, (0, 0, 0)),
    (10, P(SOFT, RightArm=rot('RightArm', (Y, 122), (X, -12)), RightForeArm=rot('RightForeArm', (Y, 28)), RightHand=Quaternion(),
       LeftArm=rot('LeftArm', (Y, -38), (X, 12)), LeftForeArm=rot('LeftForeArm', (X, -95), (Z, 55)), LeftHand=rot('LeftHand', (Z, 20)),
       Head=rot('Head', (X, -6), (Y, -6)), Spine1=rot('Spine1', (Y, 4)), RightUpLeg=rot('RightUpLeg', (Y, 4), (X, -4)), RightLeg=rot('RightLeg', (X, 8))), (0, 0, 0.012 * h)),
    (40, P(OPEN, hand('Right', 0.0, 0.0), RightArm=rot('RightArm', (Y, 126), (X, -10)), RightForeArm=rot('RightForeArm', (Y, 32)), RightHand=Quaternion(),
       LeftArm=rot('LeftArm', (Y, -40), (X, 14)), LeftForeArm=rot('LeftForeArm', (X, -100), (Z, 58)), LeftHand=rot('LeftHand', (Z, 20)),
       Head=rot('Head', (X, -8), (Y, -8)), Spine1=rot('Spine1', (Y, 5)), RightUpLeg=rot('RightUpLeg', (Y, 5), (X, -5)), RightLeg=rot('RightLeg', (X, 10))), (0, 0, 0.0))])
# Defeat: drops to her knees, head down
knees = dict(LeftUpLeg=rot('LeftUpLeg', (X, 12)), RightUpLeg=rot('RightUpLeg', (X, 12)), LeftLeg=rot('LeftLeg', (X, 92)), RightLeg=rot('RightLeg', (X, 92)),
             LeftFoot=rot('LeftFoot', (X, 40)), RightFoot=rot('RightFoot', (X, 40)))
action('Defeat', [(1, stance, S0),
    (14, P(SOFT, knees, Spine1=rot('Spine1', (X, 22)), Spine2=rot('Spine2', (X, 14)), Head=rot('Head', (X, 25)),
       LeftArm=rot('LeftArm', (X, -18)), RightArm=rot('RightArm', (X, -18)), LeftForeArm=rot('LeftForeArm', (X, -30)), RightForeArm=rot('RightForeArm', (X, -30))), (0, 0.03 * h, -0.215 * h)),
    (40, P(SOFT, knees, Spine1=rot('Spine1', (X, 26)), Spine2=rot('Spine2', (X, 16)), Head=rot('Head', (X, 30)),
       LeftArm=rot('LeftArm', (X, -20)), RightArm=rot('RightArm', (X, -20)), LeftForeArm=rot('LeftForeArm', (X, -34)), RightForeArm=rot('RightForeArm', (X, -34))), (0, 0.03 * h, -0.22 * h))])
# Transform ends in the "main character" pose: arms open wide, chin up
action('Transform', [(1, stance, S0),
    (20, P(OPEN, LeftArm=rot('LeftArm', (Y, -70), (X, -14)), RightArm=rot('RightArm', (Y, 70), (X, -14)), LeftForeArm=rot('LeftForeArm', (X, -10)), RightForeArm=rot('RightForeArm', (X, -10)), Head=rot('Head', (X, -16)), Spine2=rot('Spine2', (X, -6))), (0, 0, 0.02 * h)),
    (45, P(OPEN, LeftArm=rot('LeftArm', (Y, -76), (X, -16)), RightArm=rot('RightArm', (Y, 76), (X, -16)), LeftForeArm=rot('LeftForeArm', (X, -6)), RightForeArm=rot('RightForeArm', (X, -6)), Head=rot('Head', (X, -18)), Spine2=rot('Spine2', (X, -7)),
       LeftUpLeg=rot('LeftUpLeg', (Y, -5)), RightUpLeg=rot('RightUpLeg', (Y, 5))), (0, 0, 0.0))])
bpy.ops.object.mode_set(mode='OBJECT')

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_skins=True, export_morph=False, export_yup=True, export_apply=False,
                          export_image_format='JPEG', export_jpeg_quality=88)
print('exported', out)
