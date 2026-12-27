"""A GIF for every animation of scenes.mjs, four variants in each: cd art/clipboard && python3 render.py [-s folder for sheets of stills] [animation…]"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
args = sys.argv[1:]
stills = Path(args[1]) if args[:1] == ["-s"] else None
names = args[2:] if stills else args
PAGES = {"dark": "#26262b", "light": "#e9e9ee"}
FONTS = {}
def font(size):
    if size not in FONTS: FONTS[size] = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", size)
    return FONTS[size]
def wrap(text, size, width):
    lines = [""]
    for word in text.split():
        if lines[-1] and font(size).getlength(lines[-1] + " " + word) > width: lines.append(word)
        else: lines[-1] = (lines[-1] + " " + word).strip()
    return lines
order = [a["id"] for a in json.loads(subprocess.check_output(["node", "list.mjs"]))]
for a in json.loads(subprocess.check_output(["node", "frames.mjs", *names])):
    s, wide = (5, True) if a["wide"] else (7, False)
    w, h, n, gap, head, label = a["w"] * s, a["h"] * s, len(a["captions"]), 10, 64, 54
    cols = 2 if wide else 4
    cw, ch = (2 * w + 4 if wide else w), label + (h if wide else 2 * h + 4)
    size = (cols * (cw + gap) + gap, head + (4 // cols) * (ch + gap))
    base = Image.new("RGB", size, "#ffffff"); g = ImageDraw.Draw(base); g.fontmode = "1"
    g.text((gap, 6), a["title"], fill="#171717", font=font(24))
    spots = []
    for i, v in enumerate(a["variants"]):
        x, y = gap + i % cols * (cw + gap), head + i // cols * (ch + gap)
        g.text((x, y), f"{i + 1}. {v['title']}", fill="#171717", font=font(15))
        for k, line in enumerate(wrap(v["note"], 12, cw)[:2]): g.text((x, y + 19 + k * 15), line, fill="#666666", font=font(12))
        spots.append([(page, x + k * (w + 4) if wide else x, y + label + (0 if wide else k * (h + 4))) for k, page in enumerate(PAGES)])
        for page, px, py in spots[-1]: g.rectangle((px, py, px + w - 1, py + h - 1), fill=PAGES[page])
    frames = []
    for f in range(n):
        im = base.copy(); g = ImageDraw.Draw(im); g.fontmode = "1"
        g.text((gap, 37), a["captions"][f], fill="#0070f3", font=font(17))
        for v, places in zip(a["variants"], spots):
            for page, px, py in places:
                for x, y, c in v[page][f]: g.rectangle((px + x * s, py + y * s, px + x * s + s - 1, py + y * s + s - 1), fill=c)
        frames.append(im)
    colors = {c for f in frames for _, c in f.getcolors(1 << 20)}; assert len(colors) <= 256, len(colors)
    pal = Image.new("P", (1, 1)); pal.putpalette([v for c in colors for v in c])
    q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
    name = f"{order.index(a['id']) + 1:02}-{a['id']}.gif"
    q[0].save(name, save_all=True, append_images=q[1:], duration=a["step"], loop=0, disposal=1)
    print(name, n, size, Path(name).stat().st_size // 1024, "KB")
    if stills:
        # Every variant on its own sheet row: the dark cat, 14 moments; the light one below it.
        m, z = 14, 4; W, H = a["w"] * z, a["h"] * z
        if wide: m, z = 9, 4; W, H = a["w"] * z, a["h"] * z
        sheet = Image.new("RGB", (m * (W + 4), 4 * (H + 18)), "#ffffff"); g = ImageDraw.Draw(sheet)
        for i, v in enumerate(a["variants"]):
            for j in range(m):
                f = min(n - 1, round((j + 0.6) * n / m)); page = "dark" if (i + j // 1) % 2 == 0 else "light"
                x0, y0 = j * (W + 4), i * (H + 18)
                g.text((x0, y0), f"{i + 1}: {f * a['step']}", fill="#000000", font=font(12))
                g.rectangle((x0, y0 + 16, x0 + W - 1, y0 + 16 + H - 1), fill=PAGES[page])
                for x, y, c in v[page][f]: g.rectangle((x0 + x * z, y0 + 16 + y * z, x0 + x * z + z - 1, y0 + 16 + y * z + z - 1), fill=c)
        sheet.save(stills / f"{a['id']}.png")
