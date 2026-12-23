"""RSX avatar: head, face and hair."""
import math
import numpy as np
from sculpt import *

HC = (0, .02, 1.80)            # head centre
EYE = (.176, 1.655)            # |x|, z of each eye
EYE_R = .20                    # eyeball radius: large, so the eye sits flush like a toy's


def skull(p):
    d = ellipsoid(p, (0, .03, 1.84), (.350, .345, .33))
    d = union(d, ellipsoid(p, (0, -.010, 1.650), (.345, .315, .215)), .14)       # one round face: no separate cheeks or jaw
    q = p.copy(); q[..., 0] = np.abs(q[..., 0])
    d = union(d, ellipsoid(q, (.105, -.120, 1.575), (.175, .175, .125)), .13)    # a little fullness low on the cheeks
    d = union(d, sphere(p, (0, -.322, 1.606), .017), .030)                       # button nose
    return d

def ear(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0])
    q = rot(q, (.355, .03, 1.63), (0, 0, 1), -28)
    d = ellipsoid(q, (.400, .015, 1.622), (.072, .052, .094))
    d = cut(d, ellipsoid(q, (.432, -.042, 1.626), (.042, .036, .060)), .025)
    return d

def almond(p):
    """Eye opening: flat heavy upper lid sloping to the nose, rounder below."""
    x = np.abs(p[..., 0]) - EYE[0]; z = p[..., 2] - EYE[1]
    u = np.clip(x / .094, -1, 1)
    top = .013 + .017 * u - .026 * np.abs(u) ** 3.2
    bot = -.055 * (1 - np.abs(u) ** 2.4) ** .75 + .004 * u
    return np.maximum(np.maximum(z - top, bot - z), np.abs(x) - .094) * .8

def face(p):
    d = union(skull(p), ear(p), .03)
    a = almond(p)
    d = cut(d, np.maximum(a, p[..., 1] + .12), .010)
    neck = capsule(p, (0, .03, 1.24), (0, .03, 1.50), .105, .105)
    return union(d, neck, .05)

def surface_y(x, z, field=skull):
    """Front surface depth at (x, z)."""
    ys = np.linspace(-.6, 0, 2400, dtype=np.float32)
    d = field(np.stack([np.full_like(ys, x), ys, np.full_like(ys, z)], -1))
    return float(ys[np.argmax(d < 0)])


# ---------- hair ----------
def on_head(az, pol, r):
    """Spherical point: az 0 = face, + = his left; pol 0 = top."""
    a, t = math.radians(az), math.radians(pol)
    return np.array([HC[0] + r * 1.02 * math.sin(t) * math.sin(a), HC[1] + .02 - r * math.sin(t) * math.cos(a), HC[2] + .035 + r * (.98 + .08 * max(math.cos(t), 0)) * math.cos(t)])

def front(x, z, r):
    """Point over the forehead at a given x, z, r from the head centre."""
    y2 = r * r - x * x - (z - HC[2] - .035) ** 2
    return np.array([x, HC[1] + .02 - math.sqrt(max(y2, 0)), z])

def lock(path, width, thick=.46, n=22, ring=16, groove=.13, phase=0.):
    """One soft sculpted petal of hair: full through the middle, curling to a rounded tip, with shallow combed grooves."""
    path = catmull(path, n); k = np.linspace(0, 1, n)
    N = path - np.array([HC[0], HC[1] + .02, HC[2] - .02])
    prof = np.where(k < .40, .66 + .34 * np.sin(k / .40 * math.pi / 2), 1 - np.clip((k - .40) / .60, 0, 1) ** 1.75)
    prof = np.maximum(prof, .03)
    pts, f, t = sweep(path, N, width * prof, width * thick * prof ** .85, ring, .90)
    a = np.tile(np.linspace(0, 2 * math.pi, ring, endpoint=False), n); mid = np.repeat(path, ring, 0)
    pts = mid + (pts - mid) * (1 - groove * (.5 + .5 * np.cos(4 * a + phase)) * np.clip(np.sin(a), 0, 1) * np.repeat(np.sin(np.clip(k * 1.1, 0, 1) * math.pi) ** .6, ring))[:, None]
    return pts, f, t

def hair_locks():
    """Layered from the neck up, so each tier overlaps the roots of the one below."""
    L = []; rnd = np.random.default_rng(11)
    def H(w, *c, **kw): L.append(([on_head(*q) for q in c], w, kw))
    def F(w, *c, **kw): L.append(([front(*q) for q in c], w, kw))
    def petal(az, pol, tip, w, r, bend, flick, **kw):
        """Root at (az, pol) falling to polar angle tip; bend swings the tip sideways, flick lifts it off the head."""
        d = tip - pol; H(w, (az, pol, r - .045), (az - bend * .45, pol + d * .28, r + .020), (az - bend * .55, pol + d * .60, r + .022), (az + bend * .05, pol + d * .86, r + flick * .40), (az + bend * .80, tip + 1, r + flick * .95), (az + bend * 1.45, tip + 1, r + flick * 1.45), phase=rnd.uniform(0, 6.3), **kw)
    # Neck and lower back
    for i, az in enumerate(range(114, 247, 19)): petal(az, 84, 138 + (i % 2) * 6, .084, .420, 10 if i % 2 else -10, .050)
    for i, az in enumerate(range(106, 255, 21)): petal(az, 66, 119 + (i % 2) * 8, .098, .452, -13 if i % 2 else 13, .070)
    for i, az in enumerate(range(98, 263, 27)): petal(az, 44, 100 + (i % 2) * 8, .114, .478, 15 if i % 2 else -13, .080)
    # Sides, sweeping down to the tops of the ears
    for s in (-1, 1):
        petal(s * 60, 54, 97, .070, .432, s * 6, .015); petal(s * 80, 56, 95, .078, .446, s * 10, .040); petal(s * 104, 52, 106, .088, .452, s * 10, .060)
        petal(s * 74, 34, 88, .094, .474, s * 14, .085); petal(s * 98, 34, 92, .100, .478, s * 14, .095)
    # Middle tiers: the wide, tousled silhouette
    for i, az in enumerate(range(112, 249, 27)): petal(az, 22, 77 + (i % 2) * 9, .124, .504, -16 if i % 2 else 15, .085)
    for s in (-1, 1):
        petal(s * 54, 20, 78, .122, .490, s * 15, .075, thick=.38); petal(s * 80, 16, 73, .138, .500, s * 15, .090, thick=.36); petal(s * 106, 18, 80, .112, .506, s * 16, .095)
    # Fringe: curtains falling from an off-centre part
    F(.098, (-.16, 2.20, .430), (-.31, 2.11, .488), (-.415, 1.97, .500), (-.420, 1.83, .492), (-.365, 1.725, .484), (-.410, 1.660, .505))
    F(.098, (.13, 2.20, .430), (.29, 2.11, .488), (.400, 1.98, .500), (.412, 1.84, .492), (.360, 1.730, .484), (.410, 1.665, .505), phase=2.)
    F(.092, (-.08, 2.21, .435), (-.200, 2.12, .492), (-.300, 1.98, .498), (-.310, 1.85, .478), (-.250, 1.755, .455), (-.262, 1.700, .455), phase=1.)
    F(.094, (.05, 2.21, .435), (.175, 2.13, .492), (.275, 1.99, .498), (.290, 1.86, .478), (.238, 1.760, .455), (.250, 1.700, .455), phase=4.)
    F(.080, (-.045, 2.20, .437), (-.100, 2.13, .490), (-.175, 2.01, .492), (-.192, 1.90, .468), (-.140, 1.810, .440), (-.092, 1.765, .432), phase=3.)
    F(.084, (-.012, 2.20, .437), (.065, 2.13, .492), (.142, 2.01, .494), (.160, 1.90, .468), (.115, 1.805, .440), (.062, 1.755, .432), phase=5.)
    # Crown: short petals spilling out of the whorl
    for i, az in enumerate((-76, -50, 48, 74, 104, 138, 172, 206, 240, 268)):
        b = 18 if i % 2 else -14; e = 46 + (i % 3) * 6
        H(.124, (az, -8, .455), (az, 5, .500), (az - b * .5, e * .38, .526), (az - b * .4, e * .70, .530), (az + b * .7, e, .545), (az + b * 1.3, e + 3, .572), phase=rnd.uniform(0, 6.3), thick=.38)
    # Over the top of the part, laid along the fringe so no scalp or cap shows
    for s, x in ((-1, -.03), (1, .0)):
        F(.092, (x + s * .02, 2.300, .470), (x + s * .070, 2.285, .492), (x + s * .165, 2.200, .505), (x + s * .260, 2.075, .510), (x + s * .325, 1.960, .512), (x + s * .375, 1.900, .528), phase=2. + s)
        F(.074, (x + s * .00, 2.290, .468), (x + s * .030, 2.265, .486), (x + s * .085, 2.170, .500), (x + s * .150, 2.060, .504), (x + s * .185, 1.970, .500), phase=s * 1.)
    return L

def tuft():
    b = on_head(6, 5, .515)
    P = [b + V(-.02, .02, -.06), b + V(-.015, .02, .035), b + V(.012, .012, .098), b + V(.066, -.004, .122), b + V(.118, -.018, .100), b + V(.140, -.024, .066)]
    path = catmull(P, 20); k = np.linspace(0, 1, 20)
    w = .034 * np.maximum(np.cos(np.clip((k - .20) / .80, 0, 1) * math.pi / 2) ** .6, .05)
    return sweep(path, np.tile([0., -1., .2], (20, 1)), w, w * .8, 12)

def hair_cap(p):
    d = ellipsoid(p, (0, .055, 1.86), (.415, .405, .480))
    d = union(d, ellipsoid(p, (0, .115, 1.63), (.355, .300, .215)), .08)          # nape
    front = np.maximum(np.maximum(p[..., 1] + .13, p[..., 2] - 1.99 + .3 * np.abs(p[..., 0])), np.abs(p[..., 0]) - .325)
    d = cut(d, front * .8, .03)                                                  # open the forehead
    side = np.maximum(p[..., 1] - .085, p[..., 2] - 1.74)                      # leave the ears clear
    d = cut(d, side * .8, .03)
    return inter(d, -(p[..., 2] - 1.475), .05)


def build():
    skin = material("Skin", (.95, .74, .61), .55, vcol=True); hairm = material("Hair", (.050, .046, .054), .60)
    dark = material("Lash", (.04, .03, .035), .5); lip = material("Lip", (.45, .20, .17), .6); eye = material("Eye", (1, 1, 1), .08)
    out = {}
    head = sculpt("Head", face, (-.47, -.42, 1.22), (.47, .42, 2.20), .0065, skin, 18000, (skull, ear, almond, rot, ellipsoid, capsule))
    P = coords(head); out["head"] = head; X = np.abs(P[:, 0])
    base = np.array([.930, .700, .575]); C = np.tile(base, (len(P), 1))
    def tint(col, w): C[:] = C + (np.array(col) - C) * w[:, None]
    tint((.93, .50, .42), .42 * np.exp(-(((X - .225) / .080) ** 2 + ((P[:, 2] - 1.580) / .050) ** 2)) * (P[:, 1] < -.05))
    tint((.90, .46, .38), .62 * np.exp(-(((P[:, 0]) / .026) ** 2 + ((P[:, 2] - 1.606) / .022) ** 2)) * (P[:, 1] < -.2))
    tint((.88, .48, .40), .45 * smooth(.35, .41, X) * smooth(1.76, 1.60, P[:, 2]))
    tint((.70, .42, .34), .55 * smooth(.012, -.006, almond(P)) * (P[:, 1] < -.1))
    set_color(head, C); set_sway(head, np.zeros(len(P)))

    # Hair
    capo = sculpt("HairCap", hair_cap, (-.5, -.45, 1.45), (.5, .55, 2.35), .012, hairm, 5000, (ellipsoid,)); set_sway(capo, np.zeros(len(capo.data.vertices)))
    parts = [capo]
    for i, (c, w, k) in enumerate(hair_locks()):
        pts, f, t = lock(c, w, **k); parts.append(make(f"lock{i}", pts, f, hairm, sway=t ** 2))
    pts, f, t = tuft(); parts.append(make("tuft", pts, f, hairm, sway=np.minimum(t * 1.4, 1)))
    out["hair"] = join("Hair", parts)

    # Eyes: front cap of a sphere, planar UVs for the painted iris
    for s, tag in ((-1, "R"), (1, "L")):
        x, z = s * EYE[0], EYE[1]; yf = surface_y(x, z); e_ = .02
        turn = math.atan2(surface_y(x + s * e_, z) - surface_y(x - s * e_, z), 2 * e_) * .92; yaw = s * turn     # the face curves away here, so the eye turns with it
        c = np.array([x, yf, z]) + np.array([-math.sin(yaw), math.cos(yaw), 0]) * (EYE_R + .011); gaze = math.sin(-s * turn * .42)
        rings, seg = 14, 36; pts = [(0, -1, 0)]; uv = [(0, 0)]
        for i in range(1, rings + 1):
            t = i / rings * .62
            for j in range(seg):
                a = 2 * math.pi * j / seg; pts.append((math.sin(t) * math.cos(a), -math.cos(t), math.sin(t) * math.sin(a))); uv.append((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a)))
        pts = np.array(pts); uv = np.clip((np.array(uv) - [gaze, 0]) / .60 * .5 + .5, .01, .99)
        R = np.array([[math.cos(yaw), -math.sin(yaw), 0], [math.sin(yaw), math.cos(yaw), 0], [0, 0, 1]])
        fc = [(1 + j, 1 + (j + 1) % seg, 0) for j in range(seg)]
        fc += [(1 + i*seg + j, 1 + i*seg + (j+1) % seg, 1 + (i+1)*seg + (j+1) % seg, 1 + (i+1)*seg + j)[::-1] for i in range(rings-1) for j in range(seg)]
        e = make("Eye" + tag, (pts @ R.T) * EYE_R + c, fc, eye, closed=False)
        e.data.update(); 
        u = e.data.uv_layers.new(name="UVMap"); idx = [l.vertex_index for l in e.data.loops]; u.data.foreach_set("uv", uv[idx].astype(np.float32).ravel())
        out["eye" + tag] = e; out["eyec" + tag] = c
        # Lid: shell that swings down over the eye about its centre, dark lashed edge
        rr = EYE_R + .0045; Lp = []; col = []; nu, nv = 25, 12
        for iv in range(nv):
            for iu in range(nu):
                h = (iu / (nu - 1) - .5) * 1.10; v = .20 + iv / (nv - 1) * .62
                q = np.array([math.sin(h) * math.cos(v), -math.cos(h) * math.cos(v), math.sin(v)]); Lp.append(R @ q * rr + c)
                col.append((.07, .045, .05) if iv < 2 else (.925, .70, .58))
        fl = [(b*nu+a, b*nu+a+1, (b+1)*nu+a+1, (b+1)*nu+a) for b in range(nv-1) for a in range(nu-1)]
        l = make("Lid" + tag, Lp, fl, skin, closed=False); set_color(l, np.array(col)); set_sway(l, np.zeros(len(Lp))); out["lid" + tag] = l
        # Lash line hugging the upper opening, with a small outer flick
        us = np.linspace(-1, 1, 15); LP = []
        for uu in us:
            xx = EYE[0] + uu * .095; zz = EYE[1] + .013 + .017 * uu - .026 * abs(uu) ** 3.2 + .003
            LP.append((s * xx, surface_y(xx, zz) + .001, zz))
        LP.append((s * (EYE[0] + .106), surface_y(EYE[0] + .106, EYE[1] + .008) + .001, EYE[1] + .008))
        path = catmull(LP, 34); k = np.linspace(0, 1, 34); w = .0125 * np.sin(np.pi * np.clip(k * .86 + .06, 0, 1)) ** .6
        pts, f, _ = sweep(path, np.tile([0., -1., 0.], (34, 1)), w, w * .8, 8); out["lash" + tag] = make("Lash" + tag, pts, f, dark)
        # Brow, mostly tucked behind the fringe
        BP = [(s * a, surface_y(a, b) - .001, b) for a, b in ((.075, 1.722), (.125, 1.742), (.185, 1.758), (.245, 1.752))]
        path = catmull(BP, 18); k = np.linspace(0, 1, 18); w = .0125 * np.sin(np.pi * np.clip(k * .8 + .14, 0, 1)) ** .7
        pts, f, _ = sweep(path, np.tile([0., -1., 0.], (18, 1)), w, w * .5, 8); out["brow" + tag] = make("Brow" + tag, pts, f, dark)
        for nm in ("lash", "brow"): set_sway(out[nm + tag], np.zeros(len(out[nm + tag].data.vertices)))

    # Mouth: one stroke, with the smirk as a shape key
    def stroke(fn):
        xs = np.linspace(-.043, .043, 21); P = np.array([(x, 0, 0) for x in xs]); Z = [fn(x / .043) for x in xs]
        X_ = [fn(x / .043, True) for x in xs]
        P = np.array([(a, surface_y(a, b) - .0005, b) for a, b in zip(X_, Z)]); k = np.linspace(0, 1, 21)
        w = .0060 * np.sin(np.pi * np.clip(k, .05, .95)) ** .45
        return sweep(P, np.tile([0., -1., 0.], (21, 1)), w, w * .8, 8)
    frown = lambda u, gx=False: u * .040 if gx else 1.543 - .0115 * u * u
    smirk = lambda u, gx=False: u * .052 + .006 if gx else 1.537 + .013 * u * u + .010 * u
    pts, f, _ = stroke(frown); m = make("Mouth", pts, f, lip); set_sway(m, np.zeros(len(pts)))
    m.shape_key_add(name="Basis"); k = m.shape_key_add(name="smirk"); k.value = 0; k.data.foreach_set("co", stroke(smirk)[0].astype(np.float32).ravel())
    out["mouth"] = m
    return out


def eye_texture(path, n=512):
    y, x = np.mgrid[0:n, 0:n]; u = ((x + .5) / n - .5) * 1.2 * EYE_R; v = ((y + .5) / n - .5) * 1.2 * EYE_R
    r = np.hypot(u, v); img = np.ones((n, n, 4), dtype=np.float32)
    white = np.array([.93, .92, .93]) - np.clip((v - .0) / .05, 0, 1)[..., None] * np.array([.30, .30, .26])
    iris_r = .0610; e = .0016
    s = lambda a, b, q: np.clip((q - a) / (b - a), 0, 1)
    glow = np.exp(-(((u) / .030) ** 2 + ((v + .024) / .017) ** 2))
    iris = np.array([.085, .050, .040]) + glow[..., None] * np.array([.30, .165, .10])
    iris = iris * (1 - .75 * s(.044, .061, r))[..., None]
    pupil = 1 - s(.021, .024, r); iris = iris * (1 - pupil[..., None]) + pupil[..., None] * np.array([.012, .010, .012])
    m = (1 - s(iris_r - e, iris_r + e, r))[..., None]; c = white * (1 - m) + iris * m
    for hx, hz, hr, a in ((-.014, .013, .0085, .95), (.013, -.016, .0042, .5)):
        w = (1 - s(hr - .001, hr + .001, np.hypot(u - hx, v - hz)))[..., None] * a; c = c * (1 - w) + w
    img[..., :3] = c
    im = bpy.data.images.new("eye", n, n); im.pixels.foreach_set(img.ravel()); im.filepath_raw = path; im.file_format = "PNG"; im.save()
    mat = bpy.data.materials["Eye"]; t = mat.node_tree.nodes.new("ShaderNodeTexImage"); t.image = im
    mat.node_tree.links.new(t.outputs[0], mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"]); im.pack()
