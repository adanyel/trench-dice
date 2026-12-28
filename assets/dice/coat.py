"""What runs down the dice with a dripping effect: blood, poison and molten metal one under the other.
Seven columns: the faces from 1 to 6, open around the dots, and one for a six with a picture and for a blank face.
usage: coat.py RENDERS APP, after faces.py has made gore-coat.png and poison-coat.png."""
import sys

import numpy as np
from PIL import Image

RENDERS, APP = sys.argv[1:3]
W = 200
DOTS = [[(50, 50)], [(28, 28), (72, 72)], [(26, 26), (50, 50), (74, 74)], [(28, 28), (72, 28), (28, 72), (72, 72)],
        [(27, 27), (73, 27), (50, 50), (27, 73), (73, 73)], [(28, 25), (72, 25), (28, 50), (72, 50), (28, 75), (72, 75)]]
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def load(name):
    sheet = Image.open(f'{RENDERS}/{name}-coat.png').convert('RGBA')
    h = sheet.height
    return [np.asarray(sheet.crop((i * h, 0, i * h + h, h)).resize((W, W), Image.LANCZOS)).astype(float) / 255 for i in range(sheet.width // h)]


def molten(tile):
    light = tile[..., :3].max(-1)
    low, high = np.percentile(light[tile[..., 3] > .5], [8, 96])
    heat = np.clip((light - low) / (high - low), 0, 1)
    stops = np.array([(.30, .03, .01), (.78, .17, .02), (1, .52, .08), (1, .86, .42)])  # cooling at the edges
    return np.dstack([np.interp(heat ** .8, [0, .4, .75, 1], stops[:, c]) for c in range(3)] + [tile[..., 3]])


y, x = np.mgrid[0:W, 0:W] / W * 105 - 2.5  # the picture goes a little beyond the face
blood, poison = load('gore'), load('poison')
rows = []
for tiles in (blood, poison, [molten(t) for t in blood]):
    row = []
    for i in range(7):
        t = tiles[i % len(tiles)].copy()
        if i < 6: far = np.min([np.hypot(x - cx, y - cy) for cx, cy in DOTS[i]], 0); t[..., 3] *= step(9, 12.5, far)
        else: t[..., 3] *= .08 + .92 * step(24, 38, np.hypot(x - 50, y - 50))
        row.append(t)
    rows.append(np.concatenate(row, 1))
sheet = Image.fromarray((np.clip(np.concatenate(rows), 0, 1) * 255).round().astype('uint8'))
sheet.save(f'{APP}/pieces/coat.webp', quality=82, method=6)
