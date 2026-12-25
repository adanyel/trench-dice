# Noise and material helpers for faces.py.

import bpy
import numpy as np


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
