"""Contact sheets: storyboard reference on the left, our frame on the right."""
import json, os, sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], json.loads(sys.argv[2]); W, H = 340, 191; cells = []
for i, f in files:
    im = Image.open(f).convert("RGB"); w = round(H * im.width / im.height); im = im.resize((w, H), Image.LANCZOS); ref = f"references/frames/{int(i):02d}.png" if str(i).isdigit() else None
    c = Image.new("RGB", ((W if ref else 0) + w + 6, H + 6)); 
    if ref: c.paste(Image.open(ref).resize((W, H)), (0, 0))
    c.paste(im, (W if ref else 0, 0)); ImageDraw.Draw(c).text(((W if ref else 0) + 6, 4), str(i), fill=(255, 255, 255)); cells.append(c)
per = 8 if files and str(files[0][0]).isdigit() else 12; cols = 2 if per == 8 else 3
for s in range(0, len(cells), per):
    part = cells[s:s + per]; cw, ch = part[0].size; sh = Image.new("RGB", (cw * cols, ch * -(-len(part) // cols)))
    for k, c in enumerate(part): sh.paste(c, ((k % cols) * cw, (k // cols) * ch))
    sh.save(f".shots/{out}_{s // per + 1}.png")
