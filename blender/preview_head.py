import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *; import avatar_head as H
out = sys.argv[sys.argv.index("--") + 1]
reset(); H.build(); H.eye_texture(out + "/eye.png")
for n, cam in (("a", (-.9, -3.1, 1.80)), ("b", (0, -3.2, 1.80)), ("c", (-3.2, .1, 1.85)), ("d", (.8, 3.1, 2.0))):
    preview(f"{out}/h_{n}.png", cam, (0, 0, 1.86), 23, (460, 460))
