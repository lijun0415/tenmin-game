// 用遊戲裡的同一套美術組出「打小人」封面：node scripts/hit-cover.mjs
import { readFile, writeFile } from 'node:fs/promises';
import * as A from '../src/games/hit/art.ts';
const D = (await readFile('src/games/react/cover.svg', 'utf8')).match(/<path d="(M[^"]+Z)" fill="#8F7448"/)[1];
let n = 0;
/** 每片元件的 id 加上編號，避免同頁衝突 */
const put = (p, at) => { const k = `hc${n++}`; const f = (s = '') => s.replace(/id="(\w+)"/g, `id="${k}$1"`).replace(/url\(#(\w+)\)/g, `url(#${k}$1)`); return `<g transform="${at}"><defs>${f(p.defs)}</defs>${f(p.body)}</g>`; };
const rays = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, h = Math.PI / 28, q = (t) => `${(84 + 130 * Math.sin(t)).toFixed(1)} ${(88 - 130 * Math.cos(t)).toFixed(1)}`; return `M84 88L${q(a - h)}L${q(a + h)}Z`; }).join('');
const man = put(A.leg, 'translate(-14 37) rotate(14) scale(-1 1)') + put(A.leg, 'translate(14 37) rotate(-20)') + put(A.arm, 'translate(-24 -22) rotate(104) scale(-1 1)') + put(A.arm, 'translate(24 -22) rotate(-70)') + put(A.body, '')
  + `<text class="t" text-anchor="middle" font-size="24" fill="${A.C.red}"><tspan x="0" y="8">加</tspan><tspan x="0" y="31">班</tspan></text>` + put(A.brad, 'translate(-20 -23)') + put(A.brad, 'translate(20 -23)')
  + `<g transform="translate(0 -31) rotate(-10)">${put(A.tuft, 'translate(0 -49)')}${put(A.head, '')}${put(A.face('hurt'), 'translate(0 -23)')}</g>`;
const svg = `<svg viewBox="0 0 200 208" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="c-hit"><circle cx="100" cy="100" r="86"/></clipPath></defs><path d="${D}" fill="#8F7448" transform="translate(0 8)"/><path d="${D}" fill="#C9AE7C" transform="translate(0 4)"/><path d="${D}" fill="${A.C.paper}"/><g clip-path="url(#c-hit)"><circle cx="100" cy="100" r="86" fill="${A.C.yellow}"/><path d="${rays}" fill="${A.C.yellowLight}"/><g transform="translate(78 99) rotate(-7) scale(.86)">${man}</g>${put(A.burst('red'), 'translate(133 62) scale(.36)')}${put(A.slipper, 'translate(148 76) rotate(-50) scale(.72)')}<path d="M0 136H200V200H0Z" fill="${A.C.red}"/><path d="M0 136H200" stroke="${A.C.ink}" stroke-width="4"/><text class="t" x="100" y="168" text-anchor="middle" font-size="32" fill="${A.C.paper}">打小人</text></g><circle cx="100" cy="100" r="86" fill="none" stroke="${A.C.ink}" stroke-width="3"/></svg>\n`;
await writeFile('src/games/hit/cover.svg', svg);
console.log((svg.length / 1024).toFixed(1) + ' KB');
