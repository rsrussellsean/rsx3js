"""Storyboard frame (left) beside the captured frame (right): python scripts/compare.py out.png 1 4 7"""
import sys
from PIL import Image
out, ids = sys.argv[1], [int(a) for a in sys.argv[2:]]
W, H = 640, 360
sheet = Image.new("RGB", (W * 2, H * len(ids)))
for row, n in enumerate(ids):
    for col, src in enumerate((f"references/frames/{n:02d}.png", f".shots/sheet-{n:02d}.png")):
        sheet.paste(Image.open(src).convert("RGB").resize((W, H)), (col * W, row * H))
sheet.save(out)
