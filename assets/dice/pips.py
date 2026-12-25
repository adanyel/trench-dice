# The symbols that take the place of the dots, from the pictures for the six that pack.py makes. They are a third as
# large, so they lose the empty space around and get stronger lines: bone as a woodcut, the others in flat ink.
#   python pips.py ../../app/pieces/carved
# Needs numpy and Pillow.

import sys

import numpy as np
from PIL import Image, ImageFilter

BONE = {'skulls': 'skull', 'goats': 'goat'}
FLAT = {'crosses': 'cross', 'inverts': 'invert', 'grails': 'grail', 'shields': 'antioch', 'hearts': 'pilgrims', 'crescents': 'sultan',
        'horns': 'legion', 'flies': 'fly', 'serpents': 'serpent'}
THICK = {'inverts': 5, 'flies': 4, 'serpents': 4, 'shields': 5, 'crescents': 4, 'hearts': 4}
INKS = {'dark': (.075, .045, .035), 'gold': (1, .7, .28), 'pale': (.96, .93, .85)}
SIDE, EDGE, BIG = 132, 5, 528
folder = sys.argv[1]


def grey(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))


def soft(a, r):
    return np.asarray(grey(a).filter(ImageFilter.GaussianBlur(r))) / 255


def grown(a, r):  # thicker by r, with round corners
    return np.clip((soft(a, r) - .16) * 4, 0, 1)


def ramp(a, low, high):
    a = np.clip((a - low) / (high - low), 0, 1)
    return a * a * (3 - 2 * a)


for name, six in {**BONE, **FLAT}.items():
    a = np.asarray(Image.open(f'{folder}/pale-{six}.webp').convert('RGBA')).astype(float) / 255
    rows, columns = np.where(a[..., 3] > .3)
    top, bottom, left, right = rows.min(), rows.max() + 1, columns.min(), columns.max() + 1
    half = max(bottom - top, right - left) / 2 * SIDE / (SIDE - 2 * EDGE)
    y, x = (top + bottom) / 2, (left + right) / 2
    large = lambda c: np.asarray(Image.fromarray(c.astype('f')).resize((BIG, BIG), Image.LANCZOS, (x - half, y - half, x + half, y + half)))
    solid = np.clip(large(a[..., 3]), 0, 1)
    light = np.clip(large(a[..., :3].mean(-1) * a[..., 3]) / np.maximum(solid, .05), 0, 1)
    shape = ramp(solid, .3, .7)
    if name in BONE:
        inside = solid > .8
        low, high = np.percentile(light[inside], [12, 80])
        lit = ramp(soft(light, 2), low + .12 * (high - low), low + .72 * (high - low)) * shape
    for ink, colour in INKS.items():
        if name in FLAT:
            alpha = np.maximum(shape, grown(shape, THICK.get(name, 7)))
            out = np.dstack([np.full_like(alpha, c) for c in colour] + [alpha])
        else:  # lit bone in the light ink, hollows and outline in the dark one
            around = np.maximum(shape, grown(shape, 7))
            bright = INKS['pale' if ink == 'dark' else ink]
            out = np.dstack([d + (b - d) * lit * (.92 if ink == 'dark' else 1) for d, b in zip(INKS['dark'], bright)] + [around])
        Image.fromarray((np.clip(out, 0, 1) * 255).round().astype('uint8')).resize((SIDE, SIDE), Image.LANCZOS).save(f'{folder}/{ink}-{name}.webp', quality=86, method=6)
