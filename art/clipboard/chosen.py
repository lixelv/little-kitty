"""The three stories of chosen.mjs as GIFs: python3 chosen.py [-s folder for stills] [story…]"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
args = sys.argv[1:]
stills = Path(args[1]) if args[:1] == ["-s"] else None
names = args[2:] if stills else args
PAGES = {"dark": "#26262b", "light": "#e9e9ee"}
font = lambda n: ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", n)
big, mid, small = font(24), font(17), font(15)
for a in json.loads(subprocess.check_output(["node", "chosen-frames.mjs", *names])):
    vs, n, gap, head = a["variants"], len(a["captions"]), 10, 92
    s = {"film": 10, "clipboard": 8, "drag": 6}[a["id"]]
    w, h, side = a["w"] * s, a["h"] * s, a["id"] != "clipboard"
    # The two cats side by side, a story to a row; or one above the other, a story to a column.
    spots = [[(p, gap + k * (w + 4), head + i * (h + 26)) if side else (p, gap + i * (w + gap), head + k * (h + 4)) for k, p in enumerate(PAGES)] for i in range(len(vs))]
    size = (max(x for v in spots for _, x, _ in v) + w + gap, max(y for v in spots for _, _, y in v) + h + gap)
    base = Image.new("RGB", size, "#ffffff"); g = ImageDraw.Draw(base); g.fontmode = "1"
    g.text((gap, 6), a["title"], fill="#171717", font=big)
    for v, places in zip(vs, spots):
        if len(vs) > 1: g.text((places[0][1], places[0][2] - 21), v["title"], fill="#171717", font=small)
        for p, x, y in places: g.rectangle((x, y, x + w - 1, y + h - 1), fill=PAGES[p])
    frames = []
    for f in range(n):
        im = base.copy(); g = ImageDraw.Draw(im); g.fontmode = "1"
        g.text((gap, 38), a["captions"][f], fill="#0070f3", font=mid)
        for v, places in zip(vs, spots):
            for p, px, py in places:
                for x, y, c in v[p][f]: g.rectangle((px + x * s, py + y * s, px + x * s + s - 1, py + y * s + s - 1), fill=c)
        frames.append(im)
    colors = {c for f in frames for _, c in f.getcolors(1 << 20)}; assert len(colors) <= 256, len(colors)
    pal = Image.new("P", (1, 1)); pal.putpalette([v for c in colors for v in c])
    q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
    name = f"chosen-{a['id']}.gif"
    q[0].save(name, save_all=True, append_images=q[1:], duration=a["step"], loop=0, disposal=1)
    print(name, n, size, Path(name).stat().st_size // 1024, "KB")
    if stills:
        for i, v in enumerate(vs):
            z, m = 4, 10 if a["w"] > 30 else 16
            W, H, every = a["w"] * z, a["h"] * z, 3
            js = list(range(0, n, every)); sheet = Image.new("RGB", (m * (W + 3), -(-len(js) // m) * (H + 16)), "#ffffff"); g = ImageDraw.Draw(sheet)
            for j, f in enumerate(js):
                p = "dark" if i % 2 == 0 else "light"; x0, y0 = j % m * (W + 3), j // m * (H + 16)
                g.text((x0, y0), str(f * a["step"]), fill="#000000", font=font(11)); g.rectangle((x0, y0 + 14, x0 + W - 1, y0 + 13 + H), fill=PAGES[p])
                for x, y, c in v[p][f]: g.rectangle((x0 + x * z, y0 + 14 + y * z, x0 + x * z + z - 1, y0 + 13 + y * z + z), fill=c)
            sheet.save(stills / f"chosen-{a['id']}-{i + 1}.png")
