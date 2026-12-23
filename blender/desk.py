"""RSX desk: matte slab, concealed angled supports, cyan accents. Top surface at z = .66."""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from hard import *
reset(); CY = -.56
top = material("DeskTop", (.048, .049, .056), .34, .35); fr = material("Frame", (.040, .041, .048), .5, .5); glow = material("Glow", (0, .9, 1), .4, 0, (0, .75, 1, 4.)); met = material("Trim", (.40, .41, .45), .3, 1.)
obs = [slab("Top", outline(2.70, .92, .06, 8, (0, CY)), .615, .66, .008, top, 3), slab("Trim", outline(2.698, .918, .06, 8, (0, CY)), .632, .636, .0006, met, 1)]
G = [strip("g", [(x, y, .611) for x, y in outline(2.62, .84, .06, 6, (0, CY))], .0055, glow, True)]
for s in (-1, 1):
    leg = np.array([(.78, .0), (1.02, .0), (1.22, .615), (.92, .615)]); obs.append(slab("Leg", leg, .30, .84, .012, fr, 2, lambda a, b_, c, s=s: (s * a, -c, b_)))
    G.append(strip("g", [(s * a, -.843, b_) for a, b_ in ((.80, .02), (.935, .60))], .005, glow)); G.append(strip("g", [(s * a, -.843, b_) for a, b_ in ((1.00, .02), (1.195, .60))], .005, glow))
panel = np.array([(-.86, .16), (.86, .16), (.92, .615), (-.92, .615)]); obs.append(slab("Panel", panel, .72, .75, .008, fr, 2, lambda a, b_, c: (a, -c, b_)))
G.append(strip("g", [(-.80, -.754, .19), (.80, -.754, .19)], .004, glow))
F_ = join("DeskBody", obs); g = join("DeskGlow", G)
for o in (F_, g): set_sway(o, np.zeros(len(o.data.vertices)))
export("rsx-desk", HERE)
if "--" in sys.argv: preview(sys.argv[-1] + "/k.png", (-1.2, -4.2, 1.6), (0, -.5, .4), 36, (460, 300))
