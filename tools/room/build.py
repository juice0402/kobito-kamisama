"""Blender 4.3。プロジェクトの根で blender -b -t 8 -P tools/room/build.py -- tall または -- wide。"""
import sys
from pathlib import Path
from math import radians, degrees, atan, hypot
from random import Random
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from blocks import UNIT, group, box, assemble, linear, OAK, MAPLE, WALNUT
from blocks import TINTS, GOLD, RED, BLUE, INDIGO, ORANGE, AQUA, MINT, CREAM, NAVY
from toys import lamp, fort, kit, spool, bear, bot, rocket, train, plane, brick, books, cube, plant, pencils, star, cog, stamp, BRASS

rng = Random(34)


def window(x):
    # 壁に本当に開口を設ける。窓格子とカーテンの影を机に落とす。
    a, b = x-53, x
    middle = (a+b)/2
    wall = '70bcb7'
    for l, r in ((-175,a),(b,175)):
        box((l+r)/2,1,47,r-l,2,102,wall)
    for z in (6,82):
        box(middle,1,z,53,2,16 if z == 6 else 34,wall)
    for i in range(-24,25):
        box(6*i,-.35,5.3,5.94,.87,10.6,'367782')
    box(0,-.65,11,295,1.86,1.67,'396576')
    box(0,-1.1,12,295,1.2,.6,MAPLE)
    for u in (a,b):
        box(u,-.68,39.5,3.43,3.65,54.1,OAK)
        box(u,-2.32,39.5,2.26,.9,52.5,MAPLE)
    for z in (14.52,64.5):
        box(middle,-1,z,56.8,4,3.45,OAK)
        box(middle,-3.1,z,56,1.6,1.44,MAPLE)
    for u in (a+18,b-18):
        box(u,-1,39.5,1.47,2,47,CREAM)
    box(middle,-1,40,52,2.23,1.51,CREAM)
    box(middle,-4.45,15,59.2,12,1.71,MAPLE)
    box(middle,-4.66,13.98,58.5,10,1.08,OAK)
    # 窓の外の空・雲とブロックの木立
    box(middle,42,17,92,1,110,'sky:239cef',0)
    for u,z in ((-40,39),(-19,26),(-61,29),(-30,17)):
        for dx,dz,w,h in ((0,0,23,2.1),(0,2,15,3),(-1,4.4,8,2)):
            box(u+dx,38,z+dz,w,2,h,'sky:fff7cc')
    for i in range(110):
        u = rng.uniform(a-8,b+3)
        z = rng.uniform(-2,11)+max(0,10-abs(u-a-7)*.6)
        box(u,rng.uniform(16,33),z,5,6,rng.randrange(3,8),
            'leaf:'+rng.choice(['93cc43','86bf44','c0dc46','499e58','40a683']))
    box(middle,-3.75,68,62,1.14,1.28,BRASS)
    for i in range(13):
        u = a+i*4.26
        box(u,-4,66.22,.67,1.6,3.5,CREAM)
    for xx,s in ((b,-1),(a,1)):
        for j in range(3):
            for k in range(10):
                dx = [0,0,1,2,3,4,5,6,7,7][k]
                u = xx+s*(j*3.28-.8+dx*.46)
                box(u,-5.7-j%2*1.05,19.3+k*5,3.38,2.25,5.09,['239f9d','59cbbd','258f99'][j])
            box(xx+s*(j*3.28+.47),-5.85-j%2*1.05,26.9,3.46,2.55,2.5,GOLD)
        box(xx+s*4,-8,26.86,2.57,1.4,2.74,BRASS)
    for xx,sign in ((a,1),(b,-1)):
        for i in range(5):
            u = xx+sign*(1.45+2.5*i)
            for z in (18.7,21):
                if i < 3:
                    box(u,-8.05,z,.93,.22,.82,'7dd9c4')
            for k in range(3):
                box(u,-8.05,41+k*6+i%2*3,.94,.3,.94,'89d9c1')
        with group(xx+sign*3.8,-8.66,26.98,size=.42):
            star('ffe474')
    with group(x-11,-6.36,15.9,7,.84):
        plant('df663b', True)
    with group(a+16,-6.5,15.9,-8,.92):
        plant(CREAM)


def dust(x):
    # 日差しを受ける小さな木くず。室内の舞う粒も静止画に含める。
    for i in range(36):
        u,v = x+rng.uniform(-31,5), rng.uniform(-31,-2)
        z = rng.uniform(4,57)
        r = rng.choice((.11,.16,.23,.38))
        box(u,v,z,r,r,r,'bulb:fff598',0)
        if i%8 == 0:
            box(u,v,z,r*.62,r*.5,r*5,'bulb:fff7c0',0)
            box(u,v,z,r*3.5,r*.5,r*.62,'bulb:fff7c0',0)


def cabinet(x):
    box(x+27,-.85,32.3,54,1.7,64.6,'wood:915036')
    for i in (0,26,53):
        box(x+i,-7.55,32.3,1.88,14.6,64.6,OAK)
        box(x+i,-14.9,32.3,1.44,.36,64.5,MAPLE)
    for level in (2,19.1,41,63.9):
        box(x+26.5,-7.83,level-1.14,54.9,15,2.23,OAK,.19)
        box(x+26.5,-15.54,level-.85,55,.92,1.5,'wood:e6964f',.11)
        box(x+26.5,-15.97,level-.31,55,.35,.34,MAPLE)
    with group(x+11,-9,19.1,-10,1.09):
        bear()
    with group(x+19,-8.8,19.1,-3,.81):
        books([AQUA,CREAM,RED])
    with group(x+8.5,-8.8,41,-12,.806):
        rocket()
    with group(x+15.6,-8.8,41,0,1.02):
        books([GOLD, MINT, BLUE, NAVY])
    with group(x+11,-9,2,-9,1.06):
        train()
    with group(x+33,-8,41,0,1.17):
        plant('ef8c35',True)
    with group(x+46,-9,41,0,1.18):
        cube(RED)
    with group(x+46,-9,50,13,1.11):
        cube(BLUE)
    with group(x+42,-9,19.1,-14,1.02):
        bot()
    with group(x+28.2,-8.8,19.1,0,.92):
        books([RED,ORANGE,GOLD,CREAM])
    for i,c in enumerate([AQUA, 'ef7659']):
        at = x+33.6+i*12
        box(at,-8,7.6,11,12,11.2,c)
        box(at,-8,13.4,11.77,12.7,1.53,CREAM)
        box(at,-14.1,9.2,5,.37,1.53,NAVY)


def wall(x):
    # ロゴの両脇にひもと旗。中央はパイロットの輪郭が読めるようにする。
    for i in range(19):
        u = (i-9)*5.49 - 1.7
        z = 59+u*u*.013
        slope = -degrees(atan(.026*u))
        with group(u,-18,z,roll=slope):
            box(0,0,0,5.53*hypot(1,.026*u),.48,.45,'6f4938')
            if i%2 == 0:
                box(0,.1,-1.9,.24,.26,3.4,CREAM)
                with group(0,0,-3.8,size=.48):
                    star('bulb:ffb633')
            else:
                for j in range(5):
                    box(0,0,-j-1,6-j,.46,1.03,TINTS[i%5])
                box(0,-.25,-1,6,.13,.36,CREAM)
    with group(-5.2, -.62, 43, roll=-6):
        box(0,0,0,8.9,.26,9.5,'ffedcd')
        box(0,-.17,.62,7.74,.26,7.13,'68cadd')
        with group(0,-.42,.56,size=.63):
            stamp(('..nnnnn..','.nnnnnnn.','nnwnnnwnn','nnwwwwwnn','nwnwwwnwn',
                   'nwwyyywwn','nwwwwwwwn','.wwwwwww.', '.yyy.yyy.'), {'n':NAVY,'w':CREAM,'y':GOLD})
        box(0,-.36,4.5,2.7,.24,1.66,'ffbb3a')
    for i in range(-9,10):
        u = i*4
        if -x+3 < u < x-3:
            for j in range(6):
                box(u,-.11,16+j*4,.43,.31,.43,'3f8786')
    with group(5,-.65,37,roll=9,size=.95):
        box(0,0,0,13.3,.17,13,'ffe7b7')
        stamp_color = {'o':GOLD, 'b':BLUE, 'r':RED, 'a':'56b875'}
        with group(0,-.18,0,size=.79):
            stamp(('..r........o.', '..rr......ooo','..r........o.', '.bbb.........',
                   'bbbbbb....r..','.ooo....bbb..','.obo...bbbbb.', '.ooo...ooooo.',
                   '.oooaaa.oobo.', 'aaaaaaaaaaaaa'), stamp_color)
        box(0,-.5,6,1.19,.78,1.23,RED)


def table(side):
    # 板の隙間と、細かな木目のある天板。
    box(0,-94,-2.25,337,198,2.1,WALNUT)
    for i in range(15):
        box(0,-6.5-i*13,-.66,330,12.95,1.32,
            'wood:'+['dfa064','e6a969','eab06e','e5a05c','dda05f'][i%5], .077)
    with group(-side+1.5,-17,0,6,.94):
        pencils()
    with group(-side-16,-14,0,-5):
        for i,c in enumerate([RED,CREAM,BLUE]):
            with group(0,0,i*3,angle=5*i):
                box(0,0,1.5,17,11,2.5,'ffdfab')
                for z in (.25,2.75):
                    box(0,0,z,18,12,.47,c)
                box(0,-5.87,1.5,18,.65,2.85,c)
                for a in (-1,1):
                    box(7.28*a,-6.2,1.5,.46,.15,2.78,CREAM)
    with group(side+4,-25,0,-17):
        cube(GOLD)
    with group(side+12,-24,0,9):
        cube(AQUA)
    with group(side+9,-24,7.6,-8):
        cube(RED)
    for px, py, col, a in ((-side+3,-32,RED,17),(side-3,-35,MINT,-21),
                            (-side-9,-54,GOLD,8),(side+7,-58,BLUE,-13)):
        with group(px,py,0,a):
            brick(col, 2, 2)
    with group(side+12,-72,.08,-11):
        box(0,0,0,50,40,.16,'20878b')
        for a in range(-11,12):
            box(a*2,0,.09,.031,36,.02,'87dcc8',0)
        for j in range(-9,10):
            box(0,j*2,.09,46,.031,.02,'87dcc8',0)
        for at,c in ((-8,RED),(-4,ORANGE)):
            box(at,0,1,1.97,18,1.8,c)
            box(at,-10,1,1.48,2,1.5,MAPLE)
            box(at,-11.6,1,.87,1.2,.87,c)
        with group(-17,-6,.08,22):
            cog()
    with group(-side,-75,.24,16):
        box(0,0,0,38,33,.43,'2a73a2')
        with group(0,0,.235,pitch=-90):
            stamp(('.....w.....','....www....','...w...w...','..w.....w..','..wwwwwww..','..w..w..w..',
                   '..w.....w..','.ww.....ww.','w.wwwwwww.w','w.........w'),{'w':CREAM},.1)
        for i in (-1,1):
            box(i*17,0,.236,.22,29,.08,CREAM)
            box(0,i*14.5,.236,34,.24,.08,CREAM)
            for j in range(4):
                box(11*i,3*j,.26,6,.16,.06,'89dfff')
                box(7*i,-10+j,.26,2,.28,.06,'89dfff')
    for x,y in ((-side+5,-52),(side,-45),(-side-5,-40),(side+16,-34)):
        with group(x,y,0,x,.8):
            cog()


def workshop():
    # 横に広い時だけ見える、作りかけのお城と道具。
    with group(-78,-22,0,12,1.2):
        fort()
    with group(86,-22,0,-12,1.13):
        lamp()
    with group(64,-35,0,-16,1.15):
        kit()
    with group(-86,-50,0,13,1.25):
        train()
    for i, c in enumerate(TINTS):
        with group(-58-i*6,-35-i*2,0,15*(i+1),1.3):
            brick(c, 2, 1+i%2)
    for i,c in enumerate([RED, MINT, GOLD]):
        with group(63+8*i,-49-i%2*6,0,i*15):
            spool(c)
    for a in (-1, 1):
        with group(97*a,-2,31):
            box(0,0,6,35,3.6,40,OAK)
            box(0,-2,6,32,1.5,37,'42827e')
            for i in range(9):
                for j in range(8):
                    box(-12+i*3,-2.88,-8+j*4,.56,.26,.56,NAVY)
            with group(4,-5,8,roll=-20):
                box(0,0,0,2.8,2,18,'b4d2ce')
                box(0,0,8,8,2,3,'b4d2ce')
                for x in (-3,3):
                    box(x,0,11,2,2,4,'b4d2ce')
                box(0,0,-5.8,3.17,2.2,8,RED)
            with group(-7,-4,5,roll=11):
                box(0,0,2,1.38,1.4,15,CREAM)
                box(0,0,-6,3.56,2.7,9,GOLD)
    light('スタンド', (69,-24,28), (56,-39,0), 3.1, 'ffb539', 14)


def scene(wide):
    x = 21 if wide else 12.5
    window(-x)
    cabinet(x+1)
    dust(-x)
    wall(x)
    table(43 if wide else 29)
    if wide:
        workshop()
    plane_x = -x-(14 if wide else 7.8)
    with group(plane_x,-13,38.7,angle=151,size=.88,pitch=-21,roll=13):
        plane()
    for d in (-3,3):
        box(plane_x+d,-13,59.6,.12,.11,42,'dfd0aa',0)


def light(name, where, aim, energy, color, size, kind='AREA'):
    data = bpy.data.lights.new(name, kind)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(where)*UNIT
    obj.rotation_euler = (Vector(aim)-Vector(where)).to_track_quat('-Z','Y').to_euler()
    data.color = linear(color)
    data.energy = energy
    if kind == 'SUN':
        data.angle = radians(size)
    else:
        data.shape = 'DISK'
        data.size = size*UNIT


def render(wide, quick):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = 24 if quick else 64
    s.cycles.use_denoising = False
    s.cycles.max_bounces = 3
    s.cycles.sample_clamp_indirect = 1.65
    s.cycles.sample_clamp_direct = 5.5
    s.cycles.use_light_tree = False
    s.cycles.use_adaptive_sampling = False
    s.render.resolution_x, s.render.resolution_y = (2016,1152) if wide else (1296,1728)
    s.render.resolution_percentage = 40 if quick else 100
    s.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('工房')
    s.world = w
    w.color = (.154,.224,.451)
    camera = bpy.data.cameras.new('机')
    s.camera = bpy.data.objects.new('机',camera)
    s.collection.objects.link(s.camera)
    camera.sensor_fit = 'VERTICAL'
    camera.lens = camera.sensor_height * (320**2+132**2)**.5 / 144
    s.camera.location = Vector((0,-320,132))*UNIT
    s.camera.rotation_euler = (-s.camera.location).to_track_quat('-Z','Y').to_euler()
    camera.clip_end = 100
    camera.dof.use_dof = True
    camera.dof.focus_distance = 5.98
    camera.dof.aperture_fstop = 3.35
    s.use_nodes = True
    tree = s.node_tree
    start = tree.nodes.get('Render Layers')
    end = tree.nodes.get('Composite')
    glow = tree.nodes.new('CompositorNodeGlare')
    glow.glare_type = 'FOG_GLOW'
    glow.quality = 'HIGH'
    glow.threshold = .89
    glow.size = 7 if quick else 8
    glow.mix = -.34
    hue = tree.nodes.new('CompositorNodeHueSat')
    hue.inputs['Saturation'].default_value = 1.14
    anti = tree.nodes.new('CompositorNodeDespeckle')
    anti.threshold = .07
    anti.threshold_neighbor = .25
    soften = tree.nodes.new('CompositorNodeBlur')
    soften.filter_type = 'GAUSS'
    soften.size_x = soften.size_y = 2 if quick else 3
    tree.links.new(start.outputs['Image'], anti.inputs['Image'])
    tree.links.new(anti.outputs['Image'], soften.inputs['Image'])
    tree.links.new(soften.outputs['Image'], glow.inputs['Image'])
    sun = tree.nodes.new('CompositorNodeSunBeams')
    sun.source = (.237 if wide else .125, .69)
    sun.ray_length = .144
    dust_light = tree.nodes.new('CompositorNodeMixRGB')
    dust_light.blend_type = 'ADD'
    dust_light.inputs[0].default_value = .063
    tree.links.new(glow.outputs['Image'], sun.inputs[0])
    tree.links.new(glow.outputs['Image'], dust_light.inputs[1])
    tree.links.new(sun.outputs[0], dust_light.inputs[2])
    tree.links.new(dust_light.outputs[0], hue.inputs['Image'])
    tree.links.new(hue.outputs['Image'], end.inputs['Image'])
    light('日差し', (-46,45,57), (0,-35,0), 14, 'ffda89', 2.86, 'SUN')
    light('窓', (-47,-.3,51), (1,-30,8), 14, 'ffeece', 42)
    light('天窓', (-59,-49,91), (0,-21,10), 32, 'fff1d9', 60)
    light('反射', (33,-61,44), (8,-5,32), 8, 'ffeddc', 68)
    light('木漏れ日', (-26,-12,31), (6,-10,32), 5.3, 'ffc457', 11)
    scene(wide)
    assemble()
    name = 'atelierWide' if wide else 'atelier'
    if quick:
        s.render.image_settings.file_format = 'PNG'
        s.render.filepath = str(HERE.parents[1]/'tools'/'out'/(name+'.png'))
    else:
        s.render.image_settings.file_format = 'WEBP'
        s.render.image_settings.quality = 91
        s.render.image_settings.color_mode = 'RGB'
        s.render.filepath = str(HERE.parents[1]/'game'/'art'/(name+'.webp'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    assert args[0] in ('tall','wide')
    render(args[0]=='wide', '--preview' in args)
