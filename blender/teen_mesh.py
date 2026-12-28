"""Shared mesh helpers for teenage Russell. Everything is written in head units: x screen right, y up from the chin, z forward."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
mats = {}
to_blender = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], -1)


def add(name, mat, pos, faces, uvs=(), norm=None, shapes=None):
    """One mesh. `uvs` are per-vertex layers the page's shader reads; `shapes` are expressions."""
    me = bpy.data.meshes.new(name); me.from_pydata(to_blender(pos).tolist(), [], [tuple(map(int, f)) for f in faces]); me.update()
    loops = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", loops)
    for i, uv in enumerate(uvs):
        me.uv_layers.new(name=f"u{i}").data.foreach_set("uv", np.asarray(uv, np.float32)[loops].ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if norm is not None: me.normals_split_custom_set_from_vertices(to_blender(norm).tolist())
    if mat not in mats: mats[mat] = bpy.data.materials.new(mat)
    me.materials.append(mats[mat]); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if shapes:
        ob.shape_key_add(name="Basis")
        for n, p in shapes.items(): ob.shape_key_add(name=n).data.foreach_set("co", to_blender(p).astype(np.float32).ravel())
    print("TRIS", name, sum(len(f) - 2 for f in faces)); return ob


def grid(nu, nv, wrap=False):
    f = []
    for j in range(nv - 1):
        for i in range(nu if wrap else nu - 1):
            a, b = j * nu + i, j * nu + (i + 1) % nu; f.append((a, b, b + nu, a + nu))
    return f


def skin(ob, rig, weights):
    """Tie a mesh to the skeleton. `weights` maps a bone name to one weight per vertex; the four strongest are kept."""
    names = list(weights); w = np.stack([np.broadcast_to(weights[n], len(ob.data.vertices)) for n in names], -1).astype(float); w = np.clip(w, 0, None); order = np.argsort(-w, 1); 
    for r in range(4, w.shape[1]): np.put_along_axis(w, order[:, r:r + 1], 0, 1)
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    for i, n in enumerate(names):
        g = ob.vertex_groups.new(name=n); hit = np.nonzero(w[:, i] > .002)[0]
        for v in hit: g.add([int(v)], float(w[v, i]), "REPLACE")
    ob.parent = rig; m = ob.modifiers.new("rig", "ARMATURE"); m.object = rig


def save(name, **kw):
    out = os.path.join(ROOT, "public", "models", name); bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True, export_morph=True, export_morph_normal=False, export_normals=True, export_texcoords=True, export_materials="EXPORT", export_animations=False, **kw); print("DONE", name, os.path.getsize(out) // 1024, "KB")
