"""The sheets to choose from, twenty on each: cd art/new-accessories && python3 render.py"""
import json, subprocess
from PIL import Image, ImageDraw, ImageFont
everything = json.loads(subprocess.check_output(["node", "draft.mjs"]))
S, W, H, PER = 7, 23, 31, 5
CW, CH, GAP = W * 2 * S, H * S + 40, 14
font = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", 20)
for page_no in (1, 2, 3):
    data = everything[(page_no - 1) * 20:page_no * 20]
    rows = -(-len(data) // PER)
    sheet = Image.new("RGB", (PER * (CW + GAP) + GAP, rows * (CH + GAP) + GAP), "#ffffff")
    g = ImageDraw.Draw(sheet)
    for i, d in enumerate(data):
        X, Y = GAP + i % PER * (CW + GAP), GAP + i // PER * (CH + GAP)
        g.text((X, Y + 4), f"{d['n']}. {d['name']}", fill="#171717", font=font)
        for k, (cells, page) in enumerate([(d["dark"], "#26262b"), (d["light"], "#e9e9ee")]):
            ox, oy = X + k * W * S, Y + 40
            g.rectangle((ox, oy, ox + W * S - 1, oy + H * S - 1), fill=page)
            for x, y, c in cells:
                px, py = ox + x * S + S // 2, oy + y * S
                g.rectangle((px, py, px + S - 1, py + S - 1), fill=c)
    sheet.save(f"accessories-{page_no}.png"); print(page_no, sheet.size)
