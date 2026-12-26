"""拖鞋、貴人、供桌、燈籠、蠟燭。"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
ONLY = set(sys.argv[1:]); want = lambda *n: not ONLY or any(x in ONLY for x in n)
from props_outline import SOLE

if want('slipper'):
    reset(strength=.4)
    foam = Mat('foam'); foam.set(Roughness=.62, Specular_IOR_Level=.35, Subsurface_Weight=.15, Subsurface_Scale=3.0); x, y, z = foam.xyz()
    zig = foam.math('PINGPONG', x, 5.0); rib = foam.math('SINE', foam.math('MULTIPLY', foam.math('ADD', z, foam.math('MULTIPLY', zig, .75)), 1.55)); rib = foam.math('SMOOTH_MIN', rib, .5, .4)
    dirt = foam.ramp(foam.noise(.05, 6, .65), [(.38, '#f4f2ea'), (.8, '#d3cab6')]); foot = foam.math('MULTIPLY', foam.noise(.035, 2), 1); foam.color(foam.mix(foam.math('MULTIPLY', foam.math('SUBTRACT', 1, foam.math('ADD', foam.math('MULTIPLY', rib, .5), .5)), .28), dirt, '#8f9096', 'MULTIPLY')); foam.bump(rib, .7, .9); foam.bump(foam.noise(1.6, 4), .12, .4)
    blue = Mat('blue'); blue.set(Roughness=.45, Coat_Weight=.15, Specular_IOR_Level=.45); x, y, z = blue.xyz()
    blue.color(blue.ramp(blue.noise(.06, 5, .6), [(.3, '#1767ad'), (.8, '#0f4c86')])); blue.bump(blue.noise(2.2, 3), .12, .3)
    white = plain('wh', '#f4f3ee', .42, coat=.12, bump=.1, bscale=2); mid = plain('mid', '#2f7fc4', .55, bump=.15, bscale=1.5)
    f = lambda grow: (lambda P: smax(poly2d(P, SOLE) + 1.6 - grow, np.abs(P[1] - 0) - 5.2, 2.6))
    solid(f(0), ((-33, 33), (-9, 9), (-66, 66)), .55, foam.m)
    solid(lambda P: smax(poly2d(P, SOLE) + 1.2, np.abs(P[1] - 5.4) - 3.0, 1.6), ((-33, 33), (0, 11), (-66, 66)), .6, mid)
    # 鞋帶：跨過前掌的拱形寬帶
    def strap(z0, z1, lift, mat, edge=0):
        n, k = 44, 12; vs = []; fs = []
        for j in range(k + 1):
            v = j / k; z = z0 + (z1 - z0) * v; half = 29.5 + 1.0 * math.sin((z - 6) / 44 * math.pi)
            for i in range(n + 1): u = i / n * 2 - 1; a = u * math.pi / 2; vs.append((half * math.sin(a) * 1.0, 3.5 - (24 + lift) * math.cos(a) ** .62 * (1 - .22 * (1 - v)) , z + 4.5 * (1 - u * u) - 2))
        for j in range(k):
            for i in range(n): a = j * (n + 1) + i; fs.append((a, a + 1, a + n + 2, a + n + 1))
        me = bpy.data.meshes.new('st'); me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', np.ones(len(fs), bool)); o = link(bpy.data.objects.new('st', me)); me.materials.append(mat)
        so = o.modifiers.new('t', 'SOLIDIFY'); so.thickness = 2.6; so.offset = 0; b = o.modifiers.new('b', 'BEVEL'); b.width = .9; b.segments = 3; b.limit_method = 'ANGLE'; return o
    strap(3, 39, 0, blue.m); strap(8.5, 14, 1.0, white); strap(18.5, 24, 1.0, white); strap(28.5, 34, 1.0, white)
    shoot('slipper', (-42, -70, 84, 144), 7)

if want('noble'):
    reset(strength=.42); gl = dict(coat=.9)
    skin = plain('skin', '#f3d2b0', .32, var='#e9bf98', **gl); red = plain('red', '#c4261a', .28, var='#8f140c', bump=.06, **gl); blk = plain('blk', '#17171c', .38, coat=.25); gold = plain('gold', '#f0bd50', .36, 1.0, bump=.08); wht = plain('wht', '#f7f4ec', .3, var='#e2dccd', **gl); pink = plain('pink', '#e58a80', .4, **gl)
    robe = lambda P: smin(smax(ell(P, (0, 0, -40), (44, 30, 72)), -(P[2] + 69), 5), smin(cap(P, (-22, -4, 12), (-40, -16, -8), 13, 15), cap(P, (22, -4, 12), (40, -16, -8), 13, 15), .1), 9)
    r = solid(robe, ((-62, 62), (-36, 34), (-74, 34)), 1.1, red); at = dep([r])
    for s in (-1, 1): lay([(s * 40, -66), (s * 20, -67), (0, -67.5)], at, gold, 1.8, .2); lay(arc(s * 17, -48, 7, 7, 0, 360, 26), at, gold, .9, .1); lay(arc(s * 17, -48, 3, 3, 0, 360, 14), at, gold, .8, .1)
    lay([(-13, 24), (0, 12), (13, 24)], at, gold, 2.0, .2); lay([(-34, -36), (0, -38), (34, -36)], at, gold, 2.4, .2)
    for s in (-1, 1): ball((s * 24, -36, -19), 7.5, skin); lay(arc(s * 38, -8, 11, 15, 100 if s > 0 else -80, 260 if s > 0 else 80, 14), at, gold, 1.0, .1)
    # 元寶
    solid(lambda P: smin(smax(ell(P, (0, -38, -14), (28, 11, 17)), -ell(P, (0, -38, 1), (22, 13, 12)), 2.5), ell(P, (0, -38, -13), (11.5, 9, 9.5)), 3), ((-31, 31), (-52, -24), (-34, 8)), .7, gold)
    solid(lambda P: smin(ell(P, (0, -2, 45), (27, 23, 27)), ell(P, (0, -4, 34), (24, 19, 17)), 6), ((-31, 31), (-28, 24), (14, 75)), .9, skin); at = dep([bpy.data.objects['s.002'] if 's.002' in bpy.data.objects else bpy.context.scene.objects[-1]])
    for s in (-1, 1): lay(arc(s * 10.5, 44, 5.6, 4.2, 20, 160), at, blk, .9, .1); lay([(s * 5, 53), (s * 11, 55.5), (s * 17, 52)], at, wht, 1.5, .1); ball((s * 17.5, at(s * 17.5, 36) + 1.6, 36), 4.6, pink, (1, .5, .75)); ball((s * 27, 0, 42), 5, skin, (.6, .8, 1.2))
    ball((0, at(0, 40) - .6, 39.5), 3.2, skin, (1.1, 1, .85)); lay(arc(0, 34, 5.5, 3.4, 200, 340), at, plain('mo', '#a3281c', .4), .9, .1)
    solid(lambda P: smin(cap(P, (0, -19, 25), (0, -31, -6), 12.5, 2.4) + .75 * np.sin(P[0] * 1.5 + np.sin(P[2] * .25) * .9), np.minimum(cap(P, (-2, -25, 32.5), (-15, -22, 27), 2.6, 1.3), cap(P, (2, -25, 32.5), (15, -22, 27), 2.6, 1.3)), 1), ((-19, 19), (-46, 0), (-12, 40)), .55, wht)
    solid(lambda P: smax(smin(ell(P, (0, 0, 57), (30, 26, 9)), smin(ell(P, (0, 4, 72), (20, 18, 23)), ell(P, (0, -1, 62), (27.5, 25.5, 15)), 3), 5), -(P[2] - 53), 2), ((-33, 33), (-29, 29), (48, 100)), .9, blk)
    for s in (-1, 1): solid(lambda P: smax(ell(P, (s * 47, 4, 61), (26, 3, 6.5)), -1e3 * (np.abs(P[0]) - 22), .1), ((-76, 76), (0, 8), (52, 70)), .7, blk); tube([(s * 28, .5, 61), (s * 48, .3, 62.4), (s * 67, 1, 61.5)], .9, gold)
    ball((0, -21, 74), 6.2, plain('jade', '#3aa58c', .12, coat=1)); tube([(6.8 * math.cos(t), -20.5, 74 + 6.8 * math.sin(t)) for t in np.linspace(0, 6.283, 30)], 1.1, gold); tube([(-29, -8, 56), (-18, -23, 55), (0, -27.5, 54.6), (18, -23, 55), (29, -8, 56)], 1.5, gold)
    shoot('noble', (-78, -104, 156, 184), 5, tilt=4)

if want('mat'):
    reset(strength=.4); area((0, -500, 700), 300, 2.4e6, '#ffe6c0'); top = Mat('cut'); top.set(Roughness=.6, Coat_Weight=.12, Coat_Roughness=.4); x, y, z = top.xyz(); r = top.math('SQRT', top.math('ADD', top.math('POWER', x, 2), top.math('POWER', y, 2)))
    rr = top.math('ADD', r, top.math('MULTIPLY', top.noise(.03, 5, .55), 22)); ring = top.math('ADD', top.math('MULTIPLY', top.math('SINE', top.math('MULTIPLY', rr, 2.1)), .5), .5); ang = top.math('ARCTAN2', y, x); crack = top.noise(2.4, 4, .6, vec=None, stretch=(1, 1, 1))
    c = top.ramp(ring, [(.0, '#8a5f36'), (.5, '#b98f5c'), (1.0, '#c59c68')]); c = top.mix(top.math('MULTIPLY', top.math('LESS_THAN', r, 26), .3), c, '#b06a34', 'MULTIPLY'); c = top.mix(top.ramp(top.noise(.03, 5), [(.45, 0.), (.8, .55)]), c, '#6d4526', 'MULTIPLY'); top.color(c); top.bump(ring, .25, .6); top.bump(crack, .2, .6)
    bark = Mat('bark'); bark.set(Roughness=.95); n = bark.noise(.13, 6, .7, 1.2, stretch=(1, 1, .35)); bark.color(bark.ramp(n, [(.3, '#24150c'), (.7, '#6d4a2c')])); bark.bump(n, 1.0, 5)
    N = 240; rng = np.random.default_rng(5); ph = rng.uniform(0, 6.28, 6); rad = lambda t: 57.5 + 1.1 * math.sin(3 * t + ph[0]) + .8 * math.sin(7 * t + ph[1]) + .3 * math.sin(17 * t + ph[2])
    ringv = lambda k, z: [((rad(6.2832 * i / N) + k) * math.cos(6.2832 * i / N), (rad(6.2832 * i / N) + k) * math.sin(6.2832 * i / N), z) for i in range(N)]
    vs = ringv(-3.6, 0) + ringv(-2.4, -.5) + ringv(0, -2.5) + ringv(1.2, -9) + ringv(0, -17); me = bpy.data.meshes.new('m'); fs = [tuple(range(N))] + [(a * N + i, (a + 1) * N + i, (a + 1) * N + (i + 1) % N, a * N + (i + 1) % N) for a in range(4) for i in range(N)]
    me.from_pydata(vs, [], fs); me.update(); o = link(bpy.data.objects.new('m', me)); me.materials.append(top.m); me.materials.append(bark.m)
    for i, p in enumerate(me.polygons): p.material_index = 0 if i <= N else 1; p.use_smooth = i > 0
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT')
    shoot('mat', (-63, -20, 126, 44), 6, tilt=15.7)

if want('candle'):
    reset(strength=.35); wax = plain('wax', '#8f0f0a', .36, sss=.35, coat=.2, bump=.1, bscale=.25); brass = plain('brass', '#c8963a', .3, 1.0, bump=.12); rng = np.random.default_rng(3)
    drips = [(a, rng.uniform(8, 34), rng.uniform(1.8, 3)) for a in np.linspace(3.3, 6.1, 8)]
    def wx(P):
        d = smax(np.sqrt(P[0] ** 2 + P[1] ** 2) - 12.4 - .6 * np.sin(P[2] * .13 + 1), np.abs(P[2] - 29) - 30, 2.5); d = smax(d, -ell(P, (0, -1, 61), (9.5, 9.5, 6)), 2)
        for a, L, r in drips: d = smin(d, cap(P, (12.2 * math.cos(a), 12.2 * math.sin(a), 58), (13 * math.cos(a), 13 * math.sin(a), 58 - L), r * .8, r * 1.25), 1.5)
        return d
    solid(wx, ((-17, 17), (-17, 17), (-3, 63)), .55, wax); tube([(0, 0, 55), (.3, -.5, 61), (1.2, -.6, 65)], .9, plain('wick', '#120c0a', .9))
    for z, r, h in ((-1, 21, 1.5), (-6, 9, 5), (-11, 17, 2.4)): bpy.ops.mesh.primitive_cylinder_add(vertices=80, radius=r, depth=h * 2, location=(0, 0, z)); o = bpy.context.object; b = o.modifiers.new('b', 'BEVEL'); b.width = 1.2; b.segments = 4; bpy.ops.object.shade_smooth(); o.data.materials.append(brass)
    l = bpy.data.lights.new('f', 'POINT'); l.energy = 5e4; l.color = srgb('#ff9a3c')[:3]; l.shadow_soft_size = 4; o = link(bpy.data.objects.new('f', l)); o.location = (0, -4, 74)
    shoot('candle', (-24, -78, 48, 98), 6, tilt=12)

if want('lanternA', 'lanternB'):
    from PIL import Image, ImageDraw, ImageFont
    for n, ch in (('lanternA', '消'), ('lanternB', '氣')):
        if not want(n): continue
        reset(strength=.3); im = Image.new('RGB', (1024, 512), '#8c0f0a'); d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, 300); d.text((512, 262), ch, font=f, fill='#f7c04a', anchor='mm', stroke_width=3, stroke_fill='#f7c04a'); im.save(f'{OUT}/tex-{n}.png')
        silk = Mat('silk'); silk.set(Roughness=.6, Sheen_Weight=.3); tx = silk.n('ShaderNodeTexImage', image=bpy.data.images.load(f'{OUT}/tex-{n}.png')); uv = silk.n('ShaderNodeUVMap'); silk.l(uv.outputs[0], tx.inputs[0])
        weave = silk.noise(2.2, 3, .6); c = silk.mix(silk.math('MULTIPLY', weave, .5), tx.outputs[0], '#5e0905', 'MULTIPLY'); silk.color(c); lw = silk.n('ShaderNodeLayerWeight', i_Blend=.35); g = silk.math('POWER', silk.math('SUBTRACT', 1, lw.outputs['Facing']), 1.8); em = silk.mix(1.0, tx.outputs[0], '#ff8a4a', 'MULTIPLY'); silk.l(em, silk.b.inputs['Emission Color']); silk.l(silk.math('MULTIPLY', g, .8), silk.b.inputs['Emission Strength'])
        N, K = 168, 40; vs = []; uvs = []; fs = []
        for j in range(K + 1):
            v = j / K; a = -math.pi / 2 + math.pi * (.1 + .8 * v); r0 = 33 * math.cos(a) ** .72; z = 28 * math.sin(a) / math.sin(math.pi * .4)
            for i in range(N + 1): t = 2 * math.pi * i / N; rib = 1 - .045 * (abs(math.sin(t * 12)) ** .5 < .55); r = r0 * (1 - .05 * abs(math.cos(t * 12)) ** 6); vs.append((-r * math.sin(t), r * math.cos(t), z)); uvs.append((((i / N) * 2 - .5) , v))
        for j in range(K):
            for i in range(N): a = j * (N + 1) + i; fs.append((a, a + 1, a + N + 2, a + N + 1))
        me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); u = me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            for li in p.loop_indices: u.data[li].uv = uvs[me.loops[li].vertex_index]
        me.polygons.foreach_set('use_smooth', np.ones(len(fs), bool)); o = link(bpy.data.objects.new('l', me)); me.materials.append(silk.m); o.location = (0, 0, -38)
        o.rotation_euler[2] = 0
        gold = plain('gold', '#d9a13a', .28, 1.0, bump=.1); wood = plain('wood', '#2a120b', .4, coat=.4)
        for i in range(24):
            t = 2 * math.pi * (i + .5) / 24
            tube([(-1.004 * 33 * math.cos(a) ** .72 * math.sin(t), 1.004 * 33 * math.cos(a) ** .72 * math.cos(t), -38 + 28 * math.sin(a) / math.sin(math.pi * .4)) for a in np.linspace(-math.pi * .4, math.pi * .4, 14)], .42, plain('rib', '#7a120a', .6))
        for z, r, h, m in ((-8.5, 16.5, 2.6, wood), (-5, 13, 1.4, gold), (-67.5, 16.5, 2.6, wood), (-71, 13, 1.4, gold)): bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=h * 2, location=(0, 0, z)); c = bpy.context.object; b = c.modifiers.new('b', 'BEVEL'); b.width = .9; b.segments = 3; bpy.ops.object.shade_smooth(); c.data.materials.append(m)
        cord = yarn_mat('cord', '#e8b03a', '#8a5a10'); tube([(0, 0, -4), (0, 0, 30)], 1.0, cord); ball((0, 0, -76), 3.6, plain('bead', '#1f8f78', .15, coat=1)); rng = np.random.default_rng(1)
        for i in range(60): a, r = rng.uniform(0, 6.283), 4.6 * math.sqrt(rng.uniform(0, 1)); tube([(r * .5 * math.cos(a), r * .5 * math.sin(a), -79), (r * math.cos(a), r * math.sin(a), -87), (r * 1.15 * math.cos(a), r * 1.15 * math.sin(a), -103 + rng.uniform(-1.5, 1.5))], .42, cord)
        shoot(n, (-36, -26, 72, 132), 6, tilt=-4)

if want('table'):
    # 供桌桌面：舊紅漆木。左右鏡射即可無縫延伸
    reset(warm=False, strength=.5, world='#7d7568'); area((0, -700, 520), 900, 7e6, '#ffdcae'); area((0, 900, 300), 1100, .9e6, '#ff9d58'); m = Mat('lac'); m.set(Coat_Weight=.55, Coat_Roughness=.18, Specular_IOR_Level=.4)
    g = m.noise(.05, 7, .62, 1.4, stretch=(.13, 1.2, 1)); fine = m.noise(.5, 5, .6, .4, stretch=(.04, 1.6, 1)); wear = m.ramp(m.math('ADD', m.math('MULTIPLY', m.noise(.018, 6, .7), .75), m.math('MULTIPLY', fine, .3)), [(.56, 0.), (.64, 1.)])
    c = m.ramp(m.math('ADD', m.math('MULTIPLY', g, .6), m.math('MULTIPLY', fine, .4)), [(.3, '#33070a'), (.7, '#7c140e')]); m.color(m.mix(m.math('MULTIPLY', wear, .75), c, '#5c3420')); m.l(m.math('ADD', .28, m.math('MULTIPLY', wear, .4)), m.b.inputs['Roughness']); m.bump(m.math('ADD', g, m.math('MULTIPLY', fine, .5)), .22, 2)
    T = math.radians(15.7); D = 44 / math.sin(T)
    top = solid(lambda P: rbox(P, (0, 0, -8), (400, D / 2, 8), 3), ((-306, 306), (-D / 2 - 4, D / 2 + 4), (-18, 2)), 2.0, m.m); top.modifiers.clear()
    shoot('table', (-300, -22, 600, 60), 3, tilt=15.7)

if want('apron'):
    # 桌圍：絨布垂褶，下緣金穗；一個週期 200
    reset(warm=False, strength=.45, world='#8a7a6a'); area((-260, -420, 330), 220, 7e6, '#ffe0bd'); area((330, -300, 120), 200, 1.6e6, '#8fd0c4', (0, 0, -80)); m = Mat('vel'); m.set(Roughness=.8, Sheen_Weight=1.0, Sheen_Roughness=.35, Sheen_Tint=srgb('#ff7a5a')); m.color(m.ramp(m.noise(.08, 4), [(.2, '#6a0b08'), (.9, '#85110d')])); m.bump(m.noise(2.6, 3), .25, .5)
    n, k = 480, 60; vs = []; fs = []; q = 2 * math.pi / 200
    fold = lambda x, v: (7 * math.sin(4 * q * x) + 3.5 * math.sin(2 * q * x + 1.1) + 2.6 * math.sin(7 * q * x + .4)) * (.35 + .65 * v)
    for j in range(k + 1):
        v = j / k
        for i in range(n + 1): x = -300 + 600 * i / n; vs.append((x, -fold(x, v), -170 * v))
    for j in range(k):
        for i in range(n): a = j * (n + 1) + i; fs.append((a, a + n + 1, a + n + 2, a + 1))
    me = bpy.data.meshes.new('v'); me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', np.ones(len(fs), bool)); link(bpy.data.objects.new('v', me)); me.materials.append(m.m)
    # 上緣：金線織帶與流蘇
    gold = cloth('br', '#e0a637', '#7d4f0e', .9, .3, .6, dirtiness=.25); gy = yarn_mat('gy', '#efb63e', '#85560f')
    band = solid(lambda P: rbox(P, (0, 0, -8), (310, 1.2, 8), 1), ((-302, 302), (-3, 3), (-18, 2)), 1.0, gold); band.location[1] = -15
    for z in (-1.5, -14.5): tube([(-302, -17, z), (302, -17, z)], 1.1, gy)
    for i in range(-15, 15): x = i * 20 + 10; tube([(x - 6, -17, -8), (x - 3, -17.4, -3.8), (x, -17.4, -8), (x + 3, -17.4, -12.2), (x + 6, -17, -8)], .95, gy)
    rng = np.random.default_rng(9); T = [[(rng.uniform(-2.2, 2.2), rng.uniform(-2, 2), rng.uniform(-1.5, 1.5), rng.uniform(-1.2, 1.2)) for _ in range(15)] for _ in range(20)]
    for i in range(-30, 31):
        x = i * 10 + 5; ball((x, -17, -18), 2.3, gy); tube([(x - 2.3, -18.5, -20.6), (x, -20, -20.8), (x + 2.3, -18.5, -20.6)], .7, gy)
        for a, b, c, d in T[i % 20]: tube([(x + a * .5, -17 + b * .5, -19), (x + a, -17 + b, -27), (x + a * 1.2 + d * .5, -17 + b, -36 + c)], .5, gy)
    shoot('apron', (-100, 0, 200, 170), 4)
