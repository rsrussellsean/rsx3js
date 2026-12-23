"""Head only, in plain even light with no coloured glow: blender -b -P blender/preview_head.py -- <out folder>"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *; import avatar_head as H
out = sys.argv[-1]; reset(); H.build(); H.eye_texture(out + "/eye.png")
for i, (k, c) in enumerate({"a": (-.55, -3.4, 1.80), "b": (0, -3.4, 1.80), "c": (3.3, -.75, 1.85), "d": (.8, 3.3, 2.0)}.items()):
    if i == 0:
        preview(out + "/h_a.png", c, (0, 0, 1.86), 23, (520, 520), (.30, .30, .30))
        for n, e in (("key", 60), ("fill", 30), ("rimL", 0), ("rimR", 0)): L = bpy.data.objects["PV_" + n].data; L.energy = e; L.color = (1, 1, 1); L.size = 3
    preview(out + f"/h_{k}.png", c, (0, 0, 1.86), 23, (520, 520), (.30, .30, .30))
