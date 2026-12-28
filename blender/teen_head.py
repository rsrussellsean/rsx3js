"""Builds the teenage Russell head: face with real eye and mouth openings, drawn features, ears and hair.

Run: blender -b --factory-startup -P blender/teen_head.py      writes public/models/teen-head.glb
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from teen_mesh import add, grid, save
from teen_shape import *
from teen_hair import build_hair

def everywhere(make):
    """Build something for every expression; neutral is the base."""
    return make(LOOKS["neutral"]), {n: make(k) for n, k in LOOKS.items() if n != "neutral"}


# ---------- the face ----------
def face():
    ex = np.linspace(*EX, 26); up, lo = lids(ex, NEUTRAL); eye = np.concatenate([np.stack([ex, up], -1), np.stack([ex, lo], -1)[-2:0:-1]])
    mx = np.linspace(-MOUTH_W, MOUTH_W, 25); mu, ml = lips(mx, NEUTRAL); mouth = np.concatenate([np.stack([mx, mu], -1), np.stack([mx, ml], -1)[-2:0:-1]])
    loops = [eye, eye * [-1, 1], mouth]
    ph = np.concatenate([np.arange(0, 1.15, .024), np.linspace(1.17, np.pi, 40)]); ph = np.concatenate([-ph[:0:-1], ph])
    ys = np.concatenate([[0, .003, .008, .015], np.arange(.025, .68, .011), np.linspace(.69, 1.28, 30), [1.30, 1.315, 1.325, TOP]])
    P, Y = np.meshgrid(ph, ys); pts = np.stack([P.ravel(), Y.ravel()], -1); xy = around(pts[:, 0], pts[:, 1])[:, :2]; keep = np.ones(len(pts), bool); ahead = np.abs(pts[:, 0]) < 1.5
    for c in loops: keep &= ~(ahead & (np.min(np.linalg.norm(xy[:, None] - c[None], axis=-1), 1) < .0065))
    pts = pts[keep]; verts = [Vector(p) for p in pts]; edges = []
    for c in loops:
        s = len(verts); verts += [Vector((float(angle(x, y)), float(y))) for x, y in c]; edges += [(s + i, s + (i + 1) % len(c)) for i in range(len(c))]
    v, _, tris, *_ = delaunay_2d_cdt(verts, edges, [], 0, 1e-6); v = np.array([tuple(q) for q in v]); p = around(v[:, 0], v[:, 1]); tris = np.array(tris)
    mid = p[tris].mean(1); hole = np.zeros(len(tris), bool); fr = np.abs(v[tris][:, :, 0]).max(1) < 1.5; ax = np.abs(mid[:, 0]); u, l = lids(np.clip(ax, *EX), NEUTRAL)
    hole |= fr & (ax > EX[0]) & (ax < EX[1]) & (mid[:, 1] < u) & (mid[:, 1] > l)
    u, l = lips(mid[:, 0], NEUTRAL); hole |= fr & (ax < MOUTH_W) & (mid[:, 1] < u) & (mid[:, 1] > l); tris = tris[~hole]
    fn = np.cross(p[tris[:, 1]] - p[tris[:, 0]], p[tris[:, 2]] - p[tris[:, 0]]); out = (fn * (p[tris].mean(1) - [0, .6, 0])).sum(1) < 0; tris[out] = tris[out][:, ::-1]
    n = normals(v[:, 0], v[:, 1], True); ahead = np.abs(v[:, 0]) < 1.45
    def look(k):
        q = p.copy(); x, y = bend(p[ahead, 0], p[ahead, 1], k); q[ahead, 0], q[ahead, 1] = x, y
        z0 = front(p[ahead, 0], p[ahead, 1]); q[ahead, 2] += np.where(np.abs(x) < W(y) * .93, front(x, y) - z0, 0); return q
    low = lambda q: np.stack([q[:, 0], squash(q[:, 1]), np.where(q[:, 2] < -.05, -.05 + (q[:, 2] + .05) * (1 - .16 * ease((q[:, 1] - .3) / .3)), q[:, 2])], -1)
    add("Face", "TeenSkin", low(p), tris, [np.stack([p[:, 0], p[:, 1]], -1), np.stack([np.ones(len(p)), np.zeros(len(p))], -1)], n, {a: low(look(k)) for a, k in LOOKS.items() if a != "neutral"})


# ---------- drawn features ----------
def spline(pts, n):
    p = np.array(pts, float); t = np.linspace(0, 1, len(p)); q = np.linspace(0, 1, n); return np.stack([pchip(t, p[:, i])(q) if len(p) > 2 else np.interp(q, t, p[:, i]) for i in range(p.shape[1])], -1)


def strip(a, b, lift):
    """A drawn mark between two edges, laid on the face."""
    e = np.concatenate([a, b]); lift = np.broadcast_to(lift, len(e)); return np.stack([e[:, 0], e[:, 1], front(e[:, 0], e[:, 1]) + lift], -1)


def mark(name, make, n, tone=0.):
    base, shapes = everywhere(make); t = np.tile(np.linspace(0, 1, n), 2); f = grid(n, 2)
    add(name, "TeenInk", base, f, [np.stack([t, np.full(2 * n, tone)], -1)], np.tile([0, 0, 1.], (2 * n, 1)), shapes)


def features():
    n = 30
    for s, side in ((1, "L"), (-1, "R")):
        flip = np.array([s, 1.])
        def lash(k):
            x = np.linspace(EX[0] - .002, EX[1], n); u, _ = lids(np.clip(x, *EX), k); m = np.linspace(0, 1, n); thick = np.interp(m, [0, .12, .4, .75, 1], [.004, .012, .022, .027, .016]) * (1 if k["open"] > .3 else .72)
            low = np.stack([x, u - .003], -1); top = np.stack([x + .010 * m**3, u + thick], -1); low[-1] += (.026, .010); top[-1] = low[-1] + (.002, .003); low[-2] += (.008, .001); top[-2] += (.006, .001); return strip(low * flip, top * flip, .009)
        def crease(k):
            x = np.linspace(.160, .338, n); u, _ = lids(x, k); m = np.linspace(0, 1, n); y = u + .033 + .004 * m; w = .0035 * np.sin(np.pi * np.clip(m, .03, .97)) ** .6; return strip(np.stack([x, y - w], -1) * flip, np.stack([x, y + w], -1) * flip, .004)
        def lower(k):
            x = np.linspace(.170, .356, n); _, l = lids(np.clip(x, *EX), k); m = np.linspace(0, 1, n); w = .0015 + .006 * m**1.5; return strip(np.stack([x, l - w], -1) * flip, np.stack([x, l + .001], -1) * flip, .005)
        def brow(k):
            c = spline([(.070, .553), (.140, .590), (.215, .624), (.290, .645), (.368, .634)], n); m = np.linspace(0, 1, n); c[:, 1] += k["brow_in"] * (1 - m) ** 1.3 + k["brow_out"] * m; w = np.interp(m, [0, .08, .3, .6, .85, 1], [.006, .0175, .0215, .0175, .009, .001]); return strip((c + np.stack([w * .3, -w], -1)) * flip, (c + np.stack([-w * .3, w], -1)) * flip, .010)
        mark("Lash" + side, lash, n); mark("Crease" + side, crease, n, .35); mark("LowerLash" + side, lower, n, .15); mark("Brow" + side, brow, n)
        # The rim of the eye opening, so there is no gap from the side.
        def rim(k):
            x = np.linspace(*EX, n); u, l = lids(x, k); c = np.concatenate([np.stack([x, u], -1), np.stack([x, l], -1)[::-1]]); z = front(c[:, 0], c[:, 1]); a = np.concatenate([c * flip, z[:, None]], -1); b = a.copy(); b[:, 2] -= .034; return np.concatenate([a, b])
        base, shapes = everywhere(rim); add("Rim" + side, "TeenInk", base, grid(2 * n, 2, True), [np.stack([np.zeros(4 * n), np.full(4 * n, .5)], -1)], np.tile([0, 0, 1.], (4 * n, 1)), shapes)
        X, Y = np.meshgrid(np.linspace(.100, .366, 24), np.linspace(.455, .605, 16)); X, Y = X.ravel(), Y.ravel(); z = front(X, Y, False) - .026 + .014 * bump(X, Y, .235, .53, .10, .06); add("Eye" + side, "TeenEye", np.stack([X * s, Y, z], -1), grid(24, 16) if s > 0 else [f[::-1] for f in grid(24, 16)], [np.stack([X - .236, Y - .528], -1), np.full((len(X), 2), s)], np.tile([0, 0, 1.], (len(X), 1)))
    q = np.linspace(-1, 1, 31)
    def lip(which):
        def make(k):
            u, l = lips(q * MOUTH_W, k); x = q * MOUTH_W * k["wide"]; w = np.interp(np.abs(q), [0, .75, .93, 1], [.0032, .0030, .0045, .0012]) * (1 + 4 * k["mouth"]); y = u if which else l; return strip(np.stack([x, y - w * .6], -1), np.stack([x, y + w * .6], -1), .005)
        return make
    mark("LipTop", lip(1), 31); mark("LipLow", lip(0), 31)
    def under(k):
        m = np.linspace(-1, 1, 14); y = .160 - k["mouth"] * .62 - .003 * (1 - m**2); w = .0042 * (1 - m**2) + .0004; return strip(np.stack([m * .026, y - w], -1), np.stack([m * .026, y + w], -1), .004)
    def nostril(k):
        c = spline([(-.030, .306), (-.012, .294), (.006, .290), (.024, .300), (.030, .309)], 14); w = .0030 * np.sin(np.linspace(.1, 3.04, 14)); return strip(c - np.stack([w * 0, w], -1), c + np.stack([w * 0, w], -1), .004)
    mark("UnderLip", under, 14, .55); mark("Nostril", nostril, 14, .25)
    X, Y = np.meshgrid(np.linspace(-.12, .12, 20), np.linspace(.10, .25, 14)); X, Y = X.ravel(), Y.ravel(); add("Mouth", "TeenMouth", np.stack([X, Y, front(X, Y, False) - .040], -1), grid(20, 14), [np.stack([X, Y], -1)], np.tile([0, 0, 1.], (len(X), 1)))


# ---------- ears ----------
def ears():
    nr, nt = 14, 40; r = np.linspace(0, 1, nr)[:, None]; th = np.linspace(0, 2 * np.pi, nt, endpoint=False)[None]; r, th = np.broadcast_arrays(r, th); c, s_ = np.cos(th), np.sin(th)
    high = .138 * s_ * np.where(s_ > 0, 1, .98); wide = .108 * c * (1 + .30 * s_) + .012 * s_; rim = np.exp(-((r - .86) / .10) ** 2); bowl = np.exp(-(((r * c + .15) / .42) ** 2 + ((r * s_ + .12) / .48) ** 2)); fold = np.exp(-((r - .55) / .10) ** 2) * np.clip(c + .4 * s_, 0, 1)
    h = .020 * rim - .040 * bowl + .012 * fold - .030 * np.clip(r - .9, 0, 1) * 10 * .3
    for s in (1, -1):
        along = np.array([.64, 0, -.77]); up = np.array([.10, .985, -.14]); out = np.cross(up, along); out *= np.sign(out[0]); at = np.array([.424, .462, .005])
        top = at + (r * wide)[..., None] * along + (r * high)[..., None] * up + h[..., None] * out; back = at + (r * wide * .96)[..., None] * along + (r * high * .97)[..., None] * up - (.030 * np.sqrt(1 - .92 * r**2))[..., None] * out
        p = np.concatenate([top.reshape(-1, 3), back.reshape(-1, 3)]) * [s, 1, 1]; m = nr * nt; f = grid(nt, nr, True); g = [(a + m, d + m, c_ + m, b + m) for a, b, c_, d in f]; e = (nr - 1) * nt; g += [(e + i, e + m + i, e + m + (i + 1) % nt, e + (i + 1) % nt) for i in range(nt)]; f = f + g
        if s * np.cross(up, along)[0] < 0: f = [q[::-1] for q in f]
        shade = np.concatenate([(bowl * 1.0 + .75 * np.exp(-((r - .70) / .07) ** 2) * np.clip(s_ + .5 * c + .3, 0, 1)).ravel(), np.zeros(m)])
        add("EarL" if s > 0 else "EarR", "TeenSkin", p, f, [np.stack([p[:, 0], p[:, 1]], -1), np.stack([np.full(2 * m, 2.), shade], -1)])


face(); features(); ears()
for name, pos, faces, uv0, uv1, nor in build_hair(): add(name, "TeenHair", pos, faces, [uv0, uv1], nor)
save("teen-head.glb")
