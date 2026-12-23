"""Hard-surface helpers: rounded slabs, bevelled panels, light strips."""
from sculpt import *

def outline(w, d, r, seg=8, c=(0, 0)):
    P = []
    for (sx, sy, a0) in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg); P.append((c[0] + sx * (w/2 - r) + r * math.cos(a), c[1] + sy * (d/2 - r) + r * math.sin(a)))
    return np.array(P)

def inset(P, k):
    a = np.roll(P, 1, 0); b = np.roll(P, -1, 0); t = b - a; t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
    return P + np.stack([-t[:, 1], t[:, 0]], 1) * k

def slab(name, P, z0, z1, bev, mat, steps=3, xf=None):
    """Extrude outline P from z0 to z1 with a rounded bevel. xf maps (x, y, z) to world."""
    rows = []
    for i in range(steps + 1):
        a = math.pi / 2 * i / steps; rows.append((bev * (1 - math.sin(a)), z0 + bev * (1 - math.cos(a))))
    rows += [(k, z1 - (z - z0)) for k, z in rows[::-1]]
    n = len(P); pts = [(*p, z) for k, z in rows for p in inset(P, k)]
    f = [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for i in range(len(rows)-1) for j in range(n)]
    f += [tuple(range(n))[::-1], tuple(range((len(rows)-1)*n, len(rows)*n))]
    if xf: pts = [xf(*p) for p in pts]
    ob = make(name, pts, f, mat); fix_normals(ob); return ob

def fix_normals(ob, angle=38):
    import bmesh
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
    ob.data.set_sharp_from_angle(angle=math.radians(angle))

def box(name, c, size, bev, mat, steps=2, xf=None):
    return slab(name, outline(size[0], size[1], max(bev * 1.2, .001), 3, c[:2]), c[2] - size[2]/2, c[2] + size[2]/2, bev, mat, steps, xf)

def strip(name, P, r, mat, closed=False, n=None):
    P = [np.array(p, dtype=float) for p in P]; 
    if closed: P = P + [P[0]]
    pts, f = [], []
    for a, b in zip(P[:-1], P[1:]):
        t = (b - a) / np.linalg.norm(b - a); u = np.cross(t, [0, 0, 1.0]); u = np.array([1., 0, 0]) if np.linalg.norm(u) < .1 else u / np.linalg.norm(u); v = np.cross(t, u); o = len(pts)
        for e in (a - t * r * .6, b + t * r * .6): pts += [e + r * (math.cos(k) * u + math.sin(k) * v) for k in np.arange(6) * math.pi / 3]
        f += [(o+i, o+(i+1) % 6, o+6+(i+1) % 6, o+6+i) for i in range(6)] + [tuple(range(o, o+6))[::-1], tuple(range(o+6, o+12))]
    ob = make(name, pts, f, mat); fix_normals(ob, 70); return ob

def export(name, here):
    import os
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, name + ".blend"), compress=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(here, "raw", name[4:] + ".glb"), export_format="GLB", export_animations=False, export_yup=True, export_apply=True)
    print("TRIS", name, sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons))
