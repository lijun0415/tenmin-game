"""打小人算圖工具：以遊戲座標（x 向右、y 向下、原點為轉軸）描述物件，用 Cycles 算成去背貼圖。"""
import bpy, math, os, json
import numpy as np
from mathutils import Vector
from skimage import measure

OUT = os.environ.get('ART_OUT', '/tmp/art'); os.makedirs(OUT, exist_ok=True)
Q = float(os.environ.get('ART_Q', '1'))          # 解析度倍率，試算時調小
SPP = int(os.environ.get('ART_SPP', '96'))
FONT = os.environ.get('ART_FONT', '')

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c) + (1,)

# ---------- 場景與燈光 ----------
def reset(world='#8f8a80', strength=.34, warm=True, key=1.0, rim=1.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'
    c.max_bounces = 6; c.transparent_max_bounces = 8; c.caustics_reflective = c.caustics_refractive = False
    s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.filter_size = 1.2 if hasattr(s.render, 'filter_size') else None
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = srgb(world); w.node_tree.nodes['Background'].inputs[1].default_value = strength
    if warm:
        area((-170, -170, 230), 130, 2.0e6 * key, '#ffe6c8'); area((210, 70, 130), 110, 1.5e6 * rim, '#a8d6d2'); area((120, -240, -90), 200, .16e6 * key, '#ff9a5c')
    return s

def area(loc, size, power, color, target=(0, 0, 0)):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = power; l.color = srgb(color)[:3]
    o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); link(o); return o
def link(o): bpy.context.scene.collection.objects.link(o); return o

def shoot(name, box, px, tilt=0.0, bg=False, pivot=(0, 0, 0)):
    """box=(x,y,w,h) 遊戲座標；px=每單位幾像素；tilt=俯視角度（度）"""
    x, y, w, h = box; s = bpy.context.scene
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.clip_end = 5000; cam.sensor_fit = 'HORIZONTAL'; cam.ortho_scale = w
    o = link(bpy.data.objects.new('c', cam)); t = math.radians(tilt)
    cx, cy = x + w / 2, -(y + h / 2); d = 1500
    f = Vector((0, math.cos(t), -math.sin(t))); up = Vector((0, math.sin(t), math.cos(t)))
    o.location = Vector(pivot) + Vector((cx, 0, 0)) + up * cy - f * d; o.rotation_euler = (math.radians(90) - t, 0, 0)
    s.camera = o; s.render.resolution_x = max(2, round(w * px * Q)); s.render.resolution_y = max(2, round(h * px * Q)); s.render.film_transparent = not bg
    s.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
    json.dump({'x': x, 'y': y, 'w': w, 'h': h}, open(f'{OUT}/{name}.json', 'w')); print('SHOT', name, flush=True)

# ---------- 材質 ----------
class Mat:
    """極簡節點組合器"""
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.t = self.m.node_tree; self.b = self.t.nodes['Principled BSDF']
        self.out = self.t.nodes['Material Output']; self._co = None
    def n(self, kind, **kw):
        x = self.t.nodes.new(kind)
        for k, v in kw.items():
            if k.startswith('i_'): x.inputs[k[2:].replace('_', ' ')].default_value = v
            else: setattr(x, k, v)
        return x
    def l(self, a, b): self.t.links.new(a, b)
    def set(self, **kw):
        for k, v in kw.items(): self.b.inputs[k.replace('_', ' ')].default_value = v
        return self
    @property
    def co(self):
        if not self._co: self._co = self.n('ShaderNodeTexCoord').outputs['Object']
        return self._co
    def noise(self, scale, detail=4, rough=.55, dist=0, vec=None, stretch=None):
        v = vec or self.co
        if stretch: mp = self.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; self.l(v, mp.inputs[0]); v = mp.outputs[0]
        x = self.n('ShaderNodeTexNoise', i_Scale=scale, i_Detail=detail, i_Roughness=rough, i_Distortion=dist); self.l(v, x.inputs['Vector']); return x.outputs['Fac']
    def math(self, op, a, b=None, c=None):
        x = self.n('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: self.l(v, x.inputs[i])
        return x.outputs[0]
    def ramp(self, fac, stops):
        x = self.n('ShaderNodeValToRGB'); e = x.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for i, (p, c) in enumerate(stops): e[i].position = p; e[i].color = srgb(c) if isinstance(c, str) else (c, c, c, 1)
        self.l(fac, x.inputs[0]); return x.outputs[0]
    def mix(self, fac, a, b, mode='MIX'):
        x = self.n('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        for i, v in ((0, fac), (6, a), (7, b)):
            if isinstance(v, str): x.inputs[i].default_value = srgb(v)
            elif isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: self.l(v, x.inputs[i])
        return x.outputs[2]
    def color(self, v): self.l(v, self.b.inputs['Base Color']); return self
    def bump(self, h, strength=.5, dist=1.0):
        x = self.n('ShaderNodeBump', i_Strength=strength, i_Distance=dist); self.l(h, x.inputs['Height'])
        prev = self.b.inputs['Normal'].links
        if prev: self.l(prev[0].from_socket, x.inputs['Normal'])
        self.l(x.outputs[0], self.b.inputs['Normal']); return self
    def xyz(self, vec=None):
        s = self.n('ShaderNodeSeparateXYZ'); self.l(vec or self.co, s.inputs[0]); return s.outputs

def cloth(name, base, dark, pitch=1.5, wrinkle=.6, sheen=.35, dirt='#6b4a2c', dirtiness=.35):
    """平織布：經緯凹凸、粗細不均的紗、皺褶與舊漬"""
    m = Mat(name); m.set(Roughness=.92, Sheen_Weight=sheen, Sheen_Roughness=.45, Specular_IOR_Level=.18)
    wob = m.noise(.16, 3); x, y, z = m.xyz(); k = math.pi / pitch
    u = m.math('MULTIPLY', m.math('ADD', x, m.math('MULTIPLY', wob, 3.0)), k); v = m.math('MULTIPLY', m.math('ADD', z, m.math('MULTIPLY', wob, 2.4)), k)
    w = m.math('MULTIPLY', m.math('SINE', u), m.math('SINE', v)); w = m.math('ADD', m.math('MULTIPLY', w, .5), .5)
    slub = m.math('ADD', m.noise(.9, 3, .6, stretch=(.12, .5, 1.3)), m.noise(.9, 3, .6, stretch=(1.3, .5, .12)))
    tone = m.math('ADD', m.math('MULTIPLY', w, .55), m.math('MULTIPLY', m.math('SUBTRACT', slub, .6), 1.0))
    c = m.ramp(tone, [(.0, dark), (.85, base)]); st = m.ramp(m.noise(.045, 5, .65), [(.42, 0.0), (.75, 1.0)])
    c = m.mix(m.math('MULTIPLY', st, dirtiness), c, dirt, 'MULTIPLY'); m.color(c)
    m.bump(m.noise(.085, 3, .5, .6), wrinkle, 5); m.bump(m.math('ADD', w, m.math('MULTIPLY', slub, .8)), .55, .5); return m.m

def plain(name, base, rough=.5, metal=0.0, coat=0.0, bump=0.0, bscale=.5, sss=0.0, var=None, **kw):
    m = Mat(name); m.set(Base_Color=srgb(base), Roughness=rough, Metallic=metal, Coat_Weight=coat, Coat_Roughness=.12, **kw)
    if sss: m.set(Subsurface_Weight=sss, Subsurface_Scale=4.0, Subsurface_Radius=(1, .35, .2))
    if var: m.color(m.ramp(m.noise(.12, 5, .6), [(.35, base), (.7, var)]))
    if bump: m.bump(m.noise(bscale, 5, .6), bump, 1)
    return m.m

# ---------- 造形：隱式曲面 ----------
def grid(box, step):
    ax = [np.arange(a, b + step, step, dtype=np.float32) for a, b in box]; return ax, np.meshgrid(*ax, indexing='ij')
def ell(P, c, r):
    k = np.sqrt(sum(((p - q) / s) ** 2 for p, q, s in zip(P, c, r))); return (k - 1) * min(r)
def cap(P, a, b, ra, rb=None):
    rb = ra if rb is None else rb; a, b = np.array(a, np.float32), np.array(b, np.float32); d = b - a
    t = np.clip(sum((p - q) * e for p, q, e in zip(P, a, d)) / (d @ d), 0, 1)
    return np.sqrt(sum((p - q - t * e) ** 2 for p, q, e in zip(P, a, d))) - (ra + (rb - ra) * t)
def rbox(P, c, h, r):
    q = [np.abs(p - o) - (s - r) for p, o, s in zip(P, c, h)]
    return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def poly2d(P, pts):
    """多邊形平面有號距離（x,z）"""
    X, Z = P[0], P[2]; pts = np.array(pts, np.float32); d = np.full(X.shape, 1e9, np.float32); s = np.zeros(X.shape, bool); j = len(pts) - 1
    for i in range(len(pts)):
        ax, az = pts[i]; bx, bz = pts[j]; ex, ez = bx - ax, bz - az; wx, wz = X - ax, Z - az
        t = np.clip((wx * ex + wz * ez) / (ex * ex + ez * ez + 1e-9), 0, 1); d = np.minimum(d, (wx - ex * t) ** 2 + (wz - ez * t) ** 2)
        c = ((az > Z) != (bz > Z)) & (X < (bx - ax) * (Z - az) / (bz - az + 1e-9) + ax); s ^= c; j = i
    return np.where(s, -1, 1) * np.sqrt(d)

def lumpy(P, amp=1.0, f=.16, seed=0.0):
    """填充棉花的不規則起伏"""
    a, b, c = P[0] * f + seed, P[1] * f + 1.3 * seed, P[2] * f + 2.1 * seed
    return amp * (np.sin(a * 1.7 + np.sin(c * 1.3)) * np.sin(c * 1.9 + np.sin(b)) + .5 * np.sin(a * 3.9 + c * 2.3) * np.sin(c * 4.3 - a * 1.7))
def pucker(P, z0, k=.9, amp=.7, reach=5.0, cx=0.0, n=9):
    """束口處的放射皺褶"""
    return amp * np.exp(-((P[2] - z0) / reach) ** 2) * np.sin(n * np.arctan2(P[1] + 1e-3, P[0] - cx) + (P[2] - z0) * .1)

def solid(f, box, step, mat, name='s'):
    """f(P) 為有號距離；box=((x0,x1),(y0,y1),(z0,z1))，z 向上"""
    ax, P = grid(box, step); v, fc, nr, _ = measure.marching_cubes(f(P), 0, spacing=(step,) * 3)
    v += np.array([b[0] for b in box]); me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], fc[:, ::-1].tolist())
    me.update(); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); o = link(bpy.data.objects.new(name, me)); o.data.materials.append(mat)
    sm = o.modifiers.new('s', 'CORRECTIVE_SMOOTH' if False else 'SMOOTH'); sm.factor = .5; sm.iterations = 4
    return o

def tube(pts, r, mat, name='t', cyclic=False, taper=None):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.use_fill_caps = True; cu.resolution_u = 8
    sp = cu.splines.new('NURBS' if len(pts) > 3 else 'POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1); sp.points[i].radius = 1 if taper is None else taper(i / (len(pts) - 1))
    if len(pts) > 3: sp.order_u = 4; sp.use_endpoint_u = True
    sp.use_cyclic_u = cyclic; o = link(bpy.data.objects.new(name, cu)); cu.materials.append(mat); return o

def dep(objs):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); ev = [o.evaluated_get(dg) for o in objs]
    def at(x, z, default=0.0):
        best = None
        for o in ev:
            inv = o.matrix_world.inverted(); ok, p, *_ = o.ray_cast(inv @ Vector((x, -400, z)), (inv.to_3x3() @ Vector((0, 1, 0))).normalized())
            if ok: y = (o.matrix_world @ p).y; best = y if best is None else min(best, y)
        return default if best is None else best
    return at

def yarn_mat(name, base, dark):
    m = Mat(name); m.set(Roughness=.85, Sheen_Weight=.5, Specular_IOR_Level=.2); x, y, z = m.xyz()
    tw = m.math('SINE', m.math('MULTIPLY', m.math('ADD', m.math('ADD', x, z), m.math('MULTIPLY', y, .6)), 3.1)); tw = m.math('ADD', m.math('MULTIPLY', tw, .5), .5)
    m.color(m.ramp(m.math('ADD', m.math('MULTIPLY', tw, .6), m.math('MULTIPLY', m.noise(1.2, 3), .5)), [(.1, dark), (.8, base)])); m.bump(tw, .5, .5); return m.m

def sew(path, at, mat, r=.55, dash=3.0, gap=1.7, lift=.15):
    """沿平面路徑縫一排針腳，貼著表面"""
    P = [np.array(p, float) for p in path]; seg = [np.linalg.norm(b - a) for a, b in zip(P, P[1:])]; L = sum(seg)
    def loc(s):
        for i, d in enumerate(seg):
            if s <= d or i == len(seg) - 1: return P[i] + (P[i + 1] - P[i]) * (s / d)
            s -= d
    s = 0
    while s + dash * .7 < L:
        pts = []
        for k in range(5): q = loc(min(L, s + dash * k / 4)); pts.append((q[0], at(q[0], q[1]) - lift - r * .7 * math.sin(math.pi * k / 4) + r * .5, q[1]))
        tube(pts, r, mat, 'st'); s += dash + gap
def lay(path, at, mat, r, lift=.2, taper=None, cyclic=False):
    """把一條線貼在表面上（用來繡五官）"""
    P = [np.array(p, float) for p in path]; out = []
    for a, b in zip(P, P[1:]):
        n = max(1, int(np.linalg.norm(b - a) / 1.2)); out += [a + (b - a) * i / n for i in range(n)]
    out.append(P[-1]); return tube([(q[0], at(q[0], q[1]) - lift, q[1]) for q in out], r, mat, 'lay', cyclic, taper)
def arc(cx, cz, rx, rz, a0, a1, n=14): return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cz + rz * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def ball(loc, r, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=loc); o = bpy.context.object; o.scale = scale; bpy.ops.object.shade_smooth(); o.data.materials.append(mat); return o
def catcher(objs):
    for o in objs: o.is_shadow_catcher = True
