"""RSX avatar: head, face and hair."""
import math
import numpy as np
from sculpt import *

HC = (0, .02, 1.80)            # head centre
EYE = (.176, 1.655)            # |x|, z of each eye
EYE_R = .20                    # eyeball radius: large, so the eye sits flush like a toy's


def skull(p):
    d = ellipsoid(p, (0, .03, 1.84), (.355, .345, .33))
    d = union(d, ellipsoid(p, (0, -.03, 1.60), (.315, .275, .20)), .16)          # wide soft jaw
    q = p.copy(); q[..., 0] = np.abs(q[..., 0])
    d = union(d, ellipsoid(q, (.20, -.13, 1.565), (.145, .145, .115)), .09)      # cheeks
    d = union(d, ellipsoid(p, (0, -.21, 1.455), (.10, .08, .05)), .10)           # chin
    d = union(d, sphere(p, (0, -.325, 1.600), .017), .030)                       # button nose
    return d

def ear(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0])
    q = rot(q, (.355, .03, 1.61), (0, 0, 1), -22)
    d = ellipsoid(q, (.365, .03, 1.615), (.055, .05, .088))
    d = cut(d, ellipsoid(q, (.392, -.028, 1.618), (.032, .036, .052)), .025)
    return d

def almond(p):
    """Eye opening: flat heavy upper lid sloping to the nose, rounder below."""
    x = np.abs(p[..., 0]) - EYE[0]; z = p[..., 2] - EYE[1]
    u = np.clip(x / .094, -1, 1)
    top = .021 + .020 * u - .030 * np.abs(u) ** 3.2
    bot = -.053 * (1 - np.abs(u) ** 2.4) ** .75 + .004 * u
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
    return np.array([HC[0] + r * 1.02 * math.sin(t) * math.sin(a), HC[1] + .02 - r * math.sin(t) * math.cos(a), HC[2] + .035 + r * .98 * math.cos(t)])

def front(x, z, r):
    """Point over the forehead at a given x, z, r from the head centre."""
    y2 = r * r - x * x - (z - HC[2] - .035) ** 2
    return np.array([x, HC[1] + .02 - math.sqrt(max(y2, 0)), z])

def lock(path, width, thick=.46, n=17, ring=10, wave=0.):
    """One sculpted clump swept through path, from root to tapered tip."""
    path = catmull(path, n); k = np.linspace(0, 1, n)
    N = path - np.array([HC[0], HC[1] + .02, HC[2] - .02])
    if wave:
        T = np.gradient(path, axis=0); B = np.cross(T, N); B /= np.linalg.norm(B, axis=1)[:, None]
        path = path + B * (wave * np.sin(k * math.pi * 1.7) * k)[:, None]
    prof = np.where(k < .42, .60 + .40 * np.sin(k / .42 * math.pi / 2), np.cos(np.clip((k - .42) / .58, 0, 1) * math.pi / 2) ** .66)
    prof = np.maximum(prof, .03)
    return sweep(path, N, width * prof, width * thick * prof ** .75, ring, .85)

def hair_locks():
    L = []; rnd = np.random.default_rng(7)
    def F(ctrl, w, s=(0, 0), wave=0.):
        """Mirrored fringe lock; s nudges the left copy so it is not a stamp."""
        L.append(([front(-x, z, r) for x, z, r in ctrl], w, {"wave": wave}))
        k = np.linspace(0, 1, len(ctrl)); L.append(([front(x + s[0]*a, z + s[1]*a, r) for (x, z, r), a in zip(ctrl, k)], w * 1.04, {"wave": -wave}))
    def S(ctrl, w, j=0, wave=0.):
        L.append(([on_head(*c) for c in ctrl], w, {"wave": wave}))
        L.append(([on_head(-a + j, p + j * .5, r) for a, p, r in ctrl], w * 1.03, {"wave": -wave}))
    # Fringe: centre part opening into an inverted V
    F([(.020, 2.20, .415), (.050, 2.09, .464), (.100, 1.97, .464), (.106, 1.855, .436), (.060, 1.750, .412)], .080, (.004, .010), .012)
    F([(.060, 2.20, .425), (.140, 2.09, .482), (.215, 1.95, .486), (.238, 1.82, .455), (.182, 1.712, .432)], .096, (.012, -.012), .016)
    F([(.105, 2.19, .430), (.225, 2.07, .490), (.310, 1.93, .498), (.340, 1.79, .478), (.292, 1.648, .470)], .100, (-.008, .018), -.016)
    F([(.150, 2.18, .435), (.300, 2.04, .498), (.392, 1.89, .512), (.418, 1.74, .498), (.420, 1.590, .520)], .100, (.004, -.014), .020)
    # Temples and sides, flicking outwards over the ears
    S([(48, 30, .44), (62, 54, .492), (70, 76, .492), (73, 95, .478), (69, 112, .482)], .086, 3, .008)
    S([(66, 28, .445), (86, 54, .510), (93, 78, .515), (95, 97, .505), (102, 108, .600)], .108, -3, .022)
    S([(82, 32, .44), (106, 60, .508), (113, 84, .505), (114, 105, .500), (106, 119, .590)], .106, 5, -.022)
    S([(58, 60, .43), (66, 84, .425), (70, 102, .420), (72, 116, .415)], .070, 2)
    S([(78, 58, .43), (84, 80, .430), (88, 92, .440), (91, 101, .462)], .070, -2)
    # Upper tier: big clumps whose tips lift away from the silhouette
    S([(14, 7, .440), (34, 28, .512), (52, 52, .545), (62, 74, .550), (74, 89, .625)], .116, 4, .028)
    S([(40, 9, .440), (74, 32, .518), (90, 56, .552), (96, 78, .555), (110, 91, .635)], .116, -5, .028)
    S([(8, 10, .445), (20, 30, .515), (34, 52, .535), (42, 72, .530), (54, 85, .580)], .104, -4, .024)
    S([(60, 6, .45), (104, 28, .528), (118, 50, .562), (124, 72, .565), (138, 85, .640)], .114, 6, .028)
    # Back: staggered rows
    for i, az in enumerate((128, 152, 178, 204, 230)):
        j = (i % 2) * 7 + rnd.uniform(-3, 3)
        L.append(([on_head(*c) for c in ((az, 14, .43), (az + 4, 42, .512), (az + 7, 68 + j, .548), (az + 4, 86 + j, .535), (az + 14, 97 + j, .620))], .122, {"wave": .026}))
    for i, az in enumerate((116, 140, 164, 190, 214, 240)):
        j = (i % 2) * 7 + rnd.uniform(-3, 3)
        L.append(([on_head(*c) for c in ((az, 48, .44), (az - 3, 76, .498), (az - 5, 98 + j, .488), (az - 2, 113 + j, .470), (az - 13, 124 + j, .540))], .110, {"wave": -.024}))
    for i, az in enumerate((130, 155, 180, 205, 230)):
        L.append(([on_head(*c) for c in ((az, 86, .42), (az + 2, 110, .428), (az + 3, 128, .405), (az + 7, 141 + (i % 2) * 5, .440))], .078, {"wave": .01}))
    # Behind the ears and down to the collar
    S([(98, 80, .460), (107, 100, .470), (112, 118, .455), (121, 131, .475)], .092, 3, .010)
    S([(112, 92, .455), (120, 112, .465), (126, 129, .450), (135, 142, .470)], .092, -4, -.012)
    for i, az in enumerate((142, 160, 180, 200, 218)):
        L.append(([on_head(*c) for c in ((az, 96, .45), (az + 2, 116, .462), (az + 4, 132, .445), (az + 9, 145 + (i % 2) * 4, .462))], .090, {"wave": .012}))
    # Crown fill, swirling out of the tuft
    for i, az in enumerate((118, 150, 182, 214, 246)):
        L.append(([on_head(*c) for c in ((az - 30, 4, .440), (az - 12, 16, .485), (az + 4, 34, .528), (az + 12, 54, .548), (az + 20, 68, .572))], .088, {"wave": .012}))
    return L

def tuft():
    b = on_head(12, 4, .45)
    P = [b + V(-.01, .02, -.05), b + V(.0, .02, .05), b + V(.035, .01, .115), b + V(.095, -.01, .130), b + V(.140, -.025, .095)]
    path = catmull(P, 16); k = np.linspace(0, 1, 16)
    w = .036 * np.maximum(np.cos(np.clip((k - .15) / .85, 0, 1) * math.pi / 2) ** .7, .05)
    return sweep(path, np.tile([0., -1., .2], (16, 1)), w, w * .8, 10)

def hair_cap(p):
    d = ellipsoid(p, (0, .055, 1.85), (.415, .405, .405))
    d = union(d, ellipsoid(p, (0, .115, 1.63), (.355, .300, .215)), .08)          # nape
    front = np.maximum(np.maximum(p[..., 1] + .13, p[..., 2] - 1.99 + .3 * np.abs(p[..., 0])), np.abs(p[..., 0]) - .325)
    d = cut(d, front * .8, .03)                                                  # open the forehead
    side = np.maximum(p[..., 1] - .085, p[..., 2] - 1.74)                      # leave the ears clear
    d = cut(d, side * .8, .03)
    return inter(d, -(p[..., 2] - 1.475), .05)


def build():
    skin = material("Skin", (.93, .70, .56), .55, vcol=True); hairm = material("Hair", (.040, .040, .048), .62)
    dark = material("Lash", (.04, .03, .035), .5); lip = material("Lip", (.45, .20, .17), .6); eye = material("Eye", (1, 1, 1), .08)
    out = {}
    head = sculpt("Head", face, (-.47, -.42, 1.22), (.47, .42, 2.20), .0065, skin, 18000, (skull, ear, almond, rot, ellipsoid, capsule))
    P = coords(head); out["head"] = head; X = np.abs(P[:, 0])
    base = np.array([.905, .655, .515]); C = np.tile(base, (len(P), 1))
    def tint(col, w): C[:] = C + (np.array(col) - C) * w[:, None]
    tint((.93, .50, .42), .42 * np.exp(-(((X - .215) / .085) ** 2 + ((P[:, 2] - 1.565) / .055) ** 2)) * (P[:, 1] < -.05))
    tint((.88, .36, .28), .80 * np.exp(-(((P[:, 0]) / .026) ** 2 + ((P[:, 2] - 1.600) / .022) ** 2)) * (P[:, 1] < -.2))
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
        x, z = s * EYE[0], EYE[1]; yf = surface_y(x, z) + .013; c = np.array([x, yf + EYE_R, z])
        yaw = s * .10                                                              # face curves away at the sides
        rings, seg = 14, 36; pts = [(0, -1, 0)]; uv = [(0, 0)]
        for i in range(1, rings + 1):
            t = i / rings * .62
            for j in range(seg):
                a = 2 * math.pi * j / seg; pts.append((math.sin(t) * math.cos(a), -math.cos(t), math.sin(t) * math.sin(a))); uv.append((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a)))
        pts = np.array(pts); uv = np.array(uv) / .60 * .5 + .5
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
                col.append((.07, .045, .05) if iv < 2 else (.90, .66, .53))
        fl = [(b*nu+a, b*nu+a+1, (b+1)*nu+a+1, (b+1)*nu+a) for b in range(nv-1) for a in range(nu-1)]
        l = make("Lid" + tag, Lp, fl, skin, closed=False); set_color(l, np.array(col)); set_sway(l, np.zeros(len(Lp))); out["lid" + tag] = l
        # Lash line hugging the upper opening, with a small outer flick
        us = np.linspace(-1, 1, 15); LP = []
        for uu in us:
            xx = EYE[0] + uu * .095; zz = EYE[1] + .021 + .020 * uu - .030 * abs(uu) ** 3.2 + .002
            LP.append((s * xx, surface_y(xx, zz) + .001, zz))
        LP.append((s * (EYE[0] + .110), surface_y(EYE[0] + .110, EYE[1] + .019) + .002, EYE[1] + .019))
        path = catmull(LP, 34); k = np.linspace(0, 1, 34); w = .0105 * np.sin(np.pi * np.clip(k * .86 + .06, 0, 1)) ** .6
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
    frown = lambda u, gx=False: u * .040 if gx else 1.527 - .0135 * u * u
    smirk = lambda u, gx=False: u * .052 + .006 if gx else 1.519 + .013 * u * u + .010 * u
    pts, f, _ = stroke(frown); m = make("Mouth", pts, f, lip); set_sway(m, np.zeros(len(pts)))
    m.shape_key_add(name="Basis"); k = m.shape_key_add(name="smirk"); k.value = 0; k.data.foreach_set("co", stroke(smirk)[0].astype(np.float32).ravel())
    out["mouth"] = m
    return out


def eye_texture(path, n=512):
    y, x = np.mgrid[0:n, 0:n]; u = ((x + .5) / n - .5) * 1.2 * EYE_R; v = ((y + .5) / n - .5) * 1.2 * EYE_R
    r = np.hypot(u, v); img = np.ones((n, n, 4), dtype=np.float32)
    white = np.array([.93, .92, .93]) - np.clip((v - .0) / .05, 0, 1)[..., None] * np.array([.30, .30, .26])
    iris_r = .0560; e = .0016
    s = lambda a, b, q: np.clip((q - a) / (b - a), 0, 1)
    glow = np.exp(-(((u) / .030) ** 2 + ((v + .024) / .017) ** 2))
    iris = np.array([.085, .050, .040]) + glow[..., None] * np.array([.30, .165, .10])
    iris = iris * (1 - .75 * s(.040, .056, r))[..., None]
    pupil = 1 - s(.021, .024, r); iris = iris * (1 - pupil[..., None]) + pupil[..., None] * np.array([.012, .010, .012])
    m = (1 - s(iris_r - e, iris_r + e, r))[..., None]; c = white * (1 - m) + iris * m
    for hx, hz, hr, a in ((-.014, .013, .0085, .95), (.013, -.016, .0042, .5)):
        w = (1 - s(hr - .001, hr + .001, np.hypot(u - hx, v - hz)))[..., None] * a; c = c * (1 - w) + w
    img[..., :3] = c
    im = bpy.data.images.new("eye", n, n); im.pixels.foreach_set(img.ravel()); im.filepath_raw = path; im.file_format = "PNG"; im.save()
    mat = bpy.data.materials["Eye"]; t = mat.node_tree.nodes.new("ShaderNodeTexImage"); t.image = im
    mat.node_tree.links.new(t.outputs[0], mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"]); im.pack()
