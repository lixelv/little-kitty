"""The app's icon and the menu bar's, from the cat's own drawing: python3 art/icons.py, then npx tauri icon art/icon.png"""
import json, os, subprocess
from pathlib import Path
from PIL import Image, ImageDraw
here = Path(__file__).parent
env = {"TS_LIB": str(here.parent / "node_modules/typescript"), **os.environ}
shot = json.loads(subprocess.check_output(["node", "frames.mjs", "../src/cat/cat-art.ts", "0", "none/sit"], cwd=here, env=env))
cells = {(x // 2, y // 2): c for x, y, c in shot["scenes"]["none/sit"][5][1]}

# The cat without its keyboard on a yellow tile, in Apple's proportions: 824 of 1024, corners of 185.
CELL = 34
icon = Image.new("RGBA", (1024, 1024))
draw = ImageDraw.Draw(icon)
draw.rounded_rectangle((100, 100, 923, 923), 185, fill="#f5d90a")
body = {(x, y): c for (x, y), c in cells.items() if y < 26}
left = (1024 - (max(x for x, _ in body) + min(x for x, _ in body) + 1) * CELL) // 2
top = (1024 - (max(y for _, y in body) + min(y for _, y in body) + 1) * CELL) // 2
for (x, y), c in body.items():
    draw.rectangle((left + x * CELL, top + y * CELL, left + (x + 1) * CELL - 1, top + (y + 1) * CELL - 1), fill=c)
icon.save(here / "icon.png")

# The head alone, black on nothing, the eyes cut out: macOS paints it itself. 22 points at 2x.
tray = Image.new("RGBA", (44, 44))
draw = ImageDraw.Draw(tray)
for (x, y), c in cells.items():
    if 10 <= y < 18 and 2 <= x < 15 and c not in ("#f5d90a", "#8f8f8f", "#666666"):
        draw.rectangle((2 + (x - 2) * 3, 10 + (y - 10) * 3, 4 + (x - 2) * 3, 12 + (y - 10) * 3), fill="black")
tray.save(here.parent / "src-tauri/icons/tray.png")
