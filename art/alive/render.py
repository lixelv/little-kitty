"""GIFs of petting, burning and going out, sleep, stretching, two keys at once, carrying, and the start with things put on; black and white: cd art/alive && python3 render.py [accessories,…]. With accessories only the stills are made."""
import json, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw
tmp = Path(tempfile.mkdtemp())
wear = "".join(sys.argv[1:])
data = [json.loads(subprocess.check_output(["node", "scenes.mjs", l, wear])) for l in "01"]
S, TOP, H = 10, 6, 38
ARROW = [(0, 0), (0, 17), (4, 13), (7, 19), (10, 18), (7, 12), (12, 12)]
def panel(w, f, page):
    im = Image.new("RGB", (w * S, H * S), page); g = ImageDraw.Draw(im)
    ox, oy = round(f["x"]) + 1, round(f["y"]) + TOP
    for x, y, c in f["cells"]:
        X, Y = (x + ox) * S, (y + oy) * S
        g.rectangle((X, Y, X + S - 1, Y + S - 1), fill=c)
    if f["mouse"]:
        mx, my = (f["mouse"][0] + 1) * S, (f["mouse"][1] + TOP) * S
        g.polygon([(mx + a * 1.8, my + b * 1.8) for a, b in ARROW], fill="#000000", outline="#ffffff", width=2)
    return im
for name in data[0]:
    w = data[0][name]["w"]; tall = w > 30
    frames = []
    # The fire is a matter of chance: the two cats' frames may last differently.
    def every(shots):
        return [f for f in shots for _ in range(f["ms"] // 40)]
    ms = []
    was = None
    for a, b in zip(every(data[0][name]["frames"]), every(data[1][name]["frames"])):
        if was and was[0] is a and was[1] is b:
            ms[-1] += 40
            continue
        was = (a, b); ms.append(40)
        im = Image.new("RGB", (w * S, 2 * H * S) if tall else (2 * w * S, H * S))
        im.paste(panel(w, a, "#26262b"), (0, 0)); im.paste(panel(w, b, "#e9e9ee"), (0, H * S) if tall else (w * S, 0))
        frames.append(im)
    colors = {c for f in frames for _, c in f.getcolors(1 << 20)}
    assert len(colors) <= 256
    pal = Image.new("P", (1, 1)); pal.putpalette([v for c in colors for v in c])
    q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
    if not wear: q[0].save(f"{name}.gif", save_all=True, append_images=q[1:], duration=ms, loop=0, optimize=False, disposal=1)
    # A sheet of stills to look over; it stays out of the project.
    step = max(1, len(frames) // 20); pick = frames[::step][:24]; k = 5 if not tall else 6
    tw, th = frames[0].width // 2, frames[0].height // 2
    sheet = Image.new("RGB", (tw * k, th * -(-len(pick) // k)))
    for i, f in enumerate(pick): sheet.paste(f.resize((tw, th)), (i % k * tw, i // k * th))
    sheet.save(tmp / f"{name}.png"); print(tmp / f"{name}.png", len(frames), Path(f"{name}.gif").stat().st_size // 1024, "KB")
