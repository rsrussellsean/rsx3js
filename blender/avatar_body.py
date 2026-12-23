"""RSX avatar: bomber jacket, tee, trousers, sneakers and hands."""
import math
import numpy as np
from sculpt import *

A = math.radians(35)
D = V(-math.cos(A), 0, -math.sin(A))      # right arm direction at rest
PN = V(math.sin(A), 0, -math.cos(A))      # right palm normal at rest
TH = V(0, -1, 0)                          # thumb side
SH = V(-.215, .02, 1.165); UA, FA = .25, .22
EL = SH + D * UA; WR = EL + D * FA
HAND = np.stack([D, PN, TH])              # rows: finger, palm, thumb axes

# finger: base (u, v, w), splay degrees, segment lengths, radii
FINGERS = {
    "index": ((.150, .000, .070), 7, (.056, .042, .034), (.0285, .0235)),
    "middle": ((.158, -.003, .024), 2, (.060, .045, .036), (.0290, .0240)),
    "ring": ((.152, -.002, -.023), -4, (.056, .042, .034), (.0280, .0235)),
    "pinky": ((.136, .002, -.066), -11, (.046, .034, .030), (.0255, .0215)),
}
THUMB = ((.040, .016, .066), (.62, .30, .72), (.064, .048, .040), (.0350, .0275))


def finger_joints():
    """Joint positions in hand space, for the sculpt and the skeleton alike."""
    J = {}
    for n, (b, sp, seg, r) in FINGERS.items():
        s = math.radians(sp); p = np.array(b); J[n] = [p.copy()]; bend = 0
        for i, l in enumerate(seg):
            bend += math.radians((6, 9, 8)[i])
            p = p + l * np.array([math.cos(s) * math.cos(bend), math.sin(bend), math.sin(s) * math.cos(bend)]); J[n].append(p.copy())
    b, d, seg, r = THUMB; d = np.array(d) / np.linalg.norm(d); p = np.array(b); J["thumb"] = [p.copy()]
    for i, l in enumerate(seg):
        d = d + np.array([.16, .02, -.10]) * i; d /= np.linalg.norm(d); p = p + l * d; J["thumb"].append(p.copy())
    return J

JOINTS = finger_joints()

def hand_local(p):
    """Palm at the origin (wrist), fingers along +u."""
    d = rbox(p, (.082, 0, .002), (.092, .036, .098), .036)
    d = union(d, ellipsoid(p, (.060, .022, .050), (.060, .034, .044)), .03)      # thumb pad
    d = union(d, ellipsoid(p, (.070, .018, -.052), (.066, .028, .038)), .03)     # heel of the hand
    d = union(d, capsule(p, (-.09, 0, 0), (.03, 0, 0), .054, .058), .04)         # wrist
    f = None
    for n in FINGERS:
        J = JOINTS[n]; r0, r1 = FINGERS[n][3]; g = None
        for i in range(3):
            a, b = J[i], J[i+1]; ra = r0 + (r1 - r0) * i / 3; rb = r0 + (r1 - r0) * (i + 1) / 3
            c = capsule(p, a, b, ra, rb); g = c if g is None else union(g, c, .006)
        g = union(g, sphere(p, J[1] + np.array([0, -.004, 0]), r0 * .93), .012)  # knuckle
        f = g if f is None else union(f, g, .004)
    d = union(d, f, .022)
    J = JOINTS["thumb"]; r0, r1 = THUMB[3]; g = None
    for i in range(3):
        c = capsule(p, J[i], J[i+1], r0 + (r1 - r0) * i / 3, r0 + (r1 - r0) * (i + 1) / 3); g = c if g is None else union(g, c, .008)
    return union(d, g, .024)


# ---------- jacket ----------
def arm_uvw(p):
    q = p.copy(); q[..., 0] = -np.abs(q[..., 0]); q = q - SH
    return q @ D, q @ PN, q @ TH

def torso(p, grow=0.):
    d = ellipsoid(p, (0, .025, 1.07), (.262 + grow, .190 + grow, .225 + grow))
    d = union(d, ellipsoid(p, (0, .020, .860), (.262 + grow, .200 + grow, .200 + grow)), .12)
    return union(d, ellipsoid(p, (0, .030, 1.225), (.17 + grow, .125 + grow, .09 + grow)), .10)

def sleeve(p):
    u, v, w = arm_uvw(p); r = np.sqrt(v * v + w * w); a = np.arctan2(v, w)
    L = UA + FA; t = np.clip(u / L, -.2, 1)
    rad = .122 - .016 * t + .012 * np.exp(-((t - .86) / .13) ** 2)
    rad = rad + .0055 * np.sin(u * 72 + 2.2 * np.sin(a) + .8) * smooth(.10, .20, u) * (.55 + .45 * np.cos(a + .6))   # bunching
    rad = rad + .0045 * np.sin(u * 118 + 1.6 * np.cos(a)) * smooth(.30, .40, u)
    rad = rad - .038 * smooth(L - .105, L - .030, u)                                          # gathers into the cuff
    body = np.maximum(r - rad, np.maximum(-u - .02, u - (L - .035)))
    q = np.stack([u, v, w], -1)
    return union(body * .7, ellipsoid(q, (.0, 0, 0), (.12, .122, .122)), .05)

def opening(z):
    return .066 + .030 * smooth(1.00, 1.28, z) + .018 * smooth(.95, .72, z)

def jacket(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    wob = .006 * np.sin(z * 46 + 5 * np.abs(x) + 1.5 * np.sin(x * 9)) * smooth(1.02, .86, z)
    d = torso(p, .012) - wob; d = inter(d, .765 - z, .02)
    d = union(d, sleeve(p), .055)
    slot = np.maximum(np.abs(x) - opening(z), y + .02); d = cut(d, slot, .022)
    seam = np.abs(arm_uvw(p)[0] - .035); d = d + .006 * np.exp(-(seam / .006) ** 2)            # armhole seam
    d = d + .004 * np.exp(-((np.abs(x) - opening(z) - .032) / .004) ** 2) * (y < -.05)        # placket stitch
    return d

def shirt(p):
    d = torso(p, -.012); d = inter(d, .74 - p[..., 2], .02); d = inter(d, np.abs(p[..., 0]) - .165, .03); fold = .004 * np.sin(p[..., 2] * 40 + p[..., 0] * 22) * smooth(1.15, .9, p[..., 2])
    return d - fold

def trousers(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); z = p[..., 2]
    leg = capsule(q, (.118, .025, .60), (.138, .012, .38), .136, .128); leg = union(leg, capsule(q, (.138, .012, .38), (.152, .012, .185), .128, .122), .04)
    a = np.arctan2(q[..., 1], q[..., 0] - .14)
    leg = leg - .0085 * np.sin(z * 78 + 1.8 * np.sin(a * 2 + .7)) * smooth(.40, .24, z) - .005 * np.sin(z * 44 + 2 * np.cos(a)) * smooth(.62, .42, z)
    leg = inter(leg, .130 - z, .03)
    hip = ellipsoid(p, (0, .025, .67), (.240, .190, .150)); d = union(leg, hip, .06)
    d = d + .005 * np.exp(-((q[..., 0] - .262 + .1 * (z - .4)) / .005) ** 2)
    return inter(d, z - .80, .02)

def shoe(p):
    """Right-angled chunky sneaker, |x| mirrored, toes slightly out."""
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); q = rot(q, (.158, .02, 0), (0, 0, 1), 9)
    d = ellipsoid(q, (.158, -.125, .083), (.092, .112, .072))
    d = union(d, ellipsoid(q, (.158, .025, .095), (.084, .098, .088)), .06)
    d = union(d, capsule(q, (.158, -.09, .115), (.158, .0, .165), .055, .070), .05)
    d = union(d, capsule(q, (.158, .02, .12), (.158, .025, .20), .082, .080), .03)
    toe = np.abs(length((q - V(.158, -.045, .06)) * V(1, .74, .4)) - .118); d = d + .005 * np.exp(-(toe / .006) ** 2)
    return inter(d, .035 - p[..., 2], .01)

def sole(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); q = rot(q, (.158, .02, 0), (0, 0, 1), 9)
    y = np.clip(q[..., 1], -.135, .045); r = np.hypot(q[..., 0] - .158, q[..., 1] - y); wide = .098 + .006 * smooth(-.0, -.12, q[..., 1])
    z = p[..., 2]; g = .004 * np.exp(-((z - .034) / .005) ** 2)
    d = np.stack([r - wide + g + .014, np.abs(z - .031) - .031 + .014], -1)
    return length(np.maximum(d, 0)) + np.minimum(d.max(-1), 0) - .014


def ribbed(name, ring_fn, h0, h1, rows, ribs, mat, amp=.0035, closed=True, seg=None):
    """Knit band: ring_fn(angle, t, out) -> point, ribs as real relief."""
    seg = seg or ribs * 4; pts, f = [], []; m = rows * 2
    for i in range(m):
        k = i / m * 2 * math.pi; t = .5 - .5 * math.cos(k); out = math.sin(k)
        prof = (abs(out) ** .45) * (1 if out > 0 else -1)
        for j in range(seg):
            a = j / (seg if closed else seg - 1); r = amp * math.cos(a * ribs * 2 * math.pi) * max(out, 0) ** .3 if out > 0 else 0
            pts.append(ring_fn(a, h0 + (h1 - h0) * t, prof, r))
    for i in range(m):
        for j in range(seg if closed else seg - 1):
            n = (i + 1) % m; f.append((i*seg+j, n*seg+j, n*seg+(j+1) % seg, i*seg+(j+1) % seg))
    if not closed:
        f += [tuple(i*seg for i in range(m)), tuple(i*seg+seg-1 for i in range(m))[::-1]]
    return make(name, pts, f, mat)


def build():
    jm = material("Jacket", (.060, .061, .070), .80); rib = material("Rib", (.042, .043, .050), .92); tee = material("Shirt", (.90, .90, .89), .85)
    pm = material("Pants", (.046, .047, .054), .88); sm = material("Shoe", (.040, .041, .047), .55); so = material("Sole", (.028, .028, .033), .72)
    skin = material("Skin", (.93, .70, .56), .55, vcol=True); zipm = material("Zip", (.20, .20, .22), .35, 1.0)
    o = {}; F = (torso, sleeve, arm_uvw, opening, ellipsoid, capsule)
    o["jacket"] = sculpt("Jacket", jacket, (-.72, -.26, .70), (.72, .30, 1.40), .0085, jm, 18000, F)
    o["shirt"] = sculpt("Shirt", shirt, (-.30, -.24, .70), (.30, .26, 1.36), .011, tee, 4000, F)
    o["pants"] = sculpt("Pants", trousers, (-.32, -.22, .10), (.32, .26, .85), .0085, pm, 13000, F)
    o["shoes"] = sculpt("Shoes", shoe, (-.30, -.28, .02), (.30, .17, .30), .0070, sm, 9000, F + (rot,))
    o["soles"] = sculpt("Soles", sole, (-.31, -.29, -.01), (.31, .19, .08), .0070, so, 5000, F + (rot,))

    # Laces
    from mathutils.bvhtree import BVHTree
    bv = BVHTree.FromPolygons([v.co for v in o["shoes"].data.vertices], [p.vertices for p in o["shoes"].data.polygons]); lac = []
    for s in (-1, 1):
        for i, y in enumerate((-.098, -.074, -.050, -.026)):
            for sl in (-1, 1):
                P = []
                for t in np.linspace(-1, 1, 7):
                    hit = bv.ray_cast((s * (.158 + .020) + t * (.040 + .003 * i), y + sl * t * .010, .5), (0, 0, -1))[0]
                    P.append((hit.x, hit.y, hit.z + .004))
                lac.append(tube(f"lace{s}{i}{sl}", P, .0062, rib, 12, 6))
    o["laces"] = join("Laces", lac)

    # Ribbed cuffs, hem and collar
    def cuff(side):
        def fn(a, u, out, r):
            an = a * 2 * math.pi * side; rad = .082 + .012 * out + r
            q = SH + D * u + PN * (math.sin(an) * rad) + TH * (math.cos(an) * rad); return (q[0] * side, q[1], q[2])
        return fn
    L = UA + FA
    o["cuffR"] = ribbed("CuffR", cuff(1), L - .052, L + .022, 6, 34, rib); o["cuffL"] = ribbed("CuffL", cuff(-1), L - .052, L + .022, 6, 34, rib)
    def hem(a, z, out, r):
        g = .33; an = g + a * (2 * math.pi - 2 * g); R = 1 + (.012 * out + r) / .25
        return (-.264 * math.sin(an) * R, .02 - .204 * math.cos(an) * R, z)
    o["hem"] = ribbed("Hem", hem, .690, .775, 6, 60, rib, .0035, False)
    def collar(a, z, out, r):
        g = .62; an = g + a * (2 * math.pi - 2 * g); k = (z - 1.255) / .10; rad = .172 - .010 * k + .014 * out + r
        return (-rad * 1.04 * math.sin(an), .035 - rad * .90 * math.cos(an), z + .022 * (1 - math.cos(an)) * .5 - .030 * max(math.cos(an), 0))
    o["collar"] = ribbed("Collar", collar, 1.255, 1.352, 6, 40, rib, .003, False)
    def tee_neck(a, z, out, r):
        an = -a * 2 * math.pi; rad = .122 + .011 * out + r
        return (rad * math.sin(an), .03 - rad * .92 * math.cos(an), z - .022 * math.cos(an))
    o["teeneck"] = ribbed("TeeNeck", tee_neck, 1.268, 1.300, 4, 44, tee, .0015)

    # Zip tape down both edges of the opening
    jb = BVHTree.FromPolygons([v.co for v in o["jacket"].data.vertices], [p.vertices for p in o["jacket"].data.polygons]); zs = []
    for s in (-1, 1):
        P = []
        for z in np.linspace(.785, 1.215, 12):
            h = jb.ray_cast((s * (float(opening(np.float32(z))) + .015), -1, z), (0, 1, 0))[0]
            if h: P.append((h.x - s * .012, h.y + .002, h.z))
        zs.append(tube(f"zip{s}", P, .0055, zipm, 40, 6))
    o["zip"] = join("Zip", zs)

    # Hands
    for tag, s in (("R", -1), ("L", 1)):
        def fld(p, s=s):
            q = p.copy(); q[..., 0] *= -s; return hand_local((q - WR) @ HAND.T)
        h = sculpt("Hand" + tag, fld, *((-.86, -.20, .64), (-.50, .16, 1.02)) if s < 0 else ((.50, -.20, .64), (.86, .16, 1.02)), .0048, skin, 7000, (hand_local, finger_joints, capsule, rbox, sphere, ellipsoid))
        P = coords(h); q = P.copy(); q[:, 0] *= -s; loc = (q - WR) @ HAND.T
        C = np.tile(np.array([.940, .685, .540]), (len(P), 1)); w = np.zeros(len(P))
        for J in JOINTS.values(): w = np.maximum(w, np.exp(-(np.linalg.norm(loc - J[3], axis=1) / .030) ** 2)); w = np.maximum(w, .4 * np.exp(-(np.linalg.norm(loc - J[1], axis=1) / .024) ** 2))
        C += (np.array([.92, .54, .44]) - C) * (w * .5)[:, None]; set_color(h, C); o["hand" + tag] = h; o["loc" + tag] = loc
    for k, ob in o.items():
        if not k.startswith("loc") and not ob.data.uv_layers: set_sway(ob, np.zeros(len(ob.data.vertices)))
    z = coords(o["jacket"])[:, 2]; set_sway(o["jacket"], .30 * smooth(1.0, .74, z)); set_sway(o["hem"], np.full(len(o["hem"].data.vertices), .30))
    z = coords(o["zip"])[:, 2]; set_sway(o["zip"], .30 * smooth(1.0, .74, z))
    return o
