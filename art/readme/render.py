"""The GIFs of README.md: cd art/readme && python3 render.py [scene…]"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

# A cell in pixels, and in points in the README. Twice that is twice the bytes and looks the same on a sharp screen.
S = 8
# The pointer's own cell is a quarter of that.
P = S // 4
ARROW = ["x", "xx", "xox", "xoox", "xooox", "xoooox", "xooooox", "xoooooox", "xooooooox", "xoooooooox", "xoooooxxxxx", "xooxoox", "xox.xoox", "xx..xoox", "x....xoox", ".....xoox", "......xx"]
INK = {"x": "#ffffff", "o": "#000000"}

data = json.loads(subprocess.check_output(["node", "scenes.mjs", *sys.argv[1:]]))
for name, scene in data.items():
    w, h = scene["w"], scene["h"]
    # Index 0 is transparent, and also stands for "as in the frame before".
    colors = list(dict.fromkeys([*scene["colors"].values(), *INK.values()]))
    index = {c: i + 1 for i, c in enumerate(colors)}
    assert len(colors) < 256, len(colors)
    letters = {ord(k): index[v] for k, v in scene["colors"].items()} | {ord("."): 0}
    pal = [0, 0, 0] + [int(c[i:i + 2], 16) for c in colors for i in (1, 3, 5)]

    def full(f):
        im = Image.new("P", (w, h)); im.putdata([letters[ord(c)] for c in f["cells"]])
        im = im.resize((w * S, h * S), Image.Resampling.NEAREST)
        for mx, my in f["mouse"]:
            for r, line in enumerate(ARROW):
                for q, c in enumerate(line):
                    if c != ".":
                        x, y = round(mx * S) + q * P, round(my * S) + r * P
                        im.paste(index[INK[c]], (x, y, x + P, y + P))
        return im

    frames = [full(f) for f in scene["frames"]]
    ms = [f["ms"] for f in scene["frames"]]
    for im in frames: im.putpalette(pal)
    out = Path(f"{name}.gif")
    # Every frame lies on the one before and has only what is new in it.
    steps = frames[:1]
    for was, now in zip(frames, frames[1:]):
        a, b = np.asarray(was), np.asarray(now)
        assert ((a == 0) == (b == 0)).all(), "a frame cannot make a cell transparent again"
        step = Image.fromarray(np.where(a == b, 0, b).astype("uint8")); step.putpalette(pal)
        steps.append(step)
    steps[0].save(out, save_all=True, append_images=steps[1:], duration=ms, loop=0, transparency=0, disposal=1, optimize=False)
    print(name, frames[0].size, len(steps), "frames", sum(ms) / 1000, "s", out.stat().st_size // 1024, "KB")
