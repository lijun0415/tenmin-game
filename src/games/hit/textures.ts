import type { Texture } from 'pixi.js';
import { raster, type Paint, type Piece } from '../../engine/raster';
import * as A from './art';

export const BURSTS = ['啪！', '碰！', '痛！', '嘿！', '爽！'];
const CALLS = {
  round1: ['第 1 回合', 78, A.C.paper], round2: ['第 2 回合', 78, A.C.paper], round3: ['第 3 回合', 78, A.C.paper],
  go: ['打！', 150, A.C.yellow], timeup: ['時間到', 92, A.C.paper], fever: ['火力全開', 88, A.C.yellow], charge: ['狂拍蓄力', 84, A.C.paper],
  thanks: ['貴人相助', 58, A.C.yellow], oops: ['打到貴人了', 58, A.C.paper], miss: ['揮空', 34, A.C.paper], broke: ['斷了', 40, A.C.paper],
} as const;
export type Call = keyof typeof CALLS | 'bye';

/** 一次備齊所有貼圖，遊戲中不再產生 */
export async function loadTextures(scale: number, manScale: number, word: string) {
  await Promise.all([document.fonts.load(`40px ${A.FONT}`, '打小人啪碰痛嘿爽第回合時間到火力全開狂拍蓄貴相助了揮空斷連消氣0123'), word ? document.fonts.load(`40px ${A.FONT}`, word) : 0]).catch(() => 0);
  const fine = Math.min(9, scale * manScale), s = Math.min(6, scale);
  const jobs: Promise<void>[] = [];
  const out = {} as Record<string, Texture>;
  const add = (name: string, p: Piece, k = s, paint?: Paint) => { jobs.push(raster(p, k, paint).then((t) => { out[name] = t; })); };
  for (const n of ['body', 'arm', 'leg', 'head', 'tuft', 'brad', 'lump', 'plaster', 'patch', 'crease'] as const) add(n, A[n], fine);
  for (const f of A.faceNames) add('face:' + f, A.face(f), fine);
  add('word', A.blank(56, 80), fine, A.wordPaint(word));
  add('print', A.print, s * 0.7); add('slipper', A.slipper, s * 1.7);
  for (const n of ['swoosh', 'noble', 'halo', 'mat', 'candle', 'flame', 'glow', 'shadow', 'ring', 'spark', 'scrap', 'puff', 'streak', 'drop', 'flameIcon'] as const) add(n, A[n], n === 'noble' ? s * 1.3 : s);
  for (const n of ['awning', 'dots', 'cloth', 'fringe'] as const) add(n, A[n], Math.max(1, Math.round(s)));
  add('lanternA', A.lantern, s, (g) => { g.translate(0, 38); A.lettering('消', 34, '#FFE9A3', '#7A1408', 4, 0)(g); });
  add('lanternB', A.lantern, s, (g) => { g.translate(0, 38); A.lettering('氣', 34, '#FFE9A3', '#7A1408', 4, 0)(g); });
  BURSTS.forEach((w, i) => add('burst' + i, A.burst(i % 2 ? 'blue' : 'red'), s, A.lettering(w, 62, A.C.paper)));
  add('crit', A.burst('gold'), s, A.lettering('正中！', 56, A.C.red, A.C.ink, 8)); add('air', A.burst('blue'), s, A.lettering('攔截！', 56, A.C.yellow));
  add('final', A.burst('red'), s * 2.1, A.lettering('啪！', 78, A.C.paper));
  for (const [n, [t, size, fill]] of Object.entries(CALLS)) add('call:' + n, A.blank(Array.from(t).length * size * 1.02 + 40, size * 1.7), s, A.lettering(t, size, fill));
  const bye = word ? `「${word}」打跑了` : '小人打跑了';
  add('call:bye', A.blank(380, 110), s, A.lettering(bye, Math.min(62, 350 / Array.from(bye).length), A.C.paper));
  await Promise.all(jobs);
  const get = (name: string): Texture => { const t = out[name]; if (!t) throw new Error('沒有這張貼圖：' + name); return t; };
  /** 舞台銷毀後才呼叫，釋放全部貼圖 */
  return Object.assign(get, { dispose() { for (const t of Object.values(out)) if (!t.destroyed) t.destroy(true); } });
}
export type Tex = Awaited<ReturnType<typeof loadTextures>>;
