"""Teenage Russell from the neck down: skeleton, hands, feet, the spider lily kimono, katana and scabbard.

Run: blender -b --factory-startup -P blender/teen_body.py      writes public/models/teen-body.glb
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from teen_mesh import add, grid, save, skin
from teen_shape import ease, pchip
from sculpt import capsule, ellipsoid, mesh_field, union

FLOOR = -8.5
v3 = lambda *a: np.array(a, float)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
mirror = v3(-1, 1, 1)

# ---------- skeleton: his left arm and leg (screen right); the other side is mirrored ----------
SHOULDER = v3(.92, -.82, -.20); DOWN = unit(v3(np.sin(np.radians(40)), -np.cos(np.radians(40)), 0)); ELBOW = SHOULDER + DOWN * 1.55; ALONG = unit(DOWN + v3(0, 0, .10)); WRIST = ELBOW + ALONG * 1.42
OUTER = unit(v3(DOWN[1] * -1, DOWN[0], 0)); FRONT = unit(np.cross(OUTER, ALONG)); FRONT *= np.sign(FRONT[2]); BACKHAND = unit(np.cross(ALONG, FRONT)); BACKHAND *= np.sign(BACKHAND[0])
HIP, KNEE, ANKLE = v3(.42, -3.50, -.15), v3(.54, -5.82, -.08), v3(.64, -7.98, -.20); TOE_OUT = np.radians(11); AHEAD = v3(np.sin(TOE_OUT), 0, np.cos(TOE_OUT)); SIDE = v3(np.cos(TOE_OUT), 0, -np.sin(TOE_OUT))
HAND = 1.10
at_hand = lambda u, v, w: WRIST + HAND * (np.multiply.outer(u, ALONG) + np.multiply.outer(v, FRONT) + np.multiply.outer(w, BACKHAND))
FINGERS = {"index": [(.50, .150, .006), (.705, .172, .000), (.835, .182, -.012), (.935, .186, -.026)], "middle": [(.525, .045, .014), (.755, .050, .010), (.895, .052, -.002), (1.0, .053, -.018)], "ring": [(.505, -.060, .008), (.715, -.074, .002), (.850, -.081, -.010), (.950, -.085, -.026)], "little": [(.465, -.152, -.006), (.625, -.180, -.010), (.725, -.194, -.020), (.810, -.203, -.032)], "thumb": [(.115, .105, -.040), (.300, .245, -.070), (.435, .305, -.080), (.560, .345, -.084)]}
THICK = {"index": (.060, .053, .047, .039), "middle": (.062, .055, .049, .040), "ring": (.058, .051, .046, .038), "little": (.051, .044, .040, .033), "thumb": (.080, .066, .056, .043)}
CHAIN = [30, 72, 118, 162]                              # coat tails, degrees round from the front

bones = {}
def bone(name, head, tail, parent=None): bones[name] = (np.asarray(head, float), np.asarray(tail, float), parent)
bone("root", (0, FLOOR, 0), (0, FLOOR + .6, 0)); bone("hips", (0, -3.45, -.15), (0, -2.85, -.15), "root"); bone("spine", (0, -2.85, -.15), (0, -2.05, -.18), "hips"); bone("chest", (0, -2.05, -.18), (0, -.45, -.20), "spine"); bone("neck", (0, -.45, -.20), (0, .20, -.12), "chest"); bone("head", (0, .20, -.12), (0, 1.3, -.1), "neck")
for tag, m in (("L", v3(1, 1, 1)), ("R", mirror)):
    n = lambda s: f"{s}{tag}"
    bone(n("clavicle"), v3(.16, -.62, -.12) * m, SHOULDER * m, "chest"); bone(n("upperarm"), SHOULDER * m, ELBOW * m, n("clavicle")); bone(n("forearm"), ELBOW * m, WRIST * m, n("upperarm")); bone(n("hand"), WRIST * m, at_hand(.5, 0, 0) * m, n("forearm"))
    for f, js in FINGERS.items():
        p = [at_hand(*j) for j in js]
        for i in range(3): bone(n(f"{f}{i + 1}"), p[i] * m, p[i + 1] * m, n("hand") if i == 0 else n(f"{f}{i}"))
    bone(n("thigh"), HIP * m, KNEE * m, "hips"); bone(n("shin"), KNEE * m, ANKLE * m, n("thigh")); bone(n("foot"), ANKLE * m, (ANKLE + AHEAD * .72 + v3(0, -.30, 0)) * m, n("shin")); bone(n("toe"), (ANKLE + AHEAD * .72 + v3(0, -.30, 0)) * m, (ANKLE + AHEAD * 1.1 + v3(0, -.32, 0)) * m, n("foot"))
    bone(n("hem"), v3(.72, -6.35, -.10) * m, v3(.80, -7.9, -.10) * m, n("shin"))
    for i, s in ((1, .62), (2, .97)):
        o = ELBOW + (WRIST - ELBOW) * s; bone(n(f"sleeve{i}a"), o * m, (o - OUTER * .75) * m, n("forearm")); bone(n(f"sleeve{i}b"), (o - OUTER * .75) * m, (o - OUTER * 1.5) * m, n(f"sleeve{i}a"))
    for c, deg in enumerate(CHAIN):
        a = np.radians(deg); pts = [v3(np.sin(a) * rx, y, -.15 + np.cos(a) * rz) for y, rx, rz in ((-2.75, 1.08, .78), (-3.75, 1.74, 1.14), (-4.85, 2.36, 1.48), (-6.0, 2.98, 1.78))]
        for i in range(3): bone(n(f"coat{c}{'abc'[i]}"), pts[i] * m, pts[i + 1] * m, "hips" if i == 0 else n(f"coat{c}{'abc'[i - 1]}"))

flip = lambda p: (p[0], -p[2], p[1])
arm = bpy.data.armatures.new("Rig"); rig = bpy.data.objects.new("Rig", arm); bpy.context.scene.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode="EDIT")
for k, (h, t, p) in bones.items():
    e = arm.edit_bones.new(k); e.head, e.tail = flip(h), flip(t); e.roll = 0
    if p: e.parent = arm.edit_bones[p]
bpy.ops.object.mode_set(mode="OBJECT")


def near(p, names, power=4., soft=.0):
    """Weights by closeness to each bone."""
    out = {}
    for n in names:
        a, b, _ = bones[n]; ab = b - a; h = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); d = np.linalg.norm(p - a - h[:, None] * ab, axis=1); out[n] = 1 / (d + soft + 1e-3) ** power
    return out


def put(name, mat, p, f, w, uvs=None, norm=None, both=False, tag="L"):
    """Add a skinned mesh; `both` also adds its mirror image on his right."""
    flat = lambda q: uvs or [q[:, :2], np.zeros((len(q), 2))]
    ob = add(name + (tag if both else ""), mat, p, f, flat(p), norm); skin(ob, rig, w)
    if both: q = p * mirror; ob = add(name + "R", mat, q, [t[::-1] for t in f], flat(q), None if norm is None else norm * mirror); skin(ob, rig, {(k[:-1] + "R" if k[-1] == "L" else k): x for k, x in w.items()})


def outwards(p, f):
    t = np.array([(q[0], q[1], q[2]) for q in f]); c = p - p.mean(0); return [q[::-1] for q in f] if np.einsum("ij,ij->i", c[t[:, 0]], np.cross(c[t[:, 1]], c[t[:, 2]])).sum() < 0 else f


# ---------- hands ----------
def hand():
    seg = {k: np.array(v, float) for k, v in FINGERS.items()}
    def field(p):
        d = ellipsoid(p, (.27, .0, .0), (.33, .205, .092)); d = union(d, ellipsoid(p, (.44, -.005, .004), (.13, .200, .075)), .06); d = union(d, ellipsoid(p, (.20, .10, -.055), (.20, .11, .075)), .06); d = union(d, ellipsoid(p, (.20, -.12, -.035), (.20, .08, .07)), .06); q = p * np.array([1, .78, 1.05], np.float32); d = union(d, capsule(q, (-.30, 0, 0), (.08, 0, 0), .108, .098), .08)
        for k, j in seg.items():
            r = THICK[k]; e = capsule(p, j[0], j[1], r[0], r[1])
            for i in (1, 2): e = union(e, capsule(p, j[i], j[i + 1], r[i], r[i + 1]), .018)
            d = union(d, e, .045 if k != "thumb" else .07)
        return d
    p, f = mesh_field(field, (-.30, -.36, -.22), (1.08, .46, .18), .0165); g = np.stack([(field((p + e).astype(np.float32)) - field((p - e).astype(np.float32))) for e in np.eye(3) * .008], -1); n = unit(g); P = at_hand(p[:, 0], p[:, 1], p[:, 2]); N = n @ np.stack([ALONG, FRONT, BACKHAND]); f = outwards(P, f)
    w = near(P, ["forearmL", "handL"] + [f"{k}{i}L" for k in FINGERS for i in (1, 2, 3)], 7); u = p[:, 0]; w["forearmL"] = np.where(u < .02, 1e9 * ease((.02 - u) / .16) + 1, 0); palm = ease((.50 - u) / .14) * (1 - ease((p[:, 1] - .17) / .06)); w["handL"] = w["handL"] * 1.0 + palm * 1e6
    keep = u > -.285; idx = np.cumsum(keep) - 1; f = [tuple(idx[list(q)]) for q in f if keep[list(q)].all()]; put("Hand", "TeenSkin", P[keep], f, {k: x[keep] for k, x in w.items()}, None, N[keep], True)


def tube(path, ru, rv, U, V, nt, closed=True, n=2.):
    th = np.linspace(0, 2 * np.pi, nt, endpoint=False); s, c = np.sin(th), np.cos(th); r = (np.abs(s) ** n + np.abs(c) ** n) ** (-1 / n); return (path[:, None] + (ru[:, None] * (r * c)[None])[..., None] * U + (rv[:, None] * (r * s)[None])[..., None] * V).reshape(-1, 3)


def arm_skin():
    m = np.linspace(.35, 1, 26); path = np.where(m[:, None] < .52, SHOULDER + (ELBOW - SHOULDER) * (m / .52)[:, None], ELBOW + (WRIST - ELBOW) * ((m - .52) / .48)[:, None]); r = np.interp(m, [.35, .5, .62, .85, 1.], [.20, .165, .178, .130, .108]); p = tube(path, r * .95, r * 1.12, OUTER, v3(0, 0, 1), 20); w = np.repeat(ease((m - .44) / .16), 20); f = outwards(p, grid(20, 26, True)); put("Arm", "TeenSkin", p, f, {"upperarmL": 1 - w, "forearmL": w}, both=True)
    # White under-sleeve showing at the wrist, and the black kimono sleeve over it.
    for name, mat, a, b, k in (("Cuff", "TeenWhite", .45, .955, 1.30), ("Under", "TeenCloth", .10, .90, 1.62)):
        m = np.linspace(a, b, 14); path = ELBOW + (WRIST - ELBOW) * m[:, None]; r = np.interp(m, [0, .5, 1], [.20, .165, .150]) * k; p = tube(path, r, r * 1.08, OUTER, v3(0, 0, 1), 24); f = outwards(p, grid(24, 14, True)); put(name, mat, p, f, {"forearmL": np.ones(len(p))}, both=True)


# ---------- feet ----------
def feet():
    def loc(p): q = p - ANKLE; return np.stack([q @ SIDE, q[..., 1], q @ AHEAD], -1)
    base = FLOOR + .125 - ANKLE[1]
    def field(p):
        d = capsule(p, (0, -.05, -.02), (0, 1.0, -.02), .165, .20); d = union(d, ellipsoid(p, (0, base + .15, -.16), (.17, .17, .22)), .10); d = union(d, capsule(p, (0, -.12, .02), (.00, base + .15, .62), .165, .13), .12); d = union(d, ellipsoid(p, (.02, base + .11, .58), (.235, .125, .32)), .08)
        t = union(capsule(p, (.06, base + .09, .70), (.09, base + .085, .93), .115, .095), capsule(p, (.16, base + .085, .60), (.18, base + .075, .84), .09, .075), .05); d = union(d, t, .05); d = union(d, capsule(p, (-.125, base + .095, .62), (-.120, base + .09, 1.0), .095, .085), .03); return np.maximum(d, base - p[..., 1])
    q, f = mesh_field(field, (-.36, base - .03, -.45), (.36, 1.0, 1.16), .026); P = ANKLE + q[:, :1] * SIDE + q[:, 1:2] * v3(0, 1, 0) + q[:, 2:] * AHEAD; f = outwards(P, f); up, toe = ease((q[:, 1] + .02) / .22), ease((q[:, 2] - .62) / .20) * (q[:, 1] < 0); put("Tabi", "TeenWhite", P, f, {"shinL": up, "footL": (1 - up) * (1 - toe), "toeL": (1 - up) * toe}, both=True)
    n = 40; th = np.linspace(0, 2 * np.pi, n, endpoint=False); L = np.where(np.cos(th) > 0, .80, .62); x = np.sign(np.sin(th)) * np.abs(np.sin(th)) ** .8 * (.285 + .025 * np.cos(th)); z = .34 + np.sign(np.cos(th)) * np.abs(np.cos(th)) ** .8 * L; rings = []
    for y, k in ((FLOOR + .125, 0.), (FLOOR + .125, .93), (FLOOR + .115, 1.), (FLOOR + .012, 1.), (FLOOR, .95), (FLOOR, 0.)): rings.append(v3(ANKLE[0], y, ANKLE[2]) + (x * k)[:, None] * SIDE + (.34 + (z - .34) * k)[:, None] * AHEAD)
    p = np.concatenate(rings); zz = (p - ANKLE) @ AHEAD; toe = ease((zz - .62) / .20); put("Sandal", "TeenCloth", p, outwards(p, grid(n, 6, True)), {"footL": 1 - toe, "toeL": toe}, [np.zeros((len(p), 2)), np.full((len(p), 2), .3)], both=True)
    for i, (sx, name) in enumerate(((.27, "StrapA"), (-.27, "StrapB"))):
        c = np.array([(-.035, base + .02, .86), (-.03 + sx * .15, base + .25, .74), (sx * .62, base + .285, .50), (sx * 1.0, base + .14, .28), (sx * 1.04, base - .02, .16)]); t = np.linspace(0, 1, 5); m = np.linspace(0, 1, 18); c = np.stack([pchip(t, c[:, k])(m) for k in range(3)], -1); c = ANKLE + c[:, :1] * SIDE + c[:, 1:2] * v3(0, 1, 0) + c[:, 2:] * AHEAD; p = tube(c, np.full(18, .038), np.full(18, .045), v3(0, 1, 0), SIDE, 8); put(name, "TeenCloth", p, outwards(p, grid(8, 18, True)), {"footL": np.ones(len(p))}, [np.zeros((len(p), 2)), np.full((len(p), 2), .6)], both=True)


# ---------- torso ----------
RX = pchip([-3.6, -3.0, -2.5, -2.0, -1.5, -1.05, -.78, -.56, -.42, -.30, -.16, 0, .40], [.98, .88, .80, .86, .97, 1.05, 1.02, .82, .58, .37, .278, .262, .262]); RZ = pchip([-3.6, -2.5, -1.6, -.80, -.42, -.28, -.10, .40], [.60, .50, .56, .47, .32, .245, .215, .215]); CZ = pchip([-3.6, -1.4, -.4, 0, .40], [-.15, -.17, -.20, -.14, -.07])


def body(phi, y, puff=0., n=2.2):
    s, c = np.sin(phi), np.cos(phi); r = (np.abs(s) ** n + np.abs(c) ** n) ** (-1 / n); return np.stack([(RX(y) + puff) * r * s, y * np.ones_like(s), CZ(y) + (RZ(y) + puff) * r * c], -1)


def torso_weights(p):
    y, x = p[:, 1], np.abs(p[:, 0]); neck = ease((y + .52) / .42) * (x < .5); hips = ease((-2.55 - y) / .6); chest = ease((y + 2.45) / .8); sh = ease((x - .62) / .42) * ease((y + 1.75) / .6) * (1 - neck); arm_ = sh * .55 * ease((x - .85) / .25); L = p[:, 0] > 0
    return {"neck": neck, "hips": hips, "spine": (1 - hips) * (1 - chest) * (1 - neck), "chest": (1 - neck) * chest * (1 - sh), "clavicleL": (sh - arm_) * L, "clavicleR": (sh - arm_) * ~L, "upperarmL": arm_ * L, "upperarmR": arm_ * ~L}


# Where the inner collar runs: height at each angle from the front.
EDGE = pchip([0, .06, .12, .25, .54, .9, 1.4, 2.2, np.pi], [-1.36, -.92, -.70, -.48, -.31, -.19, -.10, -.02, .02])


def torso():
    ph = np.linspace(-np.pi, np.pi, 64, endpoint=False); ys = np.linspace(.42, -1.7, 60); P, Y = np.meshgrid(ph, ys); p = body(P.ravel(), Y.ravel()); w = torso_weights(p); top = ease((p[:, 1] - .05) / .25); w = {k: x * (1 - top) for k, x in w.items()}; w["head"] = top * .75; w["neck"] = w["neck"] + top * .25; put("Neck", "TeenSkin", p, outwards(p, grid(64, 60, True)), w, [p[:, :2], np.stack([np.full(len(p), 3.), np.zeros(len(p))], -1)])
    n = 121; ph = np.linspace(-np.pi, np.pi, n); a = np.abs(ph); top = EDGE(np.clip(a - .02, 0, np.pi)); rows = 40; T = np.linspace(0, 1, rows); p = np.concatenate([body(ph, top + (-3.5 - top) * t, .030 + .012 * np.sin(ph * 5 + t * 9) * t) for t in T]); put("Inner", "TeenCloth", p, outwards(p, grid(n, rows)), torso_weights(p), [p[:, :2], np.full((len(p), 2), .15)])
    for name, side, puff, over in (("CollarR", -1, .042, 0), ("CollarL", 1, .056, .17)):
        m = 70; t = np.linspace(0, 1, m); a = np.pi * (1 - t) - over * t; top = np.where(a > 0, EDGE(np.clip(a - .02, 0, np.pi)), EDGE(0) + a * 1.6); inn = body(side * a, top + .015, puff); outp = body(side * (a + .085 * np.clip(t * 1.6, 0, 1)), top - .115, puff); mid = (inn + outp) / 2 * v3(1.01, 1, 1) + v3(0, 0, .012); p = np.concatenate([inn, mid, outp]); f = grid(m, 3); put(name, "TeenWhite", p, f if side > 0 else [q[::-1] for q in f], torso_weights(p))
    # Obi, its fold lines come from the shader; then the hakama's tie and knot.
    for name, y0, y1, puff, tone in (("Obi", -2.02, -2.62, .075, .8), ("Tie", -2.24, -2.44, .105, .9)):
        ph = np.linspace(-np.pi, np.pi, 72, endpoint=False); T = np.array([0, .02, .12, .5, .88, .98, 1]); k = np.array([-.05, 0, .012, .016, .012, 0, -.05]); p = np.concatenate([body(ph, y0 + (y1 - y0) * t, puff + q) for t, q in zip(T, k)]); put(name, "TeenCloth", p, outwards(p, grid(72, 7, True)), torso_weights(p), [np.stack([np.tile(ph, 7), np.repeat(T, 72)], -1), np.full((len(p), 2), tone)])
    zf = float(body(np.array([0.]), np.array([-2.34]), .12)[0, 2])
    def blob(name, c, r, mat="TeenCloth", tone=.9, bone_="hips"):
        th, u = np.meshgrid(np.linspace(0, 2 * np.pi, 20, endpoint=False), np.linspace(.02, np.pi - .02, 12)); s = lambda q, e: np.sign(q) * np.abs(q) ** e; p = v3(*c) + np.stack([s(np.sin(u), .6) * s(np.cos(th), .6) * r[0], s(np.cos(u), .6) * r[1], s(np.sin(u), .6) * s(np.sin(th), .7) * r[2]], -1).reshape(-1, 3); put(name, mat, p, outwards(p, grid(20, 12, True)), {bone_: np.ones(len(p))}, [np.zeros((len(p), 2)), np.full((len(p), 2), tone)])
    blob("Knot", (.02, -2.34, zf + .02), (.115, .15, .075)); 
    for i, (x, l) in enumerate(((-.11, .72), (.12, .86))):
        m = np.linspace(0, 1, 12); path = np.stack([x * (.3 + m * .9), -2.42 - l * m, zf + .02 - .05 * m + .03 * np.sin(m * 6 + i)], -1); p = tube(path, np.interp(m, [0, .2, 1], [.045, .075, .085]), np.full(12, .018), v3(1, 0, 0), v3(0, 0, 1), 8, n=4); put(f"Tail{i}", "TeenCloth", p, outwards(p, grid(8, 12, True)), {"hips": np.ones(len(p))}, [np.zeros((len(p), 2)), np.full((len(p), 2), .9)])


# ---------- hakama: two wide pleated legs ----------
def hakama():
    nt, ny = 96, 54; ys = np.linspace(-2.50, -7.86, ny); th = np.linspace(0, 2 * np.pi, nt, endpoint=False); T, Y = np.meshgrid(th, ys); c, s = np.cos(T), np.sin(T); down = np.clip((-2.5 - Y) / 5.36, 0, 1)
    cx = pchip([0, .2, .45, 1], [.40, .45, .55, .80])(down); rx = pchip([0, .10, .25, .5, 1], [.47, .56, .66, .80, 1.06])(down); rz = pchip([0, .10, .25, .5, 1], [.58, .70, .78, .86, 1.04])(down); r = (np.abs(c) ** 2.5 + np.abs(s) ** 2.5) ** (-1 / 2.5)
    # Knife pleats: a slow rise and a quick fold back, deeper towards the hem and in front.
    k = 11; w = (T * k / (2 * np.pi) + .15) % 1; pleat = np.where(w < .82, w / .82, (1 - w) / .18); r = r * (1 + (pleat - .5) * (.018 + .105 * down)); x = cx + rx * r * c; z = -.13 + rz * r * s; x = np.where(Y > -4.3, np.maximum(x, -.05 + .05 * down), x)
    y = Y - .10 * down**3 * (-s) * .8; p = np.stack([x, y, z], -1).reshape(-1, 3); hip = ease((p[:, 1] + 4.25) / 1.35); kn = ease((-5.35 - p[:, 1]) / .9); hem = ease((-6.1 - p[:, 1]) / 1.0); w8 = {"hips": hip, "thighL": (1 - hip) * (1 - kn), "shinL": (1 - hip) * kn * (1 - hem), "hemL": (1 - hip) * kn * hem}
    f = outwards(p, grid(nt, ny, True)); uv = [np.stack([(T * k / (2 * np.pi) + .15).ravel(), down.ravel()], -1), np.full((len(p), 2), 2.)]; put("Hakama", "TeenCloth", p, f, w8, uv, both=True)


# ---------- haori ----------
OPEN = pchip([-6.95, -5.6, -4.4, -3.4, -2.6, -1.6, -.9, -.5, -.28, 0], [2.02, 1.74, 1.42, 1.06, .74, .54, .47, .42, .335, .24])          # half the front opening
HX = pchip([-6.95, -5.6, -4.4, -3.4, -2.8, -2.2], [3.25, 2.72, 2.16, 1.60, 1.22, .98]); HZ = pchip([-6.95, -5.6, -4.4, -3.4, -2.8, -2.2], [1.92, 1.68, 1.36, 1.04, .82, .64])


def coat_point(u, t):
    """u: 0 at the middle of the back, +-1 at the front edges. t: 0 at the neck, 1 at the hem."""
    a, side = np.abs(u), np.sign(u); y0 = pchip([0, .35, .62, .82, 1], [.03, -.03, -.13, -.23, -.30])(a); y = y0 + (-6.95 - y0) * t; low = ease((-1.9 - y) / 1.0); rx = (RX(np.maximum(y, -3.5)) + .10) * (1 - low) + HX(y) * low; rz = (RZ(np.maximum(y, -3.5)) + .105) * (1 - low) + HZ(y) * low; phi0 = np.arcsin(np.clip(OPEN(y) / rx, 0, .98)); phi = np.pi - a * (np.pi - phi0)
    fold = ease((-2.0 - y) / 3.2); wave = np.sin(phi * 7.0 + .6 * side) + .5 * np.sin(phi * 13 + 1.7 * side + y * .5); k = 1 + wave * .060 * fold; n = 2.2; s, c = np.sin(phi), np.cos(phi); r = (np.abs(s) ** n + np.abs(c) ** n) ** (-1 / n) * k; flip = ease((a - .88) / .12) * ease((-3.0 - y) / 2.6)          # the front edges fold back and show the lining
    return np.stack([rx * r * s * side + side * .52 * flip**1.4, y + .10 * flip * ease((-5.5 - y) / 1.4), CZ(np.maximum(y, -3.5)) + rz * r * c + .16 * np.sin(np.pi * np.minimum(flip, .8))], -1), phi


def coat_weights(p, phi):
    w = torso_weights(p); y = p[:, 1]; low = ease((-2.35 - y) / .75); w = {k: v * (1 - low) for k, v in w.items()}; deg = np.degrees(phi); L = p[:, 0] >= 0; seg = [ease((-2.35 - y) / .75), ease((-3.4 - y) / .75), ease((-4.4 - y) / .75)]; part = [seg[0] - seg[1], seg[1] - seg[2], seg[2]]
    for c, d in enumerate(CHAIN):
        lo = CHAIN[c - 1] if c else -999; hi = CHAIN[c + 1] if c < 3 else 999; k = np.where(deg < d, np.clip((deg - lo) / (d - lo), 0, 1) if c else 1., np.clip((hi - deg) / (hi - d), 0, 1) if c < 3 else 1.)
        for i in range(3): w[f"coat{c}{'abc'[i]}L"] = k * part[i] * L; w[f"coat{c}{'abc'[i]}R"] = k * part[i] * ~L
    return w


def haori():
    nu, nt = 141, 62; U, T = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nt)); p, phi = coat_point(U.ravel(), T.ravel()); w = coat_weights(p, phi); f = grid(nu, nt); mid = p[f[nu // 2][0]]; e = np.cross(p[f[nu // 2][1]] - mid, p[f[nu // 2][2]] - mid); f = [q[::-1] for q in f] if e[2] > 0 else f
    put("Haori", "TeenCoat", p, f, w, [np.stack([U.ravel(), T.ravel()], -1), np.zeros((len(p), 2))]); c = np.stack([0 * p[:, 1], p[:, 1], CZ(np.maximum(p[:, 1], -3.5))], -1); q = p - unit(p - c) * .028; put("Lining", "TeenLining", q, [t[::-1] for t in f], w)
    # The plain black band that edges the front and the neck.
    m = 150; s = np.linspace(-1, 1, m); a = np.abs(s); t = np.clip((a - .30) / .70, 0, 1); u = np.where(a < .30, s / .30, np.sign(s)); rows = []
    for d, lift in ((0, 0.), (.02, .030), (.5, .036), (.98, .026), (1, 0.)):
        g, ph = coat_point(u * np.where(a < .30, 1, 1 - d * .115 * (.55 + .45 * np.clip(1 - t, 0, 1))), np.maximum(t, 0) + np.where(a < .30, d * .030, d * .030 * np.clip(1 - t * 6, 0, 1))); rows.append(g + unit(g - np.stack([0 * t, g[:, 1], CZ(np.maximum(g[:, 1], -3.5))], -1)) * lift)
    p = np.concatenate(rows); g, ph = coat_point(np.tile(u, 5), np.tile(t, 5)); f = grid(m, 5); k = f[m // 2 + 2 * (m - 1)]; e = np.cross(p[k[1]] - p[k[0]], p[k[2]] - p[k[0]]); f = [q[::-1] for q in f] if e[2] > 0 else f; put("Lapel", "TeenCloth", p, f, coat_weights(g, ph), [np.stack([np.tile(s, 5), np.repeat([0, .02, .5, .98, 1], m)], -1), np.full((len(p), 2), .5)])


def sleeves():
    ns, nq = 46, 56; S = np.linspace(0, 1, ns); q = np.linspace(0, 1, nq, endpoint=False); reach = 1.55 + 1.42; start = SHOULDER - DOWN * .20
    def shape(shrink):
        rows = []
        for s in S:
            d = s * (reach + .20 + .02); c = start + DOWN * min(d, 1.75) + ALONG * max(d - 1.75, 0); r = np.interp(s, [0, .05, .12, .22, .5, .8, 1], [.10, .22, .295, .325, .37, .50, .60]) - shrink; drop = np.interp(s, [0, .12, .30, .55, .8, .96, 1], [.45, .56, .88, 1.30, 1.66, 1.80, 1.74]) - shrink; th = q * 2 * np.pi; up = np.cos(th); side = np.sin(th); h = np.where(up > 0, up * r, -np.abs(up) ** .92 * drop); body_ = np.where(up > 0, 1, 1 - .62 * np.abs(up) ** 1.3); fold = .035 * np.sin(s * 15 + up * 3.2) * (.4 + np.abs(up)) + .022 * np.sin(s * 31 - up * 4); z = side * (min(r, .30 + .18 * s) * 1.02 * body_ + fold * np.abs(side)); lag = np.where(up < 0, np.abs(up) * .10 * s, 0); rows.append(c + h[:, None] * OUTER + z[:, None] * v3(0, 0, 1) + lag[:, None] * DOWN)
        return np.concatenate(rows)
    p, inner = shape(0), shape(.03); s = np.repeat(S, nq); up = np.tile(np.cos(q * 2 * np.pi), ns); d = s * 3.19 - .20; el = ease((d - 1.55 + .38) / .76); low = np.clip(-up, 0, 1); hang = ease((low - .12) / .5) * ease((s - .28) / .30); tail = ease((low - .55) / .35); b = np.clip((s - .72) / .22, 0, 1); hold = 1 - hang; sh = 1 - ease(s / .14)
    w = {"upperarmL": hold * (1 - el) * (1 - sh * .75), "clavicleL": hold * (1 - el) * sh * .45, "chest": hold * (1 - el) * sh * .30, "forearmL": hold * el, "sleeve1aL": hang * (1 - b) * (1 - tail), "sleeve1bL": hang * (1 - b) * tail, "sleeve2aL": hang * b * (1 - tail), "sleeve2bL": hang * b * tail}
    f = outwards(p, grid(nq, ns, True)); put("Sleeve", "TeenCoat", p, f, w, [np.stack([s, np.tile(q, ns)], -1), np.ones((len(p), 2))], both=True); put("SleeveIn", "TeenLining", inner, [t[::-1] for t in f], w, both=True)


# ---------- katana: origin at the guard, blade along +y, edge towards -x ----------
def sword():
    def solo(name, mat, p, f, tone=0., uv=None): add(name, mat, p, outwards(p, f), [uv if uv is not None else p[:, :2], np.full((len(p), 2), tone)])
    L, n = 4.05, 70; t = np.linspace(0, 1, n); bend = .165 * (t * (2 - t)) * 1.0; wide = .088 * (1 - .22 * t); tip = np.clip((t - .955) / .045, 0, 1); back = wide; edge = -wide + tip**1.6 * wide * 1.9; ridge = back * .25 * (1 - tip) + tip * edge * .4 + tip * back * .6; th = .026 * (1 - .3 * t) * (1 - tip * .75)
    ring = lambda x, z: np.stack([bend + x, t * L, z * np.ones(n)], -1); cols = [ring(back, 0 * t), ring(ridge, th), ring(edge, 0 * t), ring(ridge, -th)]; p = np.stack(cols, 1).reshape(-1, 3); u = np.tile([1, .62, 0, .62], n); f = grid(4, n, True) + [(0, 1, 2, 3), (4 * n - 1, 4 * n - 2, 4 * n - 3, 4 * n - 4)]
    q = []; g = []
    for a in f: g.append(tuple(range(len(q), len(q) + 4))); q += list(a)                                          # hard edges: every face keeps its own corners
    solo("Blade", "TeenBlade", p[q], g, 0, np.stack([u, np.repeat(t, 4)], -1)[q])
    def lathe(name, mat, rows, sx=1., sz=1., tone=0., curve_=0., nt=36):
        th = np.linspace(0, 2 * np.pi, nt, endpoint=False); p = np.concatenate([np.stack([np.cos(th) * r * sx + curve_ * (y / L) * (2 - y / L), np.full(nt, y), np.sin(th) * r * sz], -1) for r, y in rows]); solo(name, mat, p, grid(nt, len(rows), True), tone, np.stack([np.tile(th / (2 * np.pi), len(rows)), np.repeat([y for _, y in rows], nt)], -1))
    lathe("Guard", "TeenGold", [(.02, .036), (.25, .036), (.285, .046), (.318, .040), (.330, .0), (.318, -.040), (.285, -.046), (.25, -.036), (.02, -.036)], tone=1); lathe("Collet", "TeenGold", [(.01, .12), (.098, .12), (.105, .03)], 1, .55)
    lathe("Grip", "TeenGrip", [(.108, -.05), (.114, -.10), (.104, -.70), (.112, -1.36), (.110, -1.40)], 1, .74); lathe("Pommel", "TeenGold", [(.118, -1.36), (.126, -1.40), (.124, -1.50), (.09, -1.545), (.01, -1.55)], 1, .76); lathe("Ferrule", "TeenGold", [(.112, -.04), (.124, -.05), (.124, -.13), (.112, -.14)], 1, .76)
    rows = [(.02, .055), (.120, .055), (.132, .062)] + [(.132 - .018 * k, .062 + k * 4.16) for k in np.linspace(.02, .98, 26)] + [(.110, 4.20), (.08, 4.245), (.01, 4.25)]; lathe("SheathBody", "TeenLacquer", rows, 1, .66, 0, .165); lathe("SheathMouth", "TeenGold", [(.12, .045), (.142, .05), (.142, .17), (.13, .18)], 1, .68); lathe("SheathEnd", "TeenGold", [(.118, 3.92), (.124, 3.94), (.120, 4.21), (.085, 4.262), (.01, 4.27)], 1, .69, 0, .165)
    m = np.linspace(0, 1, 60); a = m * 2 * np.pi * 4; p = tube(np.stack([np.cos(a) * .148 + .012, .60 + m * .22, np.sin(a) * .105], -1), np.full(60, .022), np.full(60, .022), v3(0, 1, 0), v3(.7, 0, .7), 6); solo("SheathCord", "TeenCord", p, grid(6, 60, True))
    for i, (x, l) in enumerate(((-.05, .95), (.05, 1.20))): m = np.linspace(0, 1, 16); p = tube(np.stack([-.15 - .10 * np.sin(m * 2.6), .74 + l * m, .10 + x * (1 + m * 1.5)], -1), np.full(16, .022), np.full(16, .022), v3(1, 0, 0), v3(0, 0, 1), 6); solo(f"SheathTassel{i}", "TeenCord", p, grid(6, 16, True))


hand(); arm_skin(); feet(); torso(); hakama(); haori(); sleeves(); sword()
save("teen-body.glb", export_skins=True)
