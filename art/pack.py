"""把算好的圖縮到實際需要的大小、排成圖集並轉成 WebP，輸出到 src/games/hit/img。"""
import json, os, sys, glob
from PIL import Image
SRC, DST = sys.argv[1], sys.argv[2]; os.makedirs(DST, exist_ok=True)
GROUP = {'doll': (4.5, 88), 'props': (3.2, 86), 'words': (2.4, 84), 'fx': (3.0, 82)}
DOLL = {'head', 'body', 'arm', 'leg', 'tuft', 'lump', 'plaster', 'patch', 'crease', 'print'}; PROPS = {'slipper', 'noble', 'mat', 'candle', 'lanternA', 'lanternB'}; ALONE = {'wall': 1, 'table': 2.5, 'apron': 2.5}
SPECIAL = {'slipper': 4.6, 'vignette': .25, 'glow': 1, 'print': 2.4, 'final': 2.6, 'drop': 4}
names = sorted(os.path.basename(f)[:-5] for f in glob.glob(SRC + '/*.json')); man = {}; bins = {}
def pre(im):  # 去掉全透明像素的雜色，縮放時邊緣才乾淨
    return im
for n in names:
    b = json.load(open(f'{SRC}/{n}.json')); im = Image.open(f'{SRC}/{n}.png')
    if n in ('brad',): continue
    if n in ALONE:
        k = ALONE[n]; im = im.convert('RGB').resize((round(b['w'] * k), round(b['h'] * k)), Image.LANCZOS); im.save(f'{DST}/{n}.webp', quality=80, method=6); man[n] = {**b, 'a': n}; continue
    g = 'doll' if n in DOLL or n.startswith('face-') else 'props' if n in PROPS else 'words' if n.startswith(('burst', 'call-')) or n in ('crit', 'air', 'final') else 'fx'
    k = SPECIAL.get(n, GROUP[g][0]); im = im.convert('RGBa').resize((max(2, round(b['w'] * k)), max(2, round(b['h'] * k))), Image.LANCZOS).convert('RGBA'); bins.setdefault(g, []).append((n, im, b))
for g, items in bins.items():
    items.sort(key=lambda t: -t[1].height); W = 2048 if g in ('words', 'doll') else 1536; PAD = 6; x = y = PAD; row = 0; place = []
    for n, im, b in items:
        if x + im.width + PAD > W: x = PAD; y += row + PAD; row = 0
        place.append((n, im, b, x, y)); x += im.width + PAD; row = max(row, im.height)
    sheet = Image.new('RGBA', (W, y + row + PAD))
    for n, im, b, px, py in place: sheet.paste(im, (px, py)); man[n.replace('-', ':', 1) if n.startswith(('call-', 'face-')) else n] = {**{k: round(v, 2) for k, v in b.items()}, 'a': g, 'f': [px, py, im.width, im.height]}
    sheet.save(f'{DST}/{g}.webp', quality=GROUP[g][1], alpha_quality=92, method=6); print(g, sheet.size, os.path.getsize(f'{DST}/{g}.webp') >> 10, 'KB')
json.dump(man, open(f'{DST}/atlas.json', 'w'), ensure_ascii=False, separators=(',', ':')); print({f: os.path.getsize(f'{DST}/{f}') >> 10 for f in os.listdir(DST)})
