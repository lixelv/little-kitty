"""choose.gif from scenes.mjs: cd art/burning-2 && python3 render.py [folder for stills]"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
data = json.loads(subprocess.check_output(["node", "scenes.mjs"]))
W, H, S, GAP, HEAD = 22, 31, 8, 10, 30
PAGES = {"dark": "#26262b", "light": "#e9e9ee"}
font = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", 17)
frames = []
for f in range(len(data[0]["dark"])):
    im = Image.new("RGB", (4 * (W * S + GAP) + GAP, HEAD + 2 * (H * S + GAP)), "#141416"); g = ImageDraw.Draw(im); g.fontmode = "1"
    for i, item in enumerate(data):
        x0 = GAP + i * (W * S + GAP); g.text((x0 + 2, 5), item["title"], fill="#ffffff", font=font)
        for k, page in enumerate(PAGES):
            y0 = HEAD + k * (H * S + GAP); g.rectangle((x0, y0, x0 + W * S - 1, y0 + H * S - 1), fill=PAGES[page])
            for x, y, c in item[page][f]: g.rectangle((x0 + x * S, y0 + y * S, x0 + x * S + S - 1, y0 + y * S + S - 1), fill=c)
    frames.append(im)
colors = {c for f in frames for _, c in f.getcolors(1 << 20)}; assert len(colors) <= 256, len(colors)
pal = Image.new("P", (1, 1)); pal.putpalette([v for c in colors for v in c])
q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
q[0].save("choose.gif", save_all=True, append_images=q[1:], duration=100, loop=0, disposal=1)
print(len(frames), Path("choose.gif").stat().st_size // 1024, "KB")
if len(sys.argv) > 1:
    for n in (45, 80): frames[n].save(f"{sys.argv[1]}/still-{n}.png")
