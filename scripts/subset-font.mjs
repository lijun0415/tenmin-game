// 掃描原始碼用到的字，產生介面專用的小字型檔。新增文字後執行：npm run fonts
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const CACHE = '.cache/wdxl-lubrifont-tc.ttf';
const OUT = 'src/assets/fonts/lubri-ui.woff2';
async function* walk(dir) { for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) yield* walk(p); else yield p; } }

if (!existsSync(CACHE)) {
  const css = await (await fetch('https://fonts.googleapis.com/css2?family=WDXL+Lubrifont+TC')).text();
  const url = css.match(/https:\/\/[^)]+/)?.[0];
  if (!url) throw new Error('找不到字型下載位址');
  await mkdir('.cache', { recursive: true });
  await writeFile(CACHE, Buffer.from(await (await fetch(url)).arrayBuffer()));
}
const chars = new Set(Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)));
for await (const f of walk('src')) if (/\.(tsx?|svg|css)$/.test(f) && !f.includes('.test.')) for (const c of (await readFile(f, 'utf8')).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')) if (c.codePointAt(0) > 0x7e) chars.add(c);
const out = await subsetFont(await readFile(CACHE), [...chars].join(''), { targetFormat: 'woff2' });
await mkdir('src/assets/fonts', { recursive: true });
await writeFile(OUT, out);
console.log(`${chars.size} 字，${(out.length / 1024).toFixed(1)} KB`);
