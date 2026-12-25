import type { Paint, Piece } from '../../engine/raster';

export const C = {
  ink: '#1B2440', red: '#D8311F', redDark: '#A3200F', yellow: '#F6BE1B', yellowLight: '#FBD869', blue: '#1667A8', blueLight: '#8CC4EC',
  pink: '#F49BAC', paper: '#FFFDF6', edge: '#C9AE7C', gold: '#E8A91C', mint: '#A9D8CB',
};
export const FONT = '"Lubri UI","WDXL Lubrifont TC","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';

/* ---------- 共用：紙片質感（硬紙厚度、網點陰影、墨線） ---------- */
const paperDefs = `<linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFC"/><stop offset=".55" stop-color="${C.paper}"/><stop offset="1" stop-color="#F0E6D0"/></linearGradient>
<pattern id="h" width="4.4" height="4.4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="2.2" cy="2.2" r="1.15" fill="#D9A98F"/></pattern>
<radialGradient id="b" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFE9A3"/><stop offset=".45" stop-color="#E8B32B"/><stop offset="1" stop-color="#99650C"/></radialGradient>`;
/** d 為外形，shade 為網點陰影範圍（會被裁在外形內） */
const paperCut = (d: string, shade: string, over = '') =>
  `<clipPath id="c"><path d="${d}"/></clipPath><path d="${d}" transform="translate(1.5 2.8)" fill="${C.edge}" stroke="${C.ink}" stroke-width="3.4" stroke-linejoin="round"/><path d="${d}" fill="url(#p)"/><g clip-path="url(#c)"><path d="${shade}" fill="url(#h)" opacity=".75"/>${over}</g><path d="${d}" fill="none" stroke="${C.ink}" stroke-width="3.4" stroke-linejoin="round"/>`;
export const brad: Piece = { x: -5, y: -5, w: 10, h: 10, defs: paperDefs, body: `<circle r="3.3" fill="url(#b)" stroke="${C.ink}" stroke-width="1.3"/><path d="M-1.5 -1.2A2 2 0 0 1 .4 -2" stroke="#fff" stroke-width=".9" fill="none" stroke-linecap="round"/>` };

/* ---------- 小人：關節紙偶 ---------- */
const bodyD = 'M-20 -31H20C24 -31 25.500 -29 26 -25L31 31C31.500 37 29 40 24 40H-24C-29 40 -31.500 37 -31 31L-26 -25C-25.500 -29 -24 -31 -20 -31Z';
export const body: Piece = { x: -38, y: -38, w: 78, h: 86, defs: paperDefs, body: paperCut(bodyD, 'M12 -40H40V50H-34V34C-6 38 12 30 17 6C19 -8 17 -24 12 -40Z',
  `<path d="M-15 -33L3 -13L20 -33" fill="none" stroke="${C.red}" stroke-width="4.500" stroke-linejoin="round"/><path d="M-9 -33L3 -20L14 -33" fill="none" stroke="${C.red}" stroke-width="1.500"/><path d="M-31 33.500H31" stroke="${C.red}" stroke-width="3"/>`) };
/** 手臂：軸心在肩膀，角度 0 為垂下 */
export const arm: Piece = { x: -15, y: -13, w: 32, h: 62, defs: paperDefs, body: paperCut('M-7.500 -3C-7.500 -11 7.500 -11 7.500 -3L8 19C12 21 14 26 12.500 32C11 39 5 42 -1 41C-8 40 -11.500 34 -10.500 27C-13 26 -14 22 -12 20C-10.500 18 -9 18.500 -8 20Z', 'M2 -12H16V46H-6C8 40 6 20 2 -12Z', `<path d="M-10 19H11" stroke="${C.red}" stroke-width="3"/>`) };
/** 腿：軸心在髖部，附黑布鞋 */
export const leg: Piece = { x: -16, y: -13, w: 36, h: 62, defs: paperDefs, body: paperCut('M-8.500 -4C-8.500 -11 8.500 -11 8.500 -4L8.500 30H-8.500Z', 'M2 -12H12V32H0C5 20 5 4 2 -12Z') +
  `<path d="M-9.500 27H9C14 28 17 33 17 38C17 41 15 42 13 42H-9.500C-11.500 42 -12 41 -12 39V29Z" transform="translate(1 2.200)" fill="${C.edge}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-9.500 27H9C14 28 17 33 17 38H-12V29Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-12 39.500H17" stroke="${C.paper}" stroke-width="3.400" stroke-linecap="round"/><path d="M-5 31C0 29 5 30 8 33" stroke="#5A6796" stroke-width="2" fill="none" stroke-linecap="round"/>` };
/** 頭：軸心在脖子（0,0），頭心在 (0,-23) */
export const HEAD_Y = -23;
const headD = 'M0 -51C17 -51 29 -39 29 -23C29 -8 18 4 0 4C-18 4 -29 -8 -29 -23C-29 -39 -17 -51 0 -51Z';
export const head: Piece = { x: -36, y: -57, w: 74, h: 70, defs: paperDefs, body: paperCut(headD, 'M14 -54H40V12H-24V0C0 4 20 -6 21 -24C21 -36 19 -46 14 -54Z') };
export const tuft: Piece = { x: -16, y: -26, w: 32, h: 30, body: `<path d="M-7 1C-10 -8 -9 -14 -13 -19M0 0C-1 -10 0 -16 3 -22M7 1C9 -6 9 -11 13 -14" stroke="${C.ink}" stroke-width="4.400" fill="none" stroke-linecap="round"/>` };

const L = (d: string, w = 3.4, c = C.ink) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const cheeks = `<ellipse cx="-19" cy="8" rx="5" ry="3.600" fill="${C.pink}"/><ellipse cx="19" cy="8" rx="5" ry="3.600" fill="${C.pink}"/>`;
const tooth = (x: number, y: number) => `<path d="M${x} ${y}h5v4.500h-5Z" fill="#fff" stroke="${C.ink}" stroke-width="1.400" stroke-linejoin="round"/>`;
const swirl = (x: number, y: number) => L(`M${x} ${y}m1 0a2 2 0 1 1 -3 -1.500a4.500 4.500 0 1 1 -.5 6a7 7 0 1 1 10.500 -2`, 2.4);
/** 表情：原點在頭心 */
const faceBox = { x: -30, y: -28, w: 60, h: 56 };
const faces = {
  smug: cheeks + L('M-20 -13L-7 -8M20 -14L8 -10') + `<path d="M-19 -5H-5C-5 2 -9 4.500 -12 4.500C-16 4.500 -19 1 -19 -5Z" fill="#fff" stroke="${C.ink}" stroke-width="2.600" stroke-linejoin="round"/><path d="M5 -5H19C19 1 16 4.500 12 4.500C8 4.500 5 2 5 -5Z" fill="#fff" stroke="${C.ink}" stroke-width="2.600" stroke-linejoin="round"/><circle cx="-8.500" cy="-1.500" r="3" fill="${C.ink}"/><circle cx="15.500" cy="-1.500" r="3" fill="${C.ink}"/>` + L('M-7 13C0 17 9 15 14 8') + tooth(3, 14.6),
  blink: cheeks + L('M-20 -13L-7 -8M20 -14L8 -10') + L('M-19 -1C-15 2 -9 2 -5 -1M5 -1C9 2 15 2 19 -1') + L('M-7 13C0 17 9 15 14 8') + tooth(3, 14.6),
  taunt: cheeks + L('M-20 -15C-16 -19 -10 -18 -7 -14M8 -8L20 -13') + `<circle cx="-12" cy="-3" r="7.600" fill="#fff" stroke="${C.ink}" stroke-width="2.600"/><circle cx="-10.500" cy="-2" r="2.600" fill="${C.ink}"/><path d="M-18 5.500C-14 8 -10 8 -6 5.500" stroke="${C.red}" stroke-width="2.600" fill="none" stroke-linecap="round"/>` + L('M6 -4L14 -1L7 3') + `<path d="M-9 10C-4 14 6 14 11 9C11 12 9 14.500 7 15.500V20C7 26 -4 26 -4 20V15.500C-7 14.500 -9 12.500 -9 10Z" fill="${C.ink}"/><path d="M-3 14.500C0 16 3.500 16 6 14.800V20C6 24.500 -3 24.500 -3 20Z" fill="${C.red}"/><path d="M1.500 17V21" stroke="#8E1D12" stroke-width="1.500" stroke-linecap="round"/>`,
  hurt: cheeks + L('M-19 -16L-8 -10M19 -16L8 -10') + L('M-18 -7L-8 -1.500L-18 4M18 -7L8 -1.500L18 4') + L('M-12 14Q-8 8 -4 13T4 13T12 14', 3.4),
  shock: cheeks + L('M-20 -18L-9 -19M20 -18L9 -19') + `<circle cx="-12" cy="-4" r="8.500" fill="#fff" stroke="${C.ink}" stroke-width="2.600"/><circle cx="12" cy="-4" r="8.500" fill="#fff" stroke="${C.ink}" stroke-width="2.600"/><circle cx="-12" cy="-4" r="1.900" fill="${C.ink}"/><circle cx="12" cy="-4" r="1.900" fill="${C.ink}"/><ellipse cx="0" cy="14" rx="6" ry="8" fill="${C.ink}"/><path d="M-4 18C-2 15 2 15 4 18C3 21 -3 21 -4 18Z" fill="${C.red}"/>`,
  dizzy: cheeks + swirl(-12, -4) + swirl(12, -4) + `<path d="M-11 11C-6 9 6 9 11 11C10 19 5 21 0 21C-5 21 -10 19 -11 11Z" fill="${C.ink}"/><path d="M0 16C5 14 9 17 8 23C7 27 1 27 0 23Z" fill="${C.red}" stroke="${C.ink}" stroke-width="1.600"/>`,
  cry: L('M-20 -12L-8 -15M20 -12L8 -15') + L('M-19 -3C-16 -8 -9 -8 -6 -3M6 -3C9 -8 16 -8 19 -3') + `<path d="M-17 0C-20 10 -19 18 -17 26H-9C-8 16 -8 8 -9 0ZM17 0C20 10 19 18 17 26H9C8 16 8 8 9 0Z" fill="${C.blueLight}" stroke="${C.ink}" stroke-width="1.800" stroke-linejoin="round"/><path d="M-6 9C-3 5 3 5 6 9C8 15 6 21 0 21C-6 21 -8 15 -6 9Z" fill="${C.ink}"/><path d="M-4 17C-2 14 2 14 4 17C3 20 -3 20 -4 17Z" fill="${C.red}"/>`,
  scared: cheeks + L('M-21 -10L-10 -15M21 -10L10 -15') + `<ellipse cx="-12" cy="-2" rx="6" ry="7" fill="#fff" stroke="${C.ink}" stroke-width="2.600"/><ellipse cx="12" cy="-2" rx="6" ry="7" fill="#fff" stroke="${C.ink}" stroke-width="2.600"/><circle cx="-11" cy="0" r="2.200" fill="${C.ink}"/><circle cx="11" cy="0" r="2.200" fill="${C.ink}"/><path d="M-10 10H10C12 10 12 18 10 18H-10C-12 18 -12 10 -10 10Z" fill="#fff" stroke="${C.ink}" stroke-width="2.600"/>` + L('M-10 14H10M-5 10V18M0 10V18M5 10V18', 1.5) + `<path d="M23 -20C26 -15 27 -12 24 -10C21 -9 19 -12 21 -15Z" fill="${C.blueLight}" stroke="${C.ink}" stroke-width="1.600"/>`,
};
export type Face = keyof typeof faces;
export const faceNames = Object.keys(faces) as Face[];
export const face = (f: Face): Piece => ({ ...faceBox, body: faces[f] });

/* 累積的傷勢 */
export const lump: Piece = { x: -14, y: -20, w: 28, h: 26, defs: `<radialGradient id="l" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFC9CF"/><stop offset="1" stop-color="#EA6F80"/></radialGradient>`, body: `<path d="M-10 3C-13 -10 -6 -16 0 -16C6 -16 13 -10 10 3Z" fill="url(#l)" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-5 -8C-4 -11 -2 -12 0 -12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>` };
export const plaster: Piece = { x: -13, y: -13, w: 26, h: 26, body: ['45', '-45'].map((r) => `<rect x="-11" y="-4" width="22" height="8" rx="4" transform="rotate(${r})" fill="#F2C28B" stroke="${C.ink}" stroke-width="1.900"/>`).join('') + `<path d="M-1.500 -1.500h.1M1.500 1.500h.1M1.500 -1.500h.1M-1.500 1.500h.1" stroke="#A8743A" stroke-width="1.300" stroke-linecap="round"/>` };
export const patch: Piece = { x: -13, y: -12, w: 26, h: 24, body: `<rect x="-10" y="-9" width="20" height="18" rx="2" fill="${C.mint}" stroke="${C.ink}" stroke-width="1.800" transform="rotate(-9)"/><path d="M-12 -4L-8 -5M-12 3L-7 2M12 -5L8 -4M12 2L8 3M-3 -12L-2 -7M4 -12L4 -7M-4 12L-3 7M4 11L3 7" stroke="${C.ink}" stroke-width="1.500" stroke-linecap="round"/>` };
export const crease: Piece = { x: -26, y: -34, w: 52, h: 70, body: `<path d="M-24 -10L-6 -4L-12 8L6 14L24 6M-4 -32L4 -16L-2 -2M6 14L0 34" stroke="#B79F78" stroke-width="1.500" fill="none" stroke-linejoin="round" opacity=".8"/><path d="M-23 -8L-5 -2L-11 9.500L6 16L24 8" stroke="#fff" stroke-width="1.300" fill="none" opacity=".9"/>` };

/* ---------- 藍白拖 ---------- */
const soleD = 'M0 -62C22 -62 30 -43 28 -22C27 -6 21 4 22 24C23 47 16 62 0 62C-16 62 -23 47 -22 24C-21 4 -27 -6 -28 -22C-30 -43 -22 -62 0 -62Z';
export const slipper: Piece = { x: -42, y: -70, w: 84, h: 144, defs: `<linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#DDE6EE"/></linearGradient><linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2E86CE"/><stop offset=".5" stop-color="#1C73B8"/><stop offset="1" stop-color="#0F4F86"/></linearGradient><pattern id="t" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 3.500L1.750 1.800L3.500 3.500L5.250 1.800L7 3.500" stroke="#C3D1DE" stroke-width="1.300" fill="none"/></pattern><clipPath id="k"><path d="M-33 -41Q0 -58 33 -41L32 -7Q0 -24 -32 -7Z"/></clipPath>`,
  body: `<path d="${soleD}" transform="translate(-4 7)" fill="#0F4F86" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><path d="${soleD}" transform="translate(-2 3.500)" fill="${C.blueLight}"/><path d="${soleD}" fill="url(#f)" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><path d="M0 -55C17 -55 23 -40 21 -22C20 -6 15 4 16 24C17 42 12 55 0 55C-12 55 -17 42 -16 24C-15 4 -20 -6 -21 -22C-23 -40 -17 -55 0 -55Z" fill="url(#t)"/><path d="M-32 -4Q0 -21 32 -4L31 1Q0 -14 -31 1Z" fill="${C.ink}" opacity=".18"/><g clip-path="url(#k)"><path d="M-40 -70H40V10H-40Z" fill="url(#s)"/><path d="M-36 -30Q0 -48 36 -30M-36 -20Q0 -38 36 -20" stroke="#fff" stroke-width="4" fill="none"/><path d="M-32 -38Q-6 -52 12 -50" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/></g><path d="M-33 -41Q0 -58 33 -41L32 -7Q0 -24 -32 -7Z" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>` };
export const print: Piece = { x: -32, y: -66, w: 64, h: 132, defs: `<clipPath id="m"><path d="${soleD}"/></clipPath>`, body: `<g clip-path="url(#m)" opacity=".62"><path d="${soleD}" fill="none" stroke="${C.red}" stroke-width="9"/><path d="${Array.from({ length: 13 }, (_, i) => `M-32 ${-56 + i * 9.5}L-16 ${-62 + i * 9.5}L0 ${-56 + i * 9.5}L16 ${-62 + i * 9.5}L32 ${-56 + i * 9.5}`).join('')}" stroke="${C.red}" stroke-width="3.600" fill="none"/></g>` };
/** 揮動殘影 */
export const swoosh: Piece = { x: -90, y: -30, w: 180, h: 150, defs: `<linearGradient id="w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>`, body: `<path d="M-84 110C-74 30 -10 -20 84 -14C30 6 -30 46 -84 110Z" fill="url(#w)"/><path d="M-60 116C-44 60 10 20 78 10C36 30 -16 66 -60 116Z" fill="url(#w)" opacity=".6"/>` };

/* ---------- 貴人 ---------- */
export const noble: Piece = { x: -76, y: -104, w: 152, h: 184, defs: `<linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EE4B35"/><stop offset="1" stop-color="#B3200F"/></linearGradient><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE48A"/><stop offset="1" stop-color="#DB9612"/></linearGradient><pattern id="q" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6.500" cy="6.500" r="4.600" fill="none" stroke="#FFCF4D" stroke-width="1" opacity=".55"/></pattern>`,
  body: `<path d="M-24 -26H24C38 -22 46 -8 52 14L36 24L40 70H-40L-36 24L-52 14C-46 -8 -38 -22 -24 -26Z" transform="translate(1.500 3.500)" fill="${C.edge}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><path d="M-24 -26H24C38 -22 46 -8 52 14L36 24L40 70H-40L-36 24L-52 14C-46 -8 -38 -22 -24 -26Z" fill="url(#r)" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><path d="M-24 -26H24C38 -22 46 -8 52 14L36 24L40 70H-40L-36 24L-52 14C-46 -8 -38 -22 -24 -26Z" fill="url(#q)"/><path d="M-38 60H38" stroke="url(#g)" stroke-width="7"/><path d="M-51 13L-36 23M51 13L36 23" stroke="url(#g)" stroke-width="6" stroke-linecap="round"/>
<path d="M-27 30C-24 40 24 40 27 30C32 27 34 22 31 20C22 24 12 18 0 18C-12 18 -22 24 -31 20C-34 22 -32 27 -27 30Z" fill="url(#g)" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="0" cy="20" rx="13" ry="7" fill="#FFE99B" stroke="${C.ink}" stroke-width="2.600"/><path d="M-20 27C-14 31 -6 32 0 32" stroke="#fff" stroke-width="2.200" fill="none" stroke-linecap="round" opacity=".8"/>
<circle cx="0" cy="-46" r="27" fill="#FFF3E2" stroke="${C.ink}" stroke-width="3.600"/><ellipse cx="-17" cy="-39" rx="5.500" ry="4" fill="${C.pink}"/><ellipse cx="17" cy="-39" rx="5.500" ry="4" fill="${C.pink}"/>${L('M-16 -47C-14 -51 -8 -51 -6 -47M6 -47C8 -51 14 -51 16 -47')}
<path d="M-13 -36C-8 -40 -3 -39 0 -36C3 -39 8 -40 13 -36C16 -24 8 -6 0 0C-8 -6 -16 -24 -13 -36Z" fill="#fff" stroke="${C.ink}" stroke-width="2.800" stroke-linejoin="round"/><path d="M0 -28V-10M-6 -28C-6 -20 -4 -14 -2 -11M6 -28C6 -20 4 -14 2 -11" stroke="#C3CBD9" stroke-width="1.700" fill="none" stroke-linecap="round"/><path d="M-5 -33C-2 -30 2 -30 5 -33" stroke="${C.red}" stroke-width="2.600" fill="none" stroke-linecap="round"/>
<path d="M-29 -58C-52 -66 -62 -62 -70 -56C-62 -50 -50 -50 -29 -54ZM29 -58C52 -66 62 -62 70 -56C62 -50 50 -50 29 -54Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-60 -57H-36M60 -57H36" stroke="url(#g)" stroke-width="3" stroke-linecap="round"/><path d="M-29 -54C-30 -72 -22 -78 -20 -90C-12 -100 12 -100 20 -90C22 -78 30 -72 29 -54C10 -60 -10 -60 -29 -54Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-28 -58C-10 -64 10 -64 28 -58" stroke="url(#g)" stroke-width="5" fill="none"/><circle cx="0" cy="-77" r="7.500" fill="url(#g)" stroke="#FFF0B8" stroke-width="1.400"/>` };
export const halo: Piece = (() => {
  let d = ''; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, b = a + 0.2; d += `M0 0L${(100 * Math.sin(a - 0.09)).toFixed(1)} ${(-100 * Math.cos(a - 0.09)).toFixed(1)}L${(100 * Math.sin(b - 0.09)).toFixed(1)} ${(-100 * Math.cos(b - 0.09)).toFixed(1)}Z`; }
  return { x: -102, y: -102, w: 204, h: 204, defs: `<radialGradient id="a" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100"><stop offset="0" stop-color="#FFF6CF"/><stop offset=".55" stop-color="#FFF0B0" stop-opacity=".9"/><stop offset="1" stop-color="#FFF0B0" stop-opacity="0"/></radialGradient>`, body: `<circle r="62" fill="url(#a)"/><path d="${d}" fill="url(#a)"/>` };
})();

/* ---------- 場景 ---------- */
export const lantern: Piece = { x: -34, y: -26, w: 68, h: 128, defs: `<radialGradient id="n" cx=".5" cy=".45" r=".65"><stop offset="0" stop-color="#FF7A4D"/><stop offset=".55" stop-color="#E23A24"/><stop offset="1" stop-color="#A9200F"/></radialGradient>`,
  body: `<path d="M0 -26V2" stroke="${C.ink}" stroke-width="2.600"/><path d="M0 8C26 8 31 24 31 37C31 50 26 66 0 66C-26 66 -31 50 -31 37C-31 24 -26 8 0 8Z" fill="url(#n)" stroke="${C.ink}" stroke-width="3.400"/><path d="M-12 9C-20 22 -20 52 -12 65M12 9C20 22 20 52 12 65" stroke="#8E1D12" stroke-width="1.700" fill="none" opacity=".7"/><path d="M-23 22C-20 15 -14 12 -9 12" stroke="#FFC9A8" stroke-width="2.600" fill="none" stroke-linecap="round"/><rect x="-14" y="1" width="28" height="9" rx="2.500" fill="${C.gold}" stroke="${C.ink}" stroke-width="2.800"/><rect x="-14" y="64" width="28" height="8" rx="2.500" fill="${C.gold}" stroke="${C.ink}" stroke-width="2.800"/><path d="M-6 74V94M0 74V99M6 74V94" stroke="${C.red}" stroke-width="3" stroke-linecap="round"/>` };
export const awning: Piece = { x: 0, y: 0, w: 40, h: 26, body: `<path d="M0 0H40V7L20 24L0 7Z" fill="${C.ink}" opacity=".16" transform="translate(0 2)"/><path d="M0 0H40V4L20 21L0 4Z" fill="${C.red}"/><path d="M0 4L20 21L40 4" fill="none" stroke="${C.ink}" stroke-width="2.800" stroke-linejoin="round"/>` };
export const dots: Piece = { x: 0, y: 0, w: 14, h: 224, body: Array.from({ length: 32 }, (_, i) => { const r = 4.6 * (1 - i / 31); return r < 0.4 ? '' : `<circle cx="${i % 2 ? 0 : 7}" cy="${i * 7}" r="${r.toFixed(2)}" fill="#EBA213"/>` + (i % 2 ? `<circle cx="14" cy="${i * 7}" r="${r.toFixed(2)}" fill="#EBA213"/>` : ''); }).join('') };
export const cloth: Piece = { x: 0, y: 0, w: 72, h: 72, body: `<rect width="72" height="72" fill="${C.red}"/><g fill="none" stroke="#B9240F" stroke-width="2"><circle cx="36" cy="36" r="24"/><circle cx="0" cy="0" r="24"/><circle cx="72" cy="0" r="24"/><circle cx="0" cy="72" r="24"/><circle cx="72" cy="72" r="24"/><rect x="29" y="29" width="14" height="14"/></g>` };
export const fringe: Piece = { x: 0, y: 0, w: 36, h: 40, body: `<path d="M0 0H36V12H0Z" fill="${C.gold}"/><path d="M0 12H36" stroke="${C.ink}" stroke-width="2.400"/><path d="M4 6h4l3 -3l3 6l3 -6l3 6l3 -6l3 3h6" stroke="#8A5A08" stroke-width="1.600" fill="none" stroke-linejoin="round"/>${[3, 9, 15, 21, 27, 33].map((x) => `<path d="M${x} 13V${x % 2 ? 31 : 28}" stroke="${C.gold}" stroke-width="3.600" stroke-linecap="round"/><path d="M${x + 1.6} 14V${x % 2 ? 30 : 27}" stroke="#B67A0C" stroke-width="1.300" stroke-linecap="round"/>`).join('')}` };
export const mat: Piece = { x: -62, y: -20, w: 124, h: 44, body: `<ellipse cy="5" rx="59" ry="16" fill="#8A5A20" stroke="${C.ink}" stroke-width="3"/><ellipse rx="59" ry="16" fill="#F0CB7A" stroke="${C.ink}" stroke-width="3"/><g fill="none" stroke="#C5913C" stroke-width="1.900"><ellipse rx="49" ry="12.600"/><ellipse rx="38" ry="9.400"/><ellipse rx="27" ry="6.400"/><ellipse rx="15" ry="3.400"/></g><path d="M-52 -4C-40 -11 -18 -14 0 -14" stroke="#FFEFC2" stroke-width="2.400" fill="none" stroke-linecap="round"/>` };
export const candle: Piece = { x: -20, y: -78, w: 40, h: 90, defs: `<linearGradient id="e" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F0604A"/><stop offset=".6" stop-color="${C.red}"/><stop offset="1" stop-color="#9C1D0E"/></linearGradient>`, body: `<path d="M-15 2H15L10 9H-10Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="2.800" stroke-linejoin="round"/><path d="M-9 -58C-9 -62 9 -62 9 -58V2H-9Z" fill="url(#e)" stroke="${C.ink}" stroke-width="3"/><path d="M-9 -57C-7 -50 -6 -44 -4 -44C-2 -44 -2 -52 1 -52C4 -52 3 -38 6 -38C8 -38 8 -52 9 -57C6 -62 -6 -62 -9 -57Z" fill="#FF9480"/><path d="M0 -60V-67" stroke="${C.ink}" stroke-width="2.600" stroke-linecap="round"/>` };
export const flame: Piece = { x: -14, y: -34, w: 28, h: 38, body: `<path d="M0 -31C6 -21 12 -14 12 -7C12 0 6 3 0 3C-6 3 -12 0 -12 -7C-12 -14 -4 -19 0 -31Z" fill="#FF7A1F"/><path d="M0 -21C4 -14 7 -10 7 -5.500C7 -1 4 1 0 1C-4 1 -7 -1 -7 -5.500C-7 -10 -2 -13 0 -21Z" fill="#FFE07A"/>` };
export const glow: Piece = { x: -64, y: -64, w: 128, h: 128, defs: `<radialGradient id="o"><stop offset="0" stop-color="#FFF4C4" stop-opacity=".95"/><stop offset=".4" stop-color="#FFE48A" stop-opacity=".45"/><stop offset="1" stop-color="#FFE48A" stop-opacity="0"/></radialGradient>`, body: `<circle r="64" fill="url(#o)"/>` };
export const shadow: Piece = { x: -60, y: -16, w: 120, h: 32, defs: `<radialGradient id="d"><stop offset=".35" stop-color="${C.ink}" stop-opacity=".5"/><stop offset="1" stop-color="${C.ink}" stop-opacity="0"/></radialGradient>`, body: `<ellipse rx="58" ry="14" fill="url(#d)"/>` };

/* ---------- 特效 ---------- */
const star = (n: number, r1: number, r2: number, rot = 0, sy = 1) => 'M' + Array.from({ length: 2 * n }, (_, i) => { const r = (i % 2 ? r2 : r1) * (1 + 0.09 * Math.sin(i * 7.3)), a = (Math.PI * i) / n + rot; return `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a) * sy).toFixed(1)}`; }).join('L') + 'Z';
export function burst(kind: 'red' | 'blue' | 'gold'): Piece {
  const [a, b, dot] = kind === 'red' ? [C.red, '#F0543F', '#B3200F'] : kind === 'blue' ? [C.blue, '#2E86CE', '#0F4F86'] : [C.yellow, '#FFE27A', '#E39A0C'];
  return { x: -112, y: -92, w: 224, h: 188, defs: `<pattern id="z" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4" cy="4" r="1.900" fill="${dot}"/></pattern>`,
    body: `<path d="${star(13, 98, 68, 0.1, 0.82)}" transform="translate(3 6)" fill="${C.ink}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="${star(13, 98, 68, 0.1, 0.82)}" fill="${a}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><path d="${star(13, 88, 62, 0.1, 0.82)}" fill="url(#z)"/><path d="${star(13, 70, 50, 0.1, 0.82)}" fill="${b}"/>` };
}
/** 有墨線與投影的大字 */
export const lettering = (text: string, size: number, fill: string, line = C.ink, lw = size * 0.16, tilt = -0.09): Paint => (g) => {
  g.rotate(tilt); g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = lw; g.strokeStyle = line; g.fillStyle = line;
  g.strokeText(text, 2, size * 0.1); g.strokeText(text, 0, size * 0.03); g.fillStyle = fill; g.fillText(text, 0, size * 0.03);
};
export const blank = (w: number, h: number): Piece => ({ x: -w / 2, y: -h / 2, w, h, body: '' });
export const ring: Piece = { x: -66, y: -66, w: 132, h: 132, body: `<circle r="56" fill="none" stroke="#fff" stroke-width="9"/>` };
export const spark: Piece = { x: -16, y: -16, w: 32, h: 32, body: `<path d="M0 -14L3.600 -3.600L14 0L3.600 3.600L0 14L-3.600 3.600L-14 0L-3.600 -3.600Z" fill="#fff"/>` };
export const scrap: Piece = { x: -8, y: -7, w: 16, h: 14, body: `<path d="M-6 -4L5 -5L6 3L0 5L-6 4Z" fill="#fff"/><path d="M-6 4L0 5L6 3" stroke="#000" stroke-opacity=".22" stroke-width="1.600" fill="none"/>` };
export const puff: Piece = { x: -18, y: -18, w: 36, h: 36, body: `<circle r="15" fill="#FFF3D0"/><path d="M-9 8A12 12 0 0 0 12 2" stroke="#E5C077" stroke-width="3" fill="none" stroke-linecap="round"/>` };
export const streak: Piece = { x: -3, y: -30, w: 6, h: 60, body: `<path d="M0 -28L2.600 0L0 28L-2.600 0Z" fill="#fff"/>` };
export const drop: Piece = { x: -7, y: -11, w: 14, h: 20, body: `<path d="M0 -9C4 -2 5 1 5 3.500A5 5 0 0 1 -5 3.500C-5 1 -4 -2 0 -9Z" fill="${C.blueLight}" stroke="${C.ink}" stroke-width="1.600"/>` };
export const flameIcon: Piece = { x: -20, y: -24, w: 40, h: 46, body: `<path d="M2 -21C4 -12 15 -8 15 5C15 14 8 19 0 19C-8 19 -15 14 -15 5C-15 -2 -10 -5 -9 -12C-5 -10 -4 -7 -4 -4C0 -8 2 -14 2 -21Z" fill="#FF7A1F" stroke="${C.ink}" stroke-width="3.200" stroke-linejoin="round"/><path d="M1 -4C3 2 8 3 8 9C8 14 4 16 0 16C-4 16 -8 14 -8 9C-8 5 -4 4 -4 0C-1 1 1 -1 1 -4Z" fill="#FFE07A"/>` };

/** 寫在紙人胸口的字：依字數與長短自動排版 */
export const wordPaint = (word: string): Paint => (g) => {
  const chars = Array.from(word.trim()).slice(0, 4);
  if (!chars.length) return;
  g.fillStyle = C.red; g.textAlign = 'center'; g.textBaseline = 'middle';
  // 字體偏窄，單行直排時橫向加寬，縮小後仍讀得清楚
  const at = (t: string, x: number, y: number, size: number, max: number, wide = 1) => { g.save(); g.translate(x, y); g.scale(wide, 1); g.font = `${size}px ${FONT}`; g.fillText(t, 0, 0, max / wide); g.restore(); };
  if (/^[\x21-\x7e]+$/.test(chars.join('')) && chars.length > 1) { at(chars.join(''), 0, 11, chars.length > 2 ? 24 : 30, 46); return; }
  if (chars.length === 1) at(chars[0]!, 0, 11, 40, 44, 1.2);
  else if (chars.length === 2) chars.forEach((c, i) => at(c, 0, -1 + i * 23, 25, 36, 1.42));
  else if (chars.length === 3) chars.forEach((c, i) => at(c, 0, -6 + i * 16.5, 18, 34, 1.6));
  else chars.forEach((c, i) => at(c, i < 2 ? 11 : -11, i % 2 ? 22 : 0, 21, 22));
};
