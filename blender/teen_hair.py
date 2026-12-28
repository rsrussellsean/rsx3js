"""Teenage Russell's hair. Every clump is traced from Russell's six-view turnaround.

A lock is a path of (angle, height, lift). Angle is in degrees from straight ahead, plus is screen right;
lift is the distance off the scalp. Every lock ends in two or three points, as the ink drawing does.
"""
import numpy as np
from teen_shape import TOP, W, around, ease, front, pchip, squash

MIDDLE = np.array([0, .66, -.03]); rng = np.random.default_rng(7)


def guide(deg, y, lift):
    """A point off the scalp. Below the ears the scalp becomes the nape."""
    deg, y, lift = (np.asarray(v, float) for v in (deg, y, lift)); a = np.radians(deg); h = np.clip(y, .50, TOP - .004); p = around(a, h, False); c = np.stack([0 * h, h, -.05 + 0 * h], -1); back = np.clip(-np.cos(a) + .35, 0, 1); k = 1 - .42 * ease((.50 - y) / .5) * back
    flat = (p - c) * [1, 0, 1]; r = np.linalg.norm(flat, axis=-1, keepdims=True); d = flat / np.maximum(r, 1e-6); up = ease((h - 1.0) / .33)[..., None]; n = d * (1 - up) + np.array([0, 1., 0]) * up; n /= np.linalg.norm(n, axis=-1, keepdims=True)
    q = c + d * r * k[..., None] + n * lift[..., None]; q[..., 1] = np.where(y < .50, y, q[..., 1]) if q.ndim > 1 else (y if y < .5 else q[..., 1]); q[..., 1] = squash(q[..., 1]); return q


def curve(p, n):
    """Smooth path through the points, evenly spaced along its length so tips taper evenly."""
    p = np.asarray(p, float); e = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); s = np.linspace(0, len(p) - 1 - 1e-6, 160); i = s.astype(int); t = (s - i)[:, None]; a, b, c, d = e[i], e[i + 1], e[i + 2], e[i + 3]
    q = .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3); far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); at = np.linspace(0, far[-1], n); return np.stack([np.interp(at, far, q[:, j]) for j in range(3)], -1)


# The outline of the whole hairstyle, read off the turnaround: at each height, half its width and how far it reaches forward and back.
_Y = [-.12, 0, .10, .20, .40, .60, .80, 1.0, 1.1, 1.2, 1.27, 1.30]
HX = pchip(_Y, [.12, .25, .33, .385, .485, .555, .575, .535, .475, .365, .20, .02]); HF = pchip(_Y, [.30, .30, .35, .42, .58, .72, .745, .715, .675, .58, .42, .16]); HB = pchip(_Y, [.24, .29, .345, .395, .49, .585, .630, .600, .530, .420, .270, .05])


def outline(view, a, b, k):
    """Depth of the hair at a point drawn in one view: front and back are drawn as (x, y), side as (z, y). Past the outline a clump keeps to its own side."""
    root = lambda q: np.sqrt(np.clip(1 - q**2, .16 if view == "side" else .04, 1))
    if view == "side": return np.stack([HX(b) * k * root(a / (np.where(a > 0, HF(b), HB(b)) * k)), b, a], -1)
    return np.stack([a, b, HF(b) * k * root(a / (HX(b) * k)) if view == "front" else -HB(b) * k * root(a / (HX(b) * k))], -1)


class Hair:
    def __init__(self): self.p, self.f, self.a, self.b, self.n, self.count = [], [], [], [], [], 0

    def blade(self, path, width, thick, streak=0., seed=0., n=20, root=.45, sharp=1.0, face=0., look=(0, 0, 1)):
        """One lens-shaped lock along a path."""
        c = curve(path, n); t = np.linspace(0, 1, n); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; O = np.zeros_like(c); m = int(n * .4); O[m] = c[m] - MIDDLE; O[m] = O[m] / np.linalg.norm(O[m]) + np.asarray(look, float) * face
        # Carry the facing along the path, so a curling end never rolls onto its edge.
        for i in list(range(m, n)) + list(range(m - 1, -1, -1)): v = O[m] if i == m else O[i - 1] if i > m else O[i + 1]; v = v - (v @ T[i]) * T[i]; O[i] = v / (np.linalg.norm(v) + 1e-9)
        S = np.cross(T, O); w = width * (root + (1 - root) * ease(t / .38)) * np.clip(1 - t ** (1.7 * sharp), 0, 1) ** 1.05; h = thick * (.35 + .65 * ease(t / .3)) * np.clip(1 - t**2.4, 0, 1) ** .8
        q = np.array([-1, -.62, 0, .62, 1, .5, -.5]); z = np.array([0, .72, 1.05, .72, 0, -.5, -.5]); k = len(q); pos = c[:, None] + S[:, None] * (w[:, None] * q)[..., None] + O[:, None] * (h[:, None] * z)[..., None]
        s = self.count; nn = O[:, None] * np.array([.55, .85, 1, .85, .55, -.8, -.8])[None, :, None] + S[:, None] * np.array([-.85, -.45, 0, .45, .85, .3, -.3])[None, :, None]; nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        for j in range(n - 1):
            for i in range(k): a, b = s + j * k + i, s + j * k + (i + 1) % k; self.f.append((a, b, b + k, a + k))
        self.p.append(pos.reshape(-1, 3)); self.n.append(nn.reshape(-1, 3)); self.a.append(np.stack([np.tile(q, n), np.repeat(t, k)], -1)); self.b.append(np.tile([seed, streak], (n * k, 1))); self.count += n * k

    def lock(self, pts, width, thick=.038, streak=0., tips=3, spread=1., n=20, on=guide):
        """A broad lock whose end splits into shorter points."""
        p = np.array(pts, float); g = on(p[:, 0], p[:, 1], p[:, 2]); self.blade(g, width, thick, streak, rng.random(), n); c = curve(g, 40); T = c[-1] - c[-6]; T /= np.linalg.norm(T); O = c[-1] - MIDDLE; S = np.cross(T, O / np.linalg.norm(O)); S /= np.linalg.norm(S)
        for i in range(1, tips):
            side = 1 if i % 2 else -1; a, e = int(10 + 6 * rng.random()), int(39 - 3 - 5 * rng.random()); q = c[np.linspace(a, e, 6).astype(int)].copy(); m = np.linspace(0, 1, 6)[:, None]
            q += S * side * width * (.34 + spread * (.55 + .4 * rng.random()) * m**2.2) - (q - MIDDLE) * .010 * (1 - m); self.blade(q, width * (.62 - .07 * i), thick * .8, 0, rng.random(), 14, .75)


    def trace(self, view, pts, w, k=1., violet=0., flick=0., tuck=0., side=1, thick=None, sharp=1.75, n=30):
        """A clump traced from one view of the turnaround. `flick` lifts the tip off the head, `tuck` draws it in towards the face."""
        c = curve(np.array([(a, b, 0.) for a, b in pts]), 60); t = np.linspace(0, 1, 60); q = outline(view, c[:, 0], c[:, 1], k * np.interp(t, [0, .12, .6, 1], [.93, 1, 1, 1 - tuck])); g = np.exp(-np.linspace(-2, 2, 15) ** 2); g /= g.sum()
        ax = 0 if view == "side" else 2; q[:, ax] = np.convolve(np.pad(q[:, ax], 7, "edge"), g, "valid")
        if view == "front": y = np.clip(q[:, 1], .05, TOP - .01); ahead = np.abs(q[:, 0]) < W(y) * .97; q[:, 2] = np.where(ahead, np.maximum(q[:, 2], front(q[:, 0], y, False) + .035), q[:, 2])
        out = (q - np.array([0, .72, -.02])) * [1, .15, 1]; out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-9; q += out * (flick * ease((t - .55) / .45) ** 1.5)[:, None]; look = {"front": (0, 0, 1), "back": (0, 0, -1), "side": (1, 0, 0)}[view]
        self.blade(q * [side, 1, 1], w, thick or min(.052, w * .85), violet, rng.random(), n, .55, sharp, 1.0, np.array(look) * [side, 1, 1])


# ---------- traced from docs/storyboard/head-turnaround.png ----------
# (path, half-width, violet, flick). Side view: (z, y), parting first.
CROWN = [
    ([(.40, 1.20), (.42, 1.08), (.34, .955), (.22, .88), (.12, .862), (.045, .89)], .060, 1, .06), ([(.30, 1.25), (.28, 1.09), (.17, .95), (.02, .865), (-.12, .845), (-.25, .89)], .070, 0, .08),
    ([(.18, 1.285), (.14, 1.15), (.04, 1.03), (-.08, .975), (-.19, .98), (-.30, 1.04)], .070, 1, .08), ([(.05, 1.295), (-.02, 1.20), (-.14, 1.09), (-.26, 1.035), (-.36, 1.03), (-.41, 1.055)], .062, .3, .10),
    ([(-.03, 1.29), (-.15, 1.215), (-.27, 1.135), (-.39, 1.10), (-.46, 1.12), (-.49, 1.18)], .058, .4, .15), ([(.26, 1.18), (.16, 1.0), (.02, .82), (-.10, .745), (-.21, .745)], .068, 0, .08),
    ([(.02, 1.14), (-.10, .97), (-.24, .84), (-.36, .785), (-.44, .775), (-.50, .81)], .068, 0, .12), ([(-.14, 1.16), (-.29, 1.01), (-.42, .89), (-.53, .815), (-.61, .81), (-.655, .87)], .062, .4, .14),
    ([(-.22, 1.20), (-.35, 1.11), (-.45, 1.03), (-.52, .95), (-.56, .885)], .046, 0, .06), ([(-.24, .97), (-.39, .82), (-.52, .71), (-.60, .665), (-.655, .71)], .058, 0, .14),
]
# The flicks that make the outline from the front, with their run over the crown from the top view: (x, y, z).
FLANK = [
    ([(.02, 1.28, .30), (.13, 1.305, .18), (.28, 1.25, .13), (.42, 1.13, .14), (.51, 1.09, .08), (.555, 1.19, -.01)], .066, .45), ([(.03, 1.25, .40), (.13, 1.27, .30), (.29, 1.17, .28), (.44, 1.02, .30), (.55, .955, .25), (.625, 1.04, .15)], .064, .5),
    ([(.02, 1.30, .16), (.13, 1.325, .02), (.30, 1.25, -.08), (.44, 1.12, -.12), (.545, 1.05, -.18), (.60, 1.10, -.28)], .066, .4), ([(.02, 1.30, .08), (.12, 1.315, -.10), (.25, 1.23, -.24), (.36, 1.11, -.34), (.43, 1.05, -.43), (.45, 1.10, -.53)], .066, 0),
    ([(.01, 1.30, .04), (.05, 1.31, -.12), (.09, 1.24, -.30), (.12, 1.13, -.45), (.16, 1.04, -.55), (.21, 1.05, -.64)], .066, 0),
    ([(.36, 1.12, .20), (.49, .97, .20), (.595, .855, .20), (.675, .83, .15), (.715, .925, .07)], .062, .4), ([(.38, 1.07, -.02), (.52, .92, -.04), (.61, .82, -.08), (.68, .80, -.14), (.715, .88, -.23)], .060, 0),
    ([(.45, .95, .12), (.555, .79, .13), (.645, .69, .11), (.725, .675, .06), (.775, .755, -.01)], .060, 0), ([(.45, .90, .32), (.54, .74, .33), (.61, .64, .31), (.675, .61, .26), (.715, .665, .19)], .052, 0), ([(.48, .74, .00), (.555, .59, 0), (.615, .525, -.03), (.665, .515, -.07), (.70, .56, -.12)], .044, 0),
]
MIDDLE_ROW = [
    ([(.44, 1.02), (.35, .85), (.23, .715), (.14, .685), (.07, .70)], .050, 0, .07), ([(.31, .95), (.19, .79), (.05, .695), (-.07, .655), (-.17, .665)], .058, 0, .09), ([(.12, .98), (0, .80), (-.14, .69), (-.28, .63), (-.41, .635)], .068, 0, .11),
    ([(-.10, .86), (-.26, .70), (-.41, .63), (-.55, .63)], .058, 0, .10), ([(-.29, .76), (-.43, .61), (-.53, .53), (-.62, .50)], .048, 0, .08),
]
TEMPLE = [
    ([(.51, 1.08), (.50, .91), (.44, .75), (.365, .62), (.370, .50)], .048, 0, .01), ([(.47, .96), (.39, .79), (.29, .67), (.17, .575)], .054, 0, .02), ([(.37, .82), (.31, .66), (.275, .53), (.325, .415)], .044, 0, 0),
    ([(.29, .74), (.22, .60), (.185, .47), (.235, .365)], .044, 0, 0), ([(.21, .72), (.155, .60), (.125, .49), (.160, .415)], .038, 0, .01), ([(.18, .70), (.135, .62), (.105, .53)], .030, 0, .02),
]
NAPE_SIDE = [
    ([(-.075, .64), (-.115, .49), (-.115, .34), (-.045, .205)], .036, 0, .03), ([(-.08, .64), (-.14, .46), (-.14, .28), (-.045, .125)], .050, 0, .03), ([(-.15, .62), (-.21, .43), (-.20, .24), (-.125, .085)], .050, 0, .03), ([(-.20, .64), (-.265, .46), (-.255, .32), (-.215, .235)], .044, 0, .05),
    ([(-.22, .52), (-.265, .32), (-.25, .16), (-.205, .045)], .048, 0, .02), ([(-.30, .67), (-.365, .52), (-.365, .41), (-.33, .335)], .048, 0, .05), ([(-.35, .57), (-.39, .38), (-.385, .24), (-.415, .175)], .044, 0, .04), ([(-.42, .62), (-.465, .48), (-.455, .36), (-.41, .28)], .044, 0, .05), ([(-.46, .66), (-.51, .52), (-.50, .41), (-.455, .315)], .040, 0, .05),
]
# Back view: (x, y).
BACK = [
    ([(.02, 1.285), (.17, 1.21), (.25, 1.09), (.225, .98), (.13, .90), (.07, .89)], .046, 1, .02), ([(.05, 1.275), (.26, 1.21), (.36, 1.10), (.385, 1.0), (.35, .925), (.315, .90)], .046, .7, .03), ([(.05, 1.20), (.25, 1.04), (.28, .90), (.20, .795), (.08, .757)], .052, 0, .03), ([(.16, 1.20), (.40, 1.0), (.425, .84), (.36, .72), (.27, .685)], .056, 0, .04),
    ([(.03, 1.27), (.095, 1.11), (.10, .97), (.045, .86), (0, .74)], .046, .8, .01), ([(.31, .92), (.25, .76), (.15, .63), (.045, .50)], .056, 0, .02), ([(.45, .82), (.43, .68), (.37, .59), (.38, .565)], .048, 0, .04), ([(.37, .77), (.33, .59), (.23, .43), (.222, .385)], .050, 0, .03),
    ([(.23, .70), (.185, .53), (.105, .37), (.02, .22)], .056, 0, .02), ([(.42, .64), (.385, .46), (.305, .31), (.255, .215)], .044, 0, .03), ([(.30, .52), (.245, .33), (.165, .19), (.05, .095)], .050, 0, .02), ([(.12, .32), (.10, .14), (.095, .02), (.115, -.06)], .040, 0, .02), ([(.20, .33), (.19, .14), (.20, .035), (.24, -.01)], .040, 0, .02), ([(.27, .34), (.275, .17), (.28, .08), (.315, .03)], .038, 0, .03), ([(.33, .38), (.34, .24), (.352, .175), (.395, .145)], .034, 0, .03),
]
BACK_MIDDLE = [([(0, 1.29), (.012, 1.16), (0, 1.0)], .054, 0, .01), ([(-.27, .97), (-.235, .77), (-.12, .615), (.05, .555)], .058, 0, .03), ([(0, .78), (.012, .58), (0, .37)], .046, 0, .02), ([(0, .48), (0, .22), (0, .03), (0, -.115)], .060, 0, .02)]
# Front view: (x, y).
BANGS = [
    ([(.02, .98), (-.02, 1.075), (-.09, 1.105), (-.147, 1.0), (-.157, .88), (-.133, .75), (-.080, .655), (-.018, .612)], .044, 0, .05), ([(-.155, .88), (-.135, .73), (-.075, .605), (.008, .520)], .020, 0, .07), ([(.03, 1.05), (-.04, 1.155), (-.13, 1.165), (-.202, 1.04), (-.208, .90), (-.178, .77), (-.120, .655), (-.045, .555)], .046, .5, .05),
    ([(.04, 1.13), (-.07, 1.225), (-.19, 1.19), (-.268, 1.05), (-.292, .90), (-.312, .73), (-.335, .56), (-.300, .415)], .050, 1, .05), ([(.05, 1.19), (-.12, 1.265), (-.28, 1.17), (-.36, 1.02), (-.383, .85), (-.378, .66), (-.365, .49), (-.318, .360)], .050, .5, .03),
    ([(.05, .98), (.09, 1.065), (.15, 1.075), (.196, .97), (.203, .86), (.187, .765), (.152, .685), (.105, .645)], .042, 0, .05), ([(.06, 1.08), (.12, 1.155), (.20, 1.135), (.258, 1.0), (.264, .88), (.243, .765), (.192, .675), (.128, .628)], .045, 0, .05),
    ([(.07, 1.15), (.16, 1.215), (.27, 1.135), (.322, 1.0), (.337, .86), (.335, .71), (.335, .56), (.298, .418)], .050, 1, .05), ([(.07, 1.20), (.20, 1.25), (.34, 1.135), (.400, .98), (.412, .81), (.398, .63), (.382, .49), (.328, .365)], .050, 0, .03),
]


def build_hair():
    front_, rest = Hair(), Hair(); R = lambda a=1.: (rng.random() - .5) * 2 * a
    for pts, w, v, tuck in BANGS: front_.trace("front", pts, w, 1., v, 0, tuck)
    # Fine roots at the hairline, meeting in a point at the middle.
    for x, y in ((.008, .862), (-.035, .885), (.045, .888), (-.080, .900), (.088, .902), (-.125, .90), (.130, .90)): front_.lock([(x * 60, 1.20, .034), (x * 95, 1.04, .036), (x * 118, y, .008)], .030, .010, 0, 1)
    for side in (-1, 1):
        shake = lambda pts, by=.010: [(a + R(by), b + R(by)) for a, b in pts]
        for rows, k, hair in ((CROWN, .985, rest), (MIDDLE_ROW, .95, rest), (NAPE_SIDE, .92, rest), (TEMPLE, .97, front_)):
            for pts, w, v, f in rows:
                w *= 1.0 if rows is TEMPLE else 1.28; near = k * (.86 if rows is NAPE_SIDE and pts[0][0] > -.12 else 1)
                hair.trace("side", shake(pts), w, near, v, f, 0, side)
                # A darker twin just beneath fills the gaps and gives every edge a second point.
                if hair is rest and not (rows is MIDDLE_ROW and pts[-1][0] > -.2) and pts[0][0] != -.075: hair.trace("side", [(a - .035, b - .045) for a, b in shake(pts, .016)], w, near * .93, -.25, f * .7, 0, side)
        for pts, w, v in FLANK: rest.blade(np.array(pts) * [side, 1, 1] + [R(.008), .035 + R(.010), R(.012)], w * 1.42, .064, v, rng.random(), 32, .5, 1.9, .1, np.array([side * .5, .6, 0]))
        for pts, w, v, f in BACK: rest.trace("back", shake(pts, .006), w * 1.42, 1.075 if pts[0][1] > 1 else 1.03, v, f, 0, side, .060); rest.trace("back", [(a + .03, b - .04) for a, b in pts], w * 1.1, .95, -.25, f, 0, side)
    for pts, w, v, f in BACK_MIDDLE: rest.trace("back", pts, w * 1.25, 1.05, v, f)
    # The loose curl at the parting.
    for path, w in (([(.07, 1.16, .47), (.075, 1.265, .52), (.045, 1.34, .515), (-.035, 1.385, .47), (-.125, 1.378, .42), (-.175, 1.345, .39)], .030), ([(.09, 1.16, .44), (.13, 1.25, .46), (.22, 1.262, .42), (.31, 1.20, .36)], .030), ([(.03, 1.18, .42), (-.05, 1.29, .40), (-.18, 1.30, .33), (-.30, 1.24, .26)], .030)): rest.blade(curve(np.array(path), 40), w, .022, 0, rng.random(), 26, .6, 1.2, .8)
    out = [("Fringe", front_), ("Hair", rest)]
    ph, ys = np.linspace(-180, 180, 73), np.linspace(1.326, .34, 24); A, Y = np.meshgrid(ph, ys); lift = .060 * ease((TOP + .02 - Y) / .08); line = np.interp(np.abs(A), [0, 3, 8, 14, 30, 50, 68, 80, 180], [.868, .885, .898, .905, .88, .82, .72, .62, .30]); Y2 = np.maximum(Y, line); lift = np.where(Y <= line, .012, lift); cap = guide(A.ravel(), Y2.ravel(), lift.ravel()); a = np.radians(A.ravel()); h = cap[:, 1]; behind = ease((np.abs(A.ravel()) - 62) / 40)[:, None]; cap = cap * (1 - behind) + np.stack([HX(h) * np.sin(a), h / .88, np.where(np.cos(a) > 0, HF(h), HB(h)) * np.cos(a)], -1) * .88 * behind; nn = cap - MIDDLE; nn /= np.linalg.norm(nn, axis=1, keepdims=True); f = [(j * 73 + i, (j + 1) * 73 + i, (j + 1) * 73 + i + 1, j * 73 + i + 1) for j in range(23) for i in range(72)]
    res = [("Cap", cap, f, np.zeros((len(cap), 2)), np.tile([.5, -1.], (len(cap), 1)), nn)]
    for name, h in out: res.append((name, np.concatenate(h.p), h.f, np.concatenate(h.a), np.concatenate(h.b), np.concatenate(h.n)))
    return res
