import type { ImageSource, Texture } from 'pixi.js';
import { cut, imageSource, loadImage, painted, type Box } from '../../engine/raster';
import * as A from './art';
import atlas from './img/atlas.json';

const files = import.meta.glob<string>('./img/*.webp', { eager: true, query: '?url', import: 'default' });
type Item = Box & { a: string; f?: number[] };
const items = atlas as Record<string, Item>;

export const BURSTS = ['啪！', '碰！', '痛！', '嘿！', '爽！'];
export type Call = 'round1' | 'round2' | 'round3' | 'go' | 'timeup' | 'fever' | 'charge' | 'thanks' | 'oops' | 'miss' | 'broke' | 'bye';

/** 一次備齊所有貼圖，遊戲中不再產生 */
export async function loadTextures(scale: number, manScale: number, word: string, photo: string | null) {
  const fonts = Promise.all([document.fonts.load(`40px ${A.FONT}`, '打小人跑了連拍0123'), word ? document.fonts.load(`700 40px ${A.BRUSH}`, word) : 0, word ? document.fonts.load(`40px ${A.FONT}`, word) : 0]).catch(() => 0);
  const sources: Record<string, ImageSource> = {}, images: Record<string, HTMLImageElement> = {}, out: Record<string, Texture> = {};
  let face: HTMLImageElement | null = null;
  await Promise.all([
    fonts,
    // 圖片壞掉就用原本的小人，不擋住遊戲
    photo ? loadImage(photo).then((i) => { face = i; }, () => 0) : 0,
    ...Object.entries(files).map(async ([path, url]) => { const n = path.slice(6, -5); images[n] = await loadImage(url); sources[n] = imageSource(images[n], n === 'table' || n === 'apron'); }),
  ]);
  for (const [name, it] of Object.entries(items)) { const s = sources[it.a]!; out[name] = cut(s, it.f ?? [0, 0, s.pixelWidth, s.pixelHeight], it); }
  const fine = Math.min(9, scale * manScale), s = Math.min(4, scale);
  out['word'] = painted(A.box(56, 80), fine, A.wordPaint(word));
  if (face) {
    const h = items['head']!, [x, y, w, hh] = h.f as [number, number, number, number];
    out['photo'] = painted(A.PHOTO, Math.min(6, fine), A.photoPaint(face, (g) => g.drawImage(images['doll']!, x, y, w, hh, h.x, h.y - A.HEAD_Y, h.w, h.h)));
  }
  const bye = word ? `「${word}」打跑了` : '小人打跑了';
  out['call:bye'] = painted(A.box(400, 130), s, A.gilded(bye, Math.min(62, 340 / Array.from(bye).length)));
  const get = (name: string): Texture => { const t = out[name]; if (!t) throw new Error('沒有這張貼圖：' + name); return t; };
  return Object.assign(get, {
    hasPhoto: !!face,
    /** 舞台銷毀後才呼叫，釋放全部貼圖 */
    dispose() { const all = new Set(Object.values(out).map((t) => t.source)); for (const t of Object.values(out)) t.destroy(false); for (const s of all) s.destroy(); },
  });
}
export type Tex = Awaited<ReturnType<typeof loadTextures>>;
