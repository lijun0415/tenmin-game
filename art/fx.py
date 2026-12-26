"""煙塵、火焰、光暈、鞋印、紙屑：以雜訊直接計算。"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np, json, os
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
OUT = os.environ.get('ART_OUT', '/tmp/art'); rng = np.random.default_rng(7)
def noise(n, octs=5, base=4, p=.55):
    o = np.zeros((n, n)); a = 1
    for i in range(octs):
        k = base * 2 ** i; g = rng.random((k + 3, k + 3)); o += a * zoom(g, (n + 8) / k, order=3)[:n, :n] if k < n else 0; a *= p
    return (o - o.min()) / (o.max() - o.min())
def save(name, rgb, a, w, h, ax=.5, ay=.5):
    H, W = a.shape; im = np.zeros((H, W, 4)); im[..., :3] = rgb; im[..., 3] = a; Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.png'); json.dump({'x': -w * ax, 'y': -h * ay, 'w': w, 'h': h}, open(f'{OUT}/{name}.json', 'w'))
def xy(W, H=None): H = H or W; Y, X = np.mgrid[0:H, 0:W]; return (X + .5) / W * 2 - 1, (Y + .5) / H * 2 - 1
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def C(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
N = 256; X, Y = xy(N); R = np.hypot(X, Y)
for i in range(3):
    n = noise(N); d = sm(1.0, .1, R + (n - .5) * .9); sh = gaussian_filter(n, 6); g = np.gradient(sh)[1] * 26 + np.gradient(sh)[0] * 26; c = C('#d9c6a6') + (g[..., None] * -.5); save(f'puff{i}', c, d * (.35 + .65 * n) * .85, 44, 44)
save('spark', C('#ffffff') * .4 + .6 * C('#ffd890'), np.clip(np.exp(-R * R * 26) + .55 * np.exp(-R * R * 5) * sm(1, .55, R) + .5 * np.exp(-np.abs(X * Y) * 900) * sm(.95, .1, R), 0, 1), 32, 32)
save('ember', C('#ff9a3a') + (np.exp(-R * R * 30))[..., None] * np.array([0, .5, .6]), np.clip(np.exp(-R * R * 22) + .35 * np.exp(-R * R * 6) * sm(1, .5, R), 0, 1), 26, 26)
save('glow', C('#ffb45a'), np.exp(-R * R * 4.2) * sm(1, .6, R), 128, 128)
save('ring', C('#fff2dc'), np.exp(-((R - .82) / .055) ** 2) * .75 + .28 * sm(.35, .8, R) * sm(.86, .8, R), 132, 132)
sX, sY = xy(32, 256); save('streak', C('#fff0cc'), np.exp(-(sX / (.12 + .3 * (1 - np.abs(sY)))) ** 2 * 2) * (1 - np.abs(sY)) ** .8, 7, 60)
sX, sY = xy(256, 80); r = np.hypot(sX, sY); save('shadow', C('#120706'), .78 * sm(1, .15, r), 130, 38)
# 火焰：內焰偏白、外焰橘，底部微藍
F = 384; X, Y = xy(192, F); t = (1 - Y) / 2
for i in range(3):
    n = noise(F, 4, 3)[:, :192]; wob = (n - .5) * .5 * t ** 1.4; w = .06 + .62 * np.sin(np.pi * np.clip(t * .94 + .04, 0, 1) ** .62) ** 1.25 * (1 - t) ** .32; d = np.abs(X + wob) / np.maximum(w, 1e-3); a = sm(1.12, .55, d) * sm(0, .05, t) * sm(1, .86, t); core = sm(.85, .1, d) * sm(.0, .16, t) * sm(.86, .35, t)
    c = C('#ff7a18') * (1 - core[..., None]) + C('#fff1c0') * core[..., None]; bl = sm(.09, .02, t)[..., None]; c = c * (1 - bl) + C('#ff6a2a') * bl; a = a * (1 - .55 * sm(.16, .02, t)); save(f'flame{i}', c, np.clip(a, 0, 1) * .97, 28, 56, .5, .95)
# 紙屑與棉絮
for i, col in enumerate(('#e2a93a', '#b3231a', '#efe0bd')):
    X, Y = xy(96); n = noise(96, 5, 6); an = .35 * (i - 1); u, v = X * np.cos(an) + Y * np.sin(an), -X * np.sin(an) + Y * np.cos(an); e = (n - .5) * .22; m = sm(.02, -.02, np.maximum(np.abs(u) - .78 + e, np.abs(v) - .58 + e)); fold = np.where(v + .5 * u > .1, .72, 1.08); c = C(col) * ((fold * (.82 + .36 * n))[..., None]); save(f'scrap{i}', c, m, 14, 14)
X, Y = xy(128); R = np.hypot(X, Y); n = noise(128, 6, 5, .7); a = sm(.95, .2, R + (n - .5) * 1.1); save('scrap3', C('#f7f0e0') * (.78 + .3 * gaussian_filter(n, 2))[..., None], a * (.5 + .5 * n), 18, 18)
# 水滴
X, Y = xy(96, 150); t = (Y + 1) / 2; w = .72 * np.sin(np.pi * np.clip(t, 0, 1) ** 1.9) ** .7 * (t < 1); d = np.abs(X) / np.maximum(w, .02); a = sm(1.04, .9, d); hl = np.exp(-(((X + .22) / .13) ** 2 + ((Y - .3) / .2) ** 2)); rim = sm(.5, 1, d); save('drop', C('#8cc3dc') * (.75 + .25 * rim)[..., None] + hl[..., None] * .9 + (.18 * sm(.2, .9, Y) * sm(1, .4, d))[..., None], a * (.5 + .4 * rim + .5 * hl), 11, 17, .5, .55)
# 揮動殘影
X, Y = xy(320, 256); th = np.arctan2(Y - 1.0, X + 1.0); rr = np.hypot(X + 1.0, Y - 1.0); n = zoom(rng.random((1, 64)), (256, 5), order=3)[:256, :320]; band = sm(1.05, 1.25, rr) * sm(1.98, 1.7, rr); ln = .65 + .35 * np.sin(rr * 46 + 2 * np.sin(rr * 9)); save('swoosh', C('#eef6ff'), band * ln * sm(-1.5, -.15, th) * sm(.05, -.12, th) * .62, 180, 144, .5, .35)
# 鞋印：灰塵壓出的鋸齒紋
from props_outline import SOLE
from PIL import ImageDraw
k = 7; W, H = 64 * k, 132 * k; im = Image.new('L', (W, H)); ImageDraw.Draw(im).polygon([((x + 32) * k, (66 - z) * k) for x, z in SOLE], fill=255); m = gaussian_filter(np.array(im) / 255., 2); inner = gaussian_filter((np.array(im) / 255.), 14)
Y, X = np.mgrid[0:H, 0:W] / k; zig = np.abs((X % 10) - 5); rib = sm(-.1, .5, np.sin((Y + zig * .75) * 1.0)); n = noise(H, 6, 6)[:H, :W]; a = m * (.25 + .75 * rib) * sm(.22, .72, n + .15) * (1.15 - .45 * inner); save('print', C('#3a2114'), np.clip(a, 0, 1) * .78, 64, 132)
# 火力圖示用的炭火與暗角
X, Y = xy(512); R = np.hypot(X * .86, Y * .94); save('vignette', C('#0a0405'), sm(.55, 1.38, R) * .86, 512, 512)
print('SHOT fx')
