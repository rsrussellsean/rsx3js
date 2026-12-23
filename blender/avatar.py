"""Build, rig and export the reusable RSX avatar.

blender -b --factory-startup -P blender/avatar.py
"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import tempfile
from sculpt import *
import avatar_head as H, avatar_body as B

reset(); h = H.build(); H.eye_texture(os.path.join(tempfile.gettempdir(), "rsx-eye.png"), 256); b = B.build()

# The reference head sits right down on the collar.
DROP = .075
for k, o in h.items():
    if k.startswith("eyec"): h[k] = o - np.array([0, 0, DROP]); continue
    P = coords(o); P[:, 2] -= DROP; o.data.vertices.foreach_set("co", P.astype(np.float32).ravel())
    if o.data.shape_keys:
        for kb in o.data.shape_keys.key_blocks:
            Q = np.zeros(len(P) * 3, dtype=np.float32); kb.data.foreach_get("co", Q); Q[2::3] -= DROP; kb.data.foreach_set("co", Q)
    o.data.update()

# ---------- skeleton ----------
J = {"root": ((0, 0, 0), (0, 0, .2), None), "hips": ((0, .02, .66), (0, .02, .80), "root"), "spine": ((0, .02, .80), (0, .02, .98), "hips"),
     "chest": ((0, .02, .98), (0, .02, 1.24), "spine"), "neck": ((0, .03, 1.27), (0, .03, 1.37), "chest"), "head": ((0, .03, 1.37), (0, .03, 2.2), "neck")}
for tag, s in (("R", -1), ("L", 1)):
    m = lambda p, s=s: (float(p[0]) * -s, float(p[1]), float(p[2]))
    e = h["eyec" + tag]; J["eye" + tag] = (tuple(e), (e[0], e[1] - .2, e[2]), "head"); J["lid" + tag] = (tuple(e), (e[0], e[1] - .19, e[2] + .06), "head")
    br = (s * .16, -.30, 1.75 - DROP); J["brow" + tag] = (br, (br[0], br[1] - .06, br[2]), "head")
    J["clavicle" + tag] = (m((-.05, .02, 1.17)), m(B.SH), "chest"); J["upperArm" + tag] = (m(B.SH), m(B.EL), "clavicle" + tag)
    J["foreArm" + tag] = (m(B.EL), m(B.WR), "upperArm" + tag); J["hand" + tag] = (m(B.WR), m(B.WR + B.D * .10), "foreArm" + tag)
    for f, P in B.JOINTS.items():
        w = [B.WR + p @ B.HAND for p in P]
        for i in range(3): J[f"{f}{i+1}{tag}"] = (m(w[i]), m(w[i+1]), "hand" + tag if i == 0 else f"{f}{i}{tag}")
    J["thigh" + tag] = ((s * .118, .025, .60), (s * .138, .012, .38), "hips"); J["shin" + tag] = ((s * .138, .012, .38), (s * .155, .02, .165), "thigh" + tag)
    J["foot" + tag] = ((s * .155, .02, .165), (s * .175, -.14, .05), "shin" + tag)
arm = bpy.data.armatures.new("RSXRig"); rig = bpy.data.objects.new("RSXAvatar", arm); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode="EDIT")
for n, (a, t, p) in J.items():
    e = arm.edit_bones.new(n); e.head = a; e.tail = t
    if p: e.parent = arm.edit_bones[p]
bpy.ops.object.mode_set(mode="OBJECT")

# ---------- weights ----------
def relax(ob, W, n):
    """Diffuse weights over the surface so joints bend softly."""
    e = np.array([tuple(x.vertices) for x in ob.data.edges]); names = list(W); M = np.stack([W[k] for k in names], 1).astype(np.float64)
    deg = np.bincount(e.ravel(), minlength=len(M))[:, None] + 1e-9
    for _ in range(n):
        A = np.zeros_like(M); np.add.at(A, e[:, 0], M[e[:, 1]]); np.add.at(A, e[:, 1], M[e[:, 0]]); M = .5 * M + .5 * A / deg
    return {k: M[:, i] for i, k in enumerate(names)}

def skin(ob, W, smooth_n=0):
    if smooth_n: W = relax(ob, W, smooth_n)
    names = list(W); M = np.stack([np.broadcast_to(W[k], len(ob.data.vertices)) for k in names], 1).copy()
    o4 = np.argsort(-M, 1)[:, 4:]; np.put_along_axis(M, o4, 0, 1); M[M < .004] = 0; M /= M.sum(1, keepdims=True)
    for i, k in enumerate(names):
        g = ob.vertex_groups.new(name=k)
        for v in np.nonzero(M[:, i])[0]: g.add([int(v)], float(M[v, i]), "REPLACE")
    ob.modifiers.new("rig", "ARMATURE").object = rig; ob.parent = rig

def torso_w(P):
    z = P[:, 2]; s1 = smooth(.72, .86, z); s2 = smooth(.90, 1.06, z); return {"hips": 1 - s1, "spine": s1 * (1 - s2), "chest": s1 * s2}

one = lambda ob, bone: skin(ob, {bone: np.ones(len(ob.data.vertices))})
for k in ("hair", "mouth", "lashL", "lashR"): one(h[k], "head")
for t in "LR": one(h["eye" + t], "eye" + t); one(h["lid" + t], "lid" + t); one(h["brow" + t], "brow" + t)
z = coords(h["head"])[:, 2]; n = smooth(1.42 - DROP, 1.34 - DROP, z); skin(h["head"], {"head": 1 - n, "neck": n})

def jacket_w(P):
    T = torso_w(P); u, v, w = B.arm_uvw(P); r = np.hypot(v, w); near = smooth(.045, -.015, r - .122)
    far = smooth(.10, .18, u); near = near * (1 - far) + smooth(.060, .020, r - .122) * far           # past the shoulder the whole sleeve follows the arm
    a = smooth(-.06, .09, u) * near; cl = smooth(-.16, -.02, u) * near * (1 - a) * .55; el = smooth(B.UA - .055, B.UA + .055, u)
    W = {k: x * (1 - a) * (1 - cl) for k, x in T.items()}
    for t, s in (("R", P[:, 0] < 0), ("L", P[:, 0] >= 0)):
        W["clavicle" + t] = cl * s; W["upperArm" + t] = a * (1 - el) * s; W["foreArm" + t] = a * el * s
    return W
skin(b["jacket"], jacket_w(coords(b["jacket"])), 6); skin(b["zip"], torso_w(coords(b["zip"])))
for k in ("shirt", "hem"): skin(b[k], torso_w(coords(b[k])))
one(b["collar"], "chest"); one(b["teeneck"], "chest"); one(b["cuffR"], "foreArmR"); one(b["cuffL"], "foreArmL")

P = coords(b["pants"]); z = P[:, 2]; th = smooth(.68, .52, z); kn = smooth(.45, .31, z); lf = smooth(-.03, .03, P[:, 0]); W = {"hips": 1 - th}
for t, s in (("R", 1 - lf), ("L", lf)): W["thigh" + t] = th * (1 - kn) * s; W["shin" + t] = th * kn * s
skin(b["pants"], W, 6)
for k in ("shoes", "soles", "laces"):
    x = coords(b[k])[:, 0]; skin(b[k], {"footR": (x < 0) * 1., "footL": (x >= 0) * 1.})

for t in "LR":                                                     # fingers: nearest chain, soft across each joint
    L = b["loc" + t]; n = len(L); names = list(B.JOINTS); dist = []
    for f in names:
        Q = B.JOINTS[f]; dist.append(np.min([np.linalg.norm(L - (Q[i] + np.clip(((L - Q[i]) @ (Q[i+1] - Q[i])) / np.sum((Q[i+1] - Q[i])**2), 0, 1)[:, None] * (Q[i+1] - Q[i])), axis=1) for i in range(3)], 0))
    own = np.argmin(dist, 0); W = {"hand" + t: np.ones(n)}
    for fi, f in enumerate(names):
        Q = B.JOINTS[f]; me = own == fi; ax = [(Q[i+1] - Q[i]) / np.linalg.norm(Q[i+1] - Q[i]) for i in range(3)]
        e = .020 if f == "thumb" else .014
        a = [smooth(-e, e, (L - Q[0]) @ ax[0]), smooth(-.012, .012, (L - Q[1]) @ (ax[0] + ax[1]) / 2), smooth(-.010, .010, (L - Q[2]) @ (ax[1] + ax[2]) / 2)]
        if f == "thumb": a[0] = a[0] * smooth(.055, .035, dist[fi])
        w1 = me * a[0]; W[f"{f}1{t}"] = w1 * (1 - a[1]); W[f"{f}2{t}"] = w1 * a[1] * (1 - a[2]); W[f"{f}3{t}"] = w1 * a[1] * a[2]; W["hand" + t] = W["hand" + t] - w1
    fw = smooth(.0, -.05, L[:, 0]); W = {k: w * (1 - fw) for k, w in W.items()}; W["foreArm" + t] = fw
    skin(b["hand" + t], W, 2)

bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "rsx-avatar.blend"), compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, "raw", "avatar.glb"), export_format="GLB", export_animations=False,
                          export_morph=True, export_skins=True, export_yup=True, export_vertex_color="ACTIVE", export_image_format="WEBP", export_apply=False)
print("TRIS", sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons), "BONES", len(J))
