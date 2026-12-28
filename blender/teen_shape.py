"""Teenage Russell: the shape of the head, measured from storyboard Frame 04.

Units: 100 pixels of Frame 04 = 1. x = screen right, y = up from the chin, z = out of the face.
Every height has one slice: half-width W, front F, back B, and the depth zs where it is widest.
"""
import numpy as np


def pchip(xs, ys):
    """Smooth curve through points that never overshoots."""
    x, y = np.array(xs, float), np.array(ys, float); h = np.diff(x); d = np.diff(y) / h; m = np.zeros_like(y)
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0:
            a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    m[0], m[-1] = d[0], d[-1]
    def f(q):
        q = np.clip(np.asarray(q, float), x[0], x[-1]); i = np.clip(np.searchsorted(x, q, "right") - 1, 0, len(h) - 1); t = (q - x[i]) / h[i]
        return (2 * t**3 - 3 * t**2 + 1) * y[i] + (t**3 - 2 * t**2 + t) * h[i] * m[i] + (-2 * t**3 + 3 * t**2) * y[i + 1] + (t**3 - t**2) * h[i] * m[i + 1]
    return f


TOP = 1.33
W = pchip([0, .006, .025, .06, .13, .23, .33, .43, .54, .70, .85, 1.0, 1.12, 1.22, 1.29, 1.32, TOP], [0, .058, .110, .154, .224, .300, .348, .370, .382, .412, .440, .435, .385, .290, .170, .085, 0])
F = pchip([0, .006, .025, .06, .10, .15, .22, .30, .40, .50, .56, .64, .75, .90, 1.05, 1.18, 1.28, 1.32, TOP], [.40, .452, .488, .510, .517, .512, .522, .530, .536, .532, .534, .560, .570, .553, .490, .370, .205, .08, -.03])
ZS = pchip([0, .025, .06, .13, .23, .33, .43, .54, .70, .85, 1.0, 1.2, TOP], [.40, .385, .345, .270, .165, .070, .035, .020, 0, -.05, -.06, -.05, -.03])
B = pchip([0, .006, .025, .06, .13, .23, .33, .40, .50, .70, .85, 1.0, 1.12, 1.22, 1.29, 1.32, TOP], [.40, .345, .300, .245, .150, .010, -.160, -.360, -.500, -.600, -.620, -.590, -.500, -.370, -.220, -.12, -.03])
N = pchip([0, .12, .25, .40, .54, .80, 1.1, TOP], [2.0, 1.95, 1.90, 2.05, 2.30, 2.30, 2.1, 2.0])


def squash(y):
    """The skull is flatter on top than its slices, so the hair can sit as low as the turnaround shows."""
    return np.where(y > .92, .92 + (y - .92) * .70, y)


def bump(x, y, cx, cy, rx, ry):
    return np.exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)


def nose(x, y):
    """Two flat planes meeting at a fine ridge, as the storyboard draws it."""
    h = pchip([.262, .290, .312, .335, .42, .52, .58], [0, .058, .112, .118, .070, .022, 0])(y)
    w = pchip([.262, .300, .34, .44, .58], [.040, .064, .058, .038, .030])(y)
    a = np.sqrt((x / w) ** 2 + .012) - np.sqrt(.012)
    return h * np.clip(1 - a, 0, 1) ** 1.15


def relief(x, y, fine=True):
    """What the face adds to its slices."""
    ax = np.abs(x)
    d = -.026 * bump(ax, y, .225, .535, .115, .060)                 # eye sockets
    d += .010 * bump(ax, y, .27, .42, .09, .06)                     # cheekbones
    d -= .008 * bump(ax, y, .19, .24, .06, .08)
    d += .024 * bump(x, y, 0, .236, .075, .020) + .020 * bump(x, y, 0, .186, .058, .018) - .012 * bump(x, y, 0, .145, .07, .024)
    return d + (nose(x, y) if fine else .25 * nose(x, y))


def front(x, y, fine=True):
    """Depth of the face at (x, y)."""
    n, w = N(y), np.maximum(W(y), 1e-4); q = np.clip(np.abs(x) / w, 0, 1)
    return ZS(y) + (F(y) - ZS(y)) * (1 - q**n) ** (1 / n) + relief(x, y, fine)


def around(phi, y, fine=True):
    """Point at angle phi (0 = straight ahead) and height y."""
    phi, y = np.broadcast_arrays(np.asarray(phi, float), np.asarray(y, float)); s, c = np.sin(phi), np.cos(phi)
    n = np.where(c > 0, N(y), 2.1); a = np.maximum(W(y), 1e-5); b = np.maximum(np.where(c > 0, F(y) - ZS(y), ZS(y) - B(y)), 1e-5)
    r = (np.abs(s / a) ** n + np.abs(c / b) ** n) ** (-1 / n); x = r * s; z = ZS(y) + r * c
    z = z + np.where(c > 0, relief(x, y, fine), 0) * np.clip(c * 4, 0, 1)
    return np.stack([x, y, z], -1)


def angle(x, y):
    """The angle whose surface point has this x (front half)."""
    n, w = N(y), np.maximum(W(y), 1e-4); q = np.clip(np.abs(x) / w, 0, 1)
    return np.arctan2(x, (F(y) - ZS(y)) * (1 - q**n) ** (1 / n))


def normals(phi, y, fine):
    e = 2e-3; a = around(phi + e, y, fine) - around(phi - e, y, fine); y0, y1 = np.clip(y - e, 1e-3, TOP - 1e-3), np.clip(y + e, 1e-3, TOP - 1e-3); b = around(phi, y1, fine) - around(phi, y0, fine)
    n = np.cross(a, b); n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
    n[y < .004] = (0, -1, .1); n[y > TOP - .004] = (0, 1, 0)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


# ---------- eyes, brows and mouth: curves that expressions bend ----------
EX = (.120, .352)
UPPER = pchip([.120, .140, .175, .220, .270, .315, .340, .352], [.503, .528, .556, .574, .580, .571, .557, .541])
LOWER = pchip([.120, .150, .200, .250, .300, .335, .352], [.503, .493, .484, .483, .493, .517, .541])
MOUTH_Y, MOUTH_W = .212, .097

NEUTRAL = dict(open=.67, low=0, brow_in=-.012, brow_out=0, brow_bend=0, mouth=0, wide=1, corner_l=-.004, corner_r=-.004, pout=0)
LOOKS = {
    "neutral": NEUTRAL,
    "talk": {**NEUTRAL, "open": .76, "brow_in": -.016, "mouth": .070, "wide": .90},
    "smile": {**NEUTRAL, "open": .62, "low": .008, "brow_in": .020, "brow_out": .006, "wide": 1.12, "corner_l": .006, "corner_r": .034},
    "closed": {**NEUTRAL, "open": 0, "brow_in": .012},
    "fierce": {**NEUTRAL, "open": .80, "low": .004, "brow_in": -.030, "brow_out": .012},
}


def lids(ax, k):
    """Upper and lower lid heights for an expression."""
    u, l = UPPER(ax), LOWER(ax); m = (ax - EX[0]) / (EX[1] - EX[0]); arch = np.clip(4 * m * (1 - m), 0, 1); low = l + k["low"] * arch
    shut = l + .010 * arch * (1 - k["open"])
    return shut + (u - shut) * k["open"], np.minimum(low, shut + (u - shut) * k["open"]) if k["open"] > .05 else shut


def lips(x, k):
    """Upper and lower edge of the mouth opening, before widening."""
    q = np.clip(x / MOUTH_W, -1, 1); c = np.where(q > 0, k["corner_r"], k["corner_l"]) * np.abs(q) ** 1.6; mid = MOUTH_Y + .004 * np.cos(q * 3.1) + c; o = np.sqrt(np.clip(1 - q**2, 0, 1))
    return mid + o * (.0012 + k["mouth"] * .10), mid - o * (.0012 + k["mouth"] * .92)


def ease(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


def bend(x, y, k):
    """Move points of the neutral face to where an expression puts them."""
    ax = np.abs(x); q = np.clip(ax, *EX); u0, l0 = lids(q, NEUTRAL); u1, l1 = lids(q, k); side = 1 - ease(np.maximum(EX[0] - ax, ax - EX[1]) / .04)
    up = y >= (u0 + l0) / 2; dy = np.where(up, (u1 - u0) * (1 - ease((y - u0) / .075)), (l1 - l0) * (1 - ease((l0 - y) / .06))) * side
    a0, b0 = lips(x, NEUTRAL); a1, b1 = lips(x, k); reach = 1 - ease((ax - MOUTH_W) / .07); up = y >= (a0 + b0) / 2
    dy = dy + np.where(up, (a1 - a0) * (1 - ease((y - a0) / .055)), (b1 - b0) * (1 - ease((b0 - y) / .20))) * reach
    dx = x * (k["wide"] - 1) * (1 - ease(np.abs(y - MOUTH_Y) / .09)) * (1 - ease((ax - MOUTH_W) / .10))
    return x + dx, np.maximum(y + dy, np.minimum(y, .002))
