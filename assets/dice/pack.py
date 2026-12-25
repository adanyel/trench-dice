# Packs the renders of faces.py into the small pictures the app loads. usage: pack.py RENDERS APP
#   pieces/dice/SKIN.webp     4 x 4 faces: 1 to 6, the nine pictures for the six, a blank one
#   pieces/embers/SIZE.webp   light leaking out of the nine pictures: two lights that take turns, then the eyes
#   pieces/carved/INK-SIX     the pictures alone, for dice that are drawn in CSS
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

R, APP = sys.argv[1] + '/', sys.argv[2] + '/'
W = 220
SIX = 'skull goat nails pentagram sigil cross invert keys grail'.split()
HOLY = {'nails', 'cross', 'keys', 'grail'}
SKINS = 'flesh bone iron brass obsidian marble plague lapis ember'.split()
SIZE = {'iron': .74, 'brass': .74, 'lapis': .74, 'flesh': .8}  # how much of the face a picture takes; the others .86
for d in ('dice', 'embers'): os.makedirs(APP + 'pieces/' + d, exist_ok=True)

load = lambda n: np.asarray(Image.open(R + n).convert('RGBA')) / 255.
tile = lambda m, i: m[:, i * W:(i + 1) * W]
def save(a, name, **k): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(APP + name, method=6, **k)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def body(size, sym):
    """The skull or goat of a picture, and its eyes."""
    c = ((np.arange(W) + .5) / W * 2 - 1) * 1.05 / size
    U, V = np.meshgrid(c, -c)
    if sym not in ('skull', 'nails', 'goat', 'sigil'): return 0 * U, 0 * U
    x, y, head = {'skull': (U / 1.9, V / 1.9 + .5, 'skull'), 'nails': (U / 1.2, (V + .09) / 1.2 + .5, 'skull'),
                  'goat': (U / .93, V / .93 + .08, 'goat'), 'sigil': (U / .62, V / .62 + .08, 'goat')}[sym]
    hit = np.load(R + head + '.npz')['hit'] * 1.
    n = len(hit) - 1
    q = ((x + .54) / 1.08, (y + .04) / 1.08) if head == 'skull' else ((x + 1.08) / 2.16, (y + 1) / 2.16)
    ex, ey, er = (.14, .555, .03) if head == 'skull' else (.225, .03, .055)
    eyes = np.exp(-((np.abs(x) - ex) ** 2 + (y - ey) ** 2) / er ** 2) * np.where(x < 0, 1, .55)
    return nd.map_coordinates(hit, [q[1] * n, q[0] * n], order=1, cval=0), eyes


def cut(skin, sym):
    """What is cut around the body: lines, crosses, nails."""
    B, _ = body(SIZE.get(skin, .86), sym)
    m = tile(load(f'f-{skin}-mask.webp')[..., 3], SIX.index(sym))
    return m * (1 - np.clip(nd.gaussian_filter(nd.maximum_filter(B, 7), 1), 0, 1)) if B.any() else m


def noise(r, sx, sy):
    t = 0
    for o in range(4):
        g = nd.gaussian_filter(r.standard_normal((W, W)), (sy / 2 ** o, sx / 2 ** o)); t = t + g / g.std() / 1.7 ** o
    return np.clip(t / 3.2 + .5, 0, 1)


def ember(u, seed, holy):
    """Light that leaks out of the cut: here and there, more upwards, never an even outline."""
    r = np.random.default_rng(seed)
    N, M, F = noise(r, 26, 30), noise(r, 7, 13), noise(r, 3, 4)
    s = u > .5
    near = nd.binary_dilation(s, iterations=12); P = step(np.quantile(N[near], .3), np.quantile(N[near], .85), N)
    d, (iy, _) = nd.distance_transform_edt(~s, return_indices=True)
    up = np.clip((iy - np.mgrid[0:W, 0:W][0]) / np.maximum(d, 1), -1, 1)
    glow = np.exp(-d / (2 + (7 + 12 * M) * (.12 + .88 * P) * (.75 + .5 * up))) * (.16 + .84 * P) * (.62 + .6 * M) * (d > 0) * .95
    e = np.where(s, 1 - nd.distance_transform_edt(s), d)
    edge = np.exp(-((e - .8) / 1.15) ** 2) * (.1 + .9 * step(.35, .7, .55 * N + .45 * F))
    c = np.abs((np.arange(W) + .5) / W * 2 - 1) * 1.05
    inside = step(.98, .9, np.maximum(c[:, None], c[None]))  # stays on the face
    glow, edge = np.clip(glow, 0, 1) * inside, np.clip(edge, 0, 1) * inside
    low, high = [np.array(x) / 255 for x in (((217, 154, 48), (247, 220, 151)) if holy else ((236, 51, 10), (255, 148, 64)))]
    a = 1 - (1 - glow) * (1 - edge)
    rgb = (low * (glow * (1 - edge))[..., None] + high * edge[..., None]) / np.maximum(a, 1e-4)[..., None]
    return np.dstack([rgb, a])


for name, skin in (('wide', 'bone'), ('plate', 'iron'), ('flesh', 'flesh')):
    rows = [[], [], []]
    for i, sym in enumerate(SIX):
        B, eyes = body(SIZE.get(skin, .86), sym); u = np.maximum(B, cut(skin, sym)); holy = sym in HOLY
        rows[0].append(ember(u, i * 7 + 1, holy)); rows[1].append(ember(u, i * 7 + 4, holy))
        rows[2].append(np.dstack([np.full((W, W, 3), np.array((232, 192, 106) if holy else (240, 78, 18)) / 255), eyes]))
    save(np.concatenate([np.concatenate(r, 1) for r in rows]), f'pieces/embers/{name}.webp', quality=62, alpha_quality=80)

for skin in SKINS + ['deadly']:
    of = 'iron' if skin == 'deadly' else skin
    m = np.concatenate([load(f'f-{of}.png'), load(f'b-{of}.png')], 1)
    if skin == 'flesh':
        g = m[..., :3].mean(-1, keepdims=True); m = np.dstack([np.clip(((g + (m[..., :3] - g) * 1.15) * .92 - .3) * 1.12 + .29, 0, 1), m[..., 3]])
    if skin == 'deadly':
        g = m[..., :3].mean(-1, keepdims=True); m = np.dstack([np.clip(g ** 1.55 * 1.25 * np.array([.84, .97, .98]), 0, 1), m[..., 3]])
    out = []
    for i in range(16):
        t = tile(m, i).copy()
        if 6 <= i < 15:  # the cut stays black next to its light
            B, _ = body(SIZE.get(of, .86), SIX[i - 6]); k = (cut(of, SIX[i - 6]) * .9)[..., None]
            c = t[..., :3] * (1 - k) + np.array([.02, .008, .008]) * k
            t[..., :3] = c * (1 - B[..., None]) + ((c - .4) * 1.15 + .38) * B[..., None]
        elif skin != 'flesh': t[..., :3] *= .88  # so that a six stands out
        t[..., :3] = 1 - (1 - np.clip(t[..., :3], 0, 1)) ** (1.45 if skin == 'flesh' else 1.25)  # the scenes are dark
        out.append(t)
    save(np.concatenate([np.concatenate(out[r * 4:r * 4 + 4], 1) for r in range(4)]), f'pieces/dice/{skin}.webp', quality=82)

for ink, skin in (('gold', 'lapis'), ('pale', 'iron'), ('dark', 'bone')):
    m = load(f'f-{skin}.png')
    for i, sym in enumerate(SIX):
        t = tile(m, i + 6)[..., :3]; B, _ = body(SIZE.get(skin, .86), sym)
        if ink == 'dark': t = (np.clip(t.mean(-1, keepdims=True) * 1.5 - .3, 0, 1) ** 1.2 * .8) * np.array([1, .9, .8])
        t = np.dstack([t, np.maximum(B, cut(skin, sym))]); half = W * SIZE.get(skin, .86) / .86 / 2; mid = W / 2
        Image.fromarray((np.clip(t, 0, 1) * 255).astype('uint8')).resize((240, 240), Image.LANCZOS, (mid - half, mid - half, mid + half, mid + half)).save(APP + f'pieces/carved/{ink}-{sym}.webp', quality=80, method=6)

# The icon: a skull half altar, half hell, parted by a burning crack.
def bloom(a, t, s):
    im = Image.fromarray((np.clip((a - t) * 1.6, 0, 1) * 255).astype('uint8'))
    g = sum(np.asarray(im.filter(ImageFilter.GaussianBlur(r))) / 255. for r in (6, 18, 44))
    return 1 - (1 - a) * (1 - np.clip(g * s * .55, 0, 1))
y, x = np.mgrid[0:512, 0:512] / 511 * 2 - 1
heaven, hell = [load(f'ic-{k}-skull.png')[..., :3] for k in ('marble', 'ember')]
heaven = heaven * np.array([1.08, .98, .78]); hell = bloom(hell, .4, .9)
r = np.random.default_rng(4); yy = np.linspace(-1, 1, 512)
crack = sum(A * np.interp(yy, np.linspace(-1, 1, k), r.uniform(-1, 1, k)) for A, k in ((.11, 9), (.05, 23), (.018, 70)))
d = x - (crack[:, None] - .16 * y); k = np.clip(d * 90 + .5, 0, 1)[..., None]
edge, halo = np.exp(-(d / .016) ** 2)[..., None], np.exp(-(d / .11) ** 2)[..., None]
c = heaven * (1 - k) + hell * k; c = c * (1 - edge * .2) + edge * np.array([1, .62, .2]); c = 1 - (1 - c) * (1 - halo * np.array([.42, .13, .03]))
c = np.clip(c * np.clip(1.12 - .62 * (x ** 2 + y ** 2) ** 1.1 * .75, .12, 1)[..., None], 0, 1)
icon = Image.fromarray((c * 255).astype('uint8'))
for n in (180, 192, 512): icon.resize((n, n), Image.LANCZOS).save(APP + f'icons/icon-{n}.png', optimize=True)
