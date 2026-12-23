"""Signed-distance sculpting helpers shared by every RSX asset script.

Shapes are numpy distance fields, meshed with OpenVDB into clean quads. All
coordinates are Blender space: Z up, the avatar faces -Y, his right is -X.
"""
import bpy, math
import numpy as np
import openvdb as vdb

V = lambda *a: np.array(a, dtype=np.float32)


# ---------- fields ----------
def length(p):
    return np.sqrt(np.einsum("...i,...i->...", p, p))

def sphere(p, c, r):
    return length(p - V(*c)) - r

def ellipsoid(p, c, r):
    q = p - V(*c); r = V(*r)
    k0 = length(q / r); k1 = length(q / (r * r))
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)

def capsule(p, a, b, ra, rb=None):
    """Tapered capsule from a to b."""
    rb = ra if rb is None else rb
    a = V(*a); b = V(*b); ab = b - a
    h = np.clip(((p - a) @ ab) / float(ab @ ab), 0, 1)
    return length(p - a - h[..., None] * ab) - (ra + (rb - ra) * h)

def rbox(p, c, half, r):
    q = np.abs(p - V(*c)) - (V(*half) - r)
    return length(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r

def union(a, b, k=0.0):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25

def inter(a, b, k=0.0): return -union(-a, -b, k)
def cut(a, b, k=0.0): return -union(-a, b, k)

def rot(p, c, axis, deg):
    """Coordinates of p in a frame rotated by deg about axis through c."""
    t = math.radians(-deg); x, y, z = axis; C, S = math.cos(t), math.sin(t); D = 1 - C
    m = np.array([[C+x*x*D, x*y*D-z*S, x*z*D+y*S], [y*x*D+z*S, C+y*y*D, y*z*D-x*S],
                  [z*x*D-y*S, z*y*D+x*S, C+z*z*D]], dtype=np.float32)
    return (p - V(*c)) @ m.T + V(*c)

def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)


# ---------- meshing ----------
def mesh_field(field, lo, hi, vox):
    lo = np.array(lo, dtype=np.float32); n = np.ceil((np.array(hi) - lo) / vox).astype(int) + 1
    out = np.empty(tuple(n), dtype=np.float32)
    ys, zs = np.meshgrid(np.arange(n[1]), np.arange(n[2]), indexing="ij")
    for i0 in range(0, n[0], 24):                       # slabs keep memory flat
        i1 = min(i0 + 24, n[0])
        P = np.empty((i1 - i0, n[1], n[2], 3), dtype=np.float32)
        P[..., 0] = lo[0] + np.arange(i0, i1)[:, None, None] * vox
        P[..., 1] = lo[1] + ys * vox; P[..., 2] = lo[2] + zs * vox
        out[i0:i1] = field(P)
    g = vdb.FloatGrid(4 * vox); g.copyFromArray(np.clip(out, -4 * vox, 4 * vox))
    g.transform = vdb.createLinearTransform(vox)
    pts, quads = g.convertToQuads(0.0)
    pts = pts.astype(np.float32) + lo
    for _ in range(3):                                   # snap to the true surface
        d = field(pts); pts = pts - 0.8 * d[:, None] * gradient(field, pts, vox * .5)
    return pts, [tuple(q[::-1]) for q in quads.tolist()]

def gradient(field, p, h):
    g = np.stack([field(p + V(*(h * np.eye(3)[i]))) - field(p - V(*(h * np.eye(3)[i]))) for i in range(3)], -1)
    return g / np.maximum(length(g), 1e-9)[:, None]


# ---------- blender objects ----------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, color, rough=.7, metal=0., emit=None, **kw):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    c = [((v + .055) / 1.055) ** 2.4 if v > .04045 else v / 12.92 for v in color]
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal; m.diffuse_color = (*c, 1)
    if emit:
        b.inputs["Emission Color"].default_value = (*emit[:3], 1); b.inputs["Emission Strength"].default_value = emit[3]
    if kw.get("vcol"):
        n = m.node_tree.nodes.new("ShaderNodeVertexColor"); n.layer_name = "Color"
        m.node_tree.links.new(n.outputs[0], b.inputs["Base Color"])
    return m

def outward(pts, faces):
    """Browsers cull back faces and Blender does not, so make closed shapes face out here."""
    P = np.asarray(pts, dtype=np.float64); P = P - P.mean(0); tri = np.array([(f[0], f[i], f[i+1]) for f in faces for i in range(1, len(f) - 1)])
    vol = np.einsum("ij,ij->i", P[tri[:, 0]], np.cross(P[tri[:, 1]], P[tri[:, 2]])).sum()
    return [tuple(f)[::-1] for f in faces] if vol < 0 else faces

def make(name, pts, faces, mat, smooth_shade=True, sway=None, closed=True):
    if closed: faces = outward(pts, faces)
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, p)) for p in pts], [], faces); me.update()
    if smooth_shade: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); me.materials.append(mat)
    if sway is not None: set_sway(ob, sway)
    return ob

def coords(ob):
    a = np.empty(len(ob.data.vertices) * 3, dtype=np.float32); ob.data.vertices.foreach_get("co", a); return a.reshape(-1, 3)

def set_sway(ob, s):
    """Store 0..1 secondary-motion weight in UV.y; the web shader reads it."""
    me = ob.data; uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
    idx = np.empty(len(me.loops), dtype=np.int32); me.loops.foreach_get("vertex_index", idx)
    d = np.zeros((len(idx), 2), dtype=np.float32); d[:, 1] = 1 - np.asarray(s, dtype=np.float32)[idx]  # glTF flips V
    uv.data.foreach_set("uv", d.ravel())

def set_color(ob, rgb):
    me = ob.data; a = me.color_attributes.get("Color") or me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    lin = np.where(rgb > .04045, ((rgb + .055) / 1.055) ** 2.4, rgb / 12.92)
    a.data.foreach_set("color", np.concatenate([lin, np.ones((len(lin), 1))], 1).astype(np.float32).ravel())
    me.color_attributes.active_color = a

def apply_mod(ob, kind, **kw):
    m = ob.modifiers.new("m", kind)
    for k, v in kw.items(): setattr(m, k, v)
    with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob]):
        bpy.ops.object.modifier_apply(modifier=m.name)

def decimate(ob, tris):
    now = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    if now > tris: apply_mod(ob, "DECIMATE", ratio=tris / now)
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))

def sculpt(name, field, lo, hi, vox, mat, tris, deps=()):
    """Mesh a field. Results are cached on the source of the functions involved."""
    import hashlib, inspect, os, pickle, tempfile
    src = "".join(inspect.getsource(f) for f in (field, *deps, mesh_field, union)) + repr((lo, hi, vox, tris))
    fn = os.path.join(tempfile.gettempdir(), "rsx-sculpt-" + hashlib.sha1(src.encode()).hexdigest()[:16] + ".pkl")
    if deps and os.path.exists(fn):
        with open(fn, "rb") as fh: ob = make(name, *pickle.load(fh), mat)
        return ob
    ob = make(name, *mesh_field(field, lo, hi, vox), mat); decimate(ob, tris)
    if deps:
        with open(fn, "wb") as fh: pickle.dump((coords(ob), [tuple(p.vertices) for p in ob.data.polygons]), fh)
    return ob

def join(name, obs):
    with bpy.context.temp_override(active_object=obs[0], object=obs[0], selected_objects=obs, selected_editable_objects=obs):
        bpy.ops.object.join()
    obs[0].name = name; obs[0].data.name = name; return obs[0]


# ---------- curves ----------
def catmull(P, n):
    P = np.asarray(P, dtype=np.float64); P = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); m = len(P) - 3
    out = []
    for t in np.linspace(0, m, n):
        i = min(int(t), m - 1); f = t - i; a, b, c, d = P[i:i+4]
        out.append(.5 * ((2*b) + (c-a)*f + (2*a-5*b+4*c-d)*f*f + (3*b-a-3*c+d)*f**3))
    return np.array(out)

def sweep(path, normals, widths, thicks, ring=10, power=1.0):
    """Closed tube along path with elliptical rings; returns pts, faces, t."""
    n = len(path); T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    N = normals - (normals * T).sum(1)[:, None] * T; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    B = np.cross(T, N); a = np.linspace(0, 2*math.pi, ring, endpoint=False)
    ca, sa = np.cos(a), np.sin(a)
    ca = np.sign(ca) * np.abs(ca) ** power
    pts = (path[:, None] + B[:, None] * (ca[None, :, None] * widths[:, None, None])
           + N[:, None] * (sa[None, :, None] * thicks[:, None, None])).reshape(-1, 3)
    f = [(i*ring+j, i*ring+(j+1) % ring, (i+1)*ring+(j+1) % ring, (i+1)*ring+j) for i in range(n-1) for j in range(ring)]
    f = [q[::-1] for q in f]
    f += [tuple(range(ring)), tuple(range((n-1)*ring, n*ring))[::-1]]
    f[-2] = f[-2]; t = np.repeat(np.linspace(0, 1, n), ring)
    return pts, f, t

def tube(name, P, r, mat, n=24, ring=8, taper=False):
    path = catmull(P, n); N = np.tile([0.0, -1.0, .3], (n, 1)); k = np.linspace(0, 1, n)
    w = np.full(n, r) * (np.sin(np.pi * np.clip(k, .04, .96)) ** .5 if taper else 1)
    pts, f, _ = sweep(path, N, w, w, ring); return make(name, pts, f, mat)


# ---------- preview ----------
def preview(path, cam, target, fov=30, size=(560, 560), bg=(.004, .006, .014)):
    from mathutils import Vector
    s = bpy.context.scene; s.render.engine = "BLENDER_EEVEE"; s.eevee.taa_render_samples = 16
    s.render.resolution_x, s.render.resolution_y = size; s.view_settings.view_transform = "Standard"
    if not s.world: s.world = bpy.data.worlds.new("w")
    s.world.use_nodes = True; s.world.node_tree.nodes["Background"].inputs[0].default_value = (*bg, 1)
    if "PV_cam" not in bpy.data.objects:
        c = bpy.data.objects.new("PV_cam", bpy.data.cameras.new("PV_cam")); s.collection.objects.link(c)
        for nm, loc, e, col, sz in (("key", (-1.6, -3.2, 3.6), 95, (1, .95, .9), 1.6), ("fill", (2.6, -2.6, 1.6), 22, (.6, .75, 1), 2),
                                    ("rimL", (-2.2, 2.0, 2.6), 170, (.1, .4, 1), 1), ("rimR", (2.2, 2.0, 2.6), 170, (.1, .4, 1), 1)):
            l = bpy.data.lights.new("PV_" + nm, "AREA"); l.energy = e; l.color = col; l.size = sz
            o = bpy.data.objects.new("PV_" + nm, l); o.location = loc; s.collection.objects.link(o)
            o.rotation_euler = (Vector((0, 0, 1.4)) - o.location).to_track_quat("-Z", "Y").to_euler()
    c = bpy.data.objects["PV_cam"]; c.location = cam; c.data.angle = math.radians(fov)
    c.rotation_euler = (Vector(target) - c.location).to_track_quat("-Z", "Y").to_euler()
    s.camera = c; s.render.filepath = path; bpy.ops.render.render(write_still=True)
