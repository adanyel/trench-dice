"""Makes the dots of some dice stand out more from the face, for when the dice are small. usage: contrast.py APP_DIR
Run once, right after pack.py: on pictures already treated it would go too far."""
import sys
import numpy as np
from PIL import Image

W = 220
PLACES = {1: [(50, 50)], 2: [(28, 28), (72, 72)], 3: [(26, 26), (50, 50), (74, 74)], 4: [(28, 28), (72, 28), (28, 72), (72, 72)],
          5: [(27, 27), (73, 27), (50, 50), (27, 73), (73, 73)], 6: [(28, 25), (72, 25), (28, 50), (72, 50), (28, 75), (72, 75)]}
# radius of a dot, its light, the light of the face around it, how much of the size of the tile the face takes
SKINS = {'trench': (22, 1.75, .55, .95), 'serpent': (21, 1.45, .6, .95), 'obsidian': (21, 1.5, .5, .95),
         'relic': (21, .62, 1.22, .95), 'thorns': (17, .4, 1.25, .87), 'flesh': (19, .3, 1.4, .95)}
y, x = np.mgrid[0:W, 0:W]


def centre(grey, cx, cy, r):
    """The dots are not exactly where the plan puts them: the place nearby where the disc differs most from its rim."""
    best = max((abs(grey[(d := np.hypot(x - cx - i, y - cy - j)) < r * .8].mean() - grey[(d > r * 1.15) & (d < r * 1.5)].mean()), i, j)
               for i in range(-9, 10, 3) for j in range(-9, 10, 3))
    return cx + best[1], cy + best[2]


def measured(lum, spots, r):
    a, b = zip(*((np.median(lum[(d := np.hypot(x - cx, y - cy)) < r * .75]), np.median(lum[(d > r * 1.2) & (d < r * 1.6)])) for cx, cy in spots))
    a, b = np.mean(a), np.mean(b)
    return (max(a, b) + .05) / (min(a, b) + .05)


light = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
dark = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
WEIGHTS = np.array([.2126, .7152, .0722])
if __name__ == '__main__':
    for skin, (r, dot, face, size) in SKINS.items():
        path = f'{sys.argv[1]}/pieces/dice/{skin}.webp'
        sheet = np.asarray(Image.open(path).convert('RGBA')) / 255.
        sheet = sheet.copy(); seen = []
        for value, places in PLACES.items():
            row, col = divmod(value - 1, 5); part = np.s_[row * W:(row + 1) * W, col * W:(col + 1) * W, :3]
            c = light(sheet[part]); grey = c @ WEIGHTS
            red = c[..., 0] - c[..., 1]
            spots = [centre(red if skin in ('relic', 'obsidian') else grey, W * (.5 + (px / 100 - .5) * size), W * (.5 + (py / 100 - .5) * size), r) for px, py in places]
            gain, inside = np.ones((W, W)), np.zeros((W, W))
            for cx, cy in spots:
                d = np.hypot(x - cx, y - cy)
                gain *= 1 + (face - 1) * np.clip((r * 2.1 - d) / (r * .7), 0, 1)
                inside = np.maximum(inside, np.clip((r * 1.06 - d) / 4, 0, 1))
            new = c * (gain * (1 - inside) + dot * inside)[..., None]
            if dot > 1: new = np.where(new > .7, .7 + .3 * np.tanh((new - .7) / .3), new)  # no burnt spots
            seen.append((measured(grey, spots, r), measured(np.clip(new, 0, 1) @ WEIGHTS, spots, r)))
            sheet[part] = np.clip(dark(new), 0, 1)
        print(skin, 'before %.1f after %.1f' % tuple(np.mean(seen, 0)))
        Image.fromarray((sheet * 255).round().astype('uint8')).save(path, quality=88, method=6)
