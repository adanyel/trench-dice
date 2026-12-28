# Packs the renders of faces.py into the small pictures the app loads. usage: pack.py RENDERS APP [SKIN ...]
# With names, only the faces of those dice.
#   pieces/dice/SKIN.webp     5 x 5 faces: 1 to 6, the pictures for the six, a blank one
#   pieces/embers/SIZE.webp   light leaking out of those pictures: two lights that take turns, then the eyes
#   pieces/carved/INK-SIX     the pictures alone, for dice that are drawn in CSS
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

R, APP = sys.argv[1] + '/', sys.argv[2] + '/'
W = 220
SIX = 'skull goat nails pentagram sigil cross invert keys grail antioch pilgrims sultan legion fly serpent'.split()
HOLY = {'nails', 'cross', 'keys', 'grail', 'antioch', 'pilgrims', 'sultan'}
SKINS = 'flesh bone iron brass obsidian marble plague lapis ember trench relic sultan serpent spikes thorns fangs gore hide altar brimstone poison fire'.split()
ONLY = sys.argv[3:]
DOTS = [[(50, 50)], [(28, 28), (72, 72)], [(26, 26), (50, 50), (74, 74)], [(28, 28), (72, 28), (28, 72), (72, 72)],
        [(27, 27), (73, 27), (50, 50), (27, 73), (73, 73)], [(28, 25), (72, 25), (28, 50), (72, 50), (28, 75), (72, 75)]]
SPIKY = {'spikes', 'thorns', 'fangs'}  # their tiles show a little more, for the spikes
DEMONIC = {'gore', 'hide', 'altar', 'brimstone', 'poison', 'fire'}  # lit from inside
INLAID = DEMONIC | {'trench', 'relic', 'sultan', 'serpent', 'spikes', 'fangs'}  # what is cut in is filled with gold, wax, iron or tooth
WIDE = lambda skin: 1.12 if skin in SPIKY else 1.05
SIZE = {'iron': .74, 'brass': .74, 'lapis': .74, 'flesh': .8, 'spikes': .7, 'thorns': .7, 'fangs': .7}  # how much of the face a picture takes; the others .86
for d in ('dice', 'embers'): os.makedirs(APP + 'pieces/' + d, exist_ok=True)

load = lambda n: np.asarray(Image.open(R + n).convert('RGBA')) / 255.
tile = lambda m, i: m[:, i * W:(i + 1) * W]
def save(a, name, **k): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(APP + name, method=6, **k)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def body(size, sym, wide=1.05):
    """The skull or goat of a picture, and its eyes."""
    c = ((np.arange(W) + .5) / W * 2 - 1) * wide / size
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
    B, _ = body(SIZE.get(skin, .86), sym, WIDE(skin))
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


for name, skin in () if ONLY else (('wide', 'bone'), ('plate', 'iron'), ('flesh', 'flesh'), ('small', 'thorns')):
    rows = [[], [], []]
    for i, sym in enumerate(SIX):
        B, eyes = body(SIZE.get(skin, .86), sym, WIDE(skin)); u = np.maximum(B, cut(skin, sym)); holy = sym in HOLY
        rows[0].append(ember(u, i * 7 + 1, holy)); rows[1].append(ember(u, i * 7 + 4, holy))
        rows[2].append(np.dstack([np.full((W, W, 3), np.array((232, 192, 106) if holy else (240, 78, 18)) / 255), eyes]))
    save(np.concatenate([np.concatenate(r, 1) for r in rows]), f'pieces/embers/{name}.webp', quality=62, alpha_quality=80)

if not ONLY:  # the light of Poison is the same, in green
    save(np.asarray(Image.open(APP + 'pieces/embers/wide.webp').convert('RGBA'))[..., [1, 0, 2, 3]] / 255., 'pieces/embers/venom.webp', quality=62, alpha_quality=80)

for skin in ONLY or SKINS + ['deadly']:
    of = 'iron' if skin == 'deadly' else skin
    m = np.concatenate([load(f'f-{of}.png'), load(f'b-{of}.png')], 1)
    if skin == 'flesh':
        g = m[..., :3].mean(-1, keepdims=True); m = np.dstack([np.clip(((g + (m[..., :3] - g) * 1.15) * .92 - .3) * 1.12 + .29, 0, 1), m[..., 3]])
    if skin == 'deadly':
        g = m[..., :3].mean(-1, keepdims=True); m = np.dstack([np.clip(g ** 1.55 * 1.25 * np.array([.84, .97, .98]), 0, 1), m[..., 3]])
    out = []
    for i in range(7 + len(SIX)):
        t = tile(m, i).copy()
        if 6 <= i < 6 + len(SIX):  # the cut stays black next to its light
            B, _ = body(SIZE.get(of, .86), SIX[i - 6], WIDE(of)); k = (cut(of, SIX[i - 6]) * (0 if skin in INLAID else .9))[..., None]
            c = t[..., :3] * (1 - k) + np.array([.02, .008, .008]) * k
            t[..., :3] = c * (1 - B[..., None]) + ((c - .4) * 1.15 + .38) * B[..., None]
        elif skin != 'flesh': t[..., :3] *= .88  # so that a six stands out
        if skin == 'brimstone' and i < 6:  # its cracks must not be taken for dots
            y, x = np.mgrid[0:W, 0:W] / W * 105 - 2.5
            far = np.min([np.hypot(x - cx, y - cy) for cx, cy in DOTS[i]], 0)
            t[..., :3] *= (1 - .42 * step(11, 14, far))[..., None]
        t[..., :3] = 1 - (1 - np.clip(t[..., :3], 0, 1)) ** (1.45 if skin == 'flesh' else 1.08 if skin in DEMONIC else 1.25)  # the scenes are dark
        out.append(t)
    out += [0 * out[0]] * (25 - len(out))
    save(np.concatenate([np.concatenate(out[r * 5:r * 5 + 5], 1) for r in range(5)]), f"pieces/dice/{'bones' if skin == 'bone' else skin}.webp", quality=82)

if ONLY: sys.exit()
for ink, skin in (('gold', 'lapis'), ('pale', 'iron'), ('dark', 'bone')):
    m = load(f'f-{skin}.png')
    for i, sym in enumerate(SIX):
        t = tile(m, i + 6)[..., :3]; B, _ = body(SIZE.get(skin, .86), sym)
        if ink == 'dark': t = (np.clip(t.mean(-1, keepdims=True) * 1.5 - .3, 0, 1) ** 1.2 * .8) * np.array([1, .9, .8])
        t = np.dstack([t, np.maximum(B, cut(skin, sym))]); half = W * SIZE.get(skin, .86) / .86 / 2; mid = W / 2
        Image.fromarray((np.clip(t, 0, 1) * 255).astype('uint8')).resize((240, 240), Image.LANCZOS, (mid - half, mid - half, mid + half, mid + half)).save(APP + f'pieces/carved/{ink}-{sym}.webp', quality=80, method=6)

if not os.path.exists(R + 'ic-ember-die-where.png'): sys.exit()  # only the dice were rendered
# The icon: a die half altar, half hell, parted by a burning crack that runs over the skull and across the top.
def bloom(a, t, s):
    im = Image.fromarray((np.clip((a - t) * 1.6, 0, 1) * 255).astype('uint8'))
    g = sum(np.asarray(im.filter(ImageFilter.GaussianBlur(r))) / 255. for r in (6, 18, 44))
    return 1 - (1 - a) * (1 - np.clip(g * s * .55, 0, 1))


import bpy  # reads the 16 bits of the picture that says where each pixel is
def exact(name):
    im = bpy.data.images.load(R + name); im.colorspace_settings.name = 'Non-Color'
    return np.array(im.pixels[:]).reshape(im.size[1], im.size[0], 4)[::-1]


heaven, hell = load('ic-marble-die.png'), load('ic-ember-die.png')
n = len(heaven); y, x = np.mgrid[0:n, 0:n] / (n - 1) * 2 - 1
at = exact('ic-ember-die-where.png'); near = nd.distance_transform_edt(at[..., 3] < .99, return_distances=False, return_indices=True)
at = (at[near[0], near[1], :3] - .5) / .4  # beyond the outline, as at its nearest point
r = np.random.default_rng(4); along = at[..., 1] + 1 - at[..., 2]; ways = np.linspace(-1.2, 3.2, 900)
crack = sum(A * np.interp(ways, np.linspace(-1.2, 3.2, k), r.uniform(-1, 1, k)) for A, k in ((.12, 13), (.06, 41), (.02, 130)))
d = at[..., 0] - np.interp(along, ways, crack); k = np.clip(d * 40 + .5, 0, 1)[..., None]
a = heaven[..., 3:] * (1 - k) + hell[..., 3:] * k
body = heaven[..., :3] * np.array([1.12, 1.03, .86]) * (1 - k) + hell[..., :3] * np.array([1.25, 1.2, 1.2]) * k
edge, halo = np.exp(-(d / .02) ** 2)[..., None] * a, np.exp(-(d / .12) ** 2)[..., None] * a
body = body * (1 - edge * .2) + edge * np.array([1, .62, .2]); body = 1 - (1 - np.clip(body, 0, 1)) * (1 - halo * np.array([.42, .13, .03]))
fog = np.zeros((n, n))
for o in range(5):
    g = nd.gaussian_filter(r.standard_normal((n, n)), (60 / 2 ** o, 90 / 2 ** o)); fog += g / g.std() / 1.8 ** o
fog = np.clip(.5 + fog / 4, 0, 1)[..., None]; side = step(-.5, .5, x + .25 * (fog[..., 0] - .5))[..., None]
back = (np.array([.30, .24, .15]) * (1 - side) + np.array([.52, .07, .015]) * side) * (.25 + .95 * fog) * np.exp(-(x ** 2 + (y + .1) ** 2) * .75)[..., None]
under = nd.gaussian_filter(np.roll(a[..., 0], n // 22, 0), n / 26)[..., None]
c = back * (1 - .85 * under) * (1 - a) + body * a
c = np.clip(bloom(np.clip(c, 0, 1), .5, .7), 0, 1)
icon = Image.fromarray((c * 255).astype('uint8'))
for n in (180, 192, 512): icon.resize((n, n), Image.LANCZOS).save(APP + f'icons/icon-{n}.png', optimize=True)
