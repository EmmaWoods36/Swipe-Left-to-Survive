# Mixamo -> our Tripo/Mixamo-named rigs, inside headless Blender (used by tools/build_cast_model.py).
#
# Mixamo clips (FBX, "Without Skin") come on Mixamo's own T-posed skeleton; our characters rest in Tripo's
# A-pose with different proportions. Same bone names, different rest poses, so rotations can't be copied as
# they are. For every bone this:
#   1. turns our rest bone to point the way Mixamo's rest bone points ("our character in Mixamo's T-pose"),
#   2. applies Mixamo's per-frame world rotation change from ITS rest pose on top of that,
#   3. converts back to the bone's local rotation under its (already posed) parent.
# Hips travel is scaled by leg length; sideways/forward travel is dropped by default (fighters stay on
# their marks), height is kept (jumps, kneeling).
#
# The clips themselves live in assets/3d/anim/mixamo/ (copied from Amber's Calamity War library).
import bpy, math
from mathutils import Quaternion, Vector, Matrix

P_ = 'mixamorig:'

def _import_fbx(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == 'ARMATURE')
    return arm, new

def _child_vec(arm, bone):
    """Rest direction of a bone in world space: toward its first child (or along its own axis)."""
    mw = arm.matrix_world
    if bone.children:
        kids = sorted(bone.children, key=lambda c: c.name)
        # spine/neck chains: the child that continues the chain, not a shoulder or a leg
        pref = [c for c in kids if not any(k in c.name for k in ('Shoulder', 'UpLeg'))] or kids
        return (mw @ pref[0].head_local - mw @ bone.head_local).normalized()
    return (mw.to_3x3() @ (bone.matrix_local.to_3x3() @ Vector((0, 1, 0)))).normalized()

def _frame(arm, posed):
    """Pelvis frame (up = hips->spine, x = left hip->right hip), posed or at rest, as a quaternion."""
    mw = arm.matrix_world
    if posed:
        pb = arm.pose.bones; at = lambda n: mw @ pb[P_ + n].head
    else:
        b = arm.data.bones; at = lambda n: mw @ b[P_ + n].head_local
    up = (at('Spine') - at('Hips')).normalized()
    x = (at('RightUpLeg') - at('LeftUpLeg'))
    x = (x - up * x.dot(up)).normalized()
    y = up.cross(x)
    return Matrix((x, y, up)).transposed().to_quaternion()

class Retarget:
    def __init__(self, tgt_arm, fbx_path):
        self.tgt = tgt_arm
        self.src, self.junk = _import_fbx(fbx_path)
        self.src.animation_data.action.name = 'mx_src'
        sb, tb = self.src.data.bones, tgt_arm.data.bones
        self.names = [b.name for b in tb if b.name in sb]          # parents before children (bone order)
        smw, tmw = self.src.matrix_world, tgt_arm.matrix_world
        self.Rs = {n: (smw @ sb[n].matrix_local).to_quaternion() for n in self.names}
        self.Rt = {n: (tmw @ tb[n].matrix_local).to_quaternion() for n in self.names}
        # our character posed into Mixamo's rest directions
        self.Tt = {}
        for n in self.names:
            ds, dt = _child_vec(self.src, sb[n]), _child_vec(tgt_arm, tb[n])
            self.Tt[n] = dt.rotation_difference(ds) @ self.Rt[n]
        # leg length ratio for hips travel
        def leg(arm, bones):
            mw = arm.matrix_world
            return (mw @ bones[P_ + 'Hips'].head_local).z - (mw @ bones[P_ + 'LeftFoot'].head_local).z
        self.k = leg(tgt_arm, tb) / max(1e-6, leg(self.src, sb))
        self.hips_rest_s = (smw @ sb[P_ + 'Hips'].head_local).copy()
        act = self.src.animation_data.action
        self.f0, self.f1 = int(act.frame_range[0]), int(act.frame_range[1])
        self.face = Quaternion()

    def face_front(self, f=None):
        """Turn the whole motion about the vertical so the pelvis faces front at frame f (default: first
        frame). Some Mixamo poses stand turned sideways (Female Standing Pose is ~90 degrees side-on); our
        fighters must face their opponent."""
        bpy.context.scene.frame_set(self.f0 if f is None else f)
        fwd = lambda q: (q @ Vector((0, -1, 0)))
        a, b = fwd(_frame(self.src, False)), fwd(_frame(self.src, True))
        ang = math.atan2(b.y, b.x) - math.atan2(a.y, a.x)
        self.face = Quaternion((0, 0, 1), -ang)
        return math.degrees(ang)

    def frame(self, f, keep_travel=False):
        """{short bone name: local quaternion}, hips offset (armature space, as hips() expects)"""
        scene = bpy.context.scene
        scene.frame_set(f)
        smw = self.src.matrix_world
        W = {}
        out = {}
        tb = self.tgt.data.bones
        for n in self.names:
            if n == P_ + 'Hips':
                # the pelvis from its joints (up to the spine, across the hips): Mixamo's FBX root carries an
                # import-time roll that its children undo, so its own rotation can't be trusted
                D = _frame(self.src, True) @ _frame(self.src, False).inverted()
            else:
                Ps = (smw @ self.src.pose.bones[n].matrix).to_quaternion()
                D = Ps @ self.Rs[n].inverted()
            W[n] = self.face @ D @ self.Tt[n]
            par = tb[n].parent
            if par is not None and par.name in W:
                q = self.Rt[n].inverted() @ self.Rt[par.name] @ W[par.name].inverted() @ W[n]
            elif par is not None:
                q = self.Rt[n].inverted() @ self.Rt[par.name] @ self.Rt[par.name].inverted() @ W[n]
            else:
                q = self.Rt[n].inverted() @ W[n]
            q.normalize()
            out[n[len(P_):] if n.startswith(P_) else n] = q
        hp = smw @ self.src.pose.bones[P_ + 'Hips'].head
        d = self.face @ ((hp - self.hips_rest_s) * self.k)
        if not keep_travel: d = Vector((0, 0, d.z))
        # world offset -> the armature-space offset key_pose() turns into the hips' local location
        off = self.tgt.matrix_world.to_3x3().inverted() @ d
        return out, tuple(off)

    def done(self):
        for o in self.junk: bpy.data.objects.remove(o, do_unlink=True)
        for a in list(bpy.data.actions):
            if a.name.startswith('mx_src'): bpy.data.actions.remove(a)
        for a in list(bpy.data.armatures):
            if a.users == 0: bpy.data.armatures.remove(a)

def pose_of(tgt_arm, fbx_path, frame=1, face_front=True):
    r = Retarget(tgt_arm, fbx_path)
    if face_front: print('pose turned to face front by', round(r.face_front(frame), 1), 'deg')
    pose, off = r.frame(frame)
    r.done()
    return pose, off

def clip_frames(tgt_arm, fbx_path, start_s=None, end_s=None, step=1, fps=30, face_front=True):
    """[(game frame from 1, pose, hips offset), ...] for the clip (optionally trimmed, in seconds)"""
    r = Retarget(tgt_arm, fbx_path)
    if face_front: r.face_front()
    a = r.f0 if start_s is None else r.f0 + int(round(start_s * fps))
    b = r.f1 if end_s is None else min(r.f1, r.f0 + int(round(end_s * fps)))
    keys = []
    prev = {}
    for i, f in enumerate(range(a, b + 1, step)):
        pose, off = r.frame(f)
        for k, q in pose.items():          # keep quaternions on one hemisphere: no flips between keys
            if k in prev and prev[k].dot(q) < 0: pose[k] = -q
        prev = pose
        keys.append((1 + i * step, pose, off))
    r.done()
    return keys
