# Builds and renders the photorealistic trench. Everything is modelled here; no outside images.
#
#   Blender -b --factory-startup -P assets/trench.py -- OUT_DIR WIDTH SAMPLES
#
# Writes three pictures of the same view, so the app can make the firelight flicker:
#   cold.png  weak night light, transparent where the sky is
#   fire.png  light from the burning horizon only
#   near.png  only its transparency matters: the trench without the ruins, so flames fit between

import math
import random
import sys

import bpy
from mathutils import Vector, noise

out, width, samples = sys.argv[sys.argv.index('--') + 1:][:3]
width, samples = int(width), int(samples)
random.seed(14)
R = random.uniform

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
HALF = 1.12      # half the width of the trench
TOP = 2.25       # height of the timber
LENGTH = 32
EYE = 1.62


# ---------- materials

def material(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    build(nodes, links, shader)
    return m


def ramp(nodes, stops):
    n = nodes.new('ShaderNodeValToRGB')
    while len(n.color_ramp.elements) < len(stops):
        n.color_ramp.elements.new(0.5)
    for e, (pos, colour) in zip(n.color_ramp.elements, stops):
        e.position = pos
        e.color = (*colour, 1)
    return n


def noise_tex(nodes, links, vector, scale, detail=8, rough=0.6, distortion=0.0):
    n = nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = rough
    n.inputs['Distortion'].default_value = distortion
    links.new(vector, n.inputs['Vector'])
    return n


def coords(nodes, links, stretch, per_object=True):
    c = nodes.new('ShaderNodeTexCoord')
    m = nodes.new('ShaderNodeMapping')
    m.inputs['Scale'].default_value = stretch
    links.new(c.outputs['Object'], m.inputs['Vector'])
    if per_object:
        info = nodes.new('ShaderNodeObjectInfo')
        k = nodes.new('ShaderNodeMath')
        k.operation = 'MULTIPLY'
        k.inputs[1].default_value = 57
        links.new(info.outputs['Random'], k.inputs[0])
        links.new(k.outputs[0], m.inputs['Location'])
    return m.outputs['Vector']


def bump(nodes, links, shader, height, strength, distance):
    b = nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    b.inputs['Distance'].default_value = distance
    links.new(height, b.inputs['Height'])
    links.new(b.outputs['Normal'], shader.inputs['Normal'])


def wood(nodes, links, s):
    # Planks are modelled with their length along X.
    v = coords(nodes, links, (1.1, 14, 14))
    grain = noise_tex(nodes, links, v, 2.2, 12, 0.68, 0.7)
    dirt = noise_tex(nodes, links, coords(nodes, links, (1, 1, 1)), 2.6, 8, 0.65)
    colour = ramp(nodes, [(0.3, (0.012, 0.009, 0.007)), (0.5, (0.075, 0.055, 0.04)), (0.72, (0.2, 0.16, 0.125))])
    links.new(grain.outputs[0], colour.inputs[0])
    mud = ramp(nodes, [(0.42, (0, 0, 0)), (0.62, (1, 1, 1))])
    links.new(dirt.outputs[0], mud.inputs[0])
    mix = nodes.new('ShaderNodeMixRGB')
    links.new(mud.outputs[0], mix.inputs[0])
    links.new(colour.outputs[0], mix.inputs[1])
    mix.inputs[2].default_value = (0.035, 0.026, 0.02, 1)
    links.new(mix.outputs[0], s.inputs['Base Color'])
    shine = ramp(nodes, [(0.35, (0.42,) * 3), (0.65, (0.85,) * 3)])
    links.new(dirt.outputs[0], shine.inputs[0])
    links.new(shine.outputs[0], s.inputs['Roughness'])
    bump(nodes, links, s, grain.outputs[0], 0.9, 0.012)


def burlap(nodes, links, s):
    v = coords(nodes, links, (1, 1, 1))
    weave = noise_tex(nodes, links, v, 90, 3, 0.5)
    stain = noise_tex(nodes, links, v, 4.5, 8, 0.7)
    colour = ramp(nodes, [(0.32, (0.022, 0.017, 0.013)), (0.55, (0.12, 0.095, 0.068)), (0.75, (0.21, 0.175, 0.13))])
    links.new(stain.outputs[0], colour.inputs[0])
    links.new(colour.outputs[0], s.inputs['Base Color'])
    s.inputs['Roughness'].default_value = 0.93
    add = nodes.new('ShaderNodeMath')
    add.operation = 'MULTIPLY_ADD'
    links.new(weave.outputs[0], add.inputs[0])
    add.inputs[1].default_value = 0.16
    links.new(stain.outputs[0], add.inputs[2])
    bump(nodes, links, s, add.outputs[0], 0.8, 0.02)


def mud(nodes, links, s):
    v = coords(nodes, links, (1, 1, 1), False)
    big = noise_tex(nodes, links, v, 1.7, 5, 0.55)
    fine = noise_tex(nodes, links, v, 16, 10, 0.7)
    colour = ramp(nodes, [(0.35, (0.012, 0.009, 0.007)), (0.7, (0.075, 0.055, 0.04))])
    links.new(fine.outputs[0], colour.inputs[0])
    links.new(colour.outputs[0], s.inputs['Base Color'])
    wet = ramp(nodes, [(0.44, (0.06,) * 3), (0.56, (0.7,) * 3)])
    links.new(big.outputs[0], wet.inputs[0])
    links.new(wet.outputs[0], s.inputs['Roughness'])
    k = nodes.new('ShaderNodeMath')
    k.operation = 'MULTIPLY'
    links.new(fine.outputs[0], k.inputs[0])
    links.new(wet.outputs[0], k.inputs[1])
    bump(nodes, links, s, k.outputs[0], 1.0, 0.05)


def iron(nodes, links, s):
    v = coords(nodes, links, (1, 1, 1))
    rust = noise_tex(nodes, links, v, 14, 9, 0.7)
    colour = ramp(nodes, [(0.4, (0.02, 0.019, 0.018)), (0.65, (0.1, 0.038, 0.016))])
    links.new(rust.outputs[0], colour.inputs[0])
    links.new(colour.outputs[0], s.inputs['Base Color'])
    s.inputs['Metallic'].default_value = 0.75
    s.inputs['Roughness'].default_value = 0.5
    bump(nodes, links, s, rust.outputs[0], 0.4, 0.004)


def stone(nodes, links, s):
    s.inputs['Base Color'].default_value = (0.02, 0.017, 0.016, 1)
    s.inputs['Roughness'].default_value = 0.95


def cloth(nodes, links, s):
    s.inputs['Base Color'].default_value = (0.02, 0.018, 0.016, 1)
    s.inputs['Roughness'].default_value = 0.95


WOOD, BURLAP, MUD, IRON, STONE, CLOTH = (material(f.__name__, f) for f in (wood, burlap, mud, iron, stone, cloth))


# ---------- geometry helpers

def add(name, verts, faces, mat, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    if smooth:
        mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    mesh.materials.append(mat)
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    return ob


def plank(length, height, thick, mat=WOOD, chips=True):
    """A worn board, length along X, with uneven edges."""
    n = max(4, int(length / 0.12))
    verts, faces = [], []
    seed = R(0, 1000)
    for i in range(n + 1):
        x = -length / 2 + length * i / n
        rough = lambda k: (noise.noise((x * 3.1 + seed, k * 9.7, 0)) * 0.016 + noise.noise((x * 14 + seed, k * 3.3, 5)) * 0.006) if chips else 0
        for k, (z, y) in enumerate(((-height / 2, -thick / 2), (height / 2, -thick / 2), (height / 2, thick / 2), (-height / 2, thick / 2))):
            verts.append((x + (R(-0.03, 0.03) if i in (0, n) else 0), y + rough(k) * 0.4, z + rough(k + 7)))
        if i:
            a, b = (i - 1) * 4, i * 4
            faces += [(a + j, a + (j + 1) % 4, b + (j + 1) % 4, b + j) for j in range(4)]
    faces += [(0, 3, 2, 1), (n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3)]
    ob = add('plank', verts, faces, mat)
    bev = ob.modifiers.new('b', 'BEVEL')
    bev.width = 0.006
    bev.segments = 2
    return ob


def bag_mesh(seed):
    """A filled sandbag: a flattened superellipsoid with sagging folds."""
    verts, faces = [], []
    U, V = 40, 24
    p = lambda v, e: math.copysign(abs(v) ** e, v)
    for j in range(V + 1):
        b = -math.pi / 2 + math.pi * j / V
        for i in range(U):
            a = 2 * math.pi * i / U
            x = 0.31 * p(math.cos(b), 0.55) * p(math.cos(a), 0.6)
            y = 0.185 * p(math.cos(b), 0.55) * p(math.sin(a), 0.75)
            z = 0.095 * p(math.sin(b), 0.8)
            q = Vector((x * 5 + seed * 13, y * 5, z * 5))
            lump = 1 + 0.16 * noise.noise(q) + 0.07 * noise.noise(q * 3.1) - 0.05 * abs(noise.noise(Vector((q.x * 1.2, q.y * 4.5, q.z * 4.5))))
            pinch = 1 - 0.35 * max(0, abs(x) / 0.31 - 0.72) / 0.28
            verts.append((x * lump, y * lump * pinch, z * lump * pinch - 0.02 * math.cos(x * 5)))
    for j in range(V):
        for i in range(U):
            faces.append((j * U + i, j * U + (i + 1) % U, (j + 1) * U + (i + 1) % U, (j + 1) * U + i))
    ob = add('bag', verts, faces, BURLAP, True)
    mesh = ob.data
    bpy.data.objects.remove(ob)
    return mesh


def copy(mesh, loc, rot, scale=(1, 1, 1)):
    ob = bpy.data.objects.new('copy', mesh)
    ob.location, ob.rotation_euler, ob.scale = loc, rot, scale
    scene.collection.objects.link(ob)
    return ob


def wire(points, radius, mat=IRON):
    curve = bpy.data.curves.new('wire', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 1
    line = curve.splines.new('POLY')
    line.points.add(len(points) - 1)
    for a, b in zip(line.points, points):
        a.co = (*b, 1)
    curve.materials.append(mat)
    ob = bpy.data.objects.new('wire', curve)
    scene.collection.objects.link(ob)
    return ob


def lathe(profile, mat, n=28, squash=1.0, folds=0.0):
    verts, faces = [], []
    for z, r in profile:
        for i in range(n):
            a = 2 * math.pi * i / n
            k = r * (1 + folds * math.sin(a * 7) * max(0, 1 - z / 1.2))
            verts.append((k * math.cos(a), k * math.sin(a) * squash, z))
    for j in range(len(profile) - 1):
        for i in range(n):
            faces.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    return add('lathe', verts, faces, mat, True)


# ---------- ground

def ground(x0, x1, y0, y1, nx, ny, height, mat=MUD):
    verts = [(x0 + (x1 - x0) * i / nx, y, height(x0 + (x1 - x0) * i / nx, y))
             for j in range(ny + 1) for y in [y0 + (y1 - y0) * (j / ny) ** 1.6] for i in range(nx + 1)]
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i)
             for j in range(ny) for i in range(nx)]
    return add('ground', verts, faces, mat, True)


def floor_height(x, y):
    h = noise.fractal(Vector((x * 1.6, y * 1.6, 0)), 0.9, 2.1, 5) * 0.075
    h += noise.fractal(Vector((x * 9, y * 9, 4)), 0.8, 2.2, 4) * 0.012
    return h - 0.03 + 0.14 * max(0, abs(x) - 0.62)


ground(-1.6, 1.6, 0, LENGTH + 4, 90, 700, floor_height)
for side in (-1, 1):
    far = lambda x, y: TOP + 0.02 + noise.fractal(Vector((x * 0.5, y * 0.5, 9)), 0.9, 2.1, 6) * 0.28
    a, b = sorted((side * (HALF + 0.12), side * 34))
    ground(a, b, 0, 74, 120, 260, far)
ground(-3, 3, LENGTH, 74, 40, 90, lambda x, y: min(TOP, (y - LENGTH) * 0.8) + noise.fractal(Vector((x, y, 2)), 0.9, 2.1, 5) * 0.15)

# Duckboards
y = 0.7
while y < LENGTH:
    w = R(0.09, 0.13)
    if R(0, 1) > 0.05:
        ob = plank(R(0.84, 0.98), w, 0.032)
        ob.location = (R(-0.03, 0.03), y, 0.085 + R(-0.008, 0.012))
        ob.rotation_euler = (math.pi / 2 + R(-0.05, 0.05), R(-0.025, 0.025), R(-0.035, 0.035))
    y += w + R(0.035, 0.06)
for x in (-0.31, 0.31):
    for k in range(int(LENGTH / 2.4)):
        ob = plank(2.4, 0.07, 0.07)
        ob.location = (x + R(-0.01, 0.01), 0.9 + k * 2.4, 0.035)
        ob.rotation_euler = (0, 0, math.pi / 2)

# Timber walls
for side in (-1, 1):
    lean = side * 0.075
    rows, h = 10, TOP / 10
    for row in range(rows):
        y = 0.2 - R(0, 1.5)
        while y < LENGTH:
            length = R(1.6, 2.9)
            if R(0, 1) > 0.035:
                ob = plank(length - R(0, 0.03), h * R(0.88, 0.99), 0.04)
                z = (row + 0.5) * h
                ob.location = (side * (HALF + R(-0.012, 0.016)) + lean * z / TOP, y + length / 2, z + R(-0.01, 0.01))
                ob.rotation_euler = (R(-0.05, 0.05), R(-0.008, 0.008), math.pi / 2 + R(-0.006, 0.006))
            y += length
    y = 1.3
    while y < LENGTH:
        ob = plank(TOP + R(0.05, 0.3), R(0.11, 0.15), 0.11)
        ob.location = (side * (HALF - 0.075) + lean / 2, y, TOP / 2 + 0.04)
        ob.rotation_euler = (R(-0.02, 0.02), math.pi / 2 + side * 0.03 + R(-0.015, 0.015), math.pi / 2)
        y += R(1.35, 1.7)
    back = add('earth', [(side * (HALF + 0.16), 0, -0.2), (side * (HALF + 0.16), LENGTH, -0.2), (side * (HALF + 0.24), LENGTH, TOP + 0.1), (side * (HALF + 0.24), 0, TOP + 0.1)], [(0, 1, 2, 3)], MUD)

# Sandbags
bags = [bag_mesh(i) for i in range(9)]
for side in (-1, 1):
    for row in range(4):
        y = R(-0.3, 0.2)
        while y < LENGTH + 1:
            if not (row == 3 and R(0, 1) < 0.35):
                for depth in range(2 if row < 2 else 1):
                    copy(random.choice(bags),
                         (side * (HALF + 0.16 + depth * 0.36 + row * 0.035 + R(-0.03, 0.03)), y, TOP + 0.09 + row * 0.135 + R(-0.015, 0.015)),
                         (R(-0.12, 0.12), R(-0.1, 0.1), math.pi / 2 + R(-0.22, 0.22)),
                         (R(0.92, 1.08), R(0.95, 1.12), R(0.92, 1.1)))
            y += R(0.5, 0.58)

# Barbed wire: leaning stakes and loose coils
for side in (-1, 1):
    y, stakes = 1.9, []
    while y < 46:
        foot = Vector((side * (HALF + 0.75 + R(-0.1, 0.2)), y, TOP + 0.1))
        tip = foot + Vector((R(-0.16, 0.16), R(-0.12, 0.12), R(1.1, 1.35)))
        wire([foot, tip], 0.024)
        stakes.append((foot, tip))
        y += R(2.1, 2.9)
    for (f0, t0), (f1, t1) in zip(stakes, stakes[1:]):
        for v in (0.3, 0.55, 0.78, 0.97):
            a, b, sag = f0.lerp(t0, v), f1.lerp(t1, min(1, max(0.1, v + R(-0.12, 0.12)))), R(0.04, 0.16)
            pts = [a.lerp(b, i / 24) - Vector((0, 0, sag * 4 * (i / 24) * (1 - i / 24))) for i in range(25)]
            wire(pts, 0.0065)
            if a.y < 24:
                for i in range(1, 24, 2):
                    for _ in range(2):
                        d = Vector((R(-1, 1), R(-1, 1), R(-1, 1))).normalized() * 0.032
                        wire([pts[i] - d * 1.25, pts[i] + d * 1.25], 0.005)
    coil = []
    for i in range(1500):
        t = i / 26
        r = 0.36 + 0.07 * math.sin(i * 0.071)
        coil.append((side * (HALF + 1.0) + r * math.cos(t * 2 * math.pi), 1.5 + t * 0.55, TOP + 0.78 + r * math.sin(t * 2 * math.pi)))
    wire(coil, 0.0065)

# Helmets left on posts, and a lantern
HELMET = [(0.0, 0.165), (0.008, 0.168), (0.02, 0.125), (0.05, 0.118), (0.09, 0.095), (0.118, 0.055), (0.128, 0.004)]
ob = lathe(HELMET, IRON, 40, 1.15)
ob.location, ob.rotation_euler = (HALF - 0.17, 5.55, 2.36), (0.12, -0.2, 0)


def flame(nodes, links, s):
    s.inputs['Base Color'].default_value = (1, 0.5, 0.2, 1)
    s.inputs['Emission Color'].default_value = (1, 0.42, 0.12, 1)
    s.inputs['Emission Strength'].default_value = 5


LX, LY, LZ = -HALF + 0.2, 4.45, 1.56
lamp = [lathe([(0, 0.055), (0.03, 0.06), (0.04, 0.045)], IRON), lathe([(0.04, 0.03), (0.09, 0.04), (0.15, 0.028)], material('flame', flame)),
        lathe([(0.17, 0.05), (0.19, 0.06), (0.22, 0.03), (0.24, 0.028), (0.25, 0.005)], IRON)]
for i in range(6):
    a = i * math.pi / 3
    lamp.append(wire([(0.052 * math.cos(a), 0.052 * math.sin(a), 0.03), (0.052 * math.cos(a), 0.052 * math.sin(a), 0.19)], 0.004))
lamp.append(wire([(0.06 * math.cos(t), 0, 0.2 + 0.13 * math.sin(t)) for t in [i * math.pi / 12 for i in range(13)]], 0.0035))
lamp.append(wire([(-0.2, 0, 0.36), (0.02, 0, 0.335)], 0.009))
for ob in lamp:
    ob.location = (LX, LY, LZ)

# Soldiers, seen from behind
COAT = [(0.08, 0.25), (0.3, 0.255), (0.6, 0.225), (0.95, 0.185), (1.15, 0.2), (1.35, 0.225), (1.45, 0.19), (1.5, 0.09), (1.56, 0.07)]
for x, y, turn in ((-0.22, 9.2, 0.1), (0.3, 12.2, -0.15), (-0.05, 16.5, 0.05)):
    parts = [lathe(COAT, CLOTH, 40, 0.72, 0.07), lathe([(1.5, 0.05), (1.56, 0.085), (1.64, 0.1), (1.72, 0.08), (1.76, 0.01)], CLOTH)]
    hat = lathe(HELMET, IRON, 40, 1.12)
    hat.location.z = 1.66
    pack = plank(0.34, 0.36, 0.17, CLOTH, False)
    pack.location = (0, -0.2, 1.22)
    parts += [hat, pack]
    for s in (-1, 1):
        parts.append(wire([(s * 0.21, 0, 1.38), (s * 0.285, 0.02, 1.1), (s * 0.24, 0.12, 0.88)], 0.062, CLOTH))
        parts.append(wire([(s * 0.1, 0.06 * s, 0.4), (s * 0.11, 0.1 * s, 0.05)], 0.07, CLOTH))
    parts.append(wire([(0.17, -0.12, 0.85), (0.28, -0.06, 1.95)], 0.018))
    parts.append(wire([(0.28, -0.06, 1.95), (0.305, -0.045, 2.28)], 0.007))
    holder = bpy.data.objects.new('soldier', None)
    scene.collection.objects.link(holder)
    holder.location = (x, y, 0.09)
    holder.rotation_euler = (0, 0, turn)
    for ob in parts:
        ob.parent = holder


# ---------- burning cathedral

def slab(loops, y, depth, scale, x0=0.0):
    curve = bpy.data.curves.new('ruin', 'CURVE')
    curve.dimensions = '2D'
    curve.fill_mode = 'BOTH'
    curve.extrude = depth
    for loop in loops:
        line = curve.splines.new('POLY')
        line.points.add(len(loop) - 1)
        for p, (x, z) in zip(line.points, loop):
            p.co = (x * scale + x0, z * scale, 0, 1)
        line.use_cyclic_u = True
    curve.materials.append(STONE)
    ob = bpy.data.objects.new('ruin', curve)
    ob.location = (0, y, EYE - 1)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    scene.collection.objects.link(ob)


def arch(x, z, a, b):
    side = [(x + a * math.cos(t), z + b * 0.55 + b * 0.45 * math.sin(t) ** 0.8) for t in (0, 0.35, 0.7, 1.05, 1.4, math.pi / 2)]
    left = [(2 * x - p, q) for p, q in reversed(side[:-1])]
    return [(x + a, z)] + side + left + [(x - a, z)]


def broken(x0, x1, z, rough):
    pts, x = [], x0
    while x < x1:
        pts.append((x, z + R(-rough, rough)))
        x += R(1.2, 3.4)
    return pts


Y, S = 72, 0.176
wheel = [(-9 + 8 * math.cos(i * math.pi / 14), 46 + 8 * math.sin(i * math.pi / 14)) for i in range(28)]
slab([[(-64, -12), (-64, 72), (-66, 76), (-60, 80), (-60, 90), (-56, 92), (-55, 103), (-50, 126), (-46, 150), (-42, 126), (-37, 103), (-36, 92), (-32, 90), (-32, 80), (-26, 76), (-28, 72), (-28, -12)],
      arch(-53, 28, 3, 26), arch(-40, 28, 3, 26), arch(-46.5, 82, 2.6, 15)], Y, 2.5, S)
slab([[(-47, 146), (-47, 158), (-51.5, 158), (-51.5, 161), (-47, 161), (-47, 169), (-45, 169), (-45, 161), (-40.5, 161), (-40.5, 158), (-45, 158), (-45, 146)]], Y, 0.2, S)
slab([[(-30, -12), (-30, 56)] + [(-24, 63), (-17, 70), (-10, 76), (-6, 71), (0, 66), (3, 58), (9, 60), (14, 55)] + [(14, -12)], wheel, arch(-9, 2, 6, 27)], Y, 2, S)
slab([[(12, -12), (12, 70)] + [(15, 78), (17, 74), (19, 88), (21, 80), (24, 97), (27, 84), (30, 77), (33, 85), (36, 71), (39, 61), (42, 63)] + [(44, 40), (44, -12)],
      arch(21, 22, 3, 25), arch(34, 22, 3, 22)], Y, 2.5, S)
slab([[(42, -12)] + broken(42, 62, 30, 7) + broken(62, 92, 16, 6) + [(98, -12)], arch(56, 4, 3, 14)], Y + 3, 1.5, S)
for i in range(8):   # spokes of the rose window
    a = i * math.pi / 8
    c = Vector((-9 * S, Y, 46 * S + EYE - 1))
    d = Vector((math.cos(a), 0, math.sin(a))) * 8 * S
    wire([c - d, c + d], 0.1, STONE)
for x, y, s in ((-16, 58, 1.2), (-13, 64, 0.9), (17, 60, 1.1), (22, 66, 1.3), (-24, 66, 1.4)):
    tilt = R(-0.15, 0.15)
    base, up = Vector((x, y, TOP)), Vector((math.sin(tilt), 0, math.cos(tilt)))
    wire([base, base + up * 3.4 * s], 0.13, STONE)
    wire([base + up * 2.5 * s - Vector((1.0 * s, 0, 0)), base + up * 2.5 * s + Vector((1.0 * s, 0, 0))], 0.12, STONE)


def tree(p, d, length, r):
    if length < 0.35:
        return
    q = p + d * length
    mid = p.lerp(q, 0.5) + Vector((R(-1, 1), 0, R(-1, 1))) * length * 0.07
    wire([p, mid, q], r, STONE)
    for k in range(2):
        tree(q if k else mid.lerp(q, 0.4), (d + Vector((R(-0.9, 0.9), R(-0.3, 0.3), R(-0.25, 0.4)))).normalized(), length * R(0.5, 0.74), r * 0.6)


for x, y, h in ((-10.5, 46, 4.4), (12.5, 50, 5.2), (-21, 60, 5), (8, 62, 3.2)):
    tree(Vector((x, y, TOP - 0.3)), Vector((R(-0.1, 0.1), 0, 1)), h, 0.2)

# ---------- camera

cam = bpy.data.cameras.new('cam')
cam.sensor_fit = 'HORIZONTAL'
cam.angle = math.radians(54)
cam.shift_y = -(0.5 - 0.42) * 2     # keeps uprights upright, horizon 42% from the top
cam.dof.use_dof = True
cam.dof.focus_distance = 6
cam.dof.aperture_fstop = 5.6
eye = bpy.data.objects.new('cam', cam)
eye.location = (0.02, 0, EYE)
eye.rotation_euler = (math.pi / 2, 0, 0)
scene.collection.objects.link(eye)
scene.camera = eye


# ---------- light

def light(kind, energy, colour, loc, rot=(0, 0, 0), **more):
    data = bpy.data.lights.new(kind, kind)
    data.energy, data.color = energy, colour
    for k, v in more.items():
        setattr(data, k, v)
    ob = bpy.data.objects.new(kind, data)
    ob.location, ob.rotation_euler = loc, rot
    scene.collection.objects.link(ob)
    return ob


# The blaze: a broad low glow shining down the trench towards the viewer, and a wide wall of light.
fires = [
    light('SUN', 6.5, (1, 0.36, 0.1), (0, 0, 0), (-math.radians(77), 0, 0), angle=math.radians(16)),
    light('AREA', 21000, (1, 0.33, 0.08), (0, 44, 8), (-math.radians(90), 0, 0), shape='RECTANGLE', size=46, size_y=14),
    light('POINT', 16, (1, 0.46, 0.16), (-HALF + 0.27, 4.45, 1.66), shadow_soft_size=0.05),
]
colds = [light('SUN', 0.75, (0.55, 0.66, 1), (0, 0, 0), (math.radians(28), math.radians(24), 0), angle=math.radians(40))]
world = bpy.data.worlds.new('world')
world.use_nodes = True
scene.world = world
sky = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')

# ---------- render

scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'METAL'
    scene.cycles.device = 'GPU'
except Exception as error:
    print('Using the processor:', error)
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 5
scene.render.resolution_x, scene.render.resolution_y = width, width * 2
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'

for name, on, off, colour, strength in (('fire', fires, colds, (1, 0.3, 0.1), 0.02), ('cold', colds, fires, (0.42, 0.5, 0.75), 0.42)):
    for ob in on:
        ob.hide_render = False
    for ob in off:
        ob.hide_render = True
    sky.inputs[0].default_value = (*colour, 1)
    sky.inputs[1].default_value = strength
    scene.render.filepath = f'{out}/{name}.png'
    bpy.ops.render.render(write_still=True)
# The transparency is all that is needed here, so a few samples do.
for ob in scene.objects:
    if ob.type in ('CURVE', 'MESH') and STONE.name in ob.data.materials:
        ob.hide_render = True
scene.cycles.samples = 16
scene.cycles.use_denoising = False
scene.render.filepath = f'{out}/near.png'
bpy.ops.render.render(write_still=True)
print('DONE', bpy.app.version_string)
