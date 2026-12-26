"""背景牆與立體字。"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
ONLY = set(sys.argv[1:]); want = lambda *n: not ONLY or any(x in ONLY for x in n)

if want('wall'):
    # 老廟的湖水綠灰泥牆，前方成串燈泡失焦成光斑。中央留白給小人
    s = reset(warm=False, strength=.12, world='#27444a'); s.cycles.samples = 64; rng = np.random.default_rng(12)
    w = Mat('wall'); w.set(Roughness=.95, Specular_IOR_Level=.15); a = w.noise(.012, 9, .68, .5); b = w.noise(.05, 6, .6); e = w.math('ADD', w.math('MULTIPLY', a, .8), w.math('MULTIPLY', b, .22)); hole = w.ramp(e, [(.585, 0.), (.6, 1.)]); x, y, z = w.xyz()
    br = w.n('ShaderNodeTexBrick', i_Scale=.018, i_Mortar_Size=.012, i_Color1=srgb('#7c3a26'), i_Color2=srgb('#5e2a1d'), i_Mortar=srgb('#8c8375')); mp = w.n('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.radians(-90), 0, 0); w.l(w.co, mp.inputs[0]); w.l(mp.outputs[0], br.inputs['Vector'])
    pl = w.ramp(w.noise(.02, 8, .7), [(.3, '#1f5d66'), (.55, '#3f8488'), (.8, '#64a3a0')]); st = w.ramp(w.noise(.022, 6, .7, 1, stretch=(1.6, 1, .16)), [(.45, 0.), (.75, .75)]); pl = w.mix(st, pl, '#4b4a3a', 'MULTIPLY'); w.color(w.mix(hole, pl, br.outputs[0])); w.bump(w.math('MULTIPLY', hole, -1.0), .8, 5); w.bump(b, .5, 3); w.bump(w.noise(.4, 5), .3, .8)
    bpy.ops.mesh.primitive_plane_add(size=3000, location=(0, 260, 200), rotation=(math.radians(90), 0, 0)); o = bpy.context.object; o.data.materials.append(w.m)
    # 簷下木樑與兩側柱
    wd = Mat('wd'); wd.set(Roughness=.6, Coat_Weight=.15); g = wd.noise(.06, 6, .6, 1.5, stretch=(.1, 1, 1)); wd.color(wd.ramp(g, [(.3, '#1f0d09'), (.7, '#59201a')])); wd.bump(g, .4, 3)
    def box(c, h, m): bpy.ops.mesh.primitive_cube_add(size=2, location=c); o = bpy.context.object; o.scale = h; b = o.modifiers.new('b', 'BEVEL'); b.width = 3; b.segments = 3; o.data.materials.append(m); return o
    box((0, 200, 640), (1500, 60, 46), wd.m)
    for sx in (-1, 1): box((sx * 560, 210, 200), (40, 40, 600), wd.m)
    # 神龕光：中央暖光打在牆上
    area((0, 60, 60), 200, 1.5e6, '#ffcf9a', (0, 260, 230)); area((0, -200, 700), 500, 2.6e6, '#ffe2c0', (0, 260, 200))
    for sx in (-1, 1): area((sx * 420, 40, 420), 80, .7e6, '#ff7a45', (sx * 420, 260, 360))
    def bulb(p, r, col, e):
        m = Mat('bu'); m.l(m.n('ShaderNodeEmission', i_Color=srgb(col), i_Strength=e).outputs[0], m.out.inputs[0]); return ball(p, r, m.m)
    cable = plain('cab', '#0c0c0e', .8)
    for (x0, z0, x1, z1, sag, y, n) in ((-900, 560, 120, 610, 120, 40, 15), (-60, 612, 920, 540, 130, 70, 14), (-820, 470, 860, 500, 150, 150, 22)):
        pts = [(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t - sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, 40)]; tube(pts, 1.4, cable)
        for i in range(n): t = (i + .5) / n; bulb((x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t - sag * 4 * t * (1 - t) - 9), 5.5, ['#ffc77a', '#ffb45c', '#ffdca4'][i % 3], 26)
    red = plain('lan', '#c21d10', .5, sss=.4); red.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = srgb('#ff3a18'); red.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.1
    for x in (-330, -470, 350, 490): ball((x, 120, 500 + 10 * math.sin(x)), 44, red, (1, 1, .85)); ball((x, 120, 456 + 10 * math.sin(x)), 5, plain('g', '#d9a13a', .3, 1.0))
    # 牆邊供燭
    for i in range(9):
        for sx in (-1, 1): x = sx * (250 + i * 62 + rng.uniform(-12, 12)); h = rng.uniform(18, 48); bpy.ops.mesh.primitive_cylinder_add(radius=9, depth=h, location=(x, 170, -30 + h / 2)); bpy.context.object.data.materials.append(plain('cd', '#a31810', .5, sss=.4)); bulb((x, 170, -30 + h + 11), 5, '#ffab4a', 45)
    box((0, 190, -50), (1500, 60, 20), wd.m)
    cam = bpy.data.cameras.new('c'); o = link(bpy.data.objects.new('c', cam)); o.location = (0, -900, 270); o.rotation_euler = (math.radians(90), 0, 0); cam.sensor_width = 36; cam.lens = 30; cam.shift_y = .0; cam.dof.use_dof = True; cam.dof.focus_distance = 900; cam.dof.aperture_fstop = .0085; cam.clip_end = 9000
    cam.dof.use_dof = False; s.camera = o; s.render.film_transparent = False; s.render.resolution_x = int(1600 * Q); s.render.resolution_y = int(1000 * Q)
    s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '16'; s.render.filepath = f'{OUT}/wall.exr'; bpy.ops.render.render(write_still=True)
    develop()

def develop():
    """失焦：在線性光下以圓形光圈卷積。燈泡先從底圖挖掉再單獨糊開，才會是乾淨的一片光斑"""
    from scipy.signal import fftconvolve; from scipy.ndimage import binary_dilation, gaussian_filter; from PIL import Image
    im = bpy.data.images.load(f'{OUT}/wall.exr'); W, H = im.size; q = W / 1600; px = np.array(im.pixels[:], np.float32).reshape(H, W, 4)[::-1, :, :3]
    def lens(a, r): n = int(r) + 2; Y, X = np.mgrid[-n:n + 1, -n:n + 1]; d = np.hypot(X, Y); k = np.clip(r - d + .5, 0, 1) * (1 + .45 * np.clip(d / r, 0, 1) ** 8); k /= k.sum(); p = np.pad(a, ((n, n), (n, n), (0, 0)), 'edge'); return np.stack([fftconvolve(p[..., c], k, 'valid') for c in range(a.shape[2])], -1)
    lamp = binary_dilation(px[..., 1] > 1.2, iterations=max(2, int(3 * q))); hot = np.where(lamp[..., None], px, 0); keep = (~lamp).astype(np.float32)[..., None]
    base = lens(px * keep, 9 * q) / np.maximum(lens(keep, 9 * q), .02)
    b = base * .95 + lens(hot, 24 * q) * .28 + gaussian_filter(hot, (46 * q, 46 * q, 0)) * .5
    b = np.where(b < .6, b, .6 + .4 * np.tanh((b - .6) / .4)); b = np.clip(b, 0, 1); o8 = np.where(b <= .0031308, b * 12.92, 1.055 * b ** (1 / 2.4) - .055); o8 += np.random.default_rng(1).normal(0, .006, o8.shape[:2])[..., None]
    Image.fromarray((np.clip(o8, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/wall.png'); json.dump({'x': -800, 'y': -500, 'w': 1600, 'h': 1000}, open(f'{OUT}/wall.json', 'w')); print('SHOT wall', flush=True)

WORDS = {'burst0': ('啪！', 92, 'ivory'), 'burst1': ('碰！', 92, 'red'), 'burst2': ('痛！', 92, 'ivory'), 'burst3': ('嘿！', 92, 'red'), 'burst4': ('爽！', 92, 'ivory'), 'crit': ('正中！', 88, 'gold'), 'air': ('攔截！', 88, 'blue'), 'final': ('啪！', 150, 'red'),
    'call-round1': ('第 1 回合', 78, 'ivory'), 'call-round2': ('第 2 回合', 78, 'ivory'), 'call-round3': ('第 3 回合', 78, 'ivory'), 'call-go': ('打！', 150, 'red'), 'call-timeup': ('時間到', 92, 'ivory'), 'call-fever': ('火力全開', 88, 'gold'), 'call-charge': ('狂拍蓄力', 84, 'gold'),
    'call-thanks': ('貴人相助', 58, 'gold'), 'call-oops': ('打到貴人了', 58, 'ivory'), 'call-miss': ('揮空', 34, 'ivory'), 'call-broke': ('斷了', 40, 'ivory')}
for name, (text, size, kind) in WORDS.items():
    if not want('words', name): continue
    reset(strength=.6, key=0, rim=0, warm=False); area((-260, -420, 380), 260, 9e6, '#fff0da'); area((300, -200, 200), 240, 4e6, '#ffc890'); area((0, -300, -360), 260, .8e6, '#ff9a60')
    face = {'ivory': plain('iv', '#fff3dc', .28, var='#f3dfba', coat=.6), 'red': plain('rd', '#a8120a', .22, var='#7f0b06', coat=.9), 'gold': plain('go', '#ffc94f', .3, .9, bump=.05), 'blue': plain('bl', '#1565ab', .24, var='#0f4a80', coat=.9)}[kind]
    gold = plain('gd', '#f2bd4e', .3, 1.0, bump=.05); back = plain('bk', '#2a0906', .5, coat=.4)
    from PIL import Image, ImageDraw, ImageFont; from scipy.ndimage import distance_transform_edt as edt, map_coordinates
    k = size / 90; SS = 6; f = ImageFont.truetype(FONT, int(size * SS)); x0, y0, x1, y1 = f.getbbox(text); pad = int(16 * k * SS); im = Image.new('L', (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)); ImageDraw.Draw(im).text((pad - x0, pad - y0), text, font=f, fill=255)
    m = np.array(im) > 127; sd = (edt(~m) - edt(m)) / SS; hw, hh = im.width / SS / 2, im.height / SS / 2
    d2 = lambda P: map_coordinates(sd, [(hh - P[2]) * SS, (P[0] + hw) * SS], order=1, mode='nearest').astype(np.float32)
    st = max(.45, .62 * k); box = ((-hw, hw), (-9 * k, 13 * k), (-hh, hh)); a = solid(lambda P: smax(d2(P) - .5 * k, np.abs(P[1]) - 6 * k, 3.2 * k), box, st, face); a.data.materials.append(gold)
    nr = np.empty(len(a.data.polygons) * 3); a.data.polygons.foreach_get('normal', nr); a.data.polygons.foreach_set('material_index', (np.abs(nr[1::3]) < .8).astype(np.int32))
    solid(lambda P: smax(d2(P) - 6 * k, np.abs(P[1] - 7 * k) - 4 * k, 2 * k), box, st, back)
    root = link(bpy.data.objects.new('r', None))
    for o in bpy.data.objects:
        if o.type == 'MESH': o.parent = root
    root.rotation_euler = (math.radians(-7), math.radians(-5), math.radians(9)); W, Hh = 2 * hw + 2 * hh * .1, 2 * hh + 2 * hw * .09
    shoot(name, (-W / 2, -Hh / 2, W, Hh), min(4.5, 1100 / W))
