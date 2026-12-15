# Build a cast member's game model from Amber's Tripo export (headless Blender: `pip install bpy`).
#
#   python3 tools/build_cast_model.py <export.glb|fbx> <out.glb> <character id>
#
# Same clean-up as Amy's base (tools/build_amy_base.py, which stays as it is for her dress-up base):
# web-sized textures (2048 px JPEG, no repaint), 4 bone influences, vertices the exporter parked on
# 'neutral_bone' re-weighted, HeadTop_End on the skull. Then two things only the cast gets:
#
# 1. Their own move set. Nobody kicks or boxes in this game: it's unhinged, not violent. They throw
#    things, fire blasts from an open palm, wave people off, and strike a pose. Clip names:
#      Idle      standing with arms down (not Tripo's A-shape), weight on one hip, breathing
#      Blast     one open palm thrown forward (the 2D attack art's pose)          -> punch
#      Cast      both palms forward, stepping in                                   -> cast
#      Throw     overhand toss (projectile props leave the hand at the release)    -> throw
#      Dismiss   head turned away, "talk to the hand"                              -> kick (no kicks)
#      Flourish  big sweep up and out, then both hands forward                     -> signature/ultimate
#      Guard     forearms up, hands open (shielding, not a boxing guard)
#      Hit       flinch back, hand to chest
#      Victory   hand on hip, chin up, little wave
#      Defeat    sinks to her/his knees, head down
#    STYLE picks the standing attitude: 'hip' (hand on hip), 'relaxed', 'boss' (looming).
#
# 2. A prop in the left hand (the right hand is free to throw and blast), modelled here and parented
#    to the hand bone so it moves with the hand in every clip. Node names start with Prop_.
#
# Heights are read from data/characterHeights.js so props are real-world sized on every body.
import bpy, bmesh, sys, math, re, os
from mathutils import Vector, Quaternion, Matrix, kdtree

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
src, out, CID = args[:3]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# id: (name prefix, standing style, prop)
CAST = {
    'jade':          ('Jade',      'hip',     'bag'),
    'chloe':         ('Chloe',     'relaxed', 'phone_pink'),
    'love_bomber':   ('Adrian',    'relaxed', 'heart_bomb'),
    'malik':         ('Malik',     'relaxed', None),        # Dec 13: Amber's Tripo model (Malik.zip)
    'body_bag':      ('Reggie',    'relaxed', None),        # Dec 13: True Crime Date (ChatGPT review roster; face on hold)
    'normal_fake':   ('Evan',      'relaxed', None),        # Dec 13: clean Evan (no mask or lightning: both are game-side)
    'two_am':        ('Jay',       'relaxed', None),        # Dec 13: Amber's Tripo model, rebuilt from Jay_Left_Eye_Approved (both eyes match), The 2 A.M. Summoner
    # Dec 13: the rest of the red flags from ChatGPT's review roster (SLTS2_Review_Roster_With_Latest_Hair);
    # Blake's face is still on ChatGPT's hold list (body test), like Reggie's
    'preference':                ('Connor',   'relaxed', None),
    'house_date':                ('Terrence', 'relaxed', None),
    'broke_dreamer':             ('Joey',     'relaxed', None),
    'millionaire':               ('Marquis',  'relaxed', None),
    'coworker':                  ('Ethan',    'relaxed', None),
    'dark_humor':                ('Derrick',  'relaxed', None),
    'old_young':                 ('Victor',   'relaxed', None),
    'lucien_reservation_mirage': ('Lucien',   'relaxed', None),
    'nico_boundary_pusher':      ('Roman',    'relaxed', None),   # the roster file labelled "Roman" is Nico Hart (Amber, Dec 14)
    'blake_disruptor':           ('Blake',    'relaxed', None),
    'julian_softboi_savior':     ('Julian',   'relaxed', None),
    'simone_brooks': ('Simone',    'relaxed', 'clipboard'),
    'camila_reyes':  ('Camila',    'hip',     'phone_rose'),
    'ivy_mercer':    ('Ivy',       'relaxed', 'notebook'),
    'algorithm':     ('Algorithm', 'boss',    'phone_glow'),
    'pattern':       ('Pattern',   'boss',    None),   # its chains and heart glow stay game-side effects
    # Amy herself (Dec 12): regular Amy (her everyday outfit baked in), the dress-up base the closet
    # pieces fit on, and Goddess Amy. She gets the same move set plus her own Punch, a REAL Kick
    # (Kick of Discernment stays a kick, Amber's call) and a Transform pose.
    'amy':           ('Amy',       'relaxed', None),
    'amy_dressup':   ('Amy',       'relaxed', None),
    'goddess_amy':   ('Goddess',   'relaxed', None),
}
AMY_FAMILY = {'amy', 'amy_dressup', 'goddess_amy'}
NAME, STYLE, PROP = CAST.get(CID, (CID.title(), 'relaxed', None))
HKEY = {'amy_dressup': 'amy'}.get(CID, CID)
heights = dict(re.findall(r"(\w+):\s*(\d+)", open(os.path.join(ROOT, 'data/characterHeights.js')).read().split('};')[0]))
HEIGHT_CM = int(heights.get(HKEY, 170))
TEX = 2048

bpy.ops.wm.read_factory_settings(use_empty=True)
if src.lower().endswith(('.glb', '.gltf')): bpy.ops.import_scene.gltf(filepath=src)
else: bpy.ops.import_scene.fbx(filepath=src)
arm_obj = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
mesh = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
arm_obj.name = f'{NAME}_Rig'
mesh.name = f'{NAME}_Body'; mesh.data.name = f'{NAME}_Body'
for p in mesh.data.polygons: p.use_smooth = True
if mesh.data.materials: mesh.data.materials[0].name = f'{NAME}_Skin'

# ---------- clean-up (same as Amy's base) ----------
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
    near = weighted[kd.find(v.co)[1]]
    for g in near.groups: mesh.vertex_groups[g.group].add([v.index], g.weight, 'REPLACE')
    fixed += 1
print('unweighted vertices fixed:', fixed)

# Long coats, skirt trains and hair sometimes carry a little arm weight from the auto-rig, so raising an
# arm drags a strip of fabric up with it (Ivy's train did that). A vertex more than ~7 cm from the arm loses
# its arm weights; what's left is renormalized (or goes to the nearest bone that isn't the arm). Characters in
# LONG_SLEEVES (drapes that hang well off the arm) only lose it where the vertex is nearer the rest of the body.
LONG_SLEEVES = {'goddess_amy', 'camila_reyes', 'two_am',   # two_am: Jay's baggy hoodie sleeves sit well off the arm
                # Dec 13 roster: jacket and coat sleeves sit more than 7 cm off the arm bone, so the strict rule
                # unhooked them and they smeared behind the hand on Cast (filmed in battle before this change)
                'preference', 'house_date', 'broke_dreamer', 'millionaire', 'coworker', 'dark_humor', 'old_young',
                'lucien_reservation_mirage', 'nico_boundary_pusher', 'blake_disruptor', 'julian_softboi_savior'}
def _strip_far_arm_weights():
    import mathutils.geometry as G
    bones = arm_obj.data.bones; mw = arm_obj.matrix_world; mi = mesh.matrix_world.inverted()
    Hm = max((mesh.matrix_world @ v.co).z for v in mesh.data.vertices) - min((mesh.matrix_world @ v.co).z for v in mesh.data.vertices)
    tol = 0.07 * Hm / (int(dict(re.findall(r"(\w+):\s*(\d+)", open(os.path.join(ROOT, 'data/characterHeights.js')).read().split('};')[0])).get(HKEY, 170)) / 100)
    total = 0
    for side in ('Left', 'Right'):
        names = [n for n in (f'mixamorig:{side}Arm', f'mixamorig:{side}ForeArm', f'mixamorig:{side}Hand') if n in bones]
        names += [b_.name for b_ in bones if b_.name.startswith(f'mixamorig:{side}Hand') and b_.name not in names]
        segs = [(mw @ bones[n].head_local, mw @ bones[n].tail_local) for n in names]
        # the rest of the body: legs, hips, spine, neck, head (not either arm)
        body = [(mw @ b_.head_local, mw @ b_.tail_local) for b_ in bones if b_.name.startswith('mixamorig:') and not any(k in b_.name for k in ('Shoulder', 'Arm', 'Hand')) and 'End' not in b_.name]
        tip = max((bones[n] for n in names if 'Middle' in n), key=lambda b_: len(b_.name), default=None)
        gidx = {mesh.vertex_groups[n].index for n in names if n in mesh.vertex_groups}
        if not gidx: continue
        for v in mesh.data.vertices:
            arm_w = [g for g in v.groups if g.group in gidx and g.weight > 0]
            if not arm_w: continue
            co = mesh.matrix_world @ v.co
            dist = lambda ss: min((co - G.intersect_point_line(co, a, b_)[0]).length if 0 <= G.intersect_point_line(co, a, b_)[1] <= 1 else min((co - a).length, (co - b_).length) for a, b_ in ss)
            d = dist(segs)
            # keep it if it's near the arm, or nearer the arm than anything else (long sleeves and drapes hang off
            # the arm and must follow it; a skirt train or hair that happens to carry arm weight must not)
            if d <= tol: continue
            # Goddess Amy's long sleeve drapes hang off her arms and must keep following them: for her, only
            # strip what is nearer the rest of the body than the arm (skirt, hair). Everyone else: strict.
            if CID in LONG_SLEEVES and d <= dist(body): continue
            for g in arm_w: mesh.vertex_groups[g.group].remove([v.index])
            rest_ = [g for g in v.groups if g.weight > 0]
            tw = sum(g.weight for g in rest_)
            if tw > 0:
                for g in rest_: mesh.vertex_groups[g.group].add([v.index], g.weight / tw, 'REPLACE')
            else:
                mesh.vertex_groups.get('mixamorig:Spine').add([v.index], 1.0, 'REPLACE')
            total += 1
    print('far-from-arm vertices cleaned:', total)
_strip_far_arm_weights()

for img in bpy.data.images:
    if img.size[0] == 0: _ = img.pixels[0]
    if max(img.size) > TEX:
        k = TEX / max(img.size)
        img.scale(max(1, round(img.size[0] * k)), max(1, round(img.size[1] * k)))
    img.file_format = 'JPEG'

WV = [mesh.matrix_world @ v.co for v in mesh.data.vertices]
H = max(v.z for v in WV) - min(v.z for v in WV)
U = H / (HEIGHT_CM / 100)          # model units per real metre
print('height', round(H, 4), 'verts', len(WV), 'canon cm', HEIGHT_CM)

bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode='EDIT')
b = arm_obj.data.edit_bones['mixamorig:HeadTop_End']
inv = arm_obj.matrix_world.inverted(); head = arm_obj.matrix_world @ b.head
top = max(v.z for v in WV)
if CID in AMY_FAMILY:
    # Amy's afro (and Goddess Amy's crown) sit above her skull, and her canon height is soles to skull.
    # On her bald Tripo base, HeadTop_End is at 96.4% of the scalp height, so scale up from it instead.
    z0 = min(v.z for v in WV)
    top = z0 + (head.z - z0) / 0.964
b.head = inv @ Vector((head.x, head.y, top)); b.tail = inv @ Vector((head.x, head.y, top + 0.03))
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- rig helpers ----------
P_ = 'mixamorig:'
def B(n): return P_ + n
def rest3(name): return arm_obj.data.bones[B(name)].matrix_local.to_3x3()
def wpos(name, tail=False):
    bn = arm_obj.data.bones[B(name)]
    return arm_obj.matrix_world @ (bn.tail_local if tail else bn.head_local)
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))

def rot(name, *turns):
    """Turns about armature axes (Z up, -Y = front, +X = the character's left), applied in order."""
    q = Quaternion()
    for axis, deg in turns: q = Quaternion(axis, math.radians(deg)) @ q
    M = rest3(name)
    return (M.inverted() @ q.to_matrix() @ M).to_quaternion()

def hips(v): return rest3('Hips').inverted() @ Vector(v)

# ---------- arm IK ----------
# Arms are posed by where the hand should be (relative to the shoulder, in arm lengths) and which way
# the elbow points, then solved per body, so hand-on-hip lands on THIS character's hip whatever their
# proportions. Torso, head and legs are posed by turns as before.
def apos(name): return arm_obj.data.bones[B(name)].head_local.copy()
CHILD = {'Arm': 'ForeArm', 'ForeArm': 'Hand', 'Hand': 'HandMiddle1'}
def rest_vec(side, bone): return apos(f'{side}{CHILD[bone]}') - apos(f'{side}{bone}')

def aim(side, bone, parent_posed, parent_rest, target_dir, thumb_to=None):
    Rrest = rest3(f'{side}{bone}')
    C = parent_posed @ parent_rest.inverted() @ Rrest
    cur = (parent_posed @ parent_rest.inverted()) @ rest_vec(side, bone)
    q = cur.rotation_difference(target_dir.normalized()).to_matrix()
    posed = q @ C
    if thumb_to is not None:
        tv = (q @ parent_posed @ parent_rest.inverted()) @ (apos(f'{side}HandThumb1') - apos(f'{side}Hand'))
        n = target_dir.normalized()
        a_ = (tv - n * tv.dot(n)).normalized(); b_ = (thumb_to - n * thumb_to.dot(n))
        if b_.length > 1e-4:
            b_.normalize(); ang = math.atan2(n.dot(a_.cross(b_)), a_.dot(b_))
            posed = Matrix.Rotation(ang, 3, n) @ posed
    return (C.inverted() @ posed).to_quaternion(), posed

LEN = {s_: (rest_vec(s_, 'Arm').length, rest_vec(s_, 'ForeArm').length) for s_ in ('Left', 'Right')}
def sgn(side): return 1 if side == 'Left' else -1
def V(side, out, front, up):
    """Offset from the shoulder in arm lengths: out = away from the body's midline, front, up."""
    l1, l2 = LEN[side]
    return Vector((sgn(side) * out, -front, up)) * (l1 + l2)

def ik(side, target, pole, hand_dir=None, thumb_to=None):
    """Hand at target (armature space), elbow toward pole (a direction). Returns pose entries."""
    S = apos(f'{side}Arm'); l1, l2 = LEN[side]
    t = target - S; d = min(max(t.length, abs(l1 - l2) + 1e-4), (l1 + l2) * 0.995); tn = t.normalized()
    A = math.acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))))
    pp = pole - tn * pole.dot(tn)
    pp = pp.normalized() if pp.length > 1e-5 else Vector((0, 0, -1))
    up_dir = tn * math.cos(A) + pp * math.sin(A)
    elbow = S + up_dir * l1; wrist = S + tn * d
    sh_rest = rest3(f'{side}Shoulder')
    qa, Pa = aim(side, 'Arm', sh_rest, sh_rest, up_dir)
    qf, Pf = aim(side, 'ForeArm', Pa, rest3(f'{side}Arm'), wrist - elbow)
    qh, _ = aim(side, 'Hand', Pf, rest3(f'{side}ForeArm'), hand_dir if hand_dir is not None else (wrist - elbow), thumb_to)
    return {f'{side}Arm': qa, f'{side}ForeArm': qf, f'{side}Hand': qh}

def reach(side, out, front, up, pole, hand_dir=None, thumb_to=None):
    return ik(side, apos(f'{side}Arm') + V(side, out, front, up), pole, hand_dir, thumb_to)

def mid(side): return Vector((-sgn(side), 0, 0))           # toward the midline
def outv(side, x=1.0, y=0.0, z=0.0): return Vector((sgn(side) * x, y, z))
BACK, DOWN, UP, FRONT = Vector((0, 1, 0)), Vector((0, 0, -1)), Vector((0, 0, 1)), Vector((0, -1, 0))

def hang(side, sway=0.0):
    return reach(side, 0.09, 0.03 + sway, -0.965, BACK, hand_dir=Vector((sgn(side) * 0.08, -0.12, -1)), thumb_to=FRONT)
def on_hip(side):
    hp = apos(f'{side}UpLeg'); U_ = H / (HEIGHT_CM / 100)
    tgt = hp + Vector((sgn(side) * 0.085 * U_, 0.005 * U_, 0.105 * U_))
    return ik(side, tgt, outv(side, 1, 0.45, 0), hand_dir=Vector((-sgn(side) * 0.25, -0.55, -0.8)))

FINGERS = ('Index', 'Middle', 'Ring', 'Pinky')
def hand(side, curl=1.0, thumb=1.0, spread=0.0):
    s = sgn(side)
    d = {}
    for n, f in enumerate(FINGERS):
        fan = (n - 1.5) * spread * 6
        for j, deg in ((1, 62), (2, 85), (3, 55)):
            d[f'{side}Hand{f}{j}'] = rot(f'{side}Hand{f}{j}', (Y, s * deg * curl), *(((X, fan),) if j == 1 and spread else ()))
    d[f'{side}HandThumb1'] = rot(f'{side}HandThumb1', (Z, -s * 25 * thumb), (Y, s * 10 * thumb))
    d[f'{side}HandThumb2'] = rot(f'{side}HandThumb2', (Y, s * 35 * thumb))
    d[f'{side}HandThumb3'] = rot(f'{side}HandThumb3', (Y, s * 30 * thumb))
    return d

GRIP = {'bag': 0.9, 'phone_pink': 0.5, 'phone_rose': 0.5, 'phone_glow': 0.5, 'heart_bomb': 0.6, 'clipboard': 0.55, 'notebook': 0.5}
L_HOLD = hand('Left', GRIP.get(PROP, 0.3), 0.55 if PROP else 0.3)
R_SOFT, L_SOFT = hand('Right', 0.32, 0.3), hand('Left', 0.32, 0.3)
R_OPEN, L_OPEN = hand('Right', 0.03, 0.0, spread=1), hand('Left', 0.03, 0.0, spread=1)
L_KEEP = L_HOLD if PROP else L_SOFT

def P(*bases, **kw):
    d = {}
    for b_ in bases: d.update(b_)
    d.update(kw); return d

h = H / 0.976

# where the left (prop) hand rests
if PROP and (PROP.startswith('phone') or PROP == 'notebook'):   # held up in front of the chest, screen/pages toward the face
    LEFT_REST = reach('Left', -0.1, 0.44, -0.36, outv('Left', 0.6, 0.3, -1), hand_dir=Vector((0.2, -0.45, 0.88)), thumb_to=outv('Left'))
else:
    LEFT_REST = hang('Left')
RIGHT_REST = on_hip('Right') if STYLE == 'hip' else hang('Right')

# weight on the right leg, left knee eased; shoulders counter the hips
CONTRA = dict(Spine=rot('Spine', (Y, -3)), Spine1=rot('Spine1', (Y, 2)), Spine2=rot('Spine2', (Y, 1.5)),
              LeftUpLeg=rot('LeftUpLeg', (Y, 3), (X, -5)), LeftLeg=rot('LeftLeg', (X, 11)), LeftFoot=rot('LeftFoot', (X, -4)),
              RightUpLeg=rot('RightUpLeg', (Y, -2)))
HIPOFF = (-0.012 * h, 0, -0.004 * h)
if STYLE == 'boss':
    BASE = P(R_SOFT, L_KEEP, LEFT_REST, reach('Right', 0.22, 0.08, -0.9, BACK, hand_dir=Vector((-0.2, -0.2, -1)), thumb_to=FRONT),
             Spine=rot('Spine', (X, 5)), Spine1=rot('Spine1', (X, 5)), Spine2=rot('Spine2', (X, 3)), Neck=rot('Neck', (X, -4)), Head=rot('Head', (X, -6)),
             LeftUpLeg=rot('LeftUpLeg', (Y, -4), (X, -4)), RightUpLeg=rot('RightUpLeg', (Y, 4), (X, -4)), LeftLeg=rot('LeftLeg', (X, 8)), RightLeg=rot('RightLeg', (X, 8)))
    if not PROP: BASE.update(reach('Left', 0.22, 0.08, -0.9, BACK, hand_dir=Vector((0.2, -0.2, -1)), thumb_to=FRONT))
    BASEOFF = (0, 0, -0.01 * h)
else:
    BASE = P(R_SOFT, L_KEEP, LEFT_REST, RIGHT_REST, CONTRA, Head=rot('Head', (Y, 4), (X, -2)))
    BASEOFF = HIPOFF

# Amy (Dec 12, Amber): her standing pose is the "moe" pose from Mixamo (Female Standing Pose, the one on
# Calamity War's select screen); every hand-keyed move starts and ends in it. Her Punch, Kick, Hit and
# Victory are real Mixamo motion (below, after the clips).
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
MX = os.path.join(ROOT, 'assets/3d/anim/mixamo') + '/'
if CID in AMY_FAMILY:
    import mixamo_retarget as MR
    MOE, MOEOFF = MR.pose_of(arm_obj, MX + 'Female_Standing_Pose.fbx', 1)
    # Amber: the moe pose is a picture / victory pose, NOT how she stands mid-fight. In battle she idles
    # in a ready stance (BATTLE_IDLE, real Mixamo motion); the moe pose is her Studio "Chill" pose ('Pose').
    BATTLE_IDLE = os.environ.get('AMY_BATTLE_IDLE', 'Offensive_Idle.fbx')
    IDLE_KEYS = MR.clip_frames(arm_obj, MX + BATTLE_IDLE)
    READY, READYOFF = IDLE_KEYS[0][1], IDLE_KEYS[0][2]
    bpy.context.view_layer.objects.active = arm_obj
    # The hand-keyed moves are still built on the neutral stance (BASE): the moe pose has her pelvis
    # cocked, and a move that resets only some bones on top of it would tip her over. Each move starts and
    # ends in the moe pose instead (action() swaps those keys), and her Idle is the moe pose itself.

def breathe(pose, k=1.0):
    return P(pose, Spine1=pose.get('Spine1', Quaternion()) @ rot('Spine1', (X, -1.6 * k)),
             Spine2=pose.get('Spine2', Quaternion()) @ rot('Spine2', (X, -2.2 * k)),
             Head=pose.get('Head', Quaternion()) @ rot('Head', (X, 1.2 * k)))
def sway(pose, deg):
    return P(pose, Spine=pose.get('Spine', Quaternion()) @ rot('Spine', (Y, deg)), Head=pose.get('Head', Quaternion()) @ rot('Head', (Z, deg * 1.4)))

# ---------- props ----------
def mat(name, rgb, rough=0.45, metal=0.0, emit=None):
    m = bpy.data.materials.new(f'{NAME}_{name}'); m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*rgb, 1); bsdf.inputs['Roughness'].default_value = rough; bsdf.inputs['Metallic'].default_value = metal
    if emit:
        bsdf.inputs['Emission Color'].default_value = (*emit, 1); bsdf.inputs['Emission Strength'].default_value = 1.2
    return m

def box(name, size, m, bevel=0.0, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=seg, affect='EDGES', profile=0.5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = bool(bevel)
    return o

def torus(name, R, r, m, arc=1.0):
    bm = bmesh.new(); N, n = 20, 6
    rings = []
    for i in range(N + 1 if arc < 1 else N):
        a = math.pi * 2 * arc * i / N
        c = Vector((math.cos(a) * R, 0, math.sin(a) * R)); t = Vector((math.cos(a), 0, math.sin(a)))
        rings.append([bm.verts.new(c + t * math.cos(2 * math.pi * j / n) * r + Vector((0, 1, 0)) * math.sin(2 * math.pi * j / n) * r) for j in range(n)])
    for i in range(len(rings) - (1 if arc < 1 else 0)):
        a_, b_ = rings[i], rings[(i + 1) % len(rings)]
        for j in range(n): bm.faces.new((a_[j], a_[(j + 1) % n], b_[(j + 1) % n], b_[j]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    return o

def star(name, R, depth, m):
    bm = bmesh.new(); pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5; r = R if i % 2 == 0 else R * 0.45
        pts.append(bm.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
    f = bm.faces.new(pts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, -depth, 0), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    return o

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    return o

def make_prop(kind):
    """Builds the prop in metres, centred on its grip point: +Z along the fingers (hand direction),
    +Y out of the palm. Returns the object; it is scaled to the body afterwards."""
    if kind.startswith('phone'):
        case_rgb, screen = {'phone_pink': ((0.95, 0.45, 0.7), (0.05, 0.05, 0.08)),
                            'phone_rose': ((0.85, 0.55, 0.5), (0.05, 0.05, 0.08)),
                            'phone_glow': ((0.06, 0.04, 0.1), (0.62, 0.32, 1.0))}[kind]
        glow = kind == 'phone_glow'
        c = box('Prop_Phone', (0.074, 0.009, 0.152), mat('PhoneCase', case_rgb, 0.35, 0.3 if not glow else 0.1), bevel=0.006)
        s = box('Prop_PhoneScreen', (0.066, 0.002, 0.142), mat('PhoneScreen', screen, 0.1, 0, emit=screen if glow else (0.25, 0.3, 0.45)))
        s.location = (0, 0.0048, 0)
        parts = [c, s]
        if glow:   # lit on both faces so it reads from any angle
            s2 = box('Prop_PhoneScreen2', (0.066, 0.002, 0.142), s.data.materials[0]); s2.location = (0, -0.0048, 0); parts.append(s2)
        else:
            cam = box('Prop_PhoneCam', (0.022, 0.003, 0.022), mat('PhoneCam', (0.05, 0.05, 0.06), 0.2, 0.0), bevel=0.004); cam.location = (-0.018, -0.0055, 0.052); parts.append(cam)
        o = join(parts, 'Prop_Phone'); o.location = (0, 0.012, 0.02); return o, 0.0
    if kind == 'bag':
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:   # a tote: narrower at the top
            k_ = 0.82 if v.co.z > 0 else 1.0
            v.co = Vector((v.co.x * 0.27 * k_, v.co.y * 0.1, v.co.z * 0.2))
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.01, segments=2, affect='EDGES', profile=0.5)
        me = bpy.data.meshes.new('Prop_Bag'); bm.to_mesh(me); bm.free()
        body = bpy.data.objects.new('Prop_Bag', me); bpy.context.scene.collection.objects.link(body)
        me.materials.append(mat('Bag', (0.42, 0.15, 0.4), 0.42))
        for p_ in me.polygons: p_.use_smooth = True
        body.location = (0, 0, 0.155 + 0.1)
        gold = mat('Gold', (1.0, 0.8, 0.3), 0.35, 0.0)
        band = box('Prop_BagBand', (0.236, 0.104, 0.018), gold, bevel=0.004); band.location = (0, 0, 0.155 + 0.17)
        clasp = box('Prop_BagClasp', (0.03, 0.108, 0.026), gold, bevel=0.005); clasp.location = (0, 0, 0.155 + 0.15)
        h1 = torus('Prop_BagHandle', 0.07, 0.007, gold, arc=0.5); h1.location = (0, 0.0, 0.155 + 0.2)
        o = join([body, band, clasp, h1], 'Prop_Bag')
        o.location = (0, 0, 0); return o, 'hang'
    if kind == 'clipboard':
        board = box('Prop_Clipboard', (0.23, 0.007, 0.31), mat('Board', (0.12, 0.08, 0.07), 0.55), bevel=0.005)
        paper = box('Prop_Paper', (0.20, 0.002, 0.25), mat('Paper', (0.97, 0.96, 0.92), 0.8)); paper.location = (0, 0.0045, -0.015)
        clip = box('Prop_Clip', (0.09, 0.016, 0.035), mat('Gold', (1.0, 0.8, 0.3), 0.35, 0.0), bevel=0.005); clip.location = (0, 0.006, 0.13)
        st = star('Prop_GoldStar', 0.045, 0.004, clip.data.materials[0]); st.location = (0, 0.0075, 0.02); st.rotation_euler = (0, 0, math.pi)
        lines = []
        for i in range(4):
            l = box(f'Prop_Line{i}', (0.13, 0.001, 0.006), mat('Ink', (0.25, 0.2, 0.3), 0.8) if i == 0 else lines[0].data.materials[0]); l.location = (0, 0.0058, -0.05 - i * 0.025); lines.append(l)
        o = join([board, paper, clip, st] + lines, 'Prop_Clipboard')
        o.location = (0, 0.012, 0.0); return o, 'edge'
    if kind == 'notebook':
        cover = box('Prop_Notebook', (0.15, 0.025, 0.21), mat('Leather', (0.06, 0.04, 0.06), 0.6), bevel=0.004)
        pages = box('Prop_Pages', (0.142, 0.021, 0.2), mat('Pages', (0.92, 0.88, 0.8), 0.9)); pages.location = (0.004, 0, 0)
        ribbon = box('Prop_Ribbon', (0.012, 0.004, 0.08), mat('Ribbon', (0.55, 0.04, 0.12), 0.5)); ribbon.location = (0.03, 0, -0.13)
        moon = torus('Prop_Moon', 0.026, 0.005, mat('Silver', (0.85, 0.85, 0.92), 0.3, 0.0), arc=0.6); moon.rotation_euler = (0, math.radians(30), 0); moon.location = (0, -0.0135, 0.02)
        moon.scale = (1, 0.4, 1)
        moon2 = torus('Prop_Moon2', 0.026, 0.005, moon.data.materials[0], arc=0.6); moon2.rotation_euler = (0, math.radians(30), 0); moon2.location = (0, 0.0135, 0.02); moon2.scale = (1, 0.4, 1)
        o = join([cover, pages, ribbon, moon, moon2], 'Prop_Notebook')
        o.location = (0, 0.02, 0.02); return o, 0.0
    if kind == 'heart_bomb':
        before = set(bpy.context.scene.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'assets/3d/vfx/love_bomb.glb'))
        new = [o for o in bpy.context.scene.objects if o not in before and o.type == 'MESH']
        for o in new:
            o.matrix_world = o.matrix_world.copy()
            o.parent = None
        o = join(new, 'Prop_HeartBomb')
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        k = 0.11 / max(o.dimensions); o.scale = (k, k, k); bpy.ops.object.transform_apply(scale=True)
        # stand the heart up the hand's line: its depth axis is Y in the file
        o.location = (0, 0.04, 0.02); return o, 0.0
    return None, 0

def place_prop(kind):
    o, mode = make_prop(kind)
    if not o: return None
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.scale = (U, U, U); bpy.ops.object.transform_apply(scale=True)
    # the left hand's frame at rest: Z along the fingers, Y out of the palm (toward the thigh)
    hnd = wpos('LeftHand'); mid = wpos('LeftHandMiddle1'); thumb = wpos('LeftHandThumb1')
    z = (mid - hnd).normalized()
    body_c = Vector((0, hnd.y, hnd.z))
    toward_body = (body_c - hnd); y = (toward_body - z * toward_body.dot(z)).normalized()
    x = y.cross(z).normalized(); y = z.cross(x).normalized()
    R = Matrix((x, y, z)).transposed()
    palm = (mid - hnd).length
    grip = hnd + z * palm * 1.1 + y * 0.018 * U
    if mode == 'hang':   # handle in the fist, the bag below it
        R = Matrix((x, y, z)).transposed() @ Matrix.Rotation(math.pi, 3, 'X')
        grip = hnd + z * palm * 1.05
    if mode == 'edge':   # gripped by its top edge, board hanging along the arm
        R = Matrix((x, y, z)).transposed() @ Matrix.Rotation(math.pi / 2, 3, 'Z') @ Matrix.Rotation(math.pi, 3, 'X')   # face forward, not sideways
        grip = hnd + z * palm * 1.0 + z * 0.13 * U - y * 0.03 * U   # a little out from the thigh
    o.matrix_world = Matrix.Translation(grip) @ R.to_4x4()
    bpy.context.view_layer.update()
    mw = o.matrix_world.copy()
    o.parent = arm_obj; o.parent_type = 'BONE'; o.parent_bone = B('LeftHand')
    bpy.context.view_layer.update(); o.matrix_world = mw
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    print('prop', o.name, 'tris', tris)
    return o

prop_obj = place_prop(PROP) if PROP else None

# ---------- clips ----------
FPS = 30
bpy.context.scene.render.fps = FPS
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode='POSE')
pb = arm_obj.pose.bones

def key_pose(frame, pose, off=(0, 0, 0)):
    for bone in pb:
        bone.rotation_mode = 'QUATERNION'
        short = bone.name[len(P_):] if bone.name.startswith(P_) else bone.name
        bone.rotation_quaternion = pose.get(short, Quaternion())
        bone.keyframe_insert('rotation_quaternion', frame=frame)
    pb[B('Hips')].location = hips(off)
    pb[B('Hips')].keyframe_insert('location', frame=frame)

def action(name, keys):
    if CID in AMY_FAMILY:   # moves start and end in her battle-ready stance
        keys = [(f, READY, READYOFF) if p_ is BASE else (f, p_, o_) for f, p_, o_ in keys]
    act = bpy.data.actions.new(name)
    arm_obj.animation_data_create(); arm_obj.animation_data.action = act
    for f, pose, off in keys: key_pose(f, pose, off)
    tr = arm_obj.animation_data.nla_tracks.new(); tr.name = name
    tr.strips.new(name, int(keys[0][0]), act)
    arm_obj.animation_data.action = None
    return act

def add(off, d): return tuple(a + b for a, b in zip(off, d))
TWIST = lambda deg: dict(Spine1=rot('Spine1', (Z, deg)), Spine2=rot('Spine2', (Z, deg * 0.6)))
STEP = dict(RightUpLeg=rot('RightUpLeg', (X, -18)), RightLeg=rot('RightLeg', (X, 14)), LeftUpLeg=rot('LeftUpLeg', (X, 10)), LeftLeg=rot('LeftLeg', (X, 8)))
FINGERS_UP = lambda side: Vector((0, -0.42, 1))
LEFT_FREE = not PROP

# palm forward, fingers up: the blast
def palm(side, out=-0.08, front=0.9, up=0.05):
    return P(R_OPEN if side == 'Right' else L_OPEN, reach(side, out, front, up, DOWN, hand_dir=FINGERS_UP(side), thumb_to=mid(side)))

# Idle: weight on one hip, breathing, a little sway; 4 s loop (Amy: her moe pose, breathing)
if CID in AMY_FAMILY:
    action('Idle', IDLE_KEYS)                                   # battle: ready stance, real motion, loops
    action('Pose', [(1, MOE, MOEOFF), (32, breathe(sway(MOE, 1.0), 1), add(MOEOFF, (0, 0, 0.002 * h))),
                    (64, sway(MOE, -0.6), MOEOFF), (96, breathe(MOE, 0.7), add(MOEOFF, (0, 0, 0.0015 * h))), (120, MOE, MOEOFF)])   # Studio
else: action('Idle', [(1, BASE, BASEOFF), (32, breathe(sway(BASE, 1.2), 1), add(BASEOFF, (0.002 * h, 0, 0.002 * h))),
                (64, sway(BASE, -0.6), add(BASEOFF, (-0.001 * h, 0, 0))), (96, breathe(BASE, 0.7), add(BASEOFF, (0, 0, 0.0015 * h))), (120, BASE, BASEOFF)])

# Blast: hand drawn back by the ear, then an open palm shoved forward, held, recovered
wind = P(BASE, R_SOFT, reach('Right', 0.08, -0.12, 0.08, Vector((0, 0.6, -1)), hand_dir=Vector((0, 0.15, 1)), thumb_to=mid('Right')),
         TWIST(16), Head=rot('Head', (Z, -4)))
blast = P(BASE, palm('Right'), TWIST(-24), STEP, Head=rot('Head', (Z, 8), (X, 3)), Spine=rot('Spine', (X, 6)))
action('Blast', [(1, BASE, BASEOFF), (7, wind, add(BASEOFF, (0, 0.01 * h, -0.006 * h))), (11, blast, (0, -0.035 * h, -0.012 * h)),
                 (19, blast, (0, -0.033 * h, -0.012 * h)), (32, BASE, BASEOFF)])

# Cast: both palms forward (right only when the left hand holds a prop), stepping in
pull = P(BASE, R_SOFT, reach('Right', 0.1, -0.05, -0.35, BACK, hand_dir=Vector((0, -0.3, 1)), thumb_to=mid('Right')), Spine2=rot('Spine2', (X, -6)), Head=rot('Head', (X, -6)))
if LEFT_FREE: pull.update(L_SOFT); pull.update(reach('Left', 0.1, -0.05, -0.35, BACK, hand_dir=Vector((0, -0.3, 1)), thumb_to=mid('Left')))
cast = P(BASE, palm('Right', -0.1, 0.88, 0.0), STEP, Spine=rot('Spine', (X, 8)), Spine1=rot('Spine1', (X, 4)), Head=rot('Head', (X, 4)))
if LEFT_FREE: cast.update(palm('Left', -0.1, 0.88, 0.0))
action('Cast', [(1, BASE, BASEOFF), (9, pull, add(BASEOFF, (0, 0.012 * h, -0.004 * h))), (14, cast, (0, -0.04 * h, -0.014 * h)),
                (24, cast, (0, -0.038 * h, -0.014 * h)), (40, BASE, BASEOFF)])

# Throw: overhand toss, released at frame 13 (that's when projectile props leave the hand)
cock = P(BASE, R_SOFT, reach('Right', 0.2, -0.22, 0.72, outv('Right', 1, 0.3, -0.6), hand_dir=Vector((0, 0.35, 1))),
         TWIST(26), Spine=rot('Spine', (X, -6)), Head=rot('Head', (Z, -6)), LeftUpLeg=rot('LeftUpLeg', (X, -14)), LeftLeg=rot('LeftLeg', (X, 10)))
release = P(BASE, R_OPEN, reach('Right', 0.02, 0.72, 0.55, outv('Right', 0.3, 0, -1), hand_dir=Vector((0, -0.8, 0.55))), TWIST(-20), STEP, Spine=rot('Spine', (X, 10)))
follow = P(BASE, R_SOFT, reach('Right', -0.5, 0.5, -0.5, outv('Right', 1, 0, -0.3), hand_dir=Vector((0.3, -0.6, -0.7))), TWIST(-30), STEP, Spine=rot('Spine', (X, 14)))
action('Throw', [(1, BASE, BASEOFF), (9, cock, add(BASEOFF, (0, 0.02 * h, -0.004 * h))), (13, release, (0, -0.03 * h, -0.01 * h)),
                 (18, follow, (0, -0.04 * h, -0.016 * h)), (36, BASE, BASEOFF)])

# Dismiss (no kicks in this game): head turned away, chin up, "talk to the hand"
talk_hand = P(BASE, R_OPEN, reach('Right', 0.12, 0.6, 0.3, outv('Right', 0.5, 0, -1), hand_dir=Vector((0, -0.15, 1)), thumb_to=mid('Right')),
              Head=rot('Head', (Z, -30), (X, -10)), Neck=rot('Neck', (Z, -10)), Spine1=rot('Spine1', (Z, -8), (Y, -3)))
action('Dismiss', [(1, BASE, BASEOFF), (8, talk_hand, add(BASEOFF, (0, 0.01 * h, 0))), (24, P(talk_hand, Head=rot('Head', (Z, -34), (X, -12))), add(BASEOFF, (0, 0.012 * h, 0))),
                   (38, BASE, BASEOFF)])

# Flourish (signature / ultimate): arms sweep up and out, then palms fire forward
upp = P(BASE, R_OPEN, reach('Right', 0.42, 0.12, 0.78, outv('Right', 1, 0, -0.4), hand_dir=Vector((-0.3, 0, 1)), thumb_to=FRONT),
        Spine2=rot('Spine2', (X, -8)), Head=rot('Head', (X, -14)))
if LEFT_FREE: upp.update(L_OPEN); upp.update(reach('Left', 0.42, 0.12, 0.78, outv('Left', 1, 0, -0.4), hand_dir=Vector((0.3, 0, 1)), thumb_to=FRONT))
fire = P(cast, Spine=rot('Spine', (X, 12)))
action('Flourish', [(1, BASE, BASEOFF), (14, upp, add(BASEOFF, (0, 0.01 * h, 0.012 * h))), (22, upp, add(BASEOFF, (0, 0.012 * h, 0.014 * h))),
                    (27, fire, (0, -0.045 * h, -0.016 * h)), (38, fire, (0, -0.044 * h, -0.016 * h)), (54, BASE, BASEOFF)])

# Guard: forearms crossed up in front of the face, hands open, leaning away
guard = P(BASE, R_OPEN, reach('Right', -0.32, 0.42, 0.3, DOWN, hand_dir=Vector((0.35, -0.2, 1)), thumb_to=BACK),
          Head=rot('Head', (X, 10), (Z, -10)), Spine1=rot('Spine1', (X, -6)), Spine=rot('Spine', (X, -4)))
if LEFT_FREE: guard.update(L_OPEN); guard.update(reach('Left', -0.32, 0.38, 0.26, DOWN, hand_dir=Vector((-0.35, -0.2, 1)), thumb_to=BACK))
action('Guard', [(1, BASE, BASEOFF), (6, guard, (0, 0.02 * h, -0.006 * h)), (20, guard, (0, 0.022 * h, -0.006 * h)), (30, BASE, BASEOFF)])

# Hit: flinch back, hand to the chest, head knocked aside
chest = apos('Spine2') + Vector((-0.03 * U, -0.13 * U, 0.05 * U))
hit = P(BASE, R_SOFT, ik('Right', chest, outv('Right', 1, 0, -1), hand_dir=Vector((1, -0.1, 0.2))),
        Spine1=rot('Spine1', (X, -14)), Spine2=rot('Spine2', (X, -8)), Head=rot('Head', (X, -14), (Z, 16)),
        LeftUpLeg=rot('LeftUpLeg', (X, -8)), RightLeg=rot('RightLeg', (X, 10)))
action('Hit', [(1, BASE, BASEOFF), (4, hit, (0, 0.045 * h, -0.006 * h)), (10, P(hit, Head=rot('Head', (X, -8), (Z, 10))), (0, 0.04 * h, -0.005 * h)), (24, BASE, BASEOFF)])

# Victory: hand on hip, chin up, the other hand waves (or shows off the prop)
win = P(BASE, CONTRA, on_hip('Right'), Head=rot('Head', (X, -10), (Y, -6)))
win.update(L_OPEN if LEFT_FREE else L_HOLD); win.update(reach('Left', 0.3, 0.18, 0.6, outv('Left', 1, 0, -0.5), hand_dir=Vector((0.2, -0.1, 1)), thumb_to=mid('Left')))
wave = P(win, reach('Left', 0.4, 0.18, 0.55, outv('Left', 1, 0, -0.5), hand_dir=Vector((0.6, -0.1, 1)), thumb_to=mid('Left')))
if not LEFT_FREE: wave = win
action('Victory', [(1, BASE, BASEOFF), (10, win, add(HIPOFF, (0, 0, 0.004 * h))), (18, wave, HIPOFF), (26, win, HIPOFF), (34, wave, HIPOFF), (44, win, HIPOFF)])

# Defeat: sinks to the knees, head down, hands to the thighs
knees = dict(LeftUpLeg=rot('LeftUpLeg', (X, 12)), RightUpLeg=rot('RightUpLeg', (X, 12)), LeftLeg=rot('LeftLeg', (X, 92)), RightLeg=rot('RightLeg', (X, 92)),
             LeftFoot=rot('LeftFoot', (X, 40)), RightFoot=rot('RightFoot', (X, 40)))
slump = P(R_SOFT, L_KEEP, knees, reach('Right', 0.06, 0.3, -0.85, BACK, thumb_to=FRONT), reach('Left', 0.06, 0.3, -0.85, BACK, thumb_to=FRONT),
          Spine1=rot('Spine1', (X, 22)), Spine2=rot('Spine2', (X, 14)), Head=rot('Head', (X, 28)))
action('Defeat', [(1, BASE, BASEOFF), (6, hit, (0, 0.02 * h, -0.03 * h)), (18, slump, (0, 0.03 * h, -0.215 * h)),
                  (44, P(slump, Head=rot('Head', (X, 32))), (0, 0.03 * h, -0.22 * h))])
if CID in AMY_FAMILY:
    # Punch (Phone Punch): fist drawn back by the ribs, then a straight punch, no boxing guard
    FIST_R = hand('Right', 1.0, 0.9)
    load = P(BASE, FIST_R, reach('Right', 0.06, -0.16, -0.42, BACK, hand_dir=Vector((0, -0.6, -0.2))), TWIST(18), Head=rot('Head', (Z, -4)))
    punch = P(BASE, FIST_R, reach('Right', -0.06, 0.96, 0.03, DOWN, hand_dir=Vector((0, -1, 0.05)), thumb_to=UP), TWIST(-26), STEP,
              Spine=rot('Spine', (X, 6)), Head=rot('Head', (Z, 8)))
    action('Punch', [(1, BASE, BASEOFF), (6, load, add(BASEOFF, (0, 0.01 * h, -0.005 * h))), (10, punch, (0, -0.035 * h, -0.012 * h)),
                     (17, punch, (0, -0.033 * h, -0.012 * h)), (28, BASE, BASEOFF)])
    # Kick (Kick of Discernment): knee chambers, foot snaps out, arms balance her
    arms_bal = P(reach('Left', 0.35, 0.1, -0.35, outv('Left', 1, 0, -1), thumb_to=FRONT), reach('Right', 0.3, -0.15, -0.4, outv('Right', 1, 0, -1), thumb_to=FRONT))
    chamber = P(BASE, R_SOFT, arms_bal, RightUpLeg=rot('RightUpLeg', (X, -72)), RightLeg=rot('RightLeg', (X, 98)), Spine1=rot('Spine1', (Z, -8), (X, -4)),
                LeftLeg=rot('LeftLeg', (X, 8)))
    kick = P(BASE, R_SOFT, arms_bal, RightUpLeg=rot('RightUpLeg', (X, -86)), RightLeg=rot('RightLeg', (X, 4)), RightFoot=rot('RightFoot', (X, 25)),
             Spine1=rot('Spine1', (Z, -8), (X, -14)), LeftLeg=rot('LeftLeg', (X, 10)))
    action('Kick', [(1, BASE, BASEOFF), (8, chamber, (0, 0, 0.01 * h)), (13, kick, (0, 0.02 * h, 0.0)), (18, kick, (0, 0.02 * h, 0.0)), (30, BASE, BASEOFF)])
    # Transform: the "main character" pose, arms open wide, chin up, held
    mainc = P(BASE, R_OPEN, L_OPEN, reach('Right', 0.62, 0.22, 0.12, DOWN, hand_dir=Vector((-0.6, -0.3, 0.7)), thumb_to=FRONT),
              reach('Left', 0.62, 0.22, 0.12, DOWN, hand_dir=Vector((0.6, -0.3, 0.7)), thumb_to=FRONT),
              Head=rot('Head', (X, -16)), Spine2=rot('Spine2', (X, -6)), LeftUpLeg=rot('LeftUpLeg', (Y, -5)), RightUpLeg=rot('RightUpLeg', (Y, 5)))
    action('Transform', [(1, BASE, BASEOFF), (20, mainc, (0, 0, 0.02 * h)), (45, P(mainc, Head=rot('Head', (X, -18))), (0, 0, 0.0))])

    # Real motion from Mixamo for these (replaces the hand-keyed versions above)
    def drop(name):
        ad = arm_obj.animation_data
        for tr in list(ad.nla_tracks):
            if tr.name == name: ad.nla_tracks.remove(tr)
        if name in bpy.data.actions: bpy.data.actions.remove(bpy.data.actions[name])
    MOCAP = [('Punch', 'Punching.fbx', 0.3, 1.25), ('Kick', 'Side_Kick.fbx', 0.4, 1.6), ('Hit', 'Reaction.fbx', 0.15, 1.15),
             ('Victory', 'Joyful_Jump.fbx', None, None)]
    # (Mixamo's "Defeated" is a standing head-shake, so her Defeat stays the drop to her knees)
    bpy.ops.object.mode_set(mode='OBJECT')
    for name, fbx, a_, b_ in MOCAP:
        keys = MR.clip_frames(arm_obj, MX + fbx, a_, b_)
        bpy.context.view_layer.objects.active = arm_obj
        last = keys[-1][0]
        if name in ('Punch', 'Kick', 'Hit'):
            keys = [(1, BASE, BASEOFF)] + [(f + 4, p_, o_) for f, p_, o_ in keys] + [(last + 14, BASE, BASEOFF)]   # out of and back to her pose
        elif name == 'Victory':
            keys = keys + [(last + 14, MOE, MOEOFF)]            # lands, then settles into her moe pose and holds it (a victory pose)
        drop(name)
        bpy.ops.object.mode_set(mode='POSE')
        action(name, keys)
        bpy.ops.object.mode_set(mode='OBJECT')
        print('mocap', name, fbx, len(keys), 'keys')
    bpy.ops.object.mode_set(mode='POSE')

bpy.ops.object.mode_set(mode='OBJECT')

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_skins=True, export_morph=False, export_yup=True, export_apply=False,
                          export_image_format='JPEG', export_jpeg_quality=88)
print('exported', out)
