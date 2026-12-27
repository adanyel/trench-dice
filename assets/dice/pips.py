# The symbols that take the place of the dots, from the pictures for the six that pack.py makes. They are a third as
# large, so they lose the empty space around and get stronger lines: bone as a woodcut, the others worked in old brass,
# in worn bone, or cut into the face and burnt black.
#   python pips.py ../../app/pieces/carved
# Needs numpy, scipy and Pillow.

import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

BONE = {'skulls': 'skull', 'goats': 'goat'}
FLAT = {'crosses': 'cross', 'inverts': 'invert', 'grails': 'grail', 'shields': 'antioch', 'hearts': 'pilgrims', 'crescents': 'sultan',
        'horns': 'legion', 'flies': 'fly', 'serpents': 'serpent', 'pentagrams': 'pentagram'}
THICK = {'inverts': 5, 'flies': 4, 'serpents': 4, 'shields': 5, 'crescents': 4, 'hearts': 4, 'pentagrams': 9}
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


def cloud(seed, size):  # uneven values between 0 and 1
    rng = np.random.default_rng(seed)
    total = sum(nd.zoom(rng.standard_normal((n + 3, n + 3)), BIG / n, order=3)[:BIG, :BIG] / 1.7 ** k for k, n in enumerate((size, size * 2, size * 4, size * 8)))
    return ramp(total, *np.percentile(total, [4, 96]))


def worked(alpha, ink, seed):
    """A shape in relief, or cut in when dark, lit from the top left: colour and cover."""
    solid = alpha > .5
    deep = nd.distance_transform_edt(solid)
    stains, grain = cloud(seed, 5), cloud(seed + 50, 34)
    bevel = 26
    height = bevel * np.sqrt(np.clip(1 - (1 - np.clip(deep / bevel, 0, 1)) ** 2, 0, 1)) + 2.2 * grain + 9 * stains
    gy, gx = np.gradient(nd.gaussian_filter(height, 2.2))
    lean = -(gx + gy) / np.sqrt(1 + gx ** 2 + gy ** 2) / 1.42  # 1 where it faces away from the light
    if ink == 'dark':
        near = np.exp(-deep / 9)
        light = np.clip(.10 + .20 * grain * stains + .30 * np.clip(-lean, 0, 1) * near, 0, 1)[..., None]  # the far wall of the cut catches the light
        lip = np.clip(np.roll(alpha, (9, 9), (0, 1)) - alpha, 0, 1) * .5  # and so does the edge beyond it
        colour = np.array((.62, .42, .30)) * light * (1 - lip[..., None]) + np.array((1, .9, .74)) * lip[..., None]
        return colour, np.maximum(alpha, lip)
    face = np.clip(.86 - .62 * lean, .18, 1.3) * (.76 + .28 * grain)  # -lean: towards the light
    worn = ramp(stains, .22, .62)
    if ink == 'gold': low, high, hot = (.42, .20, .05), (1.08, .74, .30), (1, .93, .66)
    else: low, high, hot = (.56, .47, .35), (1.06, 1.01, .90), (1, 1, .97)
    colour = (np.array(low) * (1 - worn[..., None]) + np.array(high) * worn[..., None]) * .35 + np.array(high) * .65
    colour = colour * face[..., None]
    shine = (np.clip(-lean - .45, 0, 1) * 1.5)[..., None]
    colour = colour * (1 - shine) + np.array(hot) * shine
    under = nd.gaussian_filter(np.roll(alpha, (8, 8), (0, 1)), 6) * .85  # the shadow it throws on the face
    cover = 1 - (1 - alpha) * (1 - under)
    return colour * (alpha / np.maximum(cover, 1e-3))[..., None] + np.array(INKS['dark']) * .4 * (1 - alpha / np.maximum(cover, 1e-3))[..., None], cover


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
            out = np.dstack(worked(alpha, ink, len(name) * 7))
        else:  # lit bone in the light ink, hollows and outline in the dark one
            around = np.maximum(shape, grown(shape, 7))
            bright = INKS['pale' if ink == 'dark' else ink]
            out = np.dstack([d + (b - d) * lit * (.92 if ink == 'dark' else 1) for d, b in zip(INKS['dark'], bright)] + [around])
            wear = (.66 + .2 * cloud(len(name) * 7, 5) + .24 * cloud(len(name) * 7 + 50, 34))[..., None]
            out[..., :3] = out[..., :3] * wear * (1.04 if ink != 'gold' else np.array((1, .96, .86)))
        Image.fromarray((np.clip(out, 0, 1) * 255).round().astype('uint8')).resize((SIDE, SIDE), Image.LANCZOS).save(f'{folder}/{ink}-{name}.webp', quality=86, method=6)
