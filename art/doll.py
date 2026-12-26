"""布偶小人：麻布、紅布背心、符紙、棉線五官。"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
ONLY = set(sys.argv[1:])
want = lambda *n: not ONLY or any(x in ONLY for x in n)
PX = 6
def mats():
    global LINEN, RED, GOLD, THREAD, BLACK, SHOE, SOLE, REDT
    LINEN = cloth('linen', '#d9c29a', '#93754a', 1.2, .8); RED = cloth('red', '#a81f17', '#5c0a07', 1.0, 1.0, dirt='#3a0a08', dirtiness=.4)
    GOLD = yarn_mat('gold', '#f0b93a', '#8a5a10'); THREAD = yarn_mat('thr', '#7a5530', '#3f2810'); BLACK = yarn_mat('blk', '#2b2523', '#0a0807')
    REDT = yarn_mat('redt', '#d8311f', '#7d120a'); SHOE = cloth('shoe', '#3a3a44', '#101014', .9, .4, dirtiness=.2); SOLE = cloth('sole', '#f4ecd8', '#b9a47c', .8, .2)

HEAD_BOX = (-36, -57, 74, 70)
def head_solid(): return solid(lambda P: smin(ell(P, (0, 0, 23.5), (29, 21, 27)), ell(P, (0, 0, 11), (24.5, 18, 14)), 7) + lumpy(P, .55, .13, 1) + pucker(P, -3, amp=.9, reach=6) + pucker(P, 51, amp=.5, reach=4, n=11), ((-34, 34), (-24, 24), (-9, 56)), .7, LINEN)

if want('head'):
    reset(); mats(); h = head_solid(); at = dep([h])
    sew(arc(0, 23, 25.6, 24.6, 60, 120), at, THREAD, .5); sew(arc(0, 22, 26.4, 24.6, 190, 350, 30), at, THREAD, .5)
    shoot('head', HEAD_BOX, PX)

FBOX = (-34, -32, 68, 64)   # 表情貼圖，原點在頭心
def faces():
    B, R = BLACK, REDT; eye = plain('eye', '#0d0b0b', .12, coat=1); white = plain('w', '#f6f0e2', .35, coat=.6); blush = plain('bl', '#e07a78', 1); felt = cloth('felt', '#c9261d', '#8d120c', .7, .3); tear = plain('tear', '#9fd4ee', .04, coat=1, Transmission_Weight=.55, IOR=1.33); tooth = plain('to', '#fbf5e6', .3, coat=.5)
    def btn(x, z, r=5.0, y=0):
        s = AT(x, z); o = ball((x, s - 1.0, z), r, eye, (1, .55, 1)); return o
    def wide(x, z, r=7, p=2.3, dx=0, dz=0): s = AT(x, z); ball((x, s - .4, z), r, white, (1, .42, 1)); ball((x + dx, s - .4 - r * .36, z + dz), p, eye, (1, .55, 1)); lay(arc(x, z, r, r, 0, 360, 30), AT, B, .7, .5)
    def cheeks():
        for x in (-18.5, 18.5): lay([(x - 2.6, 13.6), (x - .8, 17)], AT, R, .7); lay([(x, 13.6), (x + 1.8, 17)], AT, R, .7)
    def spiral(x, z): lay([(x + (0.7 + i * .29) * math.cos(i * .55), z + (0.7 + i * .29) * math.sin(i * .55)) for i in range(25)], AT, B, .95)
    # 座標：頭心在 z=23
    H = 23
    def smug(): cheeks(); btn(-11.5, H + 1.5); btn(11.5, H + 1.5); lay([(-20, H + 12), (-13, H + 11), (-6, H + 7.5)], AT, B, 1.35); lay([(20, H + 13), (13, H + 12), (7, H + 9)], AT, B, 1.35); lay([(-7, H - 13), (-1, H - 15.5), (6, H - 14.5), (12, H - 10), (14, H - 7.5)], AT, B, 1.15)
    def blink(): cheeks(); lay(arc(-11.5, H + 3.5, 6, 4, 200, 340), AT, B, 1.2); lay(arc(11.5, H + 3.5, 6, 4, 200, 340), AT, B, 1.2); lay([(-20, H + 11), (-13, H + 10), (-6, H + 7)], AT, B, 1.35); lay([(20, H + 12), (13, H + 11), (7, H + 8)], AT, B, 1.35); lay([(-7, H - 13), (-1, H - 15.5), (6, H - 14.5), (12, H - 10), (14, H - 7.5)], AT, B, 1.15)
    def tongue(x, z, l=8):
        s = AT(x, z); solid(lambda P: smax(cap(P, (x, s, z + 1), (x + .5, s - 1.6, z - l + 4), 4.0, 4.4), np.abs(P[1] - s + .9) - 1.5, 1), ((x - 7, x + 7), (s - 6, s + 4), (z - l - 3, z + 7)), .35, felt); lay([(x, z), (x + .3, z - l + 4)], lambda a, b: s - 2.4, THREAD, .35)
    def taunt(): cheeks(); wide(-11.5, H + 2, 7.4, 2.7, 1); lay([(5.5, H + 5), (11, H + 2), (17, H + 1.4)], AT, B, 1.35); lay([(5.5, H - 2), (11, H + 1), (17, H + 1.4)], AT, B, 1.35); lay([(-20, H + 14), (-12, H + 16), (-6, H + 13)], AT, B, 1.3); lay(arc(0, H - 6, 13, 8.5, 188, 352, 20), AT, B, 1.2); tongue(2, H - 13.5, 9)
    def hurt(): cheeks(); [lay([(s * 18, H + 7), (s * 7.5, H + 1.8), (s * 18, H - 3.4)], AT, B, 1.35) for s in (-1, 1)]; [lay([(s * 19, H + 15.5), (s * 8, H + 10.5)], AT, B, 1.35) for s in (-1, 1)]; lay([(-12, H - 13), (-8, H - 9.5), (-4, H - 13), (0, H - 9.5), (4, H - 13), (8, H - 9.5), (12, H - 13)], AT, B, 1.2)
    def shock(): cheeks(); wide(-11.8, H + 3, 7.6, 1.9); wide(11.8, H + 3, 7.6, 1.9); [lay([(s * 19, H + 16), (s * 9, H + 17.5)], AT, B, 1.3) for s in (-1, 1)]; o = AT(0, H - 13); ball((0, o + 1.2, H - 13.5), 5, eye, (1, .5, 1.15)); lay(arc(0, H - 13.5, 5.2, 6, 0, 360, 26), AT, B, .9, .7)
    def dizzy(): cheeks(); spiral(-12, H + 3); spiral(12, H + 3); lay(arc(0, H - 9, 10, 5, 190, 350, 16), AT, B, 1.2); tongue(3.5, H - 13, 9)
    def cry():
        for s in (-1, 1):
            lay(arc(s * 12, H + 1, 6.4, 4.8, 20, 160), AT, B, 1.35); lay([(s * 19, H + 10), (s * 8, H + 13.5)], AT, B, 1.3)
            for k, (z, r) in enumerate(((-3, 2.6), (-10, 3.2), (-17.5, 2.6))): y = AT(s * (13 + k * .7), H + z, -8); ball((s * (13 + k * .7), y - .8, H + z), r, tear, (.85, .7, 1.35))
        o = AT(0, H - 11); ball((0, o + 1, H - 12), 6.6, eye, (1.1, .45, .95)); lay(arc(0, H - 12, 7.4, 6.4, 0, 360, 30), AT, B, 1.0, .6); tongue(0, H - 12, 6)
    def scared():
        cheeks(); wide(-11.6, H + 2, 6.4, 1.8, 0, -1); wide(11.6, H + 2, 6.4, 1.8, 0, -1); [lay([(s * 20, H + 9.5), (s * 10, H + 14.5)], AT, B, 1.35) for s in (-1, 1)]
        o = AT(0, H - 12); solid(lambda P: rbox(P, (0, o, H - 12), (10, 1.6, 4), 1.5), ((-12, 12), (o - 3, o + 3), (H - 18, H - 6)), .4, tooth); lay([(-10, H - 12), (10, H - 12)], lambda a, b: o - 1.5, B, .5)
        for x in (-6.6, -3.3, 0, 3.3, 6.6): lay([(x, H - 8.4), (x, H - 15.6)], lambda a, b: o - 1.5, B, .45)
        lay([(-10, H - 8), (10, H - 8), (11, H - 12), (10, H - 16), (-10, H - 16), (-11, H - 12), (-10, H - 8)], lambda a, b: o - 1.0, B, .8)
    return dict(smug=smug, blink=blink, taunt=taunt, hurt=hurt, shock=shock, dizzy=dizzy, cry=cry, scared=scared)
for n in ('smug', 'blink', 'taunt', 'hurt', 'shock', 'dizzy', 'cry', 'scared'):
    if not want('face', 'face-' + n): continue
    reset(); mats(); h = head_solid(); AT = dep([h]); faces()[n](); catcher([h]); shoot('face-' + n, FBOX, PX, pivot=(0, 0, 23))

if want('body'):
    reset(); mats()
    def torso(P):
        X, Y, Z = P; w = 21.5 + (30 - Z) * .125; q = np.abs(X) / w; d = np.sqrt((np.maximum(np.abs(X) - (w - 11), 0)) ** 2 + (np.maximum(np.abs(Y) - 5, 0) * .95) ** 2) - 11
        return smax(d, np.abs(Z + 3) - 34, 9) + lumpy(P, .9, .11, 3) + np.clip((-Z - 8) / 26, 0, 1) * .9 * np.sin(X * .55 + np.sin(Z * .1))
    b = solid(torso, ((-34, 34), (-22, 22), (-42, 36)), .7, RED); at = dep([b])
    # 交領：兩條織帶
    band = cloth('band', '#f2e6c8', '#b59a66', .8, .2)
    for s, y in ((1, .4), (-1, 1.4)):
        p = [np.array((-s * 14.5, 31.)), np.array((-s * 5, 22.)), np.array((s * 2.5, 16.5))]
        for o, r, m in ((0, 2.7, band), (3.1, .6, GOLD), (-3.1, .6, GOLD)): t = lay([(q[0] + o * .75 * s, q[1] + o * .66) for q in p], at, m, r, -.6 + y * .7)
    sew([(-29, -30.5), (0, -31.5), (29, -30.5)], at, GOLD, .7, 3.4, 1.6); lay([(-30, -33.5), (0, -34.4), (30, -33.5)], at, GOLD, .9, .1)
    # 符紙：微翹、有纖維，兩支大頭針固定
    pm = Mat('fu'); pm.set(Roughness=.85, Specular_IOR_Level=.2); fib = pm.noise(1.1, 6, .7, stretch=(1, 1, .15)); c = pm.ramp(pm.math('ADD', pm.math('MULTIPLY', fib, .6), pm.math('MULTIPLY', pm.noise(.05, 4), .5)), [(.3, '#d99a2e'), (.75, '#f7cf6a')]); pm.color(c); pm.bump(fib, .25, .6); pm.bump(pm.noise(.12, 3, .5, .8), .5, 3)
    me = bpy.data.meshes.new('fu'); nx, nz = 24, 30; vs = []; fs = []; W, HH = 19.5, 24.5; cz = -9
    sm = lambda x, z: min(at(x + d, z) for d in (-2, 0, 2)) - 1.1
    curl = lambda u, v: 5.5 * max(0, -v - .5) ** 2 * (1 + .5 * u) + .3 * math.sin(u * 5 + v * 3)
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx * 2 - 1, j / nz * 2 - 1; e = .35 * math.sin(i * 1.9 + j * .3) * (abs(u) > .99) + .3 * math.sin(j * 1.7) * (abs(v) > .99)
            y = sm(u * W, cz + v * HH) - curl(u, v); vs.append((u * W + e, y, cz + v * HH + e * .6))
    for j in range(nz):
        for i in range(nx): a = j * (nx + 1) + i; fs.append((a, a + 1, a + nx + 2, a + nx + 1))
    me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', np.ones(len(fs), bool)); o = link(bpy.data.objects.new('fu', me)); me.materials.append(pm.m); so = o.modifiers.new('t', 'SOLIDIFY'); so.thickness = .5
    red = plain('cin', '#b01c10', .8); fr = lambda a, b: sm(a, b) - curl(a / W, (b - cz) / HH) - .5
    lay([(-16, 12), (16, 12), (16, -30), (-16, -30), (-16, 12)], fr, red, .38, -.12)
    pin = plain('pin', '#d8311f', .12, coat=1)
    for x in (-15, 15): ball((x, sm(x, 12.4) - 1.2, 12.4), 2.1, pin)
    hd = ball((0, -3, 54), 28, RED, (1, .8, 1)); hd.visible_camera = False
    shoot('body', (-38, -38, 78, 86), PX)

if want('arm'):
    reset(); mats()
    a = solid(lambda P: smin(cap(P, (0, 0, 0), (0, -1, -21), 7.2, 6.4), smin(ell(P, (-.5, -1, -31), (10, 7.5, 9.5)), cap(P, (-7, -2, -25), (-10, -3, -23), 3.2, 3), 3), 4) + lumpy(P, .35, .2, 2) + pucker(P, -21, amp=.5, reach=3.5), ((-17, 14), (-14, 12), (-44, 12)), .55, LINEN)
    sl = solid(lambda P: smax(cap(P, (0, 0, 1), (0, -.5, -20), 8.7, 9.6), -(P[2] + 17.5), 1) + lumpy(P, .8, .2, 5), ((-13, 13), (-13, 13), (-20, 13)), .55, RED); at = dep([a, sl])
    lay([(-9.6, -16.6), (0, -17.6), (9.6, -16.6)], at, GOLD, 1.0, .1); lay(arc(2.5, -29, 5.4, 6.5, 200, 285, 8), at, THREAD, .5)
    shoot('arm', (-15, -13, 32, 62), PX)
if want('leg'):
    reset(); mats()
    a = solid(lambda P: cap(P, (0, 0, 2), (0, 0, -30), 8.8, 7.0) + lumpy(P, .5, .2, 4) + pucker(P, -25, amp=.6, reach=5), ((-12, 12), (-12, 12), (-42, 13)), .55, LINEN)
    sh = solid(lambda P: smax(smin(ell(P, (4, -3, -36), (13.5, 11, 8.5)), ell(P, (-3, 0, -33), (9.5, 9.5, 8)), 4), -(P[2] + 40), 1.5), ((-15, 20), (-17, 13), (-44, -22)), .5, SHOE)
    so = solid(lambda P: smax(smin(ell(P, (4.2, -3, -39), (14.6, 12, 12)), ell(P, (-3, 0, -39), (10.4, 10.5, 12)), 4), np.abs(P[2] + 40.4) - 1.9, 1), ((-16, 21), (-18, 14), (-45, -36)), .5, SOLE); at = dep([sh, a])
    lay(arc(-1, -25, 8.6, 3.4, 190, 350, 14), at, REDT, .8, .1); sew([(-8, 6), (-7, -8), (-6.6, -22)], dep([a]), THREAD, .45)
    hem = ball((0, -30, 20), 14, RED, (2, .6, 1)); hem.visible_camera = False
    shoot('leg', (-16, -13, 36, 62), PX)
if want('tuft'):
    reset(); mats(); rng = np.random.default_rng(4)
    for i in range(15):
        a = -1.05 + 2.1 * i / 14 + rng.normal(0, .07); L = 19 + rng.uniform(-3, 5); x0 = a * 5.5; y0 = rng.uniform(-4, 4)
        tube([(x0 + math.sin(a * (0.5 + t * .8)) * L * t + math.sin(t * 5 + i) * 1.0, y0 - t * 2 * math.sin(i), -3 + math.cos(a * (.4 + t)) * L * t) for t in np.linspace(0, 1, 9)], 1.55, BLACK, taper=lambda t: 1 - .25 * t)
    tube([(-6, -5, 0), (0, -7, -.8), (6, -5, 0), (6, 4, 0), (-6, 4, 0), (-6, -5, 0)], 1.5, REDT); tube([(-6, -5, 2.4), (0, -7, 1.6), (6, -5, 2.4)], 1.5, REDT)
    shoot('tuft', (-28, -30, 56, 38), PX)
if want('brad'):
    reset(); br = plain('br', '#d8a63c', .28, 1.0, bump=.15); ball((0, 0, 0), 3.7, br, (1, .6, 1)); tube([(4 * math.cos(t), .6, 4 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 24)], .55, br); shoot('brad', (-6, -6, 12, 12), 8)
if want('lump'):
    reset(); m = plain('cot', '#fbf6ea', 1, sss=.3, Sheen_Weight=1.0); rng = np.random.default_rng(2); C = [(rng.normal(0, 4.2), rng.normal(0, 2.5), 5 + rng.normal(0, 4.2), rng.uniform(3, 5)) for _ in range(16)]
    def f(P):
        d = ell(P, (0, 0, 3), (8, 6, 8))
        for x, y, z, r in C: d = smin(d, ell(P, (x, y, z), (r, r, r)), 1.6)
        return d + .5 * np.sin(P[0] * 1.9 + P[2]) * np.sin(P[2] * 2.1 + P[1]) * np.sin(P[1] * 1.7 + 2)
    solid(f, ((-16, 16), (-13, 13), (-10, 21)), .4, m)
    for i in range(70): a = rng.uniform(0, 6.28); r = rng.uniform(6, 9); x, z = r * math.cos(a), 5 + r * math.sin(a); tube([(x, 0, z), (x + rng.normal(0, 1) + 2.4 * math.cos(a), -2, z + 2.4 * math.sin(a)), (x + 4.4 * math.cos(a + .6), -2, z + 4.4 * math.sin(a + .6)), (x + 5 * math.cos(a + 1.1), -1, z + 5 * math.sin(a + 1.1))], .16, m)
    shoot('lump', (-15, -20, 30, 28), PX)
if want('plaster'):
    reset(); m = cloth('pl', '#e2ae78', '#b27c48', .55, .1, dirtiness=.15); pad = cloth('pad', '#ecc79c', '#c99a66', .8, .2, dirtiness=0)
    for r, y in ((45, 0), (-45, -1.2)):
        o = solid(lambda P: rbox(P, (0, 0, 0), (11.5, .7, 4), .65), ((-13, 13), (-2, 2), (-5, 5)), .3, m); o.rotation_euler[1] = math.radians(r); o.location[1] = y
        p = solid(lambda P: rbox(P, (0, -.5, 0), (3.6, .8, 3.2), .5), ((-5, 5), (-2, 2), (-5, 5)), .3, pad); p.rotation_euler[1] = math.radians(r); p.location[1] = y
    shoot('plaster', (-13, -13, 26, 26), PX)
if want('patch'):
    reset(); m = cloth('pa', '#7fc3b2', '#2f7a6c', .95, .3); t = yarn_mat('w', '#fff3d8', '#b89a68'); o = solid(lambda P: rbox(P, (0, 0, 0), (10, .8, 9), .7) + .25 * np.sin(P[2] * 2.2) + .25 * np.sin(P[0] * 2), ((-12, 12), (-2.5, 2.5), (-11, 11)), .3, m); at = dep([o])
    for x in (-6, -2, 2, 6): [lay([(x, s * 11), (x + .4, s * 6.8)], lambda a, b: -1.3, t, .6) for s in (-1, 1)]
    for z in (-5, -1, 3): [lay([(s * 12, z), (s * 7.8, z + .4)], lambda a, b: -1.3, t, .6) for s in (-1, 1)]
    for o in [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]: o.rotation_euler[1] = math.radians(9)
    shoot('patch', (-14, -13, 28, 26), PX)
if want('crease'):
    reset(); mats(); m = plain('cot', '#fbf6ea', 1, bump=.8, bscale=.9, Sheen_Weight=1.0); P0 = [(-16, 16), (-9, 11), (-12, 3), (-4, -4), (-7, -13)]
    for w, mt, y in ((2.9, m, 0),): tube([(x, y, z) for x, z in P0], w, mt, taper=lambda t: .25 + math.sin(math.pi * t))
    for i, (a, b) in enumerate(zip(P0, P0[1:])):
        for k in (.25, .7): x, z = a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k; tube([(x - 5, -1.5, z - 1.6), (x, -4, z), (x + 5, -1.5, z + 1.6)], .6, BLACK)
    shoot('crease', (-26, -34, 52, 70), PX)
