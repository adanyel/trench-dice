# Renders the forged buttons and the surfaces of the dice. Everything is modelled here; no outside images.
#
#   Blender -b --factory-startup -P assets/pieces.py -- OUT_DIR [name ...]

import sys

import bpy
import numpy as np

out, *only = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------- materials

class Nodes:
    """Short names for the few shader nodes used here."""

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
        elif isinstance(value, tuple) and len(value) == 3:
            socket.default_value = (*value, 1)
        else:
            socket.default_value = value

    def set(self, **inputs):
        for key, value in inputs.items():
            self.put(self.shader.inputs[key.replace('_', ' ')], value)

    def noise(self, scale, detail=8, rough=0.6, warp=0.0, stretch=(1, 1, 1)):
        m = self.new('ShaderNodeMapping')
        m.inputs['Scale'].default_value = stretch
        self.put(m.inputs['Vector'], self.place)
        n = self.new('ShaderNodeTexNoise')
        for key, value in (('Vector', m.outputs[0]), ('Scale', scale), ('Detail', detail), ('Roughness', rough), ('Distortion', warp)):
            self.put(n.inputs[key], value)
        return n.outputs[0]

    def cracks(self, scale, width):
        """1 along the edges of random cells, 0 inside them."""
        wobble = self.new('ShaderNodeMixRGB', blend_type='ADD')
        wobble.inputs[0].default_value = 0.25
        self.put(wobble.inputs[1], self.place)
        self.put(wobble.inputs[2], self.noise(3))
        v = self.new('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
        self.put(v.inputs['Vector'], wobble.outputs[0])
        v.inputs['Scale'].default_value = scale
        return self.ramp(v.outputs[0], (0, (1, 1, 1)), (width, (0, 0, 0)))

    def ramp(self, value, *stops):
        n = self.new('ShaderNodeValToRGB')
        while len(n.color_ramp.elements) < len(stops):
            n.color_ramp.elements.new(0.5)
        for e, (at, colour) in zip(n.color_ramp.elements, stops):
            e.position = at
            e.color = (*(colour if isinstance(colour, tuple) else (colour,) * 3), 1)
        self.put(n.inputs[0], value)
        return n.outputs[0]

    def mix(self, amount, a, b):
        n = self.new('ShaderNodeMixRGB')
        for socket, value in zip(n.inputs, (amount, a, b)):
            self.put(socket, value)
        return n.outputs[0]

    def times(self, a, b):
        n = self.new('ShaderNodeMath', operation='MULTIPLY')
        self.put(n.inputs[0], a)
        self.put(n.inputs[1], b)
        return n.outputs[0]

    def bump(self, height, strength=0.5, distance=0.03):
        n = self.new('ShaderNodeBump')
        n.inputs['Strength'].default_value = strength
        n.inputs['Distance'].default_value = distance
        self.put(n.inputs['Height'], height)
        self.put(self.shader.inputs['Normal'], n.outputs[0])

    def painted(self, name):
        return self.new('ShaderNodeAttribute', attribute_name=name).outputs['Fac']


def forged(kind):
    m = Nodes(kind)
    grain, blotch, pits = m.noise(9, 10, 0.72), m.noise(2.2, 6), m.noise(34, 5, 0.7)
    iron = m.ramp(blotch, (0.32, (0.012, 0.011, 0.011)), (0.55, (0.04, 0.034, 0.03)), (0.74, (0.1, 0.045, 0.022)))
    worn = m.times(m.painted('wear'), m.ramp(grain, (0.36, 0.0), (0.6, 1.0)))
    colour = m.mix(worn, iron, (0.46, 0.4, 0.34))
    rough = m.mix(worn, m.ramp(grain, (0.3, 0.42), (0.7, 0.72)), (0.28, 0.28, 0.28))
    metal = 0.92
    if kind != 'knob':
        red = (0.2, 0.007, 0.006) if kind == 'roll' else (0.42, 0.012, 0.006)
        low = (0.03, 0.002, 0.002) if kind == 'roll' else (0.07, 0.003, 0.002)
        enamel = m.mix(m.ramp(blotch, (0.35, 0.0), (0.62, 1.0)), low, red)
        chipped = m.ramp(m.noise(5.5, 12, 0.75), (0.31, 0.0), (0.35, 1.0))
        cover = m.times(m.painted('panel'), chipped)
        colour = m.mix(cover, colour, enamel)
        rough = m.mix(cover, rough, m.ramp(grain, (0.3, 0.24), (0.7, 0.5)))
        metal = m.mix(cover, (0.92,) * 3, (0.05,) * 3)
    if kind == 'blood':
        glow = m.times(m.cracks(1.7, 0.02), m.painted('panel'))
        m.set(Emission_Color=(1, 0.16, 0.02), Emission_Strength=m.times(m.times(glow, m.ramp(blotch, (0.4, 0.0), (0.6, 1.0))), 1.5))
    m.set(Base_Color=colour, Roughness=rough, Metallic=metal)
    m.bump(m.mix(0.35, grain, pits), 0.55, 0.035)
    return m.material


def iron(m):
    scratch = m.noise(5, 9, 0.75, 0.3, (1, 9, 1))
    blotch = m.noise(1.6, 8, 0.65)
    m.set(Base_Color=m.mix(m.ramp(blotch, (0.56, 0.0), (0.72, 1.0)), m.ramp(scratch, (0.3, (0.05, 0.055, 0.06)), (0.7, (0.24, 0.25, 0.26))), (0.16, 0.055, 0.022)),
          Metallic=0.8, Roughness=m.ramp(scratch, (0.3, 0.35), (0.7, 0.6)))
    m.bump(scratch, 0.35)


def brass(m):
    blotch, fine = m.noise(1.7, 9, 0.68, 0.6), m.noise(11, 8, 0.7)
    metal = m.ramp(fine, (0.3, (0.24, 0.12, 0.03)), (0.7, (0.68, 0.42, 0.13)))
    m.set(Base_Color=m.mix(m.ramp(blotch, (0.53, 0.0), (0.66, 1.0)), metal, m.ramp(fine, (0.35, (0.03, 0.12, 0.095)), (0.65, (0.14, 0.36, 0.28)))),
          Metallic=m.ramp(blotch, (0.53, 0.85), (0.66, 0.05)), Roughness=m.ramp(blotch, (0.45, 0.34), (0.66, 0.85)))
    m.bump(m.mix(0.5, blotch, fine), 0.6)


def obsidian(m):
    veins = m.ramp(m.noise(1.5, 9, 0.62, 2.4), (0.47, 0.0), (0.5, 1.0), (0.53, 0.0))
    haze = m.noise(1.3, 6, 0.6, 1)
    m.set(Base_Color=m.mix(m.times(veins, 0.75), m.ramp(haze, (0.35, (0.006, 0.006, 0.009)), (0.7, (0.05, 0.05, 0.065))), (0.42, 0.42, 0.47)), Roughness=0.16)


def marble(m):
    veins = m.ramp(m.noise(1.2, 12, 0.6, 1.9), (0.42, 0.0), (0.5, 1.0), (0.55, 0.0))
    cloud = m.noise(2, 7, 0.6)
    m.set(Base_Color=m.mix(m.times(veins, 0.8), m.ramp(cloud, (0.3, (0.42, 0.39, 0.35)), (0.65, (0.78, 0.75, 0.69))), (0.09, 0.075, 0.07)), Roughness=0.3)


def plague(m):
    spots, fine = m.noise(3.1, 6, 0.55, 0.8), m.noise(16, 9, 0.7)
    skin = m.ramp(fine, (0.3, (0.12, 0.16, 0.035)), (0.7, (0.4, 0.44, 0.14)))
    m.set(Base_Color=m.mix(m.ramp(spots, (0.54, 0.0), (0.63, 1.0)), skin, (0.055, 0.03, 0.03)), Roughness=m.ramp(spots, (0.5, 0.5), (0.63, 0.15)))
    m.bump(m.mix(0.75, fine, spots), 0.8, 0.06)


def lapis(m):
    cloud = m.noise(2.1, 10, 0.68, 1.2)
    gold = m.times(m.ramp(m.noise(7, 9, 0.75, 1), (0.63, 0.0), (0.66, 1.0)), 1.0)
    m.set(Base_Color=m.mix(gold, m.ramp(cloud, (0.3, (0.006, 0.014, 0.09)), (0.56, (0.022, 0.07, 0.36)), (0.78, (0.22, 0.3, 0.52))), (0.8, 0.5, 0.14)),
          Metallic=m.times(gold, 0.9), Roughness=0.27)


def ember(m):
    crust, fine = m.noise(2.4, 9, 0.7), m.noise(14, 8, 0.7)
    cracks = m.cracks(2.2, 0.05)
    m.set(Base_Color=m.ramp(fine, (0.3, (0.008, 0.007, 0.007)), (0.7, (0.075, 0.065, 0.06))), Roughness=0.85,
          Emission_Color=m.ramp(cracks, (0.1, (1, 0.06, 0.005)), (0.9, (1, 0.45, 0.08))), Emission_Strength=m.times(m.times(cracks, m.ramp(crust, (0.36, 0.0), (0.56, 1.0))), 2.4))
    m.bump(m.mix(0.4, fine, crust), 0.9, 0.06)


# ---------- shapes

def soft(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def uneven(shape, cells, seed):
    """Smooth random hills between -1 and 1."""
    grid = np.random.default_rng(seed).uniform(-1, 1, (cells[0] + 2, cells[1] + 2))
    y, x = np.meshgrid(np.linspace(0, cells[0], shape[0]), np.linspace(0, cells[1], shape[1]), indexing='ij')
    i, j = np.minimum(y.astype(int), cells[0]), np.minimum(x.astype(int), cells[1])
    u, v = soft(0, 1, y - i), soft(0, 1, x - j)
    return (grid[i, j] * (1 - u) + grid[i + 1, j] * u) * (1 - v) + (grid[i, j + 1] * (1 - u) + grid[i + 1, j + 1] * u) * v


def plate(w, h, radius, material, domed):
    """A hammered plate with a raised, worn rim around a sunken panel."""
    ny, nx = 330, int(330 * w / h)
    y, x = np.meshgrid(np.linspace(-h / 2, h / 2, ny), np.linspace(-w / 2, w / 2, nx), indexing='ij')
    qx, qy = np.abs(x) - (w / 2 - 0.012 - radius), np.abs(y) - (h / 2 - 0.012 - radius)
    inside = radius - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)
    inside += 0.009 * uneven(x.shape, (5, int(5 * w / h)), 3)
    z = 0.12 * soft(0, 0.06, inside) - 0.075 * soft(0.1, 0.155, inside)
    z += domed * soft(0.15, 0.5, inside) + 0.006 * uneven(x.shape, (7, int(7 * w / h)), 8) + 0.004 * uneven(x.shape, (17, int(17 * w / h)), 5)
    wear = np.exp(-((inside - 0.045) / 0.022) ** 2) + 0.9 * np.exp(-((inside - 0.102) / 0.012) ** 2)
    panel = soft(0.135, 0.15, inside)

    n = np.arange(ny * nx).reshape(ny, nx)
    quads = np.stack([n[:-1, :-1], n[:-1, 1:], n[1:, 1:], n[1:, :-1]], -1).reshape(-1, 4)
    quads = quads[(inside.ravel()[quads] > 0).all(1)]
    mesh = bpy.data.meshes.new('plate')
    mesh.from_pydata(np.stack([x, y, z], -1).reshape(-1, 3).tolist(), [], quads.tolist())
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    for name, values in (('wear', wear), ('panel', panel)):
        mesh.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', np.clip(values, 0, 1).ravel().astype(np.float32))
    mesh.materials.append(material)
    ob = bpy.data.objects.new('plate', mesh)
    scene.collection.objects.link(ob)
    return ob


def slab(material):
    mesh = bpy.data.meshes.new('slab')
    mesh.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)])
    mesh.materials.append(material)
    ob = bpy.data.objects.new('slab', mesh)
    scene.collection.objects.link(ob)
    return ob


# ---------- light and camera

def lamp(energy, colour, place, size):
    data = bpy.data.lights.new('lamp', 'AREA')
    data.energy, data.color, data.size = energy, colour, size
    ob = bpy.data.objects.new('lamp', data)
    ob.location = place
    aim = ob.constraints.new('TRACK_TO')
    aim.target, aim.track_axis, aim.up_axis = middle, 'TRACK_NEGATIVE_Z', 'UP_Y'
    scene.collection.objects.link(ob)


middle = bpy.data.objects.new('middle', None)
scene.collection.objects.link(middle)
lamp(150, (1, 0.8, 0.6), (-1.2, 3.4, 2.4), 1.6)
lamp(55, (1, 0.93, 0.85), (1.7, 3.0, 3.4), 2)
lamp(22, (0.6, 0.72, 1), (2, -3.4, 1.8), 2)
world = bpy.data.worlds.new('world')
world.use_nodes = True
next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (0.05, 0.045, 0.045, 1)
scene.world = world

camera = bpy.data.cameras.new('camera')
camera.type = 'ORTHO'
view = bpy.data.objects.new('camera', camera)
view.location = (0, 0, 5)
scene.collection.objects.link(view)
scene.camera = view

scene.render.engine = 'CYCLES'
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 3
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.color_mode = 'RGBA'


def shoot(name, build, w, h, pixels):
    if only and name not in only:
        return
    ob = build()
    camera.ortho_scale = max(w, h)
    scene.render.resolution_x, scene.render.resolution_y = pixels, round(pixels * h / w)
    scene.render.filepath = f'{out}/{name}.png'
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(ob)


ROLL = 3.5
shoot('knob', lambda: plate(1, 1, 0.48, forged('knob'), 0.035), 1, 1, 210)
shoot('roll', lambda: plate(ROLL, 1, 0.3, forged('roll'), 0.02), ROLL, 1, 735)
shoot('blood', lambda: plate(ROLL, 1, 0.3, forged('blood'), 0.02), ROLL, 1, 735)
for surface in (iron, brass, obsidian, marble, plague, lapis, ember):
    def build(surface=surface):
        nodes = Nodes(surface.__name__)
        surface(nodes)
        return slab(nodes.material)
    shoot(surface.__name__, build, 2, 2, 320)
print('DONE')
