# Renders the icon of the app: a die of old bone in the mud, with the skull of the dice cut into it, lit by a fire.
# Everything is modelled here; the only picture used is that skull, made by carve.mjs.
#
#   Blender -b --factory-startup -P assets/icon.py -- OUT.png [pixels] [samples]

import math
import sys
from pathlib import Path

import bpy
import numpy as np

args = sys.argv[sys.argv.index('--') + 1:]
out, pixels, samples = args[0], int(args[1]) if len(args) > 1 else 1024, int(args[2]) if len(args) > 2 else 128
here = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------- shapes

def soft(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hills(p, scale, seed, octaves=1):
    """Smooth random values between -1 and 1 in space, finer at every octave."""
    total, size, rng = 0, 1, np.random.default_rng(seed)
    for _ in range(octaves):
        grid = rng.uniform(-1, 1, (32, 32, 32))
        q = p * scale + 100.5
        i = np.floor(q).astype(int)
        f = soft(0, 1, q - i)
        x, y, z = (i[..., k] for k in range(3))
        u, v, w = (f[..., k] for k in range(3))
        at = lambda a, b, c: grid[(x + a) % 32, (y + b) % 32, (z + c) % 32]
        near = (at(0, 0, 0) * (1 - u) + at(1, 0, 0) * u) * (1 - v) + (at(0, 1, 0) * (1 - u) + at(1, 1, 0) * u) * v
        far = (at(0, 0, 1) * (1 - u) + at(1, 0, 1) * u) * (1 - v) + (at(0, 1, 1) * (1 - u) + at(1, 1, 1) * u) * v
        total = total + size * (near * (1 - w) + far * w)
        scale, size = scale * 2.1, size * 0.5
    return total


def surface(name, points, material, **painted):
    """A sheet of points as a smooth mesh, with values painted on it for the material."""
    rows, columns = points.shape[:2]
    n = np.arange(rows * columns).reshape(rows, columns)
    quads = np.stack([n[:-1, :-1], n[:-1, 1:], n[1:, 1:], n[1:, :-1]], -1).reshape(-1, 4)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points.reshape(-1, 3).tolist(), [], quads.tolist())
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    for key, values in painted.items():
        mesh.attributes.new(key, 'FLOAT', 'POINT').data.foreach_set('value', np.clip(values, 0, 1).ravel().astype(np.float32))
    mesh.materials.append(material)
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    return ob


def skull(u, v):
    """How deep the skull is cut at each point of the face: 0 to 1."""
    picture = bpy.data.images.load(str(here.parent / 'app/pieces/carved/pale-skull.webp'))
    size = picture.size[0]
    data = np.array(picture.pixels[:]).reshape(size, size, 4)
    light, shape = data[..., :3].mean(-1), data[..., 3]
    ink = shape * soft(0.62, 0.3, light)
    outline = np.clip(shape, 0, 1)
    x, y = (u / 0.98 + 1) / 2 * (size - 1), ((v + 0.01) / 0.98 + 1) / 2 * (size - 1)
    i, j = np.clip(y, 0, size - 2).astype(int), np.clip(x, 0, size - 2).astype(int)
    a, b = np.clip(y - i, 0, 1), np.clip(x - j, 0, 1)
    read = lambda m: (m[i, j] * (1 - a) + m[i + 1, j] * a) * (1 - b) + (m[i, j + 1] * (1 - a) + m[i + 1, j + 1] * a) * b
    return read(ink), read(outline)


def side(normal, right, up, pips, material, carved=False, n=620):
    normal, right, up = (np.array(k, float) for k in (normal, right, up))
    v, u = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing='ij')
    p = normal + u[..., None] * right + v[..., None] * up
    round_ = 0.2
    core = np.clip(p, -(1 - round_), 1 - round_)
    out_ = p - core
    out_ /= np.linalg.norm(out_, axis=-1, keepdims=True)
    p = core + out_ * round_
    rim = soft(0.62, 0.98, np.sort(np.abs(p), -1)[..., 1])  # 1 along the edges of the cube

    dents = hills(p, 2.1, 4, 4)
    chips = soft(0.2, 0.5, hills(p, 3.1, 11, 4)) * rim
    pits = soft(0.5, 0.85, hills(p, 13, 21, 3))
    split = np.abs(hills(p, 1.25, 33, 5))
    split = soft(0.03, 0.0, split) * soft(-0.1, 0.4, hills(p, 1.1, 35, 2))
    depth = 0.022 * dents + 0.13 * chips + 0.012 * pits + 0.045 * split
    dirt = np.maximum.reduce([0.75 * pits, split, 0.55 * chips * soft(0, 0.6, hills(p, 9, 6, 3))])
    for a, b in pips:
        away = np.hypot(u - a, v - b) + 0.016 * hills(p, 7, 8, 2)
        depth += 0.13 * soft(0.215, 0.09, away)
        dirt = np.maximum(dirt, soft(0.235, 0.17, away))
    if carved:
        ink, shape = skull(u, v)
        dirt = np.where(shape > 0.5, 0.3 * dirt, dirt)
        depth += 0.085 * ink - 0.035 * shape * (1 - ink)
        dirt = np.maximum(dirt, ink)
    return surface('side', p - out_ * depth[..., None], material, dirt=dirt, wear=chips)


# ---------- materials

class Nodes:
    def __init__(self, name):
        self.material = bpy.data.materials.new(name)
        self.material.use_nodes = True
        self.tree = self.material.node_tree
        self.shader = next(n for n in self.tree.nodes if n.type == 'BSDF_PRINCIPLED')
        self.place = self.new('ShaderNodeTexCoord').outputs['Object']

    def new(self, kind, **settings):
        node = self.tree.nodes.new(kind)
        for key, value in settings.items():
            setattr(node, key, value)
        return node

    def put(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, socket)
        else:
            socket.default_value = (*value, 1) if isinstance(value, tuple) else value

    def set(self, **inputs):
        for key, value in inputs.items():
            self.put(self.shader.inputs[key.replace('_', ' ')], value)

    def noise(self, scale, detail=8, rough=0.6, warp=0.0):
        n = self.new('ShaderNodeTexNoise')
        for key, value in (('Vector', self.place), ('Scale', scale), ('Detail', detail), ('Roughness', rough), ('Distortion', warp)):
            self.put(n.inputs[key], value)
        return n.outputs[0]

    def ramp(self, value, *stops):
        n = self.new('ShaderNodeValToRGB')
        while len(n.color_ramp.elements) < len(stops):
            n.color_ramp.elements.new(0.5)
        for e, (at, colour) in zip(n.color_ramp.elements, stops):
            e.position = at
            e.color = (*(colour if isinstance(colour, tuple) else (colour,) * 3), 1)
        self.put(n.inputs[0], value)
        return n.outputs[0]

    def mix(self, amount, a, b, how='MIX'):
        n = self.new('ShaderNodeMixRGB', blend_type=how)
        for socket, value in zip(n.inputs, (amount, a, b)):
            self.put(socket, value)
        return n.outputs[0]

    def new_range(self, value, low, high):
        n = self.new('ShaderNodeMapRange')
        for key, v in (('Value', value), ('From Min', low), ('From Max', high)):
            self.put(n.inputs[key], v)
        return n.outputs[0]

    def bump(self, height, strength, distance):
        n = self.new('ShaderNodeBump')
        n.inputs['Strength'].default_value, n.inputs['Distance'].default_value = strength, distance
        self.put(n.inputs['Height'], height)
        self.put(self.shader.inputs['Normal'], n.outputs[0])

    def painted(self, name):
        return self.new('ShaderNodeAttribute', attribute_name=name).outputs['Fac']


def bone():
    m = Nodes('bone')
    stain, fine = m.noise(1.5, 9, 0.68, 0.8), m.noise(18, 8, 0.7)
    colour = m.ramp(stain, (0.32, (0.2, 0.125, 0.065)), (0.48, (0.52, 0.41, 0.27)), (0.68, (0.74, 0.64, 0.48)))
    colour = m.mix(0.55, colour, m.ramp(fine, (0.3, 0.35), (0.65, 1.0)), 'MULTIPLY')
    colour = m.mix(m.painted('wear'), colour, (0.2, 0.125, 0.065))
    colour = m.mix(m.painted('dirt'), colour, (0.004, 0.002, 0.002))
    split = m.new('ShaderNodeSeparateXYZ')  # mud and dried blood creep up from the ground
    m.put(split.inputs[0], m.place)
    low = m.mix(0.45, m.new_range(split.outputs[2], 0.9, -1.0), m.noise(2.6, 9, 0.7, 0.5))
    colour = m.mix(m.ramp(low, (0.5, 0.0), (0.66, 0.9)), colour, (0.035, 0.008, 0.005))
    m.set(Base_Color=colour, Roughness=m.ramp(fine, (0.3, 0.5), (0.7, 0.8)), Specular_IOR_Level=m.ramp(m.painted('dirt'), (0.0, 0.4), (0.6, 0.0)))
    m.bump(fine, 0.35, 0.03)
    return m.material


def mud():
    m = Nodes('mud')
    wet, fine = m.noise(1.3, 6), m.noise(9, 10, 0.72)
    m.set(Base_Color=m.ramp(fine, (0.3, (0.006, 0.004, 0.003)), (0.7, (0.045, 0.027, 0.018))), Roughness=m.ramp(wet, (0.42, 0.12), (0.6, 0.7)))
    m.bump(fine, 0.8, 0.08)
    return m.material


def glowing(name, colour, strength):
    m = Nodes(name)
    m.set(Base_Color=(0, 0, 0), Emission_Color=colour, Emission_Strength=strength)
    return m.material


def smoke():
    """The sky behind: smoke lit from below by something burning."""
    m = Nodes('smoke')
    split = m.new('ShaderNodeSeparateXYZ')
    m.put(split.inputs[0], m.place)
    height = m.ramp(m.new_range(split.outputs[2], -1.5, 7), (0.0, (0.5, 0.07, 0.012)), (0.2, (0.17, 0.014, 0.005)), (0.45, (0.025, 0.003, 0.002)), (0.85, (0.004, 0.001, 0.001)))
    m.set(Base_Color=(0, 0, 0), Roughness=1.0, Emission_Color=m.mix(1.0, height, m.ramp(m.noise(0.42, 9, 0.62, 0.9), (0.36, 0.04), (0.68, 1.0)), 'MULTIPLY'), Emission_Strength=1.1)
    return m.material


# ---------- the scene

die = bpy.data.objects.new('die', None)
scene.collection.objects.link(die)
old, HALF = bone(), 0.5
five = [(-HALF, -HALF), (HALF, -HALF), (0, 0), (-HALF, HALF), (HALF, HALF)]
for ob in (
    side((0, -1, 0), (1, 0, 0), (0, 0, 1), [], old, carved=True),
    side((1, 0, 0), (0, 1, 0), (0, 0, 1), [(-HALF, -HALF), (0, 0), (HALF, HALF)], old),
    side((-1, 0, 0), (0, -1, 0), (0, 0, 1), [(-HALF, HALF), (HALF, -HALF)], old),
    side((0, 0, 1), (1, 0, 0), (0, 1, 0), five, old),
    side((0, 0, -1), (1, 0, 0), (0, -1, 0), [], old, n=60),
    side((0, 1, 0), (-1, 0, 0), (0, 0, 1), [], old, n=60),
):
    ob.parent = die
die.rotation_euler = (math.radians(5), math.radians(-9), math.radians(-21))
die.location = (0, 0, 0.93)

y, x = np.meshgrid(np.linspace(-5, 9, 520), np.linspace(-8, 8, 520), indexing='ij')
flat = np.stack([x, y, 0 * x], -1)
round_die = np.hypot(x, y)
ground = 0.17 * hills(flat, 0.9, 2, 5) + 0.16 * np.exp(-((round_die - 1.65) / 0.4) ** 2)
surface('ground', np.stack([x, y, ground], -1), mud())

bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 11, 0), rotation=(math.pi / 2, 0, 0))
sky = bpy.context.object
bpy.ops.object.transform_apply(rotation=True, location=False)
sky.data.materials.append(smoke())

rng = np.random.default_rng(5)
spark = glowing('spark', (1, 0.25, 0.03), 14.0)
for _ in range(26):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=rng.uniform(0.005, 0.014), location=(rng.uniform(-2.6, 2.6), rng.uniform(1.6, 5), rng.uniform(0.2, 3.8)))
    bpy.context.object.scale = (1, 1, rng.uniform(1.5, 4))
    bpy.context.object.rotation_euler = (0, rng.uniform(-0.7, 0.7), 0)
    bpy.context.object.data.materials.append(spark)

middle = bpy.data.objects.new('middle', None)
middle.location = (0, 0, 1.02)
scene.collection.objects.link(middle)


def aim(ob):
    to = ob.constraints.new('TRACK_TO')
    to.target, to.track_axis, to.up_axis = middle, 'TRACK_NEGATIVE_Z', 'UP_Y'
    scene.collection.objects.link(ob)


for energy, colour, place, size in (
    (430, (1, 0.8, 0.58), (-3.2, -3.6, 4.6), 1.0),   # the light that shapes it, from above
    (95, (1, 0.1, 0.015), (3.6, 0.9, 1.0), 1.2),     # the fire beside it
    (120, (1, 0.13, 0.02), (-2.6, 3.4, 2.4), 1.4),    # and behind
):
    lamp = bpy.data.lights.new('lamp', 'AREA')
    lamp.energy, lamp.color, lamp.size = energy, colour, size
    ob = bpy.data.objects.new('lamp', lamp)
    ob.location = place
    aim(ob)
world = bpy.data.worlds.new('world')
world.use_nodes = True
next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (0.006, 0.004, 0.004, 1)
scene.world = world

camera = bpy.data.cameras.new('camera')
camera.lens = 68
view = bpy.data.objects.new('camera', camera)
view.location = (0, -6.2, 2.75)
aim(view)
scene.camera = view

scene.render.engine = 'CYCLES'
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = scene.render.resolution_y = pixels
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.filepath = str(Path(out).resolve())
bpy.ops.render.render(write_still=True)
