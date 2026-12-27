"""The coats, awake and asleep, on a dark and a light page: python3 render.py [name] [numbers…] -> name.gif and name.png, by itself skins and all of them"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
data = json.loads(subprocess.check_output(["node", "skins.mjs", *sys.argv[2:]]))
name = sys.argv[1] if len(sys.argv) > 1 else "skins"
PAGES = ["#26262b", "#e9e9ee"]
def scene(s, gap, size, per):
    font = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", size)
    w, up, low = 22 * s, 22 * s, 19 * s
    cw, ch = 2 * w, up + low + size + 14
    rows = -(-len(data["skins"]) // per)
    base = Image.new("RGB", (per * (cw + gap) + gap, rows * (ch + gap) + gap), "#ffffff"); g = ImageDraw.Draw(base); g.fontmode = "1"
    spots = []
    for i, skin in enumerate(data["skins"]):
        x, y = gap + i % per * (cw + gap), gap + i // per * (ch + gap)
        g.text((x, y), f"{i + 1}. {skin['title']}", fill="#171717", font=font)
        for k in (0, 1):
            g.rectangle((x + k * w, y + size + 10, x + k * w + w - 1, y + size + 9 + up + low), fill=PAGES[k])
            spots += [(skin["sits"][k], x + k * w, y + size + 10, 9), (skin["lies"][k], x + k * w, y + size + 10 + up, 12)]
    def at(f):
        im = base.copy(); g = ImageDraw.Draw(im)
        for frames, px, py, top in spots:
            for x, y, c in frames[f]:
                if y >= top: g.rectangle((px + x * s, py + (y - top) * s, px + x * s + s - 1, py + (y - top) * s + s - 1), fill=c)
        return im
    return at
frame = scene(6, 14, 17, 5)
frames = [frame(f) for f in range(len(data["skins"][0]["sits"][0]))]
colors = {c for f in frames for _, c in f.getcolors(1 << 20)}; assert len(colors) <= 256, len(colors)
pal = Image.new("P", (1, 1)); pal.putpalette([v for c in colors for v in c])
q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
q[0].save(f"{name}.gif", save_all=True, append_images=q[1:], duration=data["step"], loop=0, disposal=1)
scene(9, 20, 26, 5)(2).save(f"{name}.png")
print(frames[0].size, len(frames), Path(f"{name}.gif").stat().st_size // 1024, "KB", len(colors), "colours")
