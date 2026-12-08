# Proof-of-concept auto-rig for the Amy draft (headless Blender).
# Detects joints from the mesh shape, builds a humanoid skeleton with Mixamo-style
# bone names, binds with automatic (heat) weights, keys test combat animations,
# and exports a skinned GLB. A production rig would be done in Mixamo/AccuRIG.
import bpy, bmesh, sys, math
from mathutils import Vector, Matrix, Quaternion

src, out = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
mesh = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
bpy.context.view_layer.objects.active = mesh
mesh.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# clean: weld UV-seam duplicates so shading and weights are continuous; smooth shading
bm = bmesh.new(); bm.from_mesh(mesh.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0015)
bm.to_mesh(mesh.data); bm.free()
for p in mesh.data.polygons: p.use_smooth = True
mesh.data.name = 'Amy_Body'; mesh.name = 'Amy'

V = [mesh.matrix_world @ v.co for v in mesh.data.vertices]
zs = [v.z for v in V]; z0, z1 = min(zs), max(zs); H = z1 - z0
print('height', H, 'verts', len(V))

def slice_(z, band=0.012):
    return [v for v in V if abs(v.z - z) < band * H]

# crotch: lowest height where there is mesh near the centre line (legs have merged)
crotch = None
for i in range(10, 70):
    z = z0 + H * i / 100
    if any(abs(v.x) < 0.012 * H and abs(v.y) < 0.06 * H for v in slice_(z, 0.006)):
        crotch = z; break
crotch = crotch or z0 + 0.46 * H
# hands: furthest vertices left/right
right_tip = min(V, key=lambda v: v.x); left_tip = max(V, key=lambda v: v.x)
# neck: narrowest torso slice in the upper body (ignoring arms by staying near centre)
best = None
for i in range(70, 92):
    z = z0 + H * i / 100
    s = [v for v in slice_(z, 0.006) if abs(v.x) < 0.12 * H]
    if len(s) < 6: continue
    w = max(v.x for v in s) - min(v.x for v in s)
    if best is None or w < best[0]: best = (w, z)
neck = best[1] if best else z0 + 0.82 * H
shoulder_z = neck - 0.045 * H
chest = [v for v in slice_(shoulder_z - 0.06 * H, 0.01) if abs(v.x) < 0.16 * H]
half_torso = (max(v.x for v in chest) - min(v.x for v in chest)) / 2 if chest else 0.1 * H
# leg centres at knee height
knee_z = z0 + (crotch - z0) * 0.52
def leg_centre(sign):
    s = [v for v in slice_(knee_z, 0.01) if v.x * sign > 0]
    return Vector((sum(v.x for v in s) / len(s), sum(v.y for v in s) / len(s), knee_z)) if s else Vector((sign * 0.06 * H, 0, knee_z))
lk, rk = leg_centre(1), leg_centre(-1)
print('crotch', crotch - z0, 'neck', neck - z0, 'half_torso', half_torso, 'tips', left_tip, right_tip)

# ---------- skeleton ----------
arm_obj = bpy.data.objects.new('Armature', bpy.data.armatures.new('Armature'))
bpy.context.scene.collection.objects.link(arm_obj)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode='EDIT')
eb = arm_obj.data.edit_bones
def bone(name, head, tail, parent=None, connect=False):
    b = eb.new(name); b.head = head; b.tail = tail
    if parent: b.parent = eb[parent]; b.use_connect = connect
    return b
hips_z = crotch + 0.04 * H
bone('Hips', (0, 0, hips_z), (0, 0, hips_z + 0.06 * H))
bone('Spine', (0, 0, hips_z + 0.06 * H), (0, 0, hips_z + 0.13 * H), 'Hips', True)
bone('Spine1', (0, 0, hips_z + 0.13 * H), (0, 0, hips_z + 0.21 * H), 'Spine', True)
bone('Spine2', (0, 0, hips_z + 0.21 * H), (0, 0, neck - 0.01 * H), 'Spine1', True)
bone('Neck', (0, 0, neck - 0.01 * H), (0, 0, neck + 0.04 * H), 'Spine2', True)
bone('Head', (0, 0, neck + 0.04 * H), (0, 0, z1), 'Neck', True)
for side, tip, kc in (('Left', left_tip, lk), ('Right', right_tip, rk)):
    s = 1 if side == 'Left' else -1
    sh = Vector((s * half_torso * 0.82, 0, shoulder_z))
    bone(f'{side}Shoulder', (s * 0.02 * H, 0, shoulder_z + 0.01 * H), sh, 'Spine2')
    wrist = tip + (sh - tip).normalized() * 0.085 * H
    elbow = sh.lerp(wrist, 0.5) + Vector((0, 0.015 * H, 0))
    bone(f'{side}Arm', sh, elbow, f'{side}Shoulder', True)
    bone(f'{side}ForeArm', elbow, wrist, f'{side}Arm', True)
    bone(f'{side}Hand', wrist, tip, f'{side}ForeArm', True)
    hipj = Vector((kc.x * 0.95, kc.y, crotch + 0.02 * H))
    ankle = Vector((kc.x * 1.05, kc.y + 0.01 * H, z0 + 0.05 * H))
    knee = Vector((kc.x, kc.y - 0.012 * H, knee_z))
    bone(f'{side}UpLeg', hipj, knee, 'Hips')
    bone(f'{side}Leg', knee, ankle, f'{side}UpLeg', True)
    bone(f'{side}Foot', ankle, Vector((kc.x * 1.05, kc.y - 0.07 * H, z0 + 0.012 * H)), f'{side}Leg', True)
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- bind with automatic weights ----------
bpy.ops.object.select_all(action='DESELECT')
mesh.select_set(True); arm_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
unweighted = sum(1 for v in mesh.data.vertices if not v.groups or max(g.weight for g in v.groups) < 0.01)
print('unweighted verts', unweighted, 'of', len(mesh.data.vertices))

# ---------- test animations ----------
FPS = 30
bpy.context.scene.render.fps = FPS
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode='POSE')
pb = arm_obj.pose.bones
def rest3(name): return arm_obj.data.bones[name].matrix_local.to_3x3()
def rot(name, axis, deg):
    """rotate a bone about an armature-space axis (Z up, -Y = her front, -X = her right)"""
    M = rest3(name)
    q = Quaternion(axis, math.radians(deg))
    return (M.inverted() @ q.to_matrix() @ M).to_quaternion()

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
def key_pose(frame, pose, hips_off=(0, 0, 0)):
    for b in pb:
        b.rotation_mode = 'QUATERNION'
        b.rotation_quaternion = pose.get(b.name, Quaternion())
        b.keyframe_insert('rotation_quaternion', frame=frame)
    pb['Hips'].location = Vector(hips_off)
    pb['Hips'].keyframe_insert('location', frame=frame)

def action(name, keys, loop=False):
    act = bpy.data.actions.new(name)
    arm_obj.animation_data_create(); arm_obj.animation_data.action = act
    for f, pose, off in keys: key_pose(f, pose, off)
    tr = arm_obj.animation_data.nla_tracks.new(); tr.name = name
    tr.strips.new(name, int(keys[0][0]), act)
    arm_obj.animation_data.action = None
    return act

# fighting stance base: arms down to the sides from the A-pose, fists up a little
stance = {
    'LeftArm': rot('LeftArm', Y, 28), 'RightArm': rot('RightArm', Y, -28),
    'LeftForeArm': rot('LeftForeArm', X, -55), 'RightForeArm': rot('RightForeArm', X, -55),
    'Spine1': rot('Spine1', Z, -8),
}
def P(**kw):
    d = dict(stance); d.update(kw); return d
breath_in = P(Spine2=rot('Spine2', X, -3), Head=rot('Head', X, 2))
action('Idle', [(1, stance, (0, 0, 0)), (31, breath_in, (0, 0, 0.004)), (61, stance, (0, 0, 0))], loop=True)
action('Punch', [(1, stance, (0, 0, 0)),
    (6, P(Spine1=rot('Spine1', Z, 14), RightArm=rot('RightArm', Y, -10), RightForeArm=rot('RightForeArm', X, -70)), (0, 0.01, 0)),
    (11, P(Spine1=rot('Spine1', Z, -24), RightArm=rot('RightArm', X, -80), RightForeArm=rot('RightForeArm', X, -5)), (0, -0.04, 0)),
    (20, stance, (0, 0, 0))])
action('Kick', [(1, stance, (0, 0, 0)),
    (8, P(RightUpLeg=rot('RightUpLeg', X, -55), RightLeg=rot('RightLeg', X, 70)), (0, 0, 0.02)),
    (13, P(RightUpLeg=rot('RightUpLeg', X, -80), RightLeg=rot('RightLeg', X, 5), Spine1=rot('Spine1', X, -10)), (0, 0, 0.03)),
    (24, stance, (0, 0, 0))])
action('Special', [(1, stance, (0, 0, 0)),
    (12, P(LeftArm=rot('LeftArm', Y, -60), RightArm=rot('RightArm', Y, 60), Head=rot('Head', X, -12)), (0, 0, 0.03)),
    (22, P(LeftArm=rot('LeftArm', X, -75), RightArm=rot('RightArm', X, -75), LeftForeArm=Quaternion(), RightForeArm=Quaternion()), (0, -0.05, 0)),
    (40, stance, (0, 0, 0))])
action('Hit', [(1, stance, (0, 0, 0)),
    (4, P(Spine1=rot('Spine1', X, -16), Spine2=rot('Spine2', X, -10), Head=rot('Head', X, -18)), (0, 0.05, 0)),
    (16, stance, (0, 0, 0))])
action('Guard', [(1, stance, (0, 0, 0)),
    (6, P(LeftArm=rot('LeftArm', X, -55), RightArm=rot('RightArm', X, -55), LeftForeArm=rot('LeftForeArm', Z, 70), RightForeArm=rot('RightForeArm', Z, -70)), (0, 0.01, -0.02)),
    (18, stance, (0, 0, 0))])
action('Victory', [(1, stance, (0, 0, 0)),
    (10, P(RightArm=rot('RightArm', Y, 110), RightForeArm=rot('RightForeArm', X, -20), Head=rot('Head', X, -8)), (0, 0, 0.02)),
    (40, P(RightArm=rot('RightArm', Y, 115), RightForeArm=rot('RightForeArm', X, -30), Head=rot('Head', X, -10)), (0, 0, 0.02))])
action('Defeat', [(1, stance, (0, 0, 0)),
    (14, P(Spine1=rot('Spine1', X, 30), Spine2=rot('Spine2', X, 20), Head=rot('Head', X, 25),
           LeftUpLeg=rot('LeftUpLeg', X, -70), RightUpLeg=rot('RightUpLeg', X, -70), LeftLeg=rot('LeftLeg', X, 120), RightLeg=rot('RightLeg', X, 120)), (0, 0, -0.32 * H)),
    (40, P(Spine1=rot('Spine1', X, 34), Spine2=rot('Spine2', X, 22), Head=rot('Head', X, 30),
           LeftUpLeg=rot('LeftUpLeg', X, -72), RightUpLeg=rot('RightUpLeg', X, -72), LeftLeg=rot('LeftLeg', X, 125), RightLeg=rot('RightLeg', X, 125)), (0, 0, -0.33 * H))])
action('Transform', [(1, stance, (0, 0, 0)),
    (20, P(LeftArm=rot('LeftArm', Y, -75), RightArm=rot('RightArm', Y, 75), LeftForeArm=Quaternion(), RightForeArm=Quaternion(), Head=rot('Head', X, -20)), (0, 0, 0.06)),
    (45, P(LeftArm=rot('LeftArm', Y, -80), RightArm=rot('RightArm', Y, 80), LeftForeArm=Quaternion(), RightForeArm=Quaternion(), Head=rot('Head', X, -22)), (0, 0, 0.08))])
bpy.ops.object.mode_set(mode='OBJECT')

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_skins=True, export_morph=False, export_yup=True, export_apply=False)
print('exported', out)
