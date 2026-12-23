import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *; import avatar_head as H, avatar_body as B
out = sys.argv[sys.argv.index("--") + 1]
reset(); H.build(); H.eye_texture(out + "/eye.png"); B.build()
preview(f"{out}/b_a.png", (-1.4, -5.2, 1.45), (0, 0, 1.2), 28, (460, 460)); preview(f"{out}/b_b.png", (0, -3.2, 1.80), (0, 0, 1.72), 26, (460, 460))
c = B.WR + B.D * .12
preview(f"{out}/b_c.png", tuple(c + V(-.1, -.95, .75)), tuple(c), 26, (460, 460)); preview(f"{out}/b_d.png", (-3.3, -.6, 1.75), (0, 0, 1.5), 30, (460, 460))
