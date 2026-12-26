"""One small picture with all the dice, for the list in Style: opening every sheet at once is too much for a phone.
usage: samples.py APP_DIR, after pack.py and contrast.py. One row for each dice, in the order of DICE in looks.js: the five, then a blank face."""
import re, sys
from PIL import Image

APP, W, SMALL = sys.argv[1], 220, 156
listed = re.search(r'export const DICE = \[(.*?)\n\];', open(f'{APP}/js/looks.js').read(), re.S)[1]
skins = [i for i in re.findall(r"id: '(\w+)'", listed) if i not in ('bone', 'blood', 'plain')]
out = Image.new('RGBA', (2 * SMALL, len(skins) * SMALL))
for y, skin in enumerate(skins):
    sheet = Image.open(f'{APP}/pieces/dice/{skin}.webp').convert('RGBA')
    for x, cell in enumerate((4, 21)):
        a, b = cell % 5 * W, cell // 5 * W
        out.paste(sheet.crop((a, b, a + W, b + W)).resize((SMALL, SMALL), Image.LANCZOS), (x * SMALL, y * SMALL))
out.save(f'{APP}/pieces/dice/samples.webp', quality=82, method=6)
print(len(skins), out.size)
