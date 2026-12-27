"""The blade cut across a die that doesn't count: three of them, side by side, lit from the top left like the dice.
usage: cut.py OUT.webp"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

SIDE, FINE = 240, 3
N = SIDE * FINE


def noise(rng, points, size):  # a line of uneven values, about -1 to 1
    return nd.zoom(rng.standard_normal(points + 3), size / points, order=3)[:size] / 1.4


def cut(seed):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N] / N * 100
    # along the cut from bottom left to top right, and across it: positive on the lower right
    t = np.clip(((x - 11) + (89 - y)) / 156, 0, 1)
    side = ((x - 11) - (89 - y)) / np.sqrt(2)
    at = (t * (N - 1)).astype(int)
    inside = ((x - 11) + (89 - y) > 0) & ((x - 11) + (89 - y) < 156)
    run = np.linspace(0, 1, N)
    bow = rng.uniform(-1, 1) * 2.2 * np.sin(run * np.pi) + .35 * noise(rng, 9, N)
    body = np.clip(run / .3, 0, 1) ** .7 * np.clip((1 - run) / .62, 0, 1) ** .8  # it bites near the start and trails off
    chips = lambda: np.clip(noise(rng, 26, N) - .35, 0, 2) * 1.7 + .34 * noise(rng, 70, N) + .2 * noise(rng, 170, N)
    left, right = body * (3.3 + chips()), body * (4.0 + chips())
    s = side - bow[at]
    width = np.where(s < 0, left[at], right[at])
    part = np.where(inside & (width > .12), np.abs(s) / np.maximum(width, .12), 9)
    grain = nd.gaussian_filter(rng.standard_normal((N, N)), 2.2); grain /= grain.std()
    streak = nd.gaussian_filter1d(rng.standard_normal(N), 2)[np.clip(((s + 12) / 24 * 260).astype(int), 0, N - 1)]
    # the groove: the near wall in shadow, the far one catches the light, black at the bottom
    far = np.clip(s / np.maximum(width, .12), 0, 1)
    shade = np.where(s < 0, .03, .05 + .8 * far ** 1.6) * (1 + .16 * grain + .25 * streak / 2)
    colour = np.clip(shade, 0, 1)[..., None] * np.array((1, .86, .70))
    cover = np.clip((1.06 - part) / .12, 0, 1)
    # the broken edge: raw material, bright on the side that faces the light, thin and dim on the other
    raw = np.minimum(1, np.where(s > 0, 1.35, .6) * np.clip(1 - np.abs(part - 1.1) / np.where(s > 0, .42, .2), 0, 1) * np.clip(.75 + .4 * grain, .1, 1) * np.clip(body[at] * 2.4, 0, 1))
    # its shadow on the face, on the near side
    dark = np.where(s < 0, .5, .22) * np.exp(-np.clip(part - 1, 0, 9) * 1.5) * (part < 8)
    layers = [(np.zeros(3), dark), (colour, cover), (np.array((1, .92, .78)), raw)]
    rgb, a = np.zeros((N, N, 3)), np.zeros((N, N))
    for c, k in layers:
        a2 = k + a * (1 - k)
        rgb = (c * k[..., None] + rgb * (a * (1 - k))[..., None]) / np.maximum(a2, 1e-4)[..., None]
        a = a2
    image = Image.fromarray((np.clip(np.dstack([rgb * a[..., None], a]), 0, 1) * 255).astype('uint8'))
    small = np.asarray(image.resize((SIDE, SIDE), Image.LANCZOS)).astype(float) / 255
    return np.dstack([small[..., :3] / np.maximum(small[..., 3:], 1e-3), small[..., 3]])


sheet = np.hstack([cut(seed) for seed in (3, 8, 21)])
Image.fromarray((np.clip(sheet, 0, 1) * 255).round().astype('uint8')).save(sys.argv[1], quality=88, method=6)
