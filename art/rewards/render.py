"""variants.png, burning.gif and new.gif from scenes.mjs: cd art/rewards && python3 render.py. Prints where the sheets of stills are."""
import json, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
data = json.loads(subprocess.check_output(["node", "scenes.mjs"]))
W, H = 22, 31
PAGES = {"dark": "#26262b", "light": "#e9e9ee"}
def font(size): return ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", size)
def cat(g, cells, x, y, s, page, w=W, h=H, cut=0):
    g.rectangle((x, y, x + w * s - 1, y + (h - cut) * s - 1), fill=page)
    for cx, cy, c in cells:
        if cy >= cut: g.rectangle((x + cx * s, y + (cy - cut) * s, x + cx * s + s - 1, y + (cy - cut) * s + s - 1), fill=c)

S, CUT, GAP, HEAD = 5, 3, 12, 26
CW, CH = 2 * W * S, (H - CUT) * S
rows = [(group["name"], group["list"][i:i + 4], i == 0) for group in data["variants"] for i in range(0, len(group["list"]), 4)]
sheet = Image.new("RGB", (4 * (CW + GAP) + GAP, len(rows) * (CH + HEAD + GAP) + GAP), "#ffffff"); g = ImageDraw.Draw(sheet)
for r, (name, items, first) in enumerate(rows):
    y = GAP + r * (CH + HEAD + GAP)
    for i, item in enumerate(items):
        x = GAP + i * (CW + GAP)
        g.text((x, y), f"{name}: {item['title']}", fill="#171717", font=font(17))
        for k, page in enumerate(PAGES): cat(g, item[page], x + k * W * S, y + HEAD, S, PAGES[page], cut=CUT)
sheet.save("variants.png"); print("variants.png", sheet.size)

def gif(name, items, ms, s):
    n = len(items[0]["dark"]); frames = []; tw, th = W * s, H * s
    for f in range(n):
        im = Image.new("RGB", (len(items) * (tw + 8) - 8, 28 + 2 * th), "#ffffff"); g = ImageDraw.Draw(im); g.fontmode = "1"
        for i, item in enumerate(items):
            g.text((i * (tw + 8) + 2, 4), item["title"], fill="#171717", font=font(15))
            for k, page in enumerate(PAGES): cat(g, item[page][f], i * (tw + 8), 28 + k * th, s, PAGES[page])
        frames.append(im)
    colors = {c for f in frames for _, c in f.getcolors(1 << 20)}; assert len(colors) <= 256, len(colors)
    pal = Image.new("P", (1, 1)); pal.putpalette([v for c in colors for v in c])
    q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
    q[0].save(name, save_all=True, append_images=q[1:], duration=ms, loop=0, disposal=1)
    pick = frames[::max(1, n // 16)][:16]; w, h = frames[0].width // 2, frames[0].height // 2
    still = Image.new("RGB", (w * 4, h * 4))
    for i, f in enumerate(pick): still.paste(f.resize((w, h)), (i % 4 * w, i // 4 * h))
    to = Path(tempfile.mkdtemp()) / (name + ".png"); still.save(to); print(to, n, Path(name).stat().st_size // 1024, "KB")
gif("burning.gif", data["burning"], 100, 9)
gif("new.gif", data["news"], 40, 8)
