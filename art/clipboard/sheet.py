"""sprites.png: every look of what the cat holds, on both cats."""
import json, subprocess
from PIL import Image, ImageDraw, ImageFont
data = json.loads(subprocess.check_output(["node", "sheet.mjs"]))
S, W, H, GAP, HEAD = 7, 22, 22, 12, 28
font = lambda n: ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", n)
cw = 2 * W * S
im = Image.new("RGB", (4 * (cw + GAP) + GAP, len(data) * (H * S + HEAD + 40) + GAP), "#ffffff"); g = ImageDraw.Draw(im)
for r, row in enumerate(data):
    y = GAP + r * (H * S + HEAD + 40)
    g.text((GAP, y), row["title"], fill="#171717", font=font(20))
    for i, item in enumerate(row["list"]):
        x = GAP + i * (cw + GAP)
        g.text((x, y + 28), f"{i + 1}. {item['title']}", fill="#666666", font=font(15))
        for k, page in enumerate(["dark", "light"]):
            px, py = x + k * W * S, y + 50
            g.rectangle((px, py, px + W * S - 1, py + H * S - 1), fill=["#26262b", "#e9e9ee"][k])
            for cx, cy, c in item[page]:
                if cy >= 9: g.rectangle((px + cx * S, py + (cy - 9) * S, px + cx * S + S - 1, py + (cy - 9) * S + S - 1), fill=c)
im.save("sprites.png"); print(im.size)
