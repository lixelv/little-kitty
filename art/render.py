"""Renders of the accessories on src/cat/cat-art.ts, both cats side by side: cd art && TS_LIB=../node_modules/typescript python3 render.py"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
data = {l: json.loads(subprocess.check_output(["node", "frames.mjs", "../src/cat/cat-art.ts", l])) for l in "01"}
W, H = data["0"]["cols"], data["0"]["rows"]  # in half cells
PAD, BAR = 4, 24
FONT = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf" if sys.platform == "darwin" else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
PANELS = (("0", "#26262b"), ("1", "#e9e9ee"))
PHONES = (("минимализм", "headphones-mono"), ("AirPods Max", "headphones-max"))
SMALL = (("ничего", "none"), ("AirPods", "airpods"), ("AirPods + шапка", "airpods+santa-hat"), ("шапка", "santa-hat"), ("корона", "crown"))

def panel(cells, page, scale):
    im = Image.new("RGB", (W + 2 * PAD, H + PAD), page)
    g = ImageDraw.Draw(im)
    for x, y, c in cells: g.point((x + PAD, y), fill=c)
    return im.resize((im.width * scale, im.height * scale), Image.NEAREST)

def wall(things, pose, i, scale, columns):
    """A table: each thing on the black cat, and under it on the white one."""
    w, h = (W + 2 * PAD) * scale, (H + PAD) * scale
    lines = -(-len(things) // columns)
    im = Image.new("RGB", (w * columns, lines * (2 * h + BAR)), "#ffffff")
    g = ImageDraw.Draw(im)
    for n, (label, key) in enumerate(things):
        x, y = n % columns * w, n // columns * (2 * h + BAR)
        g.text((x + w // 2, y + BAR // 2), label, fill="#171717", font=FONT, anchor="mm")
        for r, (l, page) in enumerate(PANELS): im.paste(panel(data[l]["scenes"][f"{key}/{pose}"][i][1], page, scale), (x, y + BAR + r * h))
    return im

def film(path, things, scale, columns, poses=("sit", "look", "typing", "ears", "sleep", "fire")):
    frames, times = [], []
    for pose in poses:
        for i, (ms, _) in enumerate(data["0"]["scenes"][f"{things[0][1]}/{pose}"]):
            frames.append(wall(things, pose, i, scale, columns)); times.append(ms)
    # One palette without dithering: only the captions' soft edges may lose a shade.
    count = {}
    for f in frames:
        for n, c in f.getcolors(1 << 20): count[c] = count.get(c, 0) + n
    pal = Image.new("P", (1, 1)); pal.putpalette([v for c in sorted(count, key=count.get, reverse=True)[:256] for v in c])
    frames = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=times, loop=0, optimize=False, disposal=1)
    print(path, frames[0].size, Path(path).stat().st_size // 1024, "KB")

out = Path("gif"); out.mkdir(exist_ok=True)
wall(PHONES, "sit", 3, 8, 2).save(out / "headphones.png")
wall(SMALL, "sit", 3, 5, 5).save(out / "small.png")
film(out / "headphones.gif", PHONES, 6, 2)
film(out / "small.gif", SMALL, 4, 5)
film(out / "clicks.gif", PHONES + SMALL[1:2], 6, 3, ("ears",))
