"""RSX laptop: separate base and lid on a real hinge. Origin = centre of the closed laptop."""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from hard import *
W, D_, HB, HL = .80, .54, .026, .015; Z0 = -(HB + HL) / 2; ZT = Z0 + HB
reset()
body = material("Chassis", (.070, .072, .080), .42, .65); edge = material("Edge", (.42, .43, .47), .28, 1.); key = material("Key", (.030, .031, .036), .62)
deck = material("Deck", (.050, .051, .058), .5, .5); logo = material("Logo", (1, 1, 1), .45, 0, (1, 1, 1, .55)); glass = material("Bezel", (.012, .012, .016), .12); scr = material("Screen", (.01, .012, .02), .1)
legend = material("Legend", (.55, .75, 1), .6, 0, (.25, .55, 1, .5))
base = [slab("Base", outline(W, D_, .034, 10), Z0, ZT, .009, body, 4), slab("BaseEdge", outline(W - .0008, D_ - .0008, .034, 10), ZT - .0052, ZT - .0030, .0004, edge, 1)]
base.append(slab("Well", outline(.715, .238, .012, 5, (0, -.090)), ZT - .001, ZT + .0007, .0003, deck, 1))
base.append(slab("Pad", outline(.265, .150, .012, 6, (0, .150)), ZT - .001, ZT + .0009, .0004, deck, 1))
base.append(strip("PadLine", [(x, y, ZT + .0006) for x, y in outline(.266, .151, .012, 6, (0, .150))], .0006, edge, True))
rows = [(14, 0), (14, .0), (13, .012), (12, .02)]; y = -.192; keys = []; leg = []
# The user sits at +Y; the row next to the hinge is the function row
for r in range(5):
    n = (15, 14, 13, 12, 1)[r]; h = .026 if r == 0 else .038
    if r < 4:
        cw = .700 / n
        for i in range(n): keys.append(box("k", (-.350 + cw * (i + .5), y, ZT + .0018), (cw - .0065, h - .0055, .0028), .0009, key, 1))
        for i in range(n): leg.append(box("l", (-.350 + cw * (i + .5), y, ZT + .0033), (.008, .0075, .0002), .00005, legend, 1))
    else:
        for x, w in ((-.315, .064), (-.243, .064), (-.171, .064), (0, .262), (.171, .064), (.243, .064), (.315, .064)): keys.append(box("k", (x, y, ZT + .0018), (w, h - .0055, .0028), .0009, key, 1))
    y += h / 2 + (.038 if r < 4 else 0) / 2 + .003
base += keys + leg
for x in (-.33, .33):
    for yy in (-.21, .21): base.append(slab("Foot", outline(.10, .014, .006, 4, (x, yy)), Z0 - .003, Z0 + .001, .001, key, 1))
for i in range(22): base.append(box("Vent", (-.21 + i * .02, -.15, Z0 - .0002), (.010, .05, .0006), .0002, glass, 1))
HY = -D_/2 + .010
hinge = []
for x in (-.25, .25):
    a = np.linspace(0, 2*math.pi, 12, endpoint=False); p = [(x + s * .06, HY + .0065 * math.cos(t), ZT + .0065 * math.sin(t) - .001) for s in (-1, 1) for t in a]
    ob = make("Hinge", p, [(i, (i+1) % 12, 12+(i+1) % 12, 12+i) for i in range(12)] + [tuple(range(12)), tuple(range(12, 24))], edge); fix_normals(ob); hinge.append(ob)
B_ = join("LaptopBase", base + hinge)

lid = [slab("Lid", outline(W, D_, .034, 10), ZT + .0012, ZT + HL, .006, body, 4), slab("LidEdge", outline(W - .0008, D_ - .0008, .034, 10), ZT + .0052, ZT + .0072, .0004, edge, 1)]
lid.append(slab("Glass", outline(W - .020, D_ - .022, .026, 10, (0, 0)), ZT + .0006, ZT + .0020, .0004, glass, 1))
f = bpy.data.fonts.load(os.path.join(HERE, "..", "public", "fonts", "grifterbold.otf")); c = bpy.data.curves.new("t", "FONT"); c.body = "RSX"; c.font = f; c.size = .1; c.align_x = "CENTER"; c.resolution_u = 6; c.extrude = .0006
t = bpy.data.objects.new("Logo", c); bpy.context.collection.objects.link(t); bpy.context.view_layer.update()
me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
co = np.array([v.co for v in me.vertices]); mid = (co.max(0) + co.min(0)) / 2; ext = np.ptp(co, axis=0); k = .215 / ext[0]
for v, q in zip(me.vertices, co): v.co = ((q[0] - mid[0]) * k, (q[1] - mid[1]) * k, q[2] + ZT + HL + .0004)
print("LOGO aspect", ext[0] / ext[1]); t = bpy.data.objects.new("Logo", me); bpy.context.collection.objects.link(t); me.materials.clear(); me.materials.append(logo); lid.append(t)
L_ = join("LaptopLid", lid)
SW, SH_ = .752, .470                                               # 16:10 display, facing the keyboard when shut
S_ = make("Screen", [(-SW/2, -SH_/2 + .004, ZT + .0003), (SW/2, -SH_/2 + .004, ZT + .0003), (SW/2, SH_/2 + .004, ZT + .0003), (-SW/2, SH_/2 + .004, ZT + .0003)], [(0, 3, 2, 1)], scr, False, closed=False)
piv = V(0, HY, ZT)
for o in (L_, S_):
    for v in o.data.vertices: v.co = [a - b for a, b in zip(v.co, piv)]
L_.location = piv.tolist(); S_.parent = L_
r = bpy.data.objects.new("Laptop", None); bpy.context.collection.objects.link(r); B_.parent = r; L_.parent = r
for o in (B_, L_, S_): set_sway(o, np.zeros(len(o.data.vertices)))
export("rsx-laptop", HERE)
if "--" in sys.argv:
    out = sys.argv[-1]; L_.rotation_euler[0] = 0; preview(out + "/l_a.png", (.5, -1.5, 1.0), (0, 0, 0), 34, (460, 300))
    L_.rotation_euler[0] = -math.radians(110); preview(out + "/l_b.png", (.5, 1.6, .75), (0, -.05, .15), 36, (460, 300))
