"""おもちゃ部屋を組む積み木。Blender でのみ使い、ゲームには読み込まない。"""
from collections import defaultdict
from contextlib import contextmanager
from math import radians

import bpy
from mathutils import Euler, Matrix, Vector

# 1 マスを 2cm として照明とカメラの距離を合わせる。右が +X、奥が +Y、上が +Z。
UNIT = .02
TINTS = ('ee5040', 'ffa52d', 'ffd34e', '49bf99', '3398cd', '4959a2')
RED, ORANGE, GOLD, MINT, BLUE, INDIGO = TINTS
CREAM, NAVY, AQUA = 'fff1cd', '203954', '31b7ba'
OAK, MAPLE, WALNUT = 'wood:c57b44', 'wood:f2b568', 'wood:915033'
_parts = defaultdict(list)
_frame = Matrix.Identity(4)


@contextmanager
def group(x, y, z, angle=0, size=1, pitch=0, roll=0):
    """部品を手元で組んでから、いっしょに回して置く。"""
    global _frame
    before = _frame
    rot = Euler(tuple(map(radians, (pitch, roll, angle)))).to_matrix().to_4x4()
    _frame = before @ Matrix.Translation((x, y, z)) @ rot @ Matrix.Scale(size, 4)
    try:
        yield
    finally:
        _frame = before


def box(x, y, z, w, d, h, color, edge=.08):
    """中心位置・幅・奥行き・高さ・塗装・角の面取り。"""
    assert min(w, d, h) > 0
    bevel = min(edge, min(w, d, h)*.22)
    parts = _parts[(color, round(bevel*_frame.median_scale, 2))]
    for k in (-1, 1):
        for i, j in ((-1,-1), (1,-1), (1,1), (-1,1)):
            parts.append((_frame @ Vector((x+i*w/2, y+j*d/2, z+k*h/2))) * UNIT)


def linear(rgb):
    def channel(v):
        return v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
    return tuple(channel(c/255) for c in bytes.fromhex(rgb))


def finish(color):
    cached = bpy.data.materials.get(color)
    if cached:
        return cached
    kind, _, rgb = color.rpartition(':')
    base = linear(rgb)
    mat = bpy.data.materials.new(color)
    mat.use_nodes = True
    nt = mat.node_tree
    shader = nt.nodes.get('Principled BSDF').inputs
    shader['Base Color'].default_value = (*base, 1)
    shader['Roughness'].default_value = .46
    if kind == 'brass':
        shader['Metallic'].default_value = .57
        shader['Roughness'].default_value = .29
    if kind == 'wood':
        # 沿った木目。箱ごとの UV や外部のテクスチャは使わない。
        pos = nt.nodes.new('ShaderNodeNewGeometry')
        scale = nt.nodes.new('ShaderNodeVectorMath')
        scale.operation = 'MULTIPLY'
        scale.inputs[1].default_value = (2.6, 42, 56)
        noise = nt.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 1.6
        noise.inputs['Detail'].default_value = 3.5
        noise.inputs['Distortion'].default_value = .27
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        for el, t, gain in zip(ramp.color_ramp.elements, (.28,.7), (.74,1.14)):
            el.position = t
            el.color = (*(v*gain for v in base), 1)
        nt.links.new(pos.outputs['Position'], scale.inputs[0])
        nt.links.new(scale.outputs[0], noise.inputs['Vector'])
        nt.links.new(noise.outputs['Fac'], ramp.inputs[0])
        nt.links.new(ramp.outputs[0], shader['Base Color'])
    if kind in ('bulb', 'sky', 'leaf'):
        mat.cycles.emission_sampling = 'NONE'
        shader['Emission Color'].default_value = (*base, 1)
        shader['Emission Strength'].default_value = dict(bulb=5, sky=1.42, leaf=.24)[kind]
    return mat


def assemble():
    """面取りの幅と塗装ごとにまとめ、準備時に何千個もオブジェクトを作らない。"""
    sides = ((3,2,1,0), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7))
    for (color, edge), vertices in _parts.items():
        mesh = bpy.data.meshes.new(color)
        faces = [tuple(n+i for i in face) for n in range(0,len(vertices),8) for face in sides]
        mesh.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(color, mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(finish(color))
        if color.startswith(('sky:', 'leaf:')):
            obj.visible_shadow = obj.visible_diffuse = False
        if edge:
            bevel = obj.modifiers.new('木口', 'BEVEL')
            bevel.width = edge*UNIT
            bevel.segments = 2
            bevel.harden_normals = True
    _parts.clear()
