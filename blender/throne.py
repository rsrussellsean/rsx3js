"""RSX developer throne, sized for the chibi avatar. He faces -Y, seat top at z = .34."""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from hard import *
reset()
fr = material("Frame", (.050, .051, .058), .45, .55); up = material("Leather", (.040, .041, .048), .48); glow = material("Glow", (.0, .53, 1), .4, 0, (0, .25, 1, 4.)); met = material("Trim", (.40, .41, .45), .3, 1.)

def pads(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); tilt = y - .16 * (z - .34)                    # back leans away
    q = np.stack([x, tilt, z], -1); d = None
    for i, (z0, h, w) in enumerate(((.50, .13, .31), (.76, .13, .36), (1.02, .13, .395), (1.28, .13, .405), (1.53, .12, .38))):   # stacked back cushions
        c = rbox(q, (0, .485, z0 + .02), (w, .085, h - .004), .062); d = c if d is None else union(d, c, .012)
    d = d + .012 * np.exp(-(x / .012) ** 2) * (z > .45)
    qx = np.stack([ax, tilt, z], -1)
    for z0, h, w in ((.92, .22, .065), (1.36, .22, .085)): d = union(d, rbox(rot(qx, (.36 + w, .44, z0), (0, 0, 1), -24), (.385 + w, .43, z0), (.075, .075, h), .055), .012)   # wings
    d = union(d, rbox(p, (0, .335, .265), (.295, .185, .078), .055), .01)                                          # seat
    d = d + .008 * np.exp(-((y - .33) / .008) ** 2) * (z < .36) * (ax < .28)
    qa = np.stack([ax, y, z], -1); d = union(d, rbox(qa, (.425, .30, .565), (.100, .235, .055), .042), .008)        # arm pads
    return d
u = sculpt("Upholstery", pads, (-.64, .0, .15), (.64, .86, 1.75), .0125, up, 15000, (rbox, rot)); obs = [u]

lean = lambda x, y, z: (x, z + .16 * (y - .34), y)                    # outline in x/height, depth along Y
back = np.array([(.42, .20), (.55, .62), (.62, 1.20), (.56, 1.60), (.38, 1.80), (-.38, 1.80), (-.56, 1.60), (-.62, 1.20), (-.55, .62), (-.42, .20)])
obs.append(slab("BackShell", back, .545, .655, .022, fr, 2, lean))
spine = np.array([(.10, .25), (.14, 1.0), (.10, 1.66), (-.10, 1.66), (-.14, 1.0), (-.10, .25)]); obs.append(slab("Spine", spine, .64, .70, .018, fr, 2, lean))
for s in (-1, 1):
    side = np.array([(.14, .0), (.62, .0), (.66, .30), (.60, .53), (.09, .53), (.06, .40)])
    obs.append(slab("Arm", side, .335, .515, .016, fr, 2, lambda a, b_, c, s=s: (s * c, a, b_)))
obs.append(box("Plinth", (0, .40, .10), (.68, .46, .18), .02, fr)); obs.append(box("Foot", (0, .40, .012), (1.06, .60, .024), .008, met))
G = []
G.append(strip("g", [lean(x, y, .543) for x, y in inset(back, .016)[1:9]], .0050, glow)); G.append(strip("g", [lean(x, y, .702) for x, y in inset(spine, .02)], .0045, glow, True))
for s in (-1, 1):
    G.append(strip("g", [(s * .518, a, b_) for a, b_ in ((.13, .05), (.085, .40), (.112, .505), (.585, .505), (.635, .30), (.60, .05))], .0045, glow))
    G.append(strip("g", [(s * x, .062 if z > .3 else .10, z) for x, z in ((.350, .10), (.350, .40), (.360, .505), (.490, .505), (.500, .40), (.500, .10))][1:5], .0045, glow))
G.append(strip("g", [(-.51, .095, .026), (.51, .095, .026)], .004, glow))
F_ = join("ThroneFrame", obs[1:]); u.name = "ThroneUpholstery"; g = join("ThroneGlow", G)
for o in (F_, u, g): set_sway(o, np.zeros(len(o.data.vertices)))
export("rsx-throne", HERE)
if "--" in sys.argv: preview(sys.argv[-1] + "/t.png", (-1.9, -4.2, 1.7), (0, .3, .92), 30, (460, 460))
